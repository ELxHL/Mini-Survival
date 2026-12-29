/**
 * Dual-Tier medieval pixel-art tower sprite sheets for the 3 core towers:
 *   Tháp Cung (archer), Tháp Pháo/bom (cannon), Tháp Phép (mage).
 *
 * Distinct visual skins by rarity tier:
 * - `common` (`Phổ biến`): Classic plain medieval wood, iron & stone (crimson flag, plain gray bastion, indigo-cyan spire).
 * - `uncommon` (`Thông thường` & above): Upgraded emerald & burnished gold craftsmanship (emerald pennant/banners,
 *   gold brackets/rivets, emerald shield crest, watch-lanterns, emerald crystal pilasters & corner finials).
 *
 * Strict pixel discipline:
 * - Native uniform square pixel grid per frame: 40x48 pixels
 * - Split layers so the tower structure NEVER mirrors backwards when an enemy walks past:
 *     1. `base` (4 ambient flag / ember / rune frames) — fixed upright masonry & timber platform
 *     2. `char` (50 frames per defender: 15 idle / 15 walk / 15 attack / 5 die)
 * - Identical tower base footing row (y = 45), warm dark ink outline (#251b18),
 *   zero mixels, zero anti-aliasing, zero blur, zero smooth gradients, zero baked shadow.
 */

import {
  ANIM_FRAME_COUNTS,
  renderPixelGridToDataUrl,
  type SpriteAnimState,
} from './pixelSprites';
import type { TowerRarityId, TowerTypeId } from './towerData';

export type TowerSkinTier = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export function resolveTowerSkinTier(rarity: TowerRarityId = 'uncommon'): TowerSkinTier {
  return rarity;
}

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

const ARCHER_COMMON_PALETTE: Record<string, string> = {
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
  E: '#7cc26f',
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
  Y: '#f2c852',
  y: '#f2c852',
  o: '#f2c852',
  q: '#d4f56b',
  h: '#fff9e6',
};

const ARCHER_UNCOMMON_PALETTE: Record<string, string> = {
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
  E: '#7df2a4',
  G: '#44cc77',
  g: '#269454',
  d: '#185c36',
  f: '#f5cfa6',
  F: '#d9a477',
  e: '#1f1614',
  R: '#f2c852',
  r: '#c99024',
  n: '#185c36',
  b: '#efe4c8',
  Y: '#fff099',
  y: '#e0a92b',
  o: '#ff9e3b',
  q: '#a6ff9e',
  h: '#fffef2',
};

const CANNON_COMMON_PALETTE: Record<string, string> = {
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
  E: '#828e9c',
  G: '#535c68',
  g: '#535c68',
  d: '#323840',
  C: '#d46250',
  c: '#9c3c30',
  D: '#66241d',
  f: '#f5cfa6',
  F: '#d9a477',
  e: '#1f1614',
  Y: '#ffe07d',
  y: '#d99e2e',
  a: '#9c6c18',
  o: '#f2782e',
  q: '#ffdf6b',
  h: '#fff9e6',
  P: '#e6e2d8',
  p: '#b8b4aa',
};

const CANNON_UNCOMMON_PALETTE: Record<string, string> = {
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
  E: '#7df2a4',
  G: '#3ec772',
  g: '#208a4c',
  d: '#155430',
  C: '#eb6e57',
  c: '#b53f30',
  D: '#73241c',
  f: '#f5cfa6',
  F: '#d9a477',
  e: '#1f1614',
  Y: '#fff099',
  y: '#dea328',
  a: '#9c6c18',
  o: '#ff8a30',
  q: '#ffdf6b',
  h: '#fffbe8',
  P: '#e8e4da',
  p: '#b8b4aa',
};

const MAGE_COMMON_PALETTE: Record<string, string> = {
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
  E: '#91ecff',
  G: '#3ab8e8',
  g: '#1e74ab',
  f: '#f5cfa6',
  F: '#d9a477',
  e: '#1f1614',
  w: '#8c5a30',
  W: '#c28c52',
  u: '#59361a',
  Y: '#ffe27a',
  y: '#d9a22e',
  a: '#747470',
  C: '#91ecff',
  c: '#3ab8e8',
  t: '#1e74ab',
  h: '#f5feff',
};

const MAGE_UNCOMMON_PALETTE: Record<string, string> = {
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
  E: '#9effd1',
  G: '#40e09d',
  g: '#1c9c6b',
  f: '#f5cfa6',
  F: '#d9a477',
  e: '#1f1614',
  w: '#8c5a30',
  W: '#c99355',
  u: '#543217',
  Y: '#fff2a6',
  y: '#de9f26',
  a: '#9c6b16',
  C: '#8ff0ff',
  c: '#33bfe8',
  t: '#1875a8',
  h: '#f7fffc',
};

const ARCHER_RARE_PALETTE: Record<string, string> = {
  k: '#1c1d2b',
  H: '#edf3fa',
  S: '#c3d1e3',
  s: '#8a9eb8',
  z: '#566882',
  v: '#323f54',
  L: '#d9e3f0',
  W: '#9ab0cc',
  w: '#5f7694',
  u: '#3a4a63',
  m: '#4fa3d4',
  M: '#2d6c94',
  i: '#9cb3cc',
  I: '#4e637d',
  E: '#8cf0ff',
  G: '#3ca8f0',
  g: '#1d6fc2',
  d: '#124182',
  f: '#f5cfa6',
  F: '#d9a477',
  e: '#181420',
  R: '#a8dfff',
  r: '#2e88e0',
  n: '#124182',
  b: '#e8f1fa',
  Y: '#e8f6ff',
  y: '#9ec4e8',
  o: '#6be5ff',
  q: '#9cf7ff',
  h: '#ffffff',
};

const ARCHER_EPIC_PALETTE: Record<string, string> = {
  k: '#1d1424',
  H: '#b6a5c7',
  S: '#88749c',
  s: '#5c4b6e',
  z: '#3c304a',
  v: '#231b2e',
  L: '#c9a0b8',
  W: '#9c6e8a',
  w: '#66435a',
  u: '#3d2436',
  m: '#9452d6',
  M: '#5c2c94',
  i: '#8f729c',
  I: '#4a3554',
  E: '#ff9cf0',
  G: '#c94cf2',
  g: '#8b24bd',
  d: '#4f1373',
  f: '#f5cfa6',
  F: '#d9a477',
  e: '#181120',
  R: '#f5b8ff',
  r: '#b53be0',
  n: '#4f1373',
  b: '#f2e4fa',
  Y: '#ffd99e',
  y: '#d98f45',
  o: '#ff5ed4',
  q: '#ffa8f9',
  h: '#fff7fe',
};

const ARCHER_LEGENDARY_PALETTE: Record<string, string> = {
  k: '#261c12',
  H: '#fffdf2',
  S: '#f2ebd7',
  s: '#cfc3a3',
  z: '#9e8e68',
  v: '#615130',
  L: '#ffe999',
  W: '#f0c24d',
  w: '#bd8a26',
  u: '#7d5410',
  m: '#4fd6c8',
  M: '#24948c',
  i: '#f5d26b',
  I: '#9e7018',
  E: '#9efff8',
  G: '#ffd447',
  g: '#e09a1d',
  d: '#9c5f08',
  f: '#f7d5b0',
  F: '#dea97c',
  e: '#1f160f',
  R: '#fff4b8',
  r: '#f0a61d',
  n: '#8a5006',
  b: '#fff9e6',
  Y: '#ffffd1',
  y: '#f2b824',
  o: '#69fff2',
  q: '#fff699',
  h: '#ffffff',
};

const CANNON_RARE_PALETTE: Record<string, string> = {
  k: '#1c1d2b',
  H: '#eef4fc',
  S: '#c5d3e6',
  s: '#8d9eb5',
  z: '#586982',
  v: '#313d52',
  w: '#5c718f',
  W: '#90a6c4',
  u: '#36455c',
  L: '#e3f0ff',
  M: '#9ab6d9',
  m: '#536f94',
  i: '#2c3d57',
  E: '#8cf0ff',
  G: '#3ca8f0',
  g: '#1d6fc2',
  d: '#124182',
  C: '#8ad4ff',
  c: '#2e88e0',
  D: '#154787',
  f: '#f5cfa6',
  F: '#d9a477',
  e: '#181420',
  Y: '#eef8ff',
  y: '#99c4eb',
  a: '#5579a3',
  o: '#6ee5ff',
  q: '#b5f7ff',
  h: '#ffffff',
  P: '#e6effa',
  p: '#adc2db',
};

const CANNON_EPIC_PALETTE: Record<string, string> = {
  k: '#1d1424',
  H: '#b8a6c9',
  S: '#89739e',
  s: '#5b4a6e',
  z: '#3b2e4a',
  v: '#21192b',
  w: '#66435a',
  W: '#9e6c8c',
  u: '#3d2436',
  L: '#e0b8d8',
  M: '#a36ea0',
  m: '#663f69',
  i: '#38203d',
  E: '#ff9cf0',
  G: '#cc4bf2',
  g: '#8b24bd',
  d: '#4f1373',
  C: '#f078e2',
  c: '#a82cc7',
  D: '#591675',
  f: '#f5cfa6',
  F: '#d9a477',
  e: '#181120',
  Y: '#ffd99e',
  y: '#db8d44',
  a: '#8f5222',
  o: '#ff52cc',
  q: '#ffb0f4',
  h: '#fff7fe',
  P: '#eddcf2',
  p: '#b492c2',
};

const CANNON_LEGENDARY_PALETTE: Record<string, string> = {
  k: '#261c12',
  H: '#fffdf2',
  S: '#f2ebd7',
  s: '#cfc3a3',
  z: '#9e8e68',
  v: '#615130',
  w: '#bd8a26',
  W: '#f0c24d',
  u: '#7d5410',
  L: '#fff4bd',
  M: '#f2c349',
  m: '#b8821d',
  i: '#6e470b',
  E: '#9efff8',
  G: '#ffd447',
  g: '#e09a1d',
  d: '#9c5f08',
  C: '#ff9e4a',
  c: '#e0671d',
  D: '#8a3408',
  f: '#f7d5b0',
  F: '#dea97c',
  e: '#1f160f',
  Y: '#ffffd1',
  y: '#f2b824',
  a: '#a6700c',
  o: '#75fff4',
  q: '#fff594',
  h: '#ffffff',
  P: '#fffdf0',
  p: '#e8d8ad',
};

const MAGE_RARE_PALETTE: Record<string, string> = {
  k: '#1c1d2b',
  H: '#eef5ff',
  S: '#c8d8ed',
  s: '#92a8c7',
  z: '#5b7294',
  v: '#162d54',
  x: '#224782',
  B: '#9ee0ff',
  b: '#3b8ee0',
  n: '#1c4d8f',
  E: '#b5fbff',
  G: '#47c9ff',
  g: '#1a7ec2',
  f: '#f5cfa6',
  F: '#d9a477',
  e: '#181420',
  w: '#5a708c',
  W: '#90acc9',
  u: '#36465c',
  Y: '#e8f7ff',
  y: '#99c4eb',
  a: '#5579a3',
  C: '#b5fbff',
  c: '#47c9ff',
  t: '#1a7ec2',
  h: '#ffffff',
};

const MAGE_EPIC_PALETTE: Record<string, string> = {
  k: '#1d1424',
  H: '#c9b8db',
  S: '#9a82b5',
  s: '#6a5485',
  z: '#433359',
  v: '#26133b',
  x: '#4a2173',
  B: '#f5a8ff',
  b: '#a638e0',
  n: '#571982',
  E: '#ffc4fa',
  G: '#e052f5',
  g: '#9422bf',
  f: '#f5cfa6',
  F: '#d9a477',
  e: '#181120',
  w: '#6b4263',
  W: '#a66d98',
  u: '#3f223b',
  Y: '#ffdb9e',
  y: '#db8d44',
  a: '#8c5020',
  C: '#ff96ef',
  c: '#d93ee8',
  t: '#7d1ea3',
  h: '#fff7fe',
};

const MAGE_LEGENDARY_PALETTE: Record<string, string> = {
  k: '#261c12',
  H: '#fffdf2',
  S: '#f5eedc',
  s: '#d4c6a3',
  z: '#a39165',
  v: '#1f4d5c',
  x: '#2d7d8f',
  B: '#a6fff8',
  b: '#35bfb8',
  n: '#1c7878',
  E: '#fff9b5',
  G: '#ffd447',
  g: '#e09a1d',
  f: '#f7d5b0',
  F: '#dea97c',
  e: '#1f160f',
  w: '#bd8a26',
  W: '#f0c24d',
  u: '#7d5410',
  Y: '#ffffd1',
  y: '#f2b824',
  a: '#a6700c',
  C: '#9efff8',
  c: '#3ce0d8',
  t: '#198f8d',
  h: '#ffffff',
};

// ---------------- 1. ARCHER WATCHTOWER BASE ----------------
function buildArcherBase(flagPhase: 0 | 1 | 2 | 3, tier: TowerSkinTier): string[] {
  const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);
  const upgraded = tier !== 'common';

  // Cobblestone base (y=36..44, footing row 45)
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
  g.px(10, upgraded ? 43 : 44, 'M');
  g.px(29, 43, 'm');
  g.px(30, 44, 'M');
  if (upgraded) {
    g.rect(9, 36, 2, 3, 'y');
    g.px(9, 36, 'Y');
    g.rect(29, 36, 2, 3, 'r');
    g.px(29, 36, 'y');
  }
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
  g.px(11, 34, upgraded ? 'y' : 'I');
  g.rect(27, 34, 3, 2, 'i');
  g.px(28, 34, upgraded ? 'y' : 'I');
  g.rect(10, 25, 3, 2, 'i');
  g.rect(27, 25, 3, 2, 'i');
  if (upgraded) {
    g.px(11, 25, 'y');
    g.px(28, 25, 'y');
    // Emerald chevron shield crest mounted at center beam
    g.rect(17, 27, 6, 5, 'y');
    g.rect(18, 32, 4, 2, 'r');
    g.rect(18, 28, 4, 4, 'g');
    g.rect(18, 28, 2, 2, 'G');
    g.px(19, 32, 'G');
    g.px(19, 29, 'E');
    g.px(20, 30, 'Y');
  }

  // Crenellated timber deck
  g.rect(7, 21, 26, 3, 'w');
  g.rect(7, 20, 26, 1, 'L');
  g.rect(7, 23, 26, 1, 'u');
  for (const px of [11, 15, 19, 23, 27, 31]) g.line(px, 21, px, 23, 'u');
  g.rect(7, 19, 3, 4, 'W');
  g.rect(30, 19, 3, 4, 'w');
  if (upgraded) {
    g.px(7, 19, 'Y');
    g.px(8, 19, 'y');
    g.px(31, 19, 'y');
    g.px(32, 19, 'Y');
    g.rect(13, 19, 2, 1, 'y');
    g.rect(19, 19, 2, 1, 'Y');
    g.rect(25, 19, 2, 1, 'y');
    const lanternLit = flagPhase === 0 || flagPhase === 2;
    g.px(9, 25, 'u');
    g.px(9, 26, lanternLit ? 'Y' : 'o');
    g.px(30, 25, 'u');
    g.px(30, 26, lanternLit ? 'o' : 'Y');
  } else {
    g.px(7, 19, 'L');
    g.px(30, 19, 'L');
    g.rect(13, 19, 2, 1, 'W');
    g.rect(19, 19, 2, 1, 'W');
    g.rect(25, 19, 2, 1, 'W');
  }

  // Flag: Classic crimson pennant (common) vs Emerald & gold swallowtail banner (uncommon)
  g.line(7, 3, 7, 19, 'u');
  g.px(7, 2, 'y');
  if (upgraded) {
    g.px(7, 1, 'Y');
    if (flagPhase === 0) {
      g.rect(8, 3, 7, 4, 'g');
      g.rect(8, 3, 6, 1, 'Y');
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
  } else {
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
  }

  // Tier-specific architectural ornaments (rare / epic / legendary)
  const sparkHi = flagPhase === 0 || flagPhase === 2 ? 'E' : 'h';
  const sparkLo = flagPhase === 1 || flagPhase === 3 ? 'o' : 'Y';
  if (tier === 'rare') {
    // Twin forged-silver sapphire corner finials
    g.rect(5, 19, 2, 5, 'y');
    g.px(5, 18, 'Y');
    g.px(5, 17, sparkHi);
    g.rect(33, 19, 2, 5, 'y');
    g.px(34, 18, 'Y');
    g.px(34, 17, sparkHi);
    // Hanging sapphire pennant strips under deck
    g.rect(12, 24, 2, 6, 'g');
    g.px(12, 25, 'E');
    g.px(12, 30, 'Y');
    g.rect(26, 24, 2, 6, 'g');
    g.px(27, 25, 'E');
    g.px(27, 30, 'Y');
  } else if (tier === 'epic') {
    // Twin flaming amethyst braziers flanking the deck + spiked crown merlons
    g.rect(4, 21, 3, 2, 'y');
    g.px(5, 23, 'i');
    g.px(5, 20, 'G');
    g.px(4, 19, sparkLo);
    g.px(6, 19, 'G');
    g.px(5, 18, sparkHi);
    g.rect(33, 21, 3, 2, 'y');
    g.px(34, 23, 'i');
    g.px(34, 20, 'G');
    g.px(33, 19, 'G');
    g.px(35, 19, sparkLo);
    g.px(34, 18, sparkHi);
    // Spiked obsidian parapet horns
    g.px(13, 18, 'Y');
    g.px(19, 17, 'E');
    g.px(20, 17, 'Y');
    g.px(26, 18, 'Y');
    // Double imperial drapery
    g.rect(12, 24, 3, 7, 'g');
    g.px(13, 26, 'E');
    g.px(13, 31, 'Y');
    g.rect(25, 24, 3, 7, 'g');
    g.px(26, 26, 'E');
    g.px(26, 31, 'Y');
  } else if (tier === 'legendary') {
    // Winged sun-gold side crests + celestial cyan starlight flames
    g.rect(4, 20, 3, 3, 'y');
    g.px(3, 19, 'Y');
    g.px(4, 18, 'o');
    g.px(5, 17, sparkHi);
    g.px(6, 19, 'Y');
    g.rect(33, 20, 3, 3, 'y');
    g.px(36, 19, 'Y');
    g.px(35, 18, 'o');
    g.px(34, 17, sparkHi);
    g.px(33, 19, 'Y');
    // Gold-trimmed celestial drapes
    g.rect(12, 24, 3, 8, 'g');
    g.rect(12, 24, 1, 7, 'Y');
    g.px(13, 27, 'o');
    g.px(13, 32, 'h');
    g.rect(25, 24, 3, 8, 'g');
    g.rect(27, 24, 1, 7, 'Y');
    g.px(26, 27, 'o');
    g.px(26, 32, 'h');
    // Animated star-halo hovering above the watchtower banner pole
    const haloY = flagPhase === 1 || flagPhase === 3 ? 2 : 3;
    g.rect(17, haloY, 6, 1, 'Y');
    g.px(16, haloY + 1, 'y');
    g.px(23, haloY + 1, 'y');
    g.px(19, haloY - 1, sparkHi);
    g.px(20, haloY - 1, 'o');
    // Golden crown stone plinth trim
    g.rect(9, 36, 22, 1, 'Y');
    g.px(19, 37, 'o');
    g.px(20, 37, 'o');
  }

  g.outline('k');
  return g.toRows();
}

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
  tier: TowerSkinTier,
  stringVibX = 0,
) {
  const rx = shiftX;
  const upgraded = tier !== 'common';

  // Quiver + feathered arrows
  g.rect(14 + rx, 12 + bobY, 3, 6, 'u');
  g.px(15 + rx, 12 + bobY, upgraded ? 'y' : 'w');
  g.px(14 + rx, 10 + bobY, upgraded ? 'E' : 'b');
  g.px(15 + rx, 11 + bobY, 'b');

  // Hood tail & animated boots
  g.rect(15 + rx, 11 + bobY, 2, 3, 'd');
  g.rect(17 + rx - legStep, 18 + bobY, 2, 2, 'u');
  g.rect(20 + rx + legStep, 18 + bobY, 2, 2, 'u');

  // Tunic & belt
  g.rect(16 + rx, 14 + bobY, 7, 5, 'g');
  g.rect(16 + rx, 14 + bobY, 2, 4, 'd');
  g.rect(18 + rx, 14 + bobY, 4, 2, 'G');
  if (upgraded) g.px(18 + rx, 14 + bobY, 'Y');
  g.rect(16 + rx, 17 + bobY, 7, 1, 'u');
  if (upgraded) g.px(19 + rx, 17 + bobY, 'r');
  g.px(20 + rx, 17 + bobY, upgraded ? 'Y' : 'y');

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

  // Hood cap
  g.rect(16 + rx, 6 + bobY, 7, 3, 'g');
  g.rect(17 + rx, 5 + bobY, 5, 1, 'G');
  g.rect(16 + rx, 7 + bobY, 2, 2, 'd');
  g.px(22 + rx, 8 + bobY, upgraded ? 'y' : 'g');
  g.rect(18 + rx, 6 + bobY, 4, 1, upgraded ? 'E' : 'G');
  if (upgraded) {
    g.px(16 + rx, 5 + bobY, 'Y');
    g.px(15 + rx, 4 + bobY, 'E');
  }

  // Recurve bow + arrow
  const tipFlex = Math.floor(bowDraw / 2);
  const bx = 24 + rx;
  const by = 14 + bobY + bowRaiseY;
  const frontX = bx + 2 + (bowDraw > 2 ? 1 : 0);
  const strX = bx - bowDraw + stringVibX;

  g.line(bx, by - 4 + (tipFlex > 1 ? 1 : 0), frontX, by - 1, bowDraw >= 4 ? (upgraded ? 'Y' : 'L') : 'W');
  g.line(frontX, by, bx, by + 4 - (tipFlex > 1 ? 1 : 0), 'w');
  if (upgraded) {
    g.px(bx, by - 4 + (tipFlex > 1 ? 1 : 0), 'y');
    g.px(bx, by + 4 - (tipFlex > 1 ? 1 : 0), 'y');
  }
  g.line(bx, by - 4 + (tipFlex > 1 ? 1 : 0), strX, by, 'b');
  g.line(strX, by, bx, by + 4 - (tipFlex > 1 ? 1 : 0), 'b');

  if (arrowNocked) {
    const tipX = Math.min(35, strX + 10);
    g.line(strX, by, tipX, by, bowDraw >= 4 ? 'L' : 'u');
    g.px(tipX, by, bowDraw >= 4 ? 'h' : upgraded ? 'E' : 'H');
    g.px(strX, by - 1, upgraded ? 'G' : 'b');
    if (bowDraw >= 4) {
      g.px(tipX - 1, by - 1, 'q');
      g.px(tipX - 1, by + 1, upgraded ? 'Y' : 'y');
    }
    if (bowDraw === 5) {
      g.px(tipX + 1, by, 'h');
      g.px(tipX, by - 1, upgraded ? 'E' : 'q');
    }
  }
  g.px(frontX - 1, by, 'f');
  if (bowDraw > 0) g.px(strX + 1, by, 'f');

  if (releaseFlash === 1) {
    g.line(frontX + 2, by, Math.min(38, frontX + 10), by, 'q');
    g.rect(Math.min(35, frontX + 4), by - 1, 3, 3, 'h');
    g.px(frontX + 3, by - 2, upgraded ? 'Y' : 'y');
    g.px(Math.min(37, frontX + 7), by - 2, upgraded ? 'E' : 'q');
    g.px(frontX + 3, by + 2, upgraded ? 'Y' : 'y');
    g.px(Math.min(37, frontX + 7), by + 2, upgraded ? 'E' : 'q');
  } else if (releaseFlash === 2) {
    g.px(Math.min(37, frontX + 6), by - 2, upgraded ? 'E' : 'q');
    g.px(Math.min(38, frontX + 8), by, 'h');
    g.px(Math.min(37, frontX + 6), by + 2, upgraded ? 'Y' : 'y');
    g.px(frontX + 4, by, 'q');
  } else if (releaseFlash === 3) {
    g.px(Math.min(36, frontX + 5), by - 1, upgraded ? 'Y' : 'y');
    g.px(Math.min(36, frontX + 5), by + 1, upgraded ? 'E' : 'y');
  }
}

function buildArcherCharAnims(tier: TowerSkinTier): Record<SpriteAnimState, string[][]> {
  const idleBob = [0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0];
  const idle = Array.from({ length: 15 }, (_, f) => {
    const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);
    drawArcherBody(g, 0, idleBob[f], 0, f === 10 || f === 11, 0, 0, false, 0, tier);
    g.outline('k');
    return g.toRows();
  });

  const walkShift = [-2, -2, -1, 0, 1, 2, 2, 2, 1, 0, -1, -2, -2, -1, 0];
  const walkStep = [0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 0];
  const walk = Array.from({ length: 15 }, (_, f) => {
    const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);
    drawArcherBody(g, walkShift[f], f % 3 === 1 ? -1 : 0, walkStep[f], false, 0, 0, true, 0, tier);
    g.outline('k');
    return g.toRows();
  });

  const attack = Array.from({ length: 15 }, (_, f) => {
    const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);
    let rx = 0;
    let bobY = 0;
    let draw = 0;
    let raise = 0;
    let nocked = false;
    let flash = 0;
    let vib = 0;

    if (f === 0) { raise = 1; }
    else if (f === 1) { raise = 0; }
    else if (f === 2) { raise = -1; nocked = true; draw = 0; }
    else if (f === 3) { raise = 0; nocked = true; draw = 1; }
    else if (f === 4) { nocked = true; draw = 2; }
    else if (f === 5) { nocked = true; draw = 3; }
    else if (f === 6) { nocked = true; draw = 4; }
    else if (f === 7) { rx = -1; nocked = true; draw = 4; }
    else if (f === 8) { rx = -1; nocked = true; draw = 5; }
    else if (f === 9) { rx = -1; nocked = true; draw = 5; }
    else if (f === 10) { rx = -2; flash = 1; vib = 2; }
    else if (f === 11) { rx = -1; bobY = 1; flash = 2; vib = -2; }
    else if (f === 12) { flash = 3; vib = 1; }
    else if (f === 13) { raise = 1; vib = -1; }

    drawArcherBody(g, rx, bobY, 0, f === 10, draw, raise, nocked, flash, tier, vib);
    g.outline('k');
    return g.toRows();
  });

  const die = Array.from({ length: 5 }, (_, f) => {
    const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);
    if (f === 0) drawArcherBody(g, -2, -1, 0, true, 0, 1, false, 0, tier);
    else if (f === 1) drawArcherBody(g, -1, 2, 0, true, 0, 2, false, 0, tier);
    else if (f === 2) { g.rect(14, 16, 12, 4, 'g'); g.rect(15, 14, 8, 3, 'd'); g.px(19, 15, 'f'); }
    else if (f === 3) { g.rect(16, 17, 7, 2, 'd'); g.px(14, 14, 'q'); g.px(23, 13, 'Y'); }
    else { g.px(17, 16, 'g'); g.px(21, 14, 'Y'); }
    g.outline('k');
    return g.toRows();
  });

  return { idle, walk, attack, die };
}

// ---------------- 2. CANNON BASTION BASE ----------------
function buildCannonBase(phase: 0 | 1 | 2 | 3, tier: TowerSkinTier): string[] {
  const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);
  const upgraded = tier !== 'common';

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

  // Iron reinforcing band(s)
  const bandY = upgraded ? 31 : 32;
  g.rect(7, bandY, 26, 2, 'm');
  g.rect(7, bandY, 18, 1, 'M');
  g.rect(7, bandY + 1, 26, 1, 'i');
  for (const rx of [9, 13, 17, 21, 25, 29]) g.px(rx, bandY, upgraded ? 'Y' : 'L');
  if (upgraded) {
    g.rect(7, 36, 26, 1, 'i');
    for (const rx of [10, 14, 26, 29]) g.px(rx, 36, 'y');
    // Hanging emerald war-banner drapes flanking the bastion door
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
  }

  // Arched oak bastion door
  g.rect(17, 37, 6, 7, 'w');
  g.rect(18, 36, 4, 1, upgraded ? 'y' : 'w');
  if (upgraded) g.rect(19, 36, 2, 1, 'Y');
  g.rect(17, 37, 1, 7, 'u');
  g.rect(22, 37, 1, 7, 'u');
  g.line(19, 37, 19, 43, 'W');
  g.rect(17, 38, 3, 1, 'i');
  g.rect(17, 41, 3, 1, 'i');
  g.px(21, 40, upgraded ? 'Y' : 'y');
  g.rect(17, 43, 6, 1, 'u');

  // Embrasure slits
  g.rect(12, upgraded ? 26 : 27, 2, 4, 'v');
  g.rect(26, upgraded ? 26 : 27, 2, 4, 'v');
  if (phase === 1 || phase === 3) {
    g.px(12, upgraded ? 28 : 29, 'o');
    g.px(26, upgraded ? 28 : 29, 'o');
    if (upgraded) {
      g.px(13, 27, 'q');
      g.px(27, 27, 'q');
    }
  } else if (upgraded) {
    g.px(12, 29, 'o');
    g.px(26, 29, 'o');
  }

  // Parapet crown & merlons
  g.rect(6, 22, 28, 3, 'S');
  g.rect(6, 21, 28, 1, 'H');
  g.rect(6, 24, 28, 1, 'z');
  g.rect(28, 22, 6, 3, 'z');
  if (upgraded) g.rect(7, 23, 26, 1, 'y');
  for (const mx of [6, 14, 22, 29]) {
    g.rect(mx, 19, 5, 3, 'S');
    g.rect(mx, 19, 4, 1, 'H');
    if (upgraded) g.px(mx, 19, 'Y');
    g.px(mx + 4, 21, 'z');
  }
  if (upgraded) {
    g.rect(18, 21, 4, 3, 'g');
    g.px(19, 21, 'E');
    g.px(20, 22, 'Y');
  }

  // Tier-specific bastion fortifications (rare / epic / legendary)
  const cGlow = phase === 0 || phase === 2 ? 'E' : 'h';
  const cFlame = phase === 1 || phase === 3 ? 'o' : 'Y';
  if (tier === 'rare') {
    // Twin forged-silver corner turret finials with sapphire beacons
    g.rect(4, 21, 2, 5, 'y');
    g.px(4, 20, 'Y');
    g.px(4, 19, cGlow);
    g.rect(34, 21, 2, 5, 'y');
    g.px(35, 20, 'Y');
    g.px(35, 19, cGlow);
    // Silver shield studs on parapet
    g.px(8, 23, 'E');
    g.px(31, 23, 'E');
    g.px(19, 20, 'E');
  } else if (tier === 'epic') {
    // Obsidian horn spikes + twin blazing amethyst fire-pots
    g.rect(3, 21, 3, 2, 'y');
    g.px(4, 23, 'i');
    g.px(4, 20, 'G');
    g.px(3, 19, cFlame);
    g.px(5, 19, 'G');
    g.px(4, 18, cGlow);
    g.rect(34, 21, 3, 2, 'y');
    g.px(35, 23, 'i');
    g.px(35, 20, 'G');
    g.px(34, 19, 'G');
    g.px(36, 19, cFlame);
    g.px(35, 18, cGlow);
    // Spiked battlements
    g.px(8, 18, 'Y');
    g.px(16, 18, 'E');
    g.px(24, 18, 'E');
    g.px(31, 18, 'Y');
    // Glowing amethyst core eye above bastion arch
    g.rect(18, 33, 4, 2, 'd');
    g.px(19, 33, 'E');
    g.px(20, 33, cFlame);
  } else if (tier === 'legendary') {
    // Winged sun-gold citadel horns + twin celestial star braziers
    g.rect(3, 20, 3, 4, 'y');
    g.px(2, 19, 'Y');
    g.px(3, 18, 'o');
    g.px(4, 17, cGlow);
    g.px(5, 19, 'Y');
    g.rect(34, 20, 3, 4, 'y');
    g.px(37, 19, 'Y');
    g.px(36, 18, 'o');
    g.px(35, 17, cGlow);
    g.px(34, 19, 'Y');
    // Gold fortress crown merlon tips
    for (const mx of [8, 16, 24, 31]) g.px(mx, 18, 'Y');
    // Radiant golden sun-shield above bastion gate
    g.rect(18, 32, 4, 3, 'Y');
    g.px(19, 33, 'o');
    g.px(20, 33, 'h');
    // Gold plinth base molding
    g.rect(7, 38, 26, 1, 'Y');
    // Floating imperial star-crest halo above parapet
    const haloY = phase === 1 || phase === 3 ? 2 : 3;
    g.rect(16, haloY, 8, 1, 'Y');
    g.px(15, haloY + 1, 'y');
    g.px(24, haloY + 1, 'y');
    g.px(19, haloY - 1, cGlow);
    g.px(20, haloY - 1, 'o');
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
  fuseLevel: number,
  blastLevel: number,
  smokeShift: number,
  tier: TowerSkinTier,
) {
  const upgraded = tier !== 'common';

  // Gunner tunic
  g.rect(10 + gx, 15 + gy, 7, 5, 'c');
  g.rect(10 + gx, 15 + gy, 5, 2, 'C');
  if (upgraded) {
    g.px(10 + gx, 15 + gy, 'Y');
    g.px(16 + gx, 15 + gy, 'y');
  }
  g.rect(10 + gx, 19 + gy, 7, 1, 'D');
  // Head
  g.rect(11 + gx, 11 + gy, 5, 4, 'f');
  g.px(11 + gx, 14 + gy, 'F');
  if (!blink) {
    g.px(13 + gx, 13 + gy, 'e');
    g.px(15 + gx, 13 + gy, 'e');
  }
  // Helmet
  g.rect(9 + gx, 9 + gy, 9, 2, 'm');
  g.rect(10 + gx, 7 + gy, 7, 2, 'M');
  g.rect(11 + gx, 6 + gy, 5, 1, 'L');
  g.rect(10 + gx, 10 + gy, 7, 1, 'y');
  g.px(12 + gx, 10 + gy, 'Y');
  g.px(15 + gx, 10 + gy, 'Y');
  if (upgraded) {
    g.px(12 + gx, 5 + gy, 'G');
    g.px(11 + gx, 4 + gy, 'E');
    g.px(13 + gx, 5 + gy, 'g');
  }

  // Cannon barrel
  const r = -recoil;
  g.rect(20 + r, 13, 12, 6, 'm');
  g.rect(20 + r, 12, 12, 2, 'M');
  g.rect(21 + r, 12, 8, 1, 'L');
  g.rect(20 + r, 17, 12, 2, 'i');
  if (upgraded) {
    g.rect(24 + r, 12, 2, 7, 'g');
    g.px(24 + r, 13, 'E');
    g.px(25 + r, 12, 'G');
    g.rect(27 + r, 12, 1, 7, 'y');
  } else {
    g.rect(25 + r, 12, 2, 7, 'i');
  }
  g.rect(31 + r, 11, 2, 9, 'y');
  g.rect(31 + r, 11, 1, 5, 'Y');
  g.rect(33 + r, 13, 1, 5, 'v');

  // Carriage & wheel
  g.rect(20, 17, 8, 3, 'u');
  g.rect(21, 16, 5, 4, 'w');
  g.rect(22, 17, 3, 2, 'W');
  g.px(23, 18, upgraded ? 'Y' : 'y');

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

function buildCannonCharAnims(tier: TowerSkinTier): Record<SpriteAnimState, string[][]> {
  const idle = Array.from({ length: 15 }, (_, f) => {
    const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);
    const gy = f >= 4 && f <= 8 ? 1 : 0;
    drawCannonCrew(g, 0, gy, f === 11, 0, f % 6 < 3 ? 1 : 2, 0, 0, tier);
    g.outline('k');
    return g.toRows();
  });

  const walk = Array.from({ length: 15 }, (_, f) => {
    const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);
    const gx = Math.round(Math.sin((f / 15) * Math.PI * 2) * 1.5);
    drawCannonCrew(g, gx, f % 4 === 1 ? -1 : 0, false, 0, 1, 0, 0, tier);
    g.outline('k');
    return g.toRows();
  });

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
    else if (f === 13) { recoil = 0; fuse = 0; blast = 4; smoke = 3; }

    drawCannonCrew(g, gx, gy, f === 9 || f === 10, recoil, fuse, blast, smoke, tier);
    g.outline('k');
    return g.toRows();
  });

  const die = Array.from({ length: 5 }, (_, f) => {
    const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);
    if (f === 0) drawCannonCrew(g, -2, -1, true, 2, 0, 1, 0, tier);
    else if (f === 1) drawCannonCrew(g, -1, 2, true, 1, 0, 4, 1, tier);
    else if (f === 2) { g.rect(12, 15, 16, 5, 'm'); g.rect(14, 13, 10, 2, 'c'); }
    else if (f === 3) { g.rect(14, 17, 11, 2, 'i'); g.px(16, 13, 'o'); g.px(24, 12, 'P'); }
    else { g.px(18, 16, 'm'); g.px(22, 13, 'P'); }
    g.outline('k');
    return g.toRows();
  });

  return { idle, walk, attack, die };
}

// ---------------- 3. MAGE SPIRE BASE ----------------
function buildMageBase(phase: 0 | 1 | 2 | 3, tier: TowerSkinTier): string[] {
  const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);
  const upgraded = tier !== 'common';

  g.rect(9, 38, 22, 7, 's');
  g.rect(9, 38, 22, 1, upgraded ? 'Y' : 'H');
  g.rect(9, 43, 22, 2, 'z');
  g.rect(26, 38, 5, 7, 'z');
  g.rect(9, 44, 22, 1, 'v');
  if (upgraded) {
    g.rect(9, 39, 2, 5, 'y');
    g.rect(29, 39, 2, 5, 'a');
  }

  g.rect(11, 24, 18, 14, 'S');
  g.rect(11, 24, 7, 14, 'H');
  g.rect(24, 24, 5, 14, 'z');
  g.rect(12, 24, 16, 14, 'S');
  g.rect(12, 24, 5, 14, 'H');
  g.rect(23, 24, 5, 14, 's');
  g.rect(26, 24, 2, 14, 'z');
  for (const ry of [27, 31, 35, 39, 42]) g.line(11, ry, 28, ry, 's');
  for (const bx of [15, 24]) g.line(bx, 38, bx, 43, 'z');

  if (upgraded) {
    const sideGlow = phase === 1 || phase === 3 ? 'E' : 'G';
    g.rect(12, 27, 2, 8, 'g');
    g.px(12, 28, sideGlow);
    g.px(12, 31, 'G');
    g.px(12, 34, 'y');
    g.rect(26, 27, 2, 8, 'g');
    g.px(26, 28, sideGlow);
    g.px(26, 31, 'G');
    g.px(26, 34, 'y');
  }

  // Ornate rune doorway
  g.rect(16, upgraded ? 28 : 29, 8, upgraded ? 10 : 9, 'v');
  if (upgraded) {
    g.rect(17, 26, 6, 2, 'y');
    g.px(19, 26, 'Y');
    g.px(20, 26, 'Y');
  } else {
    g.rect(17, 27, 6, 2, 'v');
  }
  g.rect(17, 29, 6, 8, 'x');
  const runeMain = phase === 2 ? 'h' : phase === 1 || phase === 3 ? (upgraded ? 'E' : 'C') : upgraded ? 'G' : 'c';
  const runeSide = upgraded ? (phase === 2 ? 'G' : 'C') : phase === 2 ? 'C' : 't';
  g.line(19, 30, 20, 30, runeSide);
  g.line(19, 31, 20, 34, runeMain);
  g.px(18, 32, runeSide);
  g.px(21, 32, runeSide);
  g.px(20, 35, upgraded ? 'G' : runeSide);

  // Balcony collar
  g.rect(8, 22, 24, 3, 'b');
  g.rect(8, 21, 24, 1, 'B');
  g.rect(8, 24, 24, 1, 'n');
  g.rect(27, 22, 5, 3, 'n');
  g.rect(9, 20, 22, 1, 'y');
  g.rect(11, 20, 10, 1, 'Y');
  g.px(19, 22, 'Y');
  g.px(20, 22, upgraded ? 'E' : 'y');
  if (upgraded) {
    const sideGlow = phase === 1 || phase === 3 ? 'E' : 'G';
    g.rect(8, 18, 2, 3, 'y');
    g.px(8, 17, sideGlow);
    g.rect(30, 18, 2, 3, 'y');
    g.px(31, 17, sideGlow);
  }

  // Tier-specific astral spire ornaments (rare / epic / legendary)
  const mGlow = phase === 0 || phase === 2 ? 'E' : 'h';
  const mOrb = phase === 1 || phase === 3 ? 'o' : 'C';
  if (tier === 'rare') {
    // Twin floating sapphire prism pylons flanking the spire
    const floatY = phase === 1 || phase === 3 ? 13 : 14;
    g.rect(6, floatY, 2, 4, 'g');
    g.px(6, floatY, 'E');
    g.px(7, floatY + 1, 'h');
    g.px(6, floatY + 4, 'y');
    g.rect(32, floatY, 2, 4, 'g');
    g.px(32, floatY, 'E');
    g.px(33, floatY + 1, 'h');
    g.px(33, floatY + 4, 'y');
    // Silver balcony drop finials
    g.px(8, 25, 'Y');
    g.px(31, 25, 'Y');
  } else if (tier === 'epic') {
    // Twin blazing amethyst braziers flanking the balcony
    g.rect(4, 19, 3, 2, 'y');
    g.px(5, 21, 'y');
    g.px(5, 18, 'G');
    g.px(4, 17, mOrb);
    g.px(6, 17, 'G');
    g.px(5, 16, mGlow);
    g.rect(33, 19, 3, 2, 'y');
    g.px(34, 21, 'y');
    g.px(34, 18, 'G');
    g.px(33, 17, 'G');
    g.px(35, 17, mOrb);
    g.px(34, 16, mGlow);
    // Floating obsidian arcane shard above doorway
    g.rect(19, 23, 2, 2, 'G');
    g.px(19, 23, mGlow);
    g.px(20, 24, 'y');
    // Base corner spikes
    g.rect(7, 40, 2, 4, 'g');
    g.px(7, 40, 'E');
    g.rect(31, 40, 2, 4, 'g');
    g.px(32, 40, 'E');
  } else if (tier === 'legendary') {
    // Celestial white-gold astral wing spires & orbiting star-crystals
    const floatY = phase === 1 || phase === 3 ? 11 : 12;
    g.rect(5, 17, 2, 5, 'y');
    g.px(4, 16, 'Y');
    g.rect(33, 17, 2, 5, 'y');
    g.px(35, 16, 'Y');
    // Orbiting twin cyan star-crystals
    g.rect(5, floatY, 2, 3, 'b');
    g.px(5, floatY, 'h');
    g.px(6, floatY + 1, 'C');
    g.rect(33, floatY, 2, 3, 'b');
    g.px(33, floatY, 'h');
    g.px(34, floatY + 1, 'C');
    // Floating radiant sun-halo above the wizard crown
    const haloY = phase === 1 || phase === 3 ? 2 : 3;
    g.rect(15, haloY, 10, 1, 'Y');
    g.px(14, haloY + 1, 'y');
    g.px(25, haloY + 1, 'y');
    g.px(19, haloY - 1, 'h');
    g.px(20, haloY - 1, 'C');
    g.px(17, haloY + 1, 'C');
    g.px(22, haloY + 1, 'C');
    // Golden temple plinth molding
    g.rect(9, 38, 22, 1, 'Y');
    g.px(19, 39, 'C');
    g.px(20, 39, 'C');
    // Glowing star-gem on balcony center
    g.px(19, 22, 'h');
    g.px(20, 22, 'C');
  }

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
  tier: TowerSkinTier,
) {
  const rx = shiftX;
  const upgraded = tier !== 'common';

  // Robe & belt
  g.rect(14 + rx, 14 + bobY, 9, 6, 'b');
  g.rect(14 + rx, 14 + bobY, 3, 5, 'B');
  g.rect(21 + rx, 14 + bobY, 2, 5, 'n');
  if (upgraded) {
    g.rect(14 + rx, 14 + bobY, 9, 1, 'g');
    g.px(15 + rx, 14 + bobY, 'G');
    g.px(21 + rx, 14 + bobY, 'G');
  }
  g.rect(14 + rx, 17 + bobY, 9, 1, 'y');
  if (upgraded) g.px(18 + rx, 17 + bobY, 'E');
  g.px(19 + rx, 17 + bobY, 'Y');

  // Face
  g.rect(15 + rx, 10 + bobY, 7, 4, 'f');
  g.px(15 + rx, 13 + bobY, 'F');
  if (!blink) {
    g.px(18 + rx, 12 + bobY, 'e');
    g.px(20 + rx, 12 + bobY, 'e');
  }

  // Wizard hat
  g.rect(12 + rx, 9 + bobY, 13, 2, 'n');
  g.rect(13 + rx, 9 + bobY, 10, 1, 'b');
  g.rect(15 + rx, 6 + bobY, 7, 3, 'b');
  if (upgraded) {
    g.rect(16 + rx, 3 + bobY, 5, 3, 'b');
    g.rect(17 + rx, 1 + bobY, 3, 2, 'B');
    g.px(18 + rx, 0 + bobY, 'Y');
    g.rect(15 + rx, 8 + bobY, 7, 1, 'y');
    g.px(18 + rx, 8 + bobY, 'E');
    g.px(18 + rx, 5 + bobY, 'Y');
  } else {
    g.rect(16 + rx, 4 + bobY, 5, 2, 'b');
    g.rect(17 + rx, 2 + bobY, 3, 2, 'B');
    g.px(18 + rx, 1 + bobY, 'B');
    g.rect(15 + rx, 8 + bobY, 7, 1, 'y');
    g.px(18 + rx, 6 + bobY, 'Y');
  }

  // Staff + crystal orb
  const sx = 28 + rx + (orbLevel === 4 ? 1 : 0);
  const sy = 9 - staffRaise;
  g.line(sx, sy, sx, Math.min(20, 20 - staffRaise + 1), 'w');
  g.line(sx, sy, sx, Math.min(16, sy + 7), 'W');
  g.px(sx, Math.min(20, 20 - staffRaise), upgraded ? 'y' : 'u');
  g.px(sx - 1, sy, upgraded ? 'Y' : 'y');
  g.px(sx + 1, sy, upgraded ? 'Y' : 'y');
  if (upgraded) g.px(sx, sy + 1, 'y');

  const orbCore = upgraded ? 'G' : 'c';
  const orbHi = upgraded ? 'E' : 'C';
  const orbDark = upgraded ? 'g' : 't';
  const cy = sy - 3;
  if (orbLevel === 0) {
    g.rect(sx - 1, cy - 1, 3, 3, orbCore);
    g.px(sx, cy - 2, orbHi);
    g.px(sx, cy, 'h');
    g.px(sx, cy + 2, orbDark);
  } else if (orbLevel === 1) {
    g.rect(sx - 1, cy - 2, 3, 3, orbCore);
    g.px(sx, cy - 3, orbHi);
    g.px(sx, cy - 1, 'h');
    g.px(sx + 2, cy - 1, 'C');
  } else if (orbLevel === 2) {
    g.rect(sx - 2, cy - 1, 5, 4, orbDark);
    g.rect(sx - 1, cy - 1, 3, 3, orbHi);
    g.px(sx, cy, 'h');
    const ox = Math.round(Math.cos(orbitAngle) * 4);
    const oy = Math.round(Math.sin(orbitAngle) * 3);
    g.px(sx + ox, cy + oy, 'h');
    g.px(sx - ox, cy - oy, 'C');
  } else if (orbLevel === 3) {
    g.rect(sx - 2, cy - 2, 5, 5, orbDark);
    g.rect(sx - 1, cy - 1, 3, 3, orbHi);
    g.px(sx, cy, 'h');
    g.px(sx, cy - 4, 'h');
    g.px(sx - 4, cy, 'C');
    g.px(sx + 4, cy, orbCore);
    g.px(sx - 2, cy - 3, 'h');
    g.px(sx + 2, cy - 3, upgraded ? 'Y' : 'h');
  } else if (orbLevel === 4) {
    g.rect(sx - 1, cy - 3, 6, 6, orbCore);
    g.rect(sx, cy - 2, 5, 4, orbHi);
    g.rect(sx + 1, cy - 1, 3, 2, 'h');
    g.px(sx + 6, cy - 2, 'h');
    g.px(sx + 7, cy, 'C');
    g.px(sx + 6, cy + 2, 'h');
    g.px(sx + 2, cy - 4, upgraded ? 'Y' : 'C');
    g.px(sx + 2, cy + 4, orbCore);
  } else {
    g.rect(sx, cy - 1, 4, 3, orbHi);
    g.px(sx + 5, cy - 2, 'h');
    g.px(sx + 6, cy + 1, 'C');
    g.px(sx - 2, cy, orbDark);
  }
}

function buildMageCharAnims(tier: TowerSkinTier): Record<SpriteAnimState, string[][]> {
  const idle = Array.from({ length: 15 }, (_, f) => {
    const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);
    const bob = f >= 4 && f <= 9 ? 1 : 0;
    drawMageWizard(g, 0, bob, f === 12, 0, bob, (f / 15) * Math.PI * 2, tier);
    g.outline('k');
    return g.toRows();
  });

  const walk = Array.from({ length: 15 }, (_, f) => {
    const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);
    const rx = Math.round(Math.sin((f / 15) * Math.PI * 2) * 1.5);
    drawMageWizard(g, rx, f % 3 === 1 ? -1 : 0, false, 0, 1, (f / 15) * Math.PI * 2, tier);
    g.outline('k');
    return g.toRows();
  });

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
    else if (f === 9) { raise = 3; orb = 4; }
    else if (f === 10) { rx = -1; bob = 1; raise = 2; orb = 4; }
    else if (f === 11) { raise = 2; orb = 5; }
    else if (f === 12) { raise = 1; orb = 5; }
    else if (f === 13) { raise = 1; orb = 1; }

    drawMageWizard(g, rx, bob, f === 9, raise, orb, ang, tier);
    g.outline('k');
    return g.toRows();
  });

  const die = Array.from({ length: 5 }, (_, f) => {
    const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);
    if (f === 0) drawMageWizard(g, -2, -1, true, 0, 5, 0, tier);
    else if (f === 1) drawMageWizard(g, -1, 2, true, 0, 0, 0, tier);
    else if (f === 2) { g.rect(14, 15, 11, 5, 'b'); g.rect(15, 13, 8, 2, 'n'); g.px(25, 14, 'E'); }
    else if (f === 3) { g.rect(15, 17, 9, 2, 'n'); g.px(16, 13, 'G'); g.px(23, 12, 'h'); }
    else { g.px(19, 16, 'b'); g.px(22, 13, 'E'); }
    g.outline('k');
    return g.toRows();
  });

  return { idle, walk, attack, die };
}

const ARCHER_PALETTES: Record<TowerSkinTier, Record<string, string>> = {
  common: ARCHER_COMMON_PALETTE,
  uncommon: ARCHER_UNCOMMON_PALETTE,
  rare: ARCHER_RARE_PALETTE,
  epic: ARCHER_EPIC_PALETTE,
  legendary: ARCHER_LEGENDARY_PALETTE,
};

const CANNON_PALETTES: Record<TowerSkinTier, Record<string, string>> = {
  common: CANNON_COMMON_PALETTE,
  uncommon: CANNON_UNCOMMON_PALETTE,
  rare: CANNON_RARE_PALETTE,
  epic: CANNON_EPIC_PALETTE,
  legendary: CANNON_LEGENDARY_PALETTE,
};

const MAGE_PALETTES: Record<TowerSkinTier, Record<string, string>> = {
  common: MAGE_COMMON_PALETTE,
  uncommon: MAGE_UNCOMMON_PALETTE,
  rare: MAGE_RARE_PALETTE,
  epic: MAGE_EPIC_PALETTE,
  legendary: MAGE_LEGENDARY_PALETTE,
};

function buildTowerSpec(id: TowerTypeId, tier: TowerSkinTier): PixelTowerSpec {
  if (id === 'archer') {
    const baseFrames = [0, 1, 2, 3].map((p) => buildArcherBase(p as 0 | 1 | 2 | 3, tier));
    const charAnims = buildArcherCharAnims(tier);
    return {
      id,
      label: 'Tháp Cung',
      width: PIXEL_TOWER_WIDTH,
      height: PIXEL_TOWER_HEIGHT,
      fps: 12,
      palette: ARCHER_PALETTES[tier],
      baseFrames,
      charAnims,
      frames: charAnims.attack.map((ch, i) => compositeGrid(baseFrames[i % 4], ch, PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT)),
    };
  }
  if (id === 'cannon') {
    const baseFrames = [0, 1, 2, 3].map((p) => buildCannonBase(p as 0 | 1 | 2 | 3, tier));
    const charAnims = buildCannonCharAnims(tier);
    return {
      id,
      label: 'Tháp Pháo',
      width: PIXEL_TOWER_WIDTH,
      height: PIXEL_TOWER_HEIGHT,
      fps: 12,
      palette: CANNON_PALETTES[tier],
      baseFrames,
      charAnims,
      frames: charAnims.attack.map((ch, i) => compositeGrid(baseFrames[i % 4], ch, PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT)),
    };
  }
  const baseFrames = [0, 1, 2, 3].map((p) => buildMageBase(p as 0 | 1 | 2 | 3, tier));
  const charAnims = buildMageCharAnims(tier);
  return {
    id,
    label: 'Tháp Phép',
    width: PIXEL_TOWER_WIDTH,
    height: PIXEL_TOWER_HEIGHT,
    fps: 12,
    palette: MAGE_PALETTES[tier],
    baseFrames,
    charAnims,
    frames: charAnims.attack.map((ch, i) => compositeGrid(baseFrames[i % 4], ch, PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT)),
  };
}

// ---------------- BUILD ALL 5 TIERS (Phổ biến -> Huyền thoại) ----------------
export const PIXEL_TOWER_SPECS_BY_TIER: Record<TowerSkinTier, Record<TowerTypeId, PixelTowerSpec>> = {
  common: {
    archer: buildTowerSpec('archer', 'common'),
    cannon: buildTowerSpec('cannon', 'common'),
    mage: buildTowerSpec('mage', 'common'),
  },
  uncommon: {
    archer: buildTowerSpec('archer', 'uncommon'),
    cannon: buildTowerSpec('cannon', 'uncommon'),
    mage: buildTowerSpec('mage', 'uncommon'),
  },
  rare: {
    archer: buildTowerSpec('archer', 'rare'),
    cannon: buildTowerSpec('cannon', 'rare'),
    mage: buildTowerSpec('mage', 'rare'),
  },
  epic: {
    archer: buildTowerSpec('archer', 'epic'),
    cannon: buildTowerSpec('cannon', 'epic'),
    mage: buildTowerSpec('mage', 'epic'),
  },
  legendary: {
    archer: buildTowerSpec('archer', 'legendary'),
    cannon: buildTowerSpec('cannon', 'legendary'),
    mage: buildTowerSpec('mage', 'legendary'),
  },
};

/** Default export uses upgraded Thông thường specs */
export const PIXEL_TOWER_SPECS: Record<TowerTypeId, PixelTowerSpec> =
  PIXEL_TOWER_SPECS_BY_TIER.uncommon;

export function getTowerSpecForRarity(
  typeId: TowerTypeId,
  rarity: TowerRarityId = 'uncommon',
): PixelTowerSpec {
  return PIXEL_TOWER_SPECS_BY_TIER[resolveTowerSkinTier(rarity)][typeId];
}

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

type TowerLayerData = ReturnType<typeof renderTowerLayerSet>;

export const PIXEL_TOWER_LAYERS_BY_TIER: Record<TowerSkinTier, Record<TowerTypeId, TowerLayerData>> = {
  common: {
    archer: renderTowerLayerSet(PIXEL_TOWER_SPECS_BY_TIER.common.archer),
    cannon: renderTowerLayerSet(PIXEL_TOWER_SPECS_BY_TIER.common.cannon),
    mage: renderTowerLayerSet(PIXEL_TOWER_SPECS_BY_TIER.common.mage),
  },
  uncommon: {
    archer: renderTowerLayerSet(PIXEL_TOWER_SPECS_BY_TIER.uncommon.archer),
    cannon: renderTowerLayerSet(PIXEL_TOWER_SPECS_BY_TIER.uncommon.cannon),
    mage: renderTowerLayerSet(PIXEL_TOWER_SPECS_BY_TIER.uncommon.mage),
  },
  rare: {
    archer: renderTowerLayerSet(PIXEL_TOWER_SPECS_BY_TIER.rare.archer),
    cannon: renderTowerLayerSet(PIXEL_TOWER_SPECS_BY_TIER.rare.cannon),
    mage: renderTowerLayerSet(PIXEL_TOWER_SPECS_BY_TIER.rare.mage),
  },
  epic: {
    archer: renderTowerLayerSet(PIXEL_TOWER_SPECS_BY_TIER.epic.archer),
    cannon: renderTowerLayerSet(PIXEL_TOWER_SPECS_BY_TIER.epic.cannon),
    mage: renderTowerLayerSet(PIXEL_TOWER_SPECS_BY_TIER.epic.mage),
  },
  legendary: {
    archer: renderTowerLayerSet(PIXEL_TOWER_SPECS_BY_TIER.legendary.archer),
    cannon: renderTowerLayerSet(PIXEL_TOWER_SPECS_BY_TIER.legendary.cannon),
    mage: renderTowerLayerSet(PIXEL_TOWER_SPECS_BY_TIER.legendary.mage),
  },
};

export const PIXEL_TOWER_LAYERS: Record<TowerTypeId, TowerLayerData> =
  PIXEL_TOWER_LAYERS_BY_TIER.uncommon;

export function getTowerLayersForRarity(
  typeId: TowerTypeId,
  rarity: TowerRarityId = 'uncommon',
): TowerLayerData {
  return PIXEL_TOWER_LAYERS_BY_TIER[resolveTowerSkinTier(rarity)][typeId];
}

export const PIXEL_TOWER_FRAMES: Record<TowerTypeId, { frames: string[]; fps: number }> = {
  archer: {
    frames: PIXEL_TOWER_SPECS.archer.frames.map((g) => renderPixelGridToDataUrl(g, ARCHER_UNCOMMON_PALETTE, 4)),
    fps: PIXEL_TOWER_SPECS.archer.fps,
  },
  cannon: {
    frames: PIXEL_TOWER_SPECS.cannon.frames.map((g) => renderPixelGridToDataUrl(g, CANNON_UNCOMMON_PALETTE, 4)),
    fps: PIXEL_TOWER_SPECS.cannon.fps,
  },
  mage: {
    frames: PIXEL_TOWER_SPECS.mage.frames.map((g) => renderPixelGridToDataUrl(g, MAGE_UNCOMMON_PALETTE, 4)),
    fps: PIXEL_TOWER_SPECS.mage.fps,
  },
};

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

export function getTowerMuzzleOffset(
  typeId: TowerTypeId,
  facing: 1 | -1,
): { dx: number; dy: number } {
  if (typeId === 'cannon') return { dx: facing * 34, dy: -56 };
  if (typeId === 'mage') return { dx: facing * 22, dy: -74 };
  return { dx: facing * 26, dy: -58 };
}
