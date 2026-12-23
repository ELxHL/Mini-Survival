/**
 * Pure Defense Tower & 5-Tier Rarity System definitions & state helpers.
 * Rarity order (weakest -> strongest):
 *   Phổ biến (common, weakest) -> Thông thường (uncommon) -> Hiếm (rare) -> Sử thi (epic) -> Huyền thoại (legendary)
 */
export type TowerTypeId = 'archer' | 'cannon' | 'mage';
export type TowerRarityId = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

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
    damageMult: 1.25,
    rateMult: 1.07,
    rangeBonus: 8,
    costMult: 1.2,
  },
  rare: {
    id: 'rare',
    label: 'Hiếm',
    shortLabel: 'Hiếm',
    color: '#38bdf8',
    bgTint: 'rgba(56, 189, 248, 0.22)',
    borderColor: '#38bdf8',
    glowColor: 'rgba(56, 189, 248, 0.58)',
    damageMult: 1.55,
    rateMult: 1.14,
    rangeBonus: 16,
    costMult: 1.45,
  },
  epic: {
    id: 'epic',
    label: 'Sử thi',
    shortLabel: 'Sử thi',
    color: '#c084fc',
    bgTint: 'rgba(168, 85, 247, 0.24)',
    borderColor: '#a855f7',
    glowColor: 'rgba(168, 85, 247, 0.68)',
    damageMult: 1.95,
    rateMult: 1.22,
    rangeBonus: 24,
    costMult: 1.75,
  },
  legendary: {
    id: 'legendary',
    label: 'Huyền thoại',
    shortLabel: 'H.thoại',
    color: '#fbbf24',
    bgTint: 'rgba(245, 158, 11, 0.26)',
    borderColor: '#f59e0b',
    glowColor: 'rgba(245, 158, 11, 0.80)',
    damageMult: 2.5,
    rateMult: 1.32,
    rangeBonus: 34,
    costMult: 2.15,
  },
};

export interface TowerLevelStats {
  level: 1 | 2 | 3;
  damage: number;
  range: number; // arena coordinates (1200x560)
  fireRate: number; // shots per second
  upgradeCost: number | null; // null at max level (3)
  arrowsPerShot?: 1 | 2 | 3; // archer multi-arrow volley count
  splashRadius?: number; // cannon explosion radius
}

export interface TowerDef {
  id: TowerTypeId;
  name: string;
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
    role: 'Bắn 1→3 mũi tên',
    buildCost: 70,
    accentColor: '#c94c38',
    rangeFill: 'rgba(239, 108, 72, 0.14)',
    rangeStroke: 'rgba(217, 79, 52, 0.78)',
    levels: [
      { level: 1, damage: 16, range: 175, fireRate: 1.45, arrowsPerShot: 1, upgradeCost: 90 },
      { level: 2, damage: 24, range: 192, fireRate: 1.65, arrowsPerShot: 2, upgradeCost: 130 },
      { level: 3, damage: 34, range: 210, fireRate: 1.85, arrowsPerShot: 3, upgradeCost: null },
    ],
  },
  cannon: {
    id: 'cannon',
    name: 'Tháp Pháo',
    role: 'Pháo · Sát thương lan',
    buildCost: 110,
    accentColor: '#c98a2e',
    rangeFill: 'rgba(245, 179, 66, 0.15)',
    rangeStroke: 'rgba(217, 140, 32, 0.80)',
    levels: [
      { level: 1, damage: 38, range: 152, fireRate: 0.68, splashRadius: 52, upgradeCost: 120 },
      { level: 2, damage: 64, range: 168, fireRate: 0.78, splashRadius: 64, upgradeCost: 170 },
      { level: 3, damage: 98, range: 184, fireRate: 0.9, splashRadius: 78, upgradeCost: null },
    ],
  },
  mage: {
    id: 'mage',
    name: 'Tháp Phép',
    role: 'Phép · Xuyên giáp',
    buildCost: 100,
    accentColor: '#5c6bc0',
    rangeFill: 'rgba(105, 128, 255, 0.16)',
    rangeStroke: 'rgba(84, 105, 224, 0.82)',
    levels: [
      { level: 1, damage: 30, range: 165, fireRate: 1.0, upgradeCost: 110 },
      { level: 2, damage: 52, range: 182, fireRate: 1.15, upgradeCost: 155 },
      { level: 3, damage: 82, range: 200, fireRate: 1.32, upgradeCost: null },
    ],
  },
};

export const TOWER_LIST: readonly TowerDef[] = [
  TOWER_DEFS.archer,
  TOWER_DEFS.cannon,
  TOWER_DEFS.mage,
] as const;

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
    arrowsPerShot: base.arrowsPerShot,
    splashRadius: base.splashRadius,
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
