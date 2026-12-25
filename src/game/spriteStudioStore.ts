import { GAME_ASSETS } from './assetManifest';
import { DEFAULT_IMPORTED_SPRITES } from './importedSprites';

/**
 * Pure data model, localStorage persistence, animation frame resolver,
 * and confirmed HTML exporter for the custom Character / Tower / Monster
 * Drawing & Animation Studio.
 */

export const SPRITE_STUDIO_STORAGE_KEY = 'td-custom-sprites-v1';
export const SPRITE_DISMISSED_STORAGE_KEY = 'td-custom-sprites-dismissed-v1';
export const SPRITE_CANVAS_SIZE = 256;

export type SpriteCategory = 'character' | 'tower' | 'enemy';

export type SpriteTargetKey =
  | 'hero_archer'
  | 'hero_cannon'
  | 'hero_mage'
  | 'tower_archer'
  | 'tower_cannon'
  | 'tower_mage'
  | 'enemy_coral'
  | 'enemy_amber'
  | 'enemy_teal'
  | 'enemy_violet'
  | 'custom';

export interface SpritePresetDef {
  id: string;
  name: string;
  category: SpriteCategory;
  targetKey: SpriteTargetKey;
  sampleSrc?: string;
}

export const SPRITE_PRESETS: readonly SpritePresetDef[] = [
  // Nhân vật thủ thành (3)
  {
    id: 'hero_archer',
    name: 'Xạ thủ cung',
    category: 'character',
    targetKey: 'hero_archer',
    sampleSrc: GAME_ASSETS.defenders.archer,
  },
  {
    id: 'hero_cannon',
    name: 'Pháo thủ',
    category: 'character',
    targetKey: 'hero_cannon',
    sampleSrc: GAME_ASSETS.defenders.gunner,
  },
  {
    id: 'hero_mage',
    name: 'Pháp sư',
    category: 'character',
    targetKey: 'hero_mage',
    sampleSrc: GAME_ASSETS.defenders.mage,
  },
  // Tháp phòng thủ (3)
  {
    id: 'tower_archer',
    name: 'Tháp Cung',
    category: 'tower',
    targetKey: 'tower_archer',
    sampleSrc: GAME_ASSETS.towers.archer,
  },
  {
    id: 'tower_cannon',
    name: 'Tháp Pháo',
    category: 'tower',
    targetKey: 'tower_cannon',
    sampleSrc: GAME_ASSETS.towers.cannon,
  },
  {
    id: 'tower_mage',
    name: 'Tháp Phép',
    category: 'tower',
    targetKey: 'tower_mage',
    sampleSrc: GAME_ASSETS.towers.mage,
  },
  // Quái vật (4)
  {
    id: 'enemy_coral',
    name: 'Slime Đỏ',
    category: 'enemy',
    targetKey: 'enemy_coral',
    sampleSrc: GAME_ASSETS.enemies.coral,
  },
  {
    id: 'enemy_amber',
    name: 'Goblin',
    category: 'enemy',
    targetKey: 'enemy_amber',
    sampleSrc: GAME_ASSETS.enemies.amber,
  },
  {
    id: 'enemy_teal',
    name: 'Orc Giáp',
    category: 'enemy',
    targetKey: 'enemy_teal',
    sampleSrc: GAME_ASSETS.enemies.teal,
  },
  {
    id: 'enemy_violet',
    name: 'Golem / Boss',
    category: 'enemy',
    targetKey: 'enemy_violet',
    sampleSrc: GAME_ASSETS.enemies.violet,
  },
] as const;

export const CATEGORY_LABELS: Record<SpriteCategory, string> = {
  character: 'Nhân vật',
  tower: 'Tháp',
  enemy: 'Quái vật',
};

export interface SpriteProject {
  id: string;
  name: string;
  category: SpriteCategory;
  targetKey: SpriteTargetKey;
  fps: number;
  /** Ordered transparent PNG data URLs representing animation frames */
  frames: string[];
  /** When true, active drawings replace the built-in sprite live in gameplay */
  useInGame: boolean;
  updatedAt: number;
}

export interface SpriteSummaryCounts {
  total: number;
  characters: number;
  towers: number;
  enemies: number;
  totalFrames: number;
}

/** Deterministic frame index picker for looping sprite animation at `fps` */
export function resolveAnimatedFrameIndex(
  elapsedSec: number,
  frameCount: number,
  fps: number,
): number {
  if (frameCount <= 1) return 0;
  const safeFps = Math.max(1, Math.min(24, fps || 6));
  const idx = Math.floor(Math.max(0, elapsedSec) * safeFps) % frameCount;
  return Number.isFinite(idx) ? idx : 0;
}

/** True only when the project has at least one non-empty drawn frame */
export function isSpriteDrawn(project: SpriteProject | null | undefined): boolean {
  if (!project || !Array.isArray(project.frames)) return false;
  return project.frames.some((f) => typeof f === 'string' && f.trim().length > 32);
}

/** Filters to genuinely drawn projects and computes exact counts per category */
export function summarizeDrawnSprites(
  projects: readonly SpriteProject[],
): { items: SpriteProject[]; counts: SpriteSummaryCounts } {
  const items = projects
    .filter(isSpriteDrawn)
    .map((p) => ({
      ...p,
      frames: p.frames.filter((f) => typeof f === 'string' && f.trim().length > 32),
    }));

  let characters = 0;
  let towers = 0;
  let enemies = 0;
  let totalFrames = 0;

  for (const item of items) {
    totalFrames += item.frames.length;
    if (item.category === 'character') characters++;
    else if (item.category === 'tower') towers++;
    else enemies++;
  }

  return {
    items,
    counts: {
      total: items.length,
      characters,
      towers,
      enemies,
      totalFrames,
    },
  };
}

// --- Safe localStorage persistence (gracefully falls back to in-memory map in Node tests) ---

const memorySprites = new Map<string, SpriteProject>();
const memoryDismissed = new Set<string>();
const DEFAULT_SPRITE_ID_SET = new Set(DEFAULT_IMPORTED_SPRITES.map((s) => s.id));

function cloneSprite(p: SpriteProject): SpriteProject {
  return { ...p, frames: [...p.frames] };
}

function hasStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function loadDismissedIds(): Set<string> {
  if (!hasStorage()) return new Set(memoryDismissed);
  try {
    const raw = window.localStorage.getItem(SPRITE_DISMISSED_STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as unknown;
    if (!Array.isArray(arr)) return new Set();
    return new Set(arr.filter((id): id is string => typeof id === 'string'));
  } catch {
    return new Set();
  }
}

function saveDismissedIds(ids: Set<string>): void {
  if (!hasStorage()) {
    memoryDismissed.clear();
    ids.forEach((id) => memoryDismissed.add(id));
    return;
  }
  try {
    window.localStorage.setItem(SPRITE_DISMISSED_STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    // Ignore storage errors
  }
}

function loadStoredOverrides(): Record<string, SpriteProject> {
  if (!hasStorage()) {
    return Object.fromEntries(memorySprites.entries());
  }
  try {
    const raw = window.localStorage.getItem(SPRITE_STUDIO_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, SpriteProject>;
    const out: Record<string, SpriteProject> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v && typeof v === 'object' && typeof v.id === 'string' && Array.isArray(v.frames)) {
        out[k] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function loadAllSpriteProjects(): Record<string, SpriteProject> {
  const dismissed = loadDismissedIds();
  const overrides = loadStoredOverrides();
  const merged: Record<string, SpriteProject> = {};

  for (const preset of DEFAULT_IMPORTED_SPRITES) {
    if (!dismissed.has(preset.id)) {
      merged[preset.id] = cloneSprite(preset);
    }
  }
  for (const [id, proj] of Object.entries(overrides)) {
    merged[id] = cloneSprite(proj);
  }
  return merged;
}

export function getSpriteProject(id: string): SpriteProject | null {
  const all = loadAllSpriteProjects();
  return all[id] ?? null;
}

export function saveSpriteProject(project: SpriteProject): void {
  const cleanFrames = project.frames.filter((f) => typeof f === 'string' && f.trim().length > 32);
  const stamped: SpriteProject = {
    ...project,
    frames: cleanFrames,
    fps: Math.max(1, Math.min(24, Math.round(project.fps || 6))),
    updatedAt: Date.now(),
  };

  if (cleanFrames.length === 0) {
    deleteSpriteProject(stamped.id);
    return;
  }

  const dismissed = loadDismissedIds();
  if (dismissed.delete(stamped.id)) {
    saveDismissedIds(dismissed);
  }

  if (!hasStorage()) {
    memorySprites.set(stamped.id, stamped);
    return;
  }
  try {
    const overrides = loadStoredOverrides();
    overrides[stamped.id] = stamped;
    window.localStorage.setItem(SPRITE_STUDIO_STORAGE_KEY, JSON.stringify(overrides));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function deleteSpriteProject(id: string): void {
  if (DEFAULT_SPRITE_ID_SET.has(id)) {
    const dismissed = loadDismissedIds();
    dismissed.add(id);
    saveDismissedIds(dismissed);
  }

  if (!hasStorage()) {
    memorySprites.delete(id);
    return;
  }
  try {
    const overrides = loadStoredOverrides();
    delete overrides[id];
    window.localStorage.setItem(SPRITE_STUDIO_STORAGE_KEY, JSON.stringify(overrides));
  } catch {
    // Ignore errors
  }
}

export function resetSpritesToDefaultPack(): void {
  memorySprites.clear();
  memoryDismissed.clear();
  if (!hasStorage()) return;
  try {
    window.localStorage.removeItem(SPRITE_STUDIO_STORAGE_KEY);
    window.localStorage.removeItem(SPRITE_DISMISSED_STORAGE_KEY);
  } catch {
    // Ignore errors
  }
}

/** Parses an exported HTML sprite file (`<script id="sprite-studio-data">`) safely */
export function parseSpritesFromHtml(html: string): SpriteProject[] {
  const match = html.match(
    /<script[^>]*id=["']sprite-studio-data["'][^>]*>([\s\S]*?)<\/script>/i,
  );
  if (!match) return [];
  try {
    const parsed = JSON.parse(match[1]) as { sprites?: unknown };
    if (!Array.isArray(parsed.sprites)) return [];
    const out: SpriteProject[] = [];
    for (const raw of parsed.sprites) {
      if (!raw || typeof raw !== 'object') continue;
      const r = raw as Partial<SpriteProject>;
      if (typeof r.id !== 'string' || typeof r.name !== 'string' || !Array.isArray(r.frames)) {
        continue;
      }
      const validFrames = r.frames.filter(
        (f): f is string => typeof f === 'string' && f.startsWith('data:image/') && f.length > 32,
      );
      if (validFrames.length === 0) continue;
      const cat: SpriteCategory =
        r.category === 'character' || r.category === 'tower' || r.category === 'enemy'
          ? r.category
          : 'enemy';
      out.push({
        id: r.id,
        name: r.name,
        category: cat,
        targetKey: (r.targetKey ?? 'custom') as SpriteTargetKey,
        fps: typeof r.fps === 'number' && Number.isFinite(r.fps) ? Math.max(1, Math.min(24, Math.round(r.fps))) : 6,
        frames: validFrames,
        useInGame: r.useInGame !== false,
        updatedAt: typeof r.updatedAt === 'number' ? r.updatedAt : Date.now(),
      });
    }
    return out;
  } catch {
    return [];
  }
}

export function listDrawnSpriteProjects(): SpriteProject[] {
  const all = Object.values(loadAllSpriteProjects());
  return summarizeDrawnSprites(all).items.sort((a, b) => a.updatedAt - b.updatedAt);
}

export function getActiveGameSpriteMap(): Partial<Record<SpriteTargetKey, SpriteProject>> {
  const out: Partial<Record<SpriteTargetKey, SpriteProject>> = {};
  for (const proj of listDrawnSpriteProjects()) {
    if (proj.useInGame && proj.targetKey !== 'custom' && proj.frames.length > 0) {
      out[proj.targetKey] = proj;
    }
  }
  return out;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sanitizeImageSrc(src: string): string {
  if (src.startsWith('data:image/')) return src;
  return '';
}

/**
 * Generates a self-contained HTML showcase containing the EXACT count and breakdown
 * of drawn characters, towers, and enemies, live frame-by-frame animated previews,
 * every individual frame PNG, plus embedded JSON for re-importing into the game.
 */
export function generateSpritesExportHtml(projects: readonly SpriteProject[]): string {
  const { items, counts } = summarizeDrawnSprites(projects);
  const nowStr = new Date().toLocaleString('vi-VN');

  const cardsHtml = items
    .map((item) => {
      const catLabel = CATEGORY_LABELS[item.category];
      const safeName = escapeHtml(item.name);
      const safeFrames = item.frames.map(sanitizeImageSrc).filter(Boolean);
      const firstFrame = safeFrames[0] ?? '';

      const thumbsHtml = safeFrames
        .map(
          (src, idx) =>
            `<div class="frame-box"><img src="${escapeHtml(src)}" alt="${safeName} khung ${idx + 1}" /><span>Khung ${idx + 1}</span></div>`,
        )
        .join('');

      return `
      <section class="card" data-sprite-id="${escapeHtml(item.id)}" data-category="${escapeHtml(item.category)}">
        <div class="card-head">
          <div>
            <span class="cat cat-${escapeHtml(item.category)}">${escapeHtml(catLabel)}</span>
            <h2>${safeName}</h2>
          </div>
          <span class="meta">${safeFrames.length} khung hoạt ảnh · ${item.fps} FPS</span>
        </div>
        <div class="card-body">
          <div class="anim-preview" data-fps="${item.fps}" data-frames='${escapeHtml(JSON.stringify(safeFrames))}'>
            <img src="${escapeHtml(firstFrame)}" alt="${safeName} preview" />
            <div class="anim-badge">Xem thử chuyển động</div>
          </div>
          <div class="frame-strip">${thumbsHtml}</div>
        </div>
      </section>`;
    })
    .join('\n');

  const safeJson = JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      counts,
      sprites: items,
    },
    null,
    2,
  ).replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Đã vẽ ${counts.total} nhân vật / tháp / quái</title>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;background:#f5efe4;color:#2a221d;margin:0;padding:24px;line-height:1.5}
    .wrap{max-width:1020px;margin:0 auto}
    header{background:#fffaf0;border:2px solid #2a221d;border-radius:16px;padding:18px 22px;box-shadow:0 4px 0 #2a221d;margin-bottom:20px}
    h1{margin:0 0 8px;font-size:24px}
    .summary{display:flex;flex-wrap:wrap;gap:10px;font-size:14px;font-weight:700}
    .stat{background:#f4ecde;border:1.5px solid #2a221d;border-radius:10px;padding:4px 10px}
    .card{background:#fffaf0;border:2px solid #2a221d;border-radius:16px;padding:16px;box-shadow:0 3px 0 #2a221d;margin-bottom:16px}
    .card-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}
    .card-head > div{display:flex;align-items:center;gap:8px}
    h2{margin:0;font-size:18px}
    .cat{font-size:11px;font-weight:800;padding:3px 8px;border-radius:8px;border:1.5px solid #2a221d}
    .cat-character{background:#dbeafe;color:#1e3a8a}
    .cat-tower{background:#fef08a;color:#713f12}
    .cat-enemy{background:#fee2e2;color:#991b1b}
    .meta{font-size:13px;color:#6c5b50;font-weight:700}
    .card-body{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start}
    .anim-preview{width:136px;flex:0 0 136px;background:repeating-conic-gradient(#e7decb 0% 25%,#f7f1e3 0% 50%) 50%/16px 16px;border:2px solid #2a221d;border-radius:12px;padding:8px;text-align:center}
    .anim-preview img{width:112px;height:112px;object-fit:contain;display:block;margin:0 auto}
    .anim-badge{font-size:11px;font-weight:800;margin-top:4px;color:#4a3f37}
    .frame-strip{flex:1;min-width:220px;display:flex;flex-wrap:wrap;gap:8px}
    .frame-box{width:88px;background:#f4ecde;border:1.5px solid #cbbda7;border-radius:10px;padding:6px;text-align:center}
    .frame-box img{width:68px;height:68px;object-fit:contain;display:block;margin:0 auto}
    .frame-box span{display:block;font-size:11px;font-weight:700;color:#5b4c42;margin-top:4px}
    details{margin-top:22px;background:#fffaf0;border:2px solid #2a221d;border-radius:14px;padding:14px}
    summary{cursor:pointer;font-weight:800}
    pre{overflow:auto;background:#2a221d;color:#fef08a;padding:14px;border-radius:10px;font-size:12px}
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <h1>Đã vẽ hoàn thành ${counts.total} mẫu (${counts.totalFrames} khung hoạt ảnh)</h1>
      <div class="summary">
        <span class="stat">Nhân vật: ${counts.characters}</span>
        <span class="stat">Tháp: ${counts.towers}</span>
        <span class="stat">Quái vật: ${counts.enemies}</span>
      </div>
      <div style="font-size:13px;color:#6c5b50;margin-top:8px">Xuất lúc: ${escapeHtml(nowStr)} — Gửi file HTML này lại để nạp thẳng vào game!</div>
    </header>
    ${cardsHtml || '<p>Chưa có nhân vật, tháp hay quái nào được vẽ.</p>'}
    <details>
      <summary>Dữ liệu JSON gốc của ${counts.total} mẫu đã vẽ</summary>
      <pre>${escapeHtml(safeJson)}</pre>
    </details>
  </div>
  <script type="application/json" id="sprite-studio-data">${safeJson}</script>
  <script>
    document.querySelectorAll('.anim-preview').forEach(function(box){
      try{
        var frames = JSON.parse(box.getAttribute('data-frames') || '[]');
        var fps = Math.max(1, Number(box.getAttribute('data-fps') || 6));
        if(frames.length <= 1) return;
        var img = box.querySelector('img');
        var i = 0;
        setInterval(function(){
          i = (i + 1) % frames.length;
          img.src = frames[i];
        }, Math.round(1000 / fps));
      }catch(e){}
    });
  </script>
</body>
</html>`;
}
