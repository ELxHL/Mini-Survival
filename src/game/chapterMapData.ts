import type { AssetPropId } from './assetManifest';

export type ChapterZoneId = 'meadow' | 'valley' | 'highland';

export interface ChapterZoneInfo {
  id: ChapterZoneId;
  name: string;
  startStage: number;
  endStage: number;
  xStart: number;
  xEnd: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface StageProp {
  id: AssetPropId;
  x: number;
  y: number;
  scale: number;
  flip: boolean;
}

export type StageDifficulty = 'Dễ' | 'Vừa' | 'Khó' | 'Tinh anh' | 'Trùm';

export interface StageNode {
  stage: number;
  zoneId: ChapterZoneId;
  zoneName: string;
  x: number;
  y: number;
  isBoss: boolean;
  waveCount: number;
  difficulty: StageDifficulty;
  starsEarned: number; // 0..3
  pathPoints: Point2D[];
  towerSlots: Point2D[];
  props: StageProp[];
  arenaToneFilter: string;
}

export const TOTAL_STAGES = 50;
export const WORLD_WIDTH = 3600;
export const WORLD_HEIGHT = 1000;
export const ARENA_WIDTH = 1000;
export const ARENA_HEIGHT = 560;

export const CHAPTER_ZONES: readonly ChapterZoneInfo[] = [
  { id: 'meadow', name: 'Đồng Xanh', startStage: 1, endStage: 17, xStart: 0, xEnd: 1200 },
  { id: 'valley', name: 'Thung Lũng Sông', startStage: 18, endStage: 34, xStart: 1200, xEnd: 2400 },
  { id: 'highland', name: 'Cao Nguyên Pháo Đài', startStage: 35, endStage: 50, xStart: 2400, xEnd: 3600 },
] as const;

export function getZoneForStage(stage: number): ChapterZoneInfo {
  for (const z of CHAPTER_ZONES) {
    if (stage >= z.startStage && stage <= z.endStage) return z;
  }
  return CHAPTER_ZONES[0];
}

export function getZoneForScrollX(x: number): ChapterZoneInfo {
  if (x >= 2400) return CHAPTER_ZONES[2];
  if (x >= 1200) return CHAPTER_ZONES[1];
  return CHAPTER_ZONES[0];
}

/** Distance from point p to segment ab */
function distToSegment(p: Point2D, a: Point2D, b: Point2D): number {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const wx = p.x - a.x;
  const wy = p.y - a.y;
  const lenSq = vx * vx + vy * vy;
  if (lenSq === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, (wx * vx + wy * vy) / lenSq));
  return Math.hypot(p.x - (a.x + t * vx), p.y - (a.y + t * vy));
}

/** Sample dense points along the exact quadratic Bezier curve used by SVG rendering */
export function sampleSmoothCurve(points: readonly Point2D[], stepsPerSeg = 8): Point2D[] {
  if (points.length <= 2) return [...points];
  const out: Point2D[] = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const p0 = i === 1 ? points[0] : { x: (points[i - 1].x + points[i].x) / 2, y: (points[i - 1].y + points[i].y) / 2 };
    const cp = points[i];
    const p2 = { x: (points[i].x + points[i + 1].x) / 2, y: (points[i].y + points[i + 1].y) / 2 };
    for (let s = 1; s <= stepsPerSeg; s++) {
      const t = s / stepsPerSeg;
      const mt = 1 - t;
      out.push({
        x: mt * mt * p0.x + 2 * mt * t * cp.x + t * t * p2.x,
        y: mt * mt * p0.y + 2 * mt * t * cp.y + t * t * p2.y,
      });
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

export function getMinDistanceToPolyline(p: Point2D, polyline: readonly Point2D[]): number {
  let best = Infinity;
  for (let i = 0; i < polyline.length - 1; i++) {
    const d = distToSegment(p, polyline[i], polyline[i + 1]);
    if (d < best) best = d;
  }
  return best;
}

/** Deterministic PRNG for stable per-stage layouts */
function seededRand(seed: number): () => number {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

/** 5 classic readable TD lane archetypes inside 1000x560 open meadow clearing */
function buildPathForStage(stage: number): Point2D[] {
  const rand = seededRand(stage * 37 + 11);
  const j = (amp: number) => Math.round((rand() - 0.5) * 2 * amp);
  const archetype = (stage - 1) % 5;

  switch (archetype) {
    case 0: // Gentle S-curve (left → right)
      return [
        { x: 96, y: 205 + j(22) },
        { x: 260, y: 205 + j(26) },
        { x: 350, y: 365 + j(22) },
        { x: 560, y: 365 + j(24) },
        { x: 650, y: 195 + j(22) },
        { x: 904, y: 195 + j(22) },
      ];
    case 1: // Wide U-turn valley sweep
      return [
        { x: 96, y: 185 + j(18) },
        { x: 290, y: 185 + j(22) },
        { x: 340, y: 405 + j(18) },
        { x: 685, y: 405 + j(18) },
        { x: 735, y: 255 + j(20) },
        { x: 904, y: 255 + j(20) },
      ];
    case 2: // Double switchback
      return [
        { x: 96, y: 345 + j(20) },
        { x: 270, y: 345 + j(20) },
        { x: 295, y: 175 + j(18) },
        { x: 525, y: 175 + j(18) },
        { x: 555, y: 395 + j(18) },
        { x: 760, y: 395 + j(18) },
        { x: 785, y: 215 + j(18) },
        { x: 904, y: 215 + j(18) },
      ];
    case 3: // High arch meadow pass
      return [
        { x: 96, y: 390 + j(18) },
        { x: 295, y: 390 + j(20) },
        { x: 405, y: 185 + j(20) },
        { x: 625, y: 185 + j(20) },
        { x: 710, y: 375 + j(18) },
        { x: 904, y: 375 + j(18) },
      ];
    case 4: // Serpentine gauntlet (boss friendly)
    default:
      return [
        { x: 96, y: 175 + j(16) },
        { x: 330, y: 175 + j(16) },
        { x: 330, y: 300 + j(14) },
        { x: 185, y: 300 + j(14) },
        { x: 185, y: 425 + j(14) },
        { x: 775, y: 425 + j(14) },
        { x: 775, y: 255 + j(18) },
        { x: 904, y: 255 + j(18) },
      ];
  }
}

/** Generate 6–8 balanced non-overlapping tower build pads right alongside the smooth curved path */
function buildTowerSlots(stage: number, pathPoints: readonly Point2D[]): Point2D[] {
  const targetCount = stage >= 35 ? 8 : stage >= 15 ? 7 : 6;
  const rand = seededRand(stage * 97 + 53);
  const smoothCurve = sampleSmoothCurve(pathPoints);
  const candidates: Point2D[] = [];

  // Sample offsets on both sides of each path segment for great firing coverage
  for (let i = 0; i < pathPoints.length - 1; i++) {
    const a = pathPoints[i];
    const b = pathPoints[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len < 10) continue;
    const nx = -dy / len;
    const ny = dx / len;

    for (const frac of [0.28, 0.5, 0.74]) {
      const mx = a.x + dx * frac;
      const my = a.y + dy * frac;
      for (const side of [-1, 1]) {
        const dist = 80 + rand() * 16;
        const px = Math.round(mx + nx * side * dist);
        const py = Math.round(my + ny * side * dist);
        if (px < 175 || px > 825 || py < 120 || py > 475) continue;
        candidates.push({ x: px, y: py });
      }
    }
  }

  const spawn = pathPoints[0];
  const base = pathPoints[pathPoints.length - 1];

  // Filter candidates guaranteeing safe clearance from the actual smooth road curve, landmarks, AND between pads
  const chosen: Point2D[] = [];
  for (const c of candidates) {
    if (chosen.length >= targetCount) break;
    if (Math.hypot(c.x - spawn.x, c.y - spawn.y) < 105) continue;
    if (Math.hypot(c.x - base.x, c.y - base.y) < 110) continue;
    const roadDist = getMinDistanceToPolyline(c, smoothCurve);
    if (roadDist < 62 || roadDist > 138) continue;
    const tooClose = chosen.some((other) => Math.hypot(other.x - c.x, other.y - c.y) < 84);
    if (tooClose) continue;
    chosen.push(c);
  }

  // Deterministic safe clearing grid fallback so even tight serpentine lanes always yield 6+ clean pads
  if (chosen.length < targetCount) {
    const gridCandidates: Point2D[] = [];
    for (let gy = 112; gy <= 486; gy += 42) {
      for (let gx = 165; gx <= 835; gx += 58) {
        gridCandidates.push({ x: gx, y: gy });
      }
    }
    gridCandidates.sort(
      (a, b) =>
        Math.abs(getMinDistanceToPolyline(a, smoothCurve) - 82) -
        Math.abs(getMinDistanceToPolyline(b, smoothCurve) - 82),
    );
    for (const f of gridCandidates) {
      if (chosen.length >= targetCount) break;
      if (Math.hypot(f.x - spawn.x, f.y - spawn.y) < 102) continue;
      if (Math.hypot(f.x - base.x, f.y - base.y) < 106) continue;
      const d = getMinDistanceToPolyline(f, smoothCurve);
      if (d < 58 || d > 195) continue;
      if (chosen.some((other) => Math.hypot(other.x - f.x, other.y - f.y) < 80)) continue;
      chosen.push(f);
    }
  }

  return chosen;
}

function getDifficulty(stage: number, isBoss: boolean): StageDifficulty {
  if (isBoss) return 'Trùm';
  if (stage <= 10) return 'Dễ';
  if (stage <= 24) return 'Vừa';
  if (stage <= 39) return 'Khó';
  return 'Tinh anh';
}

/** Curated vertical rhythm matching natural map hills, bridges, and plazas across 3600px width */
const Y_WAVE_PATTERN = [
  510, 625, 480, 390, 520, 640, 495, 370, 530, 650,
  470, 385, 515, 620, 465, 395, 540,
  590, 465, 360, 525, 640, 480, 395, 545, 655,
  490, 375, 510, 635, 470, 390, 540, 625,
  505, 395, 545, 645, 480, 370, 520, 630, 460, 390, 535, 640, 475, 390, 510, 430,
];

function getArenaToneFilter(zoneId: ChapterZoneId, stage: number): string {
  const slight = ((stage % 5) - 2) * 1.5;
  switch (zoneId) {
    case 'meadow':
      return `saturate(${104 + slight}%) brightness(${101 + slight * 0.5}%)`;
    case 'valley':
      return `hue-rotate(${8 + slight * 0.8}deg) saturate(${98 + slight}%) brightness(${98}%)`;
    case 'highland':
      return `hue-rotate(${-8 + slight * 0.8}deg) saturate(${94 + slight}%) brightness(${100}%)`;
  }
}

const ZONE_PROP_POOLS: Record<ChapterZoneId, readonly AssetPropId[]> = {
  meadow: [
    'treeOak',
    'treeBlossom',
    'autumnTree',
    'bushDaisy',
    'flowersTuft',
    'mushrooms',
    'cottageHut',
    'windmill',
    'wishingWell',
    'haystack',
    'pumpkinPatch',
    'signpostLogs',
    'fence',
    'lilyPond',
    'stoneBench',
    'rock',
  ],
  valley: [
    'treeOak',
    'treePine',
    'autumnTree',
    'bushDaisy',
    'fernsReeds',
    'flowersTuft',
    'mushrooms',
    'lilyPond',
    'scoutTent',
    'campfire',
    'lanternPost',
    'wishingWell',
    'signpostLogs',
    'stoneBench',
    'rock',
  ],
  highland: [
    'treePine',
    'autumnTree',
    'shrubStones',
    'rock',
    'ruin',
    'obelisk',
    'fernsReeds',
    'scoutTent',
    'campfire',
    'lanternPost',
    'signpostLogs',
    'cottageHut',
    'fence',
  ],
};

/** Soft low-profile ground foliage props allowed to tuck closer to path borders for natural blending */
const GROUND_DETAIL_IDS = new Set<AssetPropId>([
  'flowersTuft',
  'shrubStones',
  'fernsReeds',
  'mushrooms',
  'bushDaisy',
  'pumpkinPatch',
  'campfire',
  'stoneBench',
  'lilyPond',
]);

/**
 * Compose 18–24 unique depth-sorted storybook props per stage from the external AI prop library.
 * Strictly avoids enemy roads, spawn gate, castle base, and tower placement pads while
 * eliminating sparse empty grass voids.
 */
function buildStageProps(
  stage: number,
  zoneId: ChapterZoneId,
  pathPoints: readonly Point2D[],
  towerSlots: readonly Point2D[],
): StageProp[] {
  const rand = seededRand(stage * 173 + 29);
  const pool = ZONE_PROP_POOLS[zoneId];
  const smoothCurve = sampleSmoothCurve(pathPoints);
  const targetCount = 19 + (stage % 5);
  const spawn = pathPoints[0];
  const base = pathPoints[pathPoints.length - 1];
  const placed: StageProp[] = [];

  for (let attempt = 0; attempt < 650 && placed.length < targetCount; attempt++) {
    const x = Math.round(52 + rand() * (ARENA_WIDTH - 104));
    const y = Math.round(88 + rand() * (ARENA_HEIGHT - 120));
    const id = pool[Math.floor(rand() * pool.length)];
    const isGroundDetail = GROUND_DETAIL_IDS.has(id);

    // Limit cottages to max 2 per stage so they read as cozy focal points
    if (id === 'cottageHut' && placed.filter((p) => p.id === 'cottageHut').length >= 2) continue;
    // Limit signposts to max 1 per stage
    if (id === 'signpostLogs' && placed.some((p) => p.id === 'signpostLogs')) continue;

    // Keep generously clear of spawn gate, castle base, and their label badges underneath
    if (Math.hypot(x - spawn.x, y - spawn.y) < (isGroundDetail ? 96 : 118)) continue;
    if (Math.hypot(x - base.x, y - base.y) < (isGroundDetail ? 102 : 128)) continue;
    if (Math.abs(x - base.x) < 88 && y >= base.y && y <= base.y + 115) continue;
    if (Math.abs(x - spawn.x) < 84 && y >= spawn.y && y <= spawn.y + 110) continue;

    // Low grass tufts tuck nicely near road edge; tall trees/huts stand well clear
    const minRoad = isGroundDetail ? 56 : 78;
    if (getMinDistanceToPolyline({ x, y }, smoothCurve) < minRoad) continue;
    if (!isGroundDetail && getMinDistanceToPolyline({ x, y: y - 24 }, smoothCurve) < 62) continue;

    // Keep clear of tower placement pads
    const minSlot = isGroundDetail ? 60 : 76;
    if (towerSlots.some((slot) => Math.hypot(slot.x - x, slot.y - y) < minSlot)) continue;

    // Natural clustering without messy overlapping trunks
    const minPropDist = isGroundDetail ? 52 : 66;
    if (placed.some((p) => Math.hypot(p.x - x, p.y - y) < minPropDist)) continue;

    const scale = Number((isGroundDetail ? 0.78 + rand() * 0.34 : 0.78 + rand() * 0.30).toFixed(2));
    const flip = rand() > 0.5;
    placed.push({ id, x, y, scale, flip });
  }

  // Depth-sort by vertical ground position (painter's order)
  placed.sort((a, b) => a.y - b.y);
  return placed;
}

export const CHAPTER_1_STAGES: readonly StageNode[] = Array.from({ length: TOTAL_STAGES }, (_, idx) => {
  const stage = idx + 1;
  const zone = getZoneForStage(stage);
  const isBoss = stage % 10 === 0;
  const xStart = 115;
  const xEnd = WORLD_WIDTH - 135;
  const x = Math.round(xStart + ((xEnd - xStart) * idx) / (TOTAL_STAGES - 1));
  const y = Y_WAVE_PATTERN[idx] ?? 500;
  const pathPoints = buildPathForStage(stage);
  const towerSlots = buildTowerSlots(stage, pathPoints);
  const props = buildStageProps(stage, zone.id, pathPoints, towerSlots);
  const waveCount = Math.min(12, 4 + Math.floor(stage / 6));

  return {
    stage,
    zoneId: zone.id,
    zoneName: zone.name,
    x,
    y,
    isBoss,
    waveCount,
    difficulty: getDifficulty(stage, isBoss),
    starsEarned: 0,
    pathPoints,
    towerSlots,
    props,
    arenaToneFilter: getArenaToneFilter(zone.id, stage),
  };
});

export function getStageByNumber(stage: number): StageNode {
  const clamped = Math.max(1, Math.min(TOTAL_STAGES, Math.round(stage)));
  return CHAPTER_1_STAGES[clamped - 1];
}

export function buildSmoothSvgPath(points: readonly Point2D[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i].x + points[i + 1].x) / 2;
    const midY = (points[i].y + points[i + 1].y) / 2;
    d += ` Q ${points[i].x} ${points[i].y} ${midX} ${midY}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x} ${last.y}`;
  return d;
}
