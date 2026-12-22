import { GAME_ASSETS } from '../game/assetManifest';

export type AiHudButtonId = 'play' | 'team' | 'upgrade' | 'summon' | 'shop' | 'quest';

export interface AiHudButton {
  id: AiHudButtonId;
  label: string;
  src: string;
  filename: string;
  variant: 'shield' | 'medallion';
}

/**
 * Curated horizontal Winter Tower Defense HUD button strip.
 * Uses compact external WebP sprites (/public/assets/game/hud/) — zero base64 data bloat,
 * zero currencies, zero profile/name text.
 */
export const AI_HUD_BUTTONS: readonly AiHudButton[] = [
  {
    id: 'play',
    label: 'Bắt đầu',
    src: GAME_ASSETS.hud.play,
    filename: 'nut-bat-dau.webp',
    variant: 'shield',
  },
  {
    id: 'team',
    label: 'Đội hình',
    src: GAME_ASSETS.hud.team,
    filename: 'nut-doi-hinh.webp',
    variant: 'medallion',
  },
  {
    id: 'upgrade',
    label: 'Nâng cấp',
    src: GAME_ASSETS.hud.upgrade,
    filename: 'nut-nang-cap.webp',
    variant: 'medallion',
  },
  {
    id: 'summon',
    label: 'Triệu hồi',
    src: GAME_ASSETS.hud.summon,
    filename: 'nut-trieu-hoi.webp',
    variant: 'medallion',
  },
  {
    id: 'shop',
    label: 'Cửa hàng',
    src: GAME_ASSETS.hud.shop,
    filename: 'nut-cua-hang.webp',
    variant: 'medallion',
  },
  {
    id: 'quest',
    label: 'Nhiệm vụ',
    src: GAME_ASSETS.hud.quest,
    filename: 'nut-nhiem-vu.webp',
    variant: 'medallion',
  },
] as const;

export function getHorizontalHudOrder(buttons: readonly AiHudButton[] = AI_HUD_BUTTONS): AiHudButton[] {
  const shield = buttons.filter((b) => b.variant === 'shield');
  const medallions = buttons.filter((b) => b.variant === 'medallion');
  return [...shield, ...medallions];
}
