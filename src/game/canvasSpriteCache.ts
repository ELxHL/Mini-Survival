import type { AssetPropId } from './assetManifest';
import type { HeroAnimState, HeroId } from './heroSystem';
import {
  getPaintedAssetsVersion,
  onPaintedAssetsReady,
  preloadCorePaintedAssets,
  renderPaintedEnemy256,
  renderPaintedHero256,
  renderPaintedProp256,
  renderPaintedTowerBase256,
  renderPaintedTowerChar256,
  renderPaintedTowerComposite256,
  renderPaintedTowerPad256,
} from './paintedSpriteEngine';
import type { PixelEnemyKey, SpriteAnimState } from './pixelSprites';
import type { TowerRarityId, TowerTypeId } from './towerData';
import { renderVectorEnemy256 } from './vectorEnemies256';
import { renderVectorHero256 } from './vectorHeroes256';
import { renderVectorProp256, renderVectorTowerPad256 } from './vectorProps256';
import {
  renderVectorTowerBase256,
  renderVectorTowerChar256,
  renderVectorTowerComposite256,
} from './vectorTowers256';

/**
 * Hand-Painted Kingdom Rush / Gold Tower Defense Sprite Cache (256×256).
 * Serves authentic hand-painted WebP composites once loaded, falling back
 * instantaneously during the first ~40ms decode or headless unit tests.
 */

const bitmapCache = new Map<string, HTMLCanvasElement>();
const pngThumbCache = new Map<string, string>();
let lastAssetVer = -1;

function syncCacheVersion(): void {
  const v = getPaintedAssetsVersion();
  if (v !== lastAssetVer) {
    lastAssetVer = v;
    bitmapCache.clear();
    pngThumbCache.clear();
  }
}

export { onPaintedAssetsReady, preloadCorePaintedAssets };

if (typeof Image !== 'undefined') {
  preloadCorePaintedAssets();
}

export interface EnemyBitmapInfo64 {
  canvas: HTMLCanvasElement;
  headTopFrac: number;
}

const ENEMY_HEAD_TOP_FRAC: Record<PixelEnemyKey, number> = {
  coral: 0.36,
  amber: 0.22,
  boar: 0.24,
  shaman: 0.18,
  lizard: 0.24,
  teal: 0.20,
  troll: 0.16,
  knight: 0.14,
  violet: 0.16,
  wyvern: 0.10,
};

export function getEnemyBitmapInfo64(
  enemyKey: PixelEnemyKey,
  state: SpriteAnimState,
  frameIdx: number,
  flashWhite = false,
): EnemyBitmapInfo64 {
  syncCacheVersion();
  const idx = Math.max(0, Math.round(frameIdx) % (state === 'die' ? 5 : 15));
  const key = `pEn:${enemyKey}:${state}:${idx}:${flashWhite ? 'f' : 'n'}`;
  let canvas = bitmapCache.get(key);
  if (!canvas) {
    const painted = renderPaintedEnemy256(enemyKey, state, idx, flashWhite);
    if (painted) {
      canvas = painted;
      bitmapCache.set(key, canvas);
    } else {
      canvas = renderVectorEnemy256(enemyKey, state, idx, flashWhite);
    }
  }
  return {
    canvas,
    headTopFrac: ENEMY_HEAD_TOP_FRAC[enemyKey] ?? 0.22,
  };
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
  syncCacheVersion();
  const idx = ((Math.round(baseFrameIdx) % 4) + 4) % 4;
  const key = `pTwBase:${rarity}:${typeId}:${idx}`;
  const cached = bitmapCache.get(key);
  if (cached) return cached;
  const painted = renderPaintedTowerBase256(typeId, rarity, idx);
  if (painted) {
    bitmapCache.set(key, painted);
    return painted;
  }
  return renderVectorTowerBase256(typeId, rarity, idx);
}

export function getTowerCharBitmap64(
  typeId: TowerTypeId,
  state: SpriteAnimState,
  frameIdx: number,
  rarity: TowerRarityId = 'uncommon',
): HTMLCanvasElement {
  syncCacheVersion();
  const idx = ((Math.round(frameIdx) % 15) + 15) % 15;
  const key = `pTwChar:${rarity}:${typeId}:${state}:${idx}`;
  const cached = bitmapCache.get(key);
  if (cached) return cached;
  const painted = renderPaintedTowerChar256(typeId, rarity, state, idx);
  if (painted) {
    bitmapCache.set(key, painted);
    return painted;
  }
  return renderVectorTowerChar256(typeId, rarity, state, idx);
}

export function getTowerCompositeBitmap64(
  typeId: TowerTypeId,
  frameIdx: number,
  rarity: TowerRarityId = 'uncommon',
): HTMLCanvasElement {
  syncCacheVersion();
  const idx = ((Math.round(frameIdx) % 15) + 15) % 15;
  const key = `pTwFull:${rarity}:${typeId}:${idx}`;
  const cached = bitmapCache.get(key);
  if (cached) return cached;
  const painted = renderPaintedTowerComposite256(typeId, rarity, idx);
  if (painted) {
    bitmapCache.set(key, painted);
    return painted;
  }
  return renderVectorTowerComposite256(typeId, rarity, idx);
}

export function getTowerCompositeThumb64(
  typeId: TowerTypeId,
  frameIdx = 0,
  rarity: TowerRarityId = 'uncommon',
): string {
  syncCacheVersion();
  const idx = ((Math.round(frameIdx) % 15) + 15) % 15;
  const key = `pTwFull:${rarity}:${typeId}:${idx}`;
  const cached = pngThumbCache.get(key);
  if (cached) return cached;
  const painted = renderPaintedTowerComposite256(typeId, rarity, idx);
  if (painted) {
    const url = painted.toDataURL('image/png');
    pngThumbCache.set(key, url);
    return url;
  }
  return renderVectorTowerComposite256(typeId, rarity, idx).toDataURL('image/png');
}

export function getPropBitmap64(
  propId: AssetPropId,
  frameIdx = 0,
  _isGroundDetail = false,
): HTMLCanvasElement {
  syncCacheVersion();
  const idx = ((Math.round(frameIdx) % 4) + 4) % 4;
  const key = `pProp:${propId}`;
  const cached = bitmapCache.get(key);
  if (cached) return cached;
  const painted = renderPaintedProp256(propId);
  if (painted) {
    bitmapCache.set(key, painted);
    return painted;
  }
  return renderVectorProp256(propId, idx);
}

export function getTowerPadBitmap64(): HTMLCanvasElement {
  syncCacheVersion();
  const key = 'pUi:towerPad';
  const cached = bitmapCache.get(key);
  if (cached) return cached;
  const painted = renderPaintedTowerPad256();
  if (painted) {
    bitmapCache.set(key, painted);
    return painted;
  }
  return renderVectorTowerPad256();
}

export function warmupStageBitmaps64(
  propIds: readonly AssetPropId[],
  enemyKeys: readonly PixelEnemyKey[],
): void {
  if (typeof document === 'undefined') return;
  preloadCorePaintedAssets();
  getTowerPadBitmap64();
  for (const pid of propIds) getPropBitmap64(pid, 0);
  for (const tid of ['archer', 'cannon', 'mage'] as const) {
    for (const r of ['common', 'uncommon'] as const) {
      for (let b = 0; b < 4; b++) getTowerBaseBitmap64(tid, b, r);
      getTowerCharBitmap64(tid, 'idle', 0, r);
      getTowerCharBitmap64(tid, 'attack', 9, r);
    }
  }
  for (const ek of enemyKeys) {
    getEnemyBitmap64(ek, 'walk', 0);
    getEnemyBitmap64(ek, 'walk', 0, true);
    getEnemyBitmap64(ek, 'die', 0);
  }
}

export function getHeroBitmap128(
  heroId: HeroId,
  state: HeroAnimState,
  frameIdx: number,
  flashWhite = false,
): HTMLCanvasElement {
  syncCacheVersion();
  const maxFrames = state === 'idle' ? 10 : state === 'walk' ? 15 : state === 'attack' ? 30 : 5;
  const idx = ((Math.round(frameIdx) % maxFrames) + maxFrames) % maxFrames;
  const key = `pHero:${heroId}:${state}:${idx}:${flashWhite ? 'f' : 'n'}`;
  const cached = bitmapCache.get(key);
  if (cached) return cached;
  const painted = renderPaintedHero256(heroId, state, idx, flashWhite);
  if (painted) {
    bitmapCache.set(key, painted);
    return painted;
  }
  return renderVectorHero256(heroId, state, idx, flashWhite);
}

export function getHeroThumb128(heroId: HeroId, frameIdx = 0): string {
  syncCacheVersion();
  const key = `pHeroThumb:${heroId}:${frameIdx}`;
  const cached = pngThumbCache.get(key);
  if (cached) return cached;
  const painted = renderPaintedHero256(heroId, 'idle', frameIdx);
  if (painted) {
    const url = painted.toDataURL('image/png');
    pngThumbCache.set(key, url);
    return url;
  }
  return renderVectorHero256(heroId, 'idle', frameIdx).toDataURL('image/png');
}
