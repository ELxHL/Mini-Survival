/**
 * Pure Defense Tower & 5-Tier Rarity System definitions & state helpers.
 * Rarity order (weakest -> strongest):
 *   Phổ biến (common, weakest) -> Thông thường (uncommon) -> Hiếm (rare) -> Sử thi (epic) -> Huyền thoại (legendary)
 */
export type TowerTypeId = 'archer' | 'cannon' | 'mage';
export type TowerRarityId = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
export type TowerTargetMode = 'first' | 'strong' | 'weak' | 'close';
export type TowerBranchId =
  | 'longbow'
  | 'multishot'
  | 'siege'
  | 'concussion'
  | 'frost_spire'
  | 'archmage';

export interface TowerBranchDef {
  id: TowerBranchId;
  towerId: TowerTypeId;
  name: string;
  shortName: string;
  badgeColor: string;
  desc: string;
}

export const TOWER_BRANCH_OPTIONS: Record<TowerTypeId, readonly [TowerBranchId, TowerBranchId]> = {
  archer: ['longbow', 'multishot'],
  cannon: ['siege', 'concussion'],
  mage: ['frost_spire', 'archmage'],
};

export const TOWER_BRANCH_DEFS: Record<TowerBranchId, TowerBranchDef> = {
  longbow: {
    id: 'longbow',
    towerId: 'archer',
    name: 'Cung Thần',
    shortName: 'Cung Thần',
    badgeColor: '#fbbf24',
    desc: '+35% ST · +45 tầm · Chí mạng 32%',
  },
  multishot: {
    id: 'multishot',
    towerId: 'archer',
    name: 'Liên Tiễn',
    shortName: 'Liên Tiễn',
    badgeColor: '#4ade80',
    desc: '+25% tốc bắn · 3 mục tiêu',
  },
  siege: {
    id: 'siege',
    towerId: 'cannon',
    name: 'Đại Bác',
    shortName: 'Đại Bác',
    badgeColor: '#f97316',
    desc: '+40% ST · +28 bán kính nổ',
  },
  concussion: {
    id: 'concussion',
    towerId: 'cannon',
    name: 'Chấn Động',
    shortName: 'Chấn Động',
    badgeColor: '#fde047',
    desc: 'Choáng 0.85s · +15% tốc bắn',
  },
  frost_spire: {
    id: 'frost_spire',
    towerId: 'mage',
    name: 'Hàn Băng',
    shortName: 'Hàn Băng',
    badgeColor: '#38bdf8',
    desc: 'Làm chậm 48% trong 2.6s',
  },
  archmage: {
    id: 'archmage',
    towerId: 'mage',
    name: 'Hỏa Lôi',
    shortName: 'Hỏa Lôi',
    badgeColor: '#c084fc',
    desc: '+45% ST · Đánh 3 mục tiêu',
  },
};

export const MIN_SQUAD_SIZE = 1;
export const MAX_SQUAD_SIZE = 3;

export interface TowerRarityDef {
  id: TowerRarityId;
  label: string;
  shortLabel: string;
  color: string;
  bgTint: string;
  borderColor: string;
  glowColor: string;
  damageMult: number;
  rateMult: number;
  rangeBonus: number;
  costMult: number;
}

export const RARITY_ORDER: readonly TowerRarityId[] = [
  'common',
  'uncommon',
  'rare',
  'epic',
  'legendary',
] as const;

export const TOWER_RARITIES: Record<TowerRarityId, TowerRarityDef> = {
  common: {
    id: 'common',
    label: 'Phổ biến',
    shortLabel: 'Phổ biến',
    color: '#D6D0C4',
    bgTint: 'rgba(138, 128, 114, 0.28)',
    borderColor: '#A69D8E',
    glowColor: 'rgba(166, 157, 142, 0.32)',
    damageMult: 1.0,
    rateMult: 1.0,
    rangeBonus: 0,
    costMult: 1.0,
  },
  uncommon: {
    id: 'uncommon',
    label: 'Thông thường',
    shortLabel: 'Th.thường',
    color: '#6BBF5E',
    bgTint: 'rgba(66, 140, 62, 0.24)',
    borderColor: '#4E9E47',
    glowColor: 'rgba(78, 158, 71, 0.42)',
    damageMult: 1.4,
    rateMult: 1.08,
    rangeBonus: 10,
    costMult: 1.08,
  },
  rare: {
    id: 'rare',
    label: 'Hiếm',
    shortLabel: 'Hiếm',
    color: '#63B3E3',
    bgTint: 'rgba(46, 124, 184, 0.24)',
    borderColor: '#3D8ECA',
    glowColor: 'rgba(61, 142, 202, 0.52)',
    damageMult: 1.95,
    rateMult: 1.16,
    rangeBonus: 20,
    costMult: 1.16,
  },
  epic: {
    id: 'epic',
    label: 'Sử thi',
    shortLabel: 'Sử thi',
    color: '#BD86E8',
    bgTint: 'rgba(138, 76, 199, 0.26)',
    borderColor: '#9C5DD6',
    glowColor: 'rgba(156, 93, 214, 0.58)',
    damageMult: 2.8,
    rateMult: 1.26,
    rangeBonus: 32,
    costMult: 1.25,
  },
  legendary: {
    id: 'legendary',
    label: 'Huyền thoại',
    shortLabel: 'H.thoại',
    color: '#F5C44E',
    bgTint: 'rgba(214, 141, 24, 0.28)',
    borderColor: '#DF9B24',
    glowColor: 'rgba(223, 155, 36, 0.72)',
    damageMult: 4.0,
    rateMult: 1.38,
    rangeBonus: 46,
    costMult: 1.35,
  },
};

export interface TowerLevelStats {
  level: 1 | 2 | 3;
  damage: number;
  range: number; // arena coordinates (1000x560)
  fireRate: number; // shots per second
  upgradeCost: number | null; // null at max level (3)
  maxTargets: 1 | 2 | 3; // distinct targets hit per volley (1 enemy = 1 shot even at Lv 3)
  arrowsPerShot?: 1 | 2 | 3; // legacy alias matching maxTargets for archer
  splashRadius?: number; // cannon AoE explosion radius
  critChance?: number; // archer signature crit probability (0..1)
  critMult?: number; // archer crit damage multiplier
  stunDuration?: number; // cannon signature AoE stun (seconds)
  slowFactor?: number; // mage signature slow fraction (0..0.75)
  slowDuration?: number; // mage slow duration (seconds)
}

export interface TowerDef {
  id: TowerTypeId;
  name: string;
  shortName: string;
  family: TowerTypeId;
  role: string;
  buildCost: number;
  accentColor: string;
  rangeFill: string;
  rangeStroke: string;
  levels: readonly [TowerLevelStats, TowerLevelStats, TowerLevelStats];
}

export interface BuiltTower {
  slotIndex: number;
  typeId: TowerTypeId;
  rarity: TowerRarityId;
  level: 1 | 2 | 3;
  totalSpent: number;
  branch?: TowerBranchId;
  targetMode?: TowerTargetMode;
}

export const INITIAL_SANDBOX_GOLD = 1500;
export const SELL_REFUND_RATIO = 0.7;

export const TOWER_DEFS: Record<TowerTypeId, TowerDef> = {
  archer: {
    id: 'archer',
    name: 'Tháp Cung',
    shortName: 'Cung',
    family: 'archer',
    role: 'Tầm xa · Bắn nhanh',
    buildCost: 70,
    accentColor: '#c94c38',
    rangeFill: 'rgba(239, 108, 72, 0.14)',
    rangeStroke: 'rgba(217, 79, 52, 0.78)',
    levels: [
      { level: 1, damage: 15, range: 210, fireRate: 1.48, maxTargets: 1, arrowsPerShot: 1, upgradeCost: 80 },
      { level: 2, damage: 24, range: 234, fireRate: 1.65, maxTargets: 2, arrowsPerShot: 2, upgradeCost: 115 },
      { level: 3, damage: 36, range: 258, fireRate: 1.82, maxTargets: 3, arrowsPerShot: 3, upgradeCost: null },
    ],
  },
  cannon: {
    id: 'cannon',
    name: 'Tháp Pháo',
    shortName: 'Pháo',
    family: 'cannon',
    role: 'Tầm ngắn · Bom nổ lan',
    buildCost: 110,
    accentColor: '#c98a2e',
    rangeFill: 'rgba(245, 179, 66, 0.15)',
    rangeStroke: 'rgba(217, 140, 32, 0.80)',
    levels: [
      { level: 1, damage: 46, range: 144, fireRate: 0.56, maxTargets: 1, splashRadius: 58, upgradeCost: 110 },
      { level: 2, damage: 76, range: 158, fireRate: 0.65, maxTargets: 2, splashRadius: 72, upgradeCost: 155 },
      { level: 3, damage: 118, range: 172, fireRate: 0.74, maxTargets: 3, splashRadius: 88, upgradeCost: null },
    ],
  },
  mage: {
    id: 'mage',
    name: 'Tháp Phép',
    shortName: 'Phép',
    family: 'mage',
    role: 'Tầm vừa · Phép cân bằng',
    buildCost: 95,
    accentColor: '#5c6bc0',
    rangeFill: 'rgba(105, 128, 255, 0.16)',
    rangeStroke: 'rgba(84, 105, 224, 0.82)',
    levels: [
      { level: 1, damage: 28, range: 176, fireRate: 0.94, maxTargets: 1, upgradeCost: 100 },
      { level: 2, damage: 46, range: 196, fireRate: 1.08, maxTargets: 2, upgradeCost: 140 },
      { level: 3, damage: 70, range: 216, fireRate: 1.22, maxTargets: 3, upgradeCost: null },
    ],
  },
};

export const ALL_TOWER_IDS: readonly TowerTypeId[] = [
  'archer',
  'cannon',
  'mage',
] as const;

export const DEFAULT_EQUIPPED_SQUAD: readonly TowerTypeId[] = [
  'archer',
  'cannon',
  'mage',
] as const;

export const TOWER_LIST: readonly TowerDef[] = ALL_TOWER_IDS.map((id) => TOWER_DEFS[id]);

/**
 * Minimum rarity tier for a tower (both ownership and card draw pool).
 * All 3 towers retain full 5-tier support starting from Phổ biến ('common').
 */
export function getTowerMinRarity(_typeId: TowerTypeId): TowerRarityId {
  return 'common';
}

export function getTowerBuildCost(typeId: TowerTypeId, rarity: TowerRarityId = 'common'): number {
  return Math.round(TOWER_DEFS[typeId].buildCost * TOWER_RARITIES[rarity].costMult);
}

export function getTowerStatsAtLevel(
  typeId: TowerTypeId,
  level: 1 | 2 | 3,
  rarity: TowerRarityId = 'common',
  branch?: TowerBranchId,
): TowerLevelStats {
  const base = TOWER_DEFS[typeId].levels[level - 1];
  const r = TOWER_RARITIES[rarity];
  let damage = Math.round(base.damage * r.damageMult);
  let range = Math.round(base.range + r.rangeBonus);
  let fireRate = Number((base.fireRate * r.rateMult).toFixed(2));
  let maxTargets: 1 | 2 | 3 = base.maxTargets;
  let splashRadius = base.splashRadius;

  // Signature tower traits
  let critChance = typeId === 'archer' ? (level === 3 ? 0.24 : level === 2 ? 0.2 : 0.16) : 0;
  let critMult = typeId === 'archer' ? 1.8 : 1;
  let stunDuration = typeId === 'cannon' ? (level === 3 ? 0.45 : level === 2 ? 0.35 : 0.28) : 0;
  let slowFactor = typeId === 'mage' ? (level === 3 ? 0.36 : level === 2 ? 0.3 : 0.25) : 0;
  let slowDuration = typeId === 'mage' ? (level === 3 ? 2.1 : 1.7) : 0;

  // Level 3 branch specializations
  if (level === 3 && branch && TOWER_BRANCH_DEFS[branch]?.towerId === typeId) {
    if (branch === 'longbow') {
      damage = Math.round(damage * 1.35);
      range += 45;
      maxTargets = 2;
      critChance = 0.32;
      critMult = 2.0;
    } else if (branch === 'multishot') {
      fireRate = Number((fireRate * 1.25).toFixed(2));
      maxTargets = 3;
      critChance = 0.18;
    } else if (branch === 'siege') {
      damage = Math.round(damage * 1.4);
      splashRadius = (splashRadius ?? 88) + 28;
    } else if (branch === 'concussion') {
      fireRate = Number((fireRate * 1.15).toFixed(2));
      stunDuration = 0.85;
    } else if (branch === 'frost_spire') {
      slowFactor = 0.48;
      slowDuration = 2.6;
      splashRadius = 44;
    } else if (branch === 'archmage') {
      damage = Math.round(damage * 1.45);
      maxTargets = 3;
    }
  }

  return {
    level: base.level,
    damage,
    range,
    fireRate,
    upgradeCost: base.upgradeCost !== null ? Math.round(base.upgradeCost * r.costMult) : null,
    maxTargets,
    arrowsPerShot: typeId === 'archer' ? maxTargets : base.arrowsPerShot,
    splashRadius,
    critChance,
    critMult,
    stunDuration,
    slowFactor,
    slowDuration,
  };
}

export function getUpgradeCost(tower: BuiltTower): number | null {
  return getTowerStatsAtLevel(tower.typeId, tower.level, tower.rarity).upgradeCost;
}

export function getSellRefund(tower: BuiltTower): number {
  return Math.round(tower.totalSpent * SELL_REFUND_RATIO);
}

export interface TowerActionResult {
  ok: boolean;
  gold: number;
  towers: Record<number, BuiltTower>;
}

export function buildTowerOnSlot(
  gold: number,
  towers: Record<number, BuiltTower>,
  slotIndex: number,
  typeId: TowerTypeId,
  rarity: TowerRarityId = 'common',
): TowerActionResult {
  if (towers[slotIndex]) return { ok: false, gold, towers };
  const cost = getTowerBuildCost(typeId, rarity);
  if (gold < cost) return { ok: false, gold, towers };
  return {
    ok: true,
    gold: gold - cost,
    towers: {
      ...towers,
      [slotIndex]: {
        slotIndex,
        typeId,
        rarity,
        level: 1,
        totalSpent: cost,
      },
    },
  };
}

export function upgradeTowerOnSlot(
  gold: number,
  towers: Record<number, BuiltTower>,
  slotIndex: number,
  branch?: TowerBranchId,
): TowerActionResult {
  const curr = towers[slotIndex];
  if (!curr || curr.level >= 3) return { ok: false, gold, towers };
  const upgradeCost = getUpgradeCost(curr);
  if (upgradeCost === null || gold < upgradeCost) return { ok: false, gold, towers };
  const nextLevel = (curr.level + 1) as 1 | 2 | 3;
  const validBranch =
    nextLevel === 3 && branch && TOWER_BRANCH_DEFS[branch]?.towerId === curr.typeId
      ? branch
      : nextLevel === 3
        ? TOWER_BRANCH_OPTIONS[curr.typeId][0]
        : curr.branch;
  return {
    ok: true,
    gold: gold - upgradeCost,
    towers: {
      ...towers,
      [slotIndex]: {
        ...curr,
        level: nextLevel,
        branch: validBranch,
        totalSpent: curr.totalSpent + upgradeCost,
      },
    },
  };
}

const TARGET_MODE_CYCLE: readonly TowerTargetMode[] = ['first', 'strong', 'weak', 'close'];

export function cycleTowerTargetMode(
  towers: Record<number, BuiltTower>,
  slotIndex: number,
): Record<number, BuiltTower> {
  const curr = towers[slotIndex];
  if (!curr) return towers;
  const idx = TARGET_MODE_CYCLE.indexOf(curr.targetMode ?? 'first');
  const nextMode = TARGET_MODE_CYCLE[(idx + 1) % TARGET_MODE_CYCLE.length];
  return {
    ...towers,
    [slotIndex]: {
      ...curr,
      targetMode: nextMode,
    },
  };
}

export function sellTowerOnSlot(
  gold: number,
  towers: Record<number, BuiltTower>,
  slotIndex: number,
): TowerActionResult {
  const curr = towers[slotIndex];
  if (!curr) return { ok: false, gold, towers };
  const refund = getSellRefund(curr);
  const next = { ...towers };
  delete next[slotIndex];
  return {
    ok: true,
    gold: gold + refund,
    towers: next,
  };
}
