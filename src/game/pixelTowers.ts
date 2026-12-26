/**
 * Ultra-detailed strictly aligned Common (Phổ biến) medieval pixel-art tower sprite sheets.
 *
 * Upgraded architecture:
 * - Native uniform square pixel grid per frame: 40x48 pixels
 * - Split layers so the tower structure NEVER mirrors backwards when an enemy walks past:
 *     1. `base` (4 ambient flag / rune frames) — fixed upright masonry & timber platform
 *     2. `char` (50 frames per defender, matching the exact 15 / 15 / 15 / 5 standard):
 *          - idle:   15 frames (breathing, blink, subtle weapon/crystal sway)
 *          - walk:   15 frames (lookout patrol shift across the deck)
 *          - attack: 15 frames (smooth raise -> draw/prime -> peak hold -> fire/blast -> recoil -> settle)
 *          - die:     5 frames (recoil, slump, flatten, shards, fade specks)
 * - Identical tower base footing row (y = 45), uniform square pixels, warm dark ink outline (#251b18),
 *   zero mixels, zero anti-aliasing, zero blur, zero smooth gradients, zero baked shadow.
 */

import {
  ANIM_FRAME_COUNTS,
  renderPixelGridToDataUrl,
  type SpriteAnimState,
} from './pixelSprites';
import type { TowerTypeId } from './towerData';

export const PIXEL_TOWER_WIDTH = 40;
export const PIXEL_TOWER_HEIGHT = 48;
export const PIXEL_TOWER_FOOT_ROW = 45;
export const PIXEL_TOWER_ATTACK_FRAMES = ANIM_FRAME_COUNTS.attack; // 15
export const PIXEL_TOWER_RELEASE_FRAME = 9; // peak fire/release frame inside 0..14

export interface PixelTowerSpec {
  id: TowerTypeId;
  label: string;
  width: number;
  height: number;
  fps: number;
  palette: Record<string, string>;
  baseFrames: string[][];
  charAnims: Record<SpriteAnimState, string[][]>;
  /** Full composite 15-frame attack sheet (base + character) for UI previews & thumbnails */
  frames: string[][];
}

/** Tiny deterministic integer pixel canvas guaranteeing exact 40x48 uniform grids */
class PixelGrid {
  readonly w: number;
  readonly h: number;
  readonly buf: string[][];

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.buf = Array.from({ length: h }, () => Array.from({ length: w }, () => '.'));
  }

  px(x: number, y: number, ch: string) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= this.w || iy < 0 || iy >= this.h) return;
    this.buf[iy][ix] = ch;
  }

  get(x: number, y: number): string {
    if (x < 0 || x >= this.w || y < 0 || y >= this.h) return '.';
    return this.buf[y][x];
  }

  rect(x: number, y: number, w: number, h: number, ch: string) {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) this.px(x + dx, y + dy, ch);
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, ch: string) {
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    let cx = x0;
    let cy = y0;
    while (true) {
      this.px(cx, cy, ch);
      if (cx === x1 && cy === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        cx += sx;
      }
      if (e2 < dx) {
        err += dx;
        cy += sy;
      }
    }
  }

  /** Blit another grid on top (used for composite preview sheets) */
  overlay(other: readonly string[]) {
    for (let y = 0; y < this.h; y++) {
      const row = other[y];
      if (!row) continue;
      for (let x = 0; x < this.w; x++) {
        const ch = row[x];
        if (ch !== '.' && ch !== ' ') this.px(x, y, ch);
      }
    }
  }

  /** Applies crisp 4-neighbor outer pixel ink outline without overwriting existing pixels */
  outline(ch = 'k') {
    const hits: Array<[number, number]> = [];
    for (let y = 1; y < this.h - 1; y++) {
      for (let x = 1; x < this.w - 1; x++) {
        if (this.buf[y][x] !== '.') continue;
        if (
          this.buf[y - 1][x] !== '.' ||
          this.buf[y + 1][x] !== '.' ||
          this.buf[y][x - 1] !== '.' ||
          this.buf[y][x + 1] !== '.'
        ) {
          hits.push([x, y]);
        }
      }
    }
    for (const [x, y] of hits) this.buf[y][x] = ch;
  }

  toRows(): string[] {
    return this.buf.map((r) => r.join(''));
  }
}

function compositeGrid(base: readonly string[], char: readonly string[], w: number, h: number): string[] {
  const g = new PixelGrid(w, h);
  g.overlay(base);
  g.overlay(char);
  return g.toRows();
}

const ARCHER_PALETTE: Record<string, string> = {
  k: '#251b18',
  H: '#e6e2d4',
  S: '#c4bfb2',
  s: '#949085',
  z: '#615e57',
  v: '#42403c',
  L: '#e0ab6e',
  W: '#bf8549',
  w: '#915e32',
  u: '#5e391c',
  m: '#6a9c4d',
  M: '#446e34',
  i: '#707a85',
  I: '#424952',
  G: '#7cc26f',
  g: '#488c4b',
  d: '#2c5c32',
  f: '#f5cfa6',
  F: '#d9a477',
  e: '#1f1614',
  R: '#e05850',
  r: '#b03430',
  n: '#7a1f1c',
  b: '#efe4c8',
  y: '#f2c852',
  q: '#d4f56b',
  h: '#fff9e6',
};

const CANNON_PALETTE: Record<string, string> = {
  k: '#251b18',
  H: '#e8e5da',
  S: '#c4c2b8',
  s: '#91928c',
  z: '#5e615f',
  v: '#3c3f40',
  w: '#966335',
  W: '#c79156',
  u: '#59361a',
  L: '#b8c4d1',
  M: '#828e9c',
  m: '#535c68',
  i: '#323840',
  C: '#d46250',
  c: '#9c3c30',
  d: '#66241d',
  f: '#f5cfa6',
  F: '#d9a477',
  e: '#1f1614',
  Y: '#ffe07d',
  y: '#d99e2e',
  o: '#f2782e',
  q: '#ffdf6b',
  h: '#fff9e6',
  P: '#e6e2d8',
  p: '#b8b4aa',
};

const MAGE_PALETTE: Record<string, string> = {
  k: '#251b18',
  H: '#f5f2e8',
  S: '#dcd9ce',
  s: '#aba9a0',
  z: '#747470',
  v: '#212747',
  x: '#354075',
  B: '#859be8',
  b: '#4d61b8',
  n: '#2d3978',
  f: '#f5cfa6',
  F: '#d9a477',
  e: '#1f1614',
  w: '#8c5a30',
  W: '#c28c52',
  u: '#59361a',
  Y: '#ffe27a',
  y: '#d9a22e',
  C: '#91ecff',
  c: '#3ab8e8',
  a: '#1e74ab',
  h: '#f5feff',
};

// ---------------- 1. ARCHER WATCHTOWER BASE (4 ambient flag frames, NEVER flipped!) ----------------
function buildArcherBase(flagPhase: 0 | 1 | 2 | 3): string[] {
  const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);

  // Locked masonry cobblestone base (y=36..44, outline row 45)
  g.rect(9, 36, 22, 9, 's');
  g.rect(9, 36, 22, 2, 'S');
  g.rect(9, 36, 16, 1, 'H');
  g.rect(9, 43, 22, 2, 'z');
  g.rect(26, 36, 5, 9, 'z');
  g.line(9, 39, 30, 39, 'z');
  g.line(9, 42, 30, 42, 'v');
  for (const bx of [14, 21, 27]) g.line(bx, 36, bx, 38, 'z');
  for (const bx of [11, 18, 24]) g.line(bx, 40, bx, 41, 'v');
  for (const bx of [15, 22]) g.line(bx, 43, bx, 44, 'v');
  g.rect(10, 37, 3, 2, 'S');
  g.rect(15, 37, 5, 2, 'S');
  g.rect(12, 40, 5, 2, 'S');
  g.rect(9, 42, 3, 2, 'm');
  g.px(10, 44, 'M');
  g.px(29, 43, 'm');
  g.px(30, 44, 'M');
  g.rect(9, 44, 22, 1, 'v');

  // Timber scaffold
  g.rect(13, 25, 14, 11, 'u');
  g.line(12, 35, 26, 24, 'w');
  g.line(13, 35, 27, 24, 'W');
  g.line(27, 35, 13, 24, 'w');
  g.line(26, 35, 12, 24, 'u');
  g.line(18, 24, 18, 35, 'L');
  g.line(21, 24, 21, 35, 'W');
  for (const ry of [26, 29, 32, 34]) g.rect(18, ry, 4, 1, 'w');
  g.rect(10, 24, 3, 12, 'w');
  g.rect(10, 24, 1, 12, 'L');
  g.rect(12, 24, 1, 12, 'u');
  g.rect(27, 24, 3, 12, 'w');
  g.rect(27, 24, 1, 12, 'W');
  g.rect(29, 24, 1, 12, 'u');
  g.rect(10, 34, 3, 2, 'i');
  g.px(11, 34, 'I');
  g.rect(27, 34, 3, 2, 'i');
  g.px(28, 34, 'I');
  g.rect(10, 25, 3, 2, 'i');
  g.rect(27, 25, 3, 2, 'i');

  // Crenellated timber deck
  g.rect(7, 21, 26, 3, 'w');
  g.rect(7, 20, 26, 1, 'L');
  g.rect(7, 23, 26, 1, 'u');
  for (const px of [11, 15, 19, 23, 27, 31]) g.line(px, 21, px, 23, 'u');
  g.rect(7, 19, 3, 4, 'W');
  g.px(7, 19, 'L');
  g.rect(30, 19, 3, 4, 'w');
  g.px(30, 19, 'L');
  g.rect(13, 19, 2, 1, 'W');
  g.rect(19, 19, 2, 1, 'W');
  g.rect(25, 19, 2, 1, 'W');

  // Waving crimson pennant flag on left pole
  g.line(7, 3, 7, 19, 'u');
  g.px(7, 2, 'y');
  if (flagPhase === 0) {
    g.rect(8, 3, 6, 4, 'r');
    g.rect(8, 3, 5, 1, 'R');
    g.rect(8, 6, 4, 1, 'n');
    g.rect(14, 3, 2, 2, 'R');
    g.px(15, 6, 'n');
    g.px(14, 5, 'r');
  } else if (flagPhase === 1) {
    g.rect(8, 4, 6, 4, 'r');
    g.rect(8, 4, 5, 1, 'R');
    g.rect(8, 7, 5, 1, 'n');
    g.px(14, 5, 'R');
    g.px(15, 6, 'r');
    g.px(14, 7, 'n');
  } else if (flagPhase === 2) {
    g.rect(8, 3, 5, 4, 'R');
    g.rect(8, 5, 5, 2, 'r');
    g.rect(13, 4, 3, 2, 'r');
    g.px(16, 4, 'R');
    g.px(16, 6, 'n');
  } else {
    g.rect(8, 3, 6, 4, 'r');
    g.rect(8, 3, 4, 1, 'R');
    g.rect(8, 6, 6, 1, 'n');
    g.px(14, 4, 'R');
    g.px(15, 5, 'r');
  }

  g.outline('k');
  return g.toRows();
}

/** Shared helper drawing the hooded forest ranger centered on the deck (facing RIGHT) */
function drawArcherBody(
  g: PixelGrid,
  shiftX: number,
  bobY: number,
  legStep: number,
  blink: boolean,
  bowDraw: number, // 0..5 pixels back
  bowRaiseY: number, // -2..1
  arrowNocked: boolean,
  releaseFlash: number, // 0=none, 1=core burst, 2=dissipating sparks, 3=rebound
  stringVibX = 0,
) {
  const rx = shiftX;
  // Quiver + feathered arrows on back
  g.rect(14 + rx, 12 + bobY, 3, 6, 'u');
  g.px(15 + rx, 12 + bobY, 'w');
  g.px(14 + rx, 10 + bobY, 'b');
  g.px(15 + rx, 11 + bobY, 'b');

  // Hood tail & animated boots
  g.rect(15 + rx, 11 + bobY, 2, 3, 'd');
  g.rect(17 + rx - legStep, 18 + bobY, 2, 2, 'u');
  g.rect(20 + rx + legStep, 18 + bobY, 2, 2, 'u');

  // Tunic & leather belt
  g.rect(16 + rx, 14 + bobY, 7, 5, 'g');
  g.rect(16 + rx, 14 + bobY, 2, 4, 'd');
  g.rect(18 + rx, 14 + bobY, 4, 2, 'G');
  g.rect(16 + rx, 17 + bobY, 7, 1, 'u');
  g.px(20 + rx, 17 + bobY, 'y');

  // Head & expressive eyes
  g.rect(17 + rx, 9 + bobY, 6, 5, 'f');
  g.rect(17 + rx, 13 + bobY, 2, 1, 'F');
  if (blink) {
    g.px(20 + rx, 11 + bobY, 'F');
    g.px(22 + rx, 11 + bobY, 'F');
  } else {
    g.px(20 + rx, 11 + bobY, 'e');
    g.px(22 + rx, 11 + bobY, 'e');
  }

  // Hood cap & highlight
  g.rect(16 + rx, 6 + bobY, 7, 3, 'g');
  g.rect(17 + rx, 5 + bobY, 5, 1, 'G');
  g.rect(16 + rx, 7 + bobY, 2, 2, 'd');
  g.px(22 + rx, 8 + bobY, 'g');
  g.rect(18 + rx, 6 + bobY, 4, 1, 'G');

  // Wooden recurve bow + progressive string pull + arrow
  const tipFlex = Math.floor(bowDraw / 2);
  const bx = 24 + rx;
  const by = 14 + bobY + bowRaiseY;
  const frontX = bx + 2 + (bowDraw > 2 ? 1 : 0);
  const strX = bx - bowDraw + stringVibX;

  g.line(bx, by - 4 + (tipFlex > 1 ? 1 : 0), frontX, by - 1, bowDraw >= 4 ? 'L' : 'W');
  g.line(frontX, by, bx, by + 4 - (tipFlex > 1 ? 1 : 0), 'w');
  g.line(bx, by - 4 + (tipFlex > 1 ? 1 : 0), strX, by, 'b');
  g.line(strX, by, bx, by + 4 - (tipFlex > 1 ? 1 : 0), 'b');

  if (arrowNocked) {
    const tipX = Math.min(35, strX + 10);
    g.line(strX, by, tipX, by, bowDraw >= 4 ? 'L' : 'u');
    g.px(tipX, by, bowDraw >= 4 ? 'h' : 'H');
    g.px(strX, by - 1, 'b');
    if (bowDraw >= 4) {
      g.px(tipX - 1, by - 1, 'q');
      g.px(tipX - 1, by + 1, 'y');
    }
    if (bowDraw === 5) {
      g.px(tipX + 1, by, 'h');
      g.px(tipX, by - 1, 'q');
    }
  }
  g.px(frontX - 1, by, 'f'); // bow hand

  // Pulling rear hand during draw
  if (bowDraw > 0) {
    g.px(strX + 1, by, 'f');
  }

  // Crisp pixel release flash on firing frames
  if (releaseFlash === 1) {
    g.line(frontX + 2, by, Math.min(38, frontX + 10), by, 'q');
    g.rect(Math.min(35, frontX + 4), by - 1, 3, 3, 'h');
    g.px(frontX + 3, by - 2, 'y');
    g.px(Math.min(37, frontX + 7), by - 2, 'q');
    g.px(frontX + 3, by + 2, 'y');
    g.px(Math.min(37, frontX + 7), by + 2, 'q');
  } else if (releaseFlash === 2) {
    g.px(Math.min(37, frontX + 6), by - 2, 'q');
    g.px(Math.min(38, frontX + 8), by, 'h');
    g.px(Math.min(37, frontX + 6), by + 2, 'y');
    g.px(frontX + 4, by, 'q');
  } else if (releaseFlash === 3) {
    g.px(Math.min(36, frontX + 5), by - 1, 'y');
    g.px(Math.min(36, frontX + 5), by + 1, 'y');
  }
}

function buildArcherCharAnims(): Record<SpriteAnimState, string[][]> {
  const idleBob = [0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0];
  const idle = Array.from({ length: 15 }, (_, f) => {
    const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);
    const blink = f === 10 || f === 11;
    const raise = f >= 4 && f <= 8 ? 0 : 0;
    drawArcherBody(g, 0, idleBob[f], 0, blink, f >= 5 && f <= 7 ? 0 : 0, raise, false, 0);
    g.outline('k');
    return g.toRows();
  });

  const walkShift = [-2, -2, -1, 0, 1, 2, 2, 2, 1, 0, -1, -2, -2, -1, 0];
  const walkStep = [0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 0];
  const walk = Array.from({ length: 15 }, (_, f) => {
    const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);
    drawArcherBody(g, walkShift[f], f % 3 === 1 ? -1 : 0, walkStep[f], false, 0, 0, true, 0);
    g.outline('k');
    return g.toRows();
  });

  // 15-frame cinematic Archer attack:
  // 0..1 raise bow, 2..3 nock arrow, 4..8 smooth pull 1->5, 9 full charge peak,
  // 10 RELEASE burst!, 11 recoil + fading flash, 12 string rebound, 13..14 settle
  const attack = Array.from({ length: 15 }, (_, f) => {
    const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);
    let rx = 0;
    let bobY = 0;
    let draw = 0;
    let raise = 0;
    let nocked = false;
    let flash = 0;
    let vib = 0;

    if (f === 0) { raise = 1; nocked = false; }
    else if (f === 1) { raise = 0; nocked = false; }
    else if (f === 2) { raise = -1; nocked = true; draw = 0; }
    else if (f === 3) { raise = 0; nocked = true; draw = 1; }
    else if (f === 4) { nocked = true; draw = 2; }
    else if (f === 5) { nocked = true; draw = 3; }
    else if (f === 6) { nocked = true; draw = 4; }
    else if (f === 7) { rx = -1; nocked = true; draw = 4; }
    else if (f === 8) { rx = -1; nocked = true; draw = 5; }
    else if (f === 9) { rx = -1; nocked = true; draw = 5; } // Peak charge hold
    else if (f === 10) { rx = -2; nocked = false; draw = 0; flash = 1; vib = 2; } // RELEASE!
    else if (f === 11) { rx = -1; bobY = 1; nocked = false; flash = 2; vib = -2; } // Recoil
    else if (f === 12) { rx = 0; nocked = false; flash = 3; vib = 1; } // String rebound
    else if (f === 13) { raise = 1; nocked = false; vib = -1; }
    else { raise = 0; nocked = false; }

    drawArcherBody(g, rx, bobY, 0, f === 10, draw, raise, nocked, flash, vib);
    g.outline('k');
    return g.toRows();
  });

  const die = Array.from({ length: 5 }, (_, f) => {
    const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);
    if (f === 0) drawArcherBody(g, -2, -1, 0, true, 0, 1, false, 0);
    else if (f === 1) drawArcherBody(g, -1, 2, 0, true, 0, 2, false, 0);
    else if (f === 2) { g.rect(14, 16, 12, 4, 'g'); g.rect(15, 14, 8, 3, 'd'); g.px(19, 15, 'f'); }
    else if (f === 3) { g.rect(16, 17, 7, 2, 'd'); g.px(14, 14, 'q'); g.px(23, 13, 'y'); }
    else { g.px(17, 16, 'g'); g.px(21, 14, 'y'); }
    g.outline('k');
    return g.toRows();
  });

  return { idle, walk, attack, die };
}

// ---------------- 2. CANNON BASTION BASE (4 subtle ember frames, NEVER flipped!) ----------------
function buildCannonBase(phase: 0 | 1 | 2 | 3): string[] {
  const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);

  g.rect(7, 38, 26, 7, 's');
  g.rect(7, 38, 26, 1, 'H');
  g.rect(7, 43, 26, 2, 'z');
  g.rect(28, 38, 5, 7, 'z');
  g.rect(7, 44, 26, 1, 'v');

  g.rect(8, 25, 24, 13, 's');
  g.rect(8, 25, 14, 13, 'S');
  g.rect(9, 25, 7, 13, 'H');
  g.rect(26, 25, 6, 13, 'z');
  for (const ry of [28, 31, 34, 37, 41]) g.line(8, ry, 31, ry, 'z');
  for (const bx of [13, 20, 26]) g.line(bx, 25, bx, 27, 'z');
  for (const bx of [16, 23, 29]) g.line(bx, 29, bx, 30, 'z');
  for (const bx of [11, 18, 25]) g.line(bx, 35, bx, 36, 'z');
  for (const bx of [14, 26]) g.line(bx, 39, bx, 40, 'v');

  g.rect(7, 32, 26, 2, 'm');
  g.rect(7, 32, 18, 1, 'M');
  g.rect(7, 33, 26, 1, 'i');
  for (const rx of [9, 13, 17, 21, 25, 29]) g.px(rx, 32, 'L');

  // Arched oak bastion door
  g.rect(17, 37, 6, 7, 'w');
  g.rect(18, 36, 4, 1, 'w');
  g.rect(17, 37, 1, 7, 'u');
  g.rect(22, 37, 1, 7, 'u');
  g.line(19, 37, 19, 43, 'W');
  g.rect(17, 38, 3, 1, 'i');
  g.rect(17, 41, 3, 1, 'i');
  g.px(21, 40, 'y');
  g.rect(17, 43, 6, 1, 'u');

  g.rect(12, 27, 2, 4, 'v');
  g.rect(26, 27, 2, 4, 'v');
  if (phase === 1 || phase === 3) {
    g.px(12, 29, 'o');
    g.px(26, 29, 'o');
  }

  // Parapet crown & merlons
  g.rect(6, 22, 28, 3, 'S');
  g.rect(6, 21, 28, 1, 'H');
  g.rect(6, 24, 28, 1, 'z');
  g.rect(28, 22, 6, 3, 'z');
  for (const mx of [6, 14, 22, 29]) {
    g.rect(mx, 19, 5, 3, 'S');
    g.rect(mx, 19, 4, 1, 'H');
    g.px(mx + 4, 21, 'z');
  }

  g.outline('k');
  return g.toRows();
}

function drawCannonCrew(
  g: PixelGrid,
  gx: number,
  gy: number,
  blink: boolean,
  recoil: number,
  fuseLevel: number, // 0..3
  blastLevel: number, // 0..4
  smokeShift: number,
) {
  // Gunner tunic
  g.rect(10 + gx, 15 + gy, 7, 5, 'c');
  g.rect(10 + gx, 15 + gy, 5, 2, 'C');
  g.rect(10 + gx, 19 + gy, 7, 1, 'd');
  // Head
  g.rect(11 + gx, 11 + gy, 5, 4, 'f');
  g.px(11 + gx, 14 + gy, 'F');
  if (!blink) {
    g.px(13 + gx, 13 + gy, 'e');
    g.px(15 + gx, 13 + gy, 'e');
  }
  // Kettle helmet + brass goggle rim
  g.rect(9 + gx, 9 + gy, 9, 2, 'm');
  g.rect(10 + gx, 7 + gy, 7, 2, 'M');
  g.rect(11 + gx, 6 + gy, 5, 1, 'L');
  g.rect(10 + gx, 10 + gy, 7, 1, 'y');
  g.px(12 + gx, 10 + gy, 'Y');
  g.px(15 + gx, 10 + gy, 'Y');

  // Cast-iron cannon barrel + recoil slide
  const r = -recoil;
  g.rect(20 + r, 13, 12, 6, 'm');
  g.rect(20 + r, 12, 12, 2, 'M');
  g.rect(21 + r, 12, 8, 1, 'L');
  g.rect(20 + r, 17, 12, 2, 'i');
  g.rect(25 + r, 12, 2, 7, 'i');
  g.rect(31 + r, 11, 2, 9, 'y');
  g.rect(31 + r, 11, 1, 5, 'Y');
  g.rect(33 + r, 13, 1, 5, 'v');

  // Carriage & spoked wheel
  g.rect(20, 17, 8, 3, 'u');
  g.rect(21, 16, 5, 4, 'w');
  g.rect(22, 17, 3, 2, 'W');
  g.px(23, 18, 'y');

  // Fuse sparks
  if (fuseLevel === 1) {
    g.px(19 + r, 12, 'u');
    g.px(19 + r, 11, 'o');
  } else if (fuseLevel === 2) {
    g.px(19 + r, 12, 'u');
    g.px(19 + r, 10, 'o');
    g.px(20 + r, 9, 'Y');
  } else if (fuseLevel >= 3) {
    g.px(19 + r, 12, 'u');
    g.rect(18 + r, 9, 3, 3, 'o');
    g.px(19 + r, 10, 'q');
    g.px(19 + r, 8, 'Y');
    g.px(17 + r, 10, 'h');
  }

  // Huge multi-layer pixel blast + billowing smoke sequence
  if (blastLevel === 1) {
    g.rect(33 + r, 13, 3, 5, 'q');
    g.rect(33 + r, 14, 2, 3, 'h');
  } else if (blastLevel === 2) {
    g.rect(33, 12, 4, 7, 'o');
    g.rect(32, 13, 6, 5, 'q');
    g.rect(33, 14, 3, 3, 'h');
    g.px(37, 11, 'o');
    g.px(37, 19, 'o');
    g.rect(34, 8, 4, 3, 'p');
    g.rect(35, 7, 2, 2, 'P');
  } else if (blastLevel === 3) {
    g.rect(33, 11, 5, 8, 'o');
    g.rect(34, 13, 4, 4, 'q');
    g.px(35, 14, 'h');
    g.rect(33, 6 - smokeShift, 4, 3, 'p');
    g.rect(34, 5 - smokeShift, 3, 2, 'P');
    g.px(31, 8 - smokeShift, 'p');
  } else if (blastLevel === 4) {
    g.rect(32, 5 - smokeShift, 4, 3, 'p');
    g.px(34, 4 - smokeShift, 'P');
    g.px(36, 7 - smokeShift, 'p');
  }
}

function buildCannonCharAnims(): Record<SpriteAnimState, string[][]> {
  const idle = Array.from({ length: 15 }, (_, f) => {
    const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);
    const gy = f >= 4 && f <= 8 ? 1 : 0;
    const fuse = f % 6 < 3 ? 1 : 2;
    drawCannonCrew(g, 0, gy, f === 11, 0, fuse, 0, 0);
    g.outline('k');
    return g.toRows();
  });

  const walk = Array.from({ length: 15 }, (_, f) => {
    const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);
    const gx = Math.round(Math.sin((f / 15) * Math.PI * 2) * 1.5);
    const gy = f % 4 === 1 ? -1 : 0;
    drawCannonCrew(g, gx, gy, false, 0, 1, 0, 0);
    g.outline('k');
    return g.toRows();
  });

  // 15-frame Cannon attack:
  // 0..1 lean to light fuse, 2..5 fuse races, 6..8 brace + bright priming flare,
  // 9 BOOM recoil -3!, 10 peak blast + smoke, 11..12 barrel slide forward + smoke drifts, 13..14 recover
  const attack = Array.from({ length: 15 }, (_, f) => {
    const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);
    let gx = 0;
    let gy = 0;
    let recoil = 0;
    let fuse = 1;
    let blast = 0;
    let smoke = 0;

    if (f === 0) { gx = 1; fuse = 1; }
    else if (f === 1) { gx = 1; gy = 1; fuse = 2; }
    else if (f === 2) { fuse = 2; }
    else if (f === 3) { fuse = 3; }
    else if (f === 4) { gy = 1; fuse = 2; }
    else if (f === 5) { gy = 1; fuse = 3; }
    else if (f === 6) { gx = -1; gy = 1; fuse = 3; }
    else if (f === 7) { gx = -1; gy = 2; fuse = 3; }
    else if (f === 8) { gx = -1; gy = 2; fuse = 3; blast = 1; } // Flash ignite
    else if (f === 9) { gx = -1; gy = 2; recoil = 3; fuse = 0; blast = 2; } // BOOM!
    else if (f === 10) { gx = -1; gy = 1; recoil = 3; fuse = 0; blast = 3; smoke = 1; }
    else if (f === 11) { recoil = 2; fuse = 0; blast = 3; smoke = 2; }
    else if (f === 12) { recoil = 1; fuse = 0; blast = 4; smoke = 2; }
    else if (f === 13) { gy = 0; recoil = 0; fuse = 0; blast = 4; smoke = 3; }
    else { fuse = 1; blast = 0; }

    drawCannonCrew(g, gx, gy, f === 9 || f === 10, recoil, fuse, blast, smoke);
    g.outline('k');
    return g.toRows();
  });

  const die = Array.from({ length: 5 }, (_, f) => {
    const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);
    if (f === 0) drawCannonCrew(g, -2, -1, true, 2, 0, 1, 0);
    else if (f === 1) drawCannonCrew(g, -1, 2, true, 1, 0, 4, 1);
    else if (f === 2) { g.rect(12, 15, 16, 5, 'm'); g.rect(14, 13, 10, 2, 'c'); }
    else if (f === 3) { g.rect(14, 17, 11, 2, 'i'); g.px(16, 13, 'o'); g.px(24, 12, 'P'); }
    else { g.px(18, 16, 'm'); g.px(22, 13, 'P'); }
    g.outline('k');
    return g.toRows();
  });

  return { idle, walk, attack, die };
}

// ---------------- 3. MAGE SPIRE BASE (4 glowing rune phases, NEVER flipped!) ----------------
function buildMageBase(phase: 0 | 1 | 2 | 3): string[] {
  const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);

  g.rect(9, 38, 22, 7, 's');
  g.rect(9, 38, 22, 1, 'H');
  g.rect(9, 43, 22, 2, 'z');
  g.rect(26, 38, 5, 7, 'z');
  g.rect(9, 44, 22, 1, 'v');

  g.rect(11, 24, 18, 14, 'S');
  g.rect(11, 24, 7, 14, 'H');
  g.rect(24, 24, 5, 14, 'z');
  g.rect(12, 24, 16, 14, 'S');
  g.rect(12, 24, 5, 14, 'H');
  g.rect(23, 24, 5, 14, 's');
  g.rect(26, 24, 2, 14, 'z');
  for (const ry of [27, 31, 35, 39, 42]) g.line(11, ry, 28, ry, 's');
  for (const bx of [15, 24]) g.line(bx, 38, bx, 43, 'z');

  // Arched indigo arcane rune doorway
  g.rect(16, 29, 8, 9, 'v');
  g.rect(17, 27, 6, 2, 'v');
  g.rect(17, 29, 6, 8, 'x');
  const runeMain = phase === 2 ? 'h' : phase === 1 || phase === 3 ? 'C' : 'c';
  const runeSide = phase === 2 ? 'C' : 'a';
  g.line(19, 30, 20, 30, runeSide);
  g.line(19, 31, 20, 34, runeMain);
  g.px(18, 32, runeSide);
  g.px(21, 32, runeSide);
  g.px(20, 35, runeSide);

  // Ornate gold-trimmed cobalt balcony collar
  g.rect(8, 22, 24, 3, 'b');
  g.rect(8, 21, 24, 1, 'B');
  g.rect(8, 24, 24, 1, 'n');
  g.rect(27, 22, 5, 3, 'n');
  g.rect(9, 20, 22, 1, 'y');
  g.rect(11, 20, 10, 1, 'Y');
  g.px(19, 22, 'Y');
  g.px(20, 22, 'y');

  g.outline('k');
  return g.toRows();
}

function drawMageWizard(
  g: PixelGrid,
  shiftX: number,
  bobY: number,
  blink: boolean,
  staffRaise: number, // 0..3 up
  orbLevel: number, // 0=calm, 1=hover high, 2=orbiting, 3=charged, 4=CAST BURST, 5=dissipate
  orbitAngle: number,
) {
  const rx = shiftX;
  // Robe & gold sash
  g.rect(14 + rx, 14 + bobY, 9, 6, 'b');
  g.rect(14 + rx, 14 + bobY, 3, 5, 'B');
  g.rect(21 + rx, 14 + bobY, 2, 5, 'n');
  g.rect(14 + rx, 17 + bobY, 9, 1, 'y');
  g.px(19 + rx, 17 + bobY, 'Y');

  // Face
  g.rect(15 + rx, 10 + bobY, 7, 4, 'f');
  g.px(15 + rx, 13 + bobY, 'F');
  if (!blink) {
    g.px(18 + rx, 12 + bobY, 'e');
    g.px(20 + rx, 12 + bobY, 'e');
  }

  // Pointed wizard hat + gold band
  g.rect(12 + rx, 9 + bobY, 13, 2, 'n');
  g.rect(13 + rx, 9 + bobY, 10, 1, 'b');
  g.rect(15 + rx, 6 + bobY, 7, 3, 'b');
  g.rect(16 + rx, 4 + bobY, 5, 2, 'b');
  g.rect(17 + rx, 2 + bobY, 3, 2, 'B');
  g.px(18 + rx, 1 + bobY, 'B');
  g.rect(15 + rx, 8 + bobY, 7, 1, 'y');
  g.px(18 + rx, 6 + bobY, 'Y');

  // Oak arcane staff + floating faceted cyan crystal orb
  const sx = 28 + rx + (orbLevel === 4 ? 1 : 0);
  const sy = 9 - staffRaise;
  g.line(sx, sy, sx, Math.min(20, 20 - staffRaise + 1), 'w');
  g.line(sx, sy, sx, Math.min(16, sy + 7), 'W');
  g.px(sx, Math.min(20, 20 - staffRaise), 'u');
  g.px(sx - 1, sy, 'y');
  g.px(sx + 1, sy, 'y');

  const cy = sy - 3;
  if (orbLevel === 0) {
    g.rect(sx - 1, cy - 1, 3, 3, 'c');
    g.px(sx, cy - 2, 'C');
    g.px(sx, cy, 'h');
    g.px(sx, cy + 2, 'a');
  } else if (orbLevel === 1) {
    g.rect(sx - 1, cy - 2, 3, 3, 'c');
    g.px(sx, cy - 3, 'C');
    g.px(sx, cy - 1, 'h');
    g.px(sx + 2, cy - 1, 'C');
  } else if (orbLevel === 2) {
    g.rect(sx - 2, cy - 1, 5, 4, 'c');
    g.rect(sx - 1, cy - 1, 3, 3, 'C');
    g.px(sx, cy, 'h');
    const ox = Math.round(Math.cos(orbitAngle) * 4);
    const oy = Math.round(Math.sin(orbitAngle) * 3);
    g.px(sx + ox, cy + oy, 'h');
    g.px(sx - ox, cy - oy, 'C');
  } else if (orbLevel === 3) {
    g.rect(sx - 2, cy - 2, 5, 5, 'c');
    g.rect(sx - 1, cy - 1, 3, 3, 'C');
    g.px(sx, cy, 'h');
    g.px(sx, cy - 4, 'h');
    g.px(sx - 4, cy, 'C');
    g.px(sx + 4, cy, 'C');
    g.px(sx - 2, cy - 3, 'h');
    g.px(sx + 2, cy - 3, 'h');
  } else if (orbLevel === 4) {
    g.rect(sx - 1, cy - 3, 6, 6, 'c');
    g.rect(sx, cy - 2, 5, 4, 'C');
    g.rect(sx + 1, cy - 1, 3, 2, 'h');
    g.px(sx + 6, cy - 2, 'h');
    g.px(sx + 7, cy, 'C');
    g.px(sx + 6, cy + 2, 'h');
    g.px(sx + 2, cy - 4, 'C');
    g.px(sx + 2, cy + 4, 'C');
  } else {
    g.rect(sx, cy - 1, 4, 3, 'C');
    g.px(sx + 5, cy - 2, 'h');
    g.px(sx + 6, cy + 1, 'C');
    g.px(sx - 2, cy, 'a');
  }
}

function buildMageCharAnims(): Record<SpriteAnimState, string[][]> {
  const idle = Array.from({ length: 15 }, (_, f) => {
    const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);
    const bob = f >= 4 && f <= 9 ? 1 : 0;
    const orb = f >= 4 && f <= 9 ? 1 : 0;
    drawMageWizard(g, 0, bob, f === 12, 0, orb, (f / 15) * Math.PI * 2);
    g.outline('k');
    return g.toRows();
  });

  const walk = Array.from({ length: 15 }, (_, f) => {
    const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);
    const rx = Math.round(Math.sin((f / 15) * Math.PI * 2) * 1.5);
    drawMageWizard(g, rx, f % 3 === 1 ? -1 : 0, false, 0, 1, (f / 15) * Math.PI * 2);
    g.outline('k');
    return g.toRows();
  });

  // 15-frame Mage attack:
  // 0..2 raise staff, 3..6 orbiting cyan runes gather, 7..8 high-energy peak,
  // 9 CAST burst!, 10..11 shockwave tail dissipates, 12..14 calm hover settles
  const attack = Array.from({ length: 15 }, (_, f) => {
    const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);
    let rx = 0;
    let bob = 0;
    let raise = 0;
    let orb = 0;
    const ang = (f / 7) * Math.PI * 2;

    if (f === 0) { raise = 1; orb = 1; }
    else if (f === 1) { raise = 1; orb = 1; }
    else if (f === 2) { raise = 2; orb = 2; }
    else if (f === 3) { raise = 2; orb = 2; }
    else if (f === 4) { raise = 2; orb = 2; }
    else if (f === 5) { raise = 2; orb = 2; }
    else if (f === 6) { raise = 3; orb = 3; }
    else if (f === 7) { raise = 3; orb = 3; }
    else if (f === 8) { rx = -1; raise = 3; orb = 3; } // Charge peak
    else if (f === 9) { rx = 0; raise = 3; orb = 4; } // CAST BURST!
    else if (f === 10) { rx = -1; bob = 1; raise = 2; orb = 4; }
    else if (f === 11) { raise = 2; orb = 5; }
    else if (f === 12) { raise = 1; orb = 5; }
    else if (f === 13) { raise = 1; orb = 1; }
    else { raise = 0; orb = 0; }

    drawMageWizard(g, rx, bob, f === 9, raise, orb, ang);
    g.outline('k');
    return g.toRows();
  });

  const die = Array.from({ length: 5 }, (_, f) => {
    const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);
    if (f === 0) drawMageWizard(g, -2, -1, true, 0, 5, 0);
    else if (f === 1) drawMageWizard(g, -1, 2, true, 0, 0, 0);
    else if (f === 2) { g.rect(14, 15, 11, 5, 'b'); g.rect(15, 13, 8, 2, 'n'); g.px(25, 14, 'C'); }
    else if (f === 3) { g.rect(15, 17, 9, 2, 'n'); g.px(16, 13, 'C'); g.px(23, 12, 'h'); }
    else { g.px(19, 16, 'b'); g.px(22, 13, 'C'); }
    g.outline('k');
    return g.toRows();
  });

  return { idle, walk, attack, die };
}

// ---------------- BUILD ALL SPECS & DATA URIs ----------------
const ARCHER_BASES = [0, 1, 2, 3].map((p) => buildArcherBase(p as 0 | 1 | 2 | 3));
const CANNON_BASES = [0, 1, 2, 3].map((p) => buildCannonBase(p as 0 | 1 | 2 | 3));
const MAGE_BASES = [0, 1, 2, 3].map((p) => buildMageBase(p as 0 | 1 | 2 | 3));

const ARCHER_CHAR = buildArcherCharAnims();
const CANNON_CHAR = buildCannonCharAnims();
const MAGE_CHAR = buildMageCharAnims();

const ARCHER_COMPOSITE_15 = ARCHER_CHAR.attack.map((ch, i) =>
  compositeGrid(ARCHER_BASES[i % 4], ch, PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT),
);
const CANNON_COMPOSITE_15 = CANNON_CHAR.attack.map((ch, i) =>
  compositeGrid(CANNON_BASES[i % 4], ch, PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT),
);
const MAGE_COMPOSITE_15 = MAGE_CHAR.attack.map((ch, i) =>
  compositeGrid(MAGE_BASES[i % 4], ch, PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT),
);

export const PIXEL_TOWER_SPECS: Record<TowerTypeId, PixelTowerSpec> = {
  archer: {
    id: 'archer',
    label: 'Tháp Cung (Phổ biến)',
    width: PIXEL_TOWER_WIDTH,
    height: PIXEL_TOWER_HEIGHT,
    fps: 12,
    palette: ARCHER_PALETTE,
    baseFrames: ARCHER_BASES,
    charAnims: ARCHER_CHAR,
    frames: ARCHER_COMPOSITE_15,
  },
  cannon: {
    id: 'cannon',
    label: 'Tháp Pháo (Phổ biến)',
    width: PIXEL_TOWER_WIDTH,
    height: PIXEL_TOWER_HEIGHT,
    fps: 12,
    palette: CANNON_PALETTE,
    baseFrames: CANNON_BASES,
    charAnims: CANNON_CHAR,
    frames: CANNON_COMPOSITE_15,
  },
  mage: {
    id: 'mage',
    label: 'Tháp Phép (Phổ biến)',
    width: PIXEL_TOWER_WIDTH,
    height: PIXEL_TOWER_HEIGHT,
    fps: 12,
    palette: MAGE_PALETTE,
    baseFrames: MAGE_BASES,
    charAnims: MAGE_CHAR,
    frames: MAGE_COMPOSITE_15,
  },
};

function renderTowerLayerSet(spec: PixelTowerSpec) {
  return {
    base: spec.baseFrames.map((g) => renderPixelGridToDataUrl(g, spec.palette, 4)),
    char: {
      idle: spec.charAnims.idle.map((g) => renderPixelGridToDataUrl(g, spec.palette, 4)),
      walk: spec.charAnims.walk.map((g) => renderPixelGridToDataUrl(g, spec.palette, 4)),
      attack: spec.charAnims.attack.map((g) => renderPixelGridToDataUrl(g, spec.palette, 4)),
      die: spec.charAnims.die.map((g) => renderPixelGridToDataUrl(g, spec.palette, 4)),
    },
    fps: spec.fps,
  };
}

/**
 * Split non-flipping tower base + independently rotating 50-frame defender character layers!
 * When an enemy walks past the tower, ONLY `char` mirrors via `scale(facing, 1)`.
 */
export const PIXEL_TOWER_LAYERS: Record<
  TowerTypeId,
  {
    base: string[];
    char: Record<SpriteAnimState, string[]>;
    fps: number;
  }
> = {
  archer: renderTowerLayerSet(PIXEL_TOWER_SPECS.archer),
  cannon: renderTowerLayerSet(PIXEL_TOWER_SPECS.cannon),
  mage: renderTowerLayerSet(PIXEL_TOWER_SPECS.mage),
};

/** Full composite 15-frame attack sheets for thumbnails, lobby preview & build dock */
export const PIXEL_TOWER_FRAMES: Record<TowerTypeId, { frames: string[]; fps: number }> = {
  archer: {
    frames: ARCHER_COMPOSITE_15.map((g) => renderPixelGridToDataUrl(g, ARCHER_PALETTE, 4)),
    fps: PIXEL_TOWER_SPECS.archer.fps,
  },
  cannon: {
    frames: CANNON_COMPOSITE_15.map((g) => renderPixelGridToDataUrl(g, CANNON_PALETTE, 4)),
    fps: PIXEL_TOWER_SPECS.cannon.fps,
  },
  mage: {
    frames: MAGE_COMPOSITE_15.map((g) => renderPixelGridToDataUrl(g, MAGE_PALETTE, 4)),
    fps: PIXEL_TOWER_SPECS.mage.fps,
  },
};

/**
 * Resolves the crisp frame index (0..14) for a tower's 15-frame attack or idle animations.
 * - When attacking / firing: smoothly plays across all 15 attack frames (0 -> 14).
 * - When drawing (charge progress 0..1): ramps smoothly through frames 0 -> 9.
 * - When idle: plays the 15-frame calm breathing loop smoothly.
 */
export function resolveTowerAnimFrame(
  elapsed: number,
  isFiring: boolean,
  drawProgress = 0,
  fps = 10,
  attackProgress = -1,
): number {
  if (attackProgress >= 0 && attackProgress <= 1) {
    return Math.min(
      PIXEL_TOWER_ATTACK_FRAMES - 1,
      Math.max(0, Math.floor(attackProgress * PIXEL_TOWER_ATTACK_FRAMES)),
    );
  }
  if (isFiring) return PIXEL_TOWER_RELEASE_FRAME + 1;
  if (drawProgress > 0.04) {
    const clamped = Math.max(0, Math.min(1, drawProgress));
    return Math.min(PIXEL_TOWER_RELEASE_FRAME, Math.floor(clamped * (PIXEL_TOWER_RELEASE_FRAME + 1)));
  }
  return Math.floor(Math.max(0, elapsed) * Math.max(1, fps)) % ANIM_FRAME_COUNTS.idle;
}

/** Exact weapon muzzle origin offset relative to the tower's pad anchor (matching facing -1 / +1) */
export function getTowerMuzzleOffset(
  typeId: TowerTypeId,
  facing: 1 | -1,
): { dx: number; dy: number } {
  if (typeId === 'cannon') return { dx: facing * 34, dy: -56 };
  if (typeId === 'mage') return { dx: facing * 22, dy: -74 };
  return { dx: facing * 26, dy: -58 };
}
