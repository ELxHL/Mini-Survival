/**
 * Pure-Code 2D Hand-Drawn Cel-Shading Terrain & Lobby Backdrop Baker.
 * Inspired by Kingdom Rush / Gold Tower Defense:
 *  - ZERO pixel art, ZERO Bayer dithering, ZERO nearest-neighbor upscaling
 *  - Smooth anti-aliased organic Bezier terrain patches, winding hand-inked roads,
 *    cobblestones, bank cast shadows, warm sunlit curbs, and cel-shaded biome details.
 */

import { MOD_MAP_H, MOD_MAP_W, type ModularBiomeId, type ModularMapData } from './modularMapGen';

const INK = '#1d151b';
const FOLIAGE_INK = '#172b20';
const WATER_INK = '#153047';

interface CelBiomeColors {
  base: string;
  litPatch: string;
  shadePatch: string;
  deepPatch: string;
  roadRim: string;
  roadShoulder: string;
  roadMid: string;
  roadLit: string;
  roadStone: string;
  roadStoneLit: string;
  streamDeep: string;
  streamMid: string;
  streamHi: string;
  streamBank: string;
  tuftLit: string;
  tuftDark: string;
  forestLit: string;
  forestMid: string;
  forestDeep: string;
  flowerCols: readonly string[];
}

const CEL_BIOMES: Record<ModularBiomeId, CelBiomeColors> = {
  meadow: {
    base: '#5C8A42',
    litPatch: '#75A352',
    shadePatch: '#4A7336',
    deepPatch: '#36582B',
    roadRim: '#342019',
    roadShoulder: '#91643A',
    roadMid: '#C6975B',
    roadLit: '#E3BA82',
    roadStone: '#AD7C47',
    roadStoneLit: '#F0D49E',
    streamDeep: '#1B5873',
    streamMid: '#3688A3',
    streamHi: '#C4EDF2',
    streamBank: '#2B4728',
    tuftLit: '#8CBF54',
    tuftDark: '#2E5629',
    forestLit: '#5A9248',
    forestMid: '#336B3D',
    forestDeep: '#1C402C',
    flowerCols: ['#FFF2BA', '#F7B0BC', '#FFFBF2', '#F2C64B'],
  },
  blossom: {
    base: '#75AD54',
    litPatch: '#99CC6C',
    shadePatch: '#5B8E3E',
    deepPatch: '#416B2D',
    roadRim: '#382221',
    roadShoulder: '#C29674',
    roadMid: '#E3BF9E',
    roadLit: '#F5DEC4',
    roadStone: '#CFA987',
    roadStoneLit: '#FCEBD8',
    streamDeep: '#236C9E',
    streamMid: '#48A8E0',
    streamHi: '#B8EFFF',
    streamBank: '#416137',
    tuftLit: '#B8E874',
    tuftDark: '#416B2D',
    forestLit: '#5E9652',
    forestMid: '#2D6344',
    forestDeep: '#1B3D30',
    flowerCols: ['#FFB3CC', '#FFD6E6', '#FFFFFF', '#FF8FB5'],
  },
  autumn: {
    base: '#9E8D3B',
    litPatch: '#C2A84B',
    shadePatch: '#7A682B',
    deepPatch: '#5A4A1E',
    roadRim: '#3B2114',
    roadShoulder: '#966134',
    roadMid: '#C78E54',
    roadLit: '#E6B67A',
    roadStone: '#AD7643',
    roadStoneLit: '#F2CFA0',
    streamDeep: '#1B4E6E',
    streamMid: '#357DA3',
    streamHi: '#B0E6F7',
    streamBank: '#4A3A1B',
    tuftLit: '#DFB645',
    tuftDark: '#6E4C1B',
    forestLit: '#C97B2E',
    forestMid: '#7A3E1F',
    forestDeep: '#3D1E1B',
    flowerCols: ['#E85D2E', '#F7A83B', '#D43B2C', '#FFE07D'],
  },
  desert: {
    base: '#D9AE66',
    litPatch: '#F0CB84',
    shadePatch: '#BF904E',
    deepPatch: '#9C7038',
    roadRim: '#4A2B16',
    roadShoulder: '#9E6A3A',
    roadMid: '#C7925B',
    roadLit: '#E6B982',
    roadStone: '#B07D4B',
    roadStoneLit: '#F5D1A4',
    streamDeep: '#176E82',
    streamMid: '#34A8BF',
    streamHi: '#B5F7FF',
    streamBank: '#7A542B',
    tuftLit: '#B3B85A',
    tuftDark: '#6E692C',
    forestLit: '#8E994B',
    forestMid: '#4C6335',
    forestDeep: '#2A3B23',
    flowerCols: ['#FFF2B8', '#FFB366', '#E88B5D'],
  },
  snow: {
    base: '#C9DDEA',
    litPatch: '#EBF4FA',
    shadePatch: '#A2BECF',
    deepPatch: '#7E9EB5',
    roadRim: '#283C52',
    roadShoulder: '#718A9E',
    roadMid: '#9AB1C4',
    roadLit: '#C8D8E6',
    roadStone: '#8098AB',
    roadStoneLit: '#EAF2F7',
    streamDeep: '#175485',
    streamMid: '#3C92C7',
    streamHi: '#DDF8FF',
    streamBank: '#425E75',
    tuftLit: '#FFFFFF',
    tuftDark: '#7696AD',
    forestLit: '#548C82',
    forestMid: '#28545C',
    forestDeep: '#16333D',
    flowerCols: ['#B8EEFF', '#FFFFFF', '#DCEEFF'],
  },
  swamp: {
    base: '#506E45',
    litPatch: '#6A8E58',
    shadePatch: '#3B5434',
    deepPatch: '#283D25',
    roadRim: '#222118',
    roadShoulder: '#756241',
    roadMid: '#9A865D',
    roadLit: '#BFB084',
    roadStone: '#806F4D',
    roadStoneLit: '#D4C79D',
    streamDeep: '#1A4542',
    streamMid: '#357869',
    streamHi: '#A8F0D2',
    streamBank: '#223322',
    tuftLit: '#86BA58',
    tuftDark: '#2A4024',
    forestLit: '#4E7840',
    forestMid: '#25452D',
    forestDeep: '#14291F',
    flowerCols: ['#C27CFF', '#9EF57A', '#FFE38A'],
  },
  volcanic: {
    base: '#4A3B40',
    litPatch: '#634F54',
    shadePatch: '#36292E',
    deepPatch: '#21181B',
    roadRim: '#1A0F12',
    roadShoulder: '#694C44',
    roadMid: '#8C6759',
    roadLit: '#B38978',
    roadStone: '#705047',
    roadStoneLit: '#CFA08C',
    streamDeep: '#94170B',
    streamMid: '#E8531E',
    streamHi: '#FFE26A',
    streamBank: '#1F1517',
    tuftLit: '#8F736B',
    tuftDark: '#261A1D',
    forestLit: '#5E4246',
    forestMid: '#332329',
    forestDeep: '#1C1216',
    flowerCols: ['#FF8F33', '#FFD859', '#FF522B'],
  },
};

function makeSeededRng(seed: number): () => number {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function traceSmoothPolyline(ctx: CanvasRenderingContext2D, pts: ReadonlyArray<{ x: number; y: number }>): void {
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

function drawOrganicBlob(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rot: number,
  rng: () => number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  const steps = 8;
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const jitter = 0.8 + rng() * 0.36;
    pts.push([Math.cos(a) * rx * jitter, Math.sin(a) * ry * jitter]);
  }
  ctx.beginPath();
  const last = pts[steps - 1];
  ctx.moveTo((last[0] + pts[0][0]) * 0.5, (last[1] + pts[0][1]) * 0.5);
  for (let i = 0; i < steps; i++) {
    const p = pts[i];
    const n = pts[(i + 1) % steps];
    ctx.quadraticCurveTo(p[0], p[1], (p[0] + n[0]) * 0.5, (p[1] + n[1]) * 0.5);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

let cachedPaperGrain: HTMLCanvasElement | null = null;

function getPaperGrainTile(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (cachedPaperGrain) return cachedPaperGrain;
  const tile = document.createElement('canvas');
  tile.width = 128;
  tile.height = 128;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;
  const rng = makeSeededRng(4242);
  for (let i = 0; i < 650; i++) {
    const x = rng() * 128;
    const y = rng() * 128;
    const r = 0.8 + rng() * 1.9;
    tctx.fillStyle = rng() > 0.5 ? 'rgba(255, 248, 224, 0.14)' : 'rgba(28, 20, 14, 0.12)';
    tctx.beginPath();
    tctx.arc(x, y, r, 0, Math.PI * 2);
    tctx.fill();
  }
  cachedPaperGrain = tile;
  return tile;
}

function drawFramingFoliageClump(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  litCol: string,
  midCol: string,
  deepCol: string,
  rng: () => number,
): void {
  // Subtle directional bottom-right cast shadow
  ctx.save();
  ctx.fillStyle = 'rgba(14, 24, 22, 0.30)';
  ctx.beginPath();
  ctx.ellipse(cx + r * 0.24, cy + r * 0.28, r * 1.15, r * 0.78, 0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Multi-puff organic Kingdom Rush forest bank silhouette
  const puffs: ReadonlyArray<readonly [number, number, number]> = [
    [-0.45, 0.16, 0.68],
    [0.44, 0.2, 0.66],
    [0.02, 0.22, 0.74],
    [-0.24, -0.26, 0.66],
    [0.26, -0.22, 0.62],
    [0, -0.06, 0.76],
  ];
  // Outer thick chromatic forest ink silhouette (softer than pure black for diorama depth!)
  ctx.save();
  ctx.fillStyle = FOLIAGE_INK;
  for (const [ox, oy, sr] of puffs) {
    ctx.beginPath();
    ctx.arc(cx + ox * r * (0.95 + rng() * 0.08), cy + oy * r, r * sr + 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Cool deep base fill
  ctx.fillStyle = deepCol;
  for (const [ox, oy, sr] of puffs) {
    ctx.beginPath();
    ctx.arc(cx + ox * r, cy + oy * r, r * sr, 0, Math.PI * 2);
    ctx.fill();
  }
  // Saturated mid canopy layer shifted slightly top-left
  ctx.fillStyle = midCol;
  for (const [ox, oy, sr] of puffs) {
    ctx.beginPath();
    ctx.arc(cx + (ox - 0.12) * r, cy + (oy - 0.14) * r, r * sr * 0.78, 0, Math.PI * 2);
    ctx.fill();
  }
  // Warm sunlit leaf-tip crown highlights on upper-left puffs
  ctx.fillStyle = litCol;
  for (const [ox, oy, sr] of [
    [-0.28, -0.34, 0.34],
    [0.14, -0.32, 0.28],
    [-0.5, 0.02, 0.24],
  ] as const) {
    ctx.beginPath();
    ctx.ellipse(cx + ox * r, cy + oy * r, r * sr, r * sr * 0.68, -0.32, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function renderCelTerrain1000x560(map: ModularMapData): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = MOD_MAP_W;
  canvas.height = MOD_MAP_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.imageSmoothingEnabled = true;
  if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const pal = CEL_BIOMES[map.biome.id] ?? CEL_BIOMES.meadow;
  const rng = makeSeededRng(map.stage * 97 + 13);

  // 1. Rich multi-stop sunlit meadow / biome gradient wash
  const bg = ctx.createLinearGradient(0, 0, MOD_MAP_W, MOD_MAP_H);
  bg.addColorStop(0, pal.litPatch);
  bg.addColorStop(0.45, pal.base);
  bg.addColorStop(1, pal.shadePatch);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, MOD_MAP_W, MOD_MAP_H);

  // 2. Layered hand-painted organic cel terrain patches (hills / dappled sunlight / deep shade)
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = i % 3 === 0 ? pal.litPatch : i % 3 === 1 ? pal.shadePatch : pal.deepPatch;
    ctx.globalAlpha = i % 3 === 2 ? 0.22 : 0.34;
    drawOrganicBlob(
      ctx,
      rng() * MOD_MAP_W,
      rng() * MOD_MAP_H,
      70 + rng() * 110,
      40 + rng() * 68,
      (rng() - 0.5) * 0.9,
      rng,
    );
  }
  ctx.globalAlpha = 1;

  // Soft sunlit upper-left clearing glow across playable center
  const sun = ctx.createRadialGradient(210, 120, 30, 320, 220, 560);
  sun.addColorStop(0, 'rgba(255, 248, 200, 0.22)');
  sun.addColorStop(1, 'rgba(255, 248, 200, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, MOD_MAP_W, MOD_MAP_H);

  // 3. Hand-inked curved stream / lava river with rocky banks & white foam streaks
  if (map.streamPoints && map.streamPoints.length >= 2) {
    const sw = map.streamWidth || 54;
    // Deep damp soil bank rim
    traceSmoothPolyline(ctx, map.streamPoints);
    ctx.strokeStyle = pal.streamBank;
    ctx.lineWidth = sw + 22;
    ctx.stroke();

    // Tinted deep cerulean-slate river contour (harmonizes water into meadow!)
    traceSmoothPolyline(ctx, map.streamPoints);
    ctx.strokeStyle = map.biome.id === 'volcanic' ? '#36120c' : WATER_INK;
    ctx.lineWidth = sw + 8;
    ctx.stroke();

    // Deep water/lava bed
    traceSmoothPolyline(ctx, map.streamPoints);
    ctx.strokeStyle = pal.streamDeep;
    ctx.lineWidth = sw;
    ctx.stroke();

    // Mid cel-shaded flow
    traceSmoothPolyline(ctx, map.streamPoints);
    ctx.strokeStyle = pal.streamMid;
    ctx.lineWidth = sw * 0.72;
    ctx.stroke();

    // Soft curved white water foam ribbons hugging both inner riverbanks
    ctx.save();
    ctx.setLineDash([12, 22, 6, 28]);
    ctx.strokeStyle = map.biome.id === 'volcanic' ? 'rgba(255, 226, 106, 0.58)' : 'rgba(235, 252, 255, 0.56)';
    ctx.lineWidth = 2.6;
    ctx.save();
    ctx.translate(-sw * 0.31, -sw * 0.2);
    traceSmoothPolyline(ctx, map.streamPoints);
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.translate(sw * 0.3, sw * 0.18);
    traceSmoothPolyline(ctx, map.streamPoints);
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    // Glossy sunlit center highlight ribbon
    ctx.save();
    ctx.translate(-5, -5);
    traceSmoothPolyline(ctx, map.streamPoints);
    ctx.strokeStyle = pal.streamHi;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = sw * 0.22;
    ctx.stroke();
    ctx.restore();

    // Scattered hand-inked river boulders along outer banks
    for (let i = 0; i < map.streamPoints.length - 1; i++) {
      const a = map.streamPoints[i];
      const b = map.streamPoints[i + 1];
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const nx = -(b.y - a.y) / len;
      const ny = (b.x - a.x) / len;
      const steps = Math.max(1, Math.floor(len / 52));
      for (let k = 0; k < steps; k++) {
        const u = (k + rng() * 0.8) / steps;
        const side = rng() > 0.5 ? 1 : -1;
        const dist = sw * 0.56 + rng() * 6;
        const rx = a.x + (b.x - a.x) * u + nx * side * dist;
        const ry = a.y + (b.y - a.y) * u + ny * side * dist;
        const br = 5 + rng() * 6.5;
        ctx.save();
        ctx.translate(rx, ry);
        ctx.rotate(rng() * Math.PI);
        ctx.fillStyle = WATER_INK;
        ctx.beginPath();
        ctx.ellipse(0, 0, br + 1.8, br * 0.72 + 1.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#9E9689';
        ctx.beginPath();
        ctx.ellipse(0, 0, br, br * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#EAE2CB';
        ctx.beginPath();
        ctx.ellipse(-br * 0.25, -br * 0.22, br * 0.48, br * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // 4. Hand-drawn Kingdom Rush dirt/cobblestone roads (exact lane spline curves!)
  const lanes: ReadonlyArray<readonly { x: number; y: number }[]> = map.upperLane
    ? [map.lowerLane, map.upperLane]
    : [map.lowerLane];
  const roadW = map.roadWidth || 62;

  for (const roadPts of lanes) {
    if (roadPts.length < 2) continue;

    // Ground contact shadow hugging bottom-right bank of road
    ctx.save();
    ctx.translate(4, 6);
    traceSmoothPolyline(ctx, roadPts);
    ctx.strokeStyle = 'rgba(28, 16, 12, 0.22)';
    ctx.lineWidth = roadW + 18;
    ctx.stroke();
    ctx.restore();

    // Crisp dark ink outer curb
    traceSmoothPolyline(ctx, roadPts);
    ctx.strokeStyle = pal.roadRim;
    ctx.lineWidth = roadW + 11;
    ctx.stroke();

    // Recessed earthen shoulder
    traceSmoothPolyline(ctx, roadPts);
    ctx.strokeStyle = pal.roadShoulder;
    ctx.lineWidth = roadW + 3;
    ctx.stroke();

    // Main sunlit path core
    traceSmoothPolyline(ctx, roadPts);
    ctx.strokeStyle = pal.roadMid;
    ctx.lineWidth = roadW - 8;
    ctx.stroke();

    // Bright center cel highlight lane
    ctx.save();
    ctx.translate(-2, -3);
    traceSmoothPolyline(ctx, roadPts);
    ctx.strokeStyle = pal.roadLit;
    ctx.globalAlpha = 0.74;
    ctx.lineWidth = Math.max(12, roadW - 26);
    ctx.stroke();
    ctx.restore();

    // Subtle warm cinnamon cart-wheel rut tracks down path center
    ctx.save();
    ctx.strokeStyle = pal.roadShoulder;
    ctx.globalAlpha = 0.24;
    ctx.lineWidth = 2.6;
    ctx.save();
    ctx.translate(0, -10);
    traceSmoothPolyline(ctx, roadPts);
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.translate(0, 10);
    traceSmoothPolyline(ctx, roadPts);
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    // Hand-drawn organic cobblestone / dirt pebble accents along path
    for (let i = 0; i < roadPts.length - 1; i++) {
      const a = roadPts[i];
      const b = roadPts[i + 1];
      const segLen = Math.hypot(b.x - a.x, b.y - a.y);
      const count = Math.max(1, Math.floor(segLen / 34));
      for (let k = 0; k < count; k++) {
        const u = (k + rng() * 0.7) / count;
        const nx = -(b.y - a.y) / (segLen || 1);
        const ny = (b.x - a.x) / (segLen || 1);
        const lateral = (rng() - 0.5) * (roadW * 0.55);
        const sx = a.x + (b.x - a.x) * u + nx * lateral;
        const sy = a.y + (b.y - a.y) * u + ny * lateral;
        const rx = 5 + rng() * 6;
        const ry = 3 + rng() * 3.5;
        const ang = Math.atan2(b.y - a.y, b.x - a.x) + (rng() - 0.5) * 0.4;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(ang);
        ctx.fillStyle = pal.roadStone;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pal.roadStoneLit;
        ctx.globalAlpha = 0.42;
        ctx.beginPath();
        ctx.ellipse(-rx * 0.2, -ry * 0.28, rx * 0.55, ry * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // 5. Hand-drawn grass tufts, clover patches & wildflowers scattered cleanly around terrain
  const streamPts = map.streamPoints ?? [];
  const streamHalfW = (map.streamWidth || 54) * 0.65 + 16;

  const isBlockedSpot = (x: number, y: number): boolean => {
    for (const roadPts of lanes) {
      for (let i = 0; i < roadPts.length - 1; i++) {
        const a = roadPts[i];
        const b = roadPts[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const lenSq = dx * dx + dy * dy || 1;
        const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / lenSq));
        const px = a.x + dx * t;
        const py = a.y + dy * t;
        if (Math.hypot(x - px, y - py) < roadW * 0.8 + 8) return true;
      }
    }
    for (let i = 0; i < streamPts.length - 1; i++) {
      const a = streamPts[i];
      const b = streamPts[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const lenSq = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / lenSq));
      const px = a.x + dx * t;
      const py = a.y + dy * t;
      if (Math.hypot(x - px, y - py) < streamHalfW) return true;
    }
    return false;
  };

  for (let i = 0; i < 64; i++) {
    const gx = 20 + rng() * (MOD_MAP_W - 40);
    const gy = 20 + rng() * (MOD_MAP_H - 40);
    if (isBlockedSpot(gx, gy)) continue;

    // 3-blade curved hand-drawn grass tuft
    ctx.save();
    ctx.strokeStyle = pal.tuftDark;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(gx - 5, gy);
    ctx.quadraticCurveTo(gx - 9, gy - 8, gx - 11, gy - 11);
    ctx.moveTo(gx, gy + 1);
    ctx.quadraticCurveTo(gx - 1, gy - 10, gx + 1, gy - 13);
    ctx.moveTo(gx + 5, gy);
    ctx.quadraticCurveTo(gx + 8, gy - 7, gx + 11, gy - 10);
    ctx.stroke();

    ctx.strokeStyle = pal.tuftLit;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(gx - 1, gy - 1);
    ctx.quadraticCurveTo(gx - 1, gy - 8, gx + 1, gy - 11);
    ctx.stroke();
    ctx.restore();

    // Occasional tiny cel-shaded wildflower
    if (rng() > 0.58) {
      const fcol = pal.flowerCols[Math.floor(rng() * pal.flowerCols.length)];
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(gx + 10, gy - 2, 4.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = fcol;
      ctx.beginPath();
      ctx.arc(gx + 10, gy - 2, 2.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 5b. Hand-inked roadside mossy curb stones hugging outer edge of lanes
  for (const roadPts of lanes) {
    for (let i = 0; i < roadPts.length - 1; i++) {
      const a = roadPts[i];
      const b = roadPts[i + 1];
      const segLen = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const nx = -(b.y - a.y) / segLen;
      const ny = (b.x - a.x) / segLen;
      const nCount = Math.max(1, Math.floor(segLen / 64));
      for (let k = 0; k < nCount; k++) {
        if (rng() < 0.35) continue;
        const u = (k + rng() * 0.7) / nCount;
        const side = rng() > 0.5 ? 1 : -1;
        const sx = a.x + (b.x - a.x) * u + nx * side * (roadW * 0.58 + 7 + rng() * 8);
        const sy = a.y + (b.y - a.y) * u + ny * side * (roadW * 0.58 + 7 + rng() * 8);
        // Skip stones inside river water
        let inStream = false;
        for (let s = 0; s < streamPts.length - 1; s++) {
          const sa = streamPts[s];
          const sb = streamPts[s + 1];
          const dx = sb.x - sa.x;
          const dy = sb.y - sa.y;
          const t = Math.max(0, Math.min(1, ((sx - sa.x) * dx + (sy - sa.y) * dy) / (dx * dx + dy * dy || 1)));
          if (Math.hypot(sx - (sa.x + dx * t), sy - (sa.y + dy * t)) < streamHalfW) { inStream = true; break; }
        }
        if (inStream) continue;
        const pr = 4 + rng() * 4.5;
        ctx.fillStyle = INK;
        ctx.beginPath(); ctx.ellipse(sx, sy, pr + 1.5, pr * 0.7 + 1.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#AFA696';
        ctx.beginPath(); ctx.ellipse(sx, sy, pr, pr * 0.7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ECE4CF';
        ctx.beginPath(); ctx.ellipse(sx - pr * 0.25, sy - pr * 0.2, pr * 0.45, pr * 0.3, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  // 5c. Lush Kingdom Rush framing forest canopy clusters around outer diorama edges (never blocking roads/river/pads!)
  const slots = map.towerSlots ?? [];
  const isSafeForestSpot = (x: number, y: number, r: number): boolean => {
    for (const roadPts of lanes) {
      for (let i = 0; i < roadPts.length - 1; i++) {
        const a = roadPts[i];
        const b = roadPts[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
        if (Math.hypot(x - (a.x + dx * t), y - (a.y + dy * t)) < roadW * 0.8 + r + 10) return false;
      }
    }
    for (let i = 0; i < streamPts.length - 1; i++) {
      const a = streamPts[i];
      const b = streamPts[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
      if (Math.hypot(x - (a.x + dx * t), y - (a.y + dy * t)) < streamHalfW + r * 0.65) return false;
    }
    for (const slot of slots) {
      if (Math.hypot(x - slot.x, y - slot.y) < r + 52) return false;
    }
    return true;
  };
  const forestAnchors: ReadonlyArray<readonly [number, number, number]> = [
    [16, 16, 46], [86, 4, 38], [156, -4, 34], [12, 86, 36],
    [984, 16, 48], [912, 4, 38], [992, 88, 36], [836, -6, 32],
    [18, 544, 48], [90, 558, 38], [164, 566, 32], [8, 466, 36],
    [982, 544, 48], [908, 558, 40], [832, 566, 34], [992, 466, 36],
    [352, -4, 30], [648, -6, 32], [492, 564, 32], [684, 564, 30],
  ];
  for (const [fx, fy, fr] of forestAnchors) {
    if (isSafeForestSpot(fx, fy, fr)) {
      drawFramingFoliageClump(ctx, fx, fy, fr, pal.forestLit, pal.forestMid, pal.forestDeep, rng);
    }
  }

  // 6. Warm-vs-Cool atmospheric color grading (golden sun top-left → cool teal shade bottom-right)
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const [bx, bw, alpha] of [
    [70, 160, 0.14],
    [290, 120, 0.09],
    [540, 150, 0.06],
  ] as const) {
    const ray = ctx.createLinearGradient(bx, 0, bx + 220, MOD_MAP_H);
    ray.addColorStop(0, `rgba(255, 240, 178, ${alpha})`);
    ray.addColorStop(0.58, `rgba(255, 224, 140, ${alpha * 0.42})`);
    ray.addColorStop(1, 'rgba(255, 224, 140, 0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(bx, 0);
    ctx.lineTo(bx + bw, 0);
    ctx.lineTo(bx + bw + 260, MOD_MAP_H);
    ctx.lineTo(bx + 260, MOD_MAP_H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  const coolCorner = ctx.createLinearGradient(0, 0, MOD_MAP_W, MOD_MAP_H);
  coolCorner.addColorStop(0, 'rgba(255, 232, 168, 0.05)');
  coolCorner.addColorStop(0.55, 'rgba(0, 0, 0, 0)');
  coolCorner.addColorStop(1, 'rgba(18, 46, 56, 0.14)');
  ctx.fillStyle = coolCorner;
  ctx.fillRect(0, 0, MOD_MAP_W, MOD_MAP_H);

  // 7. Soft painterly paper/canvas grain overlay so terrain feels hand-illustrated, never plastic
  const grain = getPaperGrainTile();
  if (grain) {
    const pat = ctx.createPattern(grain, 'repeat');
    if (pat) {
      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, MOD_MAP_W, MOD_MAP_H);
      ctx.restore();
    }
  }

  // 8. Soft chromatic forest-teal vignette framing the sunlit battlefield center
  const vig = ctx.createRadialGradient(MOD_MAP_W * 0.5, MOD_MAP_H * 0.48, 300, MOD_MAP_W * 0.5, MOD_MAP_H * 0.5, 650);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, 'rgba(16, 30, 28, 0.28)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, MOD_MAP_W, MOD_MAP_H);

  return canvas;
}

let cachedCelLobbyUrl: string | null = null;

function drawCelPineTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  scale: number,
  lit: string,
  mid: string,
  dark: string,
): void {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale, scale);

  // Trunk
  ctx.fillStyle = '#3B2318';
  ctx.fillRect(-5, -18, 10, 22);

  // 3 scalloped curved tiers with thick dark ink
  for (const [y, hw, h] of [
    [-14, 28, 34],
    [-34, 23, 30],
    [-52, 17, 26],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(0, y - h);
    ctx.quadraticCurveTo(hw * 0.65, y - h * 0.35, hw, y);
    ctx.quadraticCurveTo(0, y + 6, -hw, y);
    ctx.quadraticCurveTo(-hw * 0.65, y - h * 0.35, 0, y - h);
    ctx.closePath();
    ctx.fillStyle = mid;
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.fillStyle = dark;
    ctx.fillRect(2, y - h - 2, hw + 4, h + 12);
    ctx.fillStyle = lit;
    ctx.beginPath();
    ctx.moveTo(0, y - h);
    ctx.quadraticCurveTo(-hw * 0.45, y - h * 0.4, -hw * 0.72, y);
    ctx.lineTo(-4, y - 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Re-trace outer tier contour before ink stroke so full pine silhouette is crisp
    ctx.beginPath();
    ctx.moveTo(0, y - h);
    ctx.quadraticCurveTo(hw * 0.65, y - h * 0.35, hw, y);
    ctx.quadraticCurveTo(0, y + 10, -hw, y);
    ctx.quadraticCurveTo(-hw * 0.65, y - h * 0.35, 0, y - h);
    ctx.closePath();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = '#1B1110';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

function drawCelCloud(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(-78, 14);
  ctx.bezierCurveTo(-82, -10, -52, -26, -32, -18);
  ctx.bezierCurveTo(-20, -44, 22, -46, 36, -20);
  ctx.bezierCurveTo(60, -28, 86, -12, 82, 14);
  ctx.quadraticCurveTo(0, 22, -78, 14);
  ctx.closePath();
  ctx.fillStyle = '#FFF7E8';
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#F2CF9E';
  ctx.fillRect(-90, 4, 180, 24);
  ctx.restore();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = 'rgba(72, 46, 48, 0.36)';
  ctx.stroke();
  ctx.restore();
}

function drawDistantCitadel(ctx: CanvasRenderingContext2D, cx: number, baseY: number): void {
  ctx.save();
  ctx.translate(cx, baseY);

  const castleCol = '#3A4366';
  const castleLit = '#5D6C94';
  const castleDeep = '#282F4D';
  const roofCol = '#B8393E';
  const roofLit = '#E35B54';
  const inkCol = '#1D1829';

  // Connecting curtain walls & stone battlements between central keep and turrets
  for (const [wx, ww, wh] of [
    [-72, 56, 62],
    [16, 56, 58],
  ] as const) {
    ctx.fillStyle = castleCol;
    ctx.strokeStyle = inkCol;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.rect(wx, -wh, ww, wh + 24);
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = castleLit;
    ctx.fillRect(wx, -wh, ww * 0.45, wh + 24);
    ctx.strokeStyle = 'rgba(29, 24, 41, 0.24)';
    ctx.lineWidth = 1.6;
    for (let my = -wh + 14; my < 20; my += 14) {
      ctx.beginPath();
      ctx.moveTo(wx, my);
      ctx.lineTo(wx + ww, my);
      ctx.stroke();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.rect(wx, -wh, ww, wh + 24);
    ctx.stroke();

    // Crenelated merlons along top of curtain wall
    for (let bx = wx + 4; bx < wx + ww - 8; bx += 16) {
      ctx.fillStyle = bx < wx + ww * 0.5 ? castleLit : castleCol;
      ctx.strokeStyle = inkCol;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.rect(bx, -wh - 10, 10, 11);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Far outer slender watch spires for majestic castle silhouette
  for (const [tx, tw, th, rh] of [
    [-130, 26, 86, 40],
    [130, 26, 80, 38],
  ] as const) {
    ctx.fillStyle = castleDeep;
    ctx.strokeStyle = inkCol;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.rect(tx - tw / 2, -th, tw, th + 22);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = roofCol;
    ctx.beginPath();
    ctx.moveTo(tx, -th - rh);
    ctx.quadraticCurveTo(tx + tw * 0.45, -th - rh * 0.25, tx + tw * 0.72, -th + 3);
    ctx.quadraticCurveTo(tx, -th + 8, tx - tw * 0.72, -th + 3);
    ctx.quadraticCurveTo(tx - tw * 0.45, -th - rh * 0.25, tx, -th - rh);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Flanking round turrets + main central keep
  for (const [tx, tw, th, rh] of [
    [-92, 42, 122, 58],
    [92, 42, 112, 54],
    [0, 78, 160, 78],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(tx - tw / 2, 22);
    ctx.lineTo(tx - tw / 2, -th + 8);
    ctx.quadraticCurveTo(tx - tw / 2, -th, tx - tw / 2 + 8, -th);
    ctx.lineTo(tx + tw / 2 - 8, -th);
    ctx.quadraticCurveTo(tx + tw / 2, -th, tx + tw / 2, -th + 8);
    ctx.lineTo(tx + tw / 2, 22);
    ctx.closePath();
    ctx.fillStyle = castleCol;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = castleLit;
    ctx.fillRect(tx - tw / 2, -th, tw * 0.44, th + 24);
    ctx.fillStyle = 'rgba(22, 18, 36, 0.28)';
    ctx.fillRect(tx + tw * 0.22, -th, tw * 0.28, th + 24);
    // Subtle masonry seams
    ctx.strokeStyle = 'rgba(29, 24, 41, 0.22)';
    ctx.lineWidth = 1.6;
    for (let my = -th + 20; my < 18; my += 18) {
      ctx.beginPath();
      ctx.moveTo(tx - tw / 2, my);
      ctx.lineTo(tx + tw / 2, my);
      ctx.stroke();
    }
    ctx.restore();
    ctx.lineWidth = 3;
    ctx.strokeStyle = inkCol;
    ctx.stroke();

    // Stone collar cornice beneath roof
    ctx.fillStyle = '#7080A8';
    ctx.strokeStyle = inkCol;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.rect(tx - tw * 0.56, -th - 2, tw * 1.12, 10);
    ctx.fill();
    ctx.stroke();

    // Curved conical spire roof
    ctx.beginPath();
    ctx.moveTo(tx, -th - rh);
    ctx.quadraticCurveTo(tx + tw * 0.46, -th - rh * 0.25, tx + tw * 0.72, -th + 2);
    ctx.quadraticCurveTo(tx, -th + 11, tx - tw * 0.72, -th + 2);
    ctx.quadraticCurveTo(tx - tw * 0.46, -th - rh * 0.25, tx, -th - rh);
    ctx.closePath();
    ctx.fillStyle = roofCol;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = roofLit;
    ctx.beginPath();
    ctx.moveTo(tx, -th - rh);
    ctx.lineTo(tx - tw * 0.74, -th + 10);
    ctx.lineTo(tx - 4, -th + 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 224, 150, 0.26)';
    ctx.beginPath();
    ctx.moveTo(tx, -th - rh);
    ctx.lineTo(tx - tw * 0.56, -th + 4);
    ctx.lineTo(tx - tw * 0.36, -th + 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = 3;
    ctx.strokeStyle = inkCol;
    ctx.stroke();

    // Golden finial orb & fluttering royal banner
    ctx.strokeStyle = inkCol;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(tx, -th - rh);
    ctx.lineTo(tx, -th - rh - 20);
    ctx.stroke();
    ctx.fillStyle = '#FFE07A';
    ctx.beginPath();
    ctx.arc(tx, -th - rh + 1, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F7C648';
    ctx.beginPath();
    ctx.moveTo(tx, -th - rh - 20);
    ctx.quadraticCurveTo(tx + 12, -th - rh - 18, tx + 22, -th - rh - 14);
    ctx.quadraticCurveTo(tx + 10, -th - rh - 10, tx, -th - rh - 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Warm glowing arched windows (pair on central keep)
    const winXs = tx === 0 ? [-15, 15] : [tx];
    for (const wx of winXs) {
      ctx.fillStyle = 'rgba(255, 222, 112, 0.28)';
      ctx.beginPath();
      ctx.arc(wx, -th + 36, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFE694';
      ctx.beginPath();
      ctx.arc(wx, -th + 32, 6, Math.PI, 0);
      ctx.lineTo(wx + 6, -th + 46);
      ctx.lineTo(wx - 6, -th + 46);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = inkCol;
      ctx.stroke();
    }
  }

  // Grand arched citadel gatehouse at base of central keep
  ctx.fillStyle = '#251E34';
  ctx.strokeStyle = inkCol;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, -10, 15, Math.PI, 0);
  ctx.lineTo(15, 16);
  ctx.lineTo(-15, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Warm golden inner light
  ctx.fillStyle = 'rgba(255, 206, 98, 0.34)';
  ctx.beginPath();
  ctx.arc(0, -2, 10, 0, Math.PI * 2);
  ctx.fill();
  // Subtle portcullis iron bars
  ctx.strokeStyle = 'rgba(130, 146, 184, 0.5)';
  ctx.lineWidth = 1.6;
  for (const gx of [-7, 0, 7]) {
    ctx.beginPath();
    ctx.moveTo(gx, -22);
    ctx.lineTo(gx, 14);
    ctx.stroke();
  }

  ctx.restore();
}

function drawWoodenFence(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  posts: number,
  scale: number,
): void {
  const ink = '#24140D';
  ctx.save();
  // Shadow strip on grass beneath fence
  ctx.strokeStyle = 'rgba(16, 36, 20, 0.32)';
  ctx.lineWidth = 10 * scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1 + 4 * scale);
  ctx.lineTo(x2, y2 + 4 * scale);
  ctx.stroke();

  // Horizontal wooden rails
  for (const ry of [-22, -11]) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 10 * scale;
    ctx.beginPath();
    ctx.moveTo(x1, y1 + ry * scale);
    ctx.lineTo(x2, y2 + ry * scale);
    ctx.stroke();
    ctx.strokeStyle = '#9C6B3C';
    ctx.lineWidth = 6 * scale;
    ctx.stroke();
    ctx.strokeStyle = '#C9955A';
    ctx.lineWidth = 2.4 * scale;
    ctx.beginPath();
    ctx.moveTo(x1, y1 + (ry - 1.5) * scale);
    ctx.lineTo(x2, y2 + (ry - 1.5) * scale);
    ctx.stroke();
  }

  // Vertical posts with beveled caps
  for (let i = 0; i < posts; i++) {
    const t = posts === 1 ? 0 : i / (posts - 1);
    const px = x1 + (x2 - x1) * t;
    const py = y1 + (y2 - y1) * t;
    const pw = 10 * scale;
    const ph = 32 * scale;
    ctx.fillStyle = '#7E532E';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4 * scale;
    ctx.beginPath();
    ctx.moveTo(px - pw / 2, py + 2 * scale);
    ctx.lineTo(px - pw / 2, py - ph + 4 * scale);
    ctx.quadraticCurveTo(px, py - ph - 3 * scale, px + pw / 2, py - ph + 4 * scale);
    ctx.lineTo(px + pw / 2, py + 2 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#C28D56';
    ctx.fillRect(px - pw / 2 + 1.5 * scale, py - ph + 6 * scale, pw * 0.36, ph - 6 * scale);
  }
  ctx.restore();
}

function drawLobbyBoulder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
): void {
  const ink = '#1F2526';
  ctx.save();
  ctx.fillStyle = 'rgba(14, 30, 18, 0.34)';
  ctx.beginPath();
  ctx.ellipse(x + 3, y + ry * 0.55, rx * 1.08, ry * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(x - rx, y + ry * 0.3);
  ctx.quadraticCurveTo(x - rx * 0.9, y - ry * 0.85, x - rx * 0.12, y - ry * 0.95);
  ctx.quadraticCurveTo(x + rx * 0.82, y - ry * 0.8, x + rx, y + ry * 0.25);
  ctx.quadraticCurveTo(x, y + ry * 0.62, x - rx, y + ry * 0.3);
  ctx.closePath();
  ctx.fillStyle = '#5F6E7A';
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#8C9EA8';
  ctx.beginPath();
  ctx.ellipse(x - rx * 0.28, y - ry * 0.48, rx * 0.68, ry * 0.58, -0.25, 0, Math.PI * 2);
  ctx.fill();
  // Lush green moss cap
  ctx.fillStyle = '#62A846';
  ctx.beginPath();
  ctx.ellipse(x - rx * 0.1, y - ry * 0.78, rx * 0.58, ry * 0.28, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = ink;
  ctx.stroke();
  ctx.restore();
}

function drawLobbyTuftAndFlowers(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  flowerColor?: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  // Grass blades
  for (const [bx, h, tilt, col] of [
    [-6, 12, -5, '#1F4B28'],
    [-2, 16, -2, '#6EC44E'],
    [3, 14, 3, '#88DC60'],
    [7, 10, 6, '#3B7F36'],
  ] as const) {
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(bx, 0);
    ctx.quadraticCurveTo(bx + tilt * 0.5, -h * 0.6, bx + tilt, -h);
    ctx.stroke();
  }
  if (flowerColor) {
    ctx.fillStyle = flowerColor;
    ctx.strokeStyle = '#1E1A26';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(-3, -15, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF4A3';
    ctx.beginPath();
    ctx.arc(-3, -15, 1.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = flowerColor;
    ctx.beginPath();
    ctx.arc(5, -12, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function getCelLobbyBackdropUrl(): string {
  if (typeof document === 'undefined') return '';
  if (cachedCelLobbyUrl) return cachedCelLobbyUrl;

  const W = 1440;
  const H = 900;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) return '';

  ctx.imageSmoothingEnabled = true;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 1. Luminous Royal Morning-to-Golden-Hour fantasy sky
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.72);
  sky.addColorStop(0, '#3470BD');
  sky.addColorStop(0.38, '#6AAAE0');
  sky.addColorStop(0.74, '#F7CB92');
  sky.addColorStop(1, '#FCEEC4');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Soft warm glowing sun disk behind mountains
  const sunGlow = ctx.createRadialGradient(W * 0.26, H * 0.34, 24, W * 0.26, H * 0.34, 380);
  sunGlow.addColorStop(0, 'rgba(255, 252, 224, 0.96)');
  sunGlow.addColorStop(0.38, 'rgba(255, 224, 142, 0.48)');
  sunGlow.addColorStop(1, 'rgba(255, 224, 142, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, W, H);

  // 2. Stylized hand-inked cel clouds (static base layer; drifting SVG clouds sit above)
  drawCelCloud(ctx, 210, 148, 1.05);
  drawCelCloud(ctx, 590, 112, 0.85);
  drawCelCloud(ctx, 1080, 165, 1.18);
  drawCelCloud(ctx, 1340, 240, 0.72);

  // 3. Far organic layered alpine massif (sweeping painterly mountain ridges, NO cone triangles)
  const drawMountainRange = (
    pts: ReadonlyArray<readonly [number, number]>,
    colTop: string,
    colBot: string,
    snowAlpha: number,
  ) => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-20, 620);
    ctx.lineTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      const [px, py] = pts[i];
      const [prevX, prevY] = pts[i - 1];
      const cx = (prevX + px) * 0.5;
      ctx.quadraticCurveTo(cx, (prevY + py) * 0.5 - (i % 2 === 0 ? 10 : -8), px, py);
    }
    ctx.lineTo(W + 20, 620);
    ctx.closePath();
    const mGrad = ctx.createLinearGradient(0, 210, 0, 580);
    mGrad.addColorStop(0, colTop);
    mGrad.addColorStop(1, colBot);
    ctx.fillStyle = mGrad;
    ctx.fill();

    ctx.clip();
    // Sunlit left ridge facets & subtle warm alpine snow drifts along upper crests
    for (let i = 1; i < pts.length - 1; i += 2) {
      const [px, py] = pts[i];
      const [lx, ly] = pts[i - 1];
      const [rx, ry] = pts[i + 1];
      // Warm sunlit left slope facet
      ctx.fillStyle = 'rgba(202, 222, 248, 0.24)';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(lx, ly + 80);
      ctx.lineTo(px + 28, py + 150);
      ctx.closePath();
      ctx.fill();
      // Deep cool shadow ravine on right face
      ctx.fillStyle = 'rgba(38, 56, 92, 0.34)';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + 14, py + 165);
      ctx.lineTo(rx, ry + 70);
      ctx.closePath();
      ctx.fill();
      // Soft painterly snow streak along upper ridge (not hard white cone cap)
      ctx.fillStyle = `rgba(246, 236, 218, ${snowAlpha})`;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - (px - lx) * 0.42, py + (ly - py) * 0.42);
      ctx.quadraticCurveTo(px - 14, py + 32, px + 8, py + 22);
      ctx.lineTo(px + (rx - px) * 0.26, py + (ry - py) * 0.28);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  };

  // Back misty high alpine ridge
  drawMountainRange(
    [
      [-10, 470],
      [175, 290],
      [340, 420],
      [560, 245],
      [770, 415],
      [990, 260],
      [1160, 395],
      [1330, 275],
      [1460, 440],
    ],
    '#6F8BB8',
    '#4A6998',
    0.58,
  );
  // Secondary nearer crag ridge softened by golden valley mist
  drawMountainRange(
    [
      [-10, 520],
      [110, 395],
      [285, 485],
      [445, 340],
      [655, 485],
      [845, 355],
      [1045, 475],
      [1235, 330],
      [1460, 480],
    ],
    '#52719E',
    '#39547C',
    0.34,
  );

  // Atmospheric valley mist band separating snow peaks from foothills
  const haze = ctx.createLinearGradient(0, 380, 0, 565);
  haze.addColorStop(0, 'rgba(255, 232, 186, 0)');
  haze.addColorStop(1, 'rgba(255, 238, 198, 0.62)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 380, W, 185);

  // 3b. Misty blue-teal rolling foothill ridge for deeper parallax feel
  ctx.beginPath();
  ctx.moveTo(0, 535);
  ctx.bezierCurveTo(240, 445, 520, 525, 780, 465);
  ctx.bezierCurveTo(1040, 412, 1270, 495, W, 452);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fillStyle = '#538987';
  ctx.fill();
  // Soft pale teal sunlit crest rim
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 539);
  ctx.bezierCurveTo(240, 449, 520, 529, 780, 469);
  ctx.bezierCurveTo(1040, 416, 1270, 499, W, 456);
  ctx.strokeStyle = 'rgba(176, 234, 210, 0.42)';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.restore();

  // Distant pine silhouettes softening citadel ridge
  for (const [px, py, ps] of [
    [965, 510, 0.56],
    [995, 518, 0.46],
    [1265, 505, 0.58],
    [1300, 514, 0.48],
    [220, 535, 0.52],
    [255, 542, 0.44],
  ] as const) {
    drawCelPineTree(ctx, px, py, ps, '#5F9A6E', '#3E6E58', '#254842');
  }

  // 4. Distant Royal Citadel perched on right-center hill crest (gatehouse fully visible)
  drawDistantCitadel(ctx, W * 0.78, 496);

  // 5. Rolling mid-ground lush emerald hills with warm sunlit crest rim
  ctx.beginPath();
  ctx.moveTo(0, 580);
  ctx.bezierCurveTo(280, 470, 520, 590, 820, 505);
  ctx.bezierCurveTo(1060, 440, 1280, 520, W, 480);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  const midHillGrad = ctx.createLinearGradient(0, 460, 0, 720);
  midHillGrad.addColorStop(0, '#549948');
  midHillGrad.addColorStop(1, '#396E3B');
  ctx.fillStyle = midHillGrad;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#1D3624';
  ctx.stroke();

  // Warm sunlit yellow-emerald crest highlight strip
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 584);
  ctx.bezierCurveTo(280, 474, 520, 594, 820, 509);
  ctx.bezierCurveTo(1060, 444, 1280, 524, W, 484);
  ctx.strokeStyle = 'rgba(182, 224, 114, 0.48)';
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.restore();

  // Soft sunlit meadow patch across the hill slope
  ctx.save();
  ctx.fillStyle = 'rgba(176, 220, 108, 0.14)';
  ctx.beginPath();
  ctx.ellipse(420, 560, 210, 42, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(1110, 540, 190, 36, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Deeper cool forest-emerald foreground ridge
  ctx.beginPath();
  ctx.moveTo(0, 650);
  ctx.bezierCurveTo(320, 560, 680, 660, 1020, 575);
  ctx.bezierCurveTo(1220, 525, 1340, 590, W, 560);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  const fgHillGrad = ctx.createLinearGradient(0, 560, 0, H);
  fgHillGrad.addColorStop(0, '#2E653D');
  fgHillGrad.addColorStop(1, '#1C422B');
  ctx.fillStyle = fgHillGrad;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#142B20';
  ctx.stroke();

  // Subtle sunlit lip on foreground ridge
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 654);
  ctx.bezierCurveTo(320, 564, 680, 664, 1020, 579);
  ctx.bezierCurveTo(1220, 529, 1340, 594, W, 564);
  ctx.strokeStyle = 'rgba(122, 190, 96, 0.34)';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.restore();

  // Tapered winding dirt road emerging naturally from the castle gatehouse
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(W * 0.78 - 14, 498);
  ctx.bezierCurveTo(W * 0.65, 565, W * 0.36, 588, W * 0.24 - 46, H + 40);
  ctx.lineTo(W * 0.24 + 48, H + 40);
  ctx.bezierCurveTo(W * 0.36 + 38, 634, W * 0.67 + 26, 608, W * 0.78 + 16, 498);
  ctx.closePath();
  ctx.fillStyle = '#BD8646';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#2B180F';
  ctx.stroke();

  // Clip inner road highlights & wheel ruts cleanly inside tapered road polygon
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(W * 0.78 - 9, 498);
  ctx.bezierCurveTo(W * 0.65, 572, W * 0.36, 596, W * 0.24 - 28, H + 40);
  ctx.lineTo(W * 0.24 + 28, H + 40);
  ctx.bezierCurveTo(W * 0.36 + 22, 622, W * 0.67 + 16, 600, W * 0.78 + 9, 498);
  ctx.closePath();
  ctx.fillStyle = '#EAC37E';
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 244, 204, 0.36)';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(W * 0.78, 502);
  ctx.bezierCurveTo(W * 0.64, 592, W * 0.35, 608, W * 0.24, H + 30);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(128, 82, 34, 0.28)';
  ctx.lineWidth = 3.2;
  ctx.setLineDash([14, 12]);
  ctx.beginPath();
  ctx.moveTo(W * 0.78 - 5, 502);
  ctx.bezierCurveTo(W * 0.64 - 8, 592, W * 0.35 - 12, 608, W * 0.24 - 16, H + 30);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(W * 0.78 + 5, 502);
  ctx.bezierCurveTo(W * 0.64 + 8, 592, W * 0.35 + 12, 608, W * 0.24 + 16, H + 30);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Scattered road cobblestones & pebbles along the tapered road
  const cobbles: ReadonlyArray<readonly [number, number, number, number]> = [
    [1020, 540, 5, 2.6],
    [940, 566, 6, 3.2],
    [855, 588, 7.5, 4],
    [760, 604, 8, 4.2],
    [680, 616, 6.5, 3.5],
    [590, 628, 9, 4.6],
    [510, 648, 7.5, 4],
    [438, 694, 9.5, 5],
    [392, 748, 11, 5.5],
    [358, 808, 12, 6],
  ];
  for (const [rx, ry, rw, rh] of cobbles) {
    ctx.fillStyle = '#D1A669';
    ctx.strokeStyle = 'rgba(58, 36, 20, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(rx, ry, rw, rh, 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Mid-ground split-rail wooden fence edging the pasture
  drawWoodenFence(ctx, 215, 692, 345, 645, 4, 0.72);
  drawWoodenFence(ctx, 1085, 650, 1265, 682, 4, 0.76);

  // Mossy cel boulders anchoring left & right corners
  drawLobbyBoulder(ctx, 245, 768, 30, 19);
  drawLobbyBoulder(ctx, 1218, 772, 34, 22);
  drawLobbyBoulder(ctx, 1165, 645, 19, 12);

  // 6. Framing foreground hand-drawn cel pine trees (center stays calm & clear)
  drawCelPineTree(ctx, 64, 735, 1.98, '#66A64C', '#316638', '#193A27');
  drawCelPineTree(ctx, 165, 768, 1.48, '#7BB857', '#3B753B', '#1D432C');
  drawCelPineTree(ctx, 1380, 718, 2.02, '#629E48', '#2C6134', '#163524');
  drawCelPineTree(ctx, 1272, 750, 1.42, '#78B354', '#387039', '#1B3F29');
  drawCelPineTree(ctx, 480, 622, 0.88, '#74AE52', '#376C38', '#1C3E2A');
  drawCelPineTree(ctx, 995, 616, 0.94, '#74AE52', '#376C38', '#1C3E2A');

  // Foreground wildflowers & curved grass tufts framing edges
  drawLobbyTuftAndFlowers(ctx, 145, 785, 1.15, '#FFE066');
  drawLobbyTuftAndFlowers(ctx, 290, 756, 0.96, '#FFFFFF');
  drawLobbyTuftAndFlowers(ctx, 326, 792, 1.05, '#7FD8FF');
  drawLobbyTuftAndFlowers(ctx, 1110, 752, 1.05, '#FFE066');
  drawLobbyTuftAndFlowers(ctx, 1152, 792, 1.12, '#FFB5CF');
  drawLobbyTuftAndFlowers(ctx, 1295, 784, 1.0, '#FFFFFF');
  drawLobbyTuftAndFlowers(ctx, 425, 650, 0.72, '#FFE066');
  drawLobbyTuftAndFlowers(ctx, 1042, 646, 0.75, '#7FD8FF');


  // Subtle painterly paper grain & warm golden sunbeam wash across Lobby backdrop
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const lobbyRay = ctx.createLinearGradient(160, 0, 680, H);
  lobbyRay.addColorStop(0, 'rgba(255, 246, 198, 0.16)');
  lobbyRay.addColorStop(1, 'rgba(255, 246, 198, 0)');
  ctx.fillStyle = lobbyRay;
  ctx.beginPath();
  ctx.moveTo(140, 0); ctx.lineTo(440, 0); ctx.lineTo(940, H); ctx.lineTo(420, H);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const lobbyGrain = getPaperGrainTile();
  if (lobbyGrain) {
    const pat = ctx.createPattern(lobbyGrain, 'repeat');
    if (pat) {
      ctx.save();
      ctx.globalAlpha = 0.18;
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  cachedCelLobbyUrl = c.toDataURL('image/png');
  return cachedCelLobbyUrl;
}
