/**
 * Upgraded Thông thường (uncommon) medieval pixel-art tower sprite sheets
 * for the 3 core towers: Tháp Cung (archer), Tháp Pháo/bom (cannon), Tháp Phép (mage).
 *
 * Richer visual craftsmanship over plain Phổ biến (common):
 * - Emerald banners, shields & crystal inlays with burnished gold/brass trim & rivets
 * - Native uniform square pixel grid per frame: 40x48 pixels
 * - Split layers so the tower structure NEVER mirrors backwards when an enemy walks past:
 *     1. `base` (4 ambient flag / ember / rune frames) — fixed upright masonry & timber platform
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
  H: '#f0ece0',
  S: '#cfcac0',
  s: '#9c9890',
  z: '#69655e',
  v: '#42403c',
  L: '#ebba7a',
  W: '#c98e4c',
  w: '#8f5b2d',
  u: '#593518',
  m: '#6db55c',
  M: '#3f7a38',
  i: '#7e8a96',
  I: '#434c57',
  E: '#7df2a4', // bright emerald (uncommon tier highlight)
  G: '#44cc77', // vivid emerald
  g: '#269454', // forest emerald
  d: '#185c36', // deep emerald shadow
  f: '#f5cfa6',
  F: '#d9a477',
  e: '#1f1614',
  R: '#f2c852', // gold trim highlight
  r: '#c99024', // antique gold
  b: '#efe4c8',
  Y: '#fff099', // gleaming gold
  y: '#e0a92b', // burnished gold
  o: '#ff9e3b', // warm lantern glow
  q: '#a6ff9e', // emerald-charged arrow glow
  h: '#fffef2',
};

const CANNON_PALETTE: Record<string, string> = {
  k: '#251b18',
  H: '#f2efe6',
  S: '#d1cec5',
  s: '#989a94',
  z: '#636664',
  v: '#3c3f40',
  w: '#9c6636',
  W: '#cf9757',
  u: '#573418',
  L: '#cbd6e3',
  M: '#8996a6',
  m: '#505966',
  i: '#2e343d',
  E: '#7df2a4', // emerald accent (uncommon tier crest)
  G: '#3ec772',
  g: '#208a4c',
  d: '#155430',
  C: '#eb6e57', // captain crimson tunic
  c: '#b53f30',
  D: '#73241c',
  f: '#f5cfa6',
  F: '#d9a477',
  e: '#1f1614',
  Y: '#fff099', // gleaming brass/gold
  y: '#dea328', // burnished gold
  a: '#9c6c18', // dark brass bevel
  o: '#ff8a30', // fiery ember / blast
  q: '#ffdf6b',
  h: '#fffbe8',
  P: '#e8e4da',
  p: '#b8b4aa',
};

const MAGE_PALETTE: Record<string, string> = {
  k: '#251b18',
  H: '#faf8f0',
  S: '#e3e0d6',
  s: '#b3b1a8',
  z: '#757570',
  v: '#1c2445',
  x: '#2e3d75',
  B: '#8ca6ff',
  b: '#4b64c7',
  n: '#27387a',
  E: '#9effd1', // radiant emerald-arcane highlight
  G: '#40e09d', // bright emerald crystal
  g: '#1c9c6b', // deep emerald crystal
  f: '#f5cfa6',
  F: '#d9a477',
  e: '#1f1614',
  w: '#8c5a30',
  W: '#c99355',
  u: '#543217',
  Y: '#fff2a6', // gleaming gold
  y: '#de9f26', // burnished gold
  a: '#9c6b16', // gold bevel
  C: '#8ff0ff', // arcane cyan
  c: '#33bfe8',
  t: '#1875a8',
  h: '#f7fffc',
};

// ---------------- 1. ARCHER WATCHTOWER BASE (Upgraded Thông thường Emerald & Gold) ----------------
function buildArcherBase(flagPhase: 0 | 1 | 2 | 3): string[] {
  const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);

  // Dressed cobblestone base with gold corner brackets & emerald moss (y=36..44, footing row 45)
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
  // Lush emerald moss trim
  g.rect(9, 42, 3, 2, 'm');
  g.px(10, 43, 'M');
  g.px(29, 43, 'm');
  g.px(30, 44, 'M');
  // Gold corner base plates (uncommon tier upgrade!)
  g.rect(9, 36, 2, 3, 'y');
  g.px(9, 36, 'Y');
  g.rect(29, 36, 2, 3, 'r');
  g.px(29, 36, 'y');
  g.rect(9, 44, 22, 1, 'v');

  // Fortified iron-bound timber scaffold
  g.rect(13, 25, 14, 11, 'u');
  g.line(12, 35, 26, 24, 'w');
  g.line(13, 35, 27, 24, 'W');
  g.line(27, 35, 13, 24, 'w');
  g.line(26, 35, 12, 24, 'u');
  g.line(18, 24, 18, 35, 'L');
  g.line(21, 24, 21, 35, 'W');
  for (const ry of [26, 29, 32, 34]) g.rect(18, ry, 4, 1, 'w');
  // Corner pillars with iron & brass straps
  g.rect(10, 24, 3, 12, 'w');
  g.rect(10, 24, 1, 12, 'L');
  g.rect(12, 24, 1, 12, 'u');
  g.rect(27, 24, 3, 12, 'w');
  g.rect(27, 24, 1, 12, 'W');
  g.rect(29, 24, 1, 12, 'u');
  g.rect(10, 34, 3, 2, 'i');
  g.px(11, 34, 'y');
  g.rect(27, 34, 3, 2, 'i');
  g.px(28, 34, 'y');
  g.rect(10, 25, 3, 2, 'i');
  g.px(11, 25, 'y');
  g.rect(27, 25, 3, 2, 'i');
  g.px(28, 25, 'y');

  // Upgraded emerald chevron shield crest mounted at center beam!
  g.rect(17, 27, 6, 5, 'y');
  g.rect(18, 32, 4, 2, 'r');
  g.rect(18, 28, 4, 4, 'g');
  g.rect(18, 28, 2, 2, 'G');
  g.px(19, 32, 'G');
  g.px(19, 29, 'E');
  g.px(20, 30, 'Y');

  // Crenellated timber deck with gold studs & amber corner lanterns
  g.rect(7, 21, 26, 3, 'w');
  g.rect(7, 20, 26, 1, 'L');
  g.rect(7, 23, 26, 1, 'u');
  for (const px of [11, 15, 19, 23, 27, 31]) g.line(px, 21, px, 23, 'u');
  g.rect(7, 19, 3, 4, 'W');
  g.px(7, 19, 'Y'); // gold corner finial
  g.px(8, 19, 'y');
  g.rect(30, 19, 3, 4, 'w');
  g.px(31, 19, 'y');
  g.px(32, 19, 'Y');
  g.rect(13, 19, 2, 1, 'y');
  g.rect(19, 19, 2, 1, 'Y');
  g.rect(25, 19, 2, 1, 'y');
  // Twin warm watch-lantern dots flickering softly across flag phases
  const lanternLit = flagPhase === 0 || flagPhase === 2;
  g.px(9, 25, 'u');
  g.px(9, 26, lanternLit ? 'Y' : 'o');
  g.px(30, 25, 'u');
  g.px(30, 26, lanternLit ? 'o' : 'Y');

  // Proud waving EMERALD-GREEN swallowtail pennant with gold trim & gold spear finial!
  g.line(7, 3, 7, 19, 'u');
  g.px(7, 1, 'Y');
  g.px(7, 2, 'y');
  if (flagPhase === 0) {
    g.rect(8, 3, 7, 4, 'g');
    g.rect(8, 3, 6, 1, 'Y'); // gold top trim
    g.rect(8, 4, 5, 1, 'G');
    g.rect(8, 6, 6, 1, 'd');
    g.px(11, 5, 'E');
    g.rect(15, 3, 2, 2, 'G');
    g.px(16, 6, 'd');
    g.px(15, 5, 'g');
  } else if (flagPhase === 1) {
    g.rect(8, 4, 7, 4, 'g');
    g.rect(8, 4, 6, 1, 'Y');
    g.rect(8, 5, 5, 1, 'G');
    g.rect(8, 7, 6, 1, 'd');
    g.px(11, 6, 'E');
    g.px(15, 5, 'G');
    g.px(16, 6, 'g');
    g.px(15, 7, 'd');
  } else if (flagPhase === 2) {
    g.rect(8, 3, 6, 4, 'G');
    g.rect(8, 3, 6, 1, 'Y');
    g.rect(8, 5, 6, 2, 'g');
    g.px(10, 4, 'E');
    g.rect(14, 4, 3, 2, 'g');
    g.px(17, 4, 'G');
    g.px(17, 6, 'd');
  } else {
    g.rect(8, 3, 7, 4, 'g');
    g.rect(8, 3, 5, 1, 'Y');
    g.rect(8, 4, 5, 1, 'G');
    g.rect(8, 6, 7, 1, 'd');
    g.px(12, 5, 'E');
    g.px(15, 4, 'G');
    g.px(16, 5, 'g');
  }

  g.outline('k');
  return g.toRows();
}

/** Upgraded emerald ranger captain with gold shoulder clasp, plume & reinforced warbow */
function drawArcherBody(
  g: PixelGrid,
  shiftX: number,
  bobY: number,
  legStep: number,
  blink: boolean,
  bowDraw: number,
  bowRaiseY: number,
  arrowNocked: boolean,
  releaseFlash: number,
  stringVibX = 0,
) {
  const rx = shiftX;
  // Quiver + gold-banded feathered arrows
  g.rect(14 + rx, 12 + bobY, 3, 6, 'u');
  g.px(15 + rx, 12 + bobY, 'y');
  g.px(14 + rx, 10 + bobY, 'E');
  g.px(15 + rx, 11 + bobY, 'b');

  // Hood tail & animated boots
  g.rect(15 + rx, 11 + bobY, 2, 3, 'd');
  g.rect(17 + rx - legStep, 18 + bobY, 2, 2, 'u');
  g.rect(20 + rx + legStep, 18 + bobY, 2, 2, 'u');

  // Emerald ranger cloak, tunic, gold shoulder clasp & belt
  g.rect(16 + rx, 14 + bobY, 7, 5, 'g');
  g.rect(16 + rx, 14 + bobY, 2, 4, 'd');
  g.rect(18 + rx, 14 + bobY, 4, 2, 'G');
  g.px(18 + rx, 14 + bobY, 'Y'); // gold shoulder clasp
  g.rect(16 + rx, 17 + bobY, 7, 1, 'u');
  g.px(19 + rx, 17 + bobY, 'r');
  g.px(20 + rx, 17 + bobY, 'Y'); // gleaming buckle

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

  // Hood cap + gold brow band + feathered plume!
  g.rect(16 + rx, 6 + bobY, 7, 3, 'g');
  g.rect(17 + rx, 5 + bobY, 5, 1, 'G');
  g.rect(16 + rx, 7 + bobY, 2, 2, 'd');
  g.px(22 + rx, 8 + bobY, 'y'); // gold hood trim
  g.rect(18 + rx, 6 + bobY, 4, 1, 'E');
  g.px(16 + rx, 5 + bobY, 'Y'); // ranger captain feather plume
  g.px(15 + rx, 4 + bobY, 'E');

  // Reinforced recurve warbow with gold riser + glowing emerald-tipped arrow
  const tipFlex = Math.floor(bowDraw / 2);
  const bx = 24 + rx;
  const by = 14 + bobY + bowRaiseY;
  const frontX = bx + 2 + (bowDraw > 2 ? 1 : 0);
  const strX = bx - bowDraw + stringVibX;

  g.line(bx, by - 4 + (tipFlex > 1 ? 1 : 0), frontX, by - 1, bowDraw >= 4 ? 'Y' : 'W');
  g.line(frontX, by, bx, by + 4 - (tipFlex > 1 ? 1 : 0), 'w');
  g.px(bx, by - 4 + (tipFlex > 1 ? 1 : 0), 'y'); // gold bow tips
  g.px(bx, by + 4 - (tipFlex > 1 ? 1 : 0), 'y');
  g.line(bx, by - 4 + (tipFlex > 1 ? 1 : 0), strX, by, 'b');
  g.line(strX, by, bx, by + 4 - (tipFlex > 1 ? 1 : 0), 'b');

  if (arrowNocked) {
    const tipX = Math.min(35, strX + 10);
    g.line(strX, by, tipX, by, bowDraw >= 4 ? 'L' : 'u');
    g.px(tipX, by, bowDraw >= 4 ? 'h' : 'E');
    g.px(strX, by - 1, 'G');
    if (bowDraw >= 4) {
      g.px(tipX - 1, by - 1, 'q');
      g.px(tipX - 1, by + 1, 'Y');
    }
    if (bowDraw === 5) {
      g.px(tipX + 1, by, 'h');
      g.px(tipX, by - 1, 'E');
    }
  }
  g.px(frontX - 1, by, 'f');

  if (bowDraw > 0) {
    g.px(strX + 1, by, 'f');
  }

  // Crisp emerald-gold pixel release flash on firing frames
  if (releaseFlash === 1) {
    g.line(frontX + 2, by, Math.min(38, frontX + 10), by, 'q');
    g.rect(Math.min(35, frontX + 4), by - 1, 3, 3, 'h');
    g.px(frontX + 3, by - 2, 'Y');
    g.px(Math.min(37, frontX + 7), by - 2, 'E');
    g.px(frontX + 3, by + 2, 'Y');
    g.px(Math.min(37, frontX + 7), by + 2, 'E');
  } else if (releaseFlash === 2) {
    g.px(Math.min(37, frontX + 6), by - 2, 'E');
    g.px(Math.min(38, frontX + 8), by, 'h');
    g.px(Math.min(37, frontX + 6), by + 2, 'Y');
    g.px(frontX + 4, by, 'q');
  } else if (releaseFlash === 3) {
    g.px(Math.min(36, frontX + 5), by - 1, 'Y');
    g.px(Math.min(36, frontX + 5), by + 1, 'E');
  }
}

function buildArcherCharAnims(): Record<SpriteAnimState, string[][]> {
  const idleBob = [0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0];
  const idle = Array.from({ length: 15 }, (_, f) => {
    const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);
    const blink = f === 10 || f === 11;
    drawArcherBody(g, 0, idleBob[f], 0, blink, 0, 0, false, 0);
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

  // 15-frame cinematic Archer attack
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
    else if (f === 9) { rx = -1; nocked = true; draw = 5; }
    else if (f === 10) { rx = -2; nocked = false; draw = 0; flash = 1; vib = 2; }
    else if (f === 11) { rx = -1; bobY = 1; nocked = false; flash = 2; vib = -2; }
    else if (f === 12) { rx = 0; nocked = false; flash = 3; vib = 1; }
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
    else if (f === 3) { g.rect(16, 17, 7, 2, 'd'); g.px(14, 14, 'q'); g.px(23, 13, 'Y'); }
    else { g.px(17, 16, 'g'); g.px(21, 14, 'Y'); }
    g.outline('k');
    return g.toRows();
  });

  return { idle, walk, attack, die };
}

// ---------------- 2. CANNON BASTION BASE (Upgraded Thông thường Brass & Emerald) ----------------
function buildCannonBase(phase: 0 | 1 | 2 | 3): string[] {
  const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);

  // Heavy beveled granite base plinth (y=38..44, footing row 45)
  g.rect(7, 38, 26, 7, 's');
  g.rect(7, 38, 26, 1, 'H');
  g.rect(7, 43, 26, 2, 'z');
  g.rect(28, 38, 5, 7, 'z');
  g.rect(7, 44, 26, 1, 'v');

  // Granite drum masonry
  g.rect(8, 25, 24, 13, 's');
  g.rect(8, 25, 14, 13, 'S');
  g.rect(9, 25, 7, 13, 'H');
  g.rect(26, 25, 6, 13, 'z');
  for (const ry of [28, 31, 34, 37, 41]) g.line(8, ry, 31, ry, 'z');
  for (const bx of [13, 20, 26]) g.line(bx, 25, bx, 27, 'z');
  for (const bx of [16, 23, 29]) g.line(bx, 29, bx, 30, 'z');
  for (const bx of [11, 18, 25]) g.line(bx, 35, bx, 36, 'z');
  for (const bx of [14, 26]) g.line(bx, 39, bx, 40, 'v');

  // Double brass-studded iron reinforcing bands!
  g.rect(7, 31, 26, 2, 'm');
  g.rect(7, 31, 18, 1, 'M');
  g.rect(7, 32, 26, 1, 'i');
  for (const rx of [9, 13, 17, 21, 25, 29]) g.px(rx, 31, 'Y');
  g.rect(7, 36, 26, 1, 'i');
  for (const rx of [10, 14, 26, 29]) g.px(rx, 36, 'y');

  // Hanging emerald war-banner drapes flanking the bastion door!
  g.rect(10, 32, 4, 6, 'g');
  g.rect(10, 32, 2, 5, 'G');
  g.px(11, 34, 'Y');
  g.rect(10, 37, 4, 1, 'd');
  g.px(11, 38, 'y');
  g.rect(26, 32, 4, 6, 'g');
  g.rect(26, 32, 2, 5, 'G');
  g.px(27, 34, 'Y');
  g.rect(26, 37, 4, 1, 'd');
  g.px(27, 38, 'y');

  // Arched reinforced oak door framed with gold studs & brass knocker
  g.rect(17, 37, 6, 7, 'w');
  g.rect(18, 36, 4, 1, 'y'); // gold arch keystone
  g.rect(19, 36, 2, 1, 'Y');
  g.rect(17, 37, 1, 7, 'u');
  g.rect(22, 37, 1, 7, 'u');
  g.line(19, 37, 19, 43, 'W');
  g.rect(17, 38, 3, 1, 'i');
  g.rect(17, 41, 3, 1, 'i');
  g.px(21, 40, 'Y');
  g.rect(17, 43, 6, 1, 'u');

  // Twin ember-glowing embrasure braziers
  g.rect(12, 26, 2, 4, 'v');
  g.rect(26, 26, 2, 4, 'v');
  if (phase === 1 || phase === 3) {
    g.px(12, 28, 'o');
    g.px(13, 27, 'q');
    g.px(26, 28, 'o');
    g.px(27, 27, 'q');
  } else {
    g.px(12, 29, 'o');
    g.px(26, 29, 'o');
  }

  // Parapet crown & brass-capped stone merlons
  g.rect(6, 22, 28, 3, 'S');
  g.rect(6, 21, 28, 1, 'H');
  g.rect(6, 24, 28, 1, 'z');
  g.rect(28, 22, 6, 3, 'z');
  // Brass trim strip under merlons
  g.rect(7, 23, 26, 1, 'y');
  for (const mx of [6, 14, 22, 29]) {
    g.rect(mx, 19, 5, 3, 'S');
    g.rect(mx, 19, 4, 1, 'H');
    g.px(mx, 19, 'Y'); // brass cap rivet
    g.px(mx + 4, 21, 'z');
  }
  // Center emerald emblem plate on parapet
  g.rect(18, 21, 4, 3, 'g');
  g.px(19, 21, 'E');
  g.px(20, 22, 'Y');

  g.outline('k');
  return g.toRows();
}

function drawCannonCrew(
  g: PixelGrid,
  gx: number,
  gy: number,
  blink: boolean,
  recoil: number,
  fuseLevel: number,
  blastLevel: number,
  smokeShift: number,
) {
  // Bombardier captain tunic with gold shoulder pauldrons
  g.rect(10 + gx, 15 + gy, 7, 5, 'c');
  g.rect(10 + gx, 15 + gy, 5, 2, 'C');
  g.px(10 + gx, 15 + gy, 'Y'); // gold pauldron
  g.px(16 + gx, 15 + gy, 'y');
  g.rect(10 + gx, 19 + gy, 7, 1, 'D');
  // Head
  g.rect(11 + gx, 11 + gy, 5, 4, 'f');
  g.px(11 + gx, 14 + gy, 'F');
  if (!blink) {
    g.px(13 + gx, 13 + gy, 'e');
    g.px(15 + gx, 13 + gy, 'e');
  }
  // Gilded brass-rimmed kettle helmet + emerald captain plume!
  g.rect(9 + gx, 9 + gy, 9, 2, 'm');
  g.rect(10 + gx, 7 + gy, 7, 2, 'M');
  g.rect(11 + gx, 6 + gy, 5, 1, 'L');
  g.rect(10 + gx, 10 + gy, 7, 1, 'y');
  g.px(12 + gx, 10 + gy, 'Y');
  g.px(15 + gx, 10 + gy, 'Y');
  g.px(12 + gx, 5 + gy, 'G'); // emerald plume crest
  g.px(11 + gx, 4 + gy, 'E');
  g.px(13 + gx, 5 + gy, 'g');

  // Heavy steel-and-brass cannon barrel with glowing emerald power ring
  const r = -recoil;
  g.rect(20 + r, 13, 12, 6, 'm');
  g.rect(20 + r, 12, 12, 2, 'M');
  g.rect(21 + r, 12, 8, 1, 'L');
  g.rect(20 + r, 17, 12, 2, 'i');
  g.rect(24 + r, 12, 2, 7, 'g'); // emerald band ring
  g.px(24 + r, 13, 'E');
  g.px(25 + r, 12, 'G');
  g.rect(27 + r, 12, 1, 7, 'y'); // brass barrel hoop
  g.rect(31 + r, 11, 2, 9, 'y'); // flared gold muzzle lip
  g.rect(31 + r, 11, 1, 5, 'Y');
  g.rect(33 + r, 13, 1, 5, 'v');

  // Reinforced oak carriage & brass-hubbed spoked wheel
  g.rect(20, 17, 8, 3, 'u');
  g.rect(21, 16, 5, 4, 'w');
  g.rect(22, 17, 3, 2, 'W');
  g.px(23, 18, 'Y');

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

  // 15-frame Cannon attack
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
    else if (f === 8) { gx = -1; gy = 2; fuse = 3; blast = 1; }
    else if (f === 9) { gx = -1; gy = 2; recoil = 3; fuse = 0; blast = 2; }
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

// ---------------- 3. MAGE SPIRE BASE (Upgraded Thông thường Gold & Emerald Crystals) ----------------
function buildMageBase(phase: 0 | 1 | 2 | 3): string[] {
  const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);

  // Stepped ivory-marble & gold foundation plinth (y=38..44, footing row 45)
  g.rect(9, 38, 22, 7, 's');
  g.rect(9, 38, 22, 1, 'Y'); // gleaming gold plinth ledge
  g.rect(9, 43, 22, 2, 'z');
  g.rect(26, 38, 5, 7, 'z');
  g.rect(9, 44, 22, 1, 'v');
  g.rect(9, 39, 2, 5, 'y'); // gold corner brackets
  g.rect(29, 39, 2, 5, 'a');

  // Tapered marble spire shaft
  g.rect(11, 24, 18, 14, 'S');
  g.rect(11, 24, 7, 14, 'H');
  g.rect(24, 24, 5, 14, 'z');
  g.rect(12, 24, 16, 14, 'S');
  g.rect(12, 24, 5, 14, 'H');
  g.rect(23, 24, 5, 14, 's');
  g.rect(26, 24, 2, 14, 'z');
  for (const ry of [27, 31, 35, 39, 42]) g.line(11, ry, 28, ry, 's');
  for (const bx of [15, 24]) g.line(bx, 38, bx, 43, 'z');

  // Twin glowing emerald crystal side pilasters flanking the doorway!
  const sideGlow = phase === 1 || phase === 3 ? 'E' : 'G';
  g.rect(12, 27, 2, 8, 'g');
  g.px(12, 28, sideGlow);
  g.px(12, 31, 'G');
  g.px(12, 34, 'y');
  g.rect(26, 27, 2, 8, 'g');
  g.px(26, 28, sideGlow);
  g.px(26, 31, 'G');
  g.px(26, 34, 'y');

  // Ornate emerald-indigo rune doorway with gold arch trim
  g.rect(16, 28, 8, 10, 'v');
  g.rect(17, 26, 6, 2, 'y'); // gold arch crown
  g.px(19, 26, 'Y');
  g.px(20, 26, 'Y');
  g.rect(17, 29, 6, 8, 'x');
  const runeMain = phase === 2 ? 'h' : phase === 1 || phase === 3 ? 'E' : 'G';
  const runeSide = phase === 2 ? 'G' : 'C';
  g.line(19, 30, 20, 30, runeSide);
  g.line(19, 31, 20, 34, runeMain);
  g.px(18, 32, runeSide);
  g.px(21, 32, runeSide);
  g.px(20, 35, 'G');

  // Ornate gold-gilded cobalt & emerald balcony crown with corner emerald gem finials!
  g.rect(8, 22, 24, 3, 'b');
  g.rect(8, 21, 24, 1, 'B');
  g.rect(8, 24, 24, 1, 'n');
  g.rect(27, 22, 5, 3, 'n');
  g.rect(9, 20, 22, 1, 'y');
  g.rect(11, 20, 10, 1, 'Y');
  g.px(19, 22, 'Y');
  g.px(20, 22, 'E'); // emerald balcony jewel
  // Left & right corner emerald crystal finials
  g.rect(8, 18, 2, 3, 'y');
  g.px(8, 17, sideGlow);
  g.rect(30, 18, 2, 3, 'y');
  g.px(31, 17, sideGlow);

  g.outline('k');
  return g.toRows();
}

function drawMageWizard(
  g: PixelGrid,
  shiftX: number,
  bobY: number,
  blink: boolean,
  staffRaise: number,
  orbLevel: number,
  orbitAngle: number,
) {
  const rx = shiftX;
  // Royal cobalt robe with emerald mantle & gold rune sash
  g.rect(14 + rx, 14 + bobY, 9, 6, 'b');
  g.rect(14 + rx, 14 + bobY, 3, 5, 'B');
  g.rect(21 + rx, 14 + bobY, 2, 5, 'n');
  g.rect(14 + rx, 14 + bobY, 9, 1, 'g'); // emerald mantle shoulder trim
  g.px(15 + rx, 14 + bobY, 'G');
  g.px(21 + rx, 14 + bobY, 'G');
  g.rect(14 + rx, 17 + bobY, 9, 1, 'y');
  g.px(18 + rx, 17 + bobY, 'E'); // emerald belt gem
  g.px(19 + rx, 17 + bobY, 'Y');

  // Face
  g.rect(15 + rx, 10 + bobY, 7, 4, 'f');
  g.px(15 + rx, 13 + bobY, 'F');
  if (!blink) {
    g.px(18 + rx, 12 + bobY, 'e');
    g.px(20 + rx, 12 + bobY, 'e');
  }

  // Taller star-inlaid wizard hat with gleaming gold brim & emerald gem
  g.rect(12 + rx, 9 + bobY, 13, 2, 'n');
  g.rect(13 + rx, 9 + bobY, 10, 1, 'b');
  g.rect(15 + rx, 6 + bobY, 7, 3, 'b');
  g.rect(16 + rx, 3 + bobY, 5, 3, 'b');
  g.rect(17 + rx, 1 + bobY, 3, 2, 'B');
  g.px(18 + rx, 0 + bobY, 'Y'); // gleaming gold star tip
  g.rect(15 + rx, 8 + bobY, 7, 1, 'y');
  g.px(18 + rx, 8 + bobY, 'E'); // emerald hatband gem
  g.px(18 + rx, 5 + bobY, 'Y');

  // Gold-crowned arcane staff + larger floating emerald-cyan crystal orb
  const sx = 28 + rx + (orbLevel === 4 ? 1 : 0);
  const sy = 9 - staffRaise;
  g.line(sx, sy, sx, Math.min(20, 20 - staffRaise + 1), 'w');
  g.line(sx, sy, sx, Math.min(16, sy + 7), 'W');
  g.px(sx, Math.min(20, 20 - staffRaise), 'y');
  g.px(sx - 1, sy, 'Y'); // golden crescent prongs
  g.px(sx + 1, sy, 'Y');
  g.px(sx, sy + 1, 'y');

  const cy = sy - 3;
  if (orbLevel === 0) {
    g.rect(sx - 1, cy - 1, 3, 3, 'G');
    g.px(sx, cy - 2, 'E');
    g.px(sx, cy, 'h');
    g.px(sx, cy + 2, 'g');
  } else if (orbLevel === 1) {
    g.rect(sx - 1, cy - 2, 3, 3, 'G');
    g.px(sx, cy - 3, 'E');
    g.px(sx, cy - 1, 'h');
    g.px(sx + 2, cy - 1, 'C');
  } else if (orbLevel === 2) {
    g.rect(sx - 2, cy - 1, 5, 4, 'g');
    g.rect(sx - 1, cy - 1, 3, 3, 'E');
    g.px(sx, cy, 'h');
    const ox = Math.round(Math.cos(orbitAngle) * 4);
    const oy = Math.round(Math.sin(orbitAngle) * 3);
    g.px(sx + ox, cy + oy, 'h');
    g.px(sx - ox, cy - oy, 'C');
  } else if (orbLevel === 3) {
    g.rect(sx - 2, cy - 2, 5, 5, 'g');
    g.rect(sx - 1, cy - 1, 3, 3, 'E');
    g.px(sx, cy, 'h');
    g.px(sx, cy - 4, 'h');
    g.px(sx - 4, cy, 'C');
    g.px(sx + 4, cy, 'G');
    g.px(sx - 2, cy - 3, 'h');
    g.px(sx + 2, cy - 3, 'Y');
  } else if (orbLevel === 4) {
    g.rect(sx - 1, cy - 3, 6, 6, 'G');
    g.rect(sx, cy - 2, 5, 4, 'E');
    g.rect(sx + 1, cy - 1, 3, 2, 'h');
    g.px(sx + 6, cy - 2, 'h');
    g.px(sx + 7, cy, 'C');
    g.px(sx + 6, cy + 2, 'h');
    g.px(sx + 2, cy - 4, 'Y');
    g.px(sx + 2, cy + 4, 'G');
  } else {
    g.rect(sx, cy - 1, 4, 3, 'E');
    g.px(sx + 5, cy - 2, 'h');
    g.px(sx + 6, cy + 1, 'C');
    g.px(sx - 2, cy, 'g');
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

  // 15-frame Mage attack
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
    else if (f === 8) { rx = -1; raise = 3; orb = 3; }
    else if (f === 9) { rx = 0; raise = 3; orb = 4; }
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
    else if (f === 2) { g.rect(14, 15, 11, 5, 'b'); g.rect(15, 13, 8, 2, 'n'); g.px(25, 14, 'E'); }
    else if (f === 3) { g.rect(15, 17, 9, 2, 'n'); g.px(16, 13, 'G'); g.px(23, 12, 'h'); }
    else { g.px(19, 16, 'b'); g.px(22, 13, 'E'); }
    g.outline('k');
    return g.toRows();
  });

  return { idle, walk, attack, die };
}

// ---------------- BUILD ALL 3 SPECS & DATA URIs ----------------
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
    label: 'Tháp Cung',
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
    label: 'Tháp Pháo',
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
    label: 'Tháp Phép',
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
