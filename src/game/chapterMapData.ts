import { PROP_META, type AssetPropId } from './assetManifest';

export type ChapterZoneId = 'meadow' | 'valley' | 'highland';
export type ArenaBiomeId =
  | 'meadow'
  | 'blossom'
  | 'autumn'
  | 'bamboo'
  | 'valley'
  | 'coast'
  | 'sunset'
  | 'canyon'
  | 'ruins'
  | 'highland';
export type ArenaBgKey =
  | 'arenaMeadow'
  | 'arenaBlossom'
  | 'arenaAutumn'
  | 'arenaBamboo'
  | 'arenaValley'
  | 'arenaCoast'
  | 'arenaSunset'
  | 'arenaCanyon'
  | 'arenaRuins'
  | 'arenaHighland';
export type RoadThemeId =
  | 'dirt'
  | 'blossomPath'
  | 'autumnDirt'
  | 'bambooStone'
  | 'riverSand'
  | 'coastSand'
  | 'sunsetDirt'
  | 'canyonSand'
  | 'mossStone'
  | 'highlandCobble';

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

export interface RectBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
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
  biomeId: ArenaBiomeId;
  biomeLabel: string;
  arenaBgKey: ArenaBgKey;
  arenaBgFlip: boolean;
  roadTheme: RoadThemeId;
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
export const ARENA_WIDTH = 1200;
export const ARENA_HEIGHT = 560;

export const CHAPTER_ZONES: readonly ChapterZoneInfo[] = [
  { id: 'meadow', name: 'Đồng Xanh', startStage: 1, endStage: 16, xStart: 0, xEnd: 1200 },
  { id: 'valley', name: 'Thung Lũng Sông', startStage: 17, endStage: 34, xStart: 1200, xEnd: 2400 },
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

interface BiomeSpec {
  biomeId: ArenaBiomeId;
  biomeLabel: string;
  arenaBgKey: ArenaBgKey;
  roadTheme: RoadThemeId;
}

const BIOME_SPECS: Record<ArenaBiomeId, BiomeSpec> = {
  meadow: { biomeId: 'meadow', biomeLabel: 'Đồng cỏ nắng mai', arenaBgKey: 'arenaMeadow', roadTheme: 'dirt' },
  blossom: { biomeId: 'blossom', biomeLabel: 'Vườn anh đào xuân', arenaBgKey: 'arenaBlossom', roadTheme: 'blossomPath' },
  autumn: { biomeId: 'autumn', biomeLabel: 'Rừng phong vàng', arenaBgKey: 'arenaAutumn', roadTheme: 'autumnDirt' },
  bamboo: { biomeId: 'bamboo', biomeLabel: 'Rừng trúc xanh', arenaBgKey: 'arenaBamboo', roadTheme: 'bambooStone' },
  valley: { biomeId: 'valley', biomeLabel: 'Thung lũng suối đá', arenaBgKey: 'arenaValley', roadTheme: 'riverSand' },
  coast: { biomeId: 'coast', biomeLabel: 'Bờ biển vách trắng', arenaBgKey: 'arenaCoast', roadTheme: 'coastSand' },
  sunset: { biomeId: 'sunset', biomeLabel: 'Thảo nguyên hoàng hôn', arenaBgKey: 'arenaSunset', roadTheme: 'sunsetDirt' },
  canyon: { biomeId: 'canyon', biomeLabel: 'Hẻm núi sa mạc', arenaBgKey: 'arenaCanyon', roadTheme: 'canyonSand' },
  ruins: { biomeId: 'ruins', biomeLabel: 'Cổ tự rêu phong', arenaBgKey: 'arenaRuins', roadTheme: 'mossStone' },
  highland: { biomeId: 'highland', biomeLabel: 'Cao nguyên pháo đài', arenaBgKey: 'arenaHighland', roadTheme: 'highlandCobble' },
};

// Interleaved rotation ensuring NO two consecutive stages share the same arena background
const BIOME_ROTATION: readonly ArenaBiomeId[] = [
  'meadow', 'blossom', 'valley', 'autumn', 'coast',
  'bamboo', 'sunset', 'ruins', 'canyon', 'highland',
  'valley', 'sunset', 'blossom', 'bamboo', 'meadow',
  'canyon', 'coast', 'highland', 'autumn', 'ruins',
  'bamboo', 'meadow', 'canyon', 'blossom', 'highland',
  'sunset', 'valley', 'ruins', 'coast', 'autumn',
  'ruins', 'coast', 'sunset', 'canyon', 'meadow',
  'highland', 'autumn', 'valley', 'bamboo', 'blossom',
  'canyon', 'highland', 'meadow', 'ruins', 'sunset',
  'blossom', 'coast', 'bamboo', 'autumn', 'highland',
];

function getBiomeForStage(stage: number): BiomeSpec {
  const id = BIOME_ROTATION[(stage - 1) % BIOME_ROTATION.length] ?? 'meadow';
  return BIOME_SPECS[id];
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
    const p0 =
      i === 1
        ? points[0]
        : { x: (points[i - 1].x + points[i].x) / 2, y: (points[i - 1].y + points[i].y) / 2 };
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

/** Visual bounding rectangle of a bottom-center anchored prop inside 1200x560 coordinates */
export function getPropBounds(id: AssetPropId, x: number, y: number, scale: number): RectBox {
  const meta = PROP_META[id];
  const halfW = (meta.w * scale) / 2;
  return {
    left: x - halfW,
    right: x + halfW,
    top: y - meta.h * scale,
    bottom: y,
  };
}

export function boxesOverlap(a: RectBox, b: RectBox, padding = 0): boolean {
  return !(
    a.right + padding <= b.left ||
    a.left - padding >= b.right ||
    a.bottom + padding <= b.top ||
    a.top - padding >= b.bottom
  );
}

export function distancePointToBox(pt: Point2D, box: RectBox): number {
  const dx = Math.max(box.left - pt.x, 0, pt.x - box.right);
  const dy = Math.max(box.top - pt.y, 0, pt.y - box.bottom);
  return Math.hypot(dx, dy);
}

/** Bounding box occupied by the road-anchored Spawn Gate & Castle Keep + label pills */
export function getLandmarkBoxes(spawn: Point2D, base: Point2D): { spawnBox: RectBox; baseBox: RectBox } {
  return {
    spawnBox: {
      left: spawn.x - 62,
      right: spawn.x + 62,
      top: spawn.y - 92,
      bottom: spawn.y + 38,
    },
    baseBox: {
      left: base.x - 70,
      right: base.x + 70,
      top: base.y - 96,
      bottom: base.y + 40,
    },
  };
}

/** Deterministic PRNG for stable per-stage layouts */
function seededRand(seed: number): () => number {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

/**
 * 6 wide-format TD lane archetypes spanning almost the full 1200x560 clearing (x in 130..1070, y in 185..420).
 * Keeps Spawn Gate & Castle Keep comfortably clear of floating top/bottom HUD bars while maximizing screen fill.
 */
function buildPathForStage(stage: number): Point2D[] {
  const rand = seededRand(stage * 37 + 11);
  const j = (amp: number) => Math.round((rand() - 0.5) * 2 * amp);
  const archetype = (stage - 1) % 6;

  switch (archetype) {
    case 0: // Sweeping wide S-curve (left -> right)
      return [
        { x: 132, y: 225 + j(18) },
        { x: 335, y: 225 + j(18) },
        { x: 455, y: 405 + j(16) },
        { x: 705, y: 405 + j(16) },
        { x: 825, y: 215 + j(18) },
        { x: 1068, y: 215 + j(18) },
      ];
    case 1: // Broad valley U-sweep
      return [
        { x: 132, y: 210 + j(16) },
        { x: 350, y: 210 + j(16) },
        { x: 425, y: 412 + j(14) },
        { x: 800, y: 412 + j(14) },
        { x: 880, y: 255 + j(18) },
        { x: 1068, y: 255 + j(18) },
      ];
    case 2: // Double switchback gauntlet
      return [
        { x: 132, y: 375 + j(16) },
        { x: 315, y: 375 + j(14) },
        { x: 365, y: 205 + j(14) },
        { x: 615, y: 205 + j(14) },
        { x: 665, y: 405 + j(14) },
        { x: 885, y: 405 + j(14) },
        { x: 930, y: 230 + j(16) },
        { x: 1068, y: 230 + j(16) },
      ];
    case 3: // High ridge arch pass
      return [
        { x: 132, y: 392 + j(14) },
        { x: 345, y: 392 + j(16) },
        { x: 480, y: 202 + j(16) },
        { x: 735, y: 202 + j(16) },
        { x: 855, y: 382 + j(16) },
        { x: 1068, y: 382 + j(16) },
      ];
    case 4: // Spacious serpentine ridge
      return [
        { x: 132, y: 216 + j(14) },
        { x: 385, y: 216 + j(14) },
        { x: 355, y: 408 + j(14) },
        { x: 625, y: 408 + j(14) },
        { x: 660, y: 208 + j(14) },
        { x: 900, y: 208 + j(14) },
        { x: 935, y: 378 + j(16) },
        { x: 1068, y: 378 + j(16) },
      ];
    case 5: // Diagonal canyon zig-zag
    default:
      return [
        { x: 132, y: 388 + j(14) },
        { x: 395, y: 388 + j(14) },
        { x: 465, y: 222 + j(14) },
        { x: 740, y: 222 + j(14) },
        { x: 810, y: 398 + j(14) },
        { x: 955, y: 398 + j(14) },
        { x: 970, y: 235 + j(16) },
        { x: 1068, y: 235 + j(16) },
      ];
  }
}

/**
 * Place 4–5 roomy, well-separated tower pads alongside the curved path inside 1200x560.
 * Strict >= 152px center-to-center spacing guarantees pads NEVER crowd or stick together.
 */
function buildTowerSlots(stage: number, pathPoints: readonly Point2D[]): Point2D[] {
  const targetCount = stage <= 15 ? 4 : 5;
  const rand = seededRand(stage * 97 + 53);
  const smoothCurve = sampleSmoothCurve(pathPoints);
  const candidates: Point2D[] = [];

  for (let i = 0; i < pathPoints.length - 1; i++) {
    const a = pathPoints[i];
    const b = pathPoints[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len < 20) continue;
    const nx = -dy / len;
    const ny = dx / len;

    for (const frac of [0.28, 0.5, 0.72]) {
      const mx = a.x + dx * frac;
      const my = a.y + dy * frac;
      for (const side of [-1, 1]) {
        const dist = 84 + rand() * 18;
        const px = Math.round(mx + nx * side * dist);
        const py = Math.round(my + ny * side * dist);
        if (px < 205 || px > 995 || py < 145 || py > 455) continue;
        candidates.push({ x: px, y: py });
      }
    }
  }

  const spawn = pathPoints[0];
  const base = pathPoints[pathPoints.length - 1];
  const { spawnBox, baseBox } = getLandmarkBoxes(spawn, base);

  const chosen: Point2D[] = [];
  const acceptCandidate = (c: Point2D, minPadSpacing: number, minRoad: number, maxRoad: number): boolean => {
    if (c.x < 200 || c.x > 1000 || c.y < 145 || c.y > 455) return false;
    if (Math.hypot(c.x - spawn.x, c.y - spawn.y) < 145) return false;
    if (Math.hypot(c.x - base.x, c.y - base.y) < 150) return false;
    if (distancePointToBox(c, spawnBox) < 52 || distancePointToBox(c, baseBox) < 52) return false;
    const roadDist = getMinDistanceToPolyline(c, smoothCurve);
    if (roadDist < minRoad || roadDist > maxRoad) return false;
    if (chosen.some((other) => Math.hypot(other.x - c.x, other.y - c.y) < minPadSpacing)) return false;
    return true;
  };

  for (const c of candidates) {
    if (chosen.length >= targetCount) break;
    if (acceptCandidate(c, 152, 74, 140)) {
      chosen.push(c);
    }
  }

  if (chosen.length < targetCount) {
    const gridCandidates: Point2D[] = [];
    for (let gy = 148; gy <= 455; gy += 28) {
      for (let gx = 205; gx <= 995; gx += 36) {
        gridCandidates.push({ x: gx, y: gy });
      }
    }
    gridCandidates.sort(
      (a, b) =>
        Math.abs(getMinDistanceToPolyline(a, smoothCurve) - 96) -
        Math.abs(getMinDistanceToPolyline(b, smoothCurve) - 96),
    );
    for (const f of gridCandidates) {
      if (chosen.length >= targetCount) break;
      if (acceptCandidate(f, 150, 70, 195)) {
        chosen.push(f);
      }
    }
  }

  return chosen;
}

export function getStageDifficulty(stage: number): StageDifficulty {
  const clamped = Math.max(1, Math.min(TOTAL_STAGES, Math.round(stage)));
  if (clamped % 10 === 0) return 'Trùm';
  if (clamped % 5 === 0) return 'Khó';
  // Breathing-room easy stages, mixed steady climb, and crisp hard spike stages
  if (
    clamped <= 3 ||
    clamped === 6 ||
    clamped === 11 ||
    clamped === 16 ||
    clamped === 21 ||
    clamped === 26 ||
    clamped === 31 ||
    clamped === 36 ||
    clamped === 41
  ) {
    return 'Dễ';
  }
  if (
    clamped === 8 ||
    clamped === 13 ||
    clamped === 18 ||
    clamped === 23 ||
    clamped === 28 ||
    clamped === 33 ||
    clamped === 38 ||
    clamped === 43 ||
    clamped === 47 ||
    clamped === 48 ||
    clamped === 49
  ) {
    return 'Khó';
  }
  if (clamped >= 42) return 'Tinh anh';
  return 'Vừa';
}

export function getStageTargetSlotCount(stage: number): number {
  const clamped = Math.max(1, Math.min(TOTAL_STAGES, Math.round(stage)));
  const diff = getStageDifficulty(clamped);
  const hash = (clamped * 2654435761) >>> 0;
  if (diff === 'Dễ') return 7 + (hash % 4); // 7..10 pads
  if (diff === 'Vừa') return 6 + (hash % 3); // 6..8 pads
  if (diff === 'Trùm') return 6 + (hash % 3); // 6..8 pads
  if (diff === 'Tinh anh') return 5 + (hash % 3); // 5..7 pads
  return 4 + (hash % 3); // Khó: 4..6 pads
}

function getDifficulty(stage: number, isBoss: boolean): StageDifficulty {
  if (isBoss) return 'Trùm';
  return getStageDifficulty(stage);
}

/** Smooth non-overlapping wave path across 3600x1000 chapter world (safe band y=320..655) */
const Y_WAVE_PATTERN = [
  500, 610, 470, 380, 510, 630, 485, 365, 520, 640,
  465, 380, 505, 615, 460, 390, 535,
  585, 460, 355, 515, 630, 475, 390, 535, 645,
  485, 370, 505, 625, 465, 385, 530, 615,
  500, 390, 535, 635, 475, 365, 515, 620, 455, 385, 530, 630, 470, 385, 505, 430,
];

function getArenaToneFilter(biomeId: ArenaBiomeId, stage: number): string {
  const slight = ((stage % 4) - 1.5) * 1.4;
  switch (biomeId) {
    case 'meadow':
    case 'blossom':
    case 'bamboo':
    case 'coast':
      return `saturate(${103 + slight}%) brightness(${101 + slight * 0.4}%)`;
    case 'autumn':
    case 'sunset':
    case 'canyon':
      return `saturate(${102 + slight}%) brightness(${100 + slight * 0.4}%)`;
    case 'valley':
    case 'ruins':
    case 'highland':
      return `saturate(${102 + slight}%) brightness(${101 + slight * 0.4}%)`;
  }
}

const BIOME_PROP_POOLS: Record<ArenaBiomeId, readonly AssetPropId[]> = {
  meadow: ['treeOak', 'treeBlossom', 'bushDaisy', 'flowersTuft', 'cottageHut', 'windmill', 'wishingWell', 'fence', 'signpostLogs', 'stoneBench', 'lilyPond', 'rock'],
  blossom: ['treeBlossom', 'bushDaisy', 'flowersTuft', 'stoneBench', 'lilyPond', 'lanternPost', 'wishingWell', 'fence', 'cottageHut', 'rock'],
  autumn: ['autumnTree', 'treeOak', 'haystack', 'pumpkinPatch', 'windmill', 'cottageHut', 'mushrooms', 'fence', 'signpostLogs', 'wishingWell', 'rock'],
  bamboo: ['fernsReeds', 'mushrooms', 'lilyPond', 'lanternPost', 'stoneBench', 'rock', 'shrubStones', 'wishingWell', 'ruin', 'signpostLogs'],
  valley: ['treeBlossom', 'treeOak', 'lilyPond', 'fernsReeds', 'flowersTuft', 'mushrooms', 'wishingWell', 'stoneBench', 'scoutTent', 'signpostLogs', 'rock'],
  coast: ['bushDaisy', 'flowersTuft', 'rock', 'shrubStones', 'scoutTent', 'campfire', 'signpostLogs', 'fence', 'stoneBench', 'wishingWell'],
  sunset: ['autumnTree', 'haystack', 'windmill', 'cottageHut', 'scoutTent', 'campfire', 'lanternPost', 'fence', 'rock', 'signpostLogs'],
  canyon: ['rock', 'shrubStones', 'scoutTent', 'campfire', 'ruin', 'obelisk', 'signpostLogs', 'fence', 'haystack'],
  ruins: ['ruin', 'obelisk', 'shrubStones', 'rock', 'treePine', 'fernsReeds', 'mushrooms', 'lanternPost', 'campfire', 'cottageHut'],
  highland: ['obelisk', 'ruin', 'rock', 'shrubStones', 'treePine', 'scoutTent', 'campfire', 'lanternPost', 'signpostLogs', 'fence'],
};

/**
 * Sample 5 points across a prop's bounding rectangle so tall trees/huts never lean over the road.
 */
function propClearOfRoad(box: RectBox, smoothCurve: readonly Point2D[], isGroundDetail: boolean): boolean {
  const minDist = isGroundDetail ? 48 : 54;
  const cx = (box.left + box.right) / 2;
  const cy = (box.top + box.bottom) / 2;
  const samplePts: Point2D[] = [
    { x: cx, y: box.bottom },
    { x: cx, y: cy },
    { x: cx, y: box.top + 8 },
    { x: box.left + 8, y: cy },
    { x: box.right - 8, y: cy },
  ];
  return samplePts.every((pt) => getMinDistanceToPolyline(pt, smoothCurve) >= minDist);
}

/**
 * Compose 11–14 clean, non-overlapping biome-matched decorations inside 1200x560.
 * Strict bounding-box collision prevents any prop from overlapping another prop, tower pad, road, or UI bar.
 */
function buildStageProps(
  stage: number,
  biomeId: ArenaBiomeId,
  pathPoints: readonly Point2D[],
  towerSlots: readonly Point2D[],
): StageProp[] {
  const rand = seededRand(stage * 173 + 29);
  const pool = BIOME_PROP_POOLS[biomeId];
  const smoothCurve = sampleSmoothCurve(pathPoints);
  const targetCount = 11 + (stage % 4); // 11..14 balanced biome props
  const spawn = pathPoints[0];
  const base = pathPoints[pathPoints.length - 1];
  const { spawnBox, baseBox } = getLandmarkBoxes(spawn, base);

  const placed: StageProp[] = [];
  const placedBoxes: RectBox[] = [];

  for (let attempt = 0; attempt < 1100 && placed.length < targetCount; attempt++) {
    const x = Math.round(108 + rand() * (ARENA_WIDTH - 216));
    const y = Math.round(135 + rand() * (ARENA_HEIGHT - 195));
    const id = pool[Math.floor(rand() * pool.length)];
    const meta = PROP_META[id];
    const isGroundDetail = Boolean(meta.isGroundDetail);

    if (id === 'cottageHut' && placed.some((p) => p.id === 'cottageHut')) continue;
    if (id === 'windmill' && placed.some((p) => p.id === 'windmill')) continue;
    if (id === 'lilyPond' && placed.some((p) => p.id === 'lilyPond')) continue;
    if (id === 'signpostLogs' && placed.some((p) => p.id === 'signpostLogs')) continue;

    const scale = Number((0.90 + rand() * 0.24).toFixed(2));
    const box = getPropBounds(id, x, y, scale);

    // Strictly inside wide meadow clearing & safe from floating HUD bars
    if (box.left < 95 || box.right > ARENA_WIDTH - 95) continue;
    if (box.top < 105 || box.bottom > ARENA_HEIGHT - 66) continue;

    if (boxesOverlap(box, spawnBox, 22) || boxesOverlap(box, baseBox, 22)) continue;
    if (towerSlots.some((slot) => distancePointToBox(slot, box) < 52)) continue;
    if (!propClearOfRoad(box, smoothCurve, isGroundDetail)) continue;
    if (placedBoxes.some((otherBox) => boxesOverlap(box, otherBox, 22))) continue;

    const flip = rand() > 0.5;
    placed.push({ id, x, y, scale, flip });
    placedBoxes.push(box);
  }

  placed.sort((a, b) => a.y - b.y);
  return placed;
}

export const CHAPTER_1_STAGES: readonly StageNode[] = Array.from({ length: TOTAL_STAGES }, (_, idx) => {
  const stage = idx + 1;
  const zone = getZoneForStage(stage);
  const biome = getBiomeForStage(stage);
  const isBoss = stage % 10 === 0;
  const xStart = 125;
  const xEnd = WORLD_WIDTH - 125;
  const x = Math.round(xStart + ((xEnd - xStart) * idx) / (TOTAL_STAGES - 1));
  const y = Y_WAVE_PATTERN[idx] ?? 500;
  const pathPoints = buildPathForStage(stage);
  const towerSlots = buildTowerSlots(stage, pathPoints);
  const props = buildStageProps(stage, biome.biomeId, pathPoints, towerSlots);
  const waveCount = Math.min(12, 4 + Math.floor(stage / 6));

  return {
    stage,
    zoneId: zone.id,
    zoneName: zone.name,
    biomeId: biome.biomeId,
    biomeLabel: biome.biomeLabel,
    arenaBgKey: biome.arenaBgKey,
    arenaBgFlip: stage % 2 === 0,
    roadTheme: biome.roadTheme,
    x,
    y,
    isBoss,
    waveCount,
    difficulty: getDifficulty(stage, isBoss),
    starsEarned: 0,
    pathPoints,
    towerSlots,
    props,
    arenaToneFilter: getArenaToneFilter(biome.biomeId, stage),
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
