import type { GAME_ASSETS } from './assetManifest';
import type { Point2D } from './chapterMapData';
import {
  MOD_MAP_H,
  MOD_MAP_W,
  type ModularBiomeId,
  type ModularMapData,
} from './modularMapGen';
import { getPaintedAssetsVersion, getPaintedTextureImage } from './paintedSpriteEngine';

/**
 * Hand-Painted Storybook Battlefield Terrain Baker (1000×560).
 * Tiles authentic hand-painted terrain, dirt/stone roads, water, and lava WebP textures
 * from /public/assets/game/textures/ with organic sunlit shading, soft stone curbs,
 * riverbanks, foam highlights, and scattered wildflowers inspired by Kingdom Rush 5!
 */

const TEX_W = MOD_MAP_W; // 1000
const TEX_H = MOD_MAP_H; // 560

const bakedStageCanvasCache = new Map<string, HTMLCanvasElement>();
const bakedStageUrlCache = new Map<string, string>();
const inFlightBakes = new Map<string, Promise<string>>();
let lastBakedVersion = -1;

function syncBakeVersion(): void {
  const v = getPaintedAssetsVersion();
  if (v !== lastBakedVersion) {
    lastBakedVersion = v;
    bakedStageCanvasCache.clear();
    bakedStageUrlCache.clear();
  }
}

interface BiomeTexConfig {
  groundTex: keyof typeof GAME_ASSETS.textures;
  roadTex: keyof typeof GAME_ASSETS.textures;
  streamTex: keyof typeof GAME_ASSETS.textures;
  groundTint?: string;
  baseFallback: string;
  hillLight: string;
  hillShade: string;
  roadRim: string;
  roadFallback: string;
  bankRim: string;
  streamFallback: string;
  foamCol: string;
  flowerA: string;
  flowerB: string;
}

const BIOME_TEX: Record<ModularBiomeId, BiomeTexConfig> = {
  meadow: {
    groundTex: 'grass',
    roadTex: 'roadDirt',
    streamTex: 'water',
    baseFallback: '#68b040',
    hillLight: '#b3f078',
    hillShade: '#2d591a',
    roadRim: '#634323',
    roadFallback: '#e6c58a',
    bankRim: '#2e592d',
    streamFallback: '#3da8e0',
    foamCol: '#e8fcff',
    flowerA: '#fff594',
    flowerB: '#ff9ec9',
  },
  blossom: {
    groundTex: 'grass',
    roadTex: 'roadDirt',
    streamTex: 'water',
    groundTint: 'rgba(255, 224, 238, 0.14)',
    baseFallback: '#7ac259',
    hillLight: '#ffe0f0',
    hillShade: '#3d692e',
    roadRim: '#6b4942',
    roadFallback: '#edd2bc',
    bankRim: '#3e663b',
    streamFallback: '#58bceb',
    foamCol: '#fff2fa',
    flowerA: '#ffbadb',
    flowerB: '#ff8cc4',
  },
  autumn: {
    groundTex: 'autumn',
    roadTex: 'roadDirt',
    streamTex: 'water',
    baseFallback: '#b88f3d',
    hillLight: '#ffe08a',
    hillShade: '#593d14',
    roadRim: '#54351d',
    roadFallback: '#d9ae79',
    bankRim: '#4f3a1b',
    streamFallback: '#3b8fb8',
    foamCol: '#e6f7ff',
    flowerA: '#ff8c33',
    flowerB: '#ffe678',
  },
  desert: {
    groundTex: 'desert',
    roadTex: 'roadStone',
    streamTex: 'water',
    baseFallback: '#e3bb68',
    hillLight: '#fff0bd',
    hillShade: '#8a5f22',
    roadRim: '#6e4921',
    roadFallback: '#ebd4a4',
    bankRim: '#755628',
    streamFallback: '#39b8cf',
    foamCol: '#ebfcff',
    flowerA: '#ffd24d',
    flowerB: '#ffa366',
  },
  snow: {
    groundTex: 'snow',
    roadTex: 'roadStone',
    streamTex: 'water',
    baseFallback: '#d9ebf7',
    hillLight: '#ffffff',
    hillShade: '#6d8da8',
    roadRim: '#4e6073',
    roadFallback: '#c9d7e6',
    bankRim: '#52718c',
    streamFallback: '#48a4de',
    foamCol: '#ffffff',
    flowerA: '#b8f0ff',
    flowerB: '#ffffff',
  },
  swamp: {
    groundTex: 'swamp',
    roadTex: 'roadStone',
    streamTex: 'water',
    baseFallback: '#587842',
    hillLight: '#9cc27a',
    hillShade: '#24381b',
    roadRim: '#332d21',
    roadFallback: '#a89a7d',
    bankRim: '#253820',
    streamFallback: '#3a8c82',
    foamCol: '#c7fff8',
    flowerA: '#baf06e',
    flowerB: '#e0a6ff',
  },
  volcanic: {
    groundTex: 'volcanic',
    roadTex: 'roadStone',
    streamTex: 'lava',
    baseFallback: '#4d3a42',
    hillLight: '#856570',
    hillShade: '#1c1016',
    roadRim: '#1f1014',
    roadFallback: '#8c6e68',
    bankRim: '#2b1216',
    streamFallback: '#ff5e1c',
    foamCol: '#fff080',
    flowerA: '#ff7b29',
    flowerB: '#ffd44d',
  },
};

function makeSeededRand(seed: number): () => number {
  let s = (seed * 1664525 + 1013904223) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function traceSmoothPolyline(ctx: CanvasRenderingContext2D, pts: readonly Point2D[]) {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) * 0.5;
    const my = (pts[i].y + pts[i + 1].y) * 0.5;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last.x, last.y);
}

function makeScaledPattern(
  ctx: CanvasRenderingContext2D,
  texKey: keyof typeof GAME_ASSETS.textures,
  tileSize = 180,
): CanvasPattern | null {
  const img = getPaintedTextureImage(texKey);
  if (!img || typeof document === 'undefined') return null;
  const tile = document.createElement('canvas');
  tile.width = tileSize;
  tile.height = tileSize;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;
  tctx.drawImage(img, 0, 0, tileSize, tileSize);
  return ctx.createPattern(tile, 'repeat');
}

function renderPaintedStageCanvas(map: ModularMapData): HTMLCanvasElement {
  const cfg = BIOME_TEX[map.biome.id] ?? BIOME_TEX.meadow;
  const canvas = document.createElement('canvas');
  canvas.width = TEX_W;
  canvas.height = TEX_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.imageSmoothingEnabled = true;
  if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const rand = makeSeededRand(map.stage * 917 + 13);

  // 1. Seamless hand-painted ground texture
  const groundPat = makeScaledPattern(ctx, cfg.groundTex, 196);
  ctx.fillStyle = groundPat ?? cfg.baseFallback;
  ctx.fillRect(0, 0, TEX_W, TEX_H);

  if (cfg.groundTint) {
    ctx.fillStyle = cfg.groundTint;
    ctx.fillRect(0, 0, TEX_W, TEX_H);
  }

  // 2. Organic dappled sunlit hills & shade pools
  for (let i = 0; i < 8; i++) {
    const hx = rand() * TEX_W;
    const hy = rand() * TEX_H;
    const rx = 120 + rand() * 170;
    const ry = 70 + rand() * 100;
    const isLight = i % 2 === 0;
    const hg = ctx.createRadialGradient(hx, hy, 12, hx, hy, rx);
    hg.addColorStop(0, isLight ? `${cfg.hillLight}36` : `${cfg.hillShade}33`);
    hg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.ellipse(hx, hy, rx, ry, rand() * 0.4 - 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Hand-painted river / lava stream
  if (map.streamPoints && map.streamPoints.length >= 2) {
    const sw = Math.max(40, map.streamWidth ?? 54);
    traceSmoothPolyline(ctx, map.streamPoints);
    ctx.strokeStyle = cfg.bankRim;
    ctx.lineWidth = sw + 14;
    ctx.stroke();

    traceSmoothPolyline(ctx, map.streamPoints);
    const streamPat = makeScaledPattern(ctx, cfg.streamTex, 128);
    ctx.strokeStyle = streamPat ?? cfg.streamFallback;
    ctx.lineWidth = sw + 2;
    ctx.stroke();

    traceSmoothPolyline(ctx, map.streamPoints);
    ctx.strokeStyle = `${cfg.foamCol}88`;
    ctx.lineWidth = 7;
    ctx.setLineDash([22, 34]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 4. Hand-painted winding dirt/cobblestone lane with soft shadow curb
  const paths: ReadonlyArray<readonly Point2D[]> = [
    ...(map.lowerLane && map.lowerLane.length > 1 ? [map.lowerLane] : []),
    ...(map.upperLane && map.upperLane.length > 1 ? [map.upperLane] : []),
  ];
  const roadW = map.roadWidth ?? 78;
  const roadPat = makeScaledPattern(ctx, cfg.roadTex, 148);

  for (const pts of paths) {
    if (pts.length < 2) continue;
    // Soft ambient occlusion grass shadow
    traceSmoothPolyline(ctx, pts);
    ctx.strokeStyle = 'rgba(20, 14, 10, 0.30)';
    ctx.lineWidth = roadW + 20;
    ctx.stroke();

    // Rich dark earthy curb border
    traceSmoothPolyline(ctx, pts);
    ctx.strokeStyle = cfg.roadRim;
    ctx.lineWidth = roadW + 10;
    ctx.stroke();

    // Authentic hand-painted road texture fill
    traceSmoothPolyline(ctx, pts);
    ctx.strokeStyle = roadPat ?? cfg.roadFallback;
    ctx.lineWidth = roadW;
    ctx.stroke();

    // Soft bright sunlight highlight down the middle path
    traceSmoothPolyline(ctx, pts);
    ctx.strokeStyle = 'rgba(255, 245, 214, 0.16)';
    ctx.lineWidth = Math.max(18, roadW - 30);
    ctx.stroke();
  }

  // 5. Scattered dainty wildflowers / sakura petals (clear of road & water/lava stream)
  const streamPts = map.streamPoints ?? [];
  const streamClear = Math.max(40, map.streamWidth ?? 54) * 0.85;
  for (let i = 0; i < 42; i++) {
    const gx = 28 + rand() * (TEX_W - 56);
    const gy = 28 + rand() * (TEX_H - 56);
    let tooClose = false;
    for (const pts of paths) {
      for (let k = 0; k < pts.length; k++) {
        if (Math.hypot(gx - pts[k].x, gy - pts[k].y) < roadW * 0.88) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) break;
    }
    if (!tooClose && streamPts.length >= 2) {
      for (let k = 0; k < streamPts.length; k++) {
        if (Math.hypot(gx - streamPts[k].x, gy - streamPts[k].y) < streamClear) {
          tooClose = true;
          break;
        }
      }
    }
    if (tooClose) continue;
    const fc = rand() < 0.55 ? cfg.flowerA : cfg.flowerB;
    ctx.fillStyle = fc;
    for (const [dx, dy] of [[-4, 0], [4, 0], [0, -4], [0, 4]] as const) {
      ctx.beginPath();
      ctx.arc(gx + dx, gy + dy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffbe2e';
    ctx.beginPath();
    ctx.arc(gx, gy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 6. Subtle warm storybook vignette framing
  const vig = ctx.createRadialGradient(
    TEX_W * 0.5,
    TEX_H * 0.48,
    TEX_W * 0.3,
    TEX_W * 0.5,
    TEX_H * 0.5,
    TEX_W * 0.68,
  );
  vig.addColorStop(0, 'rgba(255, 248, 220, 0.08)');
  vig.addColorStop(1, 'rgba(18, 24, 16, 0.32)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, TEX_W, TEX_H);

  return canvas;
}

export function getOrBakeStageCanvas(map: ModularMapData, bakeKey?: string): HTMLCanvasElement {
  syncBakeVersion();
  const key = `${map.stage}:kr:${bakeKey ?? 'default'}`;
  const existing = bakedStageCanvasCache.get(key);
  if (existing) return existing;
  const canvas = renderPaintedStageCanvas(map);
  bakedStageCanvasCache.set(key, canvas);
  return canvas;
}

export function getCachedBakedStageUrl(stage: number, bakeKey?: string): string | null {
  syncBakeVersion();
  return bakedStageUrlCache.get(`${stage}:kr:${bakeKey ?? 'default'}`) ?? null;
}

export function bakeModularStageImage(map: ModularMapData, bakeKey?: string): Promise<string> {
  syncBakeVersion();
  const key = `${map.stage}:kr:${bakeKey ?? 'default'}`;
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
