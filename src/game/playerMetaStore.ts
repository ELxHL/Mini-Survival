import {
  ALL_TOWER_IDS,
  DEFAULT_EQUIPPED_SQUAD,
  MAX_SQUAD_SIZE,
  MIN_SQUAD_SIZE,
  RARITY_ORDER,
  TOWER_DEFS,
  getTowerMinRarity,
  type TowerLevelStats,
  type TowerRarityId,
  type TowerTypeId,
} from './towerData';
import {
  ALL_HERO_IDS,
  DEFAULT_HERO_ID,
  MAX_META_HERO_LEVEL,
  getHeroMetaGoldCost,
  getHeroMetaXpRequired,
  isHeroId,
  type HeroId,
} from './heroSystem';

/**
 * Persistent Lobby Meta-Progression Store (`localStorage` key `td_pixel_meta_v1`):
 * - Equipped battle squad (`equippedSquad`, min 1, max 3 towers)
 * - Upgrade levels per tower & starting gold economy
 * - Drawn tower rarity cards (gacha `Rút thẻ`) & equipped rarity per tower
 * - Audio & gameplay settings (`soundEnabled`, `defaultSpeed`, `showHints`)
 */
export const PLAYER_META_STORAGE_KEY = 'td_pixel_meta_v1';

export type MetaUpgradeBranch = TowerTypeId | 'economy';

export interface PlayerSettings {
  soundEnabled: boolean;
  musicEnabled: boolean;
  defaultSpeed: 1 | 2 | 3;
  showHints: boolean;
  tvMode: boolean;
}

export interface HeroMetaProgress {
  level: number; // 1..30
  xp: number;
}

export function detectSmartTvBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /SmartTV|SMART-TV|Web0S|webOS|Tizen|BRAVIA|AppleTV|Roku|AFT|HbbTV|NetCast|Android TV|GoogleTV|Viera|Xbox|PlayStation/i.test(
    ua,
  );
}

export interface PlayerMetaState {
  gold: number; // Lobby Gold currency (upgrades Hero & Towers, earned generously!)
  gems: number; // Premium Diamonds (Gacha card summons & special perks!)
  upgradeLevels: Record<MetaUpgradeBranch, number>;
  unlockedRarities: Record<TowerTypeId, TowerRarityId[]>;
  equippedRarity: Record<TowerTypeId, TowerRarityId>;
  equippedSquad: TowerTypeId[];
  equippedHeroId: HeroId;
  heroProgress: Record<HeroId, HeroMetaProgress>;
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
    baseCost: 180,
    costStep: 140,
  },
  cannon: {
    id: 'cannon',
    name: 'Thuốc Nổ Pháo',
    effectText: '+8% sát thương & +5 bán kính nổ mỗi cấp',
    perLevelLabel: '+8% ST · +5 Nổ',
    baseCost: 210,
    costStep: 160,
  },
  mage: {
    id: 'mage',
    name: 'Bí Thuật Phép',
    effectText: '+8% sát thương & +5% tốc đánh mỗi cấp',
    perLevelLabel: '+8% ST · +5% Tốc',
    baseCost: 195,
    costStep: 150,
  },
  economy: {
    id: 'economy',
    name: 'Ngân Khố Khởi Đầu',
    effectText: '+20 vàng khởi đầu mỗi màn theo cấp',
    perLevelLabel: '+20 Vàng đầu trận',
    baseCost: 150,
    costStep: 120,
  },
};

export function createDefaultPlayerMeta(): PlayerMetaState {
  return {
    gold: 600,
    gems: 400,
    upgradeLevels: {
      archer: 0,
      cannon: 0,
      mage: 0,
      economy: 0,
    },
    unlockedRarities: {
      archer: ['common', 'uncommon'],
      cannon: ['common', 'uncommon'],
      mage: ['common', 'uncommon'],
    },
    equippedRarity: {
      archer: 'uncommon',
      cannon: 'uncommon',
      mage: 'uncommon',
    },
    equippedSquad: [...DEFAULT_EQUIPPED_SQUAD],
    equippedHeroId: DEFAULT_HERO_ID,
    heroProgress: {
      knight: { level: 1, xp: 0 },
      ranger: { level: 1, xp: 0 },
      frost_mage: { level: 1, xp: 0 },
    },
    cardCopies: {
      'archer:common': 1,
      'archer:uncommon': 1,
      'cannon:common': 1,
      'cannon:uncommon': 1,
      'mage:common': 1,
      'mage:uncommon': 1,
    },
    totalDraws: 0,
    settings: {
      soundEnabled: true,
      musicEnabled: true,
      defaultSpeed: 1,
      showHints: true,
      tvMode: detectSmartTvBrowser(),
    },
  };
}

function sanitizeRarityList(raw: unknown, minRarity: TowerRarityId = 'common'): TowerRarityId[] {
  const minIdx = RARITY_ORDER.indexOf(minRarity);
  const set = new Set<TowerRarityId>([minRarity, 'uncommon']);
  if (Array.isArray(raw)) {
    for (const r of raw) {
      if (
        typeof r === 'string' &&
        (RARITY_ORDER as readonly string[]).includes(r) &&
        RARITY_ORDER.indexOf(r as TowerRarityId) >= minIdx
      ) {
        set.add(r as TowerRarityId);
      }
    }
  }
  return RARITY_ORDER.filter((r) => set.has(r));
}

function sanitizeSquadList(raw: unknown): TowerTypeId[] {
  const seen = new Set<TowerTypeId>();
  const out: TowerTypeId[] = [];
  if (Array.isArray(raw)) {
    for (const id of raw) {
      if (
        typeof id === 'string' &&
        (ALL_TOWER_IDS as readonly string[]).includes(id) &&
        !seen.has(id as TowerTypeId)
      ) {
        seen.add(id as TowerTypeId);
        out.push(id as TowerTypeId);
        if (out.length >= MAX_SQUAD_SIZE) break;
      }
    }
  }
  return out.length >= MIN_SQUAD_SIZE ? out : [...DEFAULT_EQUIPPED_SQUAD];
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

    const unlockedRarities = {} as Record<TowerTypeId, TowerRarityId[]>;
    const equippedRarity = {} as Record<TowerTypeId, TowerRarityId>;
    const upgradeLevels = { economy: clampUpgrade(parsed.upgradeLevels?.economy) } as Record<
      MetaUpgradeBranch,
      number
    >;

    for (const tid of ALL_TOWER_IDS) {
      const minRarity = getTowerMinRarity(tid);
      const list = sanitizeRarityList(parsed.unlockedRarities?.[tid], minRarity);
      unlockedRarities[tid] = list;
      const eq = parsed.equippedRarity?.[tid];
      equippedRarity[tid] =
        typeof eq === 'string' && list.includes(eq as TowerRarityId)
          ? (eq as TowerRarityId)
          : minRarity;
      upgradeLevels[tid] = clampUpgrade(parsed.upgradeLevels?.[tid]);
    }

    const heroProgress = {} as Record<HeroId, HeroMetaProgress>;
    for (const hid of ALL_HERO_IDS) {
      const rawH = parsed.heroProgress?.[hid];
      const lv =
        typeof rawH?.level === 'number' && Number.isFinite(rawH.level)
          ? Math.max(1, Math.min(MAX_META_HERO_LEVEL, Math.floor(rawH.level)))
          : 1;
      const xp =
        typeof rawH?.xp === 'number' && Number.isFinite(rawH.xp)
          ? Math.max(0, Math.floor(rawH.xp))
          : 0;
      heroProgress[hid] = { level: lv, xp };
    }

    return {
      gold:
        typeof parsed.gold === 'number' && Number.isFinite(parsed.gold)
          ? Math.max(0, Math.floor(parsed.gold))
          : fallback.gold,
      gems:
        typeof parsed.gems === 'number' && Number.isFinite(parsed.gems)
          ? Math.max(0, Math.floor(parsed.gems))
          : fallback.gems,
      upgradeLevels,
      unlockedRarities,
      equippedRarity,
      equippedSquad: sanitizeSquadList(parsed.equippedSquad),
      equippedHeroId: isHeroId(parsed.equippedHeroId) ? parsed.equippedHeroId : DEFAULT_HERO_ID,
      heroProgress,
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
        musicEnabled: parsed.settings?.musicEnabled ?? true,
        defaultSpeed:
          parsed.settings?.defaultSpeed === 3
            ? 3
            : parsed.settings?.defaultSpeed === 2
              ? 2
              : 1,
        showHints: parsed.settings?.showHints ?? true,
        tvMode:
          typeof parsed.settings?.tvMode === 'boolean'
            ? parsed.settings.tvMode
            : detectSmartTvBrowser(),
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
  if (cost === null || meta.gold < cost) {
    return { ok: false, meta };
  }
  const next: PlayerMetaState = {
    ...meta,
    gold: meta.gold - cost,
    upgradeLevels: {
      ...meta.upgradeLevels,
      [branch]: currLv + 1,
    },
  };
  return { ok: true, meta: next };
}

export function upgradeHeroMeta(
  meta: PlayerMetaState,
  heroId: HeroId,
): { ok: boolean; reason?: 'max' | 'xp' | 'gold'; meta: PlayerMetaState } {
  const prog = meta.heroProgress[heroId] ?? { level: 1, xp: 0 };
  if (prog.level >= MAX_META_HERO_LEVEL) {
    return { ok: false, reason: 'max', meta };
  }
  const xpReq = getHeroMetaXpRequired(prog.level);
  const goldCost = getHeroMetaGoldCost(prog.level);
  if (prog.xp < xpReq) {
    return { ok: false, reason: 'xp', meta };
  }
  if (meta.gold < goldCost) {
    return { ok: false, reason: 'gold', meta };
  }
  return {
    ok: true,
    meta: {
      ...meta,
      gold: meta.gold - goldCost,
      heroProgress: {
        ...meta.heroProgress,
        [heroId]: {
          level: prog.level + 1,
          xp: Math.max(0, prog.xp - xpReq),
        },
      },
    },
  };
}

export function awardHeroMetaXp(
  meta: PlayerMetaState,
  heroId: HeroId,
  amount: number,
): PlayerMetaState {
  if (amount <= 0) return meta;
  const prog = meta.heroProgress[heroId] ?? { level: 1, xp: 0 };
  if (prog.level >= MAX_META_HERO_LEVEL) return meta;
  return {
    ...meta,
    heroProgress: {
      ...meta.heroProgress,
      [heroId]: {
        ...prog,
        xp: prog.xp + Math.floor(amount),
      },
    },
  };
}

/**
 * Equips or unequips a tower in the battle squad while strictly enforcing:
 * - Minimum 1 tower equipped
 * - Maximum 3 towers equipped
 */
export function toggleSquadTower(
  meta: PlayerMetaState,
  towerId: TowerTypeId,
): { ok: boolean; reason?: 'min' | 'max'; meta: PlayerMetaState } {
  const curr = sanitizeSquadList(meta.equippedSquad);
  const exists = curr.includes(towerId);
  if (exists) {
    if (curr.length <= MIN_SQUAD_SIZE) {
      return { ok: false, reason: 'min', meta };
    }
    return {
      ok: true,
      meta: {
        ...meta,
        equippedSquad: curr.filter((id) => id !== towerId),
      },
    };
  }
  if (curr.length >= MAX_SQUAD_SIZE) {
    return { ok: false, reason: 'max', meta };
  }
  return {
    ok: true,
    meta: {
      ...meta,
      equippedSquad: [...curr, towerId],
    },
  };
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
  const nextUnlocked = {} as Record<TowerTypeId, TowerRarityId[]>;
  for (const tid of ALL_TOWER_IDS) {
    const minRarity = getTowerMinRarity(tid);
    nextUnlocked[tid] = sanitizeRarityList(meta.unlockedRarities[tid], minRarity);
  }
  const nextEquipped: Record<TowerTypeId, TowerRarityId> = { ...meta.equippedRarity };
  const nextCopies: Record<string, number> = { ...meta.cardCopies };
  const drawn: DrawnCardResult[] = [];

  for (let i = 0; i < count; i++) {
    const towerId = ALL_TOWER_IDS[Math.floor(rng() * ALL_TOWER_IDS.length) % ALL_TOWER_IDS.length];
    const minRarity = getTowerMinRarity(towerId);
    const guarantee = (count === 3 && i === count - 1) || minRarity !== 'common';
    const rarity = rollRarity(rng(), guarantee);
    const list = nextUnlocked[towerId];
    const isNewUnlock = !list.includes(rarity);
    if (isNewUnlock) {
      list.push(rarity);
      nextUnlocked[towerId] = RARITY_ORDER.filter((r) => list.includes(r));
      if (RARITY_ORDER.indexOf(rarity) > RARITY_ORDER.indexOf(nextEquipped[towerId] ?? minRarity)) {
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
  const minRarity = getTowerMinRarity(towerId);
  if (RARITY_ORDER.indexOf(rarity) < RARITY_ORDER.indexOf(minRarity)) return meta;
  if (!(meta.unlockedRarities[towerId] ?? [minRarity]).includes(rarity)) return meta;
  return {
    ...meta,
    equippedRarity: {
      ...meta.equippedRarity,
      [towerId]: rarity,
    },
  };
}

export function equipHero(meta: PlayerMetaState, heroId: HeroId): PlayerMetaState {
  if (!isHeroId(heroId)) return meta;
  return {
    ...meta,
    equippedHeroId: heroId,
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
  const base = 18 + Math.floor(stage / 3) * 2;
  const starBonus = stars * 10;
  const firstBonus = isFirstClear ? 35 : 0;
  return base + starBonus + firstBonus;
}

export function computeStageGoldReward(
  stage: number,
  stars: 1 | 2 | 3,
  isFirstClear: boolean,
  kills = 0,
): number {
  const base = 180 + stage * 22;
  const starBonus = stars * 45;
  const firstBonus = isFirstClear ? 160 : 0;
  return base + starBonus + firstBonus + Math.max(0, Math.floor(kills)) * 3;
}

export function computeEndlessGoldReward(clearedWaves: number, kills = 0): number {
  return Math.max(0, Math.floor(clearedWaves)) * 65 + Math.max(0, Math.floor(kills)) * 3;
}


