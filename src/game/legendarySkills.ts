/**
 * Exclusive Legendary-tier active tower skills inspired by iconic Kingdom Rush Tier 4 towers:
 *  - Archer (Rangers Hideout): Dây Leo Rừng Thiêng (Wrath of the Forest + Poison Arrows)
 *  - Cannon (Big Bertha):      Mưa Bom Chùm (Cluster Bomb)
 *  - Mage   (Arcane Wizard):   Tia Tử Thần (Death Ray)
 *
 * Strictly exclusive to rarity === 'legendary'.
 */
import type { TowerRarityId, TowerTypeId } from './towerData';

export type LegendarySkillId = 'wrath_of_forest' | 'cluster_bomb' | 'death_ray';

export interface LegendarySkillDef {
  id: LegendarySkillId;
  towerId: TowerTypeId;
  name: string;
  shortName: string;
  callout: string;
  description: string;
  accentColor: string;
  glowColor: string;
  cooldown: number; // seconds
  // Archer: Wrath of the Forest + Poison
  rootRadius?: number;
  rootDuration?: number;
  poisonDuration?: number;
  poisonDpsRatio?: number;
  burstDamageMult?: number;
  // Cannon: Cluster Bomb
  subBombCount?: number;
  spreadRadius?: number;
  subSplashRadius?: number;
  subDamageMult?: number;
  // Mage: Death Ray
  executeThreshold?: number;
  bossMaxHpRatio?: number;
  normalDamageMult?: number;
  beamDuration?: number;
}

export const LEGENDARY_TOWER_SKILLS: Record<TowerTypeId, LegendarySkillDef> = {
  archer: {
    id: 'wrath_of_forest',
    towerId: 'archer',
    name: 'Dây Leo Rừng Thiêng',
    shortName: 'Dây Leo',
    callout: 'DÂY LEO!',
    description: 'Mỗi 7.5s trói chân cụm quái 2.2s bằng gai rừng + tên tẩm độc xuyên giáp.',
    accentColor: '#4ade80',
    glowColor: 'rgba(74, 222, 128, 0.52)',
    cooldown: 7.5,
    rootRadius: 72,
    rootDuration: 2.2,
    poisonDuration: 3.0,
    poisonDpsRatio: 0.35,
    burstDamageMult: 1.45,
  },
  cannon: {
    id: 'cluster_bomb',
    towerId: 'cannon',
    name: 'Mưa Bom Chùm',
    shortName: 'Bom Chùm',
    callout: 'BOM CHÙM!',
    description: 'Mỗi 6.8s đạn pháo tách 5 bom con ném tỏa quanh điểm nổ, dọn sạch bầy quái.',
    accentColor: '#fb923c',
    glowColor: 'rgba(251, 146, 60, 0.56)',
    cooldown: 6.8,
    subBombCount: 5,
    spreadRadius: 66,
    subSplashRadius: 48,
    subDamageMult: 0.58,
  },
  mage: {
    id: 'death_ray',
    towerId: 'mage',
    name: 'Tia Tử Thần',
    shortName: 'Tia Tử Thần',
    callout: 'TIA TỬ THẦN!',
    description: 'Mỗi 8.2s phóng tia hủy diệt: kết liễu ngay quái ≤45% máu, cấu 14% máu Trùm.',
    accentColor: '#f43f5e',
    glowColor: 'rgba(244, 63, 94, 0.58)',
    cooldown: 8.2,
    executeThreshold: 0.45,
    bossMaxHpRatio: 0.14,
    normalDamageMult: 3.4,
    beamDuration: 0.52,
  },
};

export function hasLegendarySkill(rarity: TowerRarityId): boolean {
  return rarity === 'legendary';
}

export function getLegendarySkillDef(
  typeId: TowerTypeId,
  rarity: TowerRarityId,
): LegendarySkillDef | null {
  if (!hasLegendarySkill(rarity)) return null;
  return LEGENDARY_TOWER_SKILLS[typeId];
}

export interface ClusterDropPoint {
  x: number;
  y: number;
}

/** Generate evenly distributed radial landing targets for Cluster Bomb sub-munitions */
export function resolveClusterTargets(
  centerX: number,
  centerY: number,
  count: number,
  spreadRadius: number,
  angleOffset = 0,
  arenaW = 1200,
  arenaH = 560,
): ClusterDropPoint[] {
  const safeCount = Math.max(1, Math.round(count));
  const out: ClusterDropPoint[] = [];
  for (let i = 0; i < safeCount; i++) {
    const ang = angleOffset + (i * Math.PI * 2) / safeCount;
    const dist = spreadRadius * (i % 2 === 0 ? 1.0 : 0.78);
    const x = Math.max(48, Math.min(arenaW - 48, centerX + Math.cos(ang) * dist));
    const y = Math.max(64, Math.min(arenaH - 48, centerY + Math.sin(ang) * dist * 0.72));
    out.push({ x, y });
  }
  return out;
}

export interface DeathRayOutcome {
  damage: number;
  executed: boolean;
}

/**
 * Resolve Kingdom Rush-inspired Death Ray impact:
 * - Non-boss enemies at or below executeThreshold (45% max HP) are disintegrated instantly.
 * - Bosses can never be instant-killed; they take max(3.4x towerDamage, 14% max HP).
 */
export function resolveDeathRayDamage(
  enemyHp: number,
  enemyMaxHp: number,
  towerDamage: number,
  isBoss = false,
): DeathRayOutcome {
  const spec = LEGENDARY_TOWER_SKILLS.mage;
  const maxHp = Math.max(1, enemyMaxHp);
  const hp = Math.max(0, enemyHp);
  const executeRatio = spec.executeThreshold ?? 0.45;
  const bossRatio = spec.bossMaxHpRatio ?? 0.14;
  const dmgMult = spec.normalDamageMult ?? 3.4;

  if (!isBoss && hp <= maxHp * executeRatio) {
    return { damage: hp, executed: true };
  }

  const chunkDmg = Math.max(
    Math.round(towerDamage * dmgMult),
    Math.round(maxHp * bossRatio),
  );
  if (!isBoss && chunkDmg >= hp) {
    return { damage: hp, executed: true };
  }
  return { damage: chunkDmg, executed: false };
}

/** Effective enemy speed accounting for slow, stun, and Legendary bramble root trap */
export function computeEffectiveMovementSpeed(
  baseSpeed: number,
  slowFactor: number,
  stunTimer: number,
  rootTimer: number,
): number {
  if (stunTimer > 0 || rootTimer > 0) return 0;
  const clampedSlow = Math.max(0, Math.min(0.75, slowFactor));
  return baseSpeed * (1 - clampedSlow);
}
