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
 * High-Resolution Modern Casual 2D Stylized / Cartoon Vector Sprite Cache (256×256).
 * Replaces legacy pixel-art caches with silky-smooth anti-aliased Bézier vector art,
 * rich multi-stop gradients, warm rounded ink outlines, and specular glow effects
 * — zero pixel art, blazing 60fps caching for Mobile Safari, PC, and Samsung Smart TVs.
 */

const bitmapCache = new Map<string, HTMLCanvasElement>();
const pngThumbCache = new Map<string, string>();

export interface EnemyBitmapInfo64 {
  canvas: HTMLCanvasElement;
  /** Fraction (0..1) from top of the 256x256 box to the enemy's real head top */
  headTopFrac: number;
}

const ENEMY_HEAD_TOP_FRAC: Record<PixelEnemyKey, number> = {
  coral: 0.36,
  amber: 0.24,
  boar: 0.30,
  shaman: 0.18,
  lizard: 0.24,
  teal: 0.24,
  troll: 0.22,
  knight: 0.16,
  violet: 0.18,
  wyvern: 0.14,
};

export function getEnemyBitmapInfo64(
  enemyKey: PixelEnemyKey,
  state: SpriteAnimState,
  frameIdx: number,
  flashWhite = false,
): EnemyBitmapInfo64 {
  const idx = Math.max(0, Math.round(frameIdx) % (state === 'die' ? 5 : 15));
  const key = `vecEn:${enemyKey}:${state}:${idx}:${flashWhite ? 'f' : 'n'}`;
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

export function getTowerBaseBitmap64(
  typeId: TowerTypeId,
  baseFrameIdx: number,
  rarity: TowerRarityId = 'uncommon',
): HTMLCanvasElement {
  const idx = ((Math.round(baseFrameIdx) % 4) + 4) % 4;
  const key = `vecTwBase256:${rarity}:${typeId}:${idx}`;
  const cached = bitmapCache.get(key);
  if (cached) return cached;
  const canvas = renderVectorTowerBase256(typeId, rarity, idx);
  bitmapCache.set(key, canvas);
  return canvas;
}

export function getTowerCharBitmap64(
  typeId: TowerTypeId,
  state: SpriteAnimState,
  frameIdx: number,
  rarity: TowerRarityId = 'uncommon',
): HTMLCanvasElement {
  const idx = ((Math.round(frameIdx) % 15) + 15) % 15;
  const key = `vecTwChar256:${rarity}:${typeId}:${state}:${idx}`;
  const cached = bitmapCache.get(key);
  if (cached) return cached;
  const canvas = renderVectorTowerChar256(typeId, rarity, state, idx);
  bitmapCache.set(key, canvas);
  return canvas;
}

export function getTowerCompositeBitmap64(
  typeId: TowerTypeId,
  frameIdx: number,
  rarity: TowerRarityId = 'uncommon',
): HTMLCanvasElement {
  const idx = ((Math.round(frameIdx) % 15) + 15) % 15;
  const key = `vecTwFull256:${rarity}:${typeId}:${idx}`;
  const cached = bitmapCache.get(key);
  if (cached) return cached;
  const canvas = renderVectorTowerComposite256(typeId, rarity, idx);
  bitmapCache.set(key, canvas);
  return canvas;
}

export function getTowerCompositeThumb64(
  typeId: TowerTypeId,
  frameIdx = 0,
  rarity: TowerRarityId = 'uncommon',
): string {
  const idx = ((Math.round(frameIdx) % 15) + 15) % 15;
  const key = `vecTwFull256:${rarity}:${typeId}:${idx}`;
  const cached = pngThumbCache.get(key);
  if (cached) return cached;
  const url = getTowerCompositeBitmap64(typeId, idx, rarity).toDataURL('image/png');
  pngThumbCache.set(key, url);
  return url;
}

export function getPropBitmap64(
  propId: AssetPropId,
  frameIdx = 0,
  _isGroundDetail = false,
): HTMLCanvasElement {
  const idx = ((Math.round(frameIdx) % 4) + 4) % 4;
  const key = `vecProp256:${propId}:${idx}`;
  const cached = bitmapCache.get(key);
  if (cached) return cached;
  const canvas = renderVectorProp256(propId, idx);
  bitmapCache.set(key, canvas);
  return canvas;
}

export function getTowerPadBitmap64(): HTMLCanvasElement {
  const key = 'vecUi:towerPad256';
  const cached = bitmapCache.get(key);
  if (cached) return cached;
  const canvas = renderVectorTowerPad256();
  bitmapCache.set(key, canvas);
  return canvas;
}

/**
 * Pre-warms smooth 256×256 vector bitmaps for a stage's active props, towers,
 * and initial enemy frames so combat starts buttery-smooth with zero stutter.
 */
export function warmupStageBitmaps64(
  propIds: readonly AssetPropId[],
  enemyKeys: readonly PixelEnemyKey[],
): void {
  if (typeof document === 'undefined') return;
  getTowerPadBitmap64();
  for (const pid of propIds) {
    getPropBitmap64(pid, 0);
  }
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
  const key = `vecHero256:${heroId}:${state}:${idx}:${flashWhite ? 'f' : 'n'}`;
  const cached = bitmapCache.get(key);
  if (cached) return cached;
  const canvas = renderVectorHero256(heroId, state, idx, flashWhite);
  bitmapCache.set(key, canvas);
  return canvas;
}

export function getHeroThumb128(heroId: HeroId, frameIdx = 0): string {
  const key = `vecHeroThumb256:${heroId}:${frameIdx}`;
  const cached = pngThumbCache.get(key);
  if (cached) return cached;
  const url = getHeroBitmap128(heroId, 'idle', frameIdx).toDataURL('image/png');
  pngThumbCache.set(key, url);
  return url;
}
