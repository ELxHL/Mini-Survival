import {
  RARITY_ORDER,
  TOWER_DEFS,
  type TowerLevelStats,
  type TowerRarityId,
  type TowerTypeId,
} from './towerData';

/**
 * Persistent Lobby Meta-Progression Store (`localStorage` key `td_pixel_meta_v1`):
 * - Upgrade levels per tower & starting gold economy
 * - Drawn tower rarity cards (gacha `Rút thẻ`) & equipped rarity per tower
 * - Audio & gameplay settings (`soundEnabled`, `defaultSpeed`, `showHints`)
 */
export const PLAYER_META_STORAGE_KEY = 'td_pixel_meta_v1';

export type MetaUpgradeBranch = 'archer' | 'cannon' | 'mage' | 'economy';

export interface PlayerSettings {
  soundEnabled: boolean;
  defaultSpeed: 1 | 2;
  showHints: boolean;
}

export interface PlayerMetaState {
  gems: number;
  upgradeLevels: Record<MetaUpgradeBranch, number>;
  unlockedRarities: Record<TowerTypeId, TowerRarityId[]>;
  equippedRarity: Record<TowerTypeId, TowerRarityId>;
  cardCopies: Record<string, number>;
  totalDraws: number;
  settings: PlayerSettings;
}

export const MAX_META_UPGRADE_LEVEL = 5;
export const SINGLE_DRAW_COST = 80;
export const TRIPLE_DRAW_COST = 220;

export interface MetaUpgradeBranchDef {
  id: MetaUpgradeBranch;
  name: string;
  effectText: string;
  perLevelLabel: string;
  baseCost: number;
  costStep: number;
}

export const META_UPGRADE_DEFS: Record<MetaUpgradeBranch, MetaUpgradeBranchDef> = {
  archer: {
    id: 'archer',
    name: 'Luyện Tháp Cung',
    effectText: '+8% sát thương & +5 tầm bắn mỗi cấp',
    perLevelLabel: '+8% ST · +5 Tầm',
    baseCost: 70,
    costStep: 55,
  },
  cannon: {
    id: 'cannon',
    name: 'Thuốc Nổ Pháo',
    effectText: '+8% sát thương & +5 bán kính nổ mỗi cấp',
    perLevelLabel: '+8% ST · +5 Nổ',
    baseCost: 80,
    costStep: 60,
  },
  mage: {
    id: 'mage',
    name: 'Bí Thuật Phép',
    effectText: '+8% sát thương & +5% tốc đánh mỗi cấp',
    perLevelLabel: '+8% ST · +5% Tốc',
    baseCost: 75,
    costStep: 55,
  },
  economy: {
    id: 'economy',
    name: 'Ngân Khố Khởi Đầu',
    effectText: '+20 vàng khởi đầu mỗi màn theo cấp',
    perLevelLabel: '+20 Vàng đầu trận',
    baseCost: 65,
    costStep: 50,
  },
};

export function createDefaultPlayerMeta(): PlayerMetaState {
  return {
    gems: 400,
    upgradeLevels: {
      archer: 0,
      cannon: 0,
      mage: 0,
      economy: 0,
    },
    unlockedRarities: {
      archer: ['common'],
      cannon: ['common'],
      mage: ['common'],
    },
    equippedRarity: {
      archer: 'common',
      cannon: 'common',
      mage: 'common',
    },
    cardCopies: {
      'archer:common': 1,
      'cannon:common': 1,
      'mage:common': 1,
    },
    totalDraws: 0,
    settings: {
      soundEnabled: true,
      defaultSpeed: 1,
      showHints: true,
    },
  };
}

function sanitizeRarityList(raw: unknown): TowerRarityId[] {
  const set = new Set<TowerRarityId>(['common']);
  if (Array.isArray(raw)) {
    for (const r of raw) {
      if (typeof r === 'string' && (RARITY_ORDER as readonly string[]).includes(r)) {
        set.add(r as TowerRarityId);
      }
    }
  }
  return RARITY_ORDER.filter((r) => set.has(r));
}

function clampUpgrade(val: unknown): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? Math.floor(val) : 0;
  return Math.max(0, Math.min(MAX_META_UPGRADE_LEVEL, n));
}

export function loadPlayerMeta(): PlayerMetaState {
  const fallback = createDefaultPlayerMeta();
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(PLAYER_META_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PlayerMetaState>;
    const unlockedArcher = sanitizeRarityList(parsed.unlockedRarities?.archer);
    const unlockedCannon = sanitizeRarityList(parsed.unlockedRarities?.cannon);
    const unlockedMage = sanitizeRarityList(parsed.unlockedRarities?.mage);

    const pickEquipped = (val: unknown, list: TowerRarityId[]): TowerRarityId =>
      typeof val === 'string' && list.includes(val as TowerRarityId)
        ? (val as TowerRarityId)
        : 'common';

    return {
      gems:
        typeof parsed.gems === 'number' && Number.isFinite(parsed.gems)
          ? Math.max(0, Math.floor(parsed.gems))
          : fallback.gems,
      upgradeLevels: {
        archer: clampUpgrade(parsed.upgradeLevels?.archer),
        cannon: clampUpgrade(parsed.upgradeLevels?.cannon),
        mage: clampUpgrade(parsed.upgradeLevels?.mage),
        economy: clampUpgrade(parsed.upgradeLevels?.economy),
      },
      unlockedRarities: {
        archer: unlockedArcher,
        cannon: unlockedCannon,
        mage: unlockedMage,
      },
      equippedRarity: {
        archer: pickEquipped(parsed.equippedRarity?.archer, unlockedArcher),
        cannon: pickEquipped(parsed.equippedRarity?.cannon, unlockedCannon),
        mage: pickEquipped(parsed.equippedRarity?.mage, unlockedMage),
      },
      cardCopies:
        parsed.cardCopies && typeof parsed.cardCopies === 'object'
          ? { ...fallback.cardCopies, ...parsed.cardCopies }
          : fallback.cardCopies,
      totalDraws:
        typeof parsed.totalDraws === 'number' && Number.isFinite(parsed.totalDraws)
          ? Math.max(0, Math.floor(parsed.totalDraws))
          : 0,
      settings: {
        soundEnabled: parsed.settings?.soundEnabled ?? true,
        defaultSpeed: parsed.settings?.defaultSpeed === 2 ? 2 : 1,
        showHints: parsed.settings?.showHints ?? true,
      },
    };
  } catch {
    return fallback;
  }
}

export function savePlayerMeta(meta: PlayerMetaState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(PLAYER_META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // ignore storage errors in restricted environments
  }
}

export function resetPlayerMeta(): PlayerMetaState {
  const fresh = createDefaultPlayerMeta();
  savePlayerMeta(fresh);
  return fresh;
}

export function getMetaUpgradeCost(branch: MetaUpgradeBranch, currentLevel: number): number | null {
  if (currentLevel >= MAX_META_UPGRADE_LEVEL) return null;
  const def = META_UPGRADE_DEFS[branch];
  return def.baseCost + currentLevel * def.costStep;
}

export function upgradeMetaBranch(
  meta: PlayerMetaState,
  branch: MetaUpgradeBranch,
): { ok: boolean; meta: PlayerMetaState } {
  const currLv = meta.upgradeLevels[branch] ?? 0;
  const cost = getMetaUpgradeCost(branch, currLv);
  if (cost === null || meta.gems < cost) {
    return { ok: false, meta };
  }
  const next: PlayerMetaState = {
    ...meta,
    gems: meta.gems - cost,
    upgradeLevels: {
      ...meta.upgradeLevels,
      [branch]: currLv + 1,
    },
  };
  return { ok: true, meta: next };
}

export interface DrawnCardResult {
  towerId: TowerTypeId;
  towerName: string;
  rarity: TowerRarityId;
  isNewUnlock: boolean;
  duplicateGems: number;
}

const DUPLICATE_GEM_REFUND: Record<TowerRarityId, number> = {
  common: 25,
  uncommon: 40,
  rare: 65,
  epic: 110,
  legendary: 180,
};

function rollRarity(roll: number, guaranteeUncommonPlus: boolean): TowerRarityId {
  if (guaranteeUncommonPlus) {
    if (roll < 0.56) return 'uncommon';
    if (roll < 0.84) return 'rare';
    if (roll < 0.96) return 'epic';
    return 'legendary';
  }
  if (roll < 0.44) return 'common';
  if (roll < 0.74) return 'uncommon';
  if (roll < 0.90) return 'rare';
  if (roll < 0.975) return 'epic';
  return 'legendary';
}

const TOWER_IDS: readonly TowerTypeId[] = ['archer', 'cannon', 'mage'];

export function drawTowerCards(
  meta: PlayerMetaState,
  count: 1 | 3,
  rng: () => number = Math.random,
): { ok: boolean; meta: PlayerMetaState; drawn: DrawnCardResult[] } {
  const cost = count === 3 ? TRIPLE_DRAW_COST : SINGLE_DRAW_COST;
  if (meta.gems < cost) {
    return { ok: false, meta, drawn: [] };
  }

  let gemsRemaining = meta.gems - cost;
  const nextUnlocked: Record<TowerTypeId, TowerRarityId[]> = {
    archer: [...meta.unlockedRarities.archer],
    cannon: [...meta.unlockedRarities.cannon],
    mage: [...meta.unlockedRarities.mage],
  };
  const nextEquipped: Record<TowerTypeId, TowerRarityId> = { ...meta.equippedRarity };
  const nextCopies: Record<string, number> = { ...meta.cardCopies };
  const drawn: DrawnCardResult[] = [];

  for (let i = 0; i < count; i++) {
    const towerId = TOWER_IDS[Math.floor(rng() * TOWER_IDS.length) % TOWER_IDS.length];
    const guarantee = count === 3 && i === count - 1;
    const rarity = rollRarity(rng(), guarantee);
    const list = nextUnlocked[towerId];
    const isNewUnlock = !list.includes(rarity);
    if (isNewUnlock) {
      list.push(rarity);
      nextUnlocked[towerId] = RARITY_ORDER.filter((r) => list.includes(r));
      // Auto-equip newly unlocked higher tier card for immediate reward feel
      if (RARITY_ORDER.indexOf(rarity) > RARITY_ORDER.indexOf(nextEquipped[towerId])) {
        nextEquipped[towerId] = rarity;
      }
    }
    const copyKey = `${towerId}:${rarity}`;
    nextCopies[copyKey] = (nextCopies[copyKey] ?? 0) + 1;
    const duplicateGems = isNewUnlock ? 0 : DUPLICATE_GEM_REFUND[rarity];
    gemsRemaining += duplicateGems;
    drawn.push({
      towerId,
      towerName: TOWER_DEFS[towerId].name,
      rarity,
      isNewUnlock,
      duplicateGems,
    });
  }

  return {
    ok: true,
    meta: {
      ...meta,
      gems: gemsRemaining,
      unlockedRarities: nextUnlocked,
      equippedRarity: nextEquipped,
      cardCopies: nextCopies,
      totalDraws: meta.totalDraws + count,
    },
    drawn,
  };
}

export function equipTowerRarity(
  meta: PlayerMetaState,
  towerId: TowerTypeId,
  rarity: TowerRarityId,
): PlayerMetaState {
  if (!meta.unlockedRarities[towerId].includes(rarity)) return meta;
  return {
    ...meta,
    equippedRarity: {
      ...meta.equippedRarity,
      [towerId]: rarity,
    },
  };
}

export function updatePlayerSettings(
  meta: PlayerMetaState,
  patch: Partial<PlayerSettings>,
): PlayerMetaState {
  return {
    ...meta,
    settings: {
      ...meta.settings,
      ...patch,
    },
  };
}

/** Applies Lobby Meta-Upgrades cleanly on top of tower level stats */
export function applyMetaToTowerStats(
  stats: TowerLevelStats,
  typeId: TowerTypeId,
  meta: PlayerMetaState,
): TowerLevelStats {
  const lv = clampUpgrade(meta.upgradeLevels[typeId]);
  if (lv === 0) return stats;
  const dmgMult = 1 + lv * 0.08;
  return {
    ...stats,
    damage: Math.round(stats.damage * dmgMult),
    range: typeId === 'archer' ? stats.range + lv * 5 : stats.range,
    fireRate:
      typeId === 'mage'
        ? Number((stats.fireRate * (1 + lv * 0.05)).toFixed(2))
        : stats.fireRate,
    splashRadius:
      typeId === 'cannon' && stats.splashRadius !== undefined
        ? stats.splashRadius + lv * 5
        : stats.splashRadius,
  };
}

export function getEffectiveStartingGold(baseGold: number, meta: PlayerMetaState): number {
  const ecoLv = clampUpgrade(meta.upgradeLevels.economy);
  return baseGold + ecoLv * 20;
}

export function computeStageGemReward(
  stage: number,
  stars: 1 | 2 | 3,
  isFirstClear: boolean,
): number {
  const base = 30 + Math.floor(stage / 2) * 2;
  const starBonus = stars * 15;
  const firstBonus = isFirstClear ? 45 : 0;
  return base + starBonus + firstBonus;
}
