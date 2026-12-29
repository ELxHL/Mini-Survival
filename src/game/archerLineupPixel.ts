/**
 * Crisp 2D Pixel-Art 5-Tier Archer Defense Tower Lineup Sheet.
 *
 * Pure integer-grid pixel art (NO blurry anti-aliasing, NO vector smoothing,
 * NO mixels, NO AI smudge). Every pixel is written into a discrete logical
 * canvas (`780 × 224`) and upscaled strictly via nearest-neighbor (`imageSmoothingEnabled = false`).
 *
 * Features:
 *  - All 5 tiers arranged side-by-side on a single horizontal row, strictly aligned
 *    on the exact same isometric baseline (`BASE_Y = 152`), equal spacing, matching
 *    2.5D isometric projection and consistent top-left lighting.
 *  - Unified dark-brown/charcoal 1px pixel outlines (`#241612` / `#1D1821`) on both
 *    outer silhouettes AND internal architectural seams.
 *  - Escalating height, width, complexity, armor, and glow across:
 *      1. COMMON / PHỔ BIẾN
 *      2. UNCOMMON / THÔNG THƯỜNG
 *      3. RARE / HIẾM
 *      4. EPIC / SỬ THI
 *      5. LEGENDARY / HUYỀN THOẠI
 *  - Clean solid neutral light-gray background (`#E6E8EB`), soft grounded pixel shadows,
 *    and ONLY the 5 crisp pixel-retro rarity labels underneath.
 */

export const ARCHER_LINEUP_W = 780;
export const ARCHER_LINEUP_H = 224;
export const ARCHER_LINEUP_BG = '#E6E8EB';
export const ARCHER_LINEUP_BASE_Y = 152;

const INK = '#241612';
const INK_COOL = '#1D1821';

export type ArcherLineupTier = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export interface LineupBadgeMeta {
  tier: ArcherLineupTier;
  label: string;
  accent: string;
  accentHi: string;
  accentDark: string;
  cx: number;
}

export const ARCHER_LINEUP_TIERS: readonly LineupBadgeMeta[] = [
  {
    tier: 'common',
    label: 'COMMON / PHỔ BIẾN',
    accent: '#9C8A78',
    accentHi: '#C7B8A6',
    accentDark: '#594A3E',
    cx: 86,
  },
  {
    tier: 'uncommon',
    label: 'UNCOMMON / THÔNG THƯỜNG',
    accent: '#49B85B',
    accentHi: '#8AE896',
    accentDark: '#23662F',
    cx: 238,
  },
  {
    tier: 'rare',
    label: 'RARE / HIẾM',
    accent: '#369CE8',
    accentHi: '#80D4FF',
    accentDark: '#1A5285',
    cx: 390,
  },
  {
    tier: 'epic',
    label: 'EPIC / SỬ THI',
    accent: '#A949E8',
    accentHi: '#DE9EFF',
    accentDark: '#5B1D87',
    cx: 542,
  },
  {
    tier: 'legendary',
    label: 'LEGENDARY / HUYỀN THOẠI',
    accent: '#F0B629',
    accentHi: '#FFF08A',
    accentDark: '#8F5A0B',
    cx: 694,
  },
];

/* ============================================================================
 *  PURE INTEGER PIXEL BUFFER (Zero anti-aliasing, zero fractional coordinates)
 * ==========================================================================*/

class PixelCanvas {
  readonly w: number;
  readonly h: number;
  readonly grid: (string | null)[][];

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.grid = Array.from({ length: h }, () => Array<string | null>(w).fill(null));
  }

  px(x: number, y: number, col: string): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= this.w || iy < 0 || iy >= this.h) return;
    this.grid[iy][ix] = col;
  }

  get(x: number, y: number): string | null {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= this.w || iy < 0 || iy >= this.h) return null;
    return this.grid[iy][ix];
  }

  rect(x: number, y: number, w: number, h: number, col: string): void {
    const x0 = Math.round(x);
    const y0 = Math.round(y);
    for (let dy = 0; dy < Math.round(h); dy++) {
      for (let dx = 0; dx < Math.round(w); dx++) {
        this.px(x0 + dx, y0 + dy, col);
      }
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, col: string): void {
    let cx = Math.round(x0);
    let cy = Math.round(y0);
    const tx = Math.round(x1);
    const ty = Math.round(y1);
    const dx = Math.abs(tx - cx);
    const dy = Math.abs(ty - cy);
    const sx = cx < tx ? 1 : -1;
    const sy = cy < ty ? 1 : -1;
    let err = dx - dy;
    while (true) {
      this.px(cx, cy, col);
      if (cx === tx && cy === ty) break;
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

  /** Strict 2:1 isometric diamond fill (pixel-crisp staircase) */
  isoDiamond(cx: number, cy: number, rx: number, ry: number, col: string, edgeCol?: string): void {
    const ix = Math.round(cx);
    const iy = Math.round(cy);
    for (let dy = -ry; dy <= ry; dy++) {
      const span = Math.floor(rx * (1 - Math.abs(dy) / Math.max(1, ry + 0.2)));
      for (let dx = -span; dx <= span; dx++) {
        const isEdge = edgeCol && (Math.abs(dx) === span || Math.abs(dy) === ry);
        this.px(ix + dx, iy + dy, isEdge ? edgeCol : col);
      }
    }
  }

  /** Draws an extruded 2.5D isometric block prism with top-left lighting & crisp 1px edge ink */
  isoPrism(
    cx: number,
    botY: number,
    rx: number,
    ry: number,
    h: number,
    topCol: string,
    leftCol: string,
    frontCol: string,
    rightCol: string,
    rimCol?: string,
    seamCol = INK,
  ): void {
    const topY = botY - h;
    for (let dy = 0; dy <= h; dy++) {
      const y = topY + dy;
      for (let dx = -rx; dx <= rx; dx++) {
        const edgeY = Math.round(ry * (1 - Math.abs(dx) / Math.max(1, rx + 0.5)));
        if (edgeY < 0) continue;
        const fy = y + edgeY;
        const normX = dx / Math.max(1, rx);
        const col = normX < -0.28 ? leftCol : normX > 0.28 ? rightCol : frontCol;
        this.px(cx + dx, fy, col);
        // Bottom & outer vertical seam ink
        if (dy === h || Math.abs(dx) >= rx - 0) {
          this.px(cx + dx, fy, seamCol);
        }
      }
    }
    this.isoDiamond(cx, topY, rx, ry, topCol, seamCol);
    if (rimCol) {
      for (let dx = -rx + 2; dx <= 0; dx++) {
        const dy = Math.round(-ry * (1 - Math.abs(dx) / Math.max(1, rx + 0.5)));
        this.px(cx + dx, topY + dy + 1, rimCol);
      }
    }
  }

  blitWithOutline(src: PixelCanvas, ox = 0, oy = 0, outlineCol?: string): void {
    if (outlineCol) {
      for (let y = 0; y < src.h; y++) {
        for (let x = 0; x < src.w; x++) {
          if (src.grid[y][x] !== null) continue;
          const touch =
            src.get(x - 1, y) !== null ||
            src.get(x + 1, y) !== null ||
            src.get(x, y - 1) !== null ||
            src.get(x, y + 1) !== null;
          if (touch) this.px(ox + x, oy + y, outlineCol);
        }
      }
    }
    for (let y = 0; y < src.h; y++) {
      for (let x = 0; x < src.w; x++) {
        const c = src.grid[y][x];
        if (c !== null) this.px(ox + x, oy + y, c);
      }
    }
  }
}

/* ============================================================================
 *  PIXEL-ART CHARACTER & PROP HELPERS
 * ==========================================================================*/

function drawPixelArcher(
  p: PixelCanvas,
  cx: number,
  footY: number,
  hoodCol: string,
  hoodHi: string,
  tunicCol: string,
  tunicSh: string,
  bowCol: string,
  goldTrim?: string,
): void {
  // Outlined Chibi pixel archer ~15px tall
  p.rect(cx - 4, footY - 15, 8, 15, INK); // crisp ink backing silhouette
  p.rect(cx - 3, footY - 16, 6, 2, INK);
  // Boots
  p.rect(cx - 3, footY - 3, 2, 3, '#4E3422');
  p.rect(cx + 1, footY - 3, 2, 3, '#3B2517');
  // Tunic
  p.rect(cx - 3, footY - 8, 6, 5, tunicCol);
  p.rect(cx + 1, footY - 8, 2, 5, tunicSh);
  if (goldTrim) p.px(cx - 1, footY - 6, goldTrim);
  // Face
  p.rect(cx - 3, footY - 12, 6, 4, '#F5C49B');
  p.px(cx - 1, footY - 10, INK);
  p.px(cx + 1, footY - 10, INK);
  // Hood / Helmet
  p.rect(cx - 3, footY - 15, 6, 3, hoodCol);
  p.rect(cx - 2, footY - 15, 3, 1, hoodHi);
  if (goldTrim) p.rect(cx - 2, footY - 14, 4, 1, goldTrim);
  // Drawn Bow on right side
  p.px(cx + 3, footY - 7, '#F5C49B');
  p.line(cx + 5, footY - 13, cx + 7, footY - 8, INK);
  p.line(cx + 7, footY - 8, cx + 5, footY - 3, INK);
  p.line(cx + 4, footY - 12, cx + 6, footY - 8, bowCol);
  p.line(cx + 6, footY - 8, cx + 4, footY - 4, bowCol);
  p.line(cx + 4, footY - 11, cx + 4, footY - 5, '#F2EDE0');
}

function drawPixelBanner(
  p: PixelCanvas,
  x: number,
  topY: number,
  w: number,
  h: number,
  col: string,
  hi: string,
  sh: string,
  crest?: string,
): void {
  // 1px dark border around banner
  p.rect(x - 1, topY - 1, w + 2, h + 3, INK);
  p.rect(x - 1, topY - 1, w + 2, 2, '#E0A82E'); // gold rod
  p.rect(x, topY + 1, w, h, col);
  p.rect(x, topY + 1, 2, h, hi);
  p.rect(x + w - 2, topY + 1, 2, h, sh);
  p.px(x + Math.floor(w / 2), topY + h, INK);
  if (crest) {
    const mx = x + Math.floor(w / 2);
    const my = topY + Math.floor(h * 0.45);
    p.px(mx, my - 2, crest);
    p.rect(mx - 1, my - 1, 3, 2, crest);
    p.px(mx, my + 1, crest);
  }
}

function drawPixelCrystal(
  p: PixelCanvas,
  cx: number,
  cy: number,
  cGlow: string,
  cHi: string,
  cMid: string,
  cDark: string,
): void {
  // Crisp opaque 1px sparkle aura (no muddy rgba!)
  p.px(cx, cy - 6, cGlow);
  p.px(cx - 4, cy, cGlow);
  p.px(cx + 4, cy, cGlow);
  p.px(cx, cy + 6, cGlow);
  // Ink silhouette
  p.rect(cx - 2, cy - 4, 5, 8, INK);
  p.rect(cx - 3, cy - 2, 7, 4, INK);
  // Faceted pixel crystal core
  p.px(cx, cy - 4, cHi);
  p.rect(cx - 1, cy - 3, 3, 2, cMid);
  p.px(cx - 1, cy - 3, cHi);
  p.rect(cx - 2, cy - 1, 5, 2, cMid);
  p.rect(cx - 2, cy - 1, 2, 2, cHi);
  p.rect(cx + 1, cy, 2, 2, cDark);
  p.rect(cx - 1, cy + 1, 3, 2, cDark);
  p.px(cx, cy + 3, cDark);
}

function drawGroundedShadow(p: PixelCanvas, cx: number, cy: number, rx: number, ry: number): void {
  for (let dy = -ry; dy <= ry; dy++) {
    for (let dx = -rx; dx <= rx; dx++) {
      const dist = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
      if (dist <= 0.58) {
        p.px(cx + dx, cy + dy, '#B4B8C2');
      } else if (dist <= 0.86) {
        p.px(cx + dx, cy + dy, '#C5C9D1');
      } else if (dist <= 1.0 && (dx + dy) % 2 === 0) {
        p.px(cx + dx, cy + dy, '#D2D6DC');
      }
    }
  }
}

/* ============================================================================
 *  THE 5 ESCALATING ISOMETRIC PIXEL-ART ARCHER TOWERS
 * ==========================================================================*/

/** Tier 1 — COMMON / PHỔ BIẾN: Small wooden watchtower, rough logs, thatched roof, 1 basic archer */
function renderTier1Common(): PixelCanvas {
  const s = new PixelCanvas(96, 140);
  const cx = 48;
  const foot = 132;

  // Timber base & simple fence (muted brown/tan palette)
  s.isoPrism(cx, foot, 17, 7, 10, '#A87D51', '#8F643A', '#754E2A', '#56371C', '#C49A6C');
  for (let fx = -13; fx <= 13; fx += 5) {
    s.rect(cx + fx - 1, foot - 16, 4, 12, INK);
    s.rect(cx + fx, foot - 15, 2, 11, fx < 0 ? '#A67A4B' : '#734C28');
    s.px(cx + fx, foot - 15, '#C79B68');
  }
  // Rough wooden stilts & cross-braces
  s.rect(cx - 13, foot - 34, 5, 22, INK);
  s.rect(cx - 12, foot - 34, 3, 22, '#8A5F36');
  s.rect(cx + 8, foot - 34, 5, 22, INK);
  s.rect(cx + 9, foot - 34, 3, 22, '#5E3D1F');
  s.line(cx - 10, foot - 26, cx + 10, foot - 16, '#754D28');
  s.line(cx + 10, foot - 26, cx - 10, foot - 16, '#5C3B1C');

  // Watchtower floor deck & fence rail
  s.isoPrism(cx, foot - 29, 19, 8, 5, '#C49864', '#9C6F42', '#7D532B', '#59381A', '#DFB986');
  s.rect(cx - 15, foot - 38, 30, 4, INK);
  s.rect(cx - 14, foot - 37, 28, 2, '#A87A4A');
  s.rect(cx - 14, foot - 37, 14, 1, '#CFA372');

  // 1 Basic Archer standing clearly on platform
  drawPixelArcher(s, cx - 1, foot - 35, '#527D40', '#77A85C', '#8F643A', '#614122', '#A6703B');

  // 4 Timber canopy posts
  s.rect(cx - 16, foot - 53, 3, 16, INK);
  s.rect(cx - 15, foot - 53, 2, 16, '#784E27');
  s.rect(cx + 13, foot - 53, 3, 16, INK);
  s.rect(cx + 13, foot - 53, 2, 16, '#4F3217');

  // Thatched straw peaked roof with dark underside eave
  s.rect(cx - 19, foot - 52, 38, 2, '#3D2715');
  for (let row = 0; row < 14; row++) {
    const hw = Math.max(2, Math.round(21 - row * 1.45));
    const y = foot - 51 - row;
    for (let dx = -hw; dx <= hw; dx++) {
      if (Math.abs(dx) === hw) {
        s.px(cx + dx, y, INK);
        continue;
      }
      const col = dx < -hw * 0.25 ? '#DFBC6B' : dx > hw * 0.35 ? '#9B7532' : '#C29A49';
      s.px(cx + dx, y, col);
      if (row % 3 === 0 && Math.abs(dx) % 4 === 1) {
        s.px(cx + dx, y, dx < 0 ? '#F0D58B' : '#856224');
      }
    }
  }
  s.px(cx, foot - 65, INK);
  return s;
}

/** Tier 2 — UNCOMMON / THÔNG THƯỜNG: Fortified timber & cobblestone tower, banner, 2 archers */
function renderTier2Uncommon(): PixelCanvas {
  const s = new PixelCanvas(96, 140);
  const cx = 48;
  const foot = 132;

  // Cobblestone base foundation (warm stone gray)
  s.isoPrism(cx, foot, 21, 9, 20, '#B6BCC2', '#9EA5AC', '#828991', '#5D636B', '#CFD5DB');
  for (let r = 0; r < 3; r++) {
    const ry = foot - 16 + r * 6;
    s.line(cx - 16, ry, cx + 16, ry, '#525860');
    const off = (r % 2) * 5;
    for (let bx = -12 + off; bx <= 12; bx += 8) {
      s.rect(cx + bx, ry + 1, 1, 4, '#525860');
      s.px(cx + bx - 2, ry + 2, bx < 0 ? '#C2C9D0' : '#949BA3');
    }
  }
  // Arched wood doorway on cobblestone plinth
  s.rect(cx - 4, foot - 10, 8, 10, INK);
  s.rect(cx - 3, foot - 9, 6, 9, '#6E4826');
  s.rect(cx - 3, foot - 9, 2, 9, '#8E6136');

  // Timber upper shaft
  s.isoPrism(cx, foot - 20, 18, 7, 19, '#BA854F', '#9D6A3B', '#7B4E26', '#583517', '#D6A46F');
  s.rect(cx - 16, foot - 39, 4, 19, INK);
  s.rect(cx - 15, foot - 39, 3, 19, '#85562C');
  s.rect(cx + 12, foot - 39, 4, 19, INK);
  s.rect(cx + 12, foot - 39, 3, 19, '#543214');

  // Forest-green banner on front
  drawPixelBanner(s, cx - 4, foot - 36, 8, 15, '#3A8F46', '#60BA6B', '#21592A', '#FFE375');

  // Flared wooden battlements & railing
  s.isoPrism(cx, foot - 39, 22, 9, 6, '#C4925A', '#9E6E3B', '#7D5126', '#573415', '#E0B27B');
  for (const mx of [-19, -7, 5, 16]) {
    s.rect(cx + mx - 1, foot - 49, 7, 6, INK);
    s.rect(cx + mx, foot - 48, 5, 5, mx < 0 ? '#AD7C47' : '#85582C');
    s.rect(cx + mx, foot - 48, 5, 1, '#D6A872');
  }

  // 2 Archers with leather gear and recurve bows
  drawPixelArcher(s, cx - 9, foot - 44, '#3D7A44', '#63AD6B', '#8C5E35', '#5C3B1E', '#B87B3E');
  drawPixelArcher(s, cx + 8, foot - 44, '#3D7A44', '#63AD6B', '#8C5E35', '#5C3B1E', '#B87B3E');

  // Rear left pennant flag
  s.rect(cx - 20, foot - 67, 3, 18, INK);
  s.rect(cx - 19, foot - 66, 1, 17, '#8A5D36');
  s.rect(cx - 28, foot - 67, 9, 7, INK);
  s.rect(cx - 27, foot - 66, 7, 5, '#49B85B');
  s.rect(cx - 26, foot - 65, 4, 2, '#8AE896');
  return s;
}

/** Tier 3 — RARE / HIẾM: Tall stone keep, supported slate-blue shingled roof, cyan lanterns, crossbow crew */
function renderTier3Rare(): PixelCanvas {
  const s = new PixelCanvas(108, 140);
  const cx = 54;
  const foot = 132;

  // Heavy cut-stone plinth with steel trim
  s.isoPrism(cx, foot, 24, 10, 18, '#BAC6D2', '#9AA7B4', '#798594', '#545E6B', '#D8E4F0');
  s.rect(cx - 21, foot - 19, 42, 3, INK);
  s.rect(cx - 20, foot - 18, 40, 2, '#94B2CC');
  s.rect(cx - 20, foot - 18, 20, 1, '#D2E9FA');

  // Tall stone keep shaft
  s.isoPrism(cx, foot - 18, 20, 8, 30, '#B0BCC8', '#909CA8', '#707C8A', '#4D5763', '#CAD6E2');
  for (let ry = foot - 43; ry <= foot - 22; ry += 7) {
    s.line(cx - 16, ry, cx + 16, ry, '#4A5460');
  }
  drawPixelBanner(s, cx - 10, foot - 45, 7, 17, '#2E6EC7', '#5CA0F5', '#1B4380', '#D0E8FF');
  drawPixelBanner(s, cx + 4, foot - 45, 7, 17, '#2E6EC7', '#5CA0F5', '#1B4380', '#D0E8FF');

  // Glowing cyan pixel lanterns on iron brackets
  for (const [lx, side] of [
    [cx - 22, -1],
    [cx + 19, 1],
  ] as const) {
    s.rect(lx - 1, foot - 40, 5, 8, INK);
    s.rect(lx, foot - 39, 3, 2, '#343D47');
    s.rect(lx, foot - 37, 3, 4, '#2AF0FF');
    s.px(lx + 1, foot - 36, '#E8FFFF');
    s.px(lx + (side < 0 ? -2 : 4), foot - 36, '#8FF7FF');
  }

  // Flared stone parapet with steel trim
  s.isoPrism(cx, foot - 48, 25, 10, 7, '#BCC9D6', '#98A6B5', '#768494', '#525E6B', '#DFECF7');
  for (const mx of [-22, -10, 4, 17]) {
    s.rect(cx + mx - 1, foot - 59, 8, 7, INK);
    s.rect(cx + mx, foot - 58, 6, 6, mx < 0 ? '#9AA8B8' : '#6F7D8C');
    s.rect(cx + mx, foot - 58, 6, 1, '#D4E4F2');
  }

  // Blue-and-silver Archer + Mounted Steel Crossbow standing cleanly in front!
  drawPixelArcher(s, cx - 10, foot - 53, '#2D6CC4', '#63A8F7', '#4B5B6E', '#2F3B4A', '#9EC0DB', '#D8ECFA');
  // Crossbow turret mount on front deck
  s.rect(cx + 1, foot - 61, 14, 5, INK);
  s.rect(cx + 2, foot - 60, 12, 3, '#3B6CB8');
  s.rect(cx + 4, foot - 62, 6, 2, '#CBE4F8');
  s.line(cx + 9, foot - 64, cx + 15, foot - 56, INK);
  s.line(cx + 9, foot - 63, cx + 14, foot - 57, '#A6CEF0');
  s.px(cx + 14, foot - 59, '#4FF4FF');

  // Corner steel roof pillars anchored at rear of parapet (supporting the shingled roof!)
  s.rect(cx - 15, foot - 71, 3, 15, INK);
  s.rect(cx - 14, foot - 71, 2, 15, '#78899C');
  s.rect(cx + 12, foot - 71, 3, 15, INK);
  s.rect(cx + 12, foot - 71, 2, 15, '#526070');

  // Slate-blue shingled peaked canopy roof (supported on rear pillars above crew)
  s.rect(cx - 18, foot - 71, 36, 2, '#1A2D4A');
  for (let row = 0; row < 14; row++) {
    const hw = Math.max(1, Math.round(18 - row * 1.25));
    const y = foot - 70 - row;
    for (let dx = -hw; dx <= hw; dx++) {
      if (Math.abs(dx) === hw) {
        s.px(cx + dx, y, INK);
        continue;
      }
      const col = dx < -hw * 0.25 ? '#4E82C4' : dx > hw * 0.35 ? '#224473' : '#335E99';
      s.px(cx + dx, y, col);
      if (row % 3 === 1 && (dx + row) % 3 === 0) s.px(cx + dx, y, '#76ACEA');
    }
  }
  s.rect(cx - 1, foot - 86, 3, 3, INK);
  s.rect(cx, foot - 85, 1, 2, '#D8E8F5');
  return s;
}

/** Tier 4 — EPIC / SỬ THI: Tall marble & dark iron keep, violet banners, amethyst crystals, open multi-shot ballista deck */
function renderTier4Epic(): PixelCanvas {
  const s = new PixelCanvas(116, 140);
  const cx = 58;
  const foot = 132;

  // White marble & dark iron foundation
  s.isoPrism(cx, foot, 28, 11, 20, '#ECE7DD', '#DCD5C8', '#BEB7A8', '#8F877A', '#FFFFFF');
  s.rect(cx - 25, foot - 19, 5, 17, INK);
  s.rect(cx - 24, foot - 18, 4, 16, '#403E4F');
  s.rect(cx + 20, foot - 19, 5, 17, INK);
  s.rect(cx + 20, foot - 18, 4, 16, '#2A2834');
  s.rect(cx - 24, foot - 20, 48, 3, INK);
  s.rect(cx - 24, foot - 19, 48, 2, '#E5B43B');
  // Iron portal with subtle violet glow
  s.rect(cx - 5, foot - 17, 10, 15, INK);
  s.rect(cx - 4, foot - 16, 8, 14, '#363242');
  s.rect(cx - 2, foot - 14, 4, 10, '#C452FF');
  s.px(cx - 1, foot - 12, '#F7D4FF');

  // Tall white marble keep shaft with dark iron columns
  s.isoPrism(cx, foot - 20, 23, 9, 36, '#EAE5DB', '#D9D2C5', '#BCB4A5', '#8C8476', '#FFFFFF');
  s.rect(cx - 21, foot - 53, 4, 33, INK);
  s.rect(cx - 20, foot - 52, 3, 32, '#413E4F');
  s.rect(cx + 17, foot - 53, 4, 33, INK);
  s.rect(cx + 17, foot - 52, 3, 32, '#2B2936');
  s.rect(cx - 20, foot - 39, 40, 3, INK);
  s.rect(cx - 20, foot - 38, 40, 2, '#E5B43B');

  // Twin Royal Violet Banners
  drawPixelBanner(s, cx - 12, foot - 54, 8, 21, '#963CE0', '#C47BFF', '#5B1B91', '#FFE066');
  drawPixelBanner(s, cx + 4, foot - 54, 8, 21, '#963CE0', '#C47BFF', '#5B1B91', '#FFE066');

  // Flared gilded & marble battlement deck
  s.isoPrism(cx, foot - 56, 28, 11, 8, '#EFEAE0', '#DCD4C6', '#BEB5A4', '#8D8475', '#FFFFFF');
  s.rect(cx - 26, foot - 58, 52, 3, INK);
  s.rect(cx - 26, foot - 57, 52, 2, '#E5B43B');

  // Rear dark-iron & amethyst crystal crown arch (drawn BEHIND front hero & ballista!)
  s.isoPrism(cx, foot - 70, 14, 5, 16, '#58546B', '#464357', '#333040', '#23212D', '#9B94B8');
  s.rect(cx - 12, foot - 88, 24, 2, '#E5B43B');
  drawPixelCrystal(s, cx, foot - 96, '#EDB8FF', '#FFFFFF', '#D466FF', '#731CA6');
  s.px(cx - 10, foot - 92, '#E6B3FF');
  s.px(cx + 10, foot - 92, '#E6B3FF');

  // Front crenellations leaving open center stage for Hero + Multi-Shot Ballista
  for (const mx of [-26, -15, 9, 20]) {
    s.rect(cx + mx - 1, foot - 69, 8, 8, INK);
    s.rect(cx + mx, foot - 68, 6, 7, mx < 0 ? '#E8E2D6' : '#B5ADA0');
    s.rect(cx + mx, foot - 68, 6, 2, '#F5C443');
  }

  // Orbiting amethyst crystals on flanking iron sconces
  drawPixelCrystal(s, cx - 27, foot - 48, '#EDB8FF', '#FAD6FF', '#C452FF', '#6F1B9E');
  drawPixelCrystal(s, cx + 27, foot - 48, '#EDB8FF', '#FAD6FF', '#C452FF', '#6F1B9E');

  // Armored Hero Archer + Multi-Shot Twin-Rail Arcane Ballista standing cleanly IN FRONT!
  drawPixelArcher(s, cx - 9, foot - 60, '#8E35D4', '#C475FF', '#444154', '#2C2A38', '#E5B43B', '#FFE580');
  s.rect(cx + 1, foot - 68, 17, 6, INK);
  s.rect(cx + 2, foot - 67, 15, 4, '#3D3B4D');
  s.rect(cx + 3, foot - 69, 11, 2, '#F5C443');
  s.line(cx + 11, foot - 73, cx + 18, foot - 61, INK);
  s.line(cx + 11, foot - 72, cx + 17, foot - 62, '#C452FF');
  s.px(cx + 16, foot - 67, '#FAD6FF');
  s.px(cx + 18, foot - 67, '#D866FF');
  return s;
}

/** Tier 5 — LEGENDARY / HUYỀN THOẠI: Tallest celestial-gold citadel, ivory stone, radiant cyan/amber crystals, floating halo & master archer + golden ballista */
function renderTier5Legendary(): PixelCanvas {
  const s = new PixelCanvas(132, 144);
  const cx = 66;
  const foot = 136;

  // Grand tiered ivory-white granite foundation with heavy gold filigree
  s.isoPrism(cx, foot, 32, 13, 22, '#EFEADF', '#E2DAC9', '#C7BCAE', '#968B78', '#FFFFFF');
  s.rect(cx - 29, foot - 21, 5, 19, INK);
  s.rect(cx - 28, foot - 20, 4, 18, '#F5BA28');
  s.rect(cx + 24, foot - 21, 5, 19, INK);
  s.rect(cx + 24, foot - 20, 4, 18, '#B87612');
  s.rect(cx - 28, foot - 23, 56, 4, INK);
  s.rect(cx - 28, foot - 22, 56, 3, '#F5C443');
  s.rect(cx - 28, foot - 22, 28, 1, '#FFF6B8');
  // Grand golden sanctuary arch with cyan rune
  s.rect(cx - 6, foot - 19, 12, 17, INK);
  s.rect(cx - 5, foot - 18, 10, 16, '#F0B629');
  s.rect(cx - 3, foot - 16, 6, 13, '#10273B');
  s.px(cx, foot - 12, '#5CEEFF');
  s.rect(cx - 1, foot - 10, 3, 2, '#5CEEFF');
  s.px(cx, foot - 8, '#E6FFFF');

  // Towering Celestial Ivory Citadel Shaft
  s.isoPrism(cx, foot - 22, 26, 10, 42, '#EFE9DB', '#E0D7C5', '#C4B9A6', '#948976', '#FFFFFF');
  s.rect(cx - 23, foot - 61, 5, 39, INK);
  s.rect(cx - 22, foot - 60, 4, 38, '#F5BA28');
  s.rect(cx + 18, foot - 61, 5, 39, INK);
  s.rect(cx + 18, foot - 60, 4, 38, '#A66A10');
  s.rect(cx - 22, foot - 43, 44, 4, INK);
  s.rect(cx - 22, foot - 42, 44, 3, '#F5C443');
  s.rect(cx - 22, foot - 42, 22, 1, '#FFF6B8');

  // Twin Royal Crimson-Gold Falcon Banners
  drawPixelBanner(s, cx - 13, foot - 62, 9, 23, '#D62834', '#F55662', '#821018', '#FFE875');
  drawPixelBanner(s, cx + 4, foot - 62, 9, 23, '#D62834', '#F55662', '#821018', '#FFE875');

  // Radiant Cyan & Amber-Gold Sun-Crystals flanking the gold brackets
  drawPixelCrystal(s, cx - 30, foot - 52, '#A6F7FF', '#FFFFFF', '#5CEEFF', '#0E8BB0');
  drawPixelCrystal(s, cx + 30, foot - 52, '#FFF1A8', '#FFFFFF', '#FFD94A', '#C2740A');

  // Grand Gold-Clad Battlement Crown
  s.isoPrism(cx, foot - 64, 31, 12, 9, '#FFF09E', '#F5BA28', '#C98518', '#8C540B', '#FFFFDC');

  // Rear Celestial Gold Spire & Floating Halo Crest (drawn BEHIND front Master Archer & Ballista!)
  s.isoPrism(cx, foot - 80, 15, 6, 17, '#FFF4B0', '#F5BA28', '#C27E16', '#8A520A', '#FFFFFF');
  drawPixelCrystal(s, cx, foot - 103, '#A6F7FF', '#FFFFFF', '#5CEEFF', '#0E8BB0');

  // Floating Golden Celestial Halo & Twin Crest Wings above the spire
  for (let dx = -14; dx <= 14; dx++) {
    const hy = foot - 116 + Math.round((dx * dx) / 80);
    s.px(cx + dx, hy - 1, INK);
    s.px(cx + dx, hy + 1, INK);
    s.px(cx + dx, hy, Math.abs(dx) < 5 ? '#FFFFD6' : '#FFD94A');
  }
  s.rect(cx - 21, foot - 108, 6, 4, INK);
  s.rect(cx - 20, foot - 107, 4, 2, '#FFE869');
  s.rect(cx + 15, foot - 108, 6, 4, INK);
  s.rect(cx + 16, foot - 107, 4, 2, '#FFE869');

  // Front crenellations leaving open center balcony for Master Archer + Golden Ballista!
  for (const mx of [-29, -18, 12, 23]) {
    s.rect(cx + mx - 1, foot - 78, 8, 9, INK);
    s.rect(cx + mx, foot - 77, 6, 8, mx < 0 ? '#FAF3E3' : '#C9BFA9');
    s.rect(cx + mx, foot - 77, 6, 2, '#FFE869');
  }

  // Master Armored Elven-Gold Archer + Blazing Golden Ballista standing clearly IN FRONT!
  drawPixelArcher(s, cx - 10, foot - 69, '#D62834', '#FF6E78', '#F5BA28', '#A66710', '#FFE869', '#5CEEFF');
  s.rect(cx + 1, foot - 77, 19, 6, INK);
  s.rect(cx + 2, foot - 76, 17, 4, '#A85210');
  s.rect(cx + 4, foot - 78, 13, 2, '#FFF29E');
  s.line(cx + 12, foot - 83, cx + 19, foot - 70, INK);
  s.line(cx + 12, foot - 82, cx + 18, foot - 71, '#F5BA28');
  s.px(cx + 12, foot - 83, '#5CEEFF');
  s.px(cx + 18, foot - 70, '#FFD94A');
  s.rect(cx + 14, foot - 76, 9, 2, '#5CEEFF');
  s.px(cx + 23, foot - 76, '#FFFFFF');

  // Controlled opaque pixel energy sparkles around celestial crown
  s.px(cx - 22, foot - 96, '#5CEEFF');
  s.px(cx + 22, foot - 95, '#FFE869');
  s.px(cx - 14, foot - 122, '#FFFFFF');
  s.px(cx + 15, foot - 121, '#5CEEFF');
  return s;
}

/* ============================================================================
 *  HAND-AUTHORED CRISP PIXEL BITMAP FONT (4/5px wide, ZERO AA BLUR!)
 * ==========================================================================*/

const GLYPH_BASE: Record<string, readonly string[]> = {
  A: ['.##.', '#..#', '####', '#..#', '#..#', '#..#'],
  B: ['###.', '#..#', '###.', '#..#', '#..#', '###.'],
  C: ['.###', '#...', '#...', '#...', '#...', '.###'],
  D: ['###.', '#..#', '#..#', '#..#', '#..#', '###.'],
  E: ['####', '#...', '###.', '#...', '#...', '####'],
  G: ['.###', '#...', '#.##', '#..#', '#..#', '.###'],
  H: ['#..#', '#..#', '####', '#..#', '#..#', '#..#'],
  I: ['###', '.#.', '.#.', '.#.', '.#.', '###'],
  L: ['#...', '#...', '#...', '#...', '#...', '####'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#..#', '##.#', '#.##', '#..#', '#..#', '#..#'],
  O: ['.##.', '#..#', '#..#', '#..#', '#..#', '.##.'],
  P: ['###.', '#..#', '###.', '#...', '#...', '#...'],
  R: ['###.', '#..#', '###.', '#.#.', '#..#', '#..#'],
  S: ['.###', '#...', '.##.', '...#', '...#', '###.'],
  T: ['####', '.#..', '.#..', '.#..', '.#..', '.#..'],
  U: ['#..#', '#..#', '#..#', '#..#', '#..#', '.##.'],
  Y: ['#..#', '#..#', '.##.', '.#..', '.#..', '.#..'],
  '/': ['..#', '..#', '.#.', '.#.', '#..', '#..'],
  ' ': ['..', '..', '..', '..', '..', '..'],
};

interface GlyphEntry {
  base: string;
  hat?: readonly string[];
  dotBelow?: boolean;
  horn?: boolean;
}

const VIET_MAP: Record<string, GlyphEntry> = {
  Ổ: { base: 'O', hat: ['..#.', '.#.#', '#.#.'] },
  Ô: { base: 'O', hat: ['....', '.##.', '#..#'] },
  Ồ: { base: 'O', hat: ['#...', '.##.', '#..#'] },
  Ế: { base: 'E', hat: ['..#.', '.##.', '#..#'] },
  Ề: { base: 'E', hat: ['#...', '.##.', '#..#'] },
  Ư: { base: 'U', horn: true },
  Ờ: { base: 'O', horn: true, hat: ['#...', '.#..', '....'] },
  Ử: { base: 'U', horn: true, hat: ['.##.', '...#', '.#..'] },
  Ạ: { base: 'A', dotBelow: true },
};

function getGlyphWidth(ch: string): number {
  const spec = VIET_MAP[ch];
  const baseKey = spec ? spec.base : ch;
  const rows = GLYPH_BASE[baseKey];
  return rows ? rows[0].length : 3;
}

function measurePixelText(text: string): number {
  let w = 0;
  for (let i = 0; i < text.length; i++) {
    const gw = getGlyphWidth(text[i]);
    const hornExtra = VIET_MAP[text[i]]?.horn ? 1 : 0;
    w += gw + hornExtra + (i + 1 < text.length ? 1 : 0);
  }
  return w;
}

function drawPixelText(p: PixelCanvas, x: number, y: number, text: string, col: string, shadowCol?: string): void {
  const cx = Math.round(x);
  const by = Math.round(y);
  const renderPass = (drawCol: string, ox: number, oy: number) => {
    let pxX = cx;
    for (const ch of text) {
      const spec = VIET_MAP[ch];
      const baseKey = spec ? spec.base : ch;
      const rows = GLYPH_BASE[baseKey] ?? GLYPH_BASE[' '];
      const gw = rows[0].length;
      for (let r = 0; r < rows.length; r++) {
        for (let c = 0; c < gw; c++) {
          if (rows[r][c] === '#') p.px(pxX + c + ox, by + r + oy, drawCol);
        }
      }
      if (spec?.hat) {
        for (let r = 0; r < spec.hat.length; r++) {
          for (let c = 0; c < spec.hat[r].length; c++) {
            if (spec.hat[r][c] === '#') p.px(pxX + c + ox, by - 3 + r + oy, drawCol);
          }
        }
      }
      if (spec?.horn) {
        p.px(pxX + gw + ox, by + oy, drawCol);
        p.px(pxX + gw + ox, by + 1 + oy, drawCol);
      }
      if (spec?.dotBelow) {
        p.px(pxX + 1 + ox, by + 7 + oy, drawCol);
        p.px(pxX + 2 + ox, by + 7 + oy, drawCol);
      }
      pxX += gw + (spec?.horn ? 1 : 0) + 1;
    }
  };
  if (shadowCol) renderPass(shadowCol, 1, 1);
  renderPass(col, 0, 0);
}

function drawRetroBadge(p: PixelCanvas, meta: LineupBadgeMeta, y: number): void {
  const tw = measurePixelText(meta.label);
  const bw = Math.max(92, tw + 14);
  const bh = 20;
  const bx = Math.round(meta.cx - bw / 2);
  const by = Math.round(y);

  p.rect(bx, by, bw, bh, INK_COOL);
  p.rect(bx + 1, by + 1, bw - 2, bh - 2, meta.accentDark);
  p.rect(bx + 2, by + 2, bw - 4, bh - 4, '#242733');
  p.rect(bx + 2, by + 2, bw - 4, 2, meta.accent);
  p.rect(bx + 2, by + 2, bw - 4, 1, meta.accentHi);

  const tx = Math.round(meta.cx - tw / 2);
  drawPixelText(p, tx, by + 8, meta.label, '#FAF7EE', '#11131A');
}

/* ============================================================================
 *  PUBLIC LINEUP RENDERER
 * ==========================================================================*/

export function renderArcherLineupPixelCanvas(scale = 2): HTMLCanvasElement {
  const p = new PixelCanvas(ARCHER_LINEUP_W, ARCHER_LINEUP_H);
  p.rect(0, 0, ARCHER_LINEUP_W, ARCHER_LINEUP_H, ARCHER_LINEUP_BG);

  const sprites: readonly { meta: LineupBadgeMeta; spr: PixelCanvas; footRow: number; rx: number; ry: number }[] = [
    { meta: ARCHER_LINEUP_TIERS[0], spr: renderTier1Common(), footRow: 132, rx: 22, ry: 7 },
    { meta: ARCHER_LINEUP_TIERS[1], spr: renderTier2Uncommon(), footRow: 132, rx: 26, ry: 8 },
    { meta: ARCHER_LINEUP_TIERS[2], spr: renderTier3Rare(), footRow: 132, rx: 30, ry: 9 },
    { meta: ARCHER_LINEUP_TIERS[3], spr: renderTier4Epic(), footRow: 132, rx: 35, ry: 11 },
    { meta: ARCHER_LINEUP_TIERS[4], spr: renderTier5Legendary(), footRow: 136, rx: 40, ry: 12 },
  ];

  // Grounded pixel drop shadows aligned cleanly along ARCHER_LINEUP_BASE_Y
  for (const item of sprites) {
    drawGroundedShadow(p, item.meta.cx, ARCHER_LINEUP_BASE_Y + 3, item.rx, item.ry);
  }

  for (const item of sprites) {
    const ox = Math.round(item.meta.cx - item.spr.w / 2);
    const oy = ARCHER_LINEUP_BASE_Y - item.footRow;
    p.blitWithOutline(item.spr, ox, oy, INK);
  }

  for (const item of sprites) {
    drawRetroBadge(p, item.meta, 180);
  }

  const c = document.createElement('canvas');
  c.width = ARCHER_LINEUP_W * scale;
  c.height = ARCHER_LINEUP_H * scale;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < ARCHER_LINEUP_H; y++) {
    for (let x = 0; x < ARCHER_LINEUP_W; x++) {
      const col = p.grid[y][x];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  return c;
}

export function renderArcherLineupSheet(targetCanvas: HTMLCanvasElement, scale = 2): void {
  const rendered = renderArcherLineupPixelCanvas(scale);
  targetCanvas.width = rendered.width;
  targetCanvas.height = rendered.height;
  const ctx = targetCanvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(rendered, 0, 0);
}
