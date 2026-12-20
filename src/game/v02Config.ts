import type { AssetId, NpcId } from './catalog';

export type V02BiomeId =
  | 'plains'
  | 'forest'
  | 'birch_forest'
  | 'desert'
  | 'mountains'
  | 'tundra'
  | 'highlands'
  | 'swamp'
  | 'jungle'
  | 'basalt_highlands'
  | 'taiga';

export type V02StructureKind =
  | 'village'
  | 'watchtower'
  | 'ruin'
  | 'mine'
  | 'pyramid'
  | 'cabin'
  | 'jungle_temple'
  | 'dungeon'
  | 'witch_hut'
  | 'outpost'
  | 'desert_oasis';

export interface BiomeSpawnConfig {
  id: V02BiomeId;
  treeChance: number;
  birchRatio: number;
  treeStyle: 'oak' | 'birch' | 'willow' | 'jungle' | 'spruce' | 'sparse';
  oreMult: {
    iron: number;
    gold: number;
    diamondDeep: number;
    /** Extra surface-reachable diamond exposure chance (kept small to protect deep cave mining). */
    diamondExposedChance: number;
    emerald: number;
  };
  nightMobWeights: Partial<Record<NpcId, number>>;
  animalPool: NpcId[];
  wolfChance: number;
  fogTintHex: number;
  fogTintStrength: number;
}

export const BIOME_SPAWN_CONFIG: Record<V02BiomeId, BiomeSpawnConfig> = {
  plains: {
    id: 'plains',
    treeChance: 0.011,
    birchRatio: 0.22,
    treeStyle: 'oak',
    oreMult: { iron: 1.0, gold: 1.0, diamondDeep: 1.0, diamondExposedChance: 0, emerald: 0 },
    nightMobWeights: { zombie: 32, skeleton: 22, slime: 10, spider: 16, creeper: 12, wraith: 8 },
    animalPool: ['cow', 'pig', 'sheep'],
    wolfChance: 0,
    fogTintHex: 0x000000,
    fogTintStrength: 0,
  },
  forest: {
    id: 'forest',
    treeChance: 0.042,
    birchRatio: 0.14,
    treeStyle: 'oak',
    oreMult: { iron: 1.0, gold: 1.0, diamondDeep: 1.0, diamondExposedChance: 0, emerald: 0 },
    nightMobWeights: { zombie: 28, skeleton: 22, slime: 8, spider: 22, creeper: 12, wraith: 8 },
    animalPool: ['cow', 'pig', 'sheep'],
    wolfChance: 0.16,
    fogTintHex: 0x000000,
    fogTintStrength: 0,
  },
  birch_forest: {
    id: 'birch_forest',
    treeChance: 0.036,
    birchRatio: 0.88,
    treeStyle: 'birch',
    oreMult: { iron: 1.0, gold: 1.0, diamondDeep: 1.0, diamondExposedChance: 0, emerald: 0 },
    nightMobWeights: { zombie: 30, skeleton: 24, slime: 8, spider: 16, creeper: 12, wraith: 10 },
    animalPool: ['sheep', 'cow', 'pig'],
    wolfChance: 0.08,
    fogTintHex: 0x000000,
    fogTintStrength: 0,
  },
  desert: {
    id: 'desert',
    treeChance: 0.0006,
    birchRatio: 0,
    treeStyle: 'sparse',
    oreMult: { iron: 1.0, gold: 1.2, diamondDeep: 1.0, diamondExposedChance: 0, emerald: 0 },
    nightMobWeights: { zombie: 24, skeleton: 30, slime: 4, spider: 18, creeper: 14, wraith: 10 },
    animalPool: [],
    wolfChance: 0,
    fogTintHex: 0xe3d1a3,
    fogTintStrength: 0.08,
  },
  mountains: {
    id: 'mountains',
    treeChance: 0.012,
    birchRatio: 0.1,
    treeStyle: 'spruce',
    oreMult: { iron: 1.25, gold: 1.15, diamondDeep: 1.1, diamondExposedChance: 0, emerald: 1.0 },
    nightMobWeights: { zombie: 26, skeleton: 24, slime: 6, spider: 18, creeper: 14, wraith: 12 },
    animalPool: ['sheep', 'sheep', 'cow'],
    wolfChance: 0.1,
    fogTintHex: 0xc2d5e8,
    fogTintStrength: 0.1,
  },
  tundra: {
    id: 'tundra',
    treeChance: 0.009,
    birchRatio: 0.35,
    treeStyle: 'spruce',
    oreMult: { iron: 1.05, gold: 1.0, diamondDeep: 1.0, diamondExposedChance: 0, emerald: 0 },
    nightMobWeights: { zombie: 26, skeleton: 26, slime: 4, spider: 12, creeper: 12, wraith: 20 },
    animalPool: ['sheep', 'sheep', 'cow'],
    wolfChance: 0.14,
    fogTintHex: 0xd0e4f7,
    fogTintStrength: 0.12,
  },
  highlands: {
    id: 'highlands',
    treeChance: 0.0035,
    birchRatio: 0.05,
    treeStyle: 'sparse',
    oreMult: { iron: 1.15, gold: 1.6, diamondDeep: 1.0, diamondExposedChance: 0, emerald: 0 },
    nightMobWeights: { zombie: 26, skeleton: 26, slime: 6, spider: 18, creeper: 14, wraith: 10 },
    animalPool: ['sheep', 'cow'],
    wolfChance: 0,
    fogTintHex: 0xd9a684,
    fogTintStrength: 0.1,
  },
  swamp: {
    id: 'swamp',
    treeChance: 0.031,
    birchRatio: 0,
    treeStyle: 'willow',
    oreMult: { iron: 1.0, gold: 0.95, diamondDeep: 1.0, diamondExposedChance: 0, emerald: 0 },
    nightMobWeights: { zombie: 18, skeleton: 12, slime: 36, spider: 14, creeper: 10, wraith: 10 },
    animalPool: ['pig', 'cow'],
    wolfChance: 0,
    fogTintHex: 0x4c6148,
    fogTintStrength: 0.24,
  },
  jungle: {
    id: 'jungle',
    treeChance: 0.052,
    birchRatio: 0,
    treeStyle: 'jungle',
    oreMult: { iron: 1.0, gold: 1.1, diamondDeep: 1.05, diamondExposedChance: 0, emerald: 0.45 },
    nightMobWeights: { zombie: 22, skeleton: 18, slime: 12, spider: 28, creeper: 12, wraith: 8 },
    animalPool: ['pig', 'cow', 'sheep'],
    wolfChance: 0,
    fogTintHex: 0x5c8058,
    fogTintStrength: 0.15,
  },
  basalt_highlands: {
    id: 'basalt_highlands',
    treeChance: 0.0028,
    birchRatio: 0,
    treeStyle: 'sparse',
    oreMult: {
      iron: 1.55,
      gold: 1.65,
      diamondDeep: 1.15,
      // Only a slight exposed surface diamond bump so deep cave mining stays primary
      diamondExposedChance: 0.0022,
      emerald: 0.35,
    },
    nightMobWeights: { zombie: 22, skeleton: 24, slime: 4, spider: 18, creeper: 18, wraith: 14 },
    animalPool: ['sheep'],
    wolfChance: 0,
    fogTintHex: 0x3b4047,
    fogTintStrength: 0.22,
  },
  taiga: {
    id: 'taiga',
    treeChance: 0.044,
    birchRatio: 0,
    treeStyle: 'spruce',
    oreMult: { iron: 1.15, gold: 1.0, diamondDeep: 1.0, diamondExposedChance: 0, emerald: 0.25 },
    nightMobWeights: { zombie: 26, skeleton: 22, slime: 6, spider: 18, creeper: 12, wraith: 16 },
    animalPool: ['sheep', 'pig'],
    wolfChance: 0.38,
    fogTintHex: 0x6f848c,
    fogTintStrength: 0.24,
  },
};

export interface StructureConfig {
  kind: V02StructureKind;
  label: string;
  role: string;
  biomes: V02BiomeId[];
  underground?: boolean;
  guards: NpcId[];
  lootTier: 'common' | 'weapon' | 'potion' | 'relief' | 'treasure' | 'boss';
}

export const STRUCTURE_CONFIG: Record<V02StructureKind, StructureConfig> = {
  village: {
    kind: 'village',
    label: 'Làng',
    role: 'An trú, ngủ qua đêm, bàn chế tạo & lò nung',
    biomes: ['plains', 'birch_forest'],
    guards: [],
    lootTier: 'common',
  },
  watchtower: {
    kind: 'watchtower',
    label: 'Tháp Canh',
    role: 'Điểm quan sát cao & rương tiếp tế cơ bản',
    biomes: ['plains', 'birch_forest', 'desert', 'mountains', 'tundra', 'highlands', 'basalt_highlands'],
    guards: [],
    lootTier: 'common',
  },
  ruin: {
    kind: 'ruin',
    label: 'Tàn Tích Cổ',
    role: 'Phế tích nhỏ chứa tài nguyên rải rác',
    biomes: ['plains', 'forest', 'birch_forest', 'desert', 'tundra', 'highlands', 'swamp'],
    guards: [],
    lootTier: 'common',
  },
  mine: {
    kind: 'mine',
    label: 'Cửa Hầm Mỏ',
    role: 'Lối dẫn xuống mỏ sắt/vàng & hang sâu',
    biomes: ['plains', 'forest', 'birch_forest', 'mountains', 'highlands', 'basalt_highlands', 'taiga'],
    guards: [],
    lootTier: 'common',
  },
  pyramid: {
    kind: 'pyramid',
    label: 'Đền Sa Mạc',
    role: 'Kho báu sa mạc & quặng vàng',
    biomes: ['desert'],
    guards: [],
    lootTier: 'treasure',
  },
  cabin: {
    kind: 'cabin',
    label: 'Nhà Gỗ',
    role: 'Nhà thợ săn/trú ẩn trong rừng & tuyết',
    biomes: ['forest', 'mountains', 'tundra', 'taiga'],
    guards: [],
    lootTier: 'common',
  },
  jungle_temple: {
    kind: 'jungle_temple',
    label: 'Đền Rừng Cổ',
    role: 'Bẫy TNT & cửa bí mật, rương Kim cương + Ngọc lục bảo',
    biomes: ['jungle'],
    guards: ['spider', 'golem'],
    lootTier: 'boss',
  },
  dungeon: {
    kind: 'dungeon',
    label: 'Ngục Tối',
    role: 'Hầm sâu đánh quái & Golem mini-boss, rương kho báu lớn',
    biomes: ['plains', 'forest', 'birch_forest', 'desert', 'mountains', 'tundra', 'highlands', 'swamp', 'jungle', 'basalt_highlands', 'taiga'],
    underground: true,
    guards: ['spider', 'skeleton', 'golem'],
    lootTier: 'boss',
  },
  witch_hut: {
    kind: 'witch_hut',
    label: 'Nhà Phù Thủy',
    role: 'Nhà sàn đầm lầy có lò nung, kệ sách, rương bình máu',
    biomes: ['swamp'],
    guards: ['slime', 'wraith'],
    lootTier: 'potion',
  },
  outpost: {
    kind: 'outpost',
    label: 'Tiền Đồn',
    role: 'Lều vải & tháp canh có lính gác, rương vũ khí sắt/vàng',
    biomes: ['plains', 'desert', 'highlands', 'basalt_highlands'],
    guards: ['skeleton', 'creeper'],
    lootTier: 'weapon',
  },
  desert_oasis: {
    kind: 'desert_oasis',
    label: 'Ốc Đảo Sa Mạc',
    role: 'Hồ nước & bóng cây cứu trợ đường dài',
    biomes: ['desert'],
    guards: [],
    lootTier: 'relief',
  },
};

export interface MobStatDef {
  id: NpcId;
  scale: number;
  hp: number;
  halfW: number;
  h: number;
  speed: number;
  damage: number;
  aggroRange: number;
  lightRule: 'any' | 'dark_only' | 'dungeon_temple';
  boss?: boolean;
  neutral?: boolean;
  drops: Array<{ id: AssetId; count: number; chance?: number }>;
}

export const MOB_STATS: Record<NpcId, MobStatDef> = {
  player: {
    id: 'player', scale: 1.28, hp: 20, halfW: 0.3, h: 1.7, speed: 5.1, damage: 2, aggroRange: 0,
    lightRule: 'any', drops: [],
  },
  villager: {
    id: 'villager', scale: 1.22, hp: 16, halfW: 0.3, h: 1.7, speed: 1.25, damage: 0, aggroRange: 0,
    lightRule: 'any', drops: [{ id: 'bread', count: 1 }],
  },
  sheep: {
    id: 'sheep', scale: 1.08, hp: 8, halfW: 0.38, h: 1.0, speed: 1.3, damage: 0, aggroRange: 0,
    lightRule: 'any', drops: [{ id: 'bread', count: 1 }],
  },
  pig: {
    id: 'pig', scale: 1.02, hp: 8, halfW: 0.4, h: 0.9, speed: 1.35, damage: 0, aggroRange: 0,
    lightRule: 'any', drops: [{ id: 'apple', count: 1 }],
  },
  cow: {
    id: 'cow', scale: 1.18, hp: 10, halfW: 0.46, h: 1.25, speed: 1.05, damage: 0, aggroRange: 0,
    lightRule: 'any', drops: [{ id: 'apple', count: 1 }],
  },
  wolf: {
    id: 'wolf', scale: 1.0, hp: 14, halfW: 0.34, h: 0.92, speed: 3.6, damage: 3, aggroRange: 10,
    lightRule: 'any', neutral: true, drops: [{ id: 'apple', count: 1 }],
  },
  zombie: {
    id: 'zombie', scale: 1.26, hp: 14, halfW: 0.32, h: 1.72, speed: 2.35, damage: 2, aggroRange: 11,
    lightRule: 'dark_only', drops: [{ id: 'iron_ore', count: 1 }],
  },
  skeleton: {
    id: 'skeleton', scale: 1.26, hp: 12, halfW: 0.3, h: 1.72, speed: 2.1, damage: 2, aggroRange: 13,
    lightRule: 'dark_only', drops: [{ id: 'torch', count: 2 }],
  },
  slime: {
    id: 'slime', scale: 1.05, hp: 10, halfW: 0.42, h: 0.92, speed: 2.6, damage: 2, aggroRange: 10,
    lightRule: 'dark_only', drops: [{ id: 'emerald_ore', count: 1 }],
  },
  spider: {
    id: 'spider', scale: 1.05, hp: 11, halfW: 0.52, h: 0.72, speed: 3.45, damage: 2, aggroRange: 12,
    lightRule: 'dark_only', drops: [{ id: 'coal_ore', count: 2 }, { id: 'apple', count: 1, chance: 0.45 }],
  },
  creeper: {
    id: 'creeper', scale: 1.2, hp: 14, halfW: 0.32, h: 1.65, speed: 2.45, damage: 9, aggroRange: 11.5,
    lightRule: 'dark_only', drops: [{ id: 'tnt', count: 1 }, { id: 'coal_ore', count: 2 }],
  },
  wraith: {
    id: 'wraith', scale: 1.22, hp: 14, halfW: 0.34, h: 1.75, speed: 1.85, damage: 3, aggroRange: 14,
    lightRule: 'dark_only', drops: [{ id: 'emerald_ore', count: 2 }, { id: 'potion', count: 1, chance: 0.5 }],
  },
  golem: {
    id: 'golem', scale: 1.48, hp: 52, halfW: 0.58, h: 2.45, speed: 1.75, damage: 5, aggroRange: 12,
    lightRule: 'dungeon_temple', boss: true,
    drops: [
      { id: 'diamond_ore', count: 2 },
      { id: 'emerald_ore', count: 3 },
      { id: 'potion', count: 2 },
    ],
  },
};

export const CREEPER_CONFIG = {
  /** Warning fuse countdown before detonation (seconds). */
  fuseSec: 1.45,
  /** Player distance that starts Creeper fuse countdown (meters). */
  triggerDist: 3.1,
  /** Distance beyond which Creeper cancels its fuse & resumes chasing. */
  cancelDist: 5.2,
  /** Explosion radius in blocks. */
  blastRadius: 2.6,
  /** Hard cap on blocks destroyed per Creeper explosion to avoid destroying bases unfairly. */
  maxBlocksBroken: 28,
  /** Maximum HP damage inflicted to player at point-blank range (no shield). */
  playerMaxDmg: 9,
  /** Damage multiplier reduction while carrying/raising a shield. */
  shieldMitigation: 0.65,
} as const;

export const EQUIPMENT_STATS = {
  bow: {
    damage: 5,
    speed: 20,
    cooldownSec: 0.52,
    maxLifeSec: 2.1,
    gravity: 6.2,
  },
  shield: {
    activeMeleeReduction: 0.55,
    passiveMeleeReduction: 0.25,
    blastReduction: 0.65,
    knockbackReduction: 0.55,
  },
} as const;

export type LootItem = { id: AssetId; count: number };

export const STRUCTURE_LOOT_TABLES: Record<
  'default' | 'jungle_temple' | 'dungeon' | 'witch_hut' | 'outpost' | 'desert_oasis',
  ReadonlyArray<ReadonlyArray<LootItem>>
> = {
  default: [
    [
      { id: 'diamond_ore', count: 2 },
      { id: 'torch', count: 6 },
      { id: 'apple', count: 3 },
      { id: 'iron_ore', count: 4 },
    ],
    [
      { id: 'gold_ore', count: 4 },
      { id: 'emerald_ore', count: 2 },
      { id: 'bread', count: 4 },
      { id: 'tnt', count: 2 },
    ],
    [
      { id: 'iron_ore', count: 5 },
      { id: 'coal_ore', count: 6 },
      { id: 'potion', count: 2 },
      { id: 'oak_plank', count: 12 },
    ],
  ],
  jungle_temple: [
    [
      { id: 'diamond_ore', count: 3 },
      { id: 'emerald_ore', count: 4 },
      { id: 'potion', count: 2 },
      { id: 'gold_ore', count: 4 },
    ],
    [
      { id: 'diamond_ore', count: 2 },
      { id: 'emerald_ore', count: 5 },
      { id: 'bow', count: 1 },
      { id: 'apple', count: 5 },
    ],
  ],
  dungeon: [
    [
      { id: 'diamond_ore', count: 4 },
      { id: 'emerald_ore', count: 4 },
      { id: 'potion', count: 3 },
      { id: 'iron_ore', count: 8 },
    ],
    [
      { id: 'diamond_ore', count: 3 },
      { id: 'gold_ore', count: 6 },
      { id: 'shield', count: 1 },
      { id: 'torch', count: 10 },
    ],
  ],
  witch_hut: [
    [
      { id: 'potion', count: 4 },
      { id: 'emerald_ore', count: 2 },
      { id: 'apple', count: 4 },
      { id: 'bookshelf', count: 2 },
    ],
    [
      { id: 'potion', count: 3 },
      { id: 'bread', count: 5 },
      { id: 'coal_ore', count: 8 },
      { id: 'torch', count: 6 },
    ],
  ],
  outpost: [
    [
      { id: 'iron_ore', count: 6 },
      { id: 'gold_ore', count: 4 },
      { id: 'bow', count: 1 },
      { id: 'shield', count: 1 },
    ],
    [
      { id: 'iron_ore', count: 8 },
      { id: 'gold_ore', count: 5 },
      { id: 'bread', count: 4 },
      { id: 'torch', count: 6 },
    ],
  ],
  desert_oasis: [
    [
      { id: 'apple', count: 6 },
      { id: 'bread', count: 6 },
      { id: 'potion', count: 2 },
      { id: 'torch', count: 6 },
    ],
    [
      { id: 'bread', count: 8 },
      { id: 'apple', count: 5 },
      { id: 'iron_ore', count: 4 },
      { id: 'oak_log', count: 6 },
    ],
  ],
};

export function pickWeightedMob(
  weights: Partial<Record<NpcId, number>>,
  roll01: number,
): NpcId {
  let total = 0;
  const entries: Array<[NpcId, number]> = [];
  for (const [k, v] of Object.entries(weights)) {
    if (v && v > 0) {
      entries.push([k as NpcId, v]);
      total += v;
    }
  }
  if (entries.length === 0 || total <= 0) return 'zombie';
  let acc = roll01 * total;
  for (const [id, w] of entries) {
    acc -= w;
    if (acc <= 0) return id;
  }
  return entries[entries.length - 1][0];
}
