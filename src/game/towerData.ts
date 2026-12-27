/**
 * Pure Defense Tower & 5-Tier Rarity System definitions & state helpers.
 * Rarity order (weakest -> strongest):
 *   Phổ biến (common, weakest) -> Thông thường (uncommon) -> Hiếm (rare) -> Sử thi (epic) -> Huyền thoại (legendary)
 */
export type TowerTypeId = 'archer' | 'cannon' | 'mage' | 'crossbow' | 'mortar' | 'frost';
export type CoreTowerTypeId = 'archer' | 'cannon' | 'mage';
export type TowerRarityId = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export const MIN_SQUAD_SIZE = 1;
export const MAX_SQUAD_SIZE = 5;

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
    color: '#cbd5e1',
    bgTint: 'rgba(100, 116, 139, 0.28)',
    borderColor: '#94a3b8',
    glowColor: 'rgba(148, 163, 184, 0.35)',
    damageMult: 1.0,
    rateMult: 1.0,
    rangeBonus: 0,
    costMult: 1.0,
  },
  uncommon: {
    id: 'uncommon',
    label: 'Thông thường',
    shortLabel: 'Th.thường',
    color: '#4ade80',
    bgTint: 'rgba(34, 197, 94, 0.22)',
    borderColor: '#22c55e',
    glowColor: 'rgba(34, 197, 94, 0.50)',
    damageMult: 1.4,
    rateMult: 1.08,
    rangeBonus: 10,
    costMult: 1.08,
  },
  rare: {
    id: 'rare',
    label: 'Hiếm',
    shortLabel: 'Hiếm',
    color: '#38bdf8',
    bgTint: 'rgba(56, 189, 248, 0.22)',
    borderColor: '#38bdf8',
    glowColor: 'rgba(56, 189, 248, 0.58)',
    damageMult: 1.95,
    rateMult: 1.16,
    rangeBonus: 20,
    costMult: 1.16,
  },
  epic: {
    id: 'epic',
    label: 'Sử thi',
    shortLabel: 'Sử thi',
    color: '#c084fc',
    bgTint: 'rgba(168, 85, 247, 0.24)',
    borderColor: '#a855f7',
    glowColor: 'rgba(168, 85, 247, 0.68)',
    damageMult: 2.8,
    rateMult: 1.26,
    rangeBonus: 32,
    costMult: 1.25,
  },
  legendary: {
    id: 'legendary',
    label: 'Huyền thoại',
    shortLabel: 'H.thoại',
    color: '#fbbf24',
    bgTint: 'rgba(245, 158, 11, 0.26)',
    borderColor: '#f59e0b',
    glowColor: 'rgba(245, 158, 11, 0.80)',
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
  arrowsPerShot?: 1 | 2 | 3; // legacy alias matching maxTargets for archer/crossbow
  splashRadius?: number; // cannon & mortar AoE explosion radius
  slowFactor?: number; // frost slow speed multiplier (0.68 = 32% slow)
  slowDuration?: number; // frost slow duration in seconds
}

export interface TowerDef {
  id: TowerTypeId;
  name: string;
  shortName: string;
  family: CoreTowerTypeId;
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
  crossbow: {
    id: 'crossbow',
    name: 'Tháp Nỏ',
    shortName: 'Nỏ',
    family: 'archer',
    role: 'Cung nặng · ST cao',
    buildCost: 90,
    accentColor: '#2f8c56',
    rangeFill: 'rgba(74, 222, 128, 0.14)',
    rangeStroke: 'rgba(34, 197, 94, 0.80)',
    levels: [
      { level: 1, damage: 25, range: 190, fireRate: 1.12, maxTargets: 1, arrowsPerShot: 1, upgradeCost: 95 },
      { level: 2, damage: 41, range: 210, fireRate: 1.26, maxTargets: 2, arrowsPerShot: 2, upgradeCost: 135 },
      { level: 3, damage: 62, range: 230, fireRate: 1.4, maxTargets: 3, arrowsPerShot: 3, upgradeCost: null },
    ],
  },
  mortar: {
    id: 'mortar',
    name: 'Tháp Cối',
    shortName: 'Cối',
    family: 'cannon',
    role: 'Bom xa · Nổ cực rộng',
    buildCost: 130,
    accentColor: '#d9532f',
    rangeFill: 'rgba(242, 120, 46, 0.15)',
    rangeStroke: 'rgba(234, 88, 12, 0.82)',
    levels: [
      { level: 1, damage: 60, range: 174, fireRate: 0.44, maxTargets: 1, splashRadius: 78, upgradeCost: 130 },
      { level: 2, damage: 98, range: 190, fireRate: 0.5, maxTargets: 2, splashRadius: 94, upgradeCost: 180 },
      { level: 3, damage: 150, range: 206, fireRate: 0.56, maxTargets: 3, splashRadius: 112, upgradeCost: null },
    ],
  },
  frost: {
    id: 'frost',
    name: 'Tháp Băng',
    shortName: 'Băng',
    family: 'mage',
    role: 'Phép băng · Làm chậm',
    buildCost: 105,
    accentColor: '#0284c7',
    rangeFill: 'rgba(56, 189, 248, 0.16)',
    rangeStroke: 'rgba(14, 165, 233, 0.84)',
    levels: [
      { level: 1, damage: 19, range: 182, fireRate: 1.0, maxTargets: 1, slowFactor: 0.68, slowDuration: 1.8, upgradeCost: 105 },
      { level: 2, damage: 32, range: 200, fireRate: 1.14, maxTargets: 2, slowFactor: 0.62, slowDuration: 2.1, upgradeCost: 150 },
      { level: 3, damage: 50, range: 218, fireRate: 1.28, maxTargets: 3, slowFactor: 0.56, slowDuration: 2.5, upgradeCost: null },
    ],
  },
};

export const ALL_TOWER_IDS: readonly TowerTypeId[] = [
  'archer',
  'cannon',
  'mage',
  'crossbow',
  'mortar',
  'frost',
] as const;

export const DEFAULT_EQUIPPED_SQUAD: readonly TowerTypeId[] = [
  'archer',
  'cannon',
  'mage',
  'crossbow',
  'frost',
] as const;

export const TOWER_LIST: readonly TowerDef[] = ALL_TOWER_IDS.map((id) => TOWER_DEFS[id]);

export const CORE_TOWER_IDS: readonly CoreTowerTypeId[] = ['archer', 'cannon', 'mage'] as const;

export function isCoreTower(typeId: TowerTypeId): typeId is CoreTowerTypeId {
  return typeId === 'archer' || typeId === 'cannon' || typeId === 'mage';
}

/**
 * Minimum rarity tier for a tower (both default ownership and card draw floor).
 * Core trio (Tháp Cung, Tháp Pháo/bom, Tháp Phép) start at Thông thường ('uncommon').
 * Newer standard trio (Tháp Nỏ, Tháp Cối, Tháp Băng) start at Phổ biến ('common').
 */
export function getTowerMinRarity(typeId: TowerTypeId): TowerRarityId {
  return isCoreTower(typeId) ? 'uncommon' : 'common';
}

/**
 * Visual skin rarity rendered for a tower.
 * Keeps Tháp Cung, Tháp Pháo/bom, and Tháp Phép visually on their classic Phổ biến ('common') skin.
 */
export function getTowerSkinRarity(
  typeId: TowerTypeId,
  rarity: TowerRarityId,
): TowerRarityId {
  return isCoreTower(typeId) ? 'common' : rarity;
}

export function getTowerBuildCost(typeId: TowerTypeId, rarity: TowerRarityId = 'common'): number {
  return Math.round(TOWER_DEFS[typeId].buildCost * TOWER_RARITIES[rarity].costMult);
}

export function getTowerStatsAtLevel(
  typeId: TowerTypeId,
  level: 1 | 2 | 3,
  rarity: TowerRarityId = 'common',
): TowerLevelStats {
  const base = TOWER_DEFS[typeId].levels[level - 1];
  const r = TOWER_RARITIES[rarity];
  return {
    level: base.level,
    damage: Math.round(base.damage * r.damageMult),
    range: Math.round(base.range + r.rangeBonus),
    fireRate: Number((base.fireRate * r.rateMult).toFixed(2)),
    upgradeCost: base.upgradeCost !== null ? Math.round(base.upgradeCost * r.costMult) : null,
    maxTargets: base.maxTargets,
    arrowsPerShot: base.arrowsPerShot,
    splashRadius: base.splashRadius,
    slowFactor: base.slowFactor,
    slowDuration: base.slowDuration,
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
): TowerActionResult {
  const curr = towers[slotIndex];
  if (!curr || curr.level >= 3) return { ok: false, gold, towers };
  const upgradeCost = getUpgradeCost(curr);
  if (upgradeCost === null || gold < upgradeCost) return { ok: false, gold, towers };
  const nextLevel = (curr.level + 1) as 1 | 2 | 3;
  return {
    ok: true,
    gold: gold - upgradeCost,
    towers: {
      ...towers,
      [slotIndex]: {
        ...curr,
        level: nextLevel,
        totalSpent: curr.totalSpent + upgradeCost,
      },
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
