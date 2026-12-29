/**
 * Playable Battlefield Hero System — Crisp 32×36 Native Pixel Art (upscaled to 128×128)
 * with FULL 60 Animation Frames per Hero:
 *   - 10 idle frames (breathing, cape/scarf sway, plume bob, weapon glint)
 *   - 15 walk frames (full stride gait, arm/weapon swing, fluttering cape)
 *   - 30 attack frames (anticipation windup -> charge aura -> dramatic slash/shot/spell burst -> recovery)
 *   -  5 die frames (stagger -> kneel -> collapse flat)
 */

export type HeroId = 'knight' | 'ranger' | 'frost_mage';
export type HeroAnimState = 'idle' | 'walk' | 'attack' | 'die';

export const HERO_FRAME_COUNTS: Record<HeroAnimState, number> = {
  idle: 10,
  walk: 15,
  attack: 30,
  die: 5,
};

export const HERO_SPRITE_W = 32;
export const HERO_SPRITE_H = 36;
export const HERO_FOOT_ROW = 33;

export const ALL_HERO_IDS: readonly HeroId[] = ['knight', 'ranger', 'frost_mage'] as const;
export const DEFAULT_HERO_ID: HeroId = 'knight';

export interface HeroDef {
  id: HeroId;
  name: string;
  shortName: string;
  roleLabel: string;
  skillName: string;
  skillDesc: string;
  maxHp: number;
  damage: number;
  attackRange: number;
  attackInterval: number;
  moveSpeed: number; // arena px/sec
  blockCap: number; // max enemies slowed/stopped nearby
  reviveSec: number;
  skillCooldown: number;
  accentColor: string;
  bgColor: string;
  splashRadius: number;
  slowFactor: number;
  slowDuration: number;
  stunDuration: number;
}

export const HERO_DEFS: Record<HeroId, HeroDef> = {
  knight: {
    id: 'knight',
    name: 'Kỵ Sĩ Ánh Dương',
    shortName: 'Kỵ Sĩ',
    roleLabel: 'Đỡ đòn · Cận chiến',
    skillName: 'Xoáy Kiếm',
    skillDesc: 'Chặn 2 quái, xoay kiếm gây choáng diện rộng mỗi 7s',
    maxHp: 320,
    damage: 34,
    attackRange: 68,
    attackInterval: 0.78,
    moveSpeed: 165,
    blockCap: 2,
    reviveSec: 9,
    skillCooldown: 7.0,
    accentColor: '#ffdf6b',
    bgColor: '#7a5418',
    splashRadius: 96,
    slowFactor: 0,
    slowDuration: 0,
    stunDuration: 0.95,
  },
  ranger: {
    id: 'ranger',
    name: 'Xạ Thủ Rừng Xanh',
    shortName: 'Xạ Thủ',
    roleLabel: 'Tầm xa · Chí mạng',
    skillName: 'Loạt Tên',
    skillDesc: 'Bắn xa cực nhanh, tung loạt tên xuyên giáp mỗi 6s',
    maxHp: 195,
    damage: 42,
    attackRange: 205,
    attackInterval: 0.62,
    moveSpeed: 205,
    blockCap: 0,
    reviveSec: 8,
    skillCooldown: 6.0,
    accentColor: '#7de889',
    bgColor: '#265c32',
    splashRadius: 72,
    slowFactor: 0,
    slowDuration: 0,
    stunDuration: 0,
  },
  frost_mage: {
    id: 'frost_mage',
    name: 'Pháp Sư Hàn Băng',
    shortName: 'Hàn Sư',
    roleLabel: 'Khống chế · Combo',
    skillName: 'Bão Tuyết',
    skillDesc: 'Làm chậm quái mở Combo Vỡ Giáp / Xuyên Tâm mỗi 6.5s',
    maxHp: 180,
    damage: 32,
    attackRange: 185,
    attackInterval: 0.85,
    moveSpeed: 185,
    blockCap: 0,
    reviveSec: 8.5,
    skillCooldown: 6.5,
    accentColor: '#7ce8ff',
    bgColor: '#1b567a',
    splashRadius: 118,
    slowFactor: 0.48,
    slowDuration: 3.0,
    stunDuration: 0,
  },
};

class HeroGrid {
  readonly w = HERO_SPRITE_W;
  readonly h = HERO_SPRITE_H;
  readonly buf: string[][];

  constructor() {
    this.buf = Array.from({ length: this.h }, () => Array.from({ length: this.w }, () => '.'));
  }

  px(x: number, y: number, ch: string) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 1 || ix >= this.w - 1 || iy < 1 || iy >= this.h - 1) return;
    this.buf[iy][ix] = ch;
  }

  rect(x: number, y: number, w: number, h: number, ch: string) {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) this.px(x + dx, y + dy, ch);
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, ch: string) {
    let cx = Math.round(x0);
    let cy = Math.round(y0);
    const ex = Math.round(x1);
    const ey = Math.round(y1);
    const dx = Math.abs(ex - cx);
    const dy = Math.abs(ey - cy);
    const sx = cx < ex ? 1 : -1;
    const sy = cy < ey ? 1 : -1;
    let err = dx - dy;
    while (true) {
      this.px(cx, cy, ch);
      if (cx === ex && cy === ey) break;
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

  rotateCollapse(step: number, chDust?: string): string[] {
    // Clean deterministic collapse transform for 5-frame die animations
    const out = new HeroGrid();
    const dropY = step * 3;
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const c = this.buf[y][x];
        if (c === '.' || c === 'k') continue;
        if (step >= 3) {
          const sx = Math.round(16 + (y - 20) * (step === 3 ? 0.65 : 0.92));
          const sy = Math.round(28 + (x - 16) * (step === 3 ? 0.36 : 0.22));
          out.px(sx, Math.min(HERO_FOOT_ROW, sy), c);
        } else {
          out.px(x - step, Math.min(HERO_FOOT_ROW, y + dropY), c);
        }
      }
    }
    if (chDust && step >= 2) {
      out.px(9, HERO_FOOT_ROW, chDust);
      out.px(22, HERO_FOOT_ROW - 1, chDust);
      out.px(14, HERO_FOOT_ROW - 3, chDust);
    }
    out.outline('k');
    return out.toRows();
  }

  toRows(): string[] {
    return this.buf.map((r) => r.join(''));
  }
}

export interface HeroSpriteSpec {
  palette: Record<string, string>;
  idle: string[][];
  walk: string[][];
  attack: string[][];
  die: string[][];
}

// =========================================================================
// 1. KỴ SĨ ÁNH DƯƠNG (Sun Paladin Knight — 32×36 crisp pixel grid)
// =========================================================================
const KNIGHT_PALETTE: Record<string, string> = {
  k: '#251b18', // warm dark ink outline
  W: '#fffdf2', // bright steel / slash core
  s: '#d8e0eb', // polished steel
  S: '#9ba8ba', // shaded steel
  z: '#626f82', // deep iron shadow
  Y: '#fff29c', // bright gold glint
  g: '#f0b83a', // sun gold
  G: '#b57718', // antique gold shadow
  R: '#ff6e5e', // crimson highlight
  r: '#c9342c', // royal crimson cape/plume
  d: '#801c1a', // deep crimson shadow
  f: '#f7cca0', // face skin
  e: '#211815', // eyes
  b: '#6e4526', // leather boots / belt
  B: '#472a16', // dark boot shade
};

function drawKnightFrame(
  state: 'idle' | 'walk' | 'attack',
  idx: number,
  skipOutline = false,
): HeroGrid {
  const g = new HeroGrid();
  const totalFrames = HERO_FRAME_COUNTS[state];
  const phase = (idx / totalFrames) * Math.PI * 2;
  const bob = state === 'idle' ? (Math.sin(phase) > 0.3 ? 1 : 0) : state === 'walk' ? (idx % 4 < 2 ? 0 : -1) : 0;
  const capeSway = Math.round(Math.sin(phase + 0.6) * (state === 'walk' ? 2.2 : 1.3));
  const legSwing = state === 'walk' ? Math.round(Math.sin(phase) * 3.1) : 0;
  const atkT = state === 'attack' ? idx / Math.max(1, totalFrames - 1) : 0;

  // Flowing crimson cape behind body
  g.rect(7 + capeSway, 15 + bob, 8, 12, 'r');
  g.rect(6 + capeSway, 18 + bob, 6, 10, 'r');
  g.rect(5 + capeSway, 22 + bob, 5, 6, 'd');
  g.line(9 + capeSway, 16 + bob, 7 + capeSway, 26 + bob, 'R');
  g.rect(8 + capeSway, 26 + bob, 5, 2, 'G'); // gold hem

  // Boots / greaves (locked at HERO_FOOT_ROW = 33)
  const lLegX = 12 - legSwing;
  const rLegX = 17 + legSwing;
  g.rect(lLegX, 27, 4, 4, 'S');
  g.rect(lLegX, 27, 2, 3, 's');
  g.rect(lLegX - 1, 31, 5, 3, 'b');
  g.rect(lLegX - 1, 33, 5, 1, 'B');
  g.rect(rLegX, 27, 4, 4, 'S');
  g.rect(rLegX + 1, 27, 2, 3, 's');
  g.rect(rLegX, 31, 5, 3, 'b');
  g.rect(rLegX, 33, 5, 1, 'B');

  // Armored tassets & torso breastplate
  g.rect(11, 22 + bob, 10, 6, 'S');
  g.rect(12, 22 + bob, 8, 5, 's');
  g.rect(11, 23 + bob, 10, 2, 'g'); // gold belt
  g.px(15, 23 + bob, 'Y');
  g.px(16, 23 + bob, 'Y');
  g.rect(14, 25 + bob, 4, 3, 'r'); // crimson tabard
  g.px(15, 26 + bob, 'g');

  // Broad chest armor + sun emblem
  g.rect(10, 14 + bob, 12, 9, 's');
  g.rect(10, 14 + bob, 3, 9, 'W');
  g.rect(19, 14 + bob, 3, 9, 'z');
  g.rect(14, 15 + bob, 4, 5, 'g');
  g.rect(15, 16 + bob, 2, 3, 'Y');

  // Pauldrons (golden trimmed shoulder plates)
  g.rect(8, 13 + bob, 5, 5, 's');
  g.rect(8, 13 + bob, 4, 2, 'W');
  g.rect(8, 17 + bob, 5, 1, 'g');
  g.rect(19, 13 + bob, 5, 5, 'S');
  g.rect(19, 13 + bob, 4, 2, 's');
  g.rect(19, 17 + bob, 5, 1, 'g');

  // Great helmet + bright crimson crest plume
  const plumeSway = Math.round(Math.sin(phase) * 1.1);
  g.rect(11 + plumeSway, 2 + bob, 8, 3, 'r');
  g.rect(13 + plumeSway, 1 + bob, 6, 2, 'R');
  g.rect(10 + plumeSway, 4 + bob, 4, 2, 'd');
  g.rect(13, 5 + bob, 6, 2, 'g'); // crest holder

  g.rect(11, 6 + bob, 10, 8, 's');
  g.rect(11, 6 + bob, 4, 7, 'W');
  g.rect(19, 7 + bob, 2, 7, 'S');
  g.rect(12, 6 + bob, 8, 1, 'g'); // brow trim
  g.rect(12, 9 + bob, 8, 3, 'z'); // visor slit
  g.rect(13, 10 + bob, 2, 1, 'Y'); // bright hero eye glint
  g.rect(17, 10 + bob, 2, 1, 'Y');
  g.rect(15, 9 + bob, 2, 4, 'g'); // gold nasal guard

  // Kite shield with sun cross on left side
  const shY = 17 + bob + (state === 'attack' && atkT > 0.3 ? 1 : 0);
  g.rect(6, shY, 6, 7, 'g');
  g.rect(7, shY + 1, 4, 5, 'r');
  g.rect(7, shY + 7, 4, 2, 'g');
  g.rect(8, shY + 8, 2, 1, 'G');
  g.line(9, shY + 1, 9, shY + 6, 'Y');
  g.line(7, shY + 3, 11, shY + 3, 'Y');

  // Broadsword (smooth 30-frame windup -> golden charge glint -> sweeping double-arc cleave -> recovery!)
  if (state === 'attack') {
    if (atkT < 0.28) {
      // Phase 1: anticipation windup rising smoothly behind shoulder
      const w = atkT / 0.28;
      const tipX = Math.round(25 + w * 4);
      const tipY = Math.round(10 - w * 7);
      g.line(22, 16 + bob, tipX - 1, tipY + 1, 'g');
      g.line(23, 15 + bob, tipX, tipY, 's');
      g.line(23, 14 + bob, tipX, tipY, 'W');
      g.rect(20, 14 + bob, 4, 2, 'g');
      if (w > 0.55) {
        g.px(tipX + 1, tipY, 'Y');
        g.px(tipX, tipY - 1, 'W');
      }
    } else if (atkT < 0.44) {
      // Phase 2: charged sun glint at apex
      g.line(22, 14 + bob, 29, 3 + bob, 'W');
      g.line(21, 15 + bob, 28, 4 + bob, 'Y');
      g.px(30, 3 + bob, 'W');
      g.px(29, 1 + bob, 'Y');
      g.px(27, 3 + bob, 'Y');
      g.rect(20, 14 + bob, 4, 2, 'g');
    } else if (atkT < 0.78) {
      // Phase 3: sweeping forward cleave + traveling golden crescent shockwave!
      const s = (atkT - 0.44) / 0.34;
      const bladeY = Math.round(11 + s * 13);
      g.line(20, 17 + bob, 29, bladeY, 's');
      g.line(20, 16 + bob, 30, bladeY - 1, 'W');
      g.rect(19, 15 + bob, 3, 5, 'g');
      // Expanding golden energy crescent
      const arcShift = Math.round(s * 2);
      g.line(23 + arcShift, Math.max(4, bladeY - 10), 29 + arcShift, bladeY - 2, 'Y');
      g.line(22 + arcShift, Math.max(5, bladeY - 9), 28 + arcShift, bladeY - 1, 'W');
      g.line(29 + arcShift, bladeY - 2, 28, Math.min(31, bladeY + 9), 'Y');
      g.line(28 + arcShift, bladeY - 1, 27, Math.min(30, bladeY + 8), 'W');
      g.px(Math.min(30, 29 + arcShift), Math.min(30, bladeY + 2), 'W');
      g.px(26, Math.min(31, bladeY + 7), 'Y');
    } else {
      // Phase 4: smooth follow-through settle back to guard
      const r = (atkT - 0.78) / 0.22;
      const tipX = Math.round(29 - r * 1);
      const tipY = Math.round(24 - r * 14);
      g.line(21, 18 + bob, tipX, tipY, 's');
      g.line(22, 18 + bob, tipX + 1, tipY - 1, 'W');
      g.rect(20, 17 + bob, 4, 2, 'g');
    }
  } else {
    const swTilt = state === 'idle' ? Math.round(Math.sin(phase) * 0.8) : -legSwing * 0.4;
    g.line(22, 18 + bob, 27, 8 + bob + swTilt, 'S');
    g.line(23, 17 + bob, 28, 7 + bob + swTilt, 's');
    g.line(23, 16 + bob, 28, 7 + bob + swTilt, 'W');
    g.rect(20, 17 + bob, 5, 2, 'g');
    g.px(22, 19 + bob, 'G');
  }

  if (!skipOutline) g.outline('k');
  return g;
}

// =========================================================================
// 2. XẠ THỦ RỪNG XANH (Emerald Woodland Ranger — 32×36 crisp pixel grid)
// =========================================================================
const RANGER_PALETTE: Record<string, string> = {
  k: '#251b18',
  E: '#9bf27e', // bright leaf highlight
  g: '#44a846', // emerald cloak
  G: '#266e2d', // deep forest shade
  d: '#18471f', // hood shadow
  Y: '#fff29c', // golden glint
  y: '#e8b03a', // golden scarf / brooch
  f: '#f7cca0', // face skin
  F: '#d9a477', // skin shadow
  h: '#6e4023', // hair / bow wood
  w: '#a66b38', // carved wood highlight
  b: '#5c361c', // boots / quiver
  B: '#382010', // dark boot shade
  W: '#fffdf2', // bowstring / fletching
  c: '#7de889', // magic arrow tip
};

function drawRangerFrame(
  state: 'idle' | 'walk' | 'attack',
  idx: number,
  skipOutline = false,
): HeroGrid {
  const g = new HeroGrid();
  const totalFrames = HERO_FRAME_COUNTS[state];
  const phase = (idx / totalFrames) * Math.PI * 2;
  const bob = state === 'idle' ? (Math.sin(phase) > 0.25 ? 1 : 0) : state === 'walk' ? (idx % 4 < 2 ? 0 : -1) : 0;
  const scarfSway = Math.round(Math.sin(phase + 0.5) * (state === 'walk' ? 2.4 : 1.3));
  const legSwing = state === 'walk' ? Math.round(Math.sin(phase) * 3.1) : 0;
  const atkT = state === 'attack' ? idx / Math.max(1, totalFrames - 1) : 0;

  // Quiver + feathered arrows strapped on back
  g.rect(8, 12 + bob, 4, 9, 'b');
  g.rect(9, 13 + bob, 2, 7, 'w');
  g.px(8, 10 + bob, 'W');
  g.px(9, 9 + bob, 'c');
  g.px(11, 10 + bob, 'W');
  g.px(10, 11 + bob, 'y');

  // Flowing emerald cloak + golden scarf tails
  g.rect(7 + scarfSway, 16 + bob, 7, 11, 'G');
  g.rect(6 + scarfSway, 19 + bob, 5, 8, 'g');
  g.line(5 + scarfSway, 14 + bob, 10, 14 + bob, 'y');
  g.line(4 + scarfSway, 15 + bob, 7 + scarfSway, 17 + bob, 'Y');

  // Agile leather boots (locked at HERO_FOOT_ROW = 33)
  const lLegX = 12 - legSwing;
  const rLegX = 17 + legSwing;
  g.rect(lLegX, 27, 4, 4, 'h');
  g.rect(lLegX - 1, 31, 5, 3, 'b');
  g.rect(lLegX - 1, 33, 5, 1, 'B');
  g.rect(rLegX, 27, 4, 4, 'h');
  g.rect(rLegX, 31, 5, 3, 'b');
  g.rect(rLegX, 33, 5, 1, 'B');

  // Ranger tunic + golden belt & diagonal baldric
  g.rect(11, 14 + bob, 10, 13, 'g');
  g.rect(11, 14 + bob, 3, 12, 'E');
  g.rect(18, 14 + bob, 3, 12, 'G');
  g.rect(11, 22 + bob, 10, 2, 'b');
  g.rect(15, 22 + bob, 2, 2, 'y');
  g.line(12, 15 + bob, 19, 22 + bob, 'b');
  g.rect(12, 14 + bob, 8, 2, 'y'); // golden collar scarf
  g.px(15, 15 + bob, 'Y');

  // Pointed woodland hood + expressive face
  g.rect(10, 5 + bob, 12, 9, 'g');
  g.rect(12, 3 + bob, 8, 3, 'g');
  g.rect(14, 2 + bob, 5, 2, 'E');
  g.px(18, 1 + bob, 'y'); // feather tip
  g.px(10, 4 + bob, 'G');
  g.rect(9, 6 + bob, 4, 3, 'd'); // hood fold back
  g.rect(12, 8 + bob, 8, 5, 'f');
  g.rect(12, 12 + bob, 8, 1, 'F');
  g.rect(14, 9 + bob, 2, 2, 'k'); // sharp eyes
  g.rect(18, 9 + bob, 2, 2, 'k');
  g.px(14, 9 + bob, 'W');
  g.px(18, 9 + bob, 'W');
  g.line(11, 7 + bob, 21, 7 + bob, 'E'); // sunlit hood brim

  // Tall carved yew longbow + dynamic draw/release!
  const bowX = state === 'attack' ? 24 : 23;
  const bowTopY = 8 + bob;
  const bowBotY = 25 + bob;
  g.line(bowX - 2, bowTopY, bowX + 2, bowTopY + 5, 'w');
  g.line(bowX + 2, bowTopY + 5, bowX + 3, 16 + bob, 'h');
  g.line(bowX + 3, 16 + bob, bowX + 2, bowBotY - 5, 'h');
  g.line(bowX + 2, bowBotY - 5, bowX - 2, bowBotY, 'w');
  g.px(bowX + 3, 16 + bob, 'y'); // golden grip

  const drawPull =
    state === 'attack'
      ? atkT < 0.52
        ? Math.round((atkT / 0.52) * 6)
        : atkT < 0.62
          ? 6
          : atkT < 0.72
            ? 0
            : Math.round(Math.sin(atkT * 28) * 1)
      : 0;
  // Bowstring
  g.line(bowX - 2, bowTopY + 1, bowX - 2 - drawPull, 16 + bob, 'W');
  g.line(bowX - 2 - drawPull, 16 + bob, bowX - 2, bowBotY - 1, 'W');

  if (state === 'attack' && atkT < 0.62) {
    // Nocked glowing emerald arrow with charging tip aura
    g.line(bowX - 3 - drawPull, 16 + bob, bowX + 5, 16 + bob, 'w');
    g.px(bowX + 6, 16 + bob, 'c');
    g.px(bowX + 7, 16 + bob, 'Y');
    g.px(bowX - 3 - drawPull, 15 + bob, 'E');
    g.px(bowX - 3 - drawPull, 17 + bob, 'E');
    if (atkT > 0.38) {
      g.px(bowX + 6, 14 + bob, 'Y');
      g.px(bowX + 6, 18 + bob, 'E');
    }
  } else if (state === 'attack' && atkT >= 0.62 && atkT < 0.94) {
    // Gleaming fired arrow streaking right with emerald wind trail!
    const fx = Math.min(30, bowX + 2 + Math.round((atkT - 0.62) * 26));
    g.line(Math.max(bowX, fx - 5), 16 + bob, fx, 16 + bob, 'W');
    g.px(fx - 2, 15 + bob, 'E');
    g.px(fx - 2, 17 + bob, 'E');
    g.px(fx, 16 + bob, 'c');
    g.px(fx + 1, 16 + bob, 'Y');
  }

  if (!skipOutline) g.outline('k');
  return g;
}

// =========================================================================
// 3. PHÁP SƯ HÀN BĂNG (Frost Archmage — 32×36 crisp pixel grid)
// =========================================================================
const FROST_PALETTE: Record<string, string> = {
  k: '#251b18',
  B: '#5daeff', // bright sapphire highlight
  b: '#266cb8', // royal sapphire robe
  D: '#153d73', // deep navy shadow
  W: '#f7fcff', // snow-white fur trim
  c: '#7ce8ff', // glowing ice crystal
  C: '#d9fbff', // blinding frost core
  Y: '#fff29c', // gold glint
  y: '#e6ae38', // wizard hat band / buckle
  f: '#f7cca0', // face skin
  F: '#d9a477', // skin shadow
  w: '#8c5a30', // oak staff
  h: '#523219', // staff shadow
};

function drawFrostFrame(
  state: 'idle' | 'walk' | 'attack',
  idx: number,
  skipOutline = false,
): HeroGrid {
  const g = new HeroGrid();
  const totalFrames = HERO_FRAME_COUNTS[state];
  const phase = (idx / totalFrames) * Math.PI * 2;
  const hover = state === 'idle' ? (Math.sin(phase) > 0.25 ? -1 : 0) : state === 'walk' ? (idx % 4 < 2 ? 0 : -1) : 0;
  const robeSway = Math.round(Math.sin(phase + 0.4) * (state === 'walk' ? 1.8 : 1.0));
  const atkT = state === 'attack' ? idx / Math.max(1, totalFrames - 1) : 0;

  // Flowing wizard robe base (locked to HERO_FOOT_ROW = 33)
  g.rect(10 + robeSway * 0.4, 24, 12, 9, 'b');
  g.rect(8 + robeSway * 0.7, 27, 16, 6, 'b');
  g.rect(8 + robeSway * 0.7, 27, 4, 6, 'B');
  g.rect(20 + robeSway * 0.4, 27, 4, 6, 'D');
  g.rect(8 + robeSway * 0.7, 31, 16, 2, 'W'); // crisp snow fur hem
  g.rect(10 + robeSway * 0.7, 33, 12, 1, 'D');

  // Torso mantle + golden star rune sash
  g.rect(10, 14 + hover, 12, 12, 'b');
  g.rect(10, 14 + hover, 4, 11, 'B');
  g.rect(19, 14 + hover, 3, 11, 'D');
  g.rect(14, 16 + hover, 4, 12, 'W'); // white vertical trim
  g.rect(15, 20 + hover, 2, 3, 'y'); // golden rune buckle
  g.rect(10, 14 + hover, 12, 2, 'W'); // fur shoulder mantle
  g.px(11, 15 + hover, 'c');
  g.px(20, 15 + hover, 'c');

  // Expressive shadowed wizard face + high-contrast glowing eyes + crisp beard
  g.rect(11, 10 + hover, 10, 4, 'D'); // deep under-brim hood shadow
  g.rect(12, 10 + hover, 8, 3, 'f');
  g.rect(12, 12 + hover, 8, 1, 'F');
  g.rect(13, 10 + hover, 2, 2, 'k'); // crisp dark eye sockets
  g.rect(17, 10 + hover, 2, 2, 'k');
  g.px(13, 11 + hover, 'c'); // bright cyan magic irises
  g.px(14, 10 + hover, 'C');
  g.px(17, 11 + hover, 'c');
  g.px(18, 10 + hover, 'C');
  g.rect(12, 13 + hover, 8, 2, 'W'); // full white wizard beard
  g.rect(14, 15 + hover, 4, 2, 'W'); // pointed beard tip

  // Tall iconic pointed wizard hat with gold star band
  g.rect(8, 8 + hover, 16, 2, 'D');
  g.rect(9, 7 + hover, 14, 2, 'b');
  g.rect(10, 5 + hover, 12, 2, 'y'); // golden band
  g.px(15, 5 + hover, 'Y');
  g.rect(11, 3 + hover, 9, 2, 'b');
  g.rect(12, 2 + hover, 6, 2, 'B');
  g.rect(10 + robeSway * 0.5, 1 + hover, 5, 2, 'B'); // bent tip!
  g.px(9 + robeSway * 0.5, 2 + hover, 'c'); // glowing tip crystal

  // Tall ice-crystal staff on right side
  const stRaise = state === 'attack' ? (atkT < 0.65 ? -3 : 0) : Math.round(Math.sin(phase) * 0.8);
  const stX = state === 'attack' && atkT > 0.3 ? 25 : 24;
  g.line(stX, 11 + hover + stRaise, stX, 32, 'w');
  g.line(stX + 1, 11 + hover + stRaise, stX + 1, 32, 'h');
  g.rect(stX - 1, 9 + hover + stRaise, 4, 3, 'y'); // gold collar

  // Radiant floating ice crystal head
  const crY = 6 + hover + stRaise;
  g.rect(stX - 2, crY - 1, 5, 5, 'c');
  g.rect(stX - 1, crY - 2, 3, 7, 'c');
  g.rect(stX - 1, crY, 3, 3, 'C');
  g.px(stX, crY + 1, 'W');

  // Multi-phase 30-frame swirling frost orb & ice lance cast!
  if (state === 'attack' && atkT >= 0.14 && atkT <= 0.94) {
    const orbit = atkT * Math.PI * 6;
    const rad = atkT < 0.5 ? 5 - atkT * 3 : 2 + (atkT - 0.5) * 6;
    const orbX = stX + Math.round(Math.cos(orbit) * Math.min(5, rad));
    const orbY = crY + Math.round(Math.sin(orbit) * Math.min(4, rad));
    g.px(orbX, orbY, 'C');
    g.px(stX + Math.round(Math.cos(orbit + Math.PI) * 4), crY + Math.round(Math.sin(orbit + Math.PI) * 3), 'c');
    if (atkT > 0.35 && atkT < 0.58) {
      g.px(stX - 4, crY + 1, 'W');
      g.px(stX + 4, crY - 1, 'W');
      g.px(stX, crY - 4, 'C');
    }
    if (atkT >= 0.55) {
      const lx = Math.min(30, stX + 1 + Math.round((atkT - 0.55) * 14));
      g.rect(lx - 1, crY + 2, 3, 3, 'c');
      g.px(lx, crY + 3, 'W');
      g.px(lx + 1, crY + 3, 'C');
    }
  } else {
    // Gentle orbiting ice sparkle in idle/walk
    const spX = stX + Math.round(Math.cos(phase * 2) * 3.5);
    const spY = crY + Math.round(Math.sin(phase * 2) * 2.5);
    g.px(spX, spY, 'C');
  }

  if (!skipOutline) g.outline('k');
  return g;
}

function buildHeroSpec(
  palette: Record<string, string>,
  drawFn: (state: 'idle' | 'walk' | 'attack', idx: number, skipOutline?: boolean) => HeroGrid,
  dustChar: string,
): HeroSpriteSpec {
  const idle = Array.from({ length: HERO_FRAME_COUNTS.idle }, (_, i) => drawFn('idle', i).toRows());
  const walk = Array.from({ length: HERO_FRAME_COUNTS.walk }, (_, i) => drawFn('walk', i).toRows());
  const attack = Array.from({ length: HERO_FRAME_COUNTS.attack }, (_, i) => drawFn('attack', i).toRows());
  const die = Array.from({ length: HERO_FRAME_COUNTS.die }, (_, i) =>
    drawFn('idle', 0, true).rotateCollapse(i, dustChar),
  );
  return { palette, idle, walk, attack, die };
}

export const HERO_SPRITE_SPECS: Record<HeroId, HeroSpriteSpec> = {
  knight: buildHeroSpec(KNIGHT_PALETTE, drawKnightFrame, 'Y'),
  ranger: buildHeroSpec(RANGER_PALETTE, drawRangerFrame, 'E'),
  frost_mage: buildHeroSpec(FROST_PALETTE, drawFrostFrame, 'C'),
};

export const MAX_HERO_LEVEL = 5;
export const MAX_META_HERO_LEVEL = 30;

export function getHeroMetaXpRequired(level: number): number {
  const lv = Math.max(1, Math.min(MAX_META_HERO_LEVEL, Math.floor(level)));
  return Math.round(40 + (lv - 1) * 28 + Math.pow(lv - 1, 1.35) * 8);
}

export function getHeroMetaGoldCost(level: number): number {
  const lv = Math.max(1, Math.min(MAX_META_HERO_LEVEL, Math.floor(level)));
  return Math.round(80 + (lv - 1) * 55 + Math.pow(lv - 1, 1.3) * 14);
}

export function getHeroMetaStatMult(level: number): number {
  const lv = Math.max(1, Math.min(MAX_META_HERO_LEVEL, Math.floor(level)));
  return Number((1 + (lv - 1) * 0.1).toFixed(2));
}

export function getHeroXpThreshold(level: number): number {
  const lv = Math.max(1, Math.min(MAX_HERO_LEVEL, Math.floor(level)));
  return Math.round(45 + (lv - 1) * 35 + Math.max(0, lv - 2) * 10);
}

export function getHeroLevelMult(level: number): number {
  const lv = Math.max(1, Math.min(MAX_HERO_LEVEL, Math.floor(level)));
  return 1 + (lv - 1) * 0.15;
}

export interface LiveHeroState {
  heroId: HeroId;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  hp: number;
  maxHp: number;
  level: number;
  xp: number;
  xpToNext: number;
  facing: 1 | -1;
  attackCooldown: number;
  skillCooldown: number;
  reviveTimer: number;
  isDead: boolean;
  dieAnimAge: number;
  hitFlash: number;
  animState: HeroAnimState;
  attackAnimTimer: number;
  skillPulseTimer: number;
  moveOrderRingTimer: number;
}

export function createInitialHeroState(
  heroId: HeroId,
  spawnX: number,
  spawnY: number,
  mightMult = 1,
): LiveHeroState {
  const def = HERO_DEFS[heroId];
  const maxHp = Math.round(def.maxHp * mightMult);
  return {
    heroId,
    x: spawnX,
    y: spawnY,
    targetX: spawnX,
    targetY: spawnY,
    hp: maxHp,
    maxHp,
    level: 1,
    xp: 0,
    xpToNext: getHeroXpThreshold(1),
    facing: -1,
    attackCooldown: 0,
    skillCooldown: 2.0,
    reviveTimer: 0,
    isDead: false,
    dieAnimAge: 0,
    hitFlash: 0,
    animState: 'idle',
    attackAnimTimer: 0,
    skillPulseTimer: 0,
    moveOrderRingTimer: 0,
  };
}

/** Adds XP to the hero and handles multi-level-up cleanly; returns true if leveled up. */
export function awardHeroXp(
  hero: LiveHeroState,
  amount: number,
  perkMightMult = 1,
): boolean {
  if (amount <= 0 || hero.level >= MAX_HERO_LEVEL) return false;
  hero.xp += amount;
  let leveled = false;
  while (hero.level < MAX_HERO_LEVEL && hero.xp >= hero.xpToNext) {
    hero.xp -= hero.xpToNext;
    hero.level += 1;
    hero.xpToNext = getHeroXpThreshold(hero.level);
    const def = HERO_DEFS[hero.heroId];
    hero.maxHp = Math.round(def.maxHp * perkMightMult * getHeroLevelMult(hero.level));
    hero.hp = hero.maxHp;
    leveled = true;
  }
  if (hero.level >= MAX_HERO_LEVEL) {
    hero.xp = 0;
  }
  return leveled;
}

export function isHeroId(val: unknown): val is HeroId {
  return typeof val === 'string' && (ALL_HERO_IDS as readonly string[]).includes(val);
}

export function resolveHeroAnimFrame(state: HeroAnimState, ageSec: number, fps = 12): number {
  const count = HERO_FRAME_COUNTS[state];
  if (state === 'die') {
    const t = Math.max(0, Math.min(1, ageSec / 0.72));
    return Math.min(count - 1, Math.floor(t * count));
  }
  return Math.floor(Math.max(0, ageSec) * fps) % count;
}

/** Moves hero smoothly toward (targetX, targetY) clamped inside arena bounds. */
export function stepHeroMovement(
  hero: LiveHeroState,
  dt: number,
  arenaW: number,
  arenaH: number,
): boolean {
  if (hero.isDead) return false;
  const def = HERO_DEFS[hero.heroId];
  const dx = hero.targetX - hero.x;
  const dy = hero.targetY - hero.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= 3) {
    hero.x = Math.max(36, Math.min(arenaW - 36, hero.targetX));
    hero.y = Math.max(60, Math.min(arenaH - 42, hero.targetY));
    return false;
  }
  const step = Math.min(dist, def.moveSpeed * dt);
  hero.x = Math.max(36, Math.min(arenaW - 36, hero.x + (dx / dist) * step));
  hero.y = Math.max(60, Math.min(arenaH - 42, hero.y + (dy / dist) * step));
  hero.facing = dx >= 0 ? 1 : -1;
  return true;
}

export function getHeroEffectiveDamage(heroId: HeroId, mightMult = 1, level = 1): number {
  return Math.round(HERO_DEFS[heroId].damage * Math.max(1, mightMult) * getHeroLevelMult(level));
}
