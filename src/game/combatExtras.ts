import type { PixelEnemyKey } from './pixelSprites';
import { ENEMY_ARCHETYPES, type WaveDef } from './campaignWaves';

/**
 * Pure combat depth module:
 * 1) Active Commander Spells (Mưa Tên, Thiên Thạch, Đóng Băng)
 * 2) Tower target modes (Gần cờ, Máu cao, Máu thấp, Gần tháp)
 * 3) Enemy slow/stun speed calculation & Archer crit helper
 * 4) Compact Wave Preview summarizer
 */

export type SpellId = 'arrowRain' | 'meteor' | 'freeze';

export interface SpellDef {
  id: SpellId;
  name: string;
  shortName: string;
  hotkey: 'Q' | 'W' | 'E';
  cooldownSec: number;
  /** True if player clicks the battlefield to aim; false if instant map-wide cast */
  targeted: boolean;
  /** Arena radius (1000x560 space) for targeted AoE spells */
  radius: number;
  baseDamage: number;
  damagePerStage: number;
  stunDuration: number;
  slowFactor: number;
  slowDuration: number;
  accentColor: string;
  bgColor: string;
  desc: string;
}

export const SPELL_ORDER: readonly SpellId[] = ['arrowRain', 'meteor', 'freeze'] as const;

export const SPELL_DEFS: Record<SpellId, SpellDef> = {
  arrowRain: {
    id: 'arrowRain',
    name: 'Mưa Tên',
    shortName: 'Mưa',
    hotkey: 'Q',
    cooldownSec: 20,
    targeted: true,
    radius: 112,
    baseDamage: 105,
    damagePerStage: 18,
    stunDuration: 0,
    slowFactor: 0,
    slowDuration: 0,
    accentColor: '#7de889',
    bgColor: '#2d5c32',
    desc: 'Rải mưa tên diện rộng tại điểm chọn',
  },
  meteor: {
    id: 'meteor',
    name: 'Thiên Thạch',
    shortName: 'Lửa',
    hotkey: 'W',
    cooldownSec: 28,
    targeted: true,
    radius: 126,
    baseDamage: 185,
    damagePerStage: 28,
    stunDuration: 0.95,
    slowFactor: 0,
    slowDuration: 0,
    accentColor: '#ff9d47',
    bgColor: '#7c2f1a',
    desc: 'Gây sát thương lớn & làm choáng',
  },
  freeze: {
    id: 'freeze',
    name: 'Đóng Băng',
    shortName: 'Băng',
    hotkey: 'E',
    cooldownSec: 24,
    targeted: false,
    radius: 9999,
    baseDamage: 24,
    damagePerStage: 6,
    stunDuration: 0,
    slowFactor: 0.55,
    slowDuration: 4.5,
    accentColor: '#7ce8ff',
    bgColor: '#1e587d',
    desc: 'Làm chậm toàn bộ quái 55% trong 4.5s',
  },
};

export function getSpellDamage(spellId: SpellId, stage: number): number {
  const def = SPELL_DEFS[spellId];
  const safeStage = Math.max(1, Math.floor(stage));
  return def.baseDamage + (safeStage - 1) * def.damagePerStage;
}

export function isSpellReady(cooldownRemaining: number): boolean {
  return cooldownRemaining <= 0.01;
}

export function tickSpellCooldowns(
  cooldowns: Record<SpellId, number>,
  dt: number,
): Record<SpellId, number> {
  const step = Math.max(0, dt);
  return {
    arrowRain: Math.max(0, cooldowns.arrowRain - step),
    meteor: Math.max(0, cooldowns.meteor - step),
    freeze: Math.max(0, cooldowns.freeze - step),
  };
}

export type TargetMode = 'first' | 'strong' | 'weak' | 'close';

export const TARGET_MODE_ORDER: readonly TargetMode[] = [
  'first',
  'strong',
  'weak',
  'close',
] as const;

export const TARGET_MODE_LABELS: Record<TargetMode, string> = {
  first: 'Gần cờ',
  strong: 'Máu cao',
  weak: 'Máu thấp',
  close: 'Gần tháp',
};

export function getNextTargetMode(current: TargetMode = 'first'): TargetMode {
  const idx = TARGET_MODE_ORDER.indexOf(current);
  return TARGET_MODE_ORDER[(idx + 1) % TARGET_MODE_ORDER.length];
}

export function computeEffectiveEnemySpeed(
  baseSpeed: number,
  slowFactor: number,
  stunTimer: number,
): number {
  if (stunTimer > 0) return 0;
  const clampedSlow = Math.max(0, Math.min(0.75, slowFactor));
  return baseSpeed * (1 - clampedSlow);
}

export function resolveArcherCrit(
  baseDamage: number,
  critChance: number,
  critMult: number,
  rng: () => number = Math.random,
): { damage: number; isCrit: boolean } {
  if (critChance > 0 && rng() < critChance) {
    return {
      damage: Math.round(baseDamage * Math.max(1.2, critMult)),
      isCrit: true,
    };
  }
  return { damage: Math.round(baseDamage), isCrit: false };
}

export interface WavePreviewEntry {
  enemyKey: PixelEnemyKey;
  label: string;
  count: number;
  isBoss: boolean;
}

export function getWavePreviewSummary(wave: WaveDef | null | undefined): WavePreviewEntry[] {
  if (!wave) return [];
  const byKey = new Map<string, WavePreviewEntry>();
  for (const g of wave.groups) {
    const mapKey = `${g.enemyKey}:${g.isBoss ? 'boss' : 'std'}`;
    const existing = byKey.get(mapKey);
    if (existing) {
      existing.count += g.count;
    } else {
      byKey.set(mapKey, {
        enemyKey: g.enemyKey,
        label: g.isBoss && g.bossName ? g.bossName : ENEMY_ARCHETYPES[g.enemyKey].label,
        count: g.count,
        isBoss: Boolean(g.isBoss),
      });
    }
  }
  return Array.from(byKey.values()).sort((a, b) => Number(b.isBoss) - Number(a.isBoss));
}

export function formatWavePreviewCompact(entries: readonly WavePreviewEntry[]): string {
  return entries.map((e) => `${e.label} ×${e.count}`).join(' · ');
}
