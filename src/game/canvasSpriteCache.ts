import type { AssetPropId } from './assetManifest';
import type { HeroAnimState, HeroId } from './heroSystem';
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
 * Pure-Code 2D Hand-Drawn Cel-Shading Sprite Cache (256×256 smooth anti-aliased):
 *  - 256×256 Towers (split 4-frame base + 15-frame defender + composite, 5 distinct rarities × 3 types)
 *  - 256×256 Heroes (60 animation frames: 10 idle / 15 walk / 30 attack / 5 die)
 *  - 256×256 Enemies & Bosses (50 frames: 15 idle / 15 walk / 15 attack / 5 die)
 *  - 256×256 Scenery Props & Sandstone Runic Tower Pad
 * Zero pixel art, zero nearest-neighbor staircasing, smooth rounded dark-ink cel shading.
 */

const bitmapCache = new Map<string, HTMLCanvasElement>();
const pngThumbCache = new Map<string, string>();

export function preloadCorePaintedAssets(): void {
  // Pure-code procedural cel-shaded buffers generate synchronously on demand.
}

export function onPaintedAssetsReady(_cb: () => void): () => void {
  return () => {};
}

export interface EnemyBitmapInfo64 {
  canvas: HTMLCanvasElement;
  headTopFrac: number;
}

const ENEMY_HEAD_TOP_FRAC: Record<PixelEnemyKey, number> = {
  coral: 0.36,
  amber: 0.22,
  boar: 0.26,
  shaman: 0.16,
  lizard: 0.22,
  teal: 0.20,
  troll: 0.15,
  knight: 0.14,
  violet: 0.16,
  wyvern: 0.12,
};

export function getEnemyBitmapInfo64(
  enemyKey: PixelEnemyKey,
  state: SpriteAnimState,
  frameIdx: number,
  flashWhite = false,
): EnemyBitmapInfo64 {
  const idx = Math.max(0, Math.round(frameIdx) % (state === 'die' ? 5 : 15));
  const key = `celEn:${enemyKey}:${state}:${idx}:${flashWhite ? 'f' : 'n'}`;
  let canvas = bitmapCache.get(key);
  if (!canvas) {
    canvas = renderVectorEnemy256(enemyKey, state, idx, flashWhite);
    bitmapCache.set(key, canvas);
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

export function getEnemyThumb64(enemyKey: PixelEnemyKey, frameIdx = 0): string {
  const idx = ((Math.round(frameIdx) % 15) + 15) % 15;
  const key = `celEnThumb:${enemyKey}:${idx}`;
  let url = pngThumbCache.get(key);
  if (!url) {
    url = getEnemyBitmap64(enemyKey, 'walk', idx, false).toDataURL('image/png');
    pngThumbCache.set(key, url);
  }
  return url;
}

export function getTowerBaseBitmap64(
  typeId: TowerTypeId,
  baseFrameIdx: number,
  rarity: TowerRarityId = 'uncommon',
): HTMLCanvasElement {
  const idx = ((Math.round(baseFrameIdx) % 4) + 4) % 4;
  const key = `celTwBase:${rarity}:${typeId}:${idx}`;
  let canvas = bitmapCache.get(key);
  if (!canvas) {
    canvas = renderVectorTowerBase256(typeId, rarity, idx);
    bitmapCache.set(key, canvas);
  }
  return canvas;
}

export function getTowerCharBitmap64(
  typeId: TowerTypeId,
  state: SpriteAnimState,
  frameIdx: number,
  rarity: TowerRarityId = 'uncommon',
): HTMLCanvasElement {
  const idx = ((Math.round(frameIdx) % 15) + 15) % 15;
  const key = `celTwChar:${rarity}:${typeId}:${state}:${idx}`;
  let canvas = bitmapCache.get(key);
  if (!canvas) {
    canvas = renderVectorTowerChar256(typeId, rarity, state, idx);
    bitmapCache.set(key, canvas);
  }
  return canvas;
}

export function getTowerCompositeBitmap64(
  typeId: TowerTypeId,
  frameIdx: number,
  rarity: TowerRarityId = 'uncommon',
): HTMLCanvasElement {
  const idx = ((Math.round(frameIdx) % 15) + 15) % 15;
  const key = `celTwFull:${rarity}:${typeId}:${idx}`;
  let canvas = bitmapCache.get(key);
  if (!canvas) {
    canvas = renderVectorTowerComposite256(typeId, rarity, idx);
    bitmapCache.set(key, canvas);
  }
  return canvas;
}

export function getTowerCompositeThumb64(
  typeId: TowerTypeId,
  frameIdx = 0,
  rarity: TowerRarityId = 'uncommon',
): string {
  const idx = ((Math.round(frameIdx) % 15) + 15) % 15;
  const key = `celTwFull:${rarity}:${typeId}:${idx}`;
  let url = pngThumbCache.get(key);
  if (!url) {
    url = getTowerCompositeBitmap64(typeId, idx, rarity).toDataURL('image/png');
    pngThumbCache.set(key, url);
  }
  return url;
}

export function getPropBitmap64(
  propId: AssetPropId,
  frameIdx = 0,
  _isGroundDetail = false,
): HTMLCanvasElement {
  const idx = propId === 'windmill' || propId === 'campfire' || propId === 'lanternPost' ? Math.abs(Math.round(frameIdx)) % 2 : 0;
  const key = `celProp:${propId}:${idx}`;
  let canvas = bitmapCache.get(key);
  if (!canvas) {
    canvas = renderVectorProp256(propId, idx);
    bitmapCache.set(key, canvas);
  }
  return canvas;
}

export function getTowerPadBitmap64(): HTMLCanvasElement {
  const key = 'celUi:towerPad';
  let canvas = bitmapCache.get(key);
  if (!canvas) {
    canvas = renderVectorTowerPad256();
    bitmapCache.set(key, canvas);
  }
  return canvas;
}

export function warmupStageBitmaps64(
  propIds: readonly AssetPropId[],
  enemyKeys: readonly PixelEnemyKey[],
): void {
  if (typeof document === 'undefined') return;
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
  const maxFrames = state === 'idle' ? 10 : state === 'walk' ? 15 : state === 'attack' ? 30 : 5;
  const idx = ((Math.round(frameIdx) % maxFrames) + maxFrames) % maxFrames;
  const key = `celHero:${heroId}:${state}:${idx}:${flashWhite ? 'f' : 'n'}`;
  let canvas = bitmapCache.get(key);
  if (!canvas) {
    canvas = renderVectorHero256(heroId, state, idx, flashWhite);
    bitmapCache.set(key, canvas);
  }
  return canvas;
}

export function getHeroThumb128(heroId: HeroId, frameIdx = 0): string {
  const idx = ((Math.round(frameIdx) % 10) + 10) % 10;
  const key = `celHeroThumb:${heroId}:${idx}`;
  let url = pngThumbCache.get(key);
  if (!url) {
    url = getHeroBitmap128(heroId, 'idle', idx, false).toDataURL('image/png');
    pngThumbCache.set(key, url);
  }
  return url;
}
