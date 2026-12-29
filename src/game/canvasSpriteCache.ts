import type { AssetPropId } from './assetManifest';
import {
  rasterizeHdGridToCanvas128,
  upscaleTo64x64,
  type Hd64GridResult,
} from './pixelHd64';
import {
  HERO_FOOT_ROW,
  HERO_SPRITE_SPECS,
  type HeroAnimState,
  type HeroId,
} from './heroSystem';
import {
  PIXEL_PROP_SPECS,
  PIXEL_TOWER_PAD_GRID,
} from './pixelProps';
import {
  PIXEL_ENEMY_SPECS,
  type PixelEnemyKey,
  type SpriteAnimState,
} from './pixelSprites';
import {
  PIXEL_TOWER_FOOT_ROW,
  getTowerSpecForRarity,
  resolveTowerSkinTier,
} from './pixelTowers';
import type { TowerRarityId, TowerTypeId } from './towerData';

/**
 * Lazy zero-lag 64×64 HTMLCanvasElement bitmap cache for blazing-fast 60fps canvas rendering.
 * Eliminates nested SVG-in-SVG rasterization stalls on mobile Safari iOS while upgrading
 * every enemy, tower, prop, and tower pad to crisp native 64×64 pixel art.
 */

const bitmapCache = new Map<string, HTMLCanvasElement>();
const pngThumbCache = new Map<string, string>();
const gridCache = new Map<string, Hd64GridResult>();

function getOrBuildCanvas(
  key: string,
  buildGrid: () => Hd64GridResult,
  tintHex?: string,
): HTMLCanvasElement {
  const fullKey = tintHex ? `${key}:tint:${tintHex}` : key;
  const cached = bitmapCache.get(fullKey);
  if (cached) return cached;

  let grid = gridCache.get(key);
  if (!grid) {
    grid = buildGrid();
    gridCache.set(key, grid);
  }
  const canvas = rasterizeHdGridToCanvas128(grid, tintHex);
  bitmapCache.set(fullKey, canvas);
  return canvas;
}

const PAD_PALETTE: Record<string, string> = {
  k: '#251b18',
  b: '#3f281b',
  B: '#6b4528',
  w: '#96683c',
  W: '#c4945a',
  O: '#f0b848',
};

export interface EnemyBitmapInfo64 {
  canvas: HTMLCanvasElement;
  /** Fraction (0..1) from top of the 64x64 box to the enemy's real head top pixel */
  headTopFrac: number;
}

const enemyTopFracCache = new Map<string, number>();

export function getEnemyBitmapInfo64(
  enemyKey: PixelEnemyKey,
  state: SpriteAnimState,
  frameIdx: number,
  flashWhite = false,
): EnemyBitmapInfo64 {
  const spec = PIXEL_ENEMY_SPECS[enemyKey];
  const frames = spec.anims[state];
  const idx = Math.max(0, Math.min(frames.length - 1, frameIdx));
  const key = `en:${enemyKey}:${state}:${idx}`;
  const canvas = getOrBuildCanvas(
    key,
    () =>
      upscaleTo64x64(frames[idx], spec.palette, {
        anchorMode: 'bottom',
        srcFootRow: spec.height - 2,
        targetFootRow: 61,
        fitMaxW: 60,
        fitMaxH: 60,
        refineOutline: true,
        directionalShade: true,
      }),
    flashWhite ? '#fff8e0' : undefined,
  );
  let headTopFrac = enemyTopFracCache.get(key);
  if (headTopFrac === undefined) {
    const grid = gridCache.get(key);
    headTopFrac = grid?.opaqueTopRow !== undefined ? grid.opaqueTopRow / 64 : 0.25;
    enemyTopFracCache.set(key, headTopFrac);
  }
  return { canvas, headTopFrac };
}

export function getEnemyBitmap64(
  enemyKey: PixelEnemyKey,
  state: SpriteAnimState,
  frameIdx: number,
  flashWhite = false,
): HTMLCanvasElement {
  return getEnemyBitmapInfo64(enemyKey, state, frameIdx, flashWhite).canvas;
}

export function getTowerBaseBitmap64(
  typeId: TowerTypeId,
  baseFrameIdx: number,
  rarity: TowerRarityId = 'uncommon',
): HTMLCanvasElement {
  const tier = resolveTowerSkinTier(rarity);
  const spec = getTowerSpecForRarity(typeId, rarity);
  const idx = Math.max(0, Math.min(spec.baseFrames.length - 1, baseFrameIdx));
  return getOrBuildCanvas(`twBase:${tier}:${typeId}:${idx}`, () =>
    upscaleTo64x64(spec.baseFrames[idx], spec.palette, {
      anchorMode: 'bottom',
      srcFootRow: PIXEL_TOWER_FOOT_ROW,
      targetFootRow: 61,
      fitMaxW: 60,
      fitMaxH: 60,
      refineOutline: true,
      directionalShade: true,
    }),
  );
}

export function getTowerCharBitmap64(
  typeId: TowerTypeId,
  state: SpriteAnimState,
  frameIdx: number,
  rarity: TowerRarityId = 'uncommon',
): HTMLCanvasElement {
  const tier = resolveTowerSkinTier(rarity);
  const spec = getTowerSpecForRarity(typeId, rarity);
  const frames = spec.charAnims[state];
  const idx = Math.max(0, Math.min(frames.length - 1, frameIdx));
  return getOrBuildCanvas(`twChar:${tier}:${typeId}:${state}:${idx}`, () =>
    upscaleTo64x64(frames[idx], spec.palette, {
      anchorMode: 'bottom',
      srcFootRow: PIXEL_TOWER_FOOT_ROW,
      targetFootRow: 61,
      fitMaxW: 60,
      fitMaxH: 60,
      refineOutline: true,
      directionalShade: true,
    }),
  );
}

export function getTowerCompositeBitmap64(
  typeId: TowerTypeId,
  frameIdx: number,
  rarity: TowerRarityId = 'uncommon',
): HTMLCanvasElement {
  const tier = resolveTowerSkinTier(rarity);
  const spec = getTowerSpecForRarity(typeId, rarity);
  const idx = Math.max(0, Math.min(spec.frames.length - 1, frameIdx));
  return getOrBuildCanvas(`twFull:${tier}:${typeId}:${idx}`, () =>
    upscaleTo64x64(spec.frames[idx], spec.palette, {
      anchorMode: 'bottom',
      srcFootRow: PIXEL_TOWER_FOOT_ROW,
      targetFootRow: 61,
      fitMaxW: 60,
      fitMaxH: 60,
      refineOutline: true,
      directionalShade: true,
    }),
  );
}

export function getTowerCompositeThumb64(
  typeId: TowerTypeId,
  frameIdx = 0,
  rarity: TowerRarityId = 'uncommon',
): string {
  const tier = resolveTowerSkinTier(rarity);
  const key = `twFull:${tier}:${typeId}:${frameIdx}`;
  const cached = pngThumbCache.get(key);
  if (cached) return cached;
  const url = getTowerCompositeBitmap64(typeId, frameIdx, rarity).toDataURL('image/png');
  pngThumbCache.set(key, url);
  return url;
}

export function getPropBitmap64(
  propId: AssetPropId,
  frameIdx = 0,
  isGroundDetail = false,
): HTMLCanvasElement {
  const spec = PIXEL_PROP_SPECS[propId];
  const idx = Math.max(0, Math.min(spec.frames.length - 1, frameIdx));
  return getOrBuildCanvas(`prop:${propId}:${idx}`, () =>
    upscaleTo64x64(spec.frames[idx], spec.palette, {
      anchorMode: isGroundDetail ? 'center' : 'bottom',
      srcFootRow: isGroundDetail ? undefined : spec.height - 2,
      targetFootRow: 61,
      fitMaxW: 60,
      fitMaxH: 60,
      refineOutline: true,
      directionalShade: true,
    }),
  );
}

export function getTowerPadBitmap64(): HTMLCanvasElement {
  return getOrBuildCanvas('ui:towerPad', () =>
    upscaleTo64x64(PIXEL_TOWER_PAD_GRID, PAD_PALETTE, {
      anchorMode: 'center',
      fitMaxW: 62,
      fitMaxH: 48,
      refineOutline: true,
      directionalShade: true,
    }),
  );
}

/**
 * Pre-warms 64×64 bitmaps for a stage's active props, towers, and initial enemy frames
 * so the first combat wave spawns with zero stutter or frame drops.
 */
export function warmupStageBitmaps64(
  propIds: readonly AssetPropId[],
  enemyKeys: readonly PixelEnemyKey[],
): void {
  if (typeof document === 'undefined') return;
  getTowerPadBitmap64();
  for (const pid of propIds) {
    const spec = PIXEL_PROP_SPECS[pid];
    if (!spec) continue;
    for (let f = 0; f < spec.frames.length; f++) getPropBitmap64(pid, f);
  }
  for (const tid of ['archer', 'cannon', 'mage'] as const) {
    for (const r of ['common', 'uncommon'] as const) {
      for (let b = 0; b < 4; b++) getTowerBaseBitmap64(tid, b, r);
      for (let f = 0; f < 15; f++) {
        getTowerCharBitmap64(tid, 'idle', f, r);
        getTowerCharBitmap64(tid, 'attack', f, r);
      }
    }
  }
  for (const ek of enemyKeys) {
    for (let f = 0; f < 15; f++) {
      getEnemyBitmap64(ek, 'walk', f);
    }
    getEnemyBitmap64(ek, 'walk', 0, true);
    for (let f = 0; f < 5; f++) {
      getEnemyBitmap64(ek, 'die', f);
    }
  }
}

export function getHeroBitmap128(
  heroId: HeroId,
  state: HeroAnimState,
  frameIdx: number,
  flashWhite = false,
): HTMLCanvasElement {
  const spec = HERO_SPRITE_SPECS[heroId];
  const frames = spec[state];
  const idx = Math.max(0, Math.min(frames.length - 1, frameIdx));
  return getOrBuildCanvas(
    `hero:${heroId}:${state}:${idx}`,
    () =>
      upscaleTo64x64(frames[idx], spec.palette, {
        anchorMode: 'bottom',
        srcFootRow: HERO_FOOT_ROW,
        targetFootRow: 61,
        fitMaxW: 58,
        fitMaxH: 60,
        refineOutline: true,
        directionalShade: true,
      }),
    flashWhite ? '#fff8e0' : undefined,
  );
}

export function getHeroThumb128(heroId: HeroId, frameIdx = 0): string {
  const key = `heroThumb:${heroId}:${frameIdx}`;
  const cached = pngThumbCache.get(key);
  if (cached) return cached;
  const url = getHeroBitmap128(heroId, 'idle', frameIdx).toDataURL('image/png');
  pngThumbCache.set(key, url);
  return url;
}
