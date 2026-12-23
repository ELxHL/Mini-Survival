/**
 * Pure Defense Tower definitions & state helpers (Step 3).
 * Decoupled from UI so costs, upgrade curves, sell refunds, and ranges are unit-testable.
 */
export type TowerTypeId = 'archer' | 'cannon' | 'mage';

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
  level: 1 | 2 | 3;
  totalSpent: number;
}

export const INITIAL_SANDBOX_GOLD = 600;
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

export function getTowerStatsAtLevel(typeId: TowerTypeId, level: 1 | 2 | 3): TowerLevelStats {
  return TOWER_DEFS[typeId].levels[level - 1];
}

export function getUpgradeCost(tower: BuiltTower): number | null {
  return getTowerStatsAtLevel(tower.typeId, tower.level).upgradeCost;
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
): TowerActionResult {
  if (towers[slotIndex]) return { ok: false, gold, towers };
  const cost = TOWER_DEFS[typeId].buildCost;
  if (gold < cost) return { ok: false, gold, towers };
  return {
    ok: true,
    gold: gold - cost,
    towers: {
      ...towers,
      [slotIndex]: {
        slotIndex,
        typeId,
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
