import { renderHiResPixelTerrain500x280 } from './hiResPixelWorld';
import { MOD_MAP_H, MOD_MAP_W, type ModularMapData } from './modularMapGen';

/**
 * Pure-Code Crisp High-Resolution Pixel Art Battlefield Terrain Baker (1000×560).
 * Generates 500×280 integer pixel art (Bayer-dithered hills, cobble/dirt paths with dark ink curbs,
 * biome grass blades & wildflowers, pixel streams) and upscales exact 2× with nearest-neighbor.
 */

const TEX_W = MOD_MAP_W; // 1000
const TEX_H = MOD_MAP_H; // 560

const bakedStageCanvasCache = new Map<string, HTMLCanvasElement>();
const bakedStageUrlCache = new Map<string, string>();
const inFlightBakes = new Map<string, Promise<string>>();

function renderPixelStageCanvas(map: ModularMapData): HTMLCanvasElement {
  const low = renderHiResPixelTerrain500x280(map);
  const canvas = document.createElement('canvas');
  canvas.width = TEX_W;
  canvas.height = TEX_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return low;

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(low, 0, 0, TEX_W, TEX_H);
  return canvas;
}

export function getOrBakeStageCanvas(map: ModularMapData, bakeKey?: string): HTMLCanvasElement {
  const key = `${map.stage}:hrpx:${bakeKey ?? 'default'}`;
  const existing = bakedStageCanvasCache.get(key);
  if (existing) return existing;
  const canvas = renderPixelStageCanvas(map);
  bakedStageCanvasCache.set(key, canvas);
  return canvas;
}

export function getCachedBakedStageUrl(stage: number, bakeKey?: string): string | null {
  return bakedStageUrlCache.get(`${stage}:hrpx:${bakeKey ?? 'default'}`) ?? null;
}

export function bakeModularStageImage(map: ModularMapData, bakeKey?: string): Promise<string> {
  const key = `${map.stage}:hrpx:${bakeKey ?? 'default'}`;
  const cached = bakedStageUrlCache.get(key);
  if (cached) return Promise.resolve(cached);

  const pending = inFlightBakes.get(key);
  if (pending) return pending;

  const task = Promise.resolve().then(() => {
    const canvas = getOrBakeStageCanvas(map, bakeKey);
    const dataUrl = canvas.toDataURL('image/png');
    if (dataUrl) bakedStageUrlCache.set(key, dataUrl);
    inFlightBakes.delete(key);
    return dataUrl;
  });

  inFlightBakes.set(key, task);
  return task;
}

export function prebakeModularStage(map: ModularMapData, bakeKey?: string): void {
  getOrBakeStageCanvas(map, bakeKey);
}
