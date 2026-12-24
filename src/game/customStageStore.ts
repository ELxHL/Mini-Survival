import { GAME_ASSETS, PROP_META, type AssetPropId } from './assetManifest';
import type { Point2D } from './chapterMapData';
import {
  BIOME_PALETTES,
  MOD_MAP_H,
  MOD_MAP_W,
  buildSmoothSvgPath,
  generateModularStageMap,
  type ModularBiomeId,
  type ModularBridge,
  type ModularMapData,
  type ModularProp,
} from './modularMapGen';

/**
 * Pure client-side custom stage model, localStorage persistence, converter
 * to live playable ModularMapData, and standalone HTML report exporter.
 */

export const CUSTOM_STAGES_STORAGE_KEY = 'td-custom-stages-v1';

export interface CustomStageProp {
  uid: string;
  id: AssetPropId;
  x: number;
  y: number;
  scale: number;
  flipX: boolean;
}

export interface CustomStageData {
  stage: number;
  biomeId: ModularBiomeId;
  roadKind: 'dirt' | 'stone';
  streamKind: 'water' | 'lava';
  lowerCtrl: Point2D[];
  upperCtrl: Point2D[];
  streamCtrl: Point2D[];
  towerSlots: [Point2D, Point2D, Point2D];
  props: CustomStageProp[];
  updatedAt: number;
}

/** Smoothly sample a user-drawn polyline via Catmull-Rom so road & enemy paths match 1:1 */
export function sampleEditorSpline(
  controls: readonly Point2D[],
  samplesPerSeg = 7,
  clampToPlay = true,
): Point2D[] {
  if (controls.length < 2) return controls.map((p) => ({ x: p.x, y: p.y }));
  if (controls.length === 2) {
    const out: Point2D[] = [];
    for (let i = 0; i <= samplesPerSeg; i++) {
      const t = i / samplesPerSeg;
      out.push({
        x: Math.round((controls[0].x + (controls[1].x - controls[0].x) * t) * 10) / 10,
        y: Math.round((controls[0].y + (controls[1].y - controls[0].y) * t) * 10) / 10,
      });
    }
    return out;
  }

  const pts: Point2D[] = [];
  const n = controls.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = controls[Math.max(0, i - 1)];
    const p1 = controls[i];
    const p2 = controls[i + 1];
    const p3 = controls[Math.min(n - 1, i + 2)];
    for (let s = 0; s < samplesPerSeg; s++) {
      const t = s / samplesPerSeg;
      const t2 = t * t;
      const t3 = t2 * t;
      const x =
        0.5 *
        (2 * p1.x +
          (-p0.x + p2.x) * t +
          (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
          (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
      const y =
        0.5 *
        (2 * p1.y +
          (-p0.y + p2.y) * t +
          (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
          (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
      pts.push({
        x: clampToPlay ? Math.max(20, Math.min(MOD_MAP_W - 20, Math.round(x * 10) / 10)) : Math.round(x * 10) / 10,
        y: clampToPlay ? Math.max(28, Math.min(MOD_MAP_H - 28, Math.round(y * 10) / 10)) : Math.round(y * 10) / 10,
      });
    }
  }
  pts.push({ ...controls[n - 1] });
  return pts;
}

function segmentIntersect(a: Point2D, b: Point2D, c: Point2D, d: Point2D): Point2D | null {
  const s1x = b.x - a.x;
  const s1y = b.y - a.y;
  const s2x = d.x - c.x;
  const s2y = d.y - c.y;
  const denom = -s2x * s1y + s1x * s2y;
  if (Math.abs(denom) < 0.0001) return null;
  const s = (-s1y * (a.x - c.x) + s1x * (a.y - c.y)) / denom;
  const t = (s2x * (a.y - c.y) - s2y * (a.x - c.x)) / denom;
  if (s >= 0 && s <= 1 && t >= 0 && t <= 1) {
    return { x: a.x + t * s1x, y: a.y + t * s1y };
  }
  return null;
}

function computeAutoBridges(
  lanes: readonly (readonly Point2D[])[],
  stream: readonly Point2D[],
  kind: 'wood' | 'stone',
): ModularBridge[] {
  if (stream.length < 2) return [];
  const bridges: ModularBridge[] = [];
  for (const lane of lanes) {
    if (lane.length < 2) continue;
    for (let i = 0; i < lane.length - 1; i++) {
      const a = lane[i];
      const b = lane[i + 1];
      for (let j = 0; j < stream.length - 1; j++) {
        const hit = segmentIntersect(a, b, stream[j], stream[j + 1]);
        if (!hit) continue;
        if (bridges.some((br) => Math.hypot(br.x - hit.x, br.y - hit.y) < 70)) continue;
        bridges.push({
          x: Math.round(hit.x * 10) / 10,
          y: Math.round(hit.y * 10) / 10,
          angleDeg: Math.round(((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI) * 10) / 10,
          width: 84,
          kind,
        });
      }
    }
  }
  return bridges;
}

/** Creates a totally blank starter stage so the user paints ground, path, river & props freely */
export function buildBlankCustomStage(
  stage: number,
  biomeId: ModularBiomeId = 'meadow',
): CustomStageData {
  const palette = BIOME_PALETTES[biomeId];
  return {
    stage,
    biomeId,
    roadKind: palette.roadTex === GAME_ASSETS.textures.roadStone ? 'stone' : 'dirt',
    streamKind: palette.streamKind,
    lowerCtrl: [],
    upperCtrl: [],
    streamCtrl: [],
    towerSlots: [
      { x: 320, y: 260 },
      { x: 500, y: 260 },
      { x: 680, y: 260 },
    ],
    props: [],
    updatedAt: Date.now(),
  };
}

/** Converts an existing generated stage into editable control points */
export function seedCustomFromExistingStage(stage: number): CustomStageData {
  const mod = generateModularStageMap(stage);
  const pickEven = (pts: readonly Point2D[], count: number): Point2D[] => {
    if (pts.length <= count) return pts.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) }));
    const res: Point2D[] = [];
    for (let i = 0; i < count; i++) {
      const idx = Math.round((i / (count - 1)) * (pts.length - 1));
      res.push({ x: Math.round(pts[idx].x), y: Math.round(pts[idx].y) });
    }
    return res;
  };

  return {
    stage,
    biomeId: mod.biome.id,
    roadKind: mod.biome.roadTex === GAME_ASSETS.textures.roadStone ? 'stone' : 'dirt',
    streamKind: mod.biome.streamKind,
    lowerCtrl: pickEven(mod.lowerLane, 7),
    upperCtrl: mod.upperLane ? pickEven(mod.upperLane, 7) : [],
    streamCtrl: mod.streamPoints ? pickEven(mod.streamPoints, 5) : [],
    towerSlots: [
      { x: Math.round(mod.towerSlots[0].x), y: Math.round(mod.towerSlots[0].y) },
      { x: Math.round(mod.towerSlots[1].x), y: Math.round(mod.towerSlots[1].y) },
      { x: Math.round(mod.towerSlots[2].x), y: Math.round(mod.towerSlots[2].y) },
    ],
    props: mod.props.map((p, idx) => ({
      uid: `seed-${stage}-${idx}`,
      id: p.id,
      x: Math.round(p.x),
      y: Math.round(p.y),
      scale: Number((p.w / Math.max(1, PROP_META[p.id].w)).toFixed(2)),
      flipX: p.flipX,
    })),
    updatedAt: Date.now(),
  };
}

/** Converts user's CustomStageData straight into live ModularMapData (reusing the exact same fast renderer & baker!) */
export function buildModularDataFromCustom(data: CustomStageData): ModularMapData {
  const baseBiome = BIOME_PALETTES[data.biomeId] ?? BIOME_PALETTES.meadow;
  const biome = {
    ...baseBiome,
    roadTex: data.roadKind === 'stone' ? GAME_ASSETS.textures.roadStone : GAME_ASSETS.textures.roadDirt,
    roadScale: data.roadKind === 'stone' ? 132 : 158,
    streamTex: data.streamKind === 'lava' ? GAME_ASSETS.textures.lava : GAME_ASSETS.textures.water,
    streamKind: data.streamKind,
    bridgeKind: (data.roadKind === 'stone' || data.streamKind === 'lava' ? 'stone' : 'wood') as 'wood' | 'stone',
    streamBankHex: data.streamKind === 'lava' ? '#29150d' : baseBiome.streamBankHex,
    streamEdgeHex: data.streamKind === 'lava' ? '#8a3c1d' : baseBiome.streamEdgeHex,
  };

  const lowerLane = data.lowerCtrl.length >= 2 ? sampleEditorSpline(data.lowerCtrl, 7, true) : [];
  const upperLane = data.upperCtrl.length >= 2 ? sampleEditorSpline(data.upperCtrl, 7, true) : undefined;
  const streamPoints = data.streamCtrl.length >= 2 ? sampleEditorSpline(data.streamCtrl, 7, false) : undefined;

  const bridges = streamPoints
    ? computeAutoBridges(upperLane ? [lowerLane, upperLane] : [lowerLane], streamPoints, biome.bridgeKind)
    : [];

  const props: ModularProp[] = data.props
    .map((p, idx) => {
      const meta = PROP_META[p.id] ?? PROP_META.treeOak;
      return {
        id: p.id,
        x: Math.round(p.x),
        y: Math.round(p.y),
        w: Math.round(meta.w * p.scale),
        h: Math.round(meta.h * p.scale),
        flipX: p.flipX,
        isGroundDetail: Boolean(meta.isGroundDetail),
        swaySeed: (idx * 1.7) % (Math.PI * 2),
      };
    })
    .sort((a, b) => a.y - b.y);

  const spawnPt: Point2D =
    lowerLane.length > 0
      ? lowerLane[0]
      : data.lowerCtrl.length === 1
        ? data.lowerCtrl[0]
        : { x: 64, y: 274 };
  const exitPt: Point2D =
    lowerLane.length > 0
      ? lowerLane[lowerLane.length - 1]
      : data.lowerCtrl.length === 1
        ? data.lowerCtrl[0]
        : { x: 936, y: 274 };

  return {
    stage: data.stage,
    biome,
    archetype: 'custom',
    lowerLane,
    upperLane,
    streamPoints,
    streamWidth: 46,
    roadWidth: 64,
    bridges,
    towerSlots: [
      { x: Math.round(data.towerSlots[0].x), y: Math.round(data.towerSlots[0].y) },
      { x: Math.round(data.towerSlots[1].x), y: Math.round(data.towerSlots[1].y) },
      { x: Math.round(data.towerSlots[2].x), y: Math.round(data.towerSlots[2].y) },
    ],
    spawnPt,
    exitPt,
    groundPatches: [
      { x: 160, y: 120, rx: 190, ry: 120, rotDeg: -14, color: biome.patchHexA },
      { x: 520, y: 95, rx: 220, ry: 110, rotDeg: 10, color: biome.patchHexB },
      { x: 840, y: 180, rx: 185, ry: 130, rotDeg: -8, color: biome.patchHexA },
      { x: 240, y: 420, rx: 210, ry: 125, rotDeg: 16, color: biome.patchHexB },
      { x: 610, y: 430, rx: 230, ry: 135, rotDeg: -12, color: biome.patchHexA },
      { x: 860, y: 440, rx: 175, ry: 115, rotDeg: 6, color: biome.patchHexB },
    ],
    props,
  };
}

// --- Safe localStorage persistence (gracefully skipped in Node tests) ---

let memoryStages = new Map<number, CustomStageData>();

function hasStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function loadAllCustomStages(): Record<number, CustomStageData> {
  if (!hasStorage()) {
    return Object.fromEntries(memoryStages.entries());
  }
  try {
    const raw = window.localStorage.getItem(CUSTOM_STAGES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, CustomStageData>;
    const out: Record<number, CustomStageData> = {};
    for (const [k, v] of Object.entries(parsed)) {
      const n = Number(k);
      if (Number.isFinite(n) && n >= 1 && n <= 50 && v && typeof v === 'object') {
        out[n] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function getCustomStage(stage: number): CustomStageData | null {
  const all = loadAllCustomStages();
  return all[stage] ?? null;
}

export function saveCustomStage(data: CustomStageData): void {
  const stamped: CustomStageData = { ...data, updatedAt: Date.now() };
  if (!hasStorage()) {
    memoryStages.set(stamped.stage, stamped);
    return;
  }
  try {
    const all = loadAllCustomStages();
    all[stamped.stage] = stamped;
    window.localStorage.setItem(CUSTOM_STAGES_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function deleteCustomStage(stage: number): void {
  if (!hasStorage()) {
    memoryStages.delete(stage);
    return;
  }
  try {
    const all = loadAllCustomStages();
    delete all[stage];
    window.localStorage.setItem(CUSTOM_STAGES_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Ignore errors
  }
}

export function listCustomStageNumbers(): number[] {
  return Object.keys(loadAllCustomStages())
    .map(Number)
    .filter((n) => Number.isFinite(n))
    .sort((a, b) => a - b);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Generates a self-contained, human-readable HTML report containing visual SVG
 * previews of every edited stage PLUS the exact embedded JSON payload so the
 * user can hand this single HTML file right back to the builder.
 */
export function generateStagesExportHtml(stages: readonly CustomStageData[]): string {
  const sorted = [...stages].sort((a, b) => a.stage - b.stage);
  const stageNums = sorted.map((s) => s.stage).join(', ');
  const nowStr = new Date().toLocaleString('vi-VN');

  const cardsHtml = sorted
    .map((st) => {
      const mod = buildModularDataFromCustom(st);
      const lowerD = buildSmoothSvgPath(mod.lowerLane);
      const upperD = mod.upperLane ? buildSmoothSvgPath(mod.upperLane) : '';
      const streamD = mod.streamPoints ? buildSmoothSvgPath(mod.streamPoints) : '';
      const roadColor = st.roadKind === 'stone' ? '#d4cab6' : '#d8a665';
      const streamColor = st.streamKind === 'lava' ? '#f97316' : '#38bdf8';

      const propsSvg = mod.props
        .map((p) => {
          const isTree = p.id.toLowerCase().includes('tree');
          return `<circle cx="${p.x}" cy="${p.y - 6}" r="${isTree ? 14 : 8}" fill="${isTree ? '#2f7d3a' : '#78716c'}" opacity="0.85" />`;
        })
        .join('');

      const towersSvg = mod.towerSlots
        .map(
          (t, idx) =>
            `<g><circle cx="${t.x}" cy="${t.y}" r="22" fill="#fffaf0" stroke="#2a221d" stroke-width="5" /><text x="${t.x}" y="${t.y + 8}" text-anchor="middle" font-size="22" font-weight="800" fill="#2a221d">${idx + 1}</text></g>`,
        )
        .join('');

      const flagSvg =
        mod.lowerLane.length >= 2
          ? `<g transform="translate(${mod.exitPt.x},${mod.exitPt.y})"><line x1="0" y1="0" x2="0" y2="-44" stroke="#2a221d" stroke-width="6"/><polygon points="0,-44 36,-32 0,-18" fill="#ef4444" stroke="#2a221d" stroke-width="3"/></g>`
          : '';

      const previewSvg = `
        <svg viewBox="0 0 1000 560" width="100%" style="display:block;border-radius:10px;border:2px solid #2a221d;background:${escapeHtml(mod.biome.backdropHex)}">
          ${streamD ? `<path d="${streamD}" fill="none" stroke="${streamColor}" stroke-width="48" stroke-linecap="round" stroke-linejoin="round" />` : ''}
          ${upperD ? `<path d="${upperD}" fill="none" stroke="#2a221d" stroke-width="76" stroke-linecap="round" stroke-linejoin="round" /><path d="${upperD}" fill="none" stroke="${roadColor}" stroke-width="64" stroke-linecap="round" stroke-linejoin="round" />` : ''}
          ${lowerD ? `<path d="${lowerD}" fill="none" stroke="#2a221d" stroke-width="76" stroke-linecap="round" stroke-linejoin="round" /><path d="${lowerD}" fill="none" stroke="${roadColor}" stroke-width="64" stroke-linecap="round" stroke-linejoin="round" />` : ''}
          ${propsSvg}
          ${towersSvg}
          ${flagSvg}
        </svg>
      `;

      return `
        <section class="card">
          <div class="card-head">
            <h2>Màn ${st.stage} · ${escapeHtml(mod.biome.label)}</h2>
            <span class="meta">Đường: ${st.lowerCtrl.length + st.upperCtrl.length} điểm · Sông: ${st.streamCtrl.length} điểm · Cầu: ${mod.bridges.length} · Đồ vật: ${st.props.length}</span>
          </div>
          ${previewSvg}
          <p class="detail">
            Nền: <b>${escapeHtml(mod.biome.label)}</b> |
            Loại đường: <b>${st.roadKind === 'stone' ? 'Đá cuội' : 'Đất'}</b> |
            Loại nước: <b>${st.streamKind === 'lava' ? 'Dung nham' : 'Sông nước'}</b> |
            3 tháp: ${st.towerSlots.map((t, i) => `T${i + 1}(${t.x},${t.y})`).join(', ')}
          </p>
        </section>
      `;
    })
    .join('\n');

  const safeJson = JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), stages: sorted }, null, 2).replace(
    /</g,
    '\\u003c',
  );

  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Danh sách ${sorted.length} màn đã sửa</title>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;background:#f5efe4;color:#2a221d;margin:0;padding:24px;line-height:1.5}
    .wrap{max-width:980px;margin:0 auto}
    header{background:#fffaf0;border:2px solid #2a221d;border-radius:16px;padding:18px 22px;box-shadow:0 4px 0 #2a221d;margin-bottom:20px}
    h1{margin:0 0 6px;font-size:24px}
    .card{background:#fffaf0;border:2px solid #2a221d;border-radius:16px;padding:16px;box-shadow:0 3px 0 #2a221d;margin-bottom:18px}
    .card-head{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:10px}
    h2{margin:0;font-size:18px}
    .meta{font-size:13px;color:#6c5b50;font-weight:600}
    .detail{font-size:13px;color:#4a3f37;margin:10px 0 0}
    details{margin-top:24px;background:#fffaf0;border:2px solid #2a221d;border-radius:14px;padding:14px}
    summary{cursor:pointer;font-weight:800}
    pre{overflow:auto;background:#2a221d;color:#fef08a;padding:14px;border-radius:10px;font-size:12px}
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <h1>Đã hoàn thành sửa ${sorted.length} màn chơi</h1>
      <div>Các màn đã sửa: <b>${escapeHtml(stageNums || 'Chưa có màn nào')}</b></div>
      <div style="font-size:13px;color:#6c5b50;margin-top:4px">Xuất lúc: ${escapeHtml(nowStr)} — Gửi file HTML này lại để áp dụng trực tiếp vào game!</div>
    </header>
    ${cardsHtml || '<p>Chưa có màn nào được lưu.</p>'}
    <details>
      <summary>Dữ liệu JSON gốc của các màn đã sửa (tự động đọc)</summary>
      <pre>${escapeHtml(safeJson)}</pre>
    </details>
  </div>
  <script type="application/json" id="stage-editor-data">${safeJson}</script>
</body>
</html>`;
}
