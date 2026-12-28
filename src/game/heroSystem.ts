/**
 * Playable Battlefield Hero System
 * Players pick 1 of 3 pixel Heroes in `Lập nhóm` -> `Hero` tab.
 * On the battlefield, click anywhere on the map to command the Hero to march there,
 * block/intercept enemies, auto-attack, and unleash their signature aura/skill.
 */

export type HeroId = 'knight' | 'ranger' | 'frost_mage';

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
    attackRange: 64,
    attackInterval: 0.78,
    moveSpeed: 165,
    blockCap: 2,
    reviveSec: 9,
    skillCooldown: 7.0,
    accentColor: '#ffdf6b',
    bgColor: '#7a5418',
    splashRadius: 92,
    slowFactor: 0,
    slowDuration: 0,
    stunDuration: 0.9,
  },
  ranger: {
    id: 'ranger',
    name: 'Xạ Thủ Rừng Xanh',
    shortName: 'Xạ Thủ',
    roleLabel: 'Tầm xa · Chí mạng',
    skillName: 'Loạt Tên',
    skillDesc: 'Bắn xa cực nhanh, tung 3 mũi tên xuyên giáp mỗi 6s',
    maxHp: 190,
    damage: 42,
    attackRange: 195,
    attackInterval: 0.62,
    moveSpeed: 205,
    blockCap: 0,
    reviveSec: 8,
    skillCooldown: 6.0,
    accentColor: '#7de889',
    bgColor: '#265c32',
    splashRadius: 0,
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
    maxHp: 175,
    damage: 30,
    attackRange: 175,
    attackInterval: 0.88,
    moveSpeed: 185,
    blockCap: 0,
    reviveSec: 8.5,
    skillCooldown: 6.5,
    accentColor: '#7ce8ff',
    bgColor: '#1b567a',
    splashRadius: 112,
    slowFactor: 0.45,
    slowDuration: 2.8,
    stunDuration: 0,
  },
};

export interface HeroSpriteSpec {
  palette: Record<string, string>;
  idle: string[][];
  walk: string[][];
  attack: string[][];
}

// Crisp 18x18 pixel art Hero matrices -> upscaled cleanly to sharp 128x128 with beveling & rim light!
const KNIGHT_PALETTE: Record<string, string> = {
  k: '#251b18',
  s: '#cfd8e3',
  S: '#8c99ab',
  w: '#f7f9fc',
  g: '#f5cc58',
  G: '#b8821d',
  r: '#c93a32',
  R: '#8a221c',
  f: '#f2c49b',
  b: '#5c3c24',
};

const KNIGHT_IDLE_0 = [
  '......kk..kk......',
  '.....krrkkrrk.....',
  '......krrrrk......',
  '.....kkSSSSkk.....',
  '....kSssssssSk....',
  '....kSswkkwsSk....',
  '....kSssssssSk....',
  '..k..kkggggkk..k..',
  '.kskkSrgssgrSkkgk.',
  '.kskkSssssssSkkgk.',
  '.kskkGSssssSGkgsk.',
  '..k.kSsgssgsSk.k..',
  '....kGSssssSGk....',
  '....kSsskkssSk....',
  '....kSSk..kSSk....',
  '....kbbk..kbbk....',
  '....kkkk..kkkk....',
  '..................',
];

const KNIGHT_IDLE_1 = [
  '..................',
  '......kk..kk......',
  '.....krrkkrrk.....',
  '......krrrrk......',
  '.....kkSSSSkk.....',
  '....kSssssssSk....',
  '....kSswkkwsSk....',
  '..k.kSssssssSk.k..',
  '.kskkSggggggSkkgk.',
  '.kskkSrgssgrSkkgk.',
  '.kskkSssssssSkgsk.',
  '..k.kGSssssSGk.k..',
  '....kSsgssgsSk....',
  '....kGSssssSGk....',
  '....kSsskkssSk....',
  '....kbbk..kbbk....',
  '....kkkk..kkkk....',
  '..................',
];

const KNIGHT_ATK = [
  '......kk..kk...kk.',
  '.....krrkkrrk.kwwk',
  '......krrrrk.kwwk.',
  '.....kkSSSSk.ksk..',
  '....kSsssssskksk..',
  '....kSswkkwsSkk...',
  '....kSssssssgk....',
  '....kkgggggggk....',
  '...kSrggggggSk....',
  '..kSrrssssssSk....',
  '..kSrgSssssSGk....',
  '...kSSssggssSk....',
  '....kSsskkssSk....',
  '...kSSk....kSSk...',
  '...kbbk....kbbk...',
  '...kkkk....kkkk...',
  '..................',
  '..................',
];

const RANGER_PALETTE: Record<string, string> = {
  k: '#251b18',
  g: '#4c9a42',
  G: '#2d6328',
  l: '#8be06c',
  f: '#f2c49b',
  h: '#6e4326',
  b: '#a66d3c',
  B: '#6b4222',
  w: '#fff9e8',
  y: '#eab242',
};

const RANGER_IDLE_0 = [
  '.......kkkkk......',
  '......kgggggk.....',
  '.....kglgggggk....',
  '....kGGGGGGGGkk...',
  '.....kffhhffk.....',
  '.....kfkkfkfk.....',
  '.....kffffffk.....',
  '....kkGggggGkk..k.',
  '...kGgglgglggk.kbk',
  '...kggGggggGgkkbwk',
  '...kGGbyyGGbk.kbwk',
  '....kGgggggGk..kbk',
  '....kGGGGGGGk...k.',
  '....kGggkggGk.....',
  '....khhk.khhk.....',
  '....kBBk.kBBk.....',
  '....kkkk.kkkk.....',
  '..................',
];

const RANGER_IDLE_1 = [
  '..................',
  '.......kkkkk......',
  '......kgggggk.....',
  '.....kglgggggk....',
  '....kGGGGGGGGkk...',
  '.....kffhhffk.....',
  '.....kfkkfkfk.....',
  '....kkffffffkk..k.',
  '...kGgglgglggk.kbk',
  '...kggGggggGgkkbwk',
  '...kGGbyyGGbk.kbwk',
  '....kGgggggGk..kbk',
  '....kGGGGGGGk...k.',
  '....kGggkggGk.....',
  '....khhk.khhk.....',
  '....kBBk.kBBk.....',
  '....kkkk.kkkk.....',
  '..................',
];

const RANGER_ATK = [
  '.......kkkkk......',
  '......kgggggk.....',
  '.....kglgggggk....',
  '....kGGGGGGGGkk...',
  '.....kffhhffk.....',
  '.....kfkkfkfk..k..',
  '.....kffffffk.kbk.',
  '....kGGggggGkkbwwk',
  '...kGgglgglggbwllk',
  '...kggGggggGkbwwk.',
  '...kGGbyyGGbk.kbk.',
  '....kGgggggGk..k..',
  '....kGGGGGGGk.....',
  '...kGggk..kggGk...',
  '...khhk...khhk....',
  '...kBBk...kBBk....',
  '...kkkk...kkkk....',
  '..................',
];

const FROST_PALETTE: Record<string, string> = {
  k: '#251b18',
  b: '#2d7db8',
  B: '#1a4f78',
  c: '#7ce8ff',
  C: '#d9fbff',
  f: '#f2c49b',
  g: '#f5cc58',
  w: '#e6f5ff',
  s: '#7d5430',
};

const FROST_IDLE_0 = [
  '........kkk.......',
  '.......kbbbk......',
  '......kbcbbbk.....',
  '.....kbbbbbbbk..k.',
  '....kBBBBBBBBBkkCk',
  '...kBggbbbbbggBkCk',
  '.....kffwwffk..kck',
  '.....kfckcfk...ksk',
  '.....kffffffk..ksk',
  '....kBBbbbbBBk.ksk',
  '...kBbcbggbcbBkksk',
  '...kBbbbbbbbbBk.k.',
  '...kBBBBBBBBBBk...',
  '....kbbccccbbk....',
  '....kBbbkkbbBk....',
  '....kBBk..kBBk....',
  '....kkkk..kkkk....',
  '..................',
];

const FROST_IDLE_1 = [
  '..................',
  '........kkk.......',
  '.......kbbbk......',
  '......kbcbbbk...k.',
  '.....kbbbbbbbk.kCk',
  '....kBBBBBBBBBkcck',
  '...kBggbbbbbggBkck',
  '.....kffwwffk..ksk',
  '.....kfckcfk...ksk',
  '....kBBbbbbBBkkksk',
  '...kBbcbggbcbBkksk',
  '...kBbbbbbbbbBk.k.',
  '...kBBBBBBBBBBk...',
  '....kbbccccbbk....',
  '....kBbbkkbbBk....',
  '....kBBk..kBBk....',
  '....kkkk..kkkk....',
  '..................',
];

const FROST_ATK = [
  '........kkk....kkk',
  '.......kbbbk..kCCk',
  '......kbcbbbk.kCck',
  '.....kbbbbbbbkkcck',
  '....kBBBBBBBBBksk.',
  '...kBggbbbbbggksk.',
  '.....kffwwffk.ksk.',
  '.....kfckcfk..ksk.',
  '....kBBbbbbBBk.k..',
  '...kBbcbggbcbBk...',
  '..kBbbbbbccbbbBk..',
  '...kBBBBBBBBBBk...',
  '....kbbccccbbk....',
  '....kBbbkkbbBk....',
  '...kBBk....kBBk...',
  '...kkkk....kkkk...',
  '..................',
  '..................',
];

export const HERO_SPRITE_SPECS: Record<HeroId, HeroSpriteSpec> = {
  knight: {
    palette: KNIGHT_PALETTE,
    idle: [KNIGHT_IDLE_0, KNIGHT_IDLE_1],
    walk: [KNIGHT_IDLE_0, KNIGHT_ATK, KNIGHT_IDLE_1],
    attack: [KNIGHT_IDLE_0, KNIGHT_ATK],
  },
  ranger: {
    palette: RANGER_PALETTE,
    idle: [RANGER_IDLE_0, RANGER_IDLE_1],
    walk: [RANGER_IDLE_0, RANGER_IDLE_1],
    attack: [RANGER_IDLE_0, RANGER_ATK],
  },
  frost_mage: {
    palette: FROST_PALETTE,
    idle: [FROST_IDLE_0, FROST_IDLE_1],
    walk: [FROST_IDLE_0, FROST_IDLE_1],
    attack: [FROST_IDLE_0, FROST_ATK],
  },
};

export interface LiveHeroState {
  heroId: HeroId;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  hp: number;
  maxHp: number;
  facing: 1 | -1;
  attackCooldown: number;
  skillCooldown: number;
  reviveTimer: number;
  isDead: boolean;
  hitFlash: number;
  animState: 'idle' | 'walk' | 'attack';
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
    facing: -1,
    attackCooldown: 0,
    skillCooldown: 2.0,
    reviveTimer: 0,
    isDead: false,
    hitFlash: 0,
    animState: 'idle',
    attackAnimTimer: 0,
    skillPulseTimer: 0,
    moveOrderRingTimer: 0,
  };
}

export function isHeroId(val: unknown): val is HeroId {
  return typeof val === 'string' && (ALL_HERO_IDS as readonly string[]).includes(val);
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

export function getHeroEffectiveDamage(heroId: HeroId, mightMult = 1): number {
  return Math.round(HERO_DEFS[heroId].damage * Math.max(1, mightMult));
}
