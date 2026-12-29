/**
 * Battlefield Treasure Chest Drops & TV Remote Numeric Action Helpers.
 */

export type TreasureChestKind = 'gold' | 'gems' | 'fury' | 'heal';

export interface TreasureChest {
  id: number;
  kind: TreasureChestKind;
  x: number;
  y: number;
  ttl: number;
  maxTtl: number;
  rewardAmount: number;
}

export interface TreasureChestDef {
  kind: TreasureChestKind;
  label: string;
  color: string;
  glowColor: string;
}

export const TREASURE_CHEST_DEFS: Record<TreasureChestKind, TreasureChestDef> = {
  gold: {
    kind: 'gold',
    label: 'VÀNG',
    color: '#ffdf6b',
    glowColor: 'rgba(255, 223, 107, 0.35)',
  },
  gems: {
    kind: 'gems',
    label: 'NGỌC',
    color: '#8cf0ff',
    glowColor: 'rgba(140, 240, 255, 0.35)',
  },
  fury: {
    kind: 'fury',
    label: 'CUỒNG NỘ',
    color: '#ff7d4d',
    glowColor: 'rgba(255, 125, 77, 0.38)',
  },
  heal: {
    kind: 'heal',
    label: 'HỒI MÁU',
    color: '#7de889',
    glowColor: 'rgba(125, 232, 137, 0.35)',
  },
};

export function rollTreasureChestKind(roll: number): TreasureChestKind {
  if (roll < 0.44) return 'gold';
  if (roll < 0.68) return 'fury';
  if (roll < 0.86) return 'gems';
  return 'heal';
}

export function createTreasureChest(
  id: number,
  x: number,
  y: number,
  stage: number,
  kindOverride?: TreasureChestKind,
  rng: () => number = Math.random,
): TreasureChest {
  const kind = kindOverride ?? rollTreasureChestKind(rng());
  const clampedX = Math.max(70, Math.min(930, Math.round(x)));
  const clampedY = Math.max(85, Math.min(485, Math.round(y)));
  const rewardAmount =
    kind === 'gold'
      ? Math.round(45 + Math.min(60, stage * 1.6))
      : kind === 'gems'
        ? Math.round(8 + Math.floor(stage / 8))
        : kind === 'fury'
          ? 10 // seconds of +30% tower attack speed fury
          : 2; // +2 base HP + full hero heal
  return {
    id,
    kind,
    x: clampedX,
    y: clampedY,
    ttl: 14,
    maxTtl: 14,
    rewardAmount,
  };
}

export function nextBattleSpeed(curr: 1 | 2 | 3): 1 | 2 | 3 {
  if (curr === 1) return 2;
  if (curr === 2) return 3;
  return 1;
}

/**
 * Checks whether a keypress is a numeric TV remote key ("0".."9") and returns it.
 * Ignores inputs when user is typing inside a text field.
 */
export function parseTvDigitKey(key: string): number | null {
  if (key.length === 1 && key >= '0' && key <= '9') {
    return Number(key);
  }
  return null;
}
