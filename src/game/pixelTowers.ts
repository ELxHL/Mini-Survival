/**
 * Strictly aligned Common (Phổ biến) medieval pixel-art tower sprite sheets.
 *
 * Follows the exact sprite-sheet specification:
 * - Native uniform square pixel grid per frame: 24x28 pixels
 * - 4 animation frames per tower: [Idle A, Idle B, Charge/Aim, Fire/Recoil]
 * - Identical tower base footing row (y = 26), proportions, weapon, palette,
 *   and warm dark ink outline (#251b18) across every frame
 * - Zero mixels, zero anti-aliasing, zero blur, zero smooth gradients,
 *   zero baked ground shadow, centered padding inside each cell
 */

import { renderPixelGridToDataUrl } from './pixelSprites';
import type { TowerTypeId } from './towerData';

export const PIXEL_TOWER_WIDTH = 24;
export const PIXEL_TOWER_HEIGHT = 28;
export const PIXEL_TOWER_FOOT_ROW = 26;

export interface PixelTowerSpec {
  id: TowerTypeId;
  label: string;
  width: number;
  height: number;
  fps: number;
  palette: Record<string, string>;
  frames: string[][];
}

// Shared warm medieval earthy ink & material ramps (matching pixelProps & pixelSprites)
const ARCHER_PALETTE: Record<string, string> = {
  k: '#251b18', // dark clean pixel outline
  S: '#c4c2b8', // stone light
  s: '#92918a', // stone mid
  z: '#63625c', // stone shadow
  W: '#c9935a', // oak wood light
  w: '#9e6b3c', // oak wood mid
  u: '#694224', // oak wood shadow
  G: '#6eb06b', // ranger hood/tunic light
  g: '#3f7d46', // ranger hood/tunic mid
  d: '#28522d', // ranger dark shadow
  f: '#f2c8a0', // warm skin
  e: '#1f1614', // eye ink
  R: '#d9534f', // pennant red light
  r: '#9e2e2c', // pennant red shadow
  b: '#e8d9bc', // bowstring / fletching
  y: '#f2d26b', // gold finial / charge glint
  q: '#d4f26b', // arrow flash bright
  h: '#fff7e2', // white flash core
};

const CANNON_PALETTE: Record<string, string> = {
  k: '#251b18', // dark clean pixel outline
  S: '#c9c8c0', // stone light
  s: '#959792', // stone mid
  z: '#626664', // stone shadow
  x: '#383838', // dark slit / muzzle hole
  M: '#909aa6', // iron highlight
  m: '#5a636e', // iron mid
  i: '#3a4048', // iron shadow
  w: '#9e6b3c', // wooden wheel
  u: '#694224', // wood shadow
  C: '#b85c48', // gunner coat light
  c: '#8a3e30', // gunner coat mid
  f: '#f2c8a0', // warm skin
  e: '#1f1614', // eye ink
  y: '#e8b948', // brass rim / spark
  o: '#f28738', // blast orange
  q: '#ffdf6b', // blast yellow
  h: '#fff7e2', // blast white core
  p: '#d8d4ca', // light pixel smoke
};

const MAGE_PALETTE: Record<string, string> = {
  k: '#251b18', // dark clean pixel outline
  S: '#dcdad2', // spire cream stone light
  s: '#adaea8', // spire stone mid
  z: '#757778', // spire stone shadow
  x: '#242b47', // rune slit deep indigo
  B: '#7084d4', // cobalt robe/hat light
  b: '#4658a6', // cobalt robe/hat mid
  n: '#2d3975', // cobalt dark shadow
  f: '#f2c8a0', // warm skin
  e: '#1f1614', // eye ink
  u: '#7d4f2c', // wood staff
  y: '#f0c44d', // gold buckle / hat star
  C: '#80e5ff', // cyan crystal light
  c: '#3ab8e6', // cyan crystal mid
  a: '#1e78ad', // cyan crystal shadow
  h: '#f2fcff', // pure magic flash core
};

// 24x28 ARCHER WATCHTOWER — Phổ biến (Common)
// Locked footing row 26: cols 4..19 (16px wide stone base). Deck sits on rows 14..15.
const ARCHER_FRAMES: string[][] = [
  // Frame 0: Idle A — pennant up, bow relaxed, standing guard
  [
    '........................',
    '..ky....................',
    '..kRRkk.................',
    '..kRRrRk................',
    '..krrrkk................',
    '..kw....kgggkk..........',
    '..kw...kGGGgggk.........',
    '..kw...kGfffgfk.........',
    '..kw...kffefeek.........',
    '..kw...kffffk...........',
    '..kw..kuGGGGgkb.........',
    '..kw..kuwgggkbwk........',
    '..kw..kwwGGGkbwk........',
    '..kw..k.kddkkb.k........',
    '..kWWWWWWWWWWWWWWWWWWk..',
    '..kwwuwwuwwuwwuwwuwwwk..',
    '..kkuuuuuuuuuuuuuuuukk..',
    '....kWk.kwwwwk.kWk......',
    '....kWk.kw..wk.kWk......',
    '....kWk.kkuukk.kWk......',
    '....kWk.kw..wk.kWk......',
    '....kWkuw.kk.wukWk......',
    '...kSSSSSSkkSSSSSSk.....',
    '...kSssssszzssssssk.....',
    '...kszzzzzzzzzzzzsk.....',
    '...kszzzzzzzzzzzzsk.....',
    '....kkkkkkkkkkkkkkkk....',
    '........................',
  ],
  // Frame 1: Idle B — pennant dips, gentle breathing bob, arrow nocked
  [
    '........................',
    '..ky....................',
    '..krrrkk................',
    '..kRRrRk................',
    '..kRRkk.................',
    '..kw....................',
    '..kw....kgggkk..........',
    '..kw...kGGGgggk.........',
    '..kw...kGfffgfk.........',
    '..kw...kffefeek.........',
    '..kw...kffffk...........',
    '..kw..kuGGGGgkbk........',
    '..kw..kuwgggkbbwk.......',
    '..kw..k.kddk.b.wk.......',
    '..kWWWWWWWWWWWWWWWWWWk..',
    '..kwwuwwuwwuwwuwwuwwwk..',
    '..kkuuuuuuuuuuuuuuuukk..',
    '....kWk.kwwwwk.kWk......',
    '....kWk.kw..wk.kWk......',
    '....kWk.kkuukk.kWk......',
    '....kWk.kw..wk.kWk......',
    '....kWkuw.kk.wukWk......',
    '...kSSSSSSkkSSSSSSk.....',
    '...kSssssszzssssssk.....',
    '...kszzzzzzzzzzzzsk.....',
    '...kszzzzzzzzzzzzsk.....',
    '....kkkkkkkkkkkkkkkk....',
    '........................',
  ],
  // Frame 2: Charge/Aim — bow raised & string drawn back, arrowhead glint
  [
    '........................',
    '..ky....................',
    '..kRRkk.................',
    '..kRRrRk................',
    '..krrrkk................',
    '..kw....kgggkk..........',
    '..kw...kGGGgggk.........',
    '..kw...kGfffgfk.........',
    '..kw...kffefeek..kk.....',
    '..kw...kffffk...kbwk....',
    '..kw..kuGGGGgbkkb.wky...',
    '..kw..kuwgggyyyyyywwyk..',
    '..kw..kwwGGggk..kbwk....',
    '..kw..k.kddkk...k.k.....',
    '..kWWWWWWWWWWWWWWWWWWk..',
    '..kwwuwwuwwuwwuwwuwwwk..',
    '..kkuuuuuuuuuuuuuuuukk..',
    '....kWk.kwwwwk.kWk......',
    '....kWk.kw..wk.kWk......',
    '....kWk.kkuukk.kWk......',
    '....kWk.kw..wk.kWk......',
    '....kWkuw.kk.wukWk......',
    '...kSSSSSSkkSSSSSSk.....',
    '...kSssssszzssssssk.....',
    '...kszzzzzzzzzzzzsk.....',
    '...kszzzzzzzzzzzzsk.....',
    '....kkkkkkkkkkkkkkkk....',
    '........................',
  ],
  // Frame 3: Fire/Recoil — subtle step-back, snapped bowstring, sharp pixel release flash
  [
    '........................',
    '..ky....................',
    '..kRRkk.................',
    '..kRRrRk................',
    '..krrrkk................',
    '..kw...kgggkk...........',
    '..kw..kGGGgggk..........',
    '..kw..kGfffgfk..........',
    '..kw..kffefeek..kk..q...',
    '..kw..kffffk...kwwkqh...',
    '..kw.kuGGGGgkkkbwwqhqq..',
    '..kw.kuwggggk..kbwqqh...',
    '..kw.kwwGGggk...kwk.q...',
    '..kw.k.kddkk....kk......',
    '..kWWWWWWWWWWWWWWWWWWk..',
    '..kwwuwwuwwuwwuwwuwwwk..',
    '..kkuuuuuuuuuuuuuuuukk..',
    '....kWk.kwwwwk.kWk......',
    '....kWk.kw..wk.kWk......',
    '....kWk.kkuukk.kWk......',
    '....kWk.kw..wk.kWk......',
    '....kWkuw.kk.wukWk......',
    '...kSSSSSSkkSSSSSSk.....',
    '...kSssssszzssssssk.....',
    '...kszzzzzzzzzzzzsk.....',
    '...kszzzzzzzzzzzzsk.....',
    '....kkkkkkkkkkkkkkkk....',
    '........................',
  ],
];

// 24x28 CANNON BASTION — Phổ biến (Common)
// Locked footing row 26: cols 3..20 (18px wide sturdy stone bastion).
const CANNON_FRAMES: string[][] = [
  // Frame 0: Idle A — iron-helmeted gunner ready, chunky cannon level
  [
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
    '.....kMMMkk.............',
    '....kMmmmmmk............',
    '....kyyyyyyk............',
    '....kffefeek...kkkkk....',
    '....kfffffk..kkMMMMMkk..',
    '....kCCCCCk.kMmmmmmmmxk.',
    '....kcccccikkmmiiiiiixk.',
    '....kcccccik.kkwwwwwkk..',
    '...kSSSSSSSSSSSSSSSSSSk.',
    '...kSSSssssssSSssssSSSk.',
    '...kSSksssssssssssskSSk.',
    '....kSsssssssssssszzk...',
    '....kiiiiiiiiiiiiiiik...',
    '....kSsssskxxkssszzzk...',
    '....kSsssskxxkssszzzk...',
    '....kSsssskxxkssszzzk...',
    '....kSssssszzsssszzzk...',
    '...kSSSSSSSSSSSSSSSSSk..',
    '...kSsssssszzzzzzzzzzk..',
    '...kszzzzzzzzzzzzzzzzk..',
    '...kszzzzzzzzzzzzzzzzk..',
    '....kkkkkkkkkkkkkkkkkk..',
    '........................',
  ],
  // Frame 1: Idle B — gunner shifts, tiny warm fuse spark appears
  [
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
    '.....kMMMkk.............',
    '....kMmmmmmk..o.........',
    '....kyyyyyyk..y.kkkkk...',
    '....kffefeek.kkMMMMMkk..',
    '....kfffffk.kMmmmmmmmxk.',
    '....kCCCCCk.kmmiiiiiixk.',
    '....kcccccik.kkwwwwwkk..',
    '...kSSSSSSSSSSSSSSSSSSk.',
    '...kSSSssssssSSssssSSSk.',
    '...kSSksssssssssssskSSk.',
    '....kSsssssssssssszzk...',
    '....kiiiiiiiiiiiiiiik...',
    '....kSsssskxxkssszzzk...',
    '....kSsssskxxkssszzzk...',
    '....kSsssskxxkssszzzk...',
    '....kSssssszzsssszzzk...',
    '...kSSSSSSSSSSSSSSSSSk..',
    '...kSsssssszzzzzzzzzzk..',
    '...kszzzzzzzzzzzzzzzzk..',
    '...kszzzzzzzzzzzzzzzzk..',
    '....kkkkkkkkkkkkkkkkkk..',
    '........................',
  ],
  // Frame 2: Charge/Aim — gunner braces down, bright yellow fuse flare
  [
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
    '....kMMMkk...yoy........',
    '...kMmmmmmk..qhq........',
    '...kyyyyyyk..yy.kkkkk...',
    '...kffefeek..kkMMMMMkk..',
    '...kfffffk..kMmmmmmmmxk.',
    '...kCCCCCk..kmmiiiiiixk.',
    '...kcccccik..kkwwwwwkk..',
    '...kSSSSSSSSSSSSSSSSSSk.',
    '...kSSSssssssSSssssSSSk.',
    '...kSSksssssssssssskSSk.',
    '....kSsssssssssssszzk...',
    '....kiiiiiiiiiiiiiiik...',
    '....kSsssskxxkssszzzk...',
    '....kSsssskxxkssszzzk...',
    '....kSsssskxxkssszzzk...',
    '....kSssssszzsssszzzk...',
    '...kSSSSSSSSSSSSSSSSSk..',
    '...kSsssssszzzzzzzzzzk..',
    '...kszzzzzzzzzzzzzzzzk..',
    '...kszzzzzzzzzzzzzzzzk..',
    '....kkkkkkkkkkkkkkkkkk..',
    '........................',
  ],
  // Frame 3: Fire/Recoil — barrel kicked back 2px, crisp orange/gold/white muzzle blast + smoke
  [
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
    '....kMMMkk..........pp..',
    '...kMmmmmmk........popp.',
    '...kyyyyyyk..kkkkk.oqo..',
    '...kffefeekkkMMMMMkoqho.',
    '...kfffffkkMmmmmmmqhhoq.',
    '...kCCCCCkkmmiiiiioqho..',
    '...kcccccikkkwwwwwk.oo..',
    '...kcccccik..kkkkk......',
    '...kSSSSSSSSSSSSSSSSSSk.',
    '...kSSSssssssSSssssSSSk.',
    '...kSSksssssssssssskSSk.',
    '....kSsssssssssssszzk...',
    '....kiiiiiiiiiiiiiiik...',
    '....kSsssskxxkssszzzk...',
    '....kSsssskxxkssszzzk...',
    '....kSsssskxxkssszzzk...',
    '....kSssssszzsssszzzk...',
    '...kSSSSSSSSSSSSSSSSSk..',
    '...kSsssssszzzzzzzzzzk..',
    '...kszzzzzzzzzzzzzzzzk..',
    '...kszzzzzzzzzzzzzzzzk..',
    '....kkkkkkkkkkkkkkkkkk..',
    '........................',
  ],
];

// 24x28 MAGE SPIRE — Phổ biến (Common)
// Locked footing row 26: cols 4..19 (16px wide tall cream-slate spire).
const MAGE_FRAMES: string[][] = [
  // Frame 0: Idle A — wizard calm, orb hovering low, dim rune slit
  [
    '........................',
    '..........kk............',
    '.........kBBk...........',
    '........kBbbk...........',
    '........kbybk...........',
    '.......kBBbbnk..........',
    '.....kkBBBBnnnkk...kck..',
    '....kBBBBnnnnnnnk.kChCk.',
    '.....kkkffffffkk...kac..',
    '........kffefek.....ku..',
    '........kffffk......ku..',
    '.......kBBBBbbk.....ku..',
    '.......kbbyybbnk....ku..',
    '.......kbbbbnnnk....ku..',
    '....kBBBBBBBBBBBBBBkku..',
    '....kbbbbnnnnnnnnnbkku..',
    '.....kSSSSSSSSSSSSSSk...',
    '.....kSSssssssssszzk....',
    '.....kSSssskxxksszzk....',
    '.....kSSssskxcksszzk....',
    '.....kSSssskxxksszzk....',
    '.....kSSssssssssszzk....',
    '....kSSSSSSSSSSSSSSSSk..',
    '....kSsssssszzzzzzzzzk..',
    '....kszzzzzzzzzzzzzzzk..',
    '....kszzzzzzzzzzzzzzzk..',
    '....kkkkkkkkkkkkkkkkkk..',
    '........................',
  ],
  // Frame 1: Idle B — orb floats 1px higher, glowing rune slit
  [
    '........................',
    '..........kk............',
    '.........kBBk...........',
    '........kBbbk...........',
    '........kbybk......kck..',
    '.......kBBbbnk....kChCk.',
    '.....kkBBBBnnnkk...kac..',
    '....kBBBBnnnnnnnk...ku..',
    '.....kkkffffffkk....ku..',
    '........kffefek.....ku..',
    '........kffffk......ku..',
    '.......kBBBBbbk.....ku..',
    '.......kbbyybbnk....ku..',
    '.......kbbbbnnnk....ku..',
    '....kBBBBBBBBBBBBBBkku..',
    '....kbbbbnnnnnnnnnbkku..',
    '.....kSSSSSSSSSSSSSSk...',
    '.....kSSssssssssszzk....',
    '.....kSSssskxxksszzk....',
    '.....kSSssskxCksszzk....',
    '.....kSSssskxcksszzk....',
    '.....kSSssssssssszzk....',
    '....kSSSSSSSSSSSSSSSSk..',
    '....kSsssssszzzzzzzzzk..',
    '....kszzzzzzzzzzzzzzzk..',
    '....kszzzzzzzzzzzzzzzk..',
    '....kkkkkkkkkkkkkkkkkk..',
    '........................',
  ],
  // Frame 2: Charge/Aim — staff lifted, orbiting cyan charge pixels, rune blazing
  [
    '........................',
    '..........kk........c...',
    '.........kBBk......kCk..',
    '........kBbbk.....cChCc.',
    '........kbybk......kCk..',
    '.......kBBbbnk......c...',
    '.....kkBBBBnnnkk....ku..',
    '....kBBBBnnnnnnnk...ku..',
    '.....kkkffffffkk....ku..',
    '........kffefek.....ku..',
    '........kffffk......ku..',
    '.......kBBBBbbk....kku..',
    '.......kbbyybbnk....ku..',
    '.......kbbbbnnnk....ku..',
    '....kBBBBBBBBBBBBBBkku..',
    '....kbbbbnnnnnnnnnbkku..',
    '.....kSSSSSSSSSSSSSSk...',
    '.....kSSssskccksszzk....',
    '.....kSSssskChCksszk....',
    '.....kSSssskChCksszk....',
    '.....kSSssskccksszzk....',
    '.....kSSssssssssszzk....',
    '....kSSSSSSSSSSSSSSSSk..',
    '....kSsssssszzzzzzzzzk..',
    '....kszzzzzzzzzzzzzzzk..',
    '....kszzzzzzzzzzzzzzzk..',
    '....kkkkkkkkkkkkkkkkkk..',
    '........................',
  ],
  // Frame 3: Fire/Recoil — staff thrust forward, bright cyan & white cast burst
  [
    '........................',
    '..........kk............',
    '.........kBBk.......h...',
    '........kBbbk......chc..',
    '........kbybk.....chhhc.',
    '.......kBBbbnk....cChCc.',
    '.....kkBBBBnnnkk...chc..',
    '....kBBBBnnnnnnnk...ku..',
    '.....kkkffffffkk....ku..',
    '........kffefek.....ku..',
    '........kffffk......ku..',
    '.......kBBBBbbk....kku..',
    '.......kbbyybbnk....ku..',
    '.......kbbbbnnnk....ku..',
    '....kBBBBBBBBBBBBBBkku..',
    '....kbbbbnnnnnnnnnbkku..',
    '.....kSSSSSSSSSSSSSSk...',
    '.....kSSssskxxksszzk....',
    '.....kSSssskxCksszzk....',
    '.....kSSssskxhksszzk....',
    '.....kSSssskxCksszzk....',
    '.....kSSssssssssszzk....',
    '....kSSSSSSSSSSSSSSSSk..',
    '....kSsssssszzzzzzzzzk..',
    '....kszzzzzzzzzzzzzzzk..',
    '....kszzzzzzzzzzzzzzzk..',
    '....kkkkkkkkkkkkkkkkkk..',
    '........................',
  ],
];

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
