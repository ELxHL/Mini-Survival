import type { AssetPropId } from './assetManifest';
import type { Point2D } from './chapterMapData';
import {
  HiResPixelBuffer,
  MATERIAL_RAMPS,
  PIXEL_INK,
  bayerPick,
  drawPixelShadowEllipse,
  drawPixelSparkle,
  rampShade,
  type PixelRamp,
} from './hiResPixelCore';
import type { ModularBiomeId, ModularMapData } from './modularMapGen';

/**
 * Pure Code-Drawn High-Resolution Pixel Art World Engine
 *  - 30 Props at 72×72 native integer pixels (animated windmill, campfire, lanternPost)
 *  - Isometric Carved Cobblestone Tower Pad at 96×64 native integer pixels
 *  - 7 Biome Terrains rendered at crisp 500×280 integer pixels (upscaled 2× nearest-neighbor to 1000×560)
 *  - Twilight Winter Fortress Lobby Backdrop rendered at 480×270 crisp integer pixels
 * Zero AI WebPs, zero blur, zero smooth CSS gradients inside sprites.
 */

export const HIRES_PROP_SIZE = 72;
export const HIRES_PAD_W = 96;
export const HIRES_PAD_H = 64;
export const HIRES_TERRAIN_W = 500;
export const HIRES_TERRAIN_H = 280;

const propCache = new Map<string, HTMLCanvasElement>();
let padCache: HTMLCanvasElement | null = null;
let lobbyBgDataUrl: string | null = null;

function makeRand(seed: number): () => number {
  let s = (seed * 1664525 + 1013904223) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function drawCanopyCluster(
  p: HiResPixelBuffer,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  ramp: PixelRamp,
  seed: number,
): void {
  p.ellipse(
    cx,
    cy,
    rx,
    ry,
    (x, y) => {
      const nx = (x - cx) / Math.max(1, rx);
      const ny = (y - cy) / Math.max(1, ry);
      const light = 0.62 - nx * 0.28 - ny * 0.45 + (((x * 13 + y * 29 + seed) & 7) - 3.5) * 0.03;
      return rampShade(ramp, light, x, y, true);
    },
    ramp.ink,
  );
  // Crisp leaf cluster speckles
  const r = makeRand(seed);
  for (let i = 0; i < 10; i++) {
    const lx = cx + Math.round((r() - 0.52) * rx * 1.3);
    const ly = cy + Math.round((r() - 0.58) * ry * 1.2);
    if (((lx - cx) / rx) ** 2 + ((ly - cy) / ry) ** 2 <= 0.72) {
      p.px(lx, ly, ramp.h2);
      p.px(lx + 1, ly, ramp.h1);
    }
  }
}

export function renderHiResProp72(propId: AssetPropId, frameIdx = 0): HTMLCanvasElement {
  const animF = propId === 'windmill' || propId === 'campfire' || propId === 'lanternPost' ? frameIdx % 2 : 0;
  const key = `${propId}:${animF}`;
  const cached = propCache.get(key);
  if (cached) return cached;

  const p = new HiResPixelBuffer(HIRES_PROP_SIZE, HIRES_PROP_SIZE);
  const CX = 36;
  const FOOT = 66;

  switch (propId) {
    case 'treeOak': {
      p.isoPrism(CX, FOOT, 7, 3, 24, MATERIAL_RAMPS.wood, { taperTop: 0.76 });
      p.rect(CX - 9, FOOT - 2, 18, 3, MATERIAL_RAMPS.wood.s1);
      drawCanopyCluster(p, CX - 12, 33, 14, 12, MATERIAL_RAMPS.foliage, 11);
      drawCanopyCluster(p, CX + 12, 34, 14, 11, MATERIAL_RAMPS.foliage, 23);
      drawCanopyCluster(p, CX, 23, 19, 15, MATERIAL_RAMPS.foliage, 37);
      break;
    }
    case 'treeBlossom': {
      const sakura: PixelRamp = {
        ink: '#301424',
        s2: '#8F325C',
        s1: '#BD4C7D',
        base: '#EB78AA',
        h1: '#FFB3D4',
        h2: '#FFE6F2',
      };
      p.isoPrism(CX, FOOT, 6, 3, 24, MATERIAL_RAMPS.wood, { taperTop: 0.74 });
      drawCanopyCluster(p, CX - 13, 34, 14, 11, sakura, 41);
      drawCanopyCluster(p, CX + 13, 33, 13, 11, sakura, 53);
      drawCanopyCluster(p, CX, 22, 19, 15, sakura, 67);
      p.px(CX - 10, FOOT - 1, sakura.h1);
      p.px(CX + 9, FOOT, sakura.h2);
      break;
    }
    case 'autumnTree': {
      const maple: PixelRamp = {
        ink: '#2E140D',
        s2: '#7D2C12',
        s1: '#B34818',
        base: '#E37422',
        h1: '#FFA83B',
        h2: '#FFE07D',
      };
      p.isoPrism(CX, FOOT, 7, 3, 24, MATERIAL_RAMPS.wood, { taperTop: 0.75 });
      drawCanopyCluster(p, CX - 12, 34, 14, 11, maple, 71);
      drawCanopyCluster(p, CX + 12, 34, 14, 11, maple, 79);
      drawCanopyCluster(p, CX, 23, 19, 15, maple, 83);
      break;
    }
    case 'treePine': {
      p.isoPrism(CX, FOOT, 5, 2, 16, MATERIAL_RAMPS.wood);
      const pine: PixelRamp = {
        ink: '#0F1F18',
        s2: '#15382B',
        s1: '#1F543D',
        base: '#2F7850',
        h1: '#52A86C',
        h2: '#8CD48E',
      };
      for (const [ty, w, h] of [[52, 22, 18], [39, 18, 17], [26, 13, 16]] as const) {
        p.poly(
          [
            [CX, ty - h],
            [CX + w, ty],
            [CX, ty + 4],
            [CX - w, ty],
          ],
          (x, y) => rampShade(pine, 0.56 - ((x - CX) / w) * 0.28 - ((y - ty) / h) * 0.24, x, y, true),
          pine.ink,
        );
      }
      break;
    }
    case 'snowPine': {
      p.isoPrism(CX, FOOT, 5, 2, 16, MATERIAL_RAMPS.wood);
      const sp: PixelRamp = {
        ink: '#13202E',
        s2: '#1E3C4F',
        s1: '#2B596E',
        base: '#407A8E',
        h1: '#C5E6F5',
        h2: '#FFFFFF',
      };
      for (const [ty, w, h] of [[52, 22, 18], [39, 18, 17], [26, 13, 16]] as const) {
        p.poly(
          [
            [CX, ty - h],
            [CX + w, ty],
            [CX, ty + 4],
            [CX - w, ty],
          ],
          (x, y) => {
            const topSnow = y < ty - h * 0.42;
            return topSnow
              ? bayerPick(x, y, 0.72, '#CFEAF7', '#FFFFFF')
              : rampShade(sp, 0.5 - ((x - CX) / w) * 0.24, x, y, true);
          },
          sp.ink,
        );
      }
      break;
    }
    case 'swampWillow': {
      const sw: PixelRamp = {
        ink: '#142117',
        s2: '#233D29',
        s1: '#355939',
        base: '#4F7A49',
        h1: '#7AA65B',
        h2: '#AED175',
      };
      p.isoPrism(CX, FOOT, 8, 3, 28, MATERIAL_RAMPS.wood, { taperTop: 0.72 });
      drawCanopyCluster(p, CX, 24, 23, 15, sw, 97);
      for (const dx of [-18, -11, -4, 5, 12, 19]) {
        p.line(CX + dx, 28, CX + dx + (dx < 0 ? -2 : 2), 54, sw.s1, 3);
        p.line(CX + dx, 28, CX + dx + (dx < 0 ? -2 : 2), 48, sw.h1, 1);
      }
      break;
    }
    case 'cactusSaguaro': {
      p.bevelRect(CX - 5, 20, 10, 46, MATERIAL_RAMPS.emerald.base, MATERIAL_RAMPS.emerald.h1, MATERIAL_RAMPS.emerald.s2, MATERIAL_RAMPS.emerald.ink);
      p.bevelRect(CX - 16, 32, 11, 7, MATERIAL_RAMPS.emerald.base, MATERIAL_RAMPS.emerald.h1, MATERIAL_RAMPS.emerald.s2, MATERIAL_RAMPS.emerald.ink);
      p.bevelRect(CX - 16, 22, 6, 15, MATERIAL_RAMPS.emerald.base, MATERIAL_RAMPS.emerald.h1, MATERIAL_RAMPS.emerald.s2, MATERIAL_RAMPS.emerald.ink);
      p.bevelRect(CX + 5, 36, 11, 7, MATERIAL_RAMPS.emerald.base, MATERIAL_RAMPS.emerald.h1, MATERIAL_RAMPS.emerald.s2, MATERIAL_RAMPS.emerald.ink);
      p.bevelRect(CX + 10, 26, 6, 15, MATERIAL_RAMPS.emerald.base, MATERIAL_RAMPS.emerald.h1, MATERIAL_RAMPS.emerald.s2, MATERIAL_RAMPS.emerald.ink);
      p.px(CX, 19, MATERIAL_RAMPS.crimson.h1);
      p.px(CX - 1, 18, MATERIAL_RAMPS.gold.h2);
      break;
    }
    case 'logStump': {
      p.isoPrism(CX, FOOT, 14, 6, 14, MATERIAL_RAMPS.wood, { taperTop: 0.86 });
      p.ellipse(CX, FOOT - 14, 11, 4, MATERIAL_RAMPS.straw.h1, MATERIAL_RAMPS.wood.ink);
      p.ellipse(CX, FOOT - 14, 6, 2, MATERIAL_RAMPS.straw.base);
      p.circle(CX + 9, FOOT - 4, 4, MATERIAL_RAMPS.crimson.base, MATERIAL_RAMPS.crimson.ink);
      p.px(CX + 8, FOOT - 6, '#FFFFFF');
      break;
    }
    case 'bushDaisy': {
      drawCanopyCluster(p, CX - 10, 44, 11, 9, MATERIAL_RAMPS.foliage, 101);
      drawCanopyCluster(p, CX + 10, 44, 11, 9, MATERIAL_RAMPS.foliage, 103);
      drawCanopyCluster(p, CX, 38, 14, 11, MATERIAL_RAMPS.foliage, 107);
      for (const [fx, fy] of [[CX - 8, 38], [CX + 5, 35], [CX + 11, 44], [CX - 2, 46]] as const) {
        p.circle(fx, fy, 3, '#FFFFFF');
        p.px(fx, fy, '#FFBE2E');
      }
      break;
    }
    case 'flowersTuft': {
      for (const [fx, fy, col] of [
        [CX - 12, 44, '#FF80AB'],
        [CX - 4, 38, '#FFE066'],
        [CX + 6, 42, '#9CF0FF'],
        [CX + 14, 46, '#FF9E66'],
      ] as const) {
        p.line(fx, 52, fx, fy + 2, MATERIAL_RAMPS.foliage.s1, 2);
        p.circle(fx, fy, 4, col, PIXEL_INK);
        p.px(fx, fy, '#FFF9D6');
      }
      break;
    }
    case 'shrubStones': {
      drawCanopyCluster(p, CX + 8, 43, 12, 9, MATERIAL_RAMPS.foliage, 111);
      p.isoPrism(CX - 7, 54, 10, 5, 11, MATERIAL_RAMPS.cobble, { taperTop: 0.72 });
      p.isoPrism(CX + 5, 56, 7, 3, 7, MATERIAL_RAMPS.cobble, { taperTop: 0.75 });
      break;
    }
    case 'fernsReeds': {
      for (let i = -3; i <= 3; i++) {
        p.line(CX + i * 2, 56, CX + i * 6, 30 + Math.abs(i) * 4, MATERIAL_RAMPS.emerald.base, 2);
        p.px(CX + i * 6, 29 + Math.abs(i) * 4, MATERIAL_RAMPS.emerald.h2);
      }
      p.bevelRect(CX - 10, 26, 4, 8, MATERIAL_RAMPS.wood.s1, MATERIAL_RAMPS.wood.base, MATERIAL_RAMPS.wood.s2, MATERIAL_RAMPS.wood.ink);
      p.bevelRect(CX + 7, 28, 4, 8, MATERIAL_RAMPS.wood.s1, MATERIAL_RAMPS.wood.base, MATERIAL_RAMPS.wood.s2, MATERIAL_RAMPS.wood.ink);
      break;
    }
    case 'mushrooms': {
      for (const [mx, my, r] of [[CX - 10, 52, 7], [CX + 8, 54, 6], [CX, 46, 9]] as const) {
        p.bevelRect(mx - 3, my - r + 2, 6, r, MATERIAL_RAMPS.marble.base, MATERIAL_RAMPS.marble.h2, MATERIAL_RAMPS.marble.s1, MATERIAL_RAMPS.marble.ink);
        p.ellipse(mx, my - r + 2, r + 1, Math.round(r * 0.68), MATERIAL_RAMPS.crimson.base, MATERIAL_RAMPS.crimson.ink);
        p.px(mx - 3, my - r, '#FFFFFF');
        p.px(mx + 2, my - r + 2, '#FFFFFF');
      }
      break;
    }
    case 'cottageHut': {
      p.isoPrism(CX, FOOT, 20, 8, 24, MATERIAL_RAMPS.marble, { brickRows: 3 });
      p.bevelRect(CX - 5, FOOT - 16, 10, 16, MATERIAL_RAMPS.wood.base, MATERIAL_RAMPS.wood.h1, MATERIAL_RAMPS.wood.s2, MATERIAL_RAMPS.wood.ink);
      p.bevelRect(CX + 9, FOOT - 18, 6, 7, '#FFE066', '#FFFDF0', '#CC881C', MATERIAL_RAMPS.wood.ink);
      p.poly(
        [
          [CX, 14],
          [CX + 25, 38],
          [CX, 45],
          [CX - 25, 38],
        ],
        (x, y) => rampShade(MATERIAL_RAMPS.straw, 0.58 - ((x - CX) / 25) * 0.25 - ((y - 30) / 18) * 0.2, x, y, true),
        MATERIAL_RAMPS.straw.ink,
      );
      p.bevelRect(CX + 9, 17, 6, 11, MATERIAL_RAMPS.cobble.base, MATERIAL_RAMPS.cobble.h1, MATERIAL_RAMPS.cobble.s2, MATERIAL_RAMPS.cobble.ink);
      break;
    }
    case 'windmill': {
      p.isoPrism(CX, FOOT, 14, 6, 34, MATERIAL_RAMPS.marble, { taperTop: 0.72, brickRows: 5 });
      p.poly(
        [[CX, 14], [CX + 13, 28], [CX - 13, 28]],
        (x, y) => rampShade(MATERIAL_RAMPS.crimson, 0.56 - ((x - CX) / 13) * 0.25, x, y, true),
        MATERIAL_RAMPS.crimson.ink,
      );
      p.bevelRect(CX - 3, FOOT - 11, 6, 11, MATERIAL_RAMPS.wood.s1, MATERIAL_RAMPS.wood.base, MATERIAL_RAMPS.wood.s2, MATERIAL_RAMPS.wood.ink);
      const diag = animF === 1;
      const sailDirs: readonly [number, number][] = diag
        ? [[-16, -15], [16, 15], [16, -15], [-16, 15]]
        : [[0, -21], [0, 21], [-21, 0], [21, 0]];
      const hubY = 33;
      for (const [dx, dy] of sailDirs) {
        const px = -Math.sign(dy) * (diag ? 2 : 3);
        const py = Math.sign(dx) * (diag ? 2 : 3);
        p.line(CX + Math.round(dx * 0.28) + px, hubY + Math.round(dy * 0.28) + py, CX + dx + px * 2, hubY + dy + py * 2, MATERIAL_RAMPS.straw.h2, 4);
        p.line(CX + Math.round(dx * 0.28) + px, hubY + Math.round(dy * 0.28) + py, CX + dx + px * 2, hubY + dy + py * 2, MATERIAL_RAMPS.wood.ink, 1);
        p.line(CX, hubY, CX + dx, hubY + dy, MATERIAL_RAMPS.wood.ink, 3);
        p.line(CX, hubY, CX + dx, hubY + dy, MATERIAL_RAMPS.wood.h1, 1);
      }
      p.circle(CX, hubY, 3, MATERIAL_RAMPS.gold.h1, MATERIAL_RAMPS.gold.ink);
      break;
    }
    case 'wishingWell': {
      p.isoPrism(CX, FOOT, 14, 6, 13, MATERIAL_RAMPS.cobble, { brickRows: 2 });
      p.rect(CX - 11, 30, 3, 24, MATERIAL_RAMPS.wood.base);
      p.rect(CX + 8, 30, 3, 24, MATERIAL_RAMPS.wood.base);
      p.poly(
        [[CX, 18], [CX + 17, 31], [CX - 17, 31]],
        (x, y) => rampShade(MATERIAL_RAMPS.slate, 0.56 - ((x - CX) / 17) * 0.25, x, y, true),
        MATERIAL_RAMPS.slate.ink,
      );
      break;
    }
    case 'haystack': {
      p.ellipse(CX, 51, 19, 13, (x, y) => rampShade(MATERIAL_RAMPS.straw, 0.58 - ((x - CX) / 19) * 0.28 - ((y - 50) / 13) * 0.35, x, y, true), MATERIAL_RAMPS.straw.ink);
      p.rect(CX - 14, 52, 28, 2, MATERIAL_RAMPS.wood.s1);
      break;
    }
    case 'pumpkinPatch': {
      drawCanopyCluster(p, CX, 46, 20, 9, MATERIAL_RAMPS.foliage, 131);
      for (const [px, py, r] of [[CX - 11, 46, 7], [CX + 10, 48, 6], [CX, 42, 8]] as const) {
        p.circle(px, py, r, '#F27D24', '#3D1708');
        p.px(px - 2, py - 3, '#FFC266');
        p.rect(px - 1, py - r - 2, 2, 3, MATERIAL_RAMPS.emerald.s1);
      }
      break;
    }
    case 'scoutTent': {
      p.poly(
        [[CX, 24], [CX + 22, 58], [CX, 63], [CX - 22, 58]],
        (x, y) => rampShade(MATERIAL_RAMPS.crimson, 0.55 - ((x - CX) / 22) * 0.28 - ((y - 44) / 20) * 0.15, x, y, true),
        MATERIAL_RAMPS.crimson.ink,
      );
      p.poly(
        [[CX, 40], [CX + 7, 60], [CX - 7, 60]],
        '#24161A',
      );
      p.line(CX, 16, CX, 25, MATERIAL_RAMPS.wood.base, 2);
      p.drawBanner(CX + 1, 17, 9, 5, MATERIAL_RAMPS.gold, '#FFF6AD', 0);
      break;
    }
    case 'campfire': {
      p.line(CX - 13, 54, CX + 13, 46, MATERIAL_RAMPS.wood.base, 5);
      p.line(CX - 13, 46, CX + 13, 54, MATERIAL_RAMPS.wood.s1, 5);
      const fh = animF === 0 ? 15 : 19;
      p.poly(
        [[CX, 48 - fh], [CX + 9, 48], [CX, 52], [CX - 9, 48]],
        '#FF6B24',
        MATERIAL_RAMPS.crimson.ink,
      );
      p.poly(
        [[CX + (animF === 0 ? -1 : 1), 48 - Math.round(fh * 0.65)], [CX + 5, 48], [CX - 5, 48]],
        '#FFE55C',
      );
      break;
    }
    case 'lanternPost': {
      p.bevelRect(CX - 2, 16, 4, 49, MATERIAL_RAMPS.wood.base, MATERIAL_RAMPS.wood.h1, MATERIAL_RAMPS.wood.s2, MATERIAL_RAMPS.wood.ink);
      p.bevelRect(CX - 2, 16, 15, 3, MATERIAL_RAMPS.wood.base, MATERIAL_RAMPS.wood.h1, MATERIAL_RAMPS.wood.s2, MATERIAL_RAMPS.wood.ink);
      p.bevelRect(CX + 8, 20, 9, 11, animF === 0 ? '#FFE066' : '#FFF4A3', '#FFFFFF', '#E38A1C', PIXEL_INK);
      if (animF === 1) drawPixelSparkle(p, CX + 12, 25, 2, '#FFFFFF');
      break;
    }
    case 'signpostLogs': {
      p.bevelRect(CX - 2, 22, 5, 43, MATERIAL_RAMPS.wood.base, MATERIAL_RAMPS.wood.h1, MATERIAL_RAMPS.wood.s2, MATERIAL_RAMPS.wood.ink);
      p.bevelRect(CX - 16, 25, 30, 8, MATERIAL_RAMPS.wood.h1, MATERIAL_RAMPS.wood.h2, MATERIAL_RAMPS.wood.s1, MATERIAL_RAMPS.wood.ink);
      p.bevelRect(CX - 12, 36, 28, 8, MATERIAL_RAMPS.wood.base, MATERIAL_RAMPS.wood.h1, MATERIAL_RAMPS.wood.s2, MATERIAL_RAMPS.wood.ink);
      break;
    }
    case 'fence': {
      for (const px of [CX - 18, CX, CX + 18]) {
        p.bevelRect(px - 3, 28, 6, 30, MATERIAL_RAMPS.wood.base, MATERIAL_RAMPS.wood.h1, MATERIAL_RAMPS.wood.s2, MATERIAL_RAMPS.wood.ink);
      }
      p.bevelRect(CX - 24, 34, 48, 5, MATERIAL_RAMPS.wood.h1, MATERIAL_RAMPS.wood.h2, MATERIAL_RAMPS.wood.s1, MATERIAL_RAMPS.wood.ink);
      p.bevelRect(CX - 24, 45, 48, 5, MATERIAL_RAMPS.wood.base, MATERIAL_RAMPS.wood.h1, MATERIAL_RAMPS.wood.s2, MATERIAL_RAMPS.wood.ink);
      break;
    }
    case 'lilyPond': {
      p.ellipse(CX, 44, 26, 13, (x, y) => rampShade(MATERIAL_RAMPS.sapphire, 0.52 - ((y - 44) / 13) * 0.25, x, y, true), MATERIAL_RAMPS.sapphire.ink);
      p.ellipse(CX - 9, 44, 7, 4, MATERIAL_RAMPS.emerald.base, MATERIAL_RAMPS.emerald.ink);
      p.ellipse(CX + 10, 42, 6, 3, MATERIAL_RAMPS.emerald.base, MATERIAL_RAMPS.emerald.ink);
      p.circle(CX + 9, 40, 3, '#FFA6D4', MATERIAL_RAMPS.crimson.ink);
      p.px(CX + 9, 40, '#FFE066');
      break;
    }
    case 'rock': {
      p.isoPrism(CX - 5, FOOT - 4, 14, 6, 16, MATERIAL_RAMPS.cobble, { taperTop: 0.65 });
      p.isoPrism(CX + 11, FOOT - 2, 10, 4, 11, MATERIAL_RAMPS.cobble, { taperTop: 0.68 });
      p.rect(CX - 10, FOOT - 22, 6, 3, MATERIAL_RAMPS.foliage.base);
      break;
    }
    case 'lavaRock': {
      p.isoPrism(CX, FOOT - 2, 16, 7, 20, MATERIAL_RAMPS.obsidian, { taperTop: 0.62 });
      p.line(CX - 4, FOOT - 18, CX + 3, FOOT - 6, '#FF6B24', 2);
      p.px(CX, FOOT - 12, '#FFE066');
      break;
    }
    case 'crystalCluster': {
      p.drawCrystal(CX - 9, 47, 5, 11, MATERIAL_RAMPS.amethyst, true);
      p.drawCrystal(CX + 9, 48, 5, 10, MATERIAL_RAMPS.cyanGlow, true);
      p.drawCrystal(CX, 38, 8, 17, MATERIAL_RAMPS.cyanGlow, true);
      drawPixelSparkle(p, CX, 20, 3, '#FFFFFF');
      break;
    }
    case 'ruin': {
      p.isoPrism(CX, FOOT, 14, 6, 30, MATERIAL_RAMPS.marble, { brickRows: 4 });
      p.rect(CX - 9, FOOT - 32, 18, 4, MATERIAL_RAMPS.foliage.s1);
      break;
    }
    case 'obelisk': {
      p.isoPrism(CX, FOOT, 11, 5, 42, MATERIAL_RAMPS.obsidian, { taperTop: 0.45 });
      p.drawCrystal(CX, 22, 4, 6, MATERIAL_RAMPS.cyanGlow, true);
      p.rect(CX - 1, 36, 2, 16, MATERIAL_RAMPS.cyanGlow.base);
      break;
    }
    case 'stoneBench': {
      p.bevelRect(CX - 20, 44, 40, 8, MATERIAL_RAMPS.marble.base, MATERIAL_RAMPS.marble.h2, MATERIAL_RAMPS.marble.s2, MATERIAL_RAMPS.marble.ink);
      p.bevelRect(CX - 15, 52, 6, 9, MATERIAL_RAMPS.cobble.base, MATERIAL_RAMPS.cobble.h1, MATERIAL_RAMPS.cobble.s2, MATERIAL_RAMPS.cobble.ink);
      p.bevelRect(CX + 9, 52, 6, 9, MATERIAL_RAMPS.cobble.base, MATERIAL_RAMPS.cobble.h1, MATERIAL_RAMPS.cobble.s2, MATERIAL_RAMPS.cobble.ink);
      break;
    }
  }

  p.applyOuterOutline(PIXEL_INK);
  const canvas = p.toCanvas(1);
  propCache.set(key, canvas);
  return canvas;
}

/** Crisp 96×64 Isometric Carved Cobblestone Tower Pad */
export function renderHiResTowerPad96(): HTMLCanvasElement {
  if (padCache) return padCache;
  const p = new HiResPixelBuffer(HIRES_PAD_W, HIRES_PAD_H);
  const cx = 48;
  const cy = 34;

  // Ground shadow
  drawPixelShadowEllipse(p, cx, cy + 12, 42, 15);

  // Outer carved stone octagon rim
  p.ellipse(
    cx,
    cy + 5,
    40,
    18,
    (x, y) => rampShade(MATERIAL_RAMPS.cobble, 0.32 - ((x - cx) / 40) * 0.2, x, y, true),
    MATERIAL_RAMPS.cobble.ink,
  );
  // Top platform dais
  p.ellipse(
    cx,
    cy,
    38,
    16,
    (x, y) => {
      const dist = Math.hypot((x - cx) / 38, (y - cy) / 16);
      const isTileGroove = ((Math.abs(x - cx) + Math.abs(y - cy) * 2) % 14 === 0) && dist < 0.85;
      if (isTileGroove) return MATERIAL_RAMPS.cobble.s1;
      return rampShade(MATERIAL_RAMPS.marble, 0.56 - ((x - cx) / 38) * 0.22 - ((y - cy) / 16) * 0.28, x, y, true);
    },
    MATERIAL_RAMPS.cobble.ink,
  );
  // Inner recessed circle rune ring
  p.ellipse(cx, cy, 24, 10, MATERIAL_RAMPS.cobble.base, MATERIAL_RAMPS.cobble.s2);
  p.ellipse(cx, cy, 17, 7, MATERIAL_RAMPS.cobble.h1);

  // Gold corner stud bolts & moss tufts
  for (const [bx, by] of [[cx - 28, cy], [cx + 28, cy], [cx, cy - 11], [cx, cy + 11]] as const) {
    p.rect(bx - 1, by - 1, 3, 3, MATERIAL_RAMPS.gold.h1);
  }
  p.rect(cx - 33, cy + 7, 5, 3, MATERIAL_RAMPS.foliage.base);
  p.rect(cx + 27, cy + 8, 5, 3, MATERIAL_RAMPS.foliage.s1);

  const canvas = p.toCanvas(1);
  padCache = canvas;
  return canvas;
}

interface BiomePixelPalette {
  groundRamp: PixelRamp;
  roadRamp: PixelRamp;
  streamRamp: PixelRamp;
  foamCol: string;
  flowerA: string;
  flowerB: string;
  isLava?: boolean;
}

const BIOME_PIXEL_PALETTES: Record<ModularBiomeId, BiomePixelPalette> = {
  meadow: {
    groundRamp: { ink: '#172E14', s2: '#2D591D', s1: '#3E7827', base: '#579E35', h1: '#7DC44D', h2: '#AEE36B' },
    roadRamp: { ink: '#2B1B10', s2: '#6B4828', s1: '#94673B', base: '#BD8B54', h1: '#DEC07D', h2: '#F5DFAD' },
    streamRamp: MATERIAL_RAMPS.sapphire,
    foamCol: '#E6FCFF',
    flowerA: '#FFF380',
    flowerB: '#FF9ECB',
  },
  blossom: {
    groundRamp: { ink: '#1E2E19', s2: '#3B6631', s1: '#528740', base: '#6BA850', h1: '#92CC6B', h2: '#C7EB98' },
    roadRamp: { ink: '#33201E', s2: '#784E45', s1: '#A16F5E', base: '#C9957B', h1: '#EBC4AD', h2: '#FFF0E6' },
    streamRamp: MATERIAL_RAMPS.sapphire,
    foamCol: '#FFF0FA',
    flowerA: '#FFB3D9',
    flowerB: '#FFE6F2',
  },
  autumn: {
    groundRamp: { ink: '#291B0C', s2: '#593A14', s1: '#80571F', base: '#AB782C', h1: '#D49E44', h2: '#F2C96D' },
    roadRamp: { ink: '#29170D', s2: '#5C371C', s1: '#82522B', base: '#AD7442', h1: '#D49C66', h2: '#F0C799' },
    streamRamp: MATERIAL_RAMPS.sapphire,
    foamCol: '#E0F7FF',
    flowerA: '#FF7D24',
    flowerB: '#FFE066',
  },
  desert: {
    groundRamp: { ink: '#36210B', s2: '#87571C', s1: '#B37B2B', base: '#DBA342', h1: '#F5CA6E', h2: '#FFF0AD' },
    roadRamp: MATERIAL_RAMPS.marble,
    streamRamp: MATERIAL_RAMPS.cyanGlow,
    foamCol: '#F0FFFF',
    flowerA: '#FFCE47',
    flowerB: '#FF8C42',
  },
  snow: {
    groundRamp: { ink: '#1F2D42', s2: '#5F7B99', s1: '#84A2BF', base: '#B0CCE3', h1: '#DCEEFF', h2: '#FFFFFF' },
    roadRamp: MATERIAL_RAMPS.cobble,
    streamRamp: MATERIAL_RAMPS.sapphire,
    foamCol: '#FFFFFF',
    flowerA: '#A6EBFF',
    flowerB: '#FFFFFF',
  },
  swamp: {
    groundRamp: { ink: '#132116', s2: '#233D22', s1: '#33572B', base: '#4A7538', h1: '#6B9949', h2: '#9AC466' },
    roadRamp: { ink: '#241E15', s2: '#4F4432', s1: '#706348', base: '#968663', h1: '#B8A880', h2: '#DBCEAC' },
    streamRamp: MATERIAL_RAMPS.emerald,
    foamCol: '#C7FFF0',
    flowerA: '#BAFF66',
    flowerB: '#D99EFF',
  },
  volcanic: {
    groundRamp: { ink: '#140B10', s2: '#26141D', s1: '#3B202C', base: '#54313E', h1: '#734857', h2: '#996A78' },
    roadRamp: MATERIAL_RAMPS.obsidian,
    streamRamp: MATERIAL_RAMPS.crimson,
    foamCol: '#FFF080',
    flowerA: '#FF6B24',
    flowerB: '#FFE066',
    isLava: true,
  },
};

function distToSegmentsSq(px: number, py: number, pts: readonly Point2D[]): number {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i].x;
    const ay = pts[i].y;
    const bx = pts[i + 1].x;
    const by = pts[i + 1].y;
    const vx = bx - ax;
    const vy = by - ay;
    const lenSq = vx * vx + vy * vy;
    const t = lenSq > 0 ? Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq)) : 0;
    const dx = px - (ax + vx * t);
    const dy = py - (ay + vy * t);
    const d = dx * dx + dy * dy;
    if (d < best) best = d;
  }
  return best;
}

/**
 * Crisp 500×280 Pixel-Art Terrain Renderer (1 pixel = 2×2 battlefield units).
 * Renders sunlit Bayer-dithered hills, stepped pixel streams, cobble/earth roads with ink curbs,
 * clearing pads around tower slots, grass blades, pebbles, and wildflowers.
 */
export function renderHiResPixelTerrain500x280(map: ModularMapData): HTMLCanvasElement {
  const pal = BIOME_PIXEL_PALETTES[map.biome.id] ?? BIOME_PIXEL_PALETTES.meadow;
  const p = new HiResPixelBuffer(HIRES_TERRAIN_W, HIRES_TERRAIN_H);
  const rand = makeRand(map.stage * 917 + 13);

  const scalePts = (pts: readonly Point2D[]): Point2D[] =>
    pts.map((pt) => ({ x: pt.x * 0.5, y: pt.y * 0.5 }));

  const roadPaths: Point2D[][] = [];
  if (map.lowerLane && map.lowerLane.length > 1) roadPaths.push(scalePts(map.lowerLane));
  if (map.upperLane && map.upperLane.length > 1) roadPaths.push(scalePts(map.upperLane));

  const streamPts = map.streamPoints && map.streamPoints.length >= 2 ? scalePts(map.streamPoints) : null;
  const roadR = (map.roadWidth ?? 78) * 0.25;
  const streamR = Math.max(40, map.streamWidth ?? 54) * 0.25;

  const roadRSq = roadR * roadR;
  const curbRSq = (roadR + 2.5) * (roadR + 2.5);
  const aoRSq = (roadR + 5) * (roadR + 5);
  const streamRSq = streamR * streamR;
  const bankRSq = (streamR + 2.8) * (streamR + 2.8);

  const gCols = [pal.groundRamp.s2, pal.groundRamp.s1, pal.groundRamp.base, pal.groundRamp.h1, pal.groundRamp.h2];
  const rCols = [pal.roadRamp.s2, pal.roadRamp.s1, pal.roadRamp.base, pal.roadRamp.h1, pal.roadRamp.h2];
  const sCols = [pal.streamRamp.s2, pal.streamRamp.s1, pal.streamRamp.base, pal.streamRamp.h1, pal.streamRamp.h2];
  const roadInk = pal.roadRamp.ink;
  const streamInk = pal.streamRamp.ink;

  // Fast direct-grid pixel terrain fill (works natively in both real browser ImageData & Node mock!)
  const grid = p.grid;
  for (let y = 0; y < HIRES_TERRAIN_H; y++) {
    const row = grid[y];
    const sunBase = 0.56 + Math.sin(y * 0.032) * 0.08;
    for (let x = 0; x < HIRES_TERRAIN_W; x++) {
      let minRoadSq = Infinity;
      for (let i = 0; i < roadPaths.length; i++) {
        const d = distToSegmentsSq(x, y, roadPaths[i]);
        if (d < minRoadSq) minRoadSq = d;
      }

      if (minRoadSq <= curbRSq) {
        if (minRoadSq > roadRSq) {
          row[x] = roadInk;
        } else {
          const t = 1 - Math.sqrt(minRoadSq) / Math.max(1, roadR);
          const cobble =
            (((Math.floor(x / 6) + Math.floor(y / 4)) & 1) === 0 ? 0.08 : -0.06) +
            ((x * 7 + y * 13) % 5 === 0 ? -0.05 : 0);
          const v = Math.max(0, Math.min(1, 0.36 + t * 0.44 + cobble));
          const scaled = v * 4;
          const lo = Math.min(3, Math.floor(scaled));
          const bayer = ((x & 3) + ((y & 3) << 2)) * 0.055;
          row[x] = (scaled - lo) > bayer ? rCols[lo + 1] : rCols[lo];
        }
        continue;
      }

      if (streamPts) {
        const dStreamSq = distToSegmentsSq(x, y, streamPts);
        if (dStreamSq <= bankRSq) {
          if (dStreamSq > streamRSq) {
            row[x] = streamInk;
          } else {
            const t = 1 - Math.sqrt(dStreamSq) / Math.max(1, streamR);
            const ripple = Math.sin(x * 0.25 + y * 0.15) * 0.08;
            const v = Math.max(0, Math.min(1, (pal.isLava ? 0.45 : 0.3) + t * 0.52 + ripple));
            const scaled = v * 4;
            const lo = Math.min(3, Math.floor(scaled));
            const bayer = ((x & 3) + ((y & 3) << 2)) * 0.055;
            row[x] = (scaled - lo) > bayer ? sCols[lo + 1] : sCols[lo];
          }
          continue;
        }
      }

      const hill =
        Math.sin(x * 0.025 + map.stage * 0.7) * 0.14 +
        Math.cos(y * 0.036 - map.stage * 0.4) * 0.11 +
        Math.sin((x + y) * 0.018) * 0.08;
      const aoPenalty = minRoadSq <= aoRSq ? -0.18 : 0;
      const grain = (((x * 17) ^ (y * 31)) & 7) * 0.02 - 0.07;
      const vig = Math.hypot((x - 250) / 250, (y - 140) / 140) > 0.92 ? -0.16 : 0;
      const v = Math.max(0, Math.min(1, sunBase + hill + aoPenalty + grain + vig));
      const scaled = v * 4;
      const lo = Math.min(3, Math.floor(scaled));
      const bayer = ((x & 3) + ((y & 3) << 2)) * 0.058;
      row[x] = (scaled - lo) > bayer ? gCols[lo + 1] : gCols[lo];
    }
  }

  // Crisp pixel grass blades & biome wildflowers outside roads/streams
  for (let i = 0; i < 160; i++) {
    const gx = Math.floor(10 + rand() * (HIRES_TERRAIN_W - 20));
    const gy = Math.floor(10 + rand() * (HIRES_TERRAIN_H - 20));
    let blocked = false;
    for (const rp of roadPaths) {
      if (distToSegmentsSq(gx, gy, rp) < (roadR + 7) * (roadR + 7)) {
        blocked = true;
        break;
      }
    }
    if (!blocked && streamPts && distToSegmentsSq(gx, gy, streamPts) < (streamR + 7) * (streamR + 7)) {
      blocked = true;
    }
    if (blocked) continue;

    if (i % 3 === 0) {
      p.px(gx, gy, pal.groundRamp.s2);
      p.px(gx - 1, gy - 1, pal.groundRamp.h1);
      p.px(gx + 1, gy - 1, pal.groundRamp.h2);
    } else if (i % 4 === 0) {
      const col = rand() < 0.55 ? pal.flowerA : pal.flowerB;
      p.px(gx - 1, gy, col);
      p.px(gx + 1, gy, col);
      p.px(gx, gy - 1, col);
      p.px(gx, gy + 1, col);
      p.px(gx, gy, pal.isLava ? '#FFFFFF' : '#FFBE2E');
    } else {
      p.rect(gx, gy, 2, 1, pal.groundRamp.s1);
    }
  }

  return p.toCanvas(1);
}

/**
 * Pure Code-Drawn Twilight Winter Fortress Lobby Backdrop (480×270 crisp integer pixels).
 * Features twinkling starry sky, moonlit alpine peaks, snow-dusted pine forest, and glowing royal citadel.
 */
export function getHiResLobbyBackdropUrl(): string {
  if (lobbyBgDataUrl) return lobbyBgDataUrl;
  if (typeof document === 'undefined') return '';

  const W = 480;
  const H = 270;
  const p = new HiResPixelBuffer(W, H);
  const skyBands = ['#101829', '#16223B', '#1D2F52', '#28416E', '#36588A', '#4A75AB'];

  // Bayer-dithered winter twilight sky
  for (let y = 0; y < 185; y++) {
    const v = (y / 185) * (skyBands.length - 1);
    const lo = Math.min(skyBands.length - 2, Math.floor(v));
    const frac = v - lo;
    for (let x = 0; x < W; x++) {
      p.px(x, y, bayerPick(x, y, frac, skyBands[lo], skyBands[lo + 1]));
    }
  }

  // Pixel Moon & Stars
  const rand = makeRand(202607);
  for (let i = 0; i < 65; i++) {
    const sx = Math.floor(rand() * W);
    const sy = Math.floor(rand() * 130);
    p.px(sx, sy, i % 5 === 0 ? '#FFF6B8' : '#CFE6FF');
    if (i % 13 === 0) drawPixelSparkle(p, sx, sy, 2, '#FFF9D6');
  }
  p.circle(392, 46, 17, '#FFF4C4', '#85A6D1');
  p.circle(388, 43, 12, '#FFFCE6');

  // Distant Moonlit Mountain Range
  for (let x = 0; x < W; x++) {
    const peak = Math.round(
      118 - Math.abs(Math.sin(x * 0.014 + 0.6)) * 48 - Math.sin(x * 0.032) * 14,
    );
    for (let y = peak; y < 210; y++) {
      const snowCap = y < peak + 16 + Math.round(Math.sin(x * 0.09) * 4);
      const shadeSide = (x + Math.floor(x / 35) * 9) % 70 > 35;
      p.px(
        x,
        y,
        snowCap
          ? shadeSide
            ? '#B8D4EB'
            : '#F0F7FF'
          : shadeSide
            ? '#2A3E5C'
            : '#3D577A',
      );
    }
  }

  // Midground Snow Pine Forest & Hills
  for (let x = 0; x < W; x++) {
    const hillY = 176 + Math.round(Math.sin(x * 0.02) * 8);
    for (let y = hillY; y < H; y++) {
      p.px(x, y, y < hillY + 12 ? '#D9EBFA' : y < 225 ? '#9AB8D6' : '#6A88A8');
    }
  }
  for (let tx = 10; tx < W; tx += 18) {
    const th = 20 + ((tx * 17) % 14);
    const by = 186 + ((tx * 11) % 14);
    p.poly(
      [[tx, by - th], [tx + 11, by], [tx - 11, by]],
      (x, y) => (y < by - th * 0.45 ? '#E8F4FF' : x < tx ? '#2D594B' : '#1E3D38'),
      '#132229',
    );
  }

  // Silhouetted Royal Winter Fortress Keep on Left & Right Flanking Horizon
  const drawKeep = (kx: number, ky: number, scaleH: number) => {
    p.isoPrism(kx, ky, 22, 7, scaleH, MATERIAL_RAMPS.cobble, { brickRows: 5 });
    p.poly(
      [[kx, ky - scaleH - 22], [kx + 20, ky - scaleH + 2], [kx - 20, ky - scaleH + 2]],
      (x, y) => (y < ky - scaleH - 8 ? '#EFF7FF' : rampShade(MATERIAL_RAMPS.slate, 0.54 - ((x - kx) / 20) * 0.3, x, y)),
      MATERIAL_RAMPS.slate.ink,
    );
    p.bevelRect(kx - 5, ky - Math.round(scaleH * 0.58), 5, 8, '#FFD04D', '#FFF9C4', '#C47616', PIXEL_INK);
    p.bevelRect(kx + 4, ky - Math.round(scaleH * 0.58), 5, 8, '#FFD04D', '#FFF9C4', '#C47616', PIXEL_INK);
  };
  drawKeep(68, 198, 48);
  drawKeep(416, 192, 56);

  const canvas = p.toCanvas(1);
  lobbyBgDataUrl = canvas.toDataURL('image/png');
  return lobbyBgDataUrl;
}
