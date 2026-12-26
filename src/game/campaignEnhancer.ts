import { PROP_META, type AssetPropId } from './assetManifest';
import type { Point2D } from './chapterMapData';
import {
  sampleEditorSpline,
  type CustomStageData,
  type CustomStageProp,
} from './customStageStore';
import {
  BIOME_PALETTES,
  MOD_MAP_H,
  MOD_MAP_W,
  placeRoadsideTowerSlots,
  type ModularBiomeId,
} from './modularMapGen';

/**
 * Generates rich, diverse, non-repetitive default campaign layouts for all 50
 * stages, incorporating every biome-specific tree, rock, stump, crystal, and
 * village landmark while strictly protecting roads, rivers, bridges, tower
 * pads, start dots, and goal flags.
 *
 * Player edits saved in localStorage ("Sửa màn") always take precedence over
 * these built-in campaign stages.
 */

type ArchetypeId =
  | 's-curve'
  | 'upper-arch'
  | 'lower-arch'
  | 'dual-diamond'
  | 'hairpin-z'
  | 'canyon-u'
  | 'twin-switch'
  | 'island-ring'
  | 'diagonal-run'
  | 'serpent-wave'
  | 'hook-valley'
  | 'boss-swamp'
  | 'boss-volcanic'
  | 'boss-citadel';

const REGULAR_ARCHETYPES: readonly ArchetypeId[] = [
  's-curve',
  'upper-arch',
  'hairpin-z',
  'dual-diamond',
  'lower-arch',
  'canyon-u',
  'twin-switch',
  'island-ring',
  'diagonal-run',
  'serpent-wave',
  'hook-valley',
];

export interface CampaignChapterInfo {
  id: 'plains' | 'river-valley' | 'highland-fortress';
  index: 1 | 2 | 3;
  label: string;
  startStage: number;
  endStage: number;
}

export const CAMPAIGN_CHAPTERS: readonly CampaignChapterInfo[] = [
  { id: 'plains', index: 1, label: 'Đồng Xanh', startStage: 1, endStage: 16 },
  { id: 'river-valley', index: 2, label: 'Thung Lũng Sông', startStage: 17, endStage: 34 },
  { id: 'highland-fortress', index: 3, label: 'Cao Nguyên Pháo Đài', startStage: 35, endStage: 50 },
] as const;

export function getCampaignChapterForStage(stage: number): CampaignChapterInfo {
  const s = Math.max(1, Math.min(50, Math.floor(stage)));
  if (s <= 16) return CAMPAIGN_CHAPTERS[0];
  if (s <= 34) return CAMPAIGN_CHAPTERS[1];
  return CAMPAIGN_CHAPTERS[2];
}

/**
 * Cohesive 3-zone biome progression across all 50 stages:
 * - 1..16: Đồng Xanh (lush sunlit meadow & spring blossom clearings)
 * - 17..34: Thung Lũng Sông (winding rivers with bridges across swamp, autumn, meadow, blossom; Boss 20 = swamp)
 * - 35..50: Cao Nguyên Pháo Đài (stone fortress highlands: volcanic lava, snow peak, desert canyon; Boss 35 & 50 = volcanic)
 */
const STAGE_BIOMES: readonly ModularBiomeId[] = [
  // 1..16: Đồng Xanh (green plains, sunlit groves & villages)
  'meadow',
  'meadow',
  'blossom',
  'meadow',
  'meadow',
  'blossom',
  'meadow',
  'meadow',
  'blossom',
  'meadow',
  'meadow',
  'blossom',
  'meadow',
  'meadow',
  'blossom',
  'meadow',
  // 17..34: Thung Lũng Sông (every stage features a winding river & bridges; Boss 20 = swamp)
  'autumn',
  'swamp',
  'meadow',
  'swamp',
  'autumn',
  'blossom',
  'swamp',
  'autumn',
  'meadow',
  'swamp',
  'blossom',
  'autumn',
  'swamp',
  'meadow',
  'autumn',
  'blossom',
  'swamp',
  'autumn',
  // 35..50: Cao Nguyên Pháo Đài (stone fortress roads across volcanic, snow & desert; Boss 35 & 50 = volcanic)
  'volcanic',
  'snow',
  'desert',
  'volcanic',
  'snow',
  'desert',
  'volcanic',
  'snow',
  'desert',
  'volcanic',
  'snow',
  'desert',
  'volcanic',
  'snow',
  'desert',
  'volcanic',
];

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

function clampPt(x: number, y: number, minX = 44, maxX = MOD_MAP_W - 44, minY = 92, maxY = MOD_MAP_H - 96): Point2D {
  return {
    x: Math.round(Math.max(minX, Math.min(maxX, x))),
    y: Math.round(Math.max(minY, Math.min(maxY, y))),
  };
}

function mirrorY(pt: Point2D, active: boolean): Point2D {
  if (!active) return { x: pt.x, y: pt.y };
  return { x: pt.x, y: Math.round(MOD_MAP_H - pt.y) };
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
    const d = Math.hypot(pt.x - (a.x + t * vx), pt.y - (a.y + t * vy));
    if (d < best) best = d;
  }
  return best;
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

function buildGeometry(
  stage: number,
  archetype: ArchetypeId,
  flipY: boolean,
  rng: () => number,
): {
  lowerCtrl: Point2D[];
  upperCtrl: Point2D[];
  streamCtrl: Point2D[];
  towerSlots: Point2D[];
} {
  const j = (amp: number) => (rng() - 0.5) * 2 * amp;
  let lower: Point2D[] = [];
  let upper: Point2D[] = [];
  let slots: [Point2D, Point2D, Point2D];
  let streamX = 480 + j(160);
  // River Valley (17..34) & all Boss stages ALWAYS have a winding river / lava stream
  let hasStream =
    (stage >= 17 && stage <= 34) ||
    stage === 20 ||
    stage === 35 ||
    stage === 50 ||
    stage % 5 !== 4;
  let diagStream = stage >= 17 && stage <= 34 ? stage % 3 === 0 : false;

  switch (archetype) {
    case 's-curve': {
      lower = [
        { x: 50, y: 210 + j(24) },
        { x: 195 + j(20), y: 175 + j(20) },
        { x: 355 + j(24), y: 382 + j(18) },
        { x: 545 + j(24), y: 392 + j(18) },
        { x: 695 + j(24), y: 158 + j(20) },
        { x: 840 + j(18), y: 185 + j(20) },
        { x: 948, y: 248 + j(26) },
      ];
      slots = [
        { x: 298 + j(16), y: 205 + j(14) },
        { x: 486 + j(16), y: 244 + j(14) },
        { x: 744 + j(16), y: 326 + j(14) },
      ];
      streamX = 490 + j(65);
      break;
    }
    case 'upper-arch': {
      lower = [
        { x: 50, y: 332 + j(22) },
        { x: 168 + j(18), y: 284 + j(20) },
        { x: 288 + j(22), y: 144 + j(16) },
        { x: 505 + j(28), y: 122 + j(14) },
        { x: 724 + j(22), y: 148 + j(16) },
        { x: 842 + j(16), y: 286 + j(20) },
        { x: 948, y: 332 + j(22) },
      ];
      slots = [
        { x: 338 + j(16), y: 288 + j(16) },
        { x: 502 + j(18), y: 266 + j(16) },
        { x: 668 + j(16), y: 288 + j(16) },
      ];
      streamX = rng() > 0.5 ? 255 + j(35) : 735 + j(35);
      break;
    }
    case 'lower-arch': {
      lower = [
        { x: 50, y: 214 + j(22) },
        { x: 174 + j(18), y: 264 + j(18) },
        { x: 288 + j(22), y: 406 + j(16) },
        { x: 500 + j(28), y: 422 + j(14) },
        { x: 716 + j(22), y: 404 + j(16) },
        { x: 836 + j(16), y: 262 + j(18) },
        { x: 948, y: 214 + j(22) },
      ];
      slots = [
        { x: 338 + j(16), y: 218 + j(16) },
        { x: 500 + j(16), y: 238 + j(16) },
        { x: 662 + j(16), y: 218 + j(16) },
      ];
      streamX = 496 + j(95);
      break;
    }
    case 'dual-diamond': {
      const sy = 272 + j(14);
      const ey = 272 + j(14);
      lower = [
        { x: 50, y: sy },
        { x: 162 + j(14), y: sy },
        { x: 338 + j(22), y: 404 + j(16) },
        { x: 540 + j(24), y: 426 + j(14) },
        { x: 722 + j(20), y: 382 + j(18) },
        { x: 844 + j(14), y: ey },
        { x: 948, y: ey },
      ];
      upper = [
        { x: 50, y: sy },
        { x: 162 + j(14), y: sy },
        { x: 318 + j(22), y: 142 + j(14) },
        { x: 525 + j(24), y: 124 + j(14) },
        { x: 718 + j(20), y: 160 + j(18) },
        { x: 844 + j(14), y: ey },
        { x: 948, y: ey },
      ];
      slots = [
        { x: 334 + j(14), y: 256 + j(12) },
        { x: 500 + j(16), y: 248 + j(12) },
        { x: 668 + j(14), y: 256 + j(12) },
      ];
      streamX = rng() > 0.5 ? 412 + j(28) : 592 + j(28);
      break;
    }
    case 'hairpin-z': {
      lower = [
        { x: 50, y: 144 + j(14) },
        { x: 345 + j(24), y: 132 + j(14) },
        { x: 645 + j(24), y: 148 + j(16) },
        { x: 602 + j(24), y: 274 + j(16) },
        { x: 340 + j(24), y: 288 + j(16) },
        { x: 312 + j(20), y: 418 + j(14) },
        { x: 648 + j(24), y: 422 + j(14) },
        { x: 948, y: 412 + j(18) },
      ];
      slots = [
        { x: 205 + j(14), y: 288 + j(16) },
        { x: 472 + j(14), y: 190 + j(12) },
        { x: 762 + j(16), y: 282 + j(16) },
      ];
      streamX = 486 + j(48);
      diagStream = true;
      break;
    }
    case 'canyon-u': {
      lower = [
        { x: 50, y: 146 + j(16) },
        { x: 186 + j(18), y: 170 + j(18) },
        { x: 222 + j(20), y: 368 + j(16) },
        { x: 382 + j(22), y: 424 + j(14) },
        { x: 622 + j(22), y: 422 + j(14) },
        { x: 778 + j(20), y: 356 + j(18) },
        { x: 804 + j(18), y: 162 + j(18) },
        { x: 948, y: 152 + j(18) },
      ];
      slots = [
        { x: 356 + j(16), y: 208 + j(14) },
        { x: 502 + j(16), y: 274 + j(14) },
        { x: 646 + j(16), y: 208 + j(14) },
      ];
      streamX = 500 + j(70);
      break;
    }
    case 'twin-switch': {
      lower = [
        { x: 50, y: 388 + j(18) },
        { x: 168 + j(18), y: 364 + j(16) },
        { x: 254 + j(20), y: 154 + j(14) },
        { x: 398 + j(18), y: 172 + j(16) },
        { x: 498 + j(20), y: 388 + j(14) },
        { x: 622 + j(18), y: 374 + j(16) },
        { x: 738 + j(20), y: 156 + j(16) },
        { x: 856 + j(16), y: 214 + j(18) },
        { x: 948, y: 224 + j(20) },
      ];
      slots = [
        { x: 356 + j(12), y: 300 + j(12) },
        { x: 576 + j(12), y: 220 + j(12) },
        { x: 772 + j(14), y: 332 + j(14) },
      ];
      streamX = 435 + j(55);
      break;
    }
    case 'island-ring': {
      const midY = 266 + j(12);
      lower = [
        { x: 50, y: midY },
        { x: 156 + j(14), y: midY + 46 },
        { x: 262 + j(18), y: 408 + j(12) },
        { x: 500 + j(22), y: 432 + j(10) },
        { x: 738 + j(18), y: 406 + j(12) },
        { x: 842 + j(14), y: midY + 44 },
        { x: 948, y: midY },
      ];
      upper = [
        { x: 50, y: midY },
        { x: 156 + j(14), y: midY - 46 },
        { x: 266 + j(18), y: 138 + j(12) },
        { x: 500 + j(22), y: 118 + j(10) },
        { x: 734 + j(18), y: 138 + j(12) },
        { x: 842 + j(14), y: midY - 44 },
        { x: 948, y: midY },
      ];
      slots = [
        { x: 318 + j(14), y: 262 + j(18) },
        { x: 500 + j(14), y: 236 + j(16) },
        { x: 682 + j(14), y: 262 + j(18) },
      ];
      streamX = 610 + j(50);
      diagStream = true;
      break;
    }
    case 'diagonal-run': {
      lower = [
        { x: 50, y: 142 + j(14) },
        { x: 205 + j(20), y: 154 + j(14) },
        { x: 306 + j(20), y: 264 + j(16) },
        { x: 486 + j(24), y: 212 + j(16) },
        { x: 618 + j(24), y: 342 + j(16) },
        { x: 786 + j(20), y: 412 + j(14) },
        { x: 948, y: 404 + j(16) },
      ];
      slots = [
        { x: 232 + j(14), y: 320 + j(14) },
        { x: 446 + j(14), y: 348 + j(14) },
        { x: 702 + j(14), y: 224 + j(14) },
      ];
      streamX = 535 + j(55);
      diagStream = true;
      break;
    }
    case 'serpent-wave': {
      lower = [
        { x: 50, y: 262 + j(20) },
        { x: 162 + j(16), y: 142 + j(14) },
        { x: 312 + j(18), y: 156 + j(14) },
        { x: 368 + j(18), y: 378 + j(14) },
        { x: 534 + j(18), y: 392 + j(14) },
        { x: 642 + j(18), y: 164 + j(14) },
        { x: 794 + j(16), y: 152 + j(14) },
        { x: 862 + j(16), y: 328 + j(16) },
        { x: 948, y: 332 + j(18) },
      ];
      slots = [
        { x: 224 + j(12), y: 300 + j(14) },
        { x: 492 + j(14), y: 222 + j(14) },
        { x: 742 + j(14), y: 308 + j(14) },
      ];
      streamX = 500 + j(60);
      break;
    }
    case 'hook-valley': {
      lower = [
        { x: 50, y: 282 + j(16) },
        { x: 215 + j(16), y: 274 + j(16) },
        { x: 272 + j(18), y: 416 + j(12) },
        { x: 492 + j(22), y: 422 + j(12) },
        { x: 642 + j(20), y: 294 + j(16) },
        { x: 545 + j(20), y: 146 + j(12) },
        { x: 774 + j(18), y: 148 + j(14) },
        { x: 862 + j(16), y: 288 + j(16) },
        { x: 948, y: 284 + j(16) },
      ];
      slots = [
        { x: 356 + j(14), y: 186 + j(14) },
        { x: 468 + j(14), y: 296 + j(14) },
        { x: 752 + j(14), y: 298 + j(14) },
      ];
      streamX = 635 + j(55);
      break;
    }
    case 'boss-swamp': {
      lower = [
        { x: 48, y: 270 },
        { x: 138, y: 270 },
        { x: 214, y: 392 },
        { x: 378, y: 432 },
        { x: 500, y: 386 },
        { x: 622, y: 432 },
        { x: 786, y: 392 },
        { x: 862, y: 270 },
        { x: 952, y: 270 },
      ];
      upper = [
        { x: 48, y: 270 },
        { x: 138, y: 270 },
        { x: 218, y: 158 },
        { x: 378, y: 122 },
        { x: 500, y: 154 },
        { x: 622, y: 122 },
        { x: 782, y: 158 },
        { x: 862, y: 270 },
        { x: 952, y: 270 },
      ];
      slots = [
        { x: 320, y: 254 },
        { x: 500, y: 250 },
        { x: 680, y: 254 },
      ];
      streamX = 392;
      hasStream = true;
      break;
    }
    case 'boss-volcanic': {
      lower = [
        { x: 48, y: 146 },
        { x: 204, y: 138 },
        { x: 252, y: 282 },
        { x: 162, y: 410 },
        { x: 368, y: 430 },
        { x: 556, y: 320 },
        { x: 686, y: 428 },
        { x: 854, y: 382 },
        { x: 816, y: 184 },
        { x: 952, y: 170 },
      ];
      upper = [];
      slots = [
        { x: 394, y: 208 },
        { x: 582, y: 172 },
        { x: 684, y: 278 },
      ];
      streamX = 508;
      diagStream = true;
      hasStream = true;
      break;
    }
    case 'boss-citadel': {
      lower = [
        { x: 48, y: 270 },
        { x: 142, y: 270 },
        { x: 250, y: 426 },
        { x: 500, y: 436 },
        { x: 750, y: 426 },
        { x: 858, y: 270 },
        { x: 952, y: 270 },
      ];
      upper = [
        { x: 48, y: 270 },
        { x: 142, y: 270 },
        { x: 250, y: 122 },
        { x: 500, y: 114 },
        { x: 750, y: 122 },
        { x: 858, y: 270 },
        { x: 952, y: 270 },
      ];
      slots = [
        { x: 332, y: 248 },
        { x: 500, y: 248 },
        { x: 668, y: 248 },
      ];
      streamX = 500;
      hasStream = true;
      break;
    }
  }

  const lowerCtrl = lower.map((p) => clampPt(mirrorY(p, flipY).x, mirrorY(p, flipY).y, 44, MOD_MAP_W - 44, 96, MOD_MAP_H - 94));
  const upperCtrl = upper.map((p) => clampPt(mirrorY(p, flipY).x, mirrorY(p, flipY).y, 44, MOD_MAP_W - 44, 96, MOD_MAP_H - 94));
  const rawSlots = slots.map((p) => mirrorY(p, flipY));

  const streamCtrl: Point2D[] = hasStream
    ? diagStream
      ? [
          { x: Math.round(Math.max(150, Math.min(850, streamX - 95))), y: -36 },
          { x: Math.round(streamX + 35 * (flipY ? -1 : 1)), y: 190 + Math.round(j(24)) },
          { x: Math.round(streamX - 35 * (flipY ? -1 : 1)), y: 375 + Math.round(j(24)) },
          { x: Math.round(Math.max(150, Math.min(850, streamX + 95))), y: MOD_MAP_H + 36 },
        ]
      : [
          { x: Math.round(Math.max(160, Math.min(840, streamX - 30 + j(40)))), y: -36 },
          { x: Math.round(streamX + (flipY ? -52 : 52) + j(22)), y: 182 + Math.round(j(24)) },
          { x: Math.round(streamX - (flipY ? -52 : 52) + j(22)), y: 382 + Math.round(j(24)) },
          { x: Math.round(Math.max(160, Math.min(840, streamX + 30 + j(40)))), y: MOD_MAP_H + 36 },
        ]
    : [];

  // Generate 5–6 well-spaced roadside tower slots where EVERY slot reaches the road even with Level 1 Tháp Pháo
  const lowerSample = sampleEditorSpline(lowerCtrl, 7, true);
  const upperSample = upperCtrl.length >= 2 ? sampleEditorSpline(upperCtrl, 7, true) : undefined;
  const streamSample = streamCtrl.length >= 2 ? sampleEditorSpline(streamCtrl, 6, false) : undefined;
  const targetSlotCount = stage === 20 || stage === 35 || stage === 50 || stage % 2 === 0 ? 6 : 5;
  const towerSlots = placeRoadsideTowerSlots(
    lowerSample,
    upperSample,
    streamSample,
    rawSlots,
    targetSlotCount,
  );

  return { lowerCtrl, upperCtrl, streamCtrl, towerSlots };
}

function getSignatureProps(biomeId: ModularBiomeId): readonly AssetPropId[] {
  switch (biomeId) {
    case 'desert':
      return ['cactusSaguaro', 'cactusSaguaro', 'ruin'];
    case 'snow':
      return ['snowPine', 'snowPine', 'crystalCluster', 'rock'];
    case 'swamp':
      return ['swampWillow', 'swampWillow', 'fernsReeds', 'lilyPond'];
    case 'volcanic':
      return ['lavaRock', 'lavaRock', 'obelisk'];
    case 'blossom':
      return ['treeBlossom', 'treeBlossom', 'wishingWell', 'flowersTuft'];
    case 'autumn':
      return ['autumnTree', 'autumnTree', 'windmill', 'pumpkinPatch'];
    case 'meadow':
    default:
      return ['treeOak', 'treePine', 'windmill', 'bushDaisy'];
  }
}

function placeRichScenery(
  stage: number,
  biomeId: ModularBiomeId,
  lowerCtrl: readonly Point2D[],
  upperCtrl: readonly Point2D[],
  streamCtrl: readonly Point2D[],
  towerSlots: readonly Point2D[],
  rng: () => number,
): CustomStageProp[] {
  const palette = BIOME_PALETTES[biomeId];
  const lowerSample = sampleEditorSpline(lowerCtrl, 6, true);
  const upperSample = upperCtrl.length >= 2 ? sampleEditorSpline(upperCtrl, 6, true) : undefined;
  const streamSample = streamCtrl.length >= 2 ? sampleEditorSpline(streamCtrl, 6, false) : undefined;

  const spawnPt = lowerSample[0] ?? { x: 50, y: 270 };
  const exitPt = lowerSample[lowerSample.length - 1] ?? { x: 950, y: 270 };

  const bridges: Point2D[] = [];
  if (streamSample) {
    const lanes = upperSample ? [lowerSample, upperSample] : [lowerSample];
    for (const lane of lanes) {
      for (let i = 0; i < lane.length - 1; i++) {
        for (let j = 0; j < streamSample.length - 1; j++) {
          const hit = segmentIntersect(lane[i], lane[i + 1], streamSample[j], streamSample[j + 1]);
          if (hit && !bridges.some((b) => Math.hypot(b.x - hit.x, b.y - hit.y) < 70)) {
            bridges.push(hit);
          }
        }
      }
    }
  }

  const placed: CustomStageProp[] = [];
  const usedLandmarks = new Set<AssetPropId>();
  let propIdx = 0;

  const canPlace = (
    x: number,
    y: number,
    w: number,
    h: number,
    minGap: number,
    isGroundDetail: boolean,
  ): boolean => {
    const drawSize = Math.max(w, h) * 1.12;
    const halfDraw = drawSize * 0.5;
    const topY = isGroundDetail ? y - drawSize * 0.56 : y - drawSize + 8;
    const botY = isGroundDetail ? y + drawSize * 0.44 : y + 10;

    // Strictly keep EVERY pixel of the drawn sprite inside the 1000×560 frame with breathing room
    if (x - halfDraw < 14 || x + halfDraw > MOD_MAP_W - 14) return false;
    if (topY < 14 || botY > MOD_MAP_H - 14 || y > 520) return false;

    // Keep top HUD title / resources clear of tall sprites
    if (topY < 46 && (x < 220 || x > 780)) return false;

    // Keep start chevron, skull wave button & goal flag unobstructed
    if (Math.hypot(x - spawnPt.x, y - spawnPt.y) < 88) return false;
    if (Math.hypot(x - spawnPt.x, y - (spawnPt.y - 44)) < 76) return false;
    if (Math.hypot(x - exitPt.x, y - exitPt.y) < 88) return false;

    // Keep tower pads, sprites & level stars strictly clear
    for (const s of towerSlots) {
      if (Math.hypot(x - s.x, y - s.y) < 80) return false;
      if (Math.hypot(x - s.x, y - (s.y + 24)) < 90) return false;
      if (!isGroundDetail && Math.abs(x - s.x) < 64 && y > s.y - 8 && y < s.y + 112) return false;
    }

    // Keep bridges clear
    for (const br of bridges) {
      if (Math.hypot(x - br.x, y - br.y) < 78) return false;
    }

    // Keep roads & rivers/lava channels cleanly framed (no clipping!)
    const p = { x, y };
    if (minDistToPolyline(p, lowerSample) < 52 + w * 0.16) return false;
    if (upperSample && minDistToPolyline(p, upperSample) < 52 + w * 0.16) return false;
    if (streamSample && minDistToPolyline(p, streamSample) < 48 + w * 0.15) return false;

    // Strictly prevent prop-on-prop overlap across all 50 stages
    for (const other of placed) {
      const om = PROP_META[other.id];
      const ow = om.w * other.scale;
      const minBoxDist = (w + ow) * 0.45 + 6;
      if (Math.hypot(x - other.x, y - other.y) < Math.max(minGap, minBoxDist)) return false;
    }
    return true;
  };

  const tryAdd = (id: AssetPropId, minGap: number, preferEdge: boolean, scaleRange: [number, number]): boolean => {
    const meta = PROP_META[id];
    for (let attempt = 0; attempt < 220; attempt++) {
      const scale = Number((scaleRange[0] + rng() * (scaleRange[1] - scaleRange[0])).toFixed(2));
      const w = Math.round(meta.w * scale);
      const h = Math.round(meta.h * scale);
      const drawSize = Math.max(w, h) * 1.12;
      const padX = Math.ceil(drawSize * 0.5) + 16;
      const minY = meta.isGroundDetail ? Math.ceil(drawSize * 0.56) + 16 : Math.ceil(drawSize) + 10;
      const maxY = meta.isGroundDetail
        ? Math.min(520, MOD_MAP_H - Math.ceil(drawSize * 0.44) - 16)
        : 520;
      if (padX >= MOD_MAP_W - padX || minY >= maxY) continue;

      let x: number;
      let y: number;
      if (preferEdge && rng() < 0.72) {
        const band = Math.floor(rng() * 4);
        if (band === 0) {
          x = padX + rng() * (MOD_MAP_W - padX * 2);
          y = minY + rng() * Math.max(20, Math.min(96, (maxY - minY) * 0.28));
        } else if (band === 1) {
          x = padX + rng() * (MOD_MAP_W - padX * 2);
          y = maxY - rng() * Math.max(20, Math.min(92, (maxY - minY) * 0.28));
        } else if (band === 2) {
          x = padX + rng() * Math.min(180, (MOD_MAP_W - padX * 2) * 0.3);
          y = minY + rng() * (maxY - minY);
        } else {
          x = MOD_MAP_W - padX - rng() * Math.min(180, (MOD_MAP_W - padX * 2) * 0.3);
          y = minY + rng() * (maxY - minY);
        }
      } else {
        x = padX + rng() * (MOD_MAP_W - padX * 2);
        y = minY + rng() * (maxY - minY);
      }

      if (canPlace(x, y, w, h, minGap, Boolean(meta.isGroundDetail))) {
        placed.push({
          uid: `c${stage}-p${propIdx++}`,
          id,
          x: Math.round(x),
          y: Math.round(y),
          scale,
          flipX: rng() > 0.5,
        });
        return true;
      }
    }
    return false;
  };

  // Pass 1: Guaranteed biome signature assets (clean, iconic, properly spaced)
  for (const sigId of getSignatureProps(biomeId)) {
    if (tryAdd(sigId, 66, false, [0.84, 0.98])) {
      if (palette.landmarkProps.includes(sigId)) {
        usedLandmarks.add(sigId);
      }
    }
  }

  // Pass 2: 2 crisp focal landmarks (avoid cramming too many unrelated buildings)
  const landmarkTarget = stage === 20 || stage === 35 || stage === 50 ? 2 : 1;
  let landmarkAdded = 0;
  for (let tries = 0; tries < 24 && landmarkAdded < landmarkTarget; tries++) {
    const id = palette.landmarkProps[Math.floor(rng() * palette.landmarkProps.length)];
    if (usedLandmarks.has(id)) continue;
    if (tryAdd(id, 84, true, [0.84, 0.96])) {
      usedLandmarks.add(id);
      landmarkAdded++;
    }
  }

  // Pass 3: Airy, balanced perimeter groves of biome trees (7–8 pieces, zero overlap)
  const treeTarget = 7 + (stage % 2);
  for (let i = 0; i < treeTarget; i++) {
    const id = palette.treeProps[Math.floor(rng() * palette.treeProps.length)];
    tryAdd(id, 72, true, [0.8, 0.96]);
  }

  // Pass 4: Cozy flower/stone ground details framing open turf without clutter
  const detailTarget = 5 + (stage % 2);
  for (let i = 0; i < detailTarget; i++) {
    const id = palette.detailProps[Math.floor(rng() * palette.detailProps.length)];
    const meta = PROP_META[id];
    tryAdd(id, meta.isGroundDetail ? 56 : 62, false, meta.isGroundDetail ? [0.74, 0.94] : [0.74, 0.90]);
  }
  for (let extra = 0; extra < 16 && placed.length < 15; extra++) {
    const id = palette.detailProps[Math.floor(rng() * palette.detailProps.length)];
    tryAdd(id, 52, false, [0.72, 0.88]);
  }

  return placed.sort((a, b) => a.y - b.y);
}

const enhancedCache = new Map<number, CustomStageData>();

/** Returns the rich, unique, non-repetitive built-in campaign stage (1..50). */
export function getEnhancedCampaignStage(stage: number): CustomStageData {
  const s = Math.max(1, Math.min(50, Math.floor(stage)));
  const cached = enhancedCache.get(s);
  if (cached) return cached;

  const isBoss = s === 20 || s === 35 || s === 50;
  const rng = mulberry32(s * 1597334677 + 3812015801);
  const biomeId = STAGE_BIOMES[s - 1];
  const archetype: ArchetypeId =
    s === 20
      ? 'boss-swamp'
      : s === 35
        ? 'boss-volcanic'
        : s === 50
          ? 'boss-citadel'
          : REGULAR_ARCHETYPES[(s - 1 + Math.floor((s - 1) / REGULAR_ARCHETYPES.length) * 3) % REGULAR_ARCHETYPES.length];

  // Flip vertically on varied alternating cadence so consecutive stages never mirror poorly
  const flipY = !isBoss && ((s + Math.floor(s / 3)) % 2 === 0);

  const geom = buildGeometry(s, archetype, flipY, rng);
  // Zone-coherent road surface:
  // - 1..16 Đồng Xanh (including Stage 6 blossom!): warm natural dirt village trails
  // - 17..34 Thung Lũng Sông: stone for swamp/boss, warm dirt for meadow/blossom/autumn
  // - 35..50 Cao Nguyên Pháo Đài: stone fortress roads
  const isStoneRoad =
    isBoss ||
    s >= 35 ||
    (s >= 17 && biomeId === 'swamp');
  const streamKind: 'water' | 'lava' = biomeId === 'volcanic' ? 'lava' : 'water';

  const props = placeRichScenery(
    s,
    biomeId,
    geom.lowerCtrl,
    geom.upperCtrl,
    geom.streamCtrl,
    geom.towerSlots,
    rng,
  );

  const built: CustomStageData = {
    stage: s,
    biomeId,
    roadKind: isStoneRoad ? 'stone' : 'dirt',
    streamKind,
    lowerCtrl: geom.lowerCtrl,
    upperCtrl: geom.upperCtrl,
    streamCtrl: geom.streamCtrl,
    towerSlots: geom.towerSlots,
    props,
    updatedAt: 0,
  };

  enhancedCache.set(s, built);
  return built;
}

export function getAllEnhancedCampaignStages(): readonly CustomStageData[] {
  return Array.from({ length: 50 }, (_, idx) => getEnhancedCampaignStage(idx + 1));
}
