import { renderCelTerrain1000x560 } from './celTerrainBaker';
import { type ModularMapData } from './modularMapGen';

/**
 * Pure-Code Smooth 2D Hand-Drawn Cel-Shading Battlefield Terrain Baker (1000×560).
 * Zero pixel art, zero nearest-neighbor upscaling.
 */

const bakedStageCanvasCache = new Map<string, HTMLCanvasElement>();
const bakedStageUrlCache = new Map<string, string>();
const inFlightBakes = new Map<string, Promise<string>>();

export function getOrBakeStageCanvas(map: ModularMapData, bakeKey?: string): HTMLCanvasElement {
  const key = `${map.stage}:cel2d:${bakeKey ?? 'default'}`;
  const existing = bakedStageCanvasCache.get(key);
  if (existing) return existing;
  const canvas = renderCelTerrain1000x560(map);
  bakedStageCanvasCache.set(key, canvas);
  return canvas;
}

export function getCachedBakedStageUrl(stage: number, bakeKey?: string): string | null {
  return bakedStageUrlCache.get(`${stage}:cel2d:${bakeKey ?? 'default'}`) ?? null;
}

export function bakeModularStageImage(map: ModularMapData, bakeKey?: string): Promise<string> {
  const key = `${map.stage}:cel2d:${bakeKey ?? 'default'}`;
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
