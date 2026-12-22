import sumieStageMapUrl from '../assets/images/sumie_td_map_1797856577532.jpg';
import sumieHeroUrl from '../assets/images/sumie_spirit_hero_1797856575926.jpg';
import sumieDragonRingUrl from '../assets/images/sumie_dragons_ring_1797856572823.jpg';
import {
  loadKeyedSprite,
  loadStageImage,
  type CroppedSpriteAsset,
} from './chromaKey';

export interface HybridSpritePack {
  stage: HTMLImageElement;
  hero: CroppedSpriteAsset;
  dragonRing: CroppedSpriteAsset;
}

let cachedPack: HybridSpritePack | null = null;
let loadingPromise: Promise<HybridSpritePack> | null = null;

/**
 * Loads and caches the unified veteran-style sumi-e sprite layers once,
 * keying the pure flat cyan backgrounds cleanly onto transparent canvases.
 */
export function loadHybridSpritePack(): Promise<HybridSpritePack> {
  if (cachedPack) return Promise.resolve(cachedPack);
  if (loadingPromise) return loadingPromise;

  loadingPromise = Promise.all([
    loadStageImage(sumieStageMapUrl),
    loadKeyedSprite(sumieHeroUrl, 720),
    loadKeyedSprite(sumieDragonRingUrl, 780),
  ]).then(([stage, hero, dragonRing]) => {
    cachedPack = { stage, hero, dragonRing };
    return cachedPack;
  });

  return loadingPromise;
}

export function getCachedHybridSpritePack(): HybridSpritePack | null {
  return cachedPack;
}
