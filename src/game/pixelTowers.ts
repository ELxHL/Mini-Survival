/**
 * Ultra-detailed strictly aligned Common (Phổ biến) medieval pixel-art tower sprite sheets.
 *
 * Follows the exact sprite-sheet specification:
 * - Native uniform square pixel grid per frame: 40x48 pixels
 * - 4 animation frames per tower: [Idle A, Idle B, Charge/Aim, Fire/Recoil]
 * - Identical tower base footing row (y = 45), proportions, weapon, palette,
 *   and warm dark ink outline (#251b18) across every frame
 * - Zero mixels, zero anti-aliasing, zero blur, zero smooth gradients,
 *   zero baked ground shadow, centered padding inside each cell
 */

import { renderPixelGridToDataUrl } from './pixelSprites';
import type { TowerTypeId } from './towerData';

export const PIXEL_TOWER_WIDTH = 40;
export const PIXEL_TOWER_HEIGHT = 48;
export const PIXEL_TOWER_FOOT_ROW = 45;

export interface PixelTowerSpec {
  id: TowerTypeId;
  label: string;
  width: number;
  height: number;
  fps: number;
  palette: Record<string, string>;
  frames: string[][];
}

/** Tiny deterministic integer pixel canvas guaranteeing exact 40x48 uniform grids */
class PixelGrid {
  readonly w: number;
  readonly h: number;
  private buf: string[][];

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

const ARCHER_PALETTE: Record<string, string> = {
  k: '#251b18', // warm dark ink outline
  H: '#e6e2d4', // stone specular highlight
  S: '#c4bfb2', // cobblestone light
  s: '#949085', // cobblestone mid
  z: '#615e57', // stone shadow & mortar
  v: '#42403c', // deep stone crevice
  L: '#e0ab6e', // oak sunlit edge
  W: '#bf8549', // oak plank light
  w: '#915e32', // oak plank mid
  u: '#5e391c', // oak deep shadow
  m: '#6a9c4d', // subtle corner moss
  M: '#446e34', // moss shadow
  i: '#707a85', // iron plate / bolt
  I: '#424952', // dark iron
  G: '#7cc26f', // ranger hood highlight
  g: '#488c4b', // ranger tunic mid
  d: '#2c5c32', // ranger cloak shadow
  f: '#f5cfa6', // skin light
  F: '#d9a477', // skin shadow
  e: '#1f1614', // eye ink
  R: '#e05850', // banner red bright
  r: '#b03430', // banner red mid
  n: '#7a1f1c', // banner red shadow
  b: '#efe4c8', // bowstring / fletching
  y: '#f2c852', // gold finial / belt buckle
  q: '#d4f56b', // arrow release flash lime
  h: '#fff9e6', // bright white flash core
};

const CANNON_PALETTE: Record<string, string> = {
  k: '#251b18', // warm dark ink outline
  H: '#e8e5da', // masonry highlight
  S: '#c4c2b8', // ashlar stone light
  s: '#91928c', // ashlar stone mid
  z: '#5e615f', // stone shadow & mortar
  v: '#3c3f40', // deep arrow slit / shadow
  w: '#966335', // oak door / wheel mid
  W: '#c79156', // oak sunlit edge
  u: '#59361a', // oak shadow
  L: '#b8c4d1', // iron specular shine
  M: '#828e9c', // steel highlight
  m: '#535c68', // cast iron mid
  i: '#323840', // iron shadow
  C: '#d46250', // gunner tunic highlight
  c: '#9c3c30', // gunner tunic mid
  d: '#66241d', // gunner tunic shadow
  f: '#f5cfa6', // skin light
  F: '#d9a477', // skin shadow
  e: '#1f1614', // eye ink
  Y: '#ffe07d', // brass shine / blast gold
  y: '#d99e2e', // brass ring / visor
  o: '#f2782e', // muzzle blast orange
  q: '#ffdf6b', // blast yellow
  h: '#fff9e6', // blast white core
  P: '#e6e2d8', // smoke highlight
  p: '#b8b4aa', // smoke mid
};

const MAGE_PALETTE: Record<string, string> = {
  k: '#251b18', // warm dark ink outline
  H: '#f5f2e8', // limestone highlight
  S: '#dcd9ce', // cream stone light
  s: '#aba9a0', // spire stone mid
  z: '#747470', // spire stone shadow
  v: '#212747', // deep arcane indigo recess
  x: '#354075', // doorway indigo mid
  B: '#859be8', // cobalt robe/hat light
  b: '#4d61b8', // cobalt robe/hat mid
  n: '#2d3978', // cobalt deep shadow
  f: '#f5cfa6', // skin light
  F: '#d9a477', // skin shadow
  e: '#1f1614', // eye ink
  w: '#8c5a30', // oak staff
  W: '#c28c52', // staff highlight
  u: '#59361a', // staff shadow
  Y: '#ffe27a', // gold trim highlight
  y: '#d9a22e', // gold trim mid
  C: '#91ecff', // cyan crystal light
  c: '#3ab8e8', // cyan crystal mid
  a: '#1e74ab', // cyan crystal shadow
  h: '#f5feff', // pure arcane flash core
};

// ---------------- 1. ARCHER WATCHTOWER (40x48, 4 frames) ----------------
function buildArcherFrame(frame: 0 | 1 | 2 | 3): string[] {
  const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);

  // --- Locked masonry cobblestone base (y=36..44, footing at y=44 -> outline locks y=45!) ---
  g.rect(9, 36, 22, 9, 's');
  g.rect(9, 36, 22, 2, 'S');
  g.rect(9, 36, 16, 1, 'H');
  g.rect(9, 43, 22, 2, 'z');
  g.rect(26, 36, 5, 9, 'z');
  // Individual cobble joints
  g.line(9, 39, 30, 39, 'z');
  g.line(9, 42, 30, 42, 'v');
  for (const bx of [14, 21, 27]) g.line(bx, 36, bx, 38, 'z');
  for (const bx of [11, 18, 24]) g.line(bx, 40, bx, 41, 'v');
  for (const bx of [15, 22]) g.line(bx, 43, bx, 44, 'v');
  // Subtle sunlit stone bricks & corner moss
  g.rect(10, 37, 3, 2, 'S');
  g.rect(15, 37, 5, 2, 'S');
  g.rect(12, 40, 5, 2, 'S');
  g.rect(9, 42, 3, 2, 'm');
  g.px(10, 44, 'M');
  g.px(29, 43, 'm');
  g.px(30, 44, 'M');
  // Plinth curb bevel (locks cols 8..31 bottom footing outline)
  g.rect(9, 44, 22, 1, 'v');

  // --- Sturdy timber scaffold (y=24..35) ---
  // Recessed interior shadow backing
  g.rect(13, 25, 14, 11, 'u');
  // Cross-bracing X beams
  g.line(12, 35, 26, 24, 'w');
  g.line(13, 35, 27, 24, 'W');
  g.line(27, 35, 13, 24, 'w');
  g.line(26, 35, 12, 24, 'u');
  // Central wooden ladder
  g.line(18, 24, 18, 35, 'L');
  g.line(21, 24, 21, 35, 'W');
  for (const ry of [26, 29, 32, 34]) g.rect(18, ry, 4, 1, 'w');
  // Four corner thick oak pillars
  g.rect(10, 24, 3, 12, 'w');
  g.rect(10, 24, 1, 12, 'L');
  g.rect(12, 24, 1, 12, 'u');
  g.rect(27, 24, 3, 12, 'w');
  g.rect(27, 24, 1, 12, 'W');
  g.rect(29, 24, 1, 12, 'u');
  // Iron bracket plates & rivets
  g.rect(10, 34, 3, 2, 'i');
  g.px(11, 34, 'I');
  g.rect(27, 34, 3, 2, 'i');
  g.px(28, 34, 'I');
  g.rect(10, 25, 3, 2, 'i');
  g.rect(27, 25, 3, 2, 'i');

  // --- Crenellated timber balcony deck (y=20..23) ---
  g.rect(7, 21, 26, 3, 'w');
  g.rect(7, 20, 26, 1, 'L');
  g.rect(7, 23, 26, 1, 'u');
  // Individual plank seams
  for (const px of [11, 15, 19, 23, 27, 31]) g.line(px, 21, px, 23, 'u');
  // Parapet corner posts
  g.rect(7, 19, 3, 4, 'W');
  g.px(7, 19, 'L');
  g.rect(30, 19, 3, 4, 'w');
  g.px(30, 19, 'L');
  g.rect(13, 19, 2, 1, 'W');
  g.rect(19, 19, 2, 1, 'W');
  g.rect(25, 19, 2, 1, 'W');

  // --- Waving crimson pennant flag on left pole (x=7, y=2..19) ---
  g.line(7, 3, 7, 19, 'u');
  g.px(7, 2, 'y'); // gold finial
  if (frame === 0 || frame === 2) {
    g.rect(8, 3, 6, 4, 'r');
    g.rect(8, 3, 5, 1, 'R');
    g.rect(8, 6, 4, 1, 'n');
    g.rect(14, 3, 2, 2, 'R');
    g.px(15, 6, 'n');
    g.px(14, 5, 'r');
  } else if (frame === 1) {
    g.rect(8, 4, 6, 4, 'r');
    g.rect(8, 4, 5, 1, 'R');
    g.rect(8, 7, 5, 1, 'n');
    g.px(14, 5, 'R');
    g.px(15, 6, 'r');
    g.px(14, 7, 'n');
  } else {
    g.rect(8, 3, 5, 4, 'R');
    g.rect(8, 5, 5, 2, 'r');
    g.rect(13, 4, 3, 2, 'r');
    g.px(16, 4, 'R');
    g.px(16, 6, 'n');
  }

  // --- Detailed hooded forest ranger on deck ---
  const bobY = frame === 1 ? 1 : 0;
  const rx = frame === 3 ? -1 : 0; // slight recoil step-back on Fire frame!

  // Quiver + white feathered arrow on back
  g.rect(14 + rx, 12 + bobY, 3, 6, 'u');
  g.px(15 + rx, 12 + bobY, 'w');
  g.px(14 + rx, 10 + bobY, 'b');
  g.px(15 + rx, 11 + bobY, 'b');

  // Hood tail & boots
  g.rect(15 + rx, 11 + bobY, 2, 3, 'd');
  g.rect(17 + rx, 18 + bobY, 2, 2, 'u');
  g.rect(20 + rx, 18 + bobY, 2, 2, 'u');

  // Tunic & leather belt
  g.rect(16 + rx, 14 + bobY, 7, 5, 'g');
  g.rect(16 + rx, 14 + bobY, 2, 4, 'd');
  g.rect(18 + rx, 14 + bobY, 4, 2, 'G');
  g.rect(16 + rx, 17 + bobY, 7, 1, 'u');
  g.px(20 + rx, 17 + bobY, 'y'); // brass buckle

  // Head & expressive face
  g.rect(17 + rx, 9 + bobY, 6, 5, 'f');
  g.rect(17 + rx, 13 + bobY, 2, 1, 'F');
  g.px(20 + rx, 11 + bobY, 'e');
  g.px(22 + rx, 11 + bobY, 'e');

  // Hood cap & highlight
  g.rect(16 + rx, 6 + bobY, 7, 3, 'g');
  g.rect(17 + rx, 5 + bobY, 5, 1, 'G');
  g.rect(16 + rx, 7 + bobY, 2, 2, 'd');
  g.px(22 + rx, 8 + bobY, 'g');
  g.rect(18 + rx, 6 + bobY, 4, 1, 'G');

  // Wooden recurve bow + arrow + draw/fire frames
  if (frame === 0) {
    // Relaxed bow holding ready
    g.line(24, 10, 26, 13, 'W');
    g.line(26, 14, 24, 18, 'w');
    g.line(24, 10, 24, 18, 'b');
    g.px(25, 14, 'f'); // hand
  } else if (frame === 1) {
    // Nocked arrow at rest
    g.line(24, 10, 27, 14, 'W');
    g.line(27, 14, 24, 19, 'w');
    g.line(24, 10, 24, 19, 'b');
    g.line(21, 14, 29, 14, 'u');
    g.px(29, 14, 'H');
    g.px(25, 14, 'f');
  } else if (frame === 2) {
    // Full charge/draw — bow bent, string pulled back, glinting arrowhead
    g.line(24, 9, 27, 13, 'L');
    g.line(27, 14, 24, 19, 'w');
    g.line(24, 9, 20, 14, 'b');
    g.line(20, 14, 24, 19, 'b');
    g.line(20, 14, 31, 14, 'L');
    g.rect(30, 13, 2, 1, 'q');
    g.px(32, 14, 'h');
    g.px(31, 15, 'y');
    g.px(26, 14, 'f');
  } else {
    // Fire/Recoil — bowstring snapped straight, crisp pixel arrow-release burst
    g.line(23, 9, 26, 13, 'W');
    g.line(26, 14, 23, 19, 'w');
    g.line(23, 9, 23, 19, 'b');
    g.px(25, 14, 'f');
    // Sharp lime/gold/white release flash clear of bow
    g.line(29, 14, 36, 14, 'q');
    g.rect(31, 13, 3, 3, 'h');
    g.px(30, 12, 'y');
    g.px(34, 12, 'q');
    g.px(30, 16, 'y');
    g.px(34, 16, 'q');
  }

  // Final crisp 1px outer ink outline (locks row 45 footing across ALL 4 frames!)
  g.outline('k');
  return g.toRows();
}

// ---------------- 2. CANNON BASTION (40x48, 4 frames) ----------------
function buildCannonFrame(frame: 0 | 1 | 2 | 3): string[] {
  const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);

  // --- Wide cut-stone octagonal bastion drum (y=25..44, footing outline row 45!) ---
  g.rect(7, 38, 26, 7, 's');
  g.rect(7, 38, 26, 1, 'H');
  g.rect(7, 43, 26, 2, 'z');
  g.rect(28, 38, 5, 7, 'z');
  g.rect(7, 44, 26, 1, 'v'); // locked footing base (cols 7..32)

  // Upper drum shaft
  g.rect(8, 25, 24, 13, 's');
  g.rect(8, 25, 14, 13, 'S');
  g.rect(9, 25, 7, 13, 'H');
  g.rect(26, 25, 6, 13, 'z');
  // Ashlar masonry courses & block joints
  for (const ry of [28, 31, 34, 37, 41]) g.line(8, ry, 31, ry, 'z');
  for (const bx of [13, 20, 26]) g.line(bx, 25, bx, 27, 'z');
  for (const bx of [16, 23, 29]) g.line(bx, 29, bx, 30, 'z');
  for (const bx of [11, 18, 25]) g.line(bx, 35, bx, 36, 'z');
  for (const bx of [14, 26]) g.line(bx, 39, bx, 40, 'v');

  // Riveted cast-iron reinforcing belt
  g.rect(7, 32, 26, 2, 'm');
  g.rect(7, 32, 18, 1, 'M');
  g.rect(7, 33, 26, 1, 'i');
  for (const rx of [9, 13, 17, 21, 25, 29]) g.px(rx, 32, 'L');

  // Arched oak bastion door + iron strap hinges
  g.rect(17, 37, 6, 7, 'w');
  g.rect(18, 36, 4, 1, 'w');
  g.rect(17, 37, 1, 7, 'u');
  g.rect(22, 37, 1, 7, 'u');
  g.line(19, 37, 19, 43, 'W');
  g.rect(17, 38, 3, 1, 'i');
  g.rect(17, 41, 3, 1, 'i');
  g.px(21, 40, 'y'); // brass knob
  g.rect(17, 43, 6, 1, 'u');

  // Arrow slits on upper stone drum
  g.rect(12, 27, 2, 4, 'v');
  g.rect(26, 27, 2, 4, 'v');

  // --- Crenellated stone parapet crown & merlons (y=20..24) ---
  g.rect(6, 22, 28, 3, 'S');
  g.rect(6, 21, 28, 1, 'H');
  g.rect(6, 24, 28, 1, 'z');
  g.rect(28, 22, 6, 3, 'z');
  // Four carved merlons
  for (const mx of [6, 14, 22, 29]) {
    g.rect(mx, 19, 5, 3, 'S');
    g.rect(mx, 19, 4, 1, 'H');
    g.px(mx + 4, 21, 'z');
  }

  // --- Detailed gunner with steel kettle helmet & brass visor ---
  const gx = frame === 2 ? 0 : 0;
  const gy = frame === 2 ? 1 : 0;
  // Tunic & scarf
  g.rect(10 + gx, 15 + gy, 7, 5, 'c');
  g.rect(10 + gx, 15 + gy, 5, 2, 'C');
  g.rect(10 + gx, 19 + gy, 7, 1, 'd');
  // Head & expressive eyes
  g.rect(11 + gx, 11 + gy, 5, 4, 'f');
  g.px(11 + gx, 14 + gy, 'F');
  g.px(13 + gx, 13 + gy, 'e');
  g.px(15 + gx, 13 + gy, 'e');
  // Steel kettle helmet + brass goggle rim
  g.rect(9 + gx, 9 + gy, 9, 2, 'm');
  g.rect(10 + gx, 7 + gy, 7, 2, 'M');
  g.rect(11 + gx, 6 + gy, 5, 1, 'L');
  g.rect(10 + gx, 10 + gy, 7, 1, 'y');
  g.px(12 + gx, 10 + gy, 'Y');
  g.px(15 + gx, 10 + gy, 'Y');

  // --- Chunky cast-iron cannon barrel + spoked wooden carriage wheel ---
  const recoil = frame === 3 ? -2 : 0;
  // Barrel shadow/body/highlight
  g.rect(20 + recoil, 13, 12, 6, 'm');
  g.rect(20 + recoil, 12, 12, 2, 'M');
  g.rect(21 + recoil, 12, 8, 1, 'L');
  g.rect(20 + recoil, 17, 12, 2, 'i');
  // Iron reinforcing band + brass muzzle lip
  g.rect(25 + recoil, 12, 2, 7, 'i');
  g.rect(31 + recoil, 11, 2, 9, 'y');
  g.rect(31 + recoil, 11, 1, 5, 'Y');
  g.rect(33 + recoil, 13, 1, 5, 'v'); // bore hole

  // Wooden carriage & spoked wheel
  g.rect(20, 17, 8, 3, 'u');
  g.rect(21, 16, 5, 4, 'w');
  g.rect(22, 17, 3, 2, 'W');
  g.px(23, 18, 'y'); // brass axle hub

  // Fuse & Muzzle VFX by frame
  if (frame === 0) {
    // Tiny resting fuse
    g.px(19, 12, 'u');
    g.px(19, 11, 'o');
  } else if (frame === 1) {
    // Lit sputtering spark
    g.px(19, 12, 'u');
    g.px(19, 10, 'o');
    g.px(20, 9, 'Y');
  } else if (frame === 2) {
    // Bright priming fuse flare right before shot
    g.px(19, 12, 'u');
    g.rect(18, 9, 3, 3, 'o');
    g.px(19, 10, 'q');
    g.px(19, 8, 'Y');
    g.px(17, 10, 'h');
  } else {
    // Frame 3: Huge multi-layer pixel muzzle blast + billowing smoke puffs!
    g.rect(33, 12, 4, 7, 'o');
    g.rect(32, 13, 6, 5, 'q');
    g.rect(33, 14, 3, 3, 'h');
    g.px(37, 11, 'o');
    g.px(37, 19, 'o');
    // Billowing crisp pixel smoke puffs rising above blast
    g.rect(34, 8, 4, 3, 'p');
    g.rect(35, 7, 2, 2, 'P');
    g.px(37, 6, 'P');
    g.px(32, 9, 'p');
  }

  g.outline('k');
  return g.toRows();
}

// ---------------- 3. MAGE SPIRE (40x48, 4 frames) ----------------
function buildMageFrame(frame: 0 | 1 | 2 | 3): string[] {
  const g = new PixelGrid(PIXEL_TOWER_WIDTH, PIXEL_TOWER_HEIGHT);

  // --- Buttressed cream-limestone arcane base (y=36..44, footing outline row 45!) ---
  g.rect(9, 38, 22, 7, 's');
  g.rect(9, 38, 22, 1, 'H');
  g.rect(9, 43, 22, 2, 'z');
  g.rect(26, 38, 5, 7, 'z');
  g.rect(9, 44, 22, 1, 'v'); // locked footing base (cols 9..30)

  // Tapered cream spire shaft
  g.rect(11, 24, 18, 14, 'S');
  g.rect(11, 24, 7, 14, 'H');
  g.rect(24, 24, 5, 14, 'z');
  g.rect(12, 24, 16, 14, 'S');
  g.rect(12, 24, 5, 14, 'H');
  g.rect(23, 24, 5, 14, 's');
  g.rect(26, 24, 2, 14, 'z');
  // Subtle masonry courses
  for (const ry of [27, 31, 35, 39, 42]) g.line(11, ry, 28, ry, 's');
  for (const bx of [15, 24]) g.line(bx, 38, bx, 43, 'z');

  // Arched indigo arcane rune doorway (y=28..37)
  g.rect(16, 29, 8, 9, 'v');
  g.rect(17, 27, 6, 2, 'v');
  g.rect(17, 29, 6, 8, 'x');
  // Glowing cyan rune glyph inside portal (intensifies on charge/fire!)
  const runeMain = frame === 2 || frame === 3 ? 'h' : frame === 1 ? 'C' : 'c';
  const runeSide = frame === 2 || frame === 3 ? 'C' : 'a';
  g.line(19, 30, 20, 30, runeSide);
  g.line(19, 31, 20, 34, runeMain);
  g.px(18, 32, runeSide);
  g.px(21, 32, runeSide);
  g.px(20, 35, runeSide);

  // Ornate gold-trimmed cobalt balcony collar (y=20..24)
  g.rect(8, 22, 24, 3, 'b');
  g.rect(8, 21, 24, 1, 'B');
  g.rect(8, 24, 24, 1, 'n');
  g.rect(27, 22, 5, 3, 'n');
  // Carved gold belt trim
  g.rect(9, 20, 22, 1, 'y');
  g.rect(11, 20, 10, 1, 'Y');
  g.px(19, 22, 'Y');
  g.px(20, 22, 'y');

  // --- Detailed cobalt-robed wizard ---
  const bobY = frame === 1 ? 1 : 0;
  // Robe & gold sash
  g.rect(14, 14 + bobY, 9, 6, 'b');
  g.rect(14, 14 + bobY, 3, 5, 'B');
  g.rect(21, 14 + bobY, 2, 5, 'n');
  g.rect(14, 17 + bobY, 9, 1, 'y');
  g.px(19, 17 + bobY, 'Y'); // sash buckle

  // Cute face & eyes
  g.rect(15, 10 + bobY, 7, 4, 'f');
  g.px(15, 13 + bobY, 'F');
  g.px(18, 12 + bobY, 'e');
  g.px(20, 12 + bobY, 'e');

  // Pointed wizard hat + wide brim + gold star band
  g.rect(12, 9 + bobY, 13, 2, 'n');
  g.rect(13, 9 + bobY, 10, 1, 'b');
  g.rect(15, 6 + bobY, 7, 3, 'b');
  g.rect(16, 4 + bobY, 5, 2, 'b');
  g.rect(17, 2 + bobY, 3, 2, 'B');
  g.px(18, 1 + bobY, 'B');
  g.rect(15, 8 + bobY, 7, 1, 'y');
  g.px(18, 6 + bobY, 'Y'); // tiny gold star emblem

  // --- Oak arcane staff + floating faceted cyan crystal orb ---
  const staffX = frame === 3 ? 29 : 28;
  g.line(staffX, 9, staffX, 21, 'w');
  g.line(staffX, 9, staffX, 16, 'W');
  g.px(staffX, 20, 'u');
  // Gold cradle prongs
  g.px(staffX - 1, 9, 'y');
  g.px(staffX + 1, 9, 'y');

  if (frame === 0) {
    // Calm low hover crystal orb
    g.rect(staffX - 1, 5, 3, 3, 'c');
    g.px(staffX, 4, 'C');
    g.px(staffX, 6, 'h');
    g.px(staffX, 8, 'a');
  } else if (frame === 1) {
    // Floating 1px higher + gentle shine
    g.rect(staffX - 1, 4, 3, 3, 'c');
    g.px(staffX, 3, 'C');
    g.px(staffX, 5, 'h');
    g.px(staffX - 1, 6, 'a');
    g.px(staffX + 2, 4, 'C');
  } else if (frame === 2) {
    // Raised charging aura with orbiting cyan sparkles
    g.rect(staffX - 2, 4, 5, 4, 'c');
    g.rect(staffX - 1, 4, 3, 3, 'C');
    g.px(staffX, 5, 'h');
    g.px(staffX, 1, 'C');
    g.px(staffX - 4, 5, 'C');
    g.px(staffX + 4, 5, 'C');
    g.px(staffX - 2, 2, 'h');
    g.px(staffX + 2, 2, 'h');
  } else {
    // Bright cyan-white cast burst projecting outward!
    g.rect(staffX - 1, 3, 6, 6, 'c');
    g.rect(staffX, 4, 5, 4, 'C');
    g.rect(staffX + 1, 5, 3, 2, 'h');
    g.px(staffX + 6, 4, 'h');
    g.px(staffX + 7, 5, 'C');
    g.px(staffX + 6, 7, 'h');
    g.px(staffX + 2, 1, 'C');
    g.px(staffX + 2, 9, 'C');
  }

  g.outline('k');
  return g.toRows();
}

const ARCHER_FRAMES = [0, 1, 2, 3].map((f) => buildArcherFrame(f as 0 | 1 | 2 | 3));
const CANNON_FRAMES = [0, 1, 2, 3].map((f) => buildCannonFrame(f as 0 | 1 | 2 | 3));
const MAGE_FRAMES = [0, 1, 2, 3].map((f) => buildMageFrame(f as 0 | 1 | 2 | 3));

export const PIXEL_TOWER_SPECS: Record<TowerTypeId, PixelTowerSpec> = {
  archer: {
    id: 'archer',
    label: 'Tháp Cung (Phổ biến)',
    width: PIXEL_TOWER_WIDTH,
    height: PIXEL_TOWER_HEIGHT,
    fps: 4,
    palette: ARCHER_PALETTE,
    frames: ARCHER_FRAMES,
  },
  cannon: {
    id: 'cannon',
    label: 'Tháp Pháo (Phổ biến)',
    width: PIXEL_TOWER_WIDTH,
    height: PIXEL_TOWER_HEIGHT,
    fps: 4,
    palette: CANNON_PALETTE,
    frames: CANNON_FRAMES,
  },
  mage: {
    id: 'mage',
    label: 'Tháp Phép (Phổ biến)',
    width: PIXEL_TOWER_WIDTH,
    height: PIXEL_TOWER_HEIGHT,
    fps: 4,
    palette: MAGE_PALETTE,
    frames: MAGE_FRAMES,
  },
};

export const PIXEL_TOWER_FRAMES: Record<TowerTypeId, { frames: string[]; fps: number }> = {
  archer: {
    frames: ARCHER_FRAMES.map((grid) => renderPixelGridToDataUrl(grid, ARCHER_PALETTE, 4)),
    fps: PIXEL_TOWER_SPECS.archer.fps,
  },
  cannon: {
    frames: CANNON_FRAMES.map((grid) => renderPixelGridToDataUrl(grid, CANNON_PALETTE, 4)),
    fps: PIXEL_TOWER_SPECS.cannon.fps,
  },
  mage: {
    frames: MAGE_FRAMES.map((grid) => renderPixelGridToDataUrl(grid, MAGE_PALETTE, 4)),
    fps: PIXEL_TOWER_SPECS.mage.fps,
  },
};

/**
 * Maps real-time combat state cleanly onto our 4 aligned animation frames:
 * - Frame 3: Fire / Recoil (when firing or muzzle flash active)
 * - Frame 2: Charge / Aim (when drawing bow / priming fuse / raising staff)
 * - Frames 0 <-> 1: Calm idle breathing loop
 */
export function resolveTowerAnimFrame(
  elapsed: number,
  isFiring: boolean,
  drawProgress = 0,
  fps = 3,
): 0 | 1 | 2 | 3 {
  if (isFiring) return 3;
  if (drawProgress >= 0.48) return 2;
  const idx = Math.floor(Math.max(0, elapsed) * Math.max(1, fps)) % 2;
  return idx === 0 ? 0 : 1;
}
