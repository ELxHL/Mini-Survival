import { GAME_ASSETS } from './assetManifest';
import type { Point2D } from './chapterMapData';
import {
  buildModularDataFromCustom,
  getCustomStage,
} from './customStageStore';
import {
  getCampaignChapterForStage,
  getEnhancedCampaignStage,
} from './campaignEnhancer';
import {
  BIOME_PALETTES,
  generateModularStageMap,
  type ModularMapData,
} from './modularMapGen';

export type RealMapId =
  | 'village'
  | 'blossom'
  | 'autumn'
  | 'boss20'
  | 'boss35'
  | 'boss50';

export interface RealMapDef {
  id: RealMapId;
  label: string;
  bgSrc: string;
  backdropHex: string;
  /** Primary road waypoints calibrated 1:1 to 1000x560 map image */
  lowerLane: readonly Point2D[];
  /** Optional secondary upper road waypoints for dual-lane loop maps */
  upperLane?: readonly Point2D[];
  /** Roadside tower clearing spots (5-6 per map) calibrated within short-range Cannon reach */
  towerSlots: readonly Point2D[];
  /** Spawn & exit anchor points for optional gate/castle sprites */
  spawnPt: Point2D;
  exitPt: Point2D;
  /** True when the painted map already includes built-in stone archways */
  hideLandmarks?: boolean;
  /** True when the painted map already includes built-in earthen tower mounds */
  hidePads?: boolean;
}

export const REAL_MAP_DEFS: Record<RealMapId, RealMapDef> = {
  village: {
    id: 'village',
    label: 'Làng Đồng Cỏ',
    bgSrc: GAME_ASSETS.bg.stageRealVillage,
    backdropHex: '#5c943e',
    lowerLane: [
      { x: 52, y: 266 },
      { x: 135, y: 266 },
      { x: 162, y: 342 },
      { x: 238, y: 396 },
      { x: 356, y: 412 },
      { x: 492, y: 426 },
      { x: 620, y: 424 },
      { x: 745, y: 378 },
      { x: 830, y: 326 },
      { x: 860, y: 264 },
      { x: 944, y: 264 },
    ],
    upperLane: [
      { x: 52, y: 266 },
      { x: 135, y: 266 },
      { x: 180, y: 202 },
      { x: 276, y: 154 },
      { x: 400, y: 146 },
      { x: 560, y: 146 },
      { x: 715, y: 154 },
      { x: 805, y: 200 },
      { x: 860, y: 264 },
      { x: 944, y: 264 },
    ],
    towerSlots: [
      { x: 245, y: 230 },
      { x: 375, y: 215 },
      { x: 500, y: 345 },
      { x: 635, y: 215 },
      { x: 755, y: 230 },
    ],
    spawnPt: { x: 52, y: 266 },
    exitPt: { x: 944, y: 264 },
  },

  blossom: {
    id: 'blossom',
    label: 'Rừng Anh Đào',
    bgSrc: GAME_ASSETS.bg.stageRealBlossom,
    backdropHex: '#6c9c56',
    lowerLane: [
      { x: 48, y: 256 },
      { x: 145, y: 224 },
      { x: 212, y: 160 },
      { x: 312, y: 114 },
      { x: 490, y: 108 },
      { x: 660, y: 116 },
      { x: 762, y: 158 },
      { x: 828, y: 228 },
      { x: 895, y: 256 },
      { x: 948, y: 256 },
    ],
    towerSlots: [
      { x: 245, y: 230 },
      { x: 365, y: 185 },
      { x: 495, y: 185 },
      { x: 625, y: 185 },
      { x: 745, y: 230 },
    ],
    spawnPt: { x: 48, y: 256 },
    exitPt: { x: 948, y: 256 },
  },

  autumn: {
    id: 'autumn',
    label: 'Thung Lũng Phong',
    bgSrc: GAME_ASSETS.bg.stageRealAutumn,
    backdropHex: '#7d6a2d',
    lowerLane: [
      { x: 48, y: 454 },
      { x: 165, y: 396 },
      { x: 292, y: 312 },
      { x: 410, y: 212 },
      { x: 506, y: 152 },
      { x: 648, y: 150 },
      { x: 760, y: 198 },
      { x: 845, y: 260 },
      { x: 948, y: 258 },
    ],
    towerSlots: [
      { x: 195, y: 300 },
      { x: 340, y: 195 },
      { x: 488, y: 230 },
      { x: 626, y: 230 },
      { x: 760, y: 280 },
    ],
    spawnPt: { x: 48, y: 454 },
    exitPt: { x: 948, y: 258 },
  },

  boss20: {
    id: 'boss20',
    label: 'Pháo Đài Đầm Lầy',
    bgSrc: GAME_ASSETS.bg.stageBoss20,
    backdropHex: '#234a3c',
    lowerLane: [
      { x: 48, y: 262 },
      { x: 158, y: 262 },
      { x: 212, y: 344 },
      { x: 325, y: 396 },
      { x: 500, y: 404 },
      { x: 678, y: 396 },
      { x: 786, y: 342 },
      { x: 838, y: 262 },
      { x: 952, y: 262 },
    ],
    upperLane: [
      { x: 48, y: 262 },
      { x: 158, y: 262 },
      { x: 228, y: 174 },
      { x: 342, y: 128 },
      { x: 500, y: 124 },
      { x: 662, y: 128 },
      { x: 768, y: 176 },
      { x: 838, y: 262 },
      { x: 952, y: 262 },
    ],
    towerSlots: [
      { x: 270, y: 225 },
      { x: 385, y: 205 },
      { x: 500, y: 325 },
      { x: 615, y: 205 },
      { x: 730, y: 225 },
    ],
    spawnPt: { x: 48, y: 262 },
    exitPt: { x: 952, y: 262 },
  },

  boss35: {
    id: 'boss35',
    label: 'Hẻm Núi Dung Nham',
    bgSrc: GAME_ASSETS.bg.stageBoss35,
    backdropHex: '#4f2717',
    lowerLane: [
      { x: 48, y: 232 },
      { x: 142, y: 262 },
      { x: 204, y: 348 },
      { x: 278, y: 424 },
      { x: 396, y: 396 },
      { x: 495, y: 382 },
      { x: 590, y: 432 },
      { x: 684, y: 466 },
      { x: 788, y: 426 },
      { x: 828, y: 308 },
      { x: 882, y: 236 },
      { x: 952, y: 232 },
    ],
    towerSlots: [
      { x: 180, y: 205 },
      { x: 320, y: 325 },
      { x: 465, y: 305 },
      { x: 625, y: 355 },
      { x: 750, y: 295 },
    ],
    spawnPt: { x: 48, y: 232 },
    exitPt: { x: 952, y: 232 },
    hidePads: true,
  },

  boss50: {
    id: 'boss50',
    label: 'Thành Cổ Hắc Ám',
    bgSrc: GAME_ASSETS.bg.stageBoss50,
    backdropHex: '#18243a',
    lowerLane: [
      { x: 52, y: 270 },
      { x: 122, y: 270 },
      { x: 170, y: 362 },
      { x: 288, y: 422 },
      { x: 500, y: 392 },
      { x: 712, y: 422 },
      { x: 830, y: 362 },
      { x: 878, y: 270 },
      { x: 948, y: 270 },
    ],
    upperLane: [
      { x: 52, y: 270 },
      { x: 122, y: 270 },
      { x: 176, y: 186 },
      { x: 284, y: 144 },
      { x: 500, y: 140 },
      { x: 716, y: 144 },
      { x: 824, y: 186 },
      { x: 878, y: 270 },
      { x: 948, y: 270 },
    ],
    towerSlots: [
      { x: 240, y: 220 },
      { x: 370, y: 205 },
      { x: 500, y: 320 },
      { x: 630, y: 205 },
      { x: 760, y: 220 },
    ],
    spawnPt: { x: 52, y: 270 },
    exitPt: { x: 948, y: 270 },
    hideLandmarks: true,
  },
};

export const BOSS_STAGES = [20, 35, 50] as const;
export const REAL_TOTAL_STAGES = 50;

export interface RealStageConfig {
  stage: number;
  name: string;
  mapId: RealMapId;
  mode: 'boss-image' | 'modular';
  isBoss: boolean;
  bossTitle?: string;
  mirrored: boolean;
  toneFilter: string;
  hpMultiplier: number;
  speedMultiplier: number;
  waveCount: number;
}

function getStageMeta(stage: number): {
  mapId: RealMapId;
  mode: 'boss-image' | 'modular';
  name: string;
  isBoss: boolean;
  bossTitle?: string;
} {
  const enhanced = getEnhancedCampaignStage(stage);
  const chapter = getCampaignChapterForStage(stage);
  const enhancedLabel = BIOME_PALETTES[enhanced.biomeId].label;

  if (stage === 20) {
    return {
      mapId: 'boss20',
      mode: 'modular',
      name: `BOSS · ${chapter.label} (${enhancedLabel})`,
      isBoss: true,
      bossTitle: 'Chúa Tể Đầm Lầy',
    };
  }
  if (stage === 35) {
    return {
      mapId: 'boss35',
      mode: 'modular',
      name: `BOSS · ${chapter.label} (${enhancedLabel})`,
      isBoss: true,
      bossTitle: 'Long Vương Dung Nham',
    };
  }
  if (stage === 50) {
    return {
      mapId: 'boss50',
      mode: 'modular',
      name: `TRÙM CUỐI · ${chapter.label}`,
      isBoss: true,
      bossTitle: 'Đại Ma Vương Thành Cổ',
    };
  }

  // Every regular stage carries its exact 3-zone chapter identity
  return {
    mapId: 'village',
    mode: 'modular',
    name: `${chapter.label} · ${enhancedLabel}`,
    isBoss: false,
  };
}

export const REAL_STAGES: readonly RealStageConfig[] = Array.from(
  { length: REAL_TOTAL_STAGES },
  (_, idx) => {
    const stage = idx + 1;
    const info = getStageMeta(stage);
    return {
      stage,
      name: info.name,
      mapId: info.mapId,
      mode: info.mode,
      isBoss: info.isBoss,
      bossTitle: info.bossTitle,
      mirrored: false,
      toneFilter: 'none',
      hpMultiplier: Number((1 + (stage - 1) * 0.065 + (info.isBoss ? 0.45 : 0)).toFixed(2)),
      speedMultiplier: Number((1 + Math.min(0.45, (stage - 1) * 0.008)).toFixed(2)),
      waveCount: info.isBoss ? (stage === 50 ? 12 : stage === 35 ? 10 : 8) : Math.min(10, 4 + Math.floor(stage / 8)),
    };
  },
);

export function getRealStageConfig(stage: number): RealStageConfig {
  const clamped = Math.max(1, Math.min(REAL_TOTAL_STAGES, Math.floor(stage)));
  return REAL_STAGES[clamped - 1];
}

export function getResolvedMapLayout(stage: number): {
  stageCfg: RealStageConfig;
  mode: 'boss-image' | 'modular';
  isCustom?: boolean;
  map: RealMapDef;
  modular?: ModularMapData;
  lowerLane: readonly Point2D[];
  upperLane?: readonly Point2D[];
  towerSlots: readonly Point2D[];
  spawnPt: Point2D;
  exitPt: Point2D;
} {
  const stageCfg = getRealStageConfig(stage);
  const custom = getCustomStage(stageCfg.stage);
  const stageSource = custom ?? getEnhancedCampaignStage(stageCfg.stage);
  if (stageSource) {
    const mod = buildModularDataFromCustom(stageSource);
    return {
      stageCfg: custom
        ? { ...stageCfg, mode: 'modular', name: `${getCampaignChapterForStage(stageCfg.stage).label} · ${mod.biome.label}` }
        : stageCfg,
      mode: 'modular',
      isCustom: Boolean(custom),
      map: {
        id: 'village',
        label: mod.biome.label,
        bgSrc: mod.biome.groundTex,
        backdropHex: mod.biome.backdropHex,
        lowerLane: mod.lowerLane,
        upperLane: mod.upperLane,
        towerSlots: mod.towerSlots,
        spawnPt: mod.spawnPt,
        exitPt: mod.exitPt,
      },
      modular: mod,
      lowerLane: mod.lowerLane,
      upperLane: mod.upperLane,
      towerSlots: mod.towerSlots,
      spawnPt: mod.spawnPt,
      exitPt: mod.exitPt,
    };
  }

  if (stageCfg.mode === 'modular') {
    const mod = generateModularStageMap(stageCfg.stage);
    return {
      stageCfg,
      mode: 'modular',
      map: {
        id: 'village',
        label: mod.biome.label,
        bgSrc: mod.biome.groundTex,
        backdropHex: mod.biome.backdropHex,
        lowerLane: mod.lowerLane,
        upperLane: mod.upperLane,
        towerSlots: mod.towerSlots,
        spawnPt: mod.spawnPt,
        exitPt: mod.exitPt,
      },
      modular: mod,
      lowerLane: mod.lowerLane,
      upperLane: mod.upperLane,
      towerSlots: mod.towerSlots,
      spawnPt: mod.spawnPt,
      exitPt: mod.exitPt,
    };
  }

  const map = REAL_MAP_DEFS[stageCfg.mapId];
  return {
    stageCfg,
    mode: 'boss-image',
    map,
    lowerLane: map.lowerLane,
    upperLane: map.upperLane,
    towerSlots: map.towerSlots,
    spawnPt: map.spawnPt,
    exitPt: map.exitPt,
  };
}
