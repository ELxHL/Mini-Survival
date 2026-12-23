import { PROP_META, type AssetPropId } from './assetManifest';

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

/** Visual bounding rectangle of a bottom-center anchored prop inside 1000x560 coordinates */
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
      left: spawn.x - 54,
      right: spawn.x + 54,
      top: spawn.y - 84,
      bottom: spawn.y + 34,
    },
    baseBox: {
      left: base.x - 62,
      right: base.x + 62,
      top: base.y - 88,
      bottom: base.y + 36,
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
 * 5 clean TD lane archetypes strictly inside safe sunlit clearing (y in 205..405, x in 148..852).
 * Guarantees neither Spawn Gate nor Castle Keep ever climbs into the top HUD or hits fences.
 */
function buildPathForStage(stage: number): Point2D[] {
  const rand = seededRand(stage * 37 + 11);
  const j = (amp: number) => Math.round((rand() - 0.5) * 2 * amp);
  const archetype = (stage - 1) % 5;

  switch (archetype) {
    case 0: // Gentle S-curve (left -> right)
      return [
        { x: 148, y: 238 + j(16) },
        { x: 300, y: 238 + j(18) },
        { x: 390, y: 382 + j(16) },
        { x: 585, y: 382 + j(16) },
        { x: 675, y: 228 + j(16) },
        { x: 852, y: 228 + j(16) },
      ];
    case 1: // Wide U-turn valley sweep
      return [
        { x: 148, y: 232 + j(14) },
        { x: 315, y: 232 + j(16) },
        { x: 375, y: 396 + j(14) },
        { x: 665, y: 396 + j(14) },
        { x: 725, y: 266 + j(16) },
        { x: 852, y: 266 + j(16) },
      ];
    case 2: // Double switchback
      return [
        { x: 148, y: 356 + j(16) },
        { x: 288, y: 356 + j(14) },
        { x: 325, y: 218 + j(12) },
        { x: 515, y: 218 + j(12) },
        { x: 552, y: 392 + j(14) },
        { x: 720, y: 392 + j(14) },
        { x: 755, y: 244 + j(14) },
        { x: 852, y: 244 + j(14) },
      ];
    case 3: // High arch meadow pass
      return [
        { x: 148, y: 380 + j(14) },
        { x: 315, y: 380 + j(14) },
        { x: 415, y: 216 + j(14) },
        { x: 615, y: 216 + j(14) },
        { x: 700, y: 372 + j(14) },
        { x: 852, y: 372 + j(14) },
      ];
    case 4: // Sweeping double-bend ridge (boss-friendly, spacious loops)
    default:
      return [
        { x: 148, y: 232 + j(14) },
        { x: 335, y: 232 + j(14) },
        { x: 315, y: 395 + j(12) },
        { x: 525, y: 395 + j(12) },
        { x: 555, y: 220 + j(12) },
        { x: 735, y: 220 + j(12) },
        { x: 760, y: 368 + j(14) },
        { x: 852, y: 368 + j(14) },
      ];
  }
}

/**
 * Place 4–5 roomy, well-separated tower pads alongside the curved dirt path.
 * Strict >= 136px center-to-center spacing ensures pads NEVER touch or crowd together.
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

    for (const frac of [0.3, 0.52, 0.72]) {
      const mx = a.x + dx * frac;
      const my = a.y + dy * frac;
      for (const side of [-1, 1]) {
        const dist = 82 + rand() * 16;
        const px = Math.round(mx + nx * side * dist);
        const py = Math.round(my + ny * side * dist);
        if (px < 190 || px > 810 || py < 165 || py > 440) continue;
        candidates.push({ x: px, y: py });
      }
    }
  }

  const spawn = pathPoints[0];
  const base = pathPoints[pathPoints.length - 1];
  const { spawnBox, baseBox } = getLandmarkBoxes(spawn, base);

  const chosen: Point2D[] = [];
  const acceptCandidate = (c: Point2D, minPadSpacing: number, minRoad: number, maxRoad: number): boolean => {
    if (c.x < 185 || c.x > 815 || c.y < 165 || c.y > 440) return false;
    if (Math.hypot(c.x - spawn.x, c.y - spawn.y) < 136) return false;
    if (Math.hypot(c.x - base.x, c.y - base.y) < 142) return false;
    if (distancePointToBox(c, spawnBox) < 48 || distancePointToBox(c, baseBox) < 48) return false;
    const roadDist = getMinDistanceToPolyline(c, smoothCurve);
    if (roadDist < minRoad || roadDist > maxRoad) return false;
    if (chosen.some((other) => Math.hypot(other.x - c.x, other.y - c.y) < minPadSpacing)) return false;
    return true;
  };

  for (const c of candidates) {
    if (chosen.length >= targetCount) break;
    if (acceptCandidate(c, 138, 74, 132)) {
      chosen.push(c);
    }
  }

  // Deterministic open-meadow grid fallback maintaining >= 136px spacing
  if (chosen.length < targetCount) {
    const gridCandidates: Point2D[] = [];
    for (let gy = 165; gy <= 440; gy += 28) {
      for (let gx = 190; gx <= 810; gx += 34) {
        gridCandidates.push({ x: gx, y: gy });
      }
    }
    gridCandidates.sort(
      (a, b) =>
        Math.abs(getMinDistanceToPolyline(a, smoothCurve) - 92) -
        Math.abs(getMinDistanceToPolyline(b, smoothCurve) - 92),
    );
    for (const f of gridCandidates) {
      if (chosen.length >= targetCount) break;
      if (acceptCandidate(f, 136, 70, 185)) {
        chosen.push(f);
      }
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

/** Smooth non-overlapping wave path across 3600x1000 chapter world (safe band y=320..655) */
const Y_WAVE_PATTERN = [
  500, 610, 470, 380, 510, 630, 485, 365, 520, 640,
  465, 380, 505, 615, 460, 390, 535,
  585, 460, 355, 515, 630, 475, 390, 535, 645,
  485, 370, 505, 625, 465, 385, 530, 615,
  500, 390, 535, 635, 475, 365, 515, 620, 455, 385, 530, 630, 470, 385, 505, 430,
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

/**
 * Sample 5 points across a prop's bounding rectangle so tall trees/huts never lean over the dirt road.
 */
function propClearOfRoad(box: RectBox, smoothCurve: readonly Point2D[], isGroundDetail: boolean): boolean {
  const minDist = isGroundDetail ? 46 : 52;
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
 * Compose 10–13 clean, non-overlapping storybook decorations per stage.
 * Uses REAL rendered bounding-box math (`PROP_META`) with >= 22px air gap between props
 * so no ponds, huts, benches, or trees ever touch each other, tower pads, roads, or UI bars.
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
  const targetCount = 10 + (stage % 4); // 10..13 clean, airy props
  const spawn = pathPoints[0];
  const base = pathPoints[pathPoints.length - 1];
  const { spawnBox, baseBox } = getLandmarkBoxes(spawn, base);

  const placed: StageProp[] = [];
  const placedBoxes: RectBox[] = [];

  for (let attempt = 0; attempt < 950 && placed.length < targetCount; attempt++) {
    const x = Math.round(115 + rand() * (ARENA_WIDTH - 230));
    const y = Math.round(145 + rand() * (ARENA_HEIGHT - 205));
    const id = pool[Math.floor(rand() * pool.length)];
    const meta = PROP_META[id];
    const isGroundDetail = Boolean(meta.isGroundDetail);

    // Keep unique focal buildings tasteful (max 1 windmill, 1 cottage, 1 pond, 1 signpost)
    if (id === 'cottageHut' && placed.some((p) => p.id === 'cottageHut')) continue;
    if (id === 'windmill' && placed.some((p) => p.id === 'windmill')) continue;
    if (id === 'lilyPond' && placed.some((p) => p.id === 'lilyPond')) continue;
    if (id === 'signpostLogs' && placed.some((p) => p.id === 'signpostLogs')) continue;

    const scale = Number((0.78 + rand() * 0.22).toFixed(2));
    const box = getPropBounds(id, x, y, scale);

    // Strictly inside meadow clearing (clear of wooden side fences & top/bottom HUD)
    if (box.left < 105 || box.right > ARENA_WIDTH - 105) continue;
    if (box.top < 120 || box.bottom > ARENA_HEIGHT - 74) continue;

    // Strictly clear of Spawn Gate, Castle Keep, and their labels
    if (boxesOverlap(box, spawnBox, 20) || boxesOverlap(box, baseBox, 20)) continue;

    // Strictly clear of every tower placement pad (+48px from slot center)
    if (towerSlots.some((slot) => distancePointToBox(slot, box) < 48)) continue;

    // Strictly clear of the curved dirt road across the prop's ENTIRE height
    if (!propClearOfRoad(box, smoothCurve, isGroundDetail)) continue;

    // Zero prop-to-prop overlap: enforce >= 22px empty grass margin around EVERY prop's bounding box
    if (placedBoxes.some((otherBox) => boxesOverlap(box, otherBox, 22))) continue;

    const flip = rand() > 0.5;
    placed.push({ id, x, y, scale, flip });
    placedBoxes.push(box);
  }

  // Depth-sort by vertical ground position (painter's order)
  placed.sort((a, b) => a.y - b.y);
  return placed;
}

export const CHAPTER_1_STAGES: readonly StageNode[] = Array.from({ length: TOTAL_STAGES }, (_, idx) => {
  const stage = idx + 1;
  const zone = getZoneForStage(stage);
  const isBoss = stage % 10 === 0;
  const xStart = 125;
  const xEnd = WORLD_WIDTH - 125;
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
