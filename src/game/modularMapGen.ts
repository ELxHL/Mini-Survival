import { GAME_ASSETS, PROP_META, type AssetPropId } from './assetManifest';
import type { Point2D } from './chapterMapData';

/**
 * Deterministic procedural map assembler that turns 10 seamless AI-painted
 * terrain/road/river/lava textures + 24 transparent AI scenery props into
 * genuinely UNIQUE cohesive maps for every single regular stage (1..49).
 *
 * Enemies follow the EXACT spline polyline used to paint the road ribbon,
 * guaranteeing 0px drift on every stage, plus auto-aligned wooden/stone arch
 * bridges wherever a road crosses a river or lava stream.
 */

export const MOD_MAP_W = 1000;
export const MOD_MAP_H = 560;

export type ModularBiomeId =
  | 'meadow'
  | 'blossom'
  | 'autumn'
  | 'desert'
  | 'snow'
  | 'swamp'
  | 'volcanic';

export interface BiomePalette {
  id: ModularBiomeId;
  label: string;
  backdropHex: string;
  groundTex: string;
  groundScale: number;
  groundTint?: string;
  roadTex: string;
  roadScale: number;
  roadRimHex: string;
  roadShoulderHex: string;
  roadHighlightHex: string;
  streamTex: string;
  streamScale: number;
  streamBankHex: string;
  streamEdgeHex: string;
  streamKind: 'water' | 'lava';
  bridgeKind: 'wood' | 'stone';
  clearingTint: string;
  clearingRimHex: string;
  shadowRgba: string;
  patchHexA: string;
  patchHexB: string;
  treeProps: readonly AssetPropId[];
  detailProps: readonly AssetPropId[];
  landmarkProps: readonly AssetPropId[];
}

export const BIOME_PALETTES: Record<ModularBiomeId, BiomePalette> = {
  meadow: {
    id: 'meadow',
    label: 'Đồng Cỏ Xanh',
    backdropHex: '#5c943e',
    groundTex: GAME_ASSETS.textures.grass,
    groundScale: 240,
    roadTex: GAME_ASSETS.textures.roadDirt,
    roadScale: 160,
    roadRimHex: '#33281d',
    roadShoulderHex: '#9c7847',
    roadHighlightHex: 'rgba(255, 244, 214, 0.28)',
    streamTex: GAME_ASSETS.textures.water,
    streamScale: 180,
    streamBankHex: '#3e5e32',
    streamEdgeHex: '#c8b282',
    streamKind: 'water',
    bridgeKind: 'wood',
    clearingTint: 'rgba(130, 186, 78, 0.42)',
    clearingRimHex: 'rgba(65, 102, 39, 0.45)',
    shadowRgba: 'rgba(22, 36, 14, 0.34)',
    patchHexA: 'rgba(176, 224, 96, 0.14)',
    patchHexB: 'rgba(56, 98, 32, 0.14)',
    treeProps: ['treeOak', 'treePine', 'logStump'],
    detailProps: ['bushDaisy', 'flowersTuft', 'shrubStones', 'rock', 'fernsReeds', 'logStump', 'mushrooms'],
    landmarkProps: ['cottageHut', 'windmill', 'fence', 'lanternPost', 'signpostLogs', 'wishingWell', 'haystack'],
  },
  blossom: {
    id: 'blossom',
    label: 'Rừng Anh Đào',
    backdropHex: '#63914f',
    groundTex: GAME_ASSETS.textures.grass,
    groundScale: 240,
    groundTint: 'hue-rotate(12deg) brightness(1.04) saturate(0.9)',
    roadTex: GAME_ASSETS.textures.roadDirt,
    roadScale: 156,
    roadRimHex: '#3d2d2b',
    roadShoulderHex: '#b48a6b',
    roadHighlightHex: 'rgba(255, 236, 240, 0.32)',
    streamTex: GAME_ASSETS.textures.water,
    streamScale: 175,
    streamBankHex: '#466c41',
    streamEdgeHex: '#d9c5a3',
    streamKind: 'water',
    bridgeKind: 'wood',
    clearingTint: 'rgba(148, 198, 114, 0.42)',
    clearingRimHex: 'rgba(84, 120, 62, 0.42)',
    shadowRgba: 'rgba(30, 32, 22, 0.32)',
    patchHexA: 'rgba(255, 198, 214, 0.18)',
    patchHexB: 'rgba(66, 108, 60, 0.12)',
    treeProps: ['treeBlossom', 'treeBlossom', 'treeOak', 'logStump'],
    detailProps: ['flowersTuft', 'bushDaisy', 'rock', 'lilyPond', 'stoneBench', 'logStump', 'crystalCluster'],
    landmarkProps: ['lanternPost', 'wishingWell', 'stoneBench', 'ruin', 'cottageHut', 'signpostLogs'],
  },
  autumn: {
    id: 'autumn',
    label: 'Thung Lũng Phong',
    backdropHex: '#7d6228',
    groundTex: GAME_ASSETS.textures.autumn,
    groundScale: 230,
    roadTex: GAME_ASSETS.textures.roadDirt,
    roadScale: 150,
    roadRimHex: '#38261a',
    roadShoulderHex: '#8d6437',
    roadHighlightHex: 'rgba(255, 228, 178, 0.28)',
    streamTex: GAME_ASSETS.textures.water,
    streamScale: 180,
    streamBankHex: '#5d4723',
    streamEdgeHex: '#bfa16f',
    streamKind: 'water',
    bridgeKind: 'wood',
    clearingTint: 'rgba(196, 166, 74, 0.32)',
    clearingRimHex: 'rgba(94, 68, 30, 0.46)',
    shadowRgba: 'rgba(38, 22, 10, 0.36)',
    patchHexA: 'rgba(235, 142, 48, 0.14)',
    patchHexB: 'rgba(88, 52, 22, 0.14)',
    treeProps: ['autumnTree', 'autumnTree', 'treeOak', 'logStump'],
    detailProps: ['pumpkinPatch', 'haystack', 'mushrooms', 'shrubStones', 'rock', 'logStump'],
    landmarkProps: ['cottageHut', 'windmill', 'fence', 'signpostLogs', 'lanternPost', 'wishingWell'],
  },
  desert: {
    id: 'desert',
    label: 'Sa Mạc Nắng',
    backdropHex: '#b88242',
    groundTex: GAME_ASSETS.textures.desert,
    groundScale: 220,
    roadTex: GAME_ASSETS.textures.roadStone,
    roadScale: 132,
    roadRimHex: '#3d2817',
    roadShoulderHex: '#8f6944',
    roadHighlightHex: 'rgba(255, 240, 200, 0.26)',
    streamTex: GAME_ASSETS.textures.water,
    streamScale: 170,
    streamBankHex: '#82582c',
    streamEdgeHex: '#e0bd7b',
    streamKind: 'water',
    bridgeKind: 'stone',
    clearingTint: 'rgba(232, 192, 118, 0.36)',
    clearingRimHex: 'rgba(128, 86, 40, 0.45)',
    shadowRgba: 'rgba(54, 30, 10, 0.32)',
    patchHexA: 'rgba(255, 224, 152, 0.18)',
    patchHexB: 'rgba(148, 78, 32, 0.14)',
    treeProps: ['cactusSaguaro', 'cactusSaguaro', 'rock', 'crystalCluster', 'ruin'],
    detailProps: ['cactusSaguaro', 'rock', 'shrubStones', 'campfire', 'crystalCluster'],
    landmarkProps: ['scoutTent', 'obelisk', 'ruin', 'signpostLogs', 'lanternPost', 'wishingWell'],
  },
  snow: {
    id: 'snow',
    label: 'Cao Nguyên Tuyết',
    backdropHex: '#89a8be',
    groundTex: GAME_ASSETS.textures.snow,
    groundScale: 260,
    roadTex: GAME_ASSETS.textures.roadStone,
    roadScale: 126,
    roadRimHex: '#253240',
    roadShoulderHex: '#6c8094',
    roadHighlightHex: 'rgba(255, 255, 255, 0.36)',
    streamTex: GAME_ASSETS.textures.water,
    streamScale: 170,
    streamBankHex: '#506f85',
    streamEdgeHex: '#d9ecf7',
    streamKind: 'water',
    bridgeKind: 'stone',
    clearingTint: 'rgba(218, 236, 248, 0.46)',
    clearingRimHex: 'rgba(84, 112, 138, 0.4)',
    shadowRgba: 'rgba(30, 48, 68, 0.28)',
    patchHexA: 'rgba(255, 255, 255, 0.24)',
    patchHexB: 'rgba(124, 162, 192, 0.16)',
    treeProps: ['snowPine', 'snowPine', 'snowPine', 'crystalCluster', 'rock'],
    detailProps: ['crystalCluster', 'rock', 'shrubStones', 'campfire'],
    landmarkProps: ['lanternPost', 'obelisk', 'ruin', 'scoutTent', 'signpostLogs', 'cottageHut'],
  },
  swamp: {
    id: 'swamp',
    label: 'Rừng Đầm Lầy',
    backdropHex: '#2c4c34',
    groundTex: GAME_ASSETS.textures.swamp,
    groundScale: 220,
    roadTex: GAME_ASSETS.textures.roadStone,
    roadScale: 132,
    roadRimHex: '#1c281c',
    roadShoulderHex: '#536247',
    roadHighlightHex: 'rgba(216, 242, 198, 0.2)',
    streamTex: GAME_ASSETS.textures.water,
    streamScale: 170,
    streamBankHex: '#213621',
    streamEdgeHex: '#6b7e58',
    streamKind: 'water',
    bridgeKind: 'wood',
    clearingTint: 'rgba(104, 146, 78, 0.34)',
    clearingRimHex: 'rgba(32, 52, 28, 0.5)',
    shadowRgba: 'rgba(10, 20, 12, 0.42)',
    patchHexA: 'rgba(102, 164, 92, 0.16)',
    patchHexB: 'rgba(24, 48, 28, 0.2)',
    treeProps: ['swampWillow', 'swampWillow', 'treePine', 'logStump'],
    detailProps: ['fernsReeds', 'mushrooms', 'lilyPond', 'shrubStones', 'rock', 'logStump', 'crystalCluster'],
    landmarkProps: ['ruin', 'obelisk', 'lanternPost', 'wishingWell', 'campfire'],
  },
  volcanic: {
    id: 'volcanic',
    label: 'Hẻm Núi Lửa',
    backdropHex: '#522918',
    groundTex: GAME_ASSETS.textures.volcanic,
    groundScale: 220,
    roadTex: GAME_ASSETS.textures.roadStone,
    roadScale: 128,
    roadRimHex: '#241510',
    roadShoulderHex: '#5e493f',
    roadHighlightHex: 'rgba(255, 196, 128, 0.2)',
    streamTex: GAME_ASSETS.textures.lava,
    streamScale: 190,
    streamBankHex: '#29150d',
    streamEdgeHex: '#8a3c1d',
    streamKind: 'lava',
    bridgeKind: 'stone',
    clearingTint: 'rgba(148, 92, 58, 0.34)',
    clearingRimHex: 'rgba(42, 20, 14, 0.52)',
    shadowRgba: 'rgba(18, 8, 6, 0.44)',
    patchHexA: 'rgba(255, 132, 48, 0.12)',
    patchHexB: 'rgba(36, 22, 20, 0.2)',
    treeProps: ['lavaRock', 'lavaRock', 'crystalCluster', 'rock', 'ruin'],
    detailProps: ['lavaRock', 'rock', 'campfire', 'crystalCluster', 'shrubStones'],
    landmarkProps: ['obelisk', 'ruin', 'lanternPost', 'campfire', 'scoutTent'],
  },
};

export interface ModularBridge {
  x: number;
  y: number;
  angleDeg: number;
  width: number;
  kind: 'wood' | 'stone';
}

export interface ModularProp {
  id: AssetPropId;
  x: number;
  y: number;
  w: number;
  h: number;
  flipX: boolean;
  isGroundDetail: boolean;
  swaySeed: number;
}

export interface GroundPatch {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rotDeg: number;
  color: string;
}

export interface ModularMapData {
  stage: number;
  biome: BiomePalette;
  archetype: string;
  lowerLane: readonly Point2D[];
  upperLane?: readonly Point2D[];
  streamPoints?: readonly Point2D[];
  streamWidth: number;
  roadWidth: number;
  bridges: readonly ModularBridge[];
  towerSlots: readonly Point2D[];
  spawnPt: Point2D;
  exitPt: Point2D;
  groundPatches: readonly GroundPatch[];
  props: readonly ModularProp[];
}

/** Crisp deterministic Mulberry32 PRNG keyed strictly by stage number */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Catmull-Rom smooth spline sampling so painted roads and enemy paths match 1:1 */
function sampleCatmullRom(
  controls: readonly Point2D[],
  samplesPerSeg = 8,
  clampToPlayArea = true,
): Point2D[] {
  if (controls.length < 2) return [...controls];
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
        x: clampToPlayArea
          ? Math.max(24, Math.min(MOD_MAP_W - 24, Math.round(x * 10) / 10))
          : Math.round(x * 10) / 10,
        y: clampToPlayArea
          ? Math.max(66, Math.min(MOD_MAP_H - 68, Math.round(y * 10) / 10))
          : Math.round(y * 10) / 10,
      });
    }
  }
  pts.push({ ...controls[n - 1] });
  return pts;
}

export function buildSmoothSvgPath(points: readonly Point2D[]): string {
  if (points.length === 0) return '';
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length; i++) {
    d += ` L ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)}`;
  }
  return d;
}

function minDistToPolyline(pt: Point2D, poly: readonly Point2D[]): number {
  let best = Infinity;
  for (let i = 0; i < poly.length - 1; i++) {
    const a = poly[i];
    const b = poly[i + 1];
    const vx = b.x - a.x;
    const vy = b.y - a.y;
    const lenSq = vx * vx + vy * vy;
    const t = lenSq === 0 ? 0 : Math.max(0, Math.min(1, ((pt.x - a.x) * vx + (pt.y - a.y) * vy) / lenSq));
    const px = a.x + t * vx;
    const py = a.y + t * vy;
    const d = Math.hypot(pt.x - px, pt.y - py);
    if (d < best) best = d;
  }
  return best;
}

/** Exact segment-segment intersection for placing bridges squarely over rivers/lava */
function segmentIntersect(
  a: Point2D,
  b: Point2D,
  c: Point2D,
  d: Point2D,
): Point2D | null {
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

function findBridgesForLane(
  lane: readonly Point2D[],
  stream: readonly Point2D[],
  kind: 'wood' | 'stone',
  existing: ModularBridge[],
): void {
  for (let i = 0; i < lane.length - 1; i++) {
    const a = lane[i];
    const b = lane[i + 1];
    for (let j = 0; j < stream.length - 1; j++) {
      const hit = segmentIntersect(a, b, stream[j], stream[j + 1]);
      if (!hit) continue;
      // Avoid duplicate bridges on nearly-touching sample points
      if (existing.some((br) => Math.hypot(br.x - hit.x, br.y - hit.y) < 76)) continue;
      // Keep bridges cleanly inside visible valley (not right over spawn gate or castle)
      if (hit.x < 130 || hit.x > 870) continue;
      const angleDeg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      existing.push({
        x: Math.round(hit.x * 10) / 10,
        y: Math.round(hit.y * 10) / 10,
        angleDeg: Math.round(angleDeg * 10) / 10,
        width: 84,
        kind,
      });
    }
  }
}

export function getBiomeForStage(stage: number): BiomePalette {
  const s = Math.max(1, Math.min(50, Math.floor(stage)));
  // Smooth biome chapter progression from lush meadow -> blossom -> autumn -> desert -> snow -> swamp -> volcanic
  if (s <= 3) return BIOME_PALETTES.meadow;
  if (s <= 6) return BIOME_PALETTES.blossom;
  if (s <= 10) return BIOME_PALETTES.autumn;
  if (s <= 14) return BIOME_PALETTES.desert;
  if (s <= 19) return BIOME_PALETTES.swamp;
  if (s === 20) return BIOME_PALETTES.swamp;
  if (s <= 25) return BIOME_PALETTES.snow;
  if (s <= 30) return BIOME_PALETTES.desert;
  if (s <= 34) return BIOME_PALETTES.volcanic;
  if (s === 35) return BIOME_PALETTES.volcanic;
  if (s <= 40) return BIOME_PALETTES.blossom;
  if (s <= 45) return BIOME_PALETTES.autumn;
  return BIOME_PALETTES.volcanic;
}

type RoadArchetype = 'upper-arch' | 'lower-arch' | 's-wave' | 'dual-loop' | 'zig-zag' | 'island-ring';

const ARCHETYPE_ORDER: readonly RoadArchetype[] = [
  's-wave',
  'upper-arch',
  'dual-loop',
  'lower-arch',
  'zig-zag',
  'island-ring',
];

function buildRoadsAndSlots(
  stage: number,
  rng: () => number,
): {
  archetype: RoadArchetype;
  lowerLane: Point2D[];
  upperLane?: Point2D[];
  towerSlots: Point2D[];
  streamXBase: number;
  hasStream: boolean;
} {
  const archetype = ARCHETYPE_ORDER[(stage - 1) % ARCHETYPE_ORDER.length];
  const j = (amp: number) => (rng() - 0.5) * 2 * amp;
  const flipY = rng() > 0.5 ? -1 : 1;
  const cy = 274;

  const entryY = Math.round(cy + j(68));
  const exitY = Math.round(cy + j(68));
  const startPt: Point2D = { x: 54, y: entryY };
  const endPt: Point2D = { x: 946, y: exitY };

  let lowerCtrl: Point2D[] = [];
  let upperCtrl: Point2D[] | undefined;
  let slots: [Point2D, Point2D, Point2D];
  let streamXBase = 360 + rng() * 280;
  let hasStream = stage % 6 !== 4; // ~83% of stages have scenic rivers or lava streams

  if (archetype === 'upper-arch') {
    const peakY = 128 + j(16);
    lowerCtrl = [
      { x: 54, y: 266 + j(24) },
      { x: 148 + j(14), y: 256 + j(16) },
      { x: 258 + j(20), y: peakY + 34 },
      { x: 488 + j(30), y: peakY },
      { x: 742 + j(22), y: peakY + 34 },
      { x: 852 + j(14), y: 258 + j(18) },
      { x: 946, y: 266 + j(24) },
    ];
    slots = [
      { x: 342 + j(14), y: 274 + j(20) },
      { x: 500 + j(16), y: 292 + j(18) },
      { x: 658 + j(14), y: 274 + j(20) },
    ];
    streamXBase = rng() > 0.5 ? 255 + j(30) : 735 + j(30);
  } else if (archetype === 'lower-arch') {
    const dipY = 408 + j(14);
    lowerCtrl = [
      { x: 54, y: 276 + j(24) },
      { x: 148 + j(14), y: 288 + j(16) },
      { x: 258 + j(20), y: dipY - 30 },
      { x: 500 + j(30), y: dipY },
      { x: 742 + j(22), y: dipY - 30 },
      { x: 852 + j(14), y: 288 + j(18) },
      { x: 946, y: 274 + j(24) },
    ];
    slots = [
      { x: 344 + j(14), y: 214 + j(18) },
      { x: 500 + j(16), y: 198 + j(18) },
      { x: 656 + j(14), y: 214 + j(18) },
    ];
    streamXBase = 480 + j(110);
  } else if (archetype === 's-wave') {
    const yA = cy + flipY * (124 + j(12));
    const yB = cy - flipY * (120 + j(12));
    lowerCtrl = [
      startPt,
      { x: 168 + j(16), y: entryY + flipY * 22 },
      { x: 292 + j(22), y: yA },
      { x: 495 + j(22), y: cy + j(16) },
      { x: 705 + j(22), y: yB },
      { x: 832 + j(16), y: exitY - flipY * 18 },
      endPt,
    ];
    slots =
      flipY > 0
        ? [
            { x: 298 + j(12), y: 204 + j(12) },
            { x: 498 + j(12), y: 364 + j(12) },
            { x: 700 + j(12), y: 288 + j(12) },
          ]
        : [
            { x: 298 + j(12), y: 312 + j(12) },
            { x: 500 + j(12), y: 162 + j(12) },
            { x: 698 + j(12), y: 224 + j(12) },
          ];
    streamXBase = 495 + j(80);
  } else if (archetype === 'dual-loop' || archetype === 'island-ring') {
    const splitY = 266 + j(16);
    const upperMidY = 132 + j(12);
    const lowerMidY = 404 + j(12);
    const startLoop: Point2D = { x: 54, y: Math.round(splitY) };
    const endLoop: Point2D = { x: 946, y: Math.round(splitY + j(14)) };
    const forkX = 148 + j(12);
    const mergeX = 852 + j(12);
    lowerCtrl = [
      startLoop,
      { x: forkX, y: splitY },
      { x: 266 + j(18), y: lowerMidY - 14 },
      { x: 500 + j(24), y: lowerMidY },
      { x: 734 + j(18), y: lowerMidY - 14 },
      { x: mergeX, y: endLoop.y },
      endLoop,
    ];
    upperCtrl = [
      startLoop,
      { x: forkX, y: splitY },
      { x: 266 + j(18), y: upperMidY + 14 },
      { x: 500 + j(24), y: upperMidY },
      { x: 734 + j(18), y: upperMidY + 14 },
      { x: mergeX, y: endLoop.y },
      endLoop,
    ];
    const jitterY = archetype === 'island-ring' ? j(16) : j(8);
    slots = [
      { x: 326 + j(12), y: 256 + jitterY },
      { x: 500 + j(14), y: 256 - jitterY * 0.6 },
      { x: 674 + j(12), y: 256 + jitterY },
    ];
    streamXBase = rng() > 0.5 ? 415 + j(30) : 585 + j(30);
    hasStream = stage % 3 !== 0;
  } else {
    // zig-zag switchback
    const midLeft = 246 + j(22);
    const midRight = 752 + j(22);
    lowerCtrl = [
      { x: 54, y: 184 + j(20) },
      { x: 185 + j(16), y: 162 + j(18) },
      { x: midLeft + 110, y: 140 + j(14) },
      { x: 500 + j(22), y: 212 + j(16) },
      { x: 365 + j(22), y: 318 + j(16) },
      { x: 530 + j(28), y: 406 + j(14) },
      { x: midRight, y: 382 + j(18) },
      { x: 842 + j(16), y: 274 + j(22) },
      { x: 946, y: 266 + j(24) },
    ];
    slots = [
      { x: 222 + j(14), y: 288 + j(18) },
      { x: 590 + j(14), y: 278 + j(18) },
      { x: 742 + j(14), y: 212 + j(18) },
    ];
    streamXBase = 640 + j(60);
  }

  // Clamp tower slots cleanly inside safe viewport band
  slots = slots.map((pt) => ({
    x: Math.round(Math.max(165, Math.min(835, pt.x))),
    y: Math.round(Math.max(150, Math.min(372, pt.y))),
  })) as [Point2D, Point2D, Point2D];

  return {
    archetype,
    lowerLane: sampleCatmullRom(lowerCtrl, 8),
    upperLane: upperCtrl ? sampleCatmullRom(upperCtrl, 8) : undefined,
    towerSlots: slots,
    streamXBase,
    hasStream,
  };
}

/**
 * Counts how many sampled road points fall cleanly inside Level 1 Tháp Pháo's
 * elliptical range (rx = 144, ry = 144 * 0.72 = 103.68, inner radius <= 0.90)
 * so every tower slot is guaranteed useful for short-range Cannon towers.
 */
export function countCannonRoadHits(
  pt: Point2D,
  lowerLane: readonly Point2D[],
  upperLane?: readonly Point2D[],
): number {
  const rx = 144;
  const ry = 144 * 0.72;
  let hits = 0;
  for (const p of lowerLane) {
    const nx = (p.x - pt.x) / rx;
    const ny = (p.y - pt.y) / ry;
    if (nx * nx + ny * ny <= 0.90) hits++;
  }
  if (upperLane) {
    for (const p of upperLane) {
      const nx = (p.x - pt.x) / rx;
      const ny = (p.y - pt.y) / ry;
      if (nx * nx + ny * ny <= 0.90) hits++;
    }
  }
  return hits;
}

/**
 * Generates 5–6 well-spaced, unobstructed tower pads nestled alongside the road
 * so every single pad sits clear of water/lava/spawn/exit AND is comfortably
 * within Level 1 Tháp Pháo blast range.
 */
export function placeRoadsideTowerSlots(
  lowerLane: readonly Point2D[],
  upperLane: readonly Point2D[] | undefined,
  stream: readonly Point2D[] | undefined,
  seedSlots: readonly Point2D[],
  targetCount = 5,
): Point2D[] {
  const spawnPt = lowerLane[0] ?? { x: 54, y: 274 };
  const exitPt = lowerLane[lowerLane.length - 1] ?? { x: 946, y: 274 };

  const inSafeBounds = (p: Point2D) =>
    p.x >= 122 &&
    p.x <= 884 &&
    p.y >= 108 &&
    p.y <= 424 &&
    Math.hypot(p.x - spawnPt.x, p.y - spawnPt.y) >= 122 &&
    Math.hypot(p.x - exitPt.x, p.y - exitPt.y) >= 92;

  const getRoadDist = (p: Point2D) => {
    let d = minDistToPolyline(p, lowerLane);
    if (upperLane && upperLane.length > 1) d = Math.min(d, minDistToPolyline(p, upperLane));
    return d;
  };

  const getStreamDist = (p: Point2D) => (stream && stream.length > 1 ? minDistToPolyline(p, stream) : 140);

  // Build dense pool of roadside normal-offset candidates along both lanes
  const pool: Array<{ pt: Point2D; dRoad: number; dStream: number; hits: number }> = [];
  const tryPush = (rawX: number, rawY: number, minRoad = 55, maxRoad = 92, minStream = 48) => {
    const pt = { x: Math.round(rawX), y: Math.round(rawY) };
    if (!inSafeBounds(pt)) return;
    const dRoad = getRoadDist(pt);
    if (dRoad < minRoad || dRoad > maxRoad) return;
    const dStream = getStreamDist(pt);
    if (dStream < minStream) return;
    const hits = countCannonRoadHits(pt, lowerLane, upperLane);
    if (hits < 4) return;
    pool.push({ pt, dRoad, dStream, hits });
  };

  const lanes = upperLane && upperLane.length > 1 ? [lowerLane, upperLane] : [lowerLane];
  for (const lane of lanes) {
    const startIdx = Math.max(1, Math.floor(lane.length * 0.08));
    const endIdx = Math.min(lane.length - 2, Math.ceil(lane.length * 0.92));
    for (let i = startIdx; i <= endIdx; i++) {
      const prev = lane[Math.max(0, i - 1)];
      const next = lane[Math.min(lane.length - 1, i + 1)];
      const tx = next.x - prev.x;
      const ty = next.y - prev.y;
      const len = Math.hypot(tx, ty) || 1;
      const nx = -ty / len;
      const ny = tx / len;
      for (const offset of [60, 68, 76, 84, -60, -68, -76, -84]) {
        tryPush(lane[i].x + nx * offset, lane[i].y + ny * offset);
      }
    }
  }

  // Fallback coarse interior grid sweep in case tight curves create pockets
  for (let gx = 128; gx <= 872; gx += 26) {
    for (let gy = 114; gy <= 418; gy += 26) {
      tryPush(gx, gy, 54, 94, 46);
    }
  }

  const placed: Point2D[] = [];

  // 1. Try keeping nudged seed slots that respect Cannon range & clearances
  for (const base of seedSlots) {
    let best: Point2D | null = null;
    let bestScore = -Infinity;
    for (let dx = -48; dx <= 48; dx += 12) {
      for (let dy = -48; dy <= 48; dy += 12) {
        const cand = { x: Math.round(base.x + dx), y: Math.round(base.y + dy) };
        if (!inSafeBounds(cand)) continue;
        const dRoad = getRoadDist(cand);
        const dStream = getStreamDist(cand);
        const hits = countCannonRoadHits(cand, lowerLane, upperLane);
        if (dRoad < 56 || dRoad > 90 || dStream < 48 || hits < 5) continue;
        const dPeer = placed.length > 0 ? Math.min(...placed.map((q) => Math.hypot(cand.x - q.x, cand.y - q.y))) : 240;
        if (dPeer < 108) continue;
        const score = hits * 3 + Math.min(dStream, 80) * 0.4 - Math.abs(dRoad - 70) * 0.8 - Math.hypot(dx, dy) * 0.3;
        if (score > bestScore) {
          bestScore = score;
          best = cand;
        }
      }
    }
    if (best) placed.push(best);
    if (placed.length >= targetCount) break;
  }

  // 2. Fill up to targetCount with maximum spatial spread & strong Cannon coverage
  for (const minPeerDist of [112, 98, 86]) {
    while (placed.length < targetCount) {
      let bestCand: Point2D | null = null;
      let bestScore = -Infinity;
      for (const c of pool) {
        const dPeer =
          placed.length > 0
            ? Math.min(...placed.map((q) => Math.hypot(c.pt.x - q.x, c.pt.y - q.y)))
            : 260;
        if (dPeer < minPeerDist) continue;
        // Favor wide horizontal spread, sweet-spot distance from road (~68px), and high Cannon road coverage
        const score =
          Math.min(dPeer, 220) * 1.15 +
          Math.min(c.hits, 14) * 5.2 +
          Math.min(c.dStream, 85) * 0.35 -
          Math.abs(c.dRoad - 68) * 1.25;
        if (score > bestScore) {
          bestScore = score;
          bestCand = c.pt;
        }
      }
      if (!bestCand) break;
      placed.push(bestCand);
    }
  }

  return placed.sort((a, b) => a.x - b.x || a.y - b.y);
}

function buildStreamCurve(
  streamXBase: number,
  rng: () => number,
): Point2D[] {
  const sway = (rng() > 0.5 ? 1 : -1) * (36 + rng() * 44);
  const topX = Math.max(170, Math.min(830, streamXBase - sway * 0.55));
  const botX = Math.max(170, Math.min(830, streamXBase + sway * 0.55));
  const ctrl: Point2D[] = [
    { x: Math.round(topX), y: -48 },
    { x: Math.round(streamXBase + sway * 0.72), y: 155 + (rng() - 0.5) * 32 },
    { x: Math.round(streamXBase - sway * 0.68), y: 375 + (rng() - 0.5) * 32 },
    { x: Math.round(botX), y: 608 },
  ];
  return sampleCatmullRom(ctrl, 9, false);
}

function placeScenicProps(
  biome: BiomePalette,
  rng: () => number,
  lowerLane: readonly Point2D[],
  upperLane: readonly Point2D[] | undefined,
  stream: readonly Point2D[] | undefined,
  slots: readonly Point2D[],
  bridges: readonly ModularBridge[],
  spawnPt: Point2D,
  exitPt: Point2D,
): ModularProp[] {
  const props: ModularProp[] = [];
  const allPools: Array<{ pool: readonly AssetPropId[]; target: number; minGap: number; preferEdge: boolean }> = [
    { pool: biome.landmarkProps, target: 2, minGap: 68, preferEdge: true },
    { pool: biome.treeProps, target: 11, minGap: 58, preferEdge: true },
    { pool: biome.detailProps, target: 8, minGap: 44, preferEdge: false },
  ];

  const canPlace = (x: number, y: number, w: number, h: number, minGap: number, preferEdge: boolean): boolean => {
    if (x < 34 || x > MOD_MAP_W - 34 || y < 58 || y > MOD_MAP_H - 96) return false;
    // Keep top-left title & top-right stage bar clear of tall landmarks
    if (y < 104 && (x < 290 || x > 690)) return false;
    // Keep spawn & castle clear
    if (Math.hypot(x - spawnPt.x, y - spawnPt.y) < 88) return false;
    if (Math.hypot(x - exitPt.x, y - exitPt.y) < 98) return false;
    // Keep towers & labels clear
    for (const s of slots) {
      if (Math.hypot(x - s.x, y - (s.y + 18)) < 88) return false;
    }
    // Keep bridges clear
    for (const br of bridges) {
      if (Math.hypot(x - br.x, y - br.y) < 82) return false;
    }
    // Keep roads clear (prop base center vs road ribbon)
    const p = { x, y };
    if (minDistToPolyline(p, lowerLane) < 58 + w * 0.14) return false;
    if (upperLane && minDistToPolyline(p, upperLane) < 58 + w * 0.14) return false;
    // Keep river/lava channel clear
    if (stream && minDistToPolyline(p, stream) < 50 + w * 0.12) return false;
    // Keep props well separated from each other
    for (const other of props) {
      if (Math.hypot(x - other.x, y - other.y) < Math.max(minGap, (w + other.w) * 0.34)) return false;
    }
    if (preferEdge && y > 175 && y < 370 && x > 220 && x < 780) {
      // Strongly bias big trees/cottages to outer borders so center gameplay stays airy & readable!
      return rng() < 0.22;
    }
    return true;
  };

  const usedLandmarks = new Set<AssetPropId>();

  for (const group of allPools) {
    let added = 0;
    let attempts = 0;
    const isLandmarkPass = group.pool === biome.landmarkProps;
    while (added < group.target && attempts < 140) {
      attempts++;
      const id = group.pool[Math.floor(rng() * group.pool.length)];
      if (isLandmarkPass && usedLandmarks.has(id)) continue;
      const meta = PROP_META[id];
      const scale = meta.isGroundDetail ? 0.72 + rng() * 0.28 : 0.8 + rng() * 0.32;
      const w = Math.round(meta.w * scale);
      const h = Math.round(meta.h * scale);

      let x: number;
      let y: number;
      if (group.preferEdge && rng() < 0.78) {
        // Sample lush outer frame zones (top rim, bottom meadow skirt, left/right flanks)
        const band = Math.floor(rng() * 4);
        if (band === 0) {
          x = 42 + rng() * (MOD_MAP_W - 84);
          y = 66 + rng() * 112;
        } else if (band === 1) {
          x = 42 + rng() * (MOD_MAP_W - 84);
          y = 376 + rng() * 88;
        } else if (band === 2) {
          x = 38 + rng() * 168;
          y = 95 + rng() * 365;
        } else {
          x = 794 + rng() * 168;
          y = 95 + rng() * 365;
        }
      } else {
        x = 55 + rng() * (MOD_MAP_W - 110);
        y = 85 + rng() * (MOD_MAP_H - 180);
      }

      if (canPlace(x, y, w, h, group.minGap, group.preferEdge)) {
        if (isLandmarkPass) usedLandmarks.add(id);
        props.push({
          id,
          x: Math.round(x),
          y: Math.round(y),
          w,
          h,
          flipX: rng() > 0.5,
          isGroundDetail: Boolean(meta.isGroundDetail),
          swaySeed: rng() * Math.PI * 2,
        });
        added++;
      }
    }
  }

  return props.sort((a, b) => a.y - b.y);
}

const mapCache = new Map<number, ModularMapData>();

export function generateModularStageMap(stage: number): ModularMapData {
  const clamped = Math.max(1, Math.min(50, Math.floor(stage)));
  const cached = mapCache.get(clamped);
  if (cached) return cached;

  const rng = mulberry32(clamped * 2654435761 + 1013904223);
  const biome = getBiomeForStage(clamped);
  const shape = buildRoadsAndSlots(clamped, rng);
  const streamPoints = shape.hasStream ? buildStreamCurve(shape.streamXBase, rng) : undefined;
  const targetSlotCount = clamped % 2 === 0 ? 6 : 5;
  const towerSlots = placeRoadsideTowerSlots(
    shape.lowerLane,
    shape.upperLane,
    streamPoints,
    shape.towerSlots,
    targetSlotCount,
  );

  const bridges: ModularBridge[] = [];
  if (streamPoints) {
    findBridgesForLane(shape.lowerLane, streamPoints, biome.bridgeKind, bridges);
    if (shape.upperLane) {
      findBridgesForLane(shape.upperLane, streamPoints, biome.bridgeKind, bridges);
    }
  }

  const spawnPt = shape.lowerLane[0];
  const exitPt = shape.lowerLane[shape.lowerLane.length - 1];

  // Organic painted biome patches prevent tiled texture uniformity
  const groundPatches: GroundPatch[] = [];
  for (let i = 0; i < 8; i++) {
    groundPatches.push({
      x: Math.round(60 + rng() * (MOD_MAP_W - 120)),
      y: Math.round(60 + rng() * (MOD_MAP_H - 120)),
      rx: Math.round(70 + rng() * 110),
      ry: Math.round(45 + rng() * 65),
      rotDeg: Math.round(rng() * 180),
      color: i % 2 === 0 ? biome.patchHexA : biome.patchHexB,
    });
  }

  const props = placeScenicProps(
    biome,
    rng,
    shape.lowerLane,
    shape.upperLane,
    streamPoints,
    towerSlots,
    bridges,
    spawnPt,
    exitPt,
  );

  const result: ModularMapData = {
    stage: clamped,
    biome,
    archetype: shape.archetype,
    lowerLane: shape.lowerLane,
    upperLane: shape.upperLane,
    streamPoints,
    streamWidth: 46,
    roadWidth: 64,
    bridges,
    towerSlots,
    spawnPt,
    exitPt,
    groundPatches,
    props,
  };

  mapCache.set(clamped, result);
  return result;
}
