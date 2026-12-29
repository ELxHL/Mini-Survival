import type { Point2D } from './chapterMapData';
import {
  MOD_MAP_H,
  MOD_MAP_W,
  type ModularBiomeId,
  type ModularMapData,
} from './modularMapGen';

/**
 * Modern Casual 2D Stylized / Cartoon Vector Battlefield Terrain Baker (1000×560).
 * Replaces blocky pixel-grid terrain with lush, smooth anti-aliased stylized hills,
 * warm sunlight gradients, rounded winding cobblestone/dirt roads, shimmering rivers,
 * delicate flower clusters, and glossy turf tufts inspired by modern Gold Tower Defense!
 */

const TEX_W = MOD_MAP_W; // 1000
const TEX_H = MOD_MAP_H; // 560

const bakedStageCanvasCache = new Map<string, HTMLCanvasElement>();
const bakedStageUrlCache = new Map<string, string>();
const inFlightBakes = new Map<string, Promise<string>>();

interface VectorBiomeTheme {
  baseTop: string;
  baseBot: string;
  hillLight: string;
  hillShade: string;
  tuft: string;
  flowerA: string;
  flowerB: string;
  roadRim: string;
  roadOuter: string;
  roadCore: string;
  pebble: string;
  stoneA: string;
  stoneB: string;
  bankRim: string;
  streamOuter: string;
  streamCore: string;
  streamShine: string;
}

const BIOME_VECTOR_THEMES: Record<ModularBiomeId, VectorBiomeTheme> = {
  meadow: {
    baseTop: '#7cc74c',
    baseBot: '#569c35',
    hillLight: '#9be063',
    hillShade: '#4a8a2e',
    tuft: '#3c7524',
    flowerA: '#fff275',
    flowerB: '#ff96c5',
    roadRim: '#6e4c28',
    roadOuter: '#cca168',
    roadCore: '#efd29c',
    pebble: '#bd9259',
    stoneA: '#e0d9c8',
    stoneB: '#c9c0ad',
    bankRim: '#3b7338',
    streamOuter: '#287eb8',
    streamCore: '#58c9f5',
    streamShine: '#e0faff',
  },
  blossom: {
    baseTop: '#8fd16f',
    baseBot: '#61a848',
    hillLight: '#b3eb8d',
    hillShade: '#4f8f3a',
    tuft: '#3b7329',
    flowerA: '#ffd1e8',
    flowerB: '#ff8cc4',
    roadRim: '#6b4844',
    roadOuter: '#d4a68d',
    roadCore: '#f5dac4',
    pebble: '#c4937a',
    stoneA: '#f2e4e8',
    stoneB: '#d9c5cb',
    bankRim: '#487344',
    streamOuter: '#2e8ec7',
    streamCore: '#70d4ff',
    streamShine: '#fff0f8',
  },
  autumn: {
    baseTop: '#c7a44a',
    baseBot: '#946e2b',
    hillLight: '#e0be60',
    hillShade: '#7d5922',
    tuft: '#614217',
    flowerA: '#ff8a38',
    flowerB: '#fff080',
    roadRim: '#5c3c22',
    roadOuter: '#ba8959',
    roadCore: '#e3be8f',
    pebble: '#a37246',
    stoneA: '#dbd0be',
    stoneB: '#bfb29d',
    bankRim: '#614a22',
    streamOuter: '#2d72a6',
    streamCore: '#60b8e0',
    streamShine: '#e0f7ff',
  },
  desert: {
    baseTop: '#f0cc7a',
    baseBot: '#cf9e4c',
    hillLight: '#ffe099',
    hillShade: '#ba873c',
    tuft: '#9e6f2d',
    flowerA: '#ffd24d',
    flowerB: '#ff9e66',
    roadRim: '#785024',
    roadOuter: '#d9a45f',
    roadCore: '#f7d9a3',
    pebble: '#c48f4d',
    stoneA: '#e8d7bd',
    stoneB: '#cfb99b',
    bankRim: '#8c6932',
    streamOuter: '#2494b8',
    streamCore: '#5ed9eb',
    streamShine: '#e6fcff',
  },
  snow: {
    baseTop: '#eaf5fc',
    baseBot: '#bcd4e8',
    hillLight: '#ffffff',
    hillShade: '#9dbbd4',
    tuft: '#7d9db8',
    flowerA: '#9ce6ff',
    flowerB: '#ffffff',
    roadRim: '#58697d',
    roadOuter: '#a6b6c7',
    roadCore: '#d9e3ed',
    pebble: '#91a3b8',
    stoneA: '#d9e6f2',
    stoneB: '#b9cadb',
    bankRim: '#6885a1',
    streamOuter: '#2b78bd',
    streamCore: '#64c6f5',
    streamShine: '#ffffff',
  },
  swamp: {
    baseTop: '#6c8f52',
    baseBot: '#466138',
    hillLight: '#85ab68',
    hillShade: '#39522d',
    tuft: '#2c4222',
    flowerA: '#b8f06e',
    flowerB: '#e0a6ff',
    roadRim: '#3b3324',
    roadOuter: '#8c7e62',
    roadCore: '#b5a788',
    pebble: '#786b52',
    stoneA: '#b5b0a1',
    stoneB: '#948f82',
    bankRim: '#2e4228',
    streamOuter: '#2e6b6b',
    streamCore: '#54a69e',
    streamShine: '#c2fff8',
  },
  volcanic: {
    baseTop: '#634f57',
    baseBot: '#3b2c33',
    hillLight: '#7a626b',
    hillShade: '#2e2027',
    tuft: '#24181e',
    flowerA: '#ff7b29',
    flowerB: '#ffd44d',
    roadRim: '#241418',
    roadOuter: '#8a5d52',
    roadCore: '#b88576',
    pebble: '#734a40',
    stoneA: '#8c7d82',
    stoneB: '#6b5e63',
    bankRim: '#2b161b',
    streamOuter: '#c92e14',
    streamCore: '#ff7a24',
    streamShine: '#fff08a',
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

function renderStylizedVectorStageCanvas(map: ModularMapData): HTMLCanvasElement {
  const theme = BIOME_VECTOR_THEMES[map.biome.id] ?? BIOME_VECTOR_THEMES.meadow;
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

  // 1. Lush sunlit base gradient
  const bg = ctx.createLinearGradient(0, 0, 0, TEX_H);
  bg.addColorStop(0, theme.baseTop);
  bg.addColorStop(1, theme.baseBot);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, TEX_W, TEX_H);

  // 2. Soft stylized contour hills & dappled sunlight patches
  for (let i = 0; i < 9; i++) {
    const hx = rand() * TEX_W;
    const hy = rand() * TEX_H;
    const rx = 95 + rand() * 165;
    const ry = 55 + rand() * 95;
    const isLight = i % 2 === 0;
    const hg = ctx.createRadialGradient(hx - rx * 0.15, hy - ry * 0.15, 10, hx, hy, rx);
    hg.addColorStop(0, isLight ? `${theme.hillLight}66` : `${theme.hillShade}55`);
    hg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.ellipse(hx, hy, rx, ry, rand() * 0.4 - 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Soft shimmering river / lava stream (if present)
  if (map.streamPoints && map.streamPoints.length >= 2) {
    const sw = Math.max(36, map.streamWidth ?? 52);
    traceSmoothPolyline(ctx, map.streamPoints);
    ctx.strokeStyle = theme.bankRim;
    ctx.lineWidth = sw + 12;
    ctx.stroke();

    traceSmoothPolyline(ctx, map.streamPoints);
    ctx.strokeStyle = theme.streamOuter;
    ctx.lineWidth = sw + 2;
    ctx.stroke();

    traceSmoothPolyline(ctx, map.streamPoints);
    ctx.strokeStyle = theme.streamCore;
    ctx.lineWidth = Math.max(18, sw - 12);
    ctx.stroke();

    traceSmoothPolyline(ctx, map.streamPoints);
    ctx.strokeStyle = `${theme.streamShine}88`;
    ctx.lineWidth = 9;
    ctx.setLineDash([28, 36]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 4. Crisp winding stylized vector road with soft bevels & warm borders
  const paths: ReadonlyArray<readonly Point2D[]> = [
    ...(map.lowerLane && map.lowerLane.length > 1 ? [map.lowerLane] : []),
    ...(map.upperLane && map.upperLane.length > 1 ? [map.upperLane] : []),
  ];
  const roadW = map.roadWidth ?? 78;

  for (const pts of paths) {
    if (pts.length < 2) continue;
    // Soft outer contact shadow
    traceSmoothPolyline(ctx, pts);
    ctx.strokeStyle = 'rgba(20, 14, 10, 0.25)';
    ctx.lineWidth = roadW + 18;
    ctx.stroke();

    // Warm dark ink border curb
    traceSmoothPolyline(ctx, pts);
    ctx.strokeStyle = theme.roadRim;
    ctx.lineWidth = roadW + 10;
    ctx.stroke();

    // Dirt / stone shoulder
    traceSmoothPolyline(ctx, pts);
    ctx.strokeStyle = theme.roadOuter;
    ctx.lineWidth = roadW + 2;
    ctx.stroke();

    // Bright sunlit center lane
    traceSmoothPolyline(ctx, pts);
    ctx.strokeStyle = theme.roadCore;
    ctx.lineWidth = Math.max(24, roadW - 18);
    ctx.stroke();

    // Charming rounded flagstones / pebbles along the lane
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const steps = Math.max(1, Math.floor(dist / 36));
      for (let s = 0; s < steps; s++) {
        const t = (s + rand() * 0.4) / steps;
        const px = a.x + (b.x - a.x) * t + (rand() - 0.5) * (roadW * 0.48);
        const py = a.y + (b.y - a.y) * t + (rand() - 0.5) * (roadW * 0.42);
        const rx = 6 + rand() * 9;
        const ry = 4 + rand() * 5;
        ctx.fillStyle = rand() < 0.5 ? `${theme.stoneA}88` : `${theme.pebble}66`;
        ctx.beginPath();
        ctx.ellipse(px, py, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 5. Charming cartoon grass blades & wildflowers scattered away from road center
  for (let i = 0; i < 65; i++) {
    const gx = 28 + rand() * (TEX_W - 56);
    const gy = 28 + rand() * (TEX_H - 56);
    let tooClose = false;
    for (const pts of paths) {
      for (let k = 0; k < pts.length; k++) {
        if (Math.hypot(gx - pts[k].x, gy - pts[k].y) < roadW * 0.85) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) break;
    }
    if (tooClose) continue;

    if (rand() < 0.68) {
      // Soft rounded grass tuft
      ctx.strokeStyle = theme.tuft;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx - 5, gy - 9, gx - 8, gy - 11);
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + 1, gy - 10, gx + 1, gy - 14);
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + 6, gy - 8, gx + 9, gy - 10);
      ctx.stroke();
    } else {
      // Cute 4-petal stylized meadow flower
      const fc = rand() < 0.55 ? theme.flowerA : theme.flowerB;
      ctx.fillStyle = fc;
      for (const [dx, dy] of [[-4, 0], [4, 0], [0, -4], [0, 4]] as const) {
        ctx.beginPath();
        ctx.arc(gx + dx, gy + dy, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffbe2e';
      ctx.beginPath();
      ctx.arc(gx, gy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 6. Subtle warm vignette framing
  const vig = ctx.createRadialGradient(
    TEX_W * 0.5,
    TEX_H * 0.48,
    TEX_W * 0.3,
    TEX_W * 0.5,
    TEX_H * 0.5,
    TEX_W * 0.66,
  );
  vig.addColorStop(0, 'rgba(255, 248, 220, 0.08)');
  vig.addColorStop(1, 'rgba(20, 26, 18, 0.24)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, TEX_W, TEX_H);

  return canvas;
}

/** Direct HTMLCanvasElement lookup/bake for zero-copy 60fps battle rendering */
export function getOrBakeStageCanvas(map: ModularMapData, bakeKey?: string): HTMLCanvasElement {
  const key = `${map.stage}:vec:${bakeKey ?? 'default'}`;
  const existing = bakedStageCanvasCache.get(key);
  if (existing) return existing;
  const canvas = renderStylizedVectorStageCanvas(map);
  bakedStageCanvasCache.set(key, canvas);
  return canvas;
}

export function getCachedBakedStageUrl(stage: number, bakeKey?: string): string | null {
  return bakedStageUrlCache.get(`${stage}:vec:${bakeKey ?? 'default'}`) ?? null;
}

export function bakeModularStageImage(map: ModularMapData, bakeKey?: string): Promise<string> {
  const key = `${map.stage}:vec:${bakeKey ?? 'default'}`;
  const cached = bakedStageUrlCache.get(key);
  if (cached) return Promise.resolve(cached);

  const pending = inFlightBakes.get(key);
  if (pending) return pending;

  const task = Promise.resolve().then(() => {
    const canvas = getOrBakeStageCanvas(map, bakeKey);
    const dataUrl = canvas.toDataURL('image/png');
    if (dataUrl) {
      bakedStageUrlCache.set(key, dataUrl);
    }
    inFlightBakes.delete(key);
    return dataUrl;
  });

  inFlightBakes.set(key, task);
  return task;
}

export function prebakeModularStage(map: ModularMapData, bakeKey?: string): void {
  getOrBakeStageCanvas(map, bakeKey);
}
