import type { Point2D } from './chapterMapData';
import {
  MOD_MAP_H,
  MOD_MAP_W,
  type ModularMapData,
} from './modularMapGen';

/**
 * Offscreen HTML5 Canvas baker that composites seamless AI-painted ground,
 * river/lava, and dirt/stone road textures into a SINGLE crisp 1000x560 WebP
 * image URL per stage.
 *
 * Baking once per stage eliminates heavy SVG <pattern> re-rasterization
 * stalls and locks mobile & desktop performance to a rock-solid 60fps while
 * keeping animated river ripples, bridges, swaying trees, towers, and enemies
 * razor-sharp in the SVG overlay.
 */

const imageCache = new Map<string, Promise<HTMLImageElement>>();
const bakedUrlCache = new Map<string, string>();

function makeCacheKey(stage: number, cacheKey?: string): string {
  return `${stage}:${cacheKey ?? 'default'}`;
}

export function invalidateBakedStageCache(stage?: number): void {
  if (stage === undefined) {
    bakedUrlCache.clear();
    return;
  }
  const prefix = `${stage}:`;
  for (const key of bakedUrlCache.keys()) {
    if (key.startsWith(prefix)) {
      bakedUrlCache.delete(key);
    }
  }
}

function loadTexture(src: string): Promise<HTMLImageElement> {
  const existing = imageCache.get(src);
  if (existing) return existing;

  const p = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(() => resolve(img), () => resolve(img));
      } else {
        resolve(img);
      }
    };
    img.onerror = (err) => {
      imageCache.delete(src);
      reject(err);
    };
    img.src = src;
  });
  imageCache.set(src, p);
  return p;
}

export function prebakeModularStage(map: ModularMapData, cacheKey?: string): void {
  if (typeof document === 'undefined') return;
  if (getCachedBakedStageUrl(map.stage, cacheKey)) return;
  void bakeModularStageImage(map, cacheKey).catch(() => {});
}

function tracePolyline(ctx: CanvasRenderingContext2D, pts: readonly Point2D[]): void {
  ctx.beginPath();
  if (pts.length === 0) return;
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
}

function makeScaledPattern(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  tileSize: number,
): CanvasPattern | null {
  const tile = document.createElement('canvas');
  tile.width = tileSize;
  tile.height = tileSize;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;
  tctx.drawImage(img, 0, 0, tileSize, tileSize);
  return ctx.createPattern(tile, 'repeat');
}

export function getCachedBakedStageUrl(stage: number, cacheKey?: string): string | null {
  return bakedUrlCache.get(makeCacheKey(stage, cacheKey)) ?? null;
}

export async function bakeModularStageImage(
  map: ModularMapData,
  cacheKey?: string,
): Promise<string> {
  const key = makeCacheKey(map.stage, cacheKey);
  const cached = bakedUrlCache.get(key);
  if (cached) return cached;

  const { biome } = map;
  const [groundImg, roadImg, streamImg] = await Promise.all([
    loadTexture(biome.groundTex),
    loadTexture(biome.roadTex),
    map.streamPoints ? loadTexture(biome.streamTex) : Promise.resolve(null),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = MOD_MAP_W;
  canvas.height = MOD_MAP_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context for modular map baker');
  }

  // Fallback solid backdrop
  ctx.fillStyle = biome.backdropHex;
  ctx.fillRect(0, 0, MOD_MAP_W, MOD_MAP_H);

  // Layer 1: Seamless AI-painted ground texture (with optional biome tint filter)
  ctx.save();
  if (biome.groundTint) {
    ctx.filter = biome.groundTint;
  }
  const gPat = makeScaledPattern(ctx, groundImg, biome.groundScale);
  if (gPat) {
    ctx.fillStyle = gPat;
    ctx.fillRect(0, 0, MOD_MAP_W, MOD_MAP_H);
  }
  ctx.restore();

  // Layer 2: Soft feathered radial biome glazes to break any tile repetition smoothly
  for (const pt of map.groundPatches) {
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.rotate((pt.rotDeg * Math.PI) / 180);
    ctx.scale(1, pt.ry / Math.max(1, pt.rx));
    const grad = ctx.createRadialGradient(0, 0, pt.rx * 0.1, 0, 0, pt.rx);
    grad.addColorStop(0, pt.color);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, pt.rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Layer 3: Winding river or molten lava channel with stony shoreline rims
  if (map.streamPoints && map.streamPoints.length > 1) {
    const sw = map.streamWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    tracePolyline(ctx, map.streamPoints);
    ctx.strokeStyle = biome.streamBankHex;
    ctx.lineWidth = sw + 22;
    ctx.stroke();

    tracePolyline(ctx, map.streamPoints);
    ctx.strokeStyle = biome.streamEdgeHex;
    ctx.lineWidth = sw + 10;
    ctx.stroke();

    ctx.save();
    ctx.globalAlpha = 0.65;
    tracePolyline(ctx, map.streamPoints);
    ctx.strokeStyle = '#2a221d';
    ctx.lineWidth = sw + 4;
    ctx.stroke();
    ctx.restore();

    if (streamImg) {
      const sPat = makeScaledPattern(ctx, streamImg, biome.streamScale);
      if (sPat) {
        tracePolyline(ctx, map.streamPoints);
        ctx.strokeStyle = sPat;
        ctx.lineWidth = sw;
        ctx.stroke();
      }
    }
  }

  // Layer 4: Layered dual-outlined road ribbons textured with seamless AI dirt/cobblestone
  const rw = map.roadWidth;
  const lanes = (map.upperLane ? [map.upperLane, map.lowerLane] : [map.lowerLane]).filter(
    (lane) => lane.length > 1,
  );
  const rPat = lanes.length > 0 ? makeScaledPattern(ctx, roadImg, biome.roadScale) : null;

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft road drop shadow
  ctx.save();
  ctx.translate(0, 4);
  for (const lane of lanes) {
    tracePolyline(ctx, lane);
    ctx.strokeStyle = 'rgba(26, 20, 14, 0.24)';
    ctx.lineWidth = rw + 18;
    ctx.stroke();
  }
  ctx.restore();

  // Dark storybook ink border
  for (const lane of lanes) {
    tracePolyline(ctx, lane);
    ctx.strokeStyle = biome.roadRimHex;
    ctx.lineWidth = rw + 12;
    ctx.stroke();
  }

  // Warm curb / earth bevel shoulder
  for (const lane of lanes) {
    tracePolyline(ctx, lane);
    ctx.strokeStyle = biome.roadShoulderHex;
    ctx.lineWidth = rw + 6;
    ctx.stroke();
  }

  // Real seamless AI dirt or cobblestone texture surface
  if (rPat) {
    for (const lane of lanes) {
      tracePolyline(ctx, lane);
      ctx.strokeStyle = rPat;
      ctx.lineWidth = rw;
      ctx.stroke();
    }
  }

  // Subtle lighter worn centerline highlight
  ctx.save();
  ctx.globalAlpha = 0.55;
  for (const lane of lanes) {
    tracePolyline(ctx, lane);
    ctx.strokeStyle = biome.roadHighlightHex;
    ctx.lineWidth = rw * 0.4;
    ctx.stroke();
  }
  ctx.restore();

  // Layer 5: Organic grassy/earthen clearing halos anchoring the 3 towers into the ground
  for (const slot of map.towerSlots) {
    ctx.save();
    ctx.fillStyle = biome.clearingTint;
    ctx.strokeStyle = biome.clearingRimHex;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(slot.x, slot.y + 42, 62, 27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Layer 6: Subtle warm atmospheric edge vignette so battlefield focal center pops
  const vig = ctx.createRadialGradient(
    MOD_MAP_W * 0.5,
    MOD_MAP_H * 0.5,
    MOD_MAP_W * 0.3,
    MOD_MAP_W * 0.5,
    MOD_MAP_H * 0.5,
    MOD_MAP_W * 0.68,
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(22,18,12,0.28)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, MOD_MAP_W, MOD_MAP_H);

  // Layer 7: Medieval Pixel-Art harmonization pass (exact 4x uniform square pixels: 250x140)
  // Export directly at 250x140 so PNG encoding is ~16x faster & SVG <image style="image-rendering: pixelated">
  // upscales crisply to 1000x560 on GPU with zero blur or extra memory bloat!
  const pxW = 250;
  const pxH = 140;
  const pxCanvas = document.createElement('canvas');
  pxCanvas.width = pxW;
  pxCanvas.height = pxH;
  const pctx = pxCanvas.getContext('2d', { willReadFrequently: true });
  if (pctx) {
    pctx.imageSmoothingEnabled = true;
    pctx.drawImage(canvas, 0, 0, pxW, pxH);
    const imgData = pctx.getImageData(0, 0, pxW, pxH);
    const d = imgData.data;
    // Gentle medieval RPG palette harmonization: slight desaturation + warm earth tone + clean stepped bands
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      const lum = r * 0.299 + g * 0.587 + b * 0.114;
      const mr = r * 0.72 + lum * 0.28 + 2;
      const mg = g * 0.72 + lum * 0.28;
      const mb = b * 0.70 + lum * 0.30 - 3;
      const step = 18;
      d[i] = Math.max(0, Math.min(255, Math.round(mr / step) * step));
      d[i + 1] = Math.max(0, Math.min(255, Math.round(mg / step) * step));
      d[i + 2] = Math.max(0, Math.min(255, Math.round(mb / step) * step));
    }
    pctx.putImageData(imgData, 0, 0);

    const url = pxCanvas.toDataURL('image/png');
    bakedUrlCache.set(key, url);
    return url;
  }

  const url = canvas.toDataURL('image/png');
  bakedUrlCache.set(key, url);
  return url;
}
