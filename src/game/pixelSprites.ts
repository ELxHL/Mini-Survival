/**
 * Hand-crafted original medieval pixel-art enemy sprite sheets.
 * Every enemy archetype ships a full 50-frame uniform-grid animation set:
 * - idle:   15 frames (gentle breathing, blink, weapon/core shimmer)
 * - walk:   15 frames (smooth gait / hop / stomp, alternating legs, arm swing)
 * - attack: 15 frames (windup, telegraph glint, forward lunge + strike smear, recoil)
 * - die:     5 frames (hit recoil, slump, crumble/flatten, burst shards, fade dust)
 * Total: 15 + 15 + 15 + 5 = 50 frames per enemy.
 *
 * Output uses crisp-edged SVG data URIs (`shape-rendering="crispEdges"`) with
 * horizontal run-length merging so frames stay tiny, razor-sharp at any zoom,
 * and free of mixels, blur, anti-aliasing, or smooth gradients.
 */

export type PixelEnemyKey = 'coral' | 'amber' | 'teal' | 'violet';
export type SpriteAnimState = 'idle' | 'walk' | 'attack' | 'die';

export const ANIM_FRAME_COUNTS: Readonly<Record<SpriteAnimState, number>> = {
  idle: 15,
  walk: 15,
  attack: 15,
  die: 5,
};

export const TOTAL_ANIM_FRAMES =
  ANIM_FRAME_COUNTS.idle +
  ANIM_FRAME_COUNTS.walk +
  ANIM_FRAME_COUNTS.attack +
  ANIM_FRAME_COUNTS.die; // 50

export interface PixelSpriteSpec {
  width: number;
  height: number;
  palette: Record<string, string>;
  anims: Record<SpriteAnimState, string[][]>;
  /** Default walk cycle alias (15 frames) kept for backward compatibility */
  frames: string[][];
}

/** Converts a character pixel matrix into a compact run-length crispEdges SVG data URI */
export function renderPixelGridToDataUrl(
  rows: readonly string[],
  palette: Readonly<Record<string, string>>,
  scale = 4,
): string {
  const h = rows.length;
  const w = rows[0]?.length ?? 0;
  const rects: string[] = [];

  for (let y = 0; y < h; y++) {
    const row = rows[y] ?? '';
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') {
        x++;
        continue;
      }
      const color = palette[ch];
      if (!color) {
        x++;
        continue;
      }
      let span = 1;
      while (x + span < row.length && row[x + span] === ch) span++;
      rects.push(`<rect x="${x}" y="${y}" width="${span}" height="1" fill="${color}"/>`);
      x += span;
    }
  }

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w * scale}" height="${h * scale}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">` +
    rects.join('') +
    `</svg>`;

  const base64 =
    typeof btoa === 'function'
      ? btoa(unescape(encodeURIComponent(svg)))
      : Buffer.from(svg, 'utf8').toString('base64');

  return `data:image/svg+xml;base64,${base64}`;
}

/** Integer matrix helper for crisp, zero-blur procedural pixel animation frames */
class MatrixCanvas {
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

  /** Blit a sub-slice of rows from a base grid with integer offset & optional vertical row stretch/skip */
  blit(
    src: readonly string[],
    dx: number,
    dy: number,
    srcYStart = 0,
    srcYEnd = src.length - 1,
  ) {
    for (let y = srcYStart; y <= srcYEnd; y++) {
      const row = src[y];
      if (!row) continue;
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch !== '.' && ch !== ' ') this.px(x + dx, y + dy, ch);
      }
    }
  }

  toRows(): string[] {
    return this.buf.map((r) => r.join(''));
  }
}

/** Shifts a grid cleanly while preserving its outline & exact dimensions */
function makeShiftedFrame(
  base: readonly string[],
  w: number,
  h: number,
  dx: number,
  dy: number,
  splitY?: number,
  topDy = 0,
  bottomDx = 0,
): string[] {
  const c = new MatrixCanvas(w, h);
  if (splitY !== undefined) {
    c.blit(base, dx + bottomDx, dy, splitY, base.length - 1);
    c.blit(base, dx, dy + topDy, 0, splitY - 1);
  } else {
    c.blit(base, dx, dy);
  }
  return c.toRows();
}

/** Generates a 15-frame breathing idle cycle with smooth blinks & optional core/glint pulse */
function buildIdle15(
  base: readonly string[],
  w: number,
  h: number,
  splitY: number,
  accentFn?: (c: MatrixCanvas, f: number) => void,
): string[][] {
  const bobSeq = [0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0];
  return Array.from({ length: 15 }, (_, f) => {
    const c = new MatrixCanvas(w, h);
    const dy = bobSeq[f];
    // Feet anchored cleanly at bottom; torso/head breathes softly
    c.blit(base, 0, 0, splitY, h - 1);
    c.blit(base, 0, dy, 0, splitY - 1);
    // Subtle single-pixel side sway at peak breath frames
    if (f === 5 || f === 6) {
      for (let x = 0; x < w; x++) {
        if (c.get(x, splitY - 1) === '.' && base[splitY - 1]?.[x] !== '.') {
          c.px(x, splitY - 1, base[splitY - 1][x]);
        }
      }
    }
    accentFn?.(c, f);
    return c.toRows();
  });
}

/** Generates a 15-frame smooth walk gait with alternating feet & upper-body hop */
function buildWalk15(
  base: readonly string[],
  w: number,
  h: number,
  splitY: number,
  maxBounce = 2,
  stepShift = 1,
  accentFn?: (c: MatrixCanvas, f: number) => void,
): string[][] {
  const midX = Math.floor(w / 2);
  return Array.from({ length: 15 }, (_, f) => {
    const phase = (f / 15) * Math.PI * 2;
    const bounce = Math.round(Math.abs(Math.sin(phase)) * maxBounce);
    const leanX = f >= 2 && f <= 5 ? 1 : f >= 10 && f <= 13 ? -1 : 0;
    const leftLift = f >= 1 && f <= 6 ? -1 : 0;
    const rightLift = f >= 8 && f <= 13 ? -1 : 0;
    const leftDx = f >= 1 && f <= 4 ? -stepShift : f >= 8 && f <= 11 ? stepShift : 0;
    const rightDx = -leftDx;

    const c = new MatrixCanvas(w, h);

    // Lower body: alternating left/right leg stride
    for (let y = splitY; y < h; y++) {
      const row = base[y];
      if (!row) continue;
      for (let x = 0; x < w; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        if (x < midX) {
          c.px(x + leftDx, y + leftLift, ch);
        } else {
          c.px(x + rightDx, y + rightLift, ch);
        }
      }
    }

    // Upper body: smooth hop & slight forward lean
    c.blit(base, leanX, -bounce, 0, splitY - 1);
    accentFn?.(c, f);
    return c.toRows();
  });
}

/** Generates a snappy 15-frame attack animation: windup -> telegraph -> lunge strike -> recoil -> settle */
function buildAttack15(
  base: readonly string[],
  w: number,
  h: number,
  splitY: number,
  sparkChar: string,
  flashChar: string,
  outlineChar: string,
  accentFn?: (c: MatrixCanvas, f: number) => void,
): string[][] {
  // Smooth X offset curve across all 15 frames
  const lungeX = [-1, -1, -2, -2, -2, -1, 1, 2, 2, 1, 0, 0, 0, 0, 0];
  const lungeY = [0, 0, -1, -1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0];
  return Array.from({ length: 15 }, (_, f) => {
    const c = new MatrixCanvas(w, h);
    const dx = lungeX[f];
    const dy = lungeY[f];
    c.blit(base, Math.round(dx * 0.5), 0, splitY, h - 1);
    c.blit(base, dx, dy, 0, splitY - 1);

    // Telegraph charge glint on windup peak (frames 3..5)
    if (f >= 3 && f <= 5) {
      const gx = Math.min(w - 2, w - 3);
      const gy = Math.max(2, Math.floor(h * 0.28));
      c.px(gx, gy, f === 5 ? flashChar : sparkChar);
      if (f >= 4) {
        c.px(gx - 1, gy, sparkChar);
        c.px(gx, gy - 1, sparkChar);
      }
    }

    // Crisp pixel strike slash arc on impact (frames 6..10)
    if (f >= 6 && f <= 10) {
      const sx = w - 2;
      const sy = Math.floor(h * 0.35);
      if (f === 6) {
        c.px(sx, sy - 2, outlineChar);
        c.px(sx, sy - 1, flashChar);
        c.px(sx, sy, sparkChar);
      } else if (f === 7 || f === 8) {
        c.rect(sx - 1, sy - 3, 2, 6, sparkChar);
        c.rect(sx, sy - 2, 1, 4, flashChar);
        c.px(sx - 2, sy + 3, outlineChar);
        c.px(sx, sy - 4, flashChar);
      } else if (f === 9) {
        c.px(sx, sy + 1, sparkChar);
        c.px(sx - 1, sy + 2, flashChar);
        c.px(sx, sy + 3, sparkChar);
      } else {
        c.px(sx, sy + 2, sparkChar);
      }
    }

    accentFn?.(c, f);
    return c.toRows();
  });
}

/** Generates a crisp 5-frame death animation: hit recoil -> slump -> flatten -> shards -> dust fade */
function buildDie5(
  base: readonly string[],
  w: number,
  h: number,
  mainChar: string,
  darkChar: string,
  sparkChar: string,
  outlineChar: string,
): string[][] {
  const frames: string[][] = [];

  // Frame 0: Sharp recoil pop & bright flash
  {
    const c = new MatrixCanvas(w, h);
    c.blit(base, -1, -1);
    c.px(Math.floor(w / 2), Math.floor(h / 2) - 2, sparkChar);
    c.px(Math.floor(w / 2) + 1, Math.floor(h / 2) - 1, sparkChar);
    frames.push(c.toRows());
  }

  // Frame 1: Slump down ~25% compression
  {
    const c = new MatrixCanvas(w, h);
    for (let y = 0; y < h; y++) {
      const dstY = Math.min(h - 2, Math.floor(h * 0.22 + y * 0.78));
      const row = base[y];
      if (!row) continue;
      for (let x = 0; x < w; x++) {
        if (row[x] !== '.' && row[x] !== ' ') c.px(x, dstY, row[x]);
      }
    }
    frames.push(c.toRows());
  }

  // Frame 2: Heavy flatten onto ground (~55% squashed puddle)
  {
    const c = new MatrixCanvas(w, h);
    const topY = Math.floor(h * 0.56);
    const spanW = Math.max(8, w - 4);
    const startX = Math.floor((w - spanW) / 2);
    c.rect(startX, h - 4, spanW, 2, outlineChar);
    c.rect(startX + 1, h - 5, spanW - 2, 2, darkChar);
    c.rect(startX + 2, h - 6, spanW - 4, 2, mainChar);
    c.px(startX + 2, topY + 2, sparkChar);
    c.px(startX + spanW - 3, topY + 1, sparkChar);
    frames.push(c.toRows());
  }

  // Frame 3: Burst pixel shards scattering outward
  {
    const c = new MatrixCanvas(w, h);
    const mid = Math.floor(w / 2);
    c.rect(mid - 5, h - 4, 10, 2, darkChar);
    c.rect(mid - 3, h - 5, 6, 1, mainChar);
    c.rect(mid - 6, h - 8, 2, 2, mainChar);
    c.rect(mid + 4, h - 9, 2, 2, sparkChar);
    c.rect(mid - 1, h - 10, 2, 2, outlineChar);
    c.px(mid - 7, h - 5, outlineChar);
    c.px(mid + 6, h - 4, darkChar);
    frames.push(c.toRows());
  }

  // Frame 4: Faint fading pixel dust specks
  {
    const c = new MatrixCanvas(w, h);
    const mid = Math.floor(w / 2);
    c.px(mid - 5, h - 3, darkChar);
    c.px(mid - 2, h - 6, sparkChar);
    c.px(mid + 3, h - 4, mainChar);
    c.px(mid + 5, h - 7, sparkChar);
    c.px(mid, h - 2, outlineChar);
    frames.push(c.toRows());
  }

  return frames;
}

// ---------------- PALETTES ----------------
const SLIME_PALETTE: Record<string, string> = {
  k: '#251b18',
  d: '#6e2228',
  m: '#a8343c',
  l: '#d15654',
  h: '#f2b8a8',
  w: '#f5efe6',
  e: '#1f1614',
};

const SLIME_BASE: string[] = [
  '..................',
  '..................',
  '..................',
  '..................',
  '......kkkkkk......',
  '....kkllllllkk....',
  '...klhllmmmmmmk...',
  '..klhlmmmmmmmmmk..',
  '..kllmmmmmmmmmmk..',
  '.kllmmkwwmkwwmmmk.',
  '.kmmmkwwekwwemmdk.',
  '.kmmmmkwwmkwwmmdk.',
  '.kmmmmmkkmmkmmddk.',
  '.kdmmmmmmddmddddk.',
  '..kddmmddddddddk..',
  '..kkddddddddddkk..',
  '....kkkkkkkkkk....',
  '..................',
];

const GOBLIN_PALETTE: Record<string, string> = {
  k: '#251b18',
  g: '#4a6b38',
  l: '#769a50',
  s: '#324a27',
  r: '#8c3128',
  c: '#b5483a',
  b: '#6e492c',
  w: '#966b43',
  t: '#4d321c',
  y: '#e8c448',
  e: '#1e1512',
  f: '#fff4bd',
};

const GOBLIN_BASE: string[] = [
  '....................',
  '......kkkkkkkk......',
  '.....kccrrrrrrk.....',
  '....kccrrrrrrrrk....',
  '..kk.kkkkkkkkkk.kk..',
  '..klkglgggggglgklk..',
  '...ksgglgggglggsk...',
  '....kggyekgyekgk....',
  '....kggggggggsgk.kk.',
  '.....ksggssggsk.kwwk',
  '.....kkbbbbbbkk.kwtk',
  '....kbgbbbbbbgbkkwtk',
  '....kskbyyyybgbskwtk',
  '....kskbbbbbbbkk.kk.',
  '.....kbbbbbbbbk.....',
  '.....kktt..ttkk.....',
  '.....kttk..kttk.....',
  '....ktttk..ktttk....',
  '....kkkk....kkkk....',
  '....................',
];

const ORC_PALETTE: Record<string, string> = {
  k: '#251b18',
  i: '#69757e',
  h: '#9daab3',
  d: '#434c54',
  t: '#367570',
  l: '#589c94',
  s: '#234f4c',
  w: '#d9ccb2',
  b: '#5c3c24',
  g: '#c9973e',
  r: '#c93a32',
  f: '#fff3b0',
};

const ORC_BASE: string[] = [
  '......................',
  '...kk............kk...',
  '..kwwk..kkkkkk..kwwk..',
  '..kwwkkkhhhhhhkkkwwk..',
  '...kkkhhiiiiiiiikkk...',
  '....kkiiiddddddiikk...',
  '....kklttttttttllk....',
  '....kttrtttktttrtk....',
  '....kttwttttttwttk....',
  '...kkksttssssstskkk...',
  '..khhkkkddddddddkkhk..',
  '.khiiikbbigggibbkiihk.',
  '.kiddikbbgwwwgbbkiddk.',
  '.kiddikbddddddddkiddk.',
  '..kkkkkbbddddddbbkkkk.',
  '......kdddddddddk.....',
  '......kdddk.kdddk.....',
  '.....kbbbdk.kdbbbk....',
  '.....kbbbbk.kbbbbk....',
  '.....kkkkk...kkkkk....',
  '......................',
  '......................',
];

const GOLEM_PALETTE: Record<string, string> = {
  k: '#211820',
  p: '#584b6e',
  h: '#86789e',
  d: '#382f48',
  c: '#5cc4d8',
  w: '#d9f9ff',
  a: '#f0b848',
  m: '#4a6b38',
};

const GOLEM_BASE: string[] = [
  '........................',
  '.........kkkkkk.........',
  '.......kkhhhhhhkk.......',
  '......khpppppppphk......',
  '.....khppdppppdpphk.....',
  '.....kppaaapppaaapk.....',
  '.....kpppddppddpppk.....',
  '..kkkkkkhhppppppkkkkkk..',
  '.khhhhhpppppppppppphhhk.',
  '.khhpppmppkcckppmpphhhk.',
  '.kpppppdpkcccwkppdppppk.',
  '.kppdppdpkcwwckppdppdpk.',
  '.kppdppdpkcccwkppdppdpk.',
  '.kdddppdpkkcckkppdppddk.',
  '.kdddk.kppddddppk.kdddk.',
  '..kkk..kddddddddk..kkk..',
  '.......kppdkkppdk.......',
  '......khppk..kpphk......',
  '......kppdk..kdppk......',
  '......kdddk..kdddk......',
  '.....kddddk..kddddk.....',
  '.....kkkkk....kkkkk.....',
  '........................',
  '........................',
];

// ---------------- BUILD FULL 50-FRAME ANIM SETS ----------------
const slimeAnims: Record<SpriteAnimState, string[][]> = {
  idle: buildIdle15(SLIME_BASE, 18, 18, 14, (c, f) => {
    // Periodic blink on frames 11..12
    if (f === 11 || f === 12) {
      c.rect(7, 10, 2, 1, 'm');
      c.rect(11, 10, 2, 1, 'm');
    }
    // Specular sheen shimmer
    if (f >= 4 && f <= 8) c.px(6, 7, 'h');
  }),
  walk: Array.from({ length: 15 }, (_, f) => {
    const hopCurve = [0, 0, -1, -2, -2, -1, 0, 1, 1, 0, -1, -2, -1, 0, 0];
    const dy = hopCurve[f];
    const dx = f >= 3 && f <= 5 ? 1 : f >= 10 && f <= 12 ? -1 : 0;
    return makeShiftedFrame(SLIME_BASE, 18, 18, dx, Math.min(0, dy), 14, dy, 0);
  }),
  attack: buildAttack15(SLIME_BASE, 18, 18, 14, 'l', 'h', 'k'),
  die: buildDie5(SLIME_BASE, 18, 18, 'm', 'd', 'h', 'k'),
};

const goblinAnims: Record<SpriteAnimState, string[][]> = {
  idle: buildIdle15(GOBLIN_BASE, 20, 20, 15, (c, f) => {
    if (f === 10 || f === 11) {
      c.px(7, 7, 'g');
      c.px(11, 7, 'g');
    }
    if (f >= 5 && f <= 9) c.px(17, 9, 'y'); // tiny club glint
  }),
  walk: buildWalk15(GOBLIN_BASE, 20, 20, 15, 2, 1),
  attack: buildAttack15(GOBLIN_BASE, 20, 20, 15, 'y', 'f', 'k'),
  die: buildDie5(GOBLIN_BASE, 20, 20, 'g', 's', 'y', 'k'),
};

const orcAnims: Record<SpriteAnimState, string[][]> = {
  idle: buildIdle15(ORC_BASE, 22, 22, 16, (c, f) => {
    if (f >= 6 && f <= 8) {
      c.px(10, 11, 'g');
      c.px(11, 11, 'f');
    }
  }),
  walk: buildWalk15(ORC_BASE, 22, 22, 16, 1, 1),
  attack: buildAttack15(ORC_BASE, 22, 22, 16, 'g', 'f', 'k'),
  die: buildDie5(ORC_BASE, 22, 22, 't', 's', 'w', 'k'),
};

const golemAnims: Record<SpriteAnimState, string[][]> = {
  idle: buildIdle15(GOLEM_BASE, 24, 24, 17, (c, f) => {
    // Glowing rune core pulse across all 15 frames
    if (f >= 4 && f <= 10) {
      c.rect(11, 11, 2, 2, 'w');
      c.px(10, 10, 'c');
      c.px(13, 12, 'c');
    }
  }),
  walk: buildWalk15(GOLEM_BASE, 24, 24, 17, 1, 1, (c, f) => {
    if (f % 5 === 0) c.px(11, 11, 'w');
  }),
  attack: buildAttack15(GOLEM_BASE, 24, 24, 17, 'c', 'w', 'k', (c, f) => {
    if (f >= 4 && f <= 9) {
      c.rect(11, 11, 2, 2, 'w');
      c.px(10, 10, 'a');
      c.px(13, 10, 'a');
    }
  }),
  die: buildDie5(GOLEM_BASE, 24, 24, 'p', 'd', 'c', 'k'),
};

export const PIXEL_ENEMY_SPECS: Record<PixelEnemyKey, PixelSpriteSpec> = {
  coral: {
    width: 18,
    height: 18,
    palette: SLIME_PALETTE,
    anims: slimeAnims,
    frames: slimeAnims.walk,
  },
  amber: {
    width: 20,
    height: 20,
    palette: GOBLIN_PALETTE,
    anims: goblinAnims,
    frames: goblinAnims.walk,
  },
  teal: {
    width: 22,
    height: 22,
    palette: ORC_PALETTE,
    anims: orcAnims,
    frames: orcAnims.walk,
  },
  violet: {
    width: 24,
    height: 24,
    palette: GOLEM_PALETTE,
    anims: golemAnims,
    frames: golemAnims.walk,
  },
};

function renderAnimSet(
  anims: Record<SpriteAnimState, string[][]>,
  palette: Record<string, string>,
  scale = 4,
): Record<SpriteAnimState, string[]> {
  return {
    idle: anims.idle.map((g) => renderPixelGridToDataUrl(g, palette, scale)),
    walk: anims.walk.map((g) => renderPixelGridToDataUrl(g, palette, scale)),
    attack: anims.attack.map((g) => renderPixelGridToDataUrl(g, palette, scale)),
    die: anims.die.map((g) => renderPixelGridToDataUrl(g, palette, scale)),
  };
}

/** Pre-rendered 50-frame (15 idle + 15 walk + 15 attack + 5 die) crisp pixel-art animations */
export const PIXEL_ENEMY_ANIMS: Record<PixelEnemyKey, Record<SpriteAnimState, string[]>> = {
  coral: renderAnimSet(slimeAnims, SLIME_PALETTE, 4),
  amber: renderAnimSet(goblinAnims, GOBLIN_PALETTE, 4),
  teal: renderAnimSet(orcAnims, ORC_PALETTE, 4),
  violet: renderAnimSet(golemAnims, GOLEM_PALETTE, 4),
};

/** 15-frame walk cycle alias for backward compatibility */
export const PIXEL_ENEMY_FRAMES: Record<PixelEnemyKey, string[]> = {
  coral: PIXEL_ENEMY_ANIMS.coral.walk,
  amber: PIXEL_ENEMY_ANIMS.amber.walk,
  teal: PIXEL_ENEMY_ANIMS.teal.walk,
  violet: PIXEL_ENEMY_ANIMS.violet.walk,
};

/** Resolves crisp integer frame index for looping (idle/walk/attack) or clamped (die) states */
export function resolveEnemyAnimFrame(
  state: SpriteAnimState,
  elapsedOrProgress: number,
  fps = 12,
): number {
  const count = ANIM_FRAME_COUNTS[state];
  if (state === 'die') {
    const p = Math.max(0, Math.min(0.9999, elapsedOrProgress));
    return Math.floor(p * count);
  }
  return Math.floor(Math.max(0, elapsedOrProgress) * Math.max(1, fps)) % count;
}
