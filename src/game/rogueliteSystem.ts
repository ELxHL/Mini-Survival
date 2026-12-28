import { ENEMY_ARCHETYPES, type WaveDef, type WaveSpawnGroup } from './campaignWaves';
import type { PixelEnemyKey } from './pixelSprites';
import type { TowerTypeId } from './towerData';

/**
 * Pure Replayability Engine:
 * 1) Roguelite Perk Draft (choose 1 of 3 stackable buffs after each wave)
 * 2) Elemental Tower Combos (VỠ GIÁP, XUYÊN TÂM, SÉT LAN)
 * 3) Stage Mutators (Bão Tốc, Sương Mù, Mưa Vàng, Băng Giá)
 * 4) Special Enemy Skills (Hồi Máu, Khiên Giáp, Phân Thân, Boss Gọi Đàn)
 * 5) Endless Mode (`Vô tận`) pulling escalating enemy rosters from stages 1–50
 */

export type PerkId =
  | 'archer_aspd'
  | 'archer_crit'
  | 'cannon_splash'
  | 'cannon_dmg'
  | 'mage_slow'
  | 'spell_cdr'
  | 'combo_master'
  | 'gold_rush'
  | 'hero_might';

export interface PerkDef {
  id: PerkId;
  title: string;
  shortLabel: string;
  desc: string;
  accentColor: string;
  bgColor: string;
  tag: 'Cung' | 'Pháo' | 'Phép' | 'Kỹ năng' | 'Combo' | 'Vàng' | 'Hero';
}

export const PERK_DEFS: Record<PerkId, PerkDef> = {
  archer_aspd: {
    id: 'archer_aspd',
    title: 'Dây Cung Thần',
    shortLabel: '+25% Tốc Cung',
    desc: 'Tháp Cung bắn nhanh hơn 25% mỗi tầng',
    accentColor: '#7de889',
    bgColor: '#28522d',
    tag: 'Cung',
  },
  archer_crit: {
    id: 'archer_crit',
    title: 'Mắt Ưng Chí Mạng',
    shortLabel: '+18% CM Cung',
    desc: '+18% tỉ lệ chí mạng & +35% ST chí mạng Cung',
    accentColor: '#b4f56e',
    bgColor: '#2d4d24',
    tag: 'Cung',
  },
  cannon_splash: {
    id: 'cannon_splash',
    title: 'Đạn Chùm Nổ Lớn',
    shortLabel: '+28% Nổ Pháo',
    desc: 'Tăng bán kính nổ & +0.25s choáng Pháo',
    accentColor: '#ff9d47',
    bgColor: '#6b3216',
    tag: 'Pháo',
  },
  cannon_dmg: {
    id: 'cannon_dmg',
    title: 'Thuốc Nổ Đậm Đặc',
    shortLabel: '+26% ST Pháo',
    desc: 'Tháp Pháo gây thêm 26% sát thương',
    accentColor: '#ffdf6b',
    bgColor: '#694318',
    tag: 'Pháo',
  },
  mage_slow: {
    id: 'mage_slow',
    title: 'Băng Giá Sâu',
    shortLabel: '+15% Làm Chậm',
    desc: 'Tháp Phép làm chậm sâu hơn & lâu hơn 1.2s',
    accentColor: '#7ce8ff',
    bgColor: '#1b4f70',
    tag: 'Phép',
  },
  spell_cdr: {
    id: 'spell_cdr',
    title: 'Bí Pháp Hồi Nhanh',
    shortLabel: '-22% Hồi Chiêu',
    desc: 'Giảm 22% thời gian hồi Q/W/E & chiêu Hero',
    accentColor: '#d09cff',
    bgColor: '#48286b',
    tag: 'Kỹ năng',
  },
  combo_master: {
    id: 'combo_master',
    title: 'Bậc Thầy Combo',
    shortLabel: '+45% ST Combo',
    desc: 'Vỡ Giáp, Xuyên Tâm & Sét Lan mạnh hơn 45%',
    accentColor: '#7de8c2',
    bgColor: '#1f574a',
    tag: 'Combo',
  },
  gold_rush: {
    id: 'gold_rush',
    title: 'Cơn Mưa Vàng',
    shortLabel: '+30% Vàng Quái',
    desc: 'Tăng 30% vàng rơi khi hạ quái vật',
    accentColor: '#ffdf6b',
    bgColor: '#6b5314',
    tag: 'Vàng',
  },
  hero_might: {
    id: 'hero_might',
    title: 'Ý Chí Chiến Thần',
    shortLabel: '+35% Sức Hero',
    desc: 'Hero tăng +35% HP, +35% ST & hồi sinh nhanh',
    accentColor: '#ff8a8a',
    bgColor: '#6b2525',
    tag: 'Hero',
  },
};

export const ALL_PERK_IDS: readonly PerkId[] = Object.keys(PERK_DEFS) as PerkId[];

export interface PerkModifiers {
  archerFireRateMult: number;
  archerCritChanceBonus: number;
  archerCritMultBonus: number;
  cannonSplashBonus: number;
  cannonStunBonus: number;
  cannonDmgMult: number;
  mageSlowBonus: number;
  mageSlowDurationBonus: number;
  spellCooldownMult: number;
  comboDamageMult: number;
  goldMult: number;
  heroMightMult: number;
}

export function computePerkModifiers(picked: readonly PerkId[]): PerkModifiers {
  const counts: Partial<Record<PerkId, number>> = {};
  for (const id of picked) {
    counts[id] = (counts[id] ?? 0) + 1;
  }
  const c = (id: PerkId) => counts[id] ?? 0;
  return {
    archerFireRateMult: 1 + c('archer_aspd') * 0.25,
    archerCritChanceBonus: c('archer_crit') * 0.18,
    archerCritMultBonus: c('archer_crit') * 0.35,
    cannonSplashBonus: c('cannon_splash') * 18,
    cannonStunBonus: c('cannon_splash') * 0.25,
    cannonDmgMult: 1 + c('cannon_dmg') * 0.26,
    mageSlowBonus: c('mage_slow') * 0.15,
    mageSlowDurationBonus: c('mage_slow') * 1.2,
    spellCooldownMult: Math.pow(0.78, c('spell_cdr')),
    comboDamageMult: 1 + c('combo_master') * 0.45,
    goldMult: 1 + c('gold_rush') * 0.3,
    heroMightMult: 1 + c('hero_might') * 0.35,
  };
}

export function rollPerkChoices(count = 3, rng: () => number = Math.random): PerkId[] {
  const pool = [...ALL_PERK_IDS];
  const out: PerkId[] = [];
  const target = Math.min(count, pool.length);
  for (let i = 0; i < target; i++) {
    const idx = Math.floor(rng() * pool.length) % pool.length;
    out.push(pool[idx]);
    pool.splice(idx, 1);
  }
  return out;
}

// ---------------------------------------------------------------------------
// 2) Elemental Tower Combos
// ---------------------------------------------------------------------------

export type TowerComboKind = 'shatter' | 'frost_crit' | 'conduct';

export interface TowerComboResult {
  kind: TowerComboKind;
  label: string;
  color: string;
  bonusDamage: number;
  chainArc: boolean;
}

export function resolveTowerCombo(
  attacker: TowerTypeId,
  baseDamage: number,
  targetSlowed: boolean,
  targetStunned: boolean,
  comboDamageMult = 1,
): TowerComboResult | null {
  if (attacker === 'cannon' && targetSlowed) {
    return {
      kind: 'shatter',
      label: 'VỠ GIÁP!',
      color: '#7ce8ff',
      bonusDamage: Math.round(baseDamage * 0.45 * comboDamageMult),
      chainArc: false,
    };
  }
  if (attacker === 'archer' && targetSlowed) {
    return {
      kind: 'frost_crit',
      label: 'XUYÊN TÂM!',
      color: '#b4f56e',
      bonusDamage: Math.round(baseDamage * 0.55 * comboDamageMult),
      chainArc: false,
    };
  }
  if (attacker === 'mage' && targetStunned) {
    return {
      kind: 'conduct',
      label: 'SÉT LAN!',
      color: '#ffdf6b',
      bonusDamage: Math.round(baseDamage * 0.35 * comboDamageMult),
      chainArc: true,
    };
  }
  return null;
}

// ---------------------------------------------------------------------------
// 3) Stage Mutators (`Biến cố`)
// ---------------------------------------------------------------------------

export type StageMutatorId = 'none' | 'swift_wind' | 'mist' | 'gold_rain' | 'frost_bite';

export interface StageMutatorDef {
  id: StageMutatorId;
  name: string;
  shortDesc: string;
  enemySpeedMult: number;
  goldMult: number;
  rangeBonus: number;
  passiveSlow: number;
  badgeColor: string;
  tintRgba: string;
}

export const STAGE_MUTATORS: Record<StageMutatorId, StageMutatorDef> = {
  none: {
    id: 'none',
    name: 'Trời Quang',
    shortDesc: 'Điều kiện chuẩn',
    enemySpeedMult: 1,
    goldMult: 1,
    rangeBonus: 0,
    passiveSlow: 0,
    badgeColor: '#fff9e8',
    tintRgba: '',
  },
  swift_wind: {
    id: 'swift_wind',
    name: 'Bão Tốc',
    shortDesc: 'Quái +16% tốc · +15% vàng',
    enemySpeedMult: 1.16,
    goldMult: 1.15,
    rangeBonus: 0,
    passiveSlow: 0,
    badgeColor: '#ff9d47',
    tintRgba: 'rgba(255, 190, 110, 0.06)',
  },
  mist: {
    id: 'mist',
    name: 'Sương Mù',
    shortDesc: '+22 tầm tháp · Ánh sương',
    enemySpeedMult: 1,
    goldMult: 1.05,
    rangeBonus: 22,
    passiveSlow: 0,
    badgeColor: '#d0e2f0',
    tintRgba: 'rgba(210, 228, 242, 0.14)',
  },
  gold_rain: {
    id: 'gold_rain',
    name: 'Mưa Vàng',
    shortDesc: '+35% vàng hạ quái',
    enemySpeedMult: 1.06,
    goldMult: 1.35,
    rangeBonus: 0,
    passiveSlow: 0,
    badgeColor: '#ffdf6b',
    tintRgba: 'rgba(255, 223, 107, 0.07)',
  },
  frost_bite: {
    id: 'frost_bite',
    name: 'Gió Tuyết',
    shortDesc: 'Quái chậm 14% toàn bản đồ',
    enemySpeedMult: 0.86,
    goldMult: 1,
    rangeBonus: 0,
    passiveSlow: 0.14,
    badgeColor: '#7ce8ff',
    tintRgba: 'rgba(130, 215, 255, 0.11)',
  },
};

export function getStageMutator(stage: number, isEndless = false, waveNumber = 1): StageMutatorDef {
  if (isEndless) {
    const cycle: StageMutatorId[] = ['none', 'gold_rain', 'swift_wind', 'frost_bite', 'mist'];
    const idx = Math.floor(Math.max(0, waveNumber - 1) / 3) % cycle.length;
    return STAGE_MUTATORS[cycle[idx]];
  }
  if (stage <= 1) return STAGE_MUTATORS.none;
  if (stage % 5 === 0) return STAGE_MUTATORS.gold_rain;
  if (stage % 4 === 0) return STAGE_MUTATORS.swift_wind;
  if (stage % 3 === 0) return STAGE_MUTATORS.frost_bite;
  if (stage % 2 === 0) return STAGE_MUTATORS.mist;
  return STAGE_MUTATORS.none;
}

// ---------------------------------------------------------------------------
// 4) Special Enemy Skills
// ---------------------------------------------------------------------------

export type EnemySkillTrait = 'none' | 'healer' | 'shield' | 'splitter' | 'summoner';

export function getEnemySkillTrait(enemyKey: PixelEnemyKey, isBoss?: boolean): EnemySkillTrait {
  if (isBoss) return 'summoner';
  if (enemyKey === 'shaman') return 'healer';
  if (enemyKey === 'teal' || enemyKey === 'knight' || enemyKey === 'violet') return 'shield';
  if (enemyKey === 'coral') return 'splitter';
  return 'none';
}

export function getEnemyShieldAmount(maxHp: number, trait: EnemySkillTrait): number {
  if (trait !== 'shield') return 0;
  return Math.max(18, Math.round(maxHp * 0.34));
}

export function getEnemySkillLabel(trait: EnemySkillTrait): string {
  switch (trait) {
    case 'healer':
      return 'Hồi máu';
    case 'shield':
      return 'Khiên giáp';
    case 'splitter':
      return 'Phân thân';
    case 'summoner':
      return 'Gọi đàn';
    default:
      return '';
  }
}

// ---------------------------------------------------------------------------
// 5) Endless Mode (`Vô tận`) pulling rosters across stages 1–50
// ---------------------------------------------------------------------------

export const ENDLESS_BEST_KEY = 'td_pixel_endless_best_v1';

const ALL_STAGE_ENEMIES: readonly PixelEnemyKey[] = [
  'coral',
  'amber',
  'boar',
  'shaman',
  'lizard',
  'teal',
  'troll',
  'knight',
  'violet',
  'wyvern',
] as const;

const ENDLESS_BOSS_NAMES: Record<PixelEnemyKey, string> = {
  coral: 'Vua Slime Đỏ',
  amber: 'Thủ Lĩnh Goblin',
  boar: 'Chúa Heo Rừng',
  shaman: 'Đại Pháp Sư Rừng',
  lizard: 'Bá Vương Đầm Lầy',
  teal: 'Tướng Orc Thiết Giáp',
  troll: 'Quỷ Sông Cổ Đại',
  knight: 'Hắc Kỵ Sĩ Vương',
  violet: 'Golem Cổ Ngữ',
  wyvern: 'Rồng Dung Nham',
};

export function loadEndlessBestWave(): number {
  if (typeof window === 'undefined' || !window.localStorage) return 0;
  try {
    const val = Number(window.localStorage.getItem(ENDLESS_BEST_KEY));
    return Number.isFinite(val) && val > 0 ? Math.floor(val) : 0;
  } catch {
    return 0;
  }
}

export function saveEndlessBestWave(wave: number): number {
  const prev = loadEndlessBestWave();
  const next = Math.max(prev, Math.floor(Math.max(0, wave)));
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(ENDLESS_BEST_KEY, String(next));
    } catch {
      // ignore storage errors
    }
  }
  return next;
}

export function computeEndlessGemReward(wavesCleared: number): number {
  if (wavesCleared <= 0) return 0;
  return 20 + wavesCleared * 12 + Math.floor(wavesCleared / 5) * 45;
}

/**
 * Generates an escalating Endless wave drawing from all 1–50 campaign monsters
 * (Plains -> River Valley -> Highland Fortress -> Mixed Abyss).
 */
export function buildEndlessWave(waveNumber: number): WaveDef {
  const w = Math.max(1, Math.floor(waveNumber));
  const tierIdx = Math.min(ALL_STAGE_ENEMIES.length - 1, Math.floor((w - 1) / 2));
  const primaryKey = ALL_STAGE_ENEMIES[tierIdx];
  const secondaryKey = ALL_STAGE_ENEMIES[(tierIdx + 1) % ALL_STAGE_ENEMIES.length];
  const supportKey: PixelEnemyKey = w % 3 === 0 ? 'shaman' : ALL_STAGE_ENEMIES[Math.max(0, tierIdx - 1)];

  const hpScale = Number((1 + (w - 1) * 0.22 + Math.pow(Math.max(0, w - 6), 1.25) * 0.08).toFixed(2));
  const speedScale = Number(Math.min(1.55, 1 + (w - 1) * 0.025).toFixed(2));
  const rewardScale = 1 + Math.min(1.6, (w - 1) * 0.08);
  const baseCount = Math.min(20, 5 + Math.floor(w * 0.85));

  const groups: WaveSpawnGroup[] = [
    {
      enemyKey: primaryKey,
      count: baseCount,
      interval: Math.max(0.45, Number((0.98 - w * 0.025).toFixed(2))),
      hpMult: hpScale,
      speedMult: speedScale,
      rewardGold: Math.round(ENEMY_ARCHETYPES[primaryKey].baseReward * rewardScale),
    },
  ];

  if (w >= 2) {
    groups.push({
      enemyKey: secondaryKey,
      count: Math.min(14, 2 + Math.floor(w * 0.55)),
      interval: Math.max(0.55, Number((1.05 - w * 0.02).toFixed(2))),
      hpMult: Number((hpScale * 0.92).toFixed(2)),
      speedMult: speedScale,
      rewardGold: Math.round(ENEMY_ARCHETYPES[secondaryKey].baseReward * rewardScale),
    });
  }

  if (w >= 3) {
    groups.push({
      enemyKey: supportKey,
      count: Math.min(6, 1 + Math.floor(w / 4)),
      interval: 1.45,
      hpMult: Number((hpScale * 0.95).toFixed(2)),
      speedMult: 1,
      rewardGold: Math.round(ENEMY_ARCHETYPES[supportKey].baseReward * rewardScale),
    });
  }

  const isBossWave = w % 5 === 0;
  if (isBossWave) {
    const bossKey = ALL_STAGE_ENEMIES[Math.min(ALL_STAGE_ENEMIES.length - 1, Math.floor(w / 5) + 3)];
    groups.push({
      enemyKey: bossKey,
      count: 1,
      interval: 1.6,
      hpMult: Number((hpScale * 4.2).toFixed(2)),
      speedMult: 0.78,
      rewardGold: Math.round(95 + w * 18),
      isBoss: true,
      bossName: ENDLESS_BOSS_NAMES[bossKey],
    });
  }

  return {
    waveNumber: w,
    title: isBossWave
      ? `Trùm Vô Tận · ${ENDLESS_BOSS_NAMES[groups[groups.length - 1].enemyKey]}`
      : `${ENEMY_ARCHETYPES[primaryKey].label} tràn về`,
    groups,
  };
}
