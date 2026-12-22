export type HudButtonId =
  | 'start'
  | 'team'
  | 'upgrade'
  | 'summon'
  | 'shop'
  | 'quest'
  | 'event'
  | 'mail'
  | 'settings'
  | 'pvp'
  | 'guild'
  | 'codex';

export type HudButtonZone = 'center' | 'bottom' | 'left' | 'top-right';

export type HudButtonTier = 'core' | 'optional';

export type HudButtonVariant = 'shield' | 'dock' | 'utility';

export type HudAccentTheme =
  | 'gold'
  | 'ice'
  | 'amber'
  | 'crimson'
  | 'emerald'
  | 'violet'
  | 'slate';

export interface HudButtonMeta {
  id: HudButtonId;
  label: string;
  zone: HudButtonZone;
  tier: HudButtonTier;
  variant: HudButtonVariant;
  accent: HudAccentTheme;
  defaultVisible: boolean;
  hasSnowCap: boolean;
  badgeCount?: number;
  purpose: string;
  exportFilename: string;
}

export interface DroppedControlNote {
  name: string;
  reason: string;
}

export interface PlayerResources {
  playerName: string;
  level: number;
  expPct: number;
  gold: number;
  gems: number;
  energy: number;
  maxEnergy: number;
}

export interface HudStageOption {
  id: string;
  chapter: number;
  name: string;
  energyCost: number;
  difficulty: 'Dễ' | 'Thường' | 'Khó';
  unlocked: boolean;
}
