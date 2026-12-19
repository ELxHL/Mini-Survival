import { TOOL_TIER_MAP, type AssetId, type ToolTier } from '../game/catalog';
import { BlockIcon } from './BlockIcons';
import { isBlockId } from '../game/blocks';

/**
 * Crisp custom hand-crafted SVG icons for the 15 newer blocks, 8 characters,
 * 4 dynamically tier-tinted tools, and 5 items (delegating the original 9 blocks to BlockIcon).
 */
export function AssetIcon({
  id,
  toolTier = 'diamond',
  className = 'w-8 h-8',
}: {
  id: AssetId;
  toolTier?: ToolTier;
  className?: string;
}) {
  const tier = TOOL_TIER_MAP[toolTier];

  switch (id) {
    case 'sand':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path d="M18 3.2 31.2 10.6v14.8L18 32.8 4.8 25.4V10.6Z" fill="#141814" stroke="#141814" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M5.6 11.4 18 18.2v13.6L5.6 24.9Z" fill="#d9be82" />
          <path d="M30.4 11.4 18 18.2v13.6l12.4-6.9Z" fill="#bfa266" />
          <path d="M18 4.2 30.4 11.4 18 18.2 5.6 11.4Z" fill="#edd8a4" />
          <path d="M9.5 11.6c3 1.4 6-1.2 9 0s5.5 1 8-.6" fill="none" stroke="#c8ab6c" strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="11" cy="22" r="1" fill="#a6894d" />
          <circle cx="24" cy="24" r="1" fill="#9a7d44" />
        </svg>
      );

    case 'snow':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path d="M18 3.2 31.2 10.6v14.8L18 32.8 4.8 25.4V10.6Z" fill="#141814" stroke="#141814" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M5.6 11.4 18 18.2v13.6L5.6 24.9Z" fill="#6b5142" />
          <path d="M30.4 11.4 18 18.2v13.6l12.4-6.9Z" fill="#4f3c31" />
          <path d="M5.6 11.4 18 18.2v4.3c-1.8-.5-2.6 1-4.2.2-1.8-.8-2.6-2-4.2-1.2-1.4.7-2.6-.8-4-1.2Z" fill="#dceaf7" />
          <path d="M30.4 11.4 18 18.2v4.3c1.8-.5 2.6 1 4.2.2 1.8-.8 2.6-2 4.2-1.2 1.4.7 2.6-.8 4-1.2Z" fill="#bed4e8" />
          <path d="M18 4.2 30.4 11.4 18 18.2 5.6 11.4Z" fill="#f4f9ff" />
        </svg>
      );

    case 'diamond_ore':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path d="M18 3.2 31.2 10.6v14.8L18 32.8 4.8 25.4V10.6Z" fill="#141814" stroke="#141814" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M5.6 11.4 18 18.2v13.6L5.6 24.9Z" fill="#454c56" />
          <path d="M30.4 11.4 18 18.2v13.6l12.4-6.9Z" fill="#2f353d" />
          <path d="M18 4.2 30.4 11.4 18 18.2 5.6 11.4Z" fill="#5c6572" />
          <polygon points="10,16.5 14.2,18 14,22 10,21.5 8.8,18.8" fill="#3de0f2" />
          <polygon points="10,16.5 14.2,18 11.8,19.4" fill="#c2f9ff" />
          <polygon points="22.4,20 26.8,18.2 27.6,22.4 23.6,24.2" fill="#29c6da" />
          <polygon points="16.5,8.6 21,9.6 19.6,13 15.2,12" fill="#54eaf7" />
        </svg>
      );

    case 'crafting_table':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path d="M18 3.2 31.2 10.6v14.8L18 32.8 4.8 25.4V10.6Z" fill="#141814" stroke="#141814" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M5.6 11.4 18 18.2v13.6L5.6 24.9Z" fill="#a8703d" />
          <path d="M30.4 11.4 18 18.2v13.6l12.4-6.9Z" fill="#825329" />
          <path d="M18 4.2 30.4 11.4 18 18.2 5.6 11.4Z" fill="#633c1e" />
          <path d="M18 5.8 27.6 11.4 18 16.6 8.4 11.4Z" fill="#d9a66c" />
          <path d="M11.6 9.6l9.6 5.2M14.8 7.7l9.6 5.2M11.6 13.2l9.6-5.2M14.8 15l9.6-5.2" stroke="#4a2b13" strokeWidth="1" />
          <rect x="8.5" y="17" width="2.2" height="7" rx="0.5" fill="#c0c8d0" />
          <rect x="13" y="18.5" width="3.2" height="2" rx="0.4" fill="#505860" />
          <rect x="14.1" y="20.2" width="1.2" height="5.5" fill="#5c3a1d" />
        </svg>
      );

    case 'furnace':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path d="M18 3.2 31.2 10.6v14.8L18 32.8 4.8 25.4V10.6Z" fill="#141814" stroke="#141814" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M5.6 11.4 18 18.2v13.6L5.6 24.9Z" fill="#8d9399" />
          <path d="M30.4 11.4 18 18.2v13.6l12.4-6.9Z" fill="#6b7178" />
          <path d="M18 4.2 30.4 11.4 18 18.2 5.6 11.4Z" fill="#aeb4b9" />
          <path d="M18 7.6 24.2 11.2 18 14.8 11.8 11.2Z" fill="#2b3036" />
          <path d="M8.4 18.4 15.2 22v5.4l-6.8-3.7Z" fill="#1c1816" />
          <path d="M9 21.8 14.6 24.8v2.2L9 24Z" fill="#ff7b24" />
          <path d="M9.8 22.8 13.8 25v1.2L9.8 24Z" fill="#ffd266" />
        </svg>
      );

    case 'chest':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path d="M18 4 30.5 11v14L18 32 5.5 25V11Z" fill="#141814" stroke="#141814" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M6.4 11.8 18 18.2v12.8L6.4 24.4Z" fill="#b87838" />
          <path d="M29.6 11.8 18 18.2v12.8l11.6-6.6Z" fill="#8f5a26" />
          <path d="M18 5 29.6 11.8 18 18.2 6.4 11.8Z" fill="#d49550" />
          <path d="M6.4 16.4 18 22.8 29.6 16.4" fill="none" stroke="#2f353b" strokeWidth="2.2" />
          <path d="M10.8 17.6 13.8 19.3v4l-3-1.7Z" fill="#f5c443" stroke="#614210" strokeWidth="0.7" />
        </svg>
      );

    case 'cobblestone':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path d="M18 3.2 31.2 10.6v14.8L18 32.8 4.8 25.4V10.6Z" fill="#141814" stroke="#141814" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M5.6 11.4 18 18.2v13.6L5.6 24.9Z" fill="#6b7178" />
          <path d="M30.4 11.4 18 18.2v13.6l12.4-6.9Z" fill="#4f555c" />
          <path d="M18 4.2 30.4 11.4 18 18.2 5.6 11.4Z" fill="#92989e" />
          <ellipse cx="10.2" cy="18.2" rx="3" ry="2.2" fill="#8e949a" stroke="#2d3238" strokeWidth="1" />
          <ellipse cx="14.5" cy="23.2" rx="2.6" ry="2.4" fill="#7d848a" stroke="#2d3238" strokeWidth="1" />
          <ellipse cx="9.2" cy="23.5" rx="2.4" ry="2" fill="#989ea3" stroke="#2d3238" strokeWidth="1" />
          <ellipse cx="22.8" cy="21" rx="3.2" ry="2.3" fill="#6b7178" stroke="#262a2e" strokeWidth="1" />
          <ellipse cx="26.5" cy="16.8" rx="2.4" ry="1.9" fill="#787e85" stroke="#262a2e" strokeWidth="1" />
          <ellipse cx="17.8" cy="10.6" rx="4.2" ry="2.3" fill="#a8aeb3" stroke="#393f45" strokeWidth="1" />
        </svg>
      );

    case 'coal_ore':
    case 'iron_ore':
    case 'emerald_ore': {
      const darkHost = id === 'emerald_ore';
      const c1 = id === 'coal_ore' ? '#202429' : id === 'iron_ore' ? '#d9b191' : '#22d66e';
      const c2 = id === 'coal_ore' ? '#474e57' : id === 'iron_ore' ? '#f2d4ba' : '#a8ffcb';
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path d="M18 3.2 31.2 10.6v14.8L18 32.8 4.8 25.4V10.6Z" fill="#141814" stroke="#141814" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M5.6 11.4 18 18.2v13.6L5.6 24.9Z" fill={darkHost ? '#454c56' : '#858b92'} />
          <path d="M30.4 11.4 18 18.2v13.6l12.4-6.9Z" fill={darkHost ? '#2f353d' : '#656b72'} />
          <path d="M18 4.2 30.4 11.4 18 18.2 5.6 11.4Z" fill={darkHost ? '#5c6572' : '#a6acb2'} />
          <polygon points="9.8,17 14,18.4 13.8,22.4 9.6,21.6 8.6,19.2" fill={c1} />
          <polygon points="9.8,17 14,18.4 11.6,19.6" fill={c2} />
          <polygon points="22.2,20.2 26.8,18.4 27.4,22.6 23.4,24.4" fill={c1} />
          <polygon points="16.2,8.8 20.8,9.8 19.4,13.2 15,12.2" fill={c1} />
          <polygon points="16.2,8.8 20.8,9.8 18.2,10.8" fill={c2} />
        </svg>
      );
    }

    case 'birch_log':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path d="M18 3.2 31.2 10.6v14.8L18 32.8 4.8 25.4V10.6Z" fill="#141814" stroke="#141814" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M5.6 11.4 18 18.2v13.6L5.6 24.9Z" fill="#f0ece3" />
          <path d="M30.4 11.4 18 18.2v13.6l12.4-6.9Z" fill="#d9d3c6" />
          <path d="M18 4.2 30.4 11.4 18 18.2 5.6 11.4Z" fill="#f5f1e8" />
          <ellipse cx="18" cy="11.2" rx="7.6" ry="4.2" fill="#e6d6b3" stroke="#b89f72" strokeWidth="1" />
          <ellipse cx="18" cy="11.2" rx="3.8" ry="2.1" fill="none" stroke="#c4aa7c" strokeWidth="0.9" />
          <path d="M7.5 16.5l5.2 2.8M11 22.8l4.8 2.6M7.2 23l3 1.6M20.5 21.8l5.5-3M23.5 16.8l4.5-2.5M21 26.2l4-2.2" stroke="#2d2b28" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );

    case 'brick':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path d="M18 3.2 31.2 10.6v14.8L18 32.8 4.8 25.4V10.6Z" fill="#141814" stroke="#141814" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M5.6 11.4 18 18.2v13.6L5.6 24.9Z" fill="#c2523f" />
          <path d="M30.4 11.4 18 18.2v13.6l12.4-6.9Z" fill="#943b2c" />
          <path d="M18 4.2 30.4 11.4 18 18.2 5.6 11.4Z" fill="#d96752" />
          <path d="M5.6 16 18 22.8 30.4 16M5.6 20.5 18 27.3 30.4 20.5M11.8 14.8v4.5M9 22.3v4.5M14.8 21v4.5M24.2 14.8v4.5M21.2 21v4.5M27 22.3v4.5" stroke="#d8cfc0" strokeWidth="1.2" />
        </svg>
      );

    case 'bookshelf':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path d="M18 3.2 31.2 10.6v14.8L18 32.8 4.8 25.4V10.6Z" fill="#141814" stroke="#141814" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M5.6 11.4 18 18.2v13.6L5.6 24.9Z" fill="#a8703d" />
          <path d="M30.4 11.4 18 18.2v13.6l12.4-6.9Z" fill="#825329" />
          <path d="M18 4.2 30.4 11.4 18 18.2 5.6 11.4Z" fill="#c9935c" />
          <path d="M7.2 14 16.4 19v4.2L7.2 18.2Z" fill="#1c120c" />
          <path d="M7.2 20 16.4 25v4.2L7.2 24.2Z" fill="#1c120c" />
          <path d="M8.5 14.8v3.8M11 16.2v3.8M13.6 17.6v3.8M15.4 18.6v3.8" strokeWidth="2.1" stroke="#d95348" />
          <path d="M11 16.2v3.8" strokeWidth="2.1" stroke="#4e8bc4" />
          <path d="M13.6 17.6v3.8" strokeWidth="2.1" stroke="#4fa367" />
          <path d="M8.5 20.8v3.8" strokeWidth="2.1" stroke="#e3b14d" />
          <path d="M11.2 22.3v3.8" strokeWidth="2.1" stroke="#9e62ab" />
          <path d="M14 23.8v3.8" strokeWidth="2.1" stroke="#52aba8" />
          <path d="M19.6 19 28.8 14v4.2l-9.2 5Z" fill="#1c120c" />
          <path d="M19.6 25 28.8 20v4.2l-9.2 5Z" fill="#1c120c" />
          <path d="M21.4 18.2v3.8" strokeWidth="2.1" stroke="#4fa367" />
          <path d="M24.2 16.6v3.8" strokeWidth="2.1" stroke="#d95348" />
          <path d="M27 15.1v3.8" strokeWidth="2.1" stroke="#e3b14d" />
        </svg>
      );

    case 'pumpkin':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path d="M18 3.2 31.2 10.6v14.8L18 32.8 4.8 25.4V10.6Z" fill="#141814" stroke="#141814" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M5.6 11.4 18 18.2v13.6L5.6 24.9Z" fill="#e0741c" />
          <path d="M30.4 11.4 18 18.2v13.6l12.4-6.9Z" fill="#b85912" />
          <path d="M18 4.2 30.4 11.4 18 18.2 5.6 11.4Z" fill="#f28c28" />
          <rect x="16.4" y="5.8" width="3.2" height="5.2" rx="1.2" transform="rotate(-12 18 8.4)" fill="#4c6e2f" stroke="#141814" strokeWidth="1" />
          <polygon points="8.4,19 10.4,17.2 11.2,20.4" fill="#ffe484" />
          <polygon points="12.8,21.4 14.8,19.6 15.6,22.8" fill="#ffe484" />
          <path d="M8.6 22.8 15.2 26.4v1.8L8.6 24.6Z" fill="#ffd152" />
        </svg>
      );

    case 'tnt':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path d="M18 3.2 31.2 10.6v14.8L18 32.8 4.8 25.4V10.6Z" fill="#141814" stroke="#141814" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M5.6 11.4 18 18.2v13.6L5.6 24.9Z" fill="#de352a" />
          <path d="M30.4 11.4 18 18.2v13.6l12.4-6.9Z" fill="#b0231a" />
          <path d="M18 4.2 30.4 11.4 18 18.2 5.6 11.4Z" fill="#e8493c" />
          <path d="M5.6 16.2 18 23v4.4L5.6 20.6Z" fill="#f5f0e6" />
          <path d="M30.4 16.2 18 23v4.4l12.4-6.8Z" fill="#ddd5c5" />
          <path d="M7.6 19.2 16 23.8" stroke="#181818" strokeWidth="1.8" strokeDasharray="2 1.2" />
          <circle cx="18" cy="10.8" r="2.2" fill="#222" />
          <circle cx="20.4" cy="7.6" r="1.6" fill="#ff9d2e" />
        </svg>
      );

    case 'player':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <rect x="11" y="19.5" width="14" height="11.5" rx="3" fill="#257d94" stroke="#141814" strokeWidth="1.8" />
          <rect x="11" y="26.5" width="14" height="2.4" fill="#52321d" />
          <rect x="16" y="26" width="4" height="3.2" rx="0.6" fill="#f5c443" />
          <rect x="11.2" y="18" width="13.6" height="3.4" rx="1.6" fill="#c24034" stroke="#141814" strokeWidth="1.2" />
          <rect x="11.6" y="7.8" width="12.8" height="11.2" rx="3.2" fill="#f0c29e" stroke="#141814" strokeWidth="1.8" />
          <path d="M11 11.4c0-2.6 1.8-4.4 4.2-4.4h5.6c2.4 0 4.2 1.8 4.2 4.4v1.8l-3.2-1.2-3.8 1.5-3.4-1.5-3.6 1.2Z" fill="#462b1a" stroke="#141814" strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx="15.2" cy="14.6" r="1.5" fill="#fff" />
          <circle cx="20.8" cy="14.6" r="1.5" fill="#fff" />
          <circle cx="15.4" cy="14.6" r="0.95" fill="#2d88bf" />
          <circle cx="20.6" cy="14.6" r="0.95" fill="#2d88bf" />
          <path d="M27 25 30 16" stroke="#cfd6de" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M25.2 22.8 29.4 24.2" stroke="#f5c443" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'villager':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <rect x="10.5" y="19.5" width="15" height="11.8" rx="3" fill="#734a2e" stroke="#141814" strokeWidth="1.8" />
          <rect x="14.2" y="21" width="7.6" height="9.6" rx="1.4" fill="#d9c7a7" />
          <rect x="11.8" y="10.5" width="12.4" height="10.8" rx="3.2" fill="#f0c29e" stroke="#141814" strokeWidth="1.8" />
          <circle cx="15.2" cy="15.6" r="1.4" fill="#fff" />
          <circle cx="20.8" cy="15.6" r="1.4" fill="#fff" />
          <circle cx="15.4" cy="15.6" r="0.9" fill="#3b8f56" />
          <circle cx="20.6" cy="15.6" r="0.9" fill="#3b8f56" />
          <rect x="16.9" y="16.4" width="2.2" height="2.8" rx="1.1" fill="#e0a47b" />
          <ellipse cx="18" cy="10.8" rx="12.5" ry="3.2" fill="#e6c46e" stroke="#141814" strokeWidth="1.5" />
          <rect x="12.4" y="5.4" width="11.2" height="5.4" rx="2.2" fill="#e6c46e" stroke="#141814" strokeWidth="1.5" />
          <rect x="12.4" y="8.8" width="11.2" height="1.9" fill="#b03a2e" />
        </svg>
      );

    case 'sheep':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <rect x="11" y="25.5" width="3.4" height="5.5" rx="1" fill="#2d241e" />
          <rect x="21.6" y="25.5" width="3.4" height="5.5" rx="1" fill="#2d241e" />
          <circle cx="11" cy="17" r="6" fill="#f6f2e8" stroke="#141814" strokeWidth="1.6" />
          <circle cx="25" cy="17" r="6" fill="#f6f2e8" stroke="#141814" strokeWidth="1.6" />
          <circle cx="18" cy="13.5" r="7" fill="#f6f2e8" stroke="#141814" strokeWidth="1.6" />
          <rect x="8.5" y="13.5" width="19" height="13.5" rx="6" fill="#f6f2e8" />
          <rect x="11.8" y="14.5" width="12.4" height="10.5" rx="3.8" fill="#4f3d33" stroke="#141814" strokeWidth="1.5" />
          <circle cx="18" cy="13" r="4.5" fill="#f6f2e8" />
          <circle cx="15.2" cy="19" r="1.5" fill="#fff" />
          <circle cx="20.8" cy="19" r="1.5" fill="#fff" />
          <circle cx="15.3" cy="19" r="0.85" fill="#14171c" />
          <circle cx="20.7" cy="19" r="0.85" fill="#14171c" />
        </svg>
      );

    case 'pig':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <rect x="8.5" y="10.5" width="19" height="17.5" rx="7" fill="#f2a0ad" stroke="#141814" strokeWidth="1.9" />
          <rect x="7" y="9" width="5.5" height="6" rx="2.4" transform="rotate(-18 9.7 12)" fill="#e37f91" stroke="#141814" strokeWidth="1.4" />
          <rect x="23.5" y="9" width="5.5" height="6" rx="2.4" transform="rotate(18 26.2 12)" fill="#e37f91" stroke="#141814" strokeWidth="1.4" />
          <rect x="12.4" y="18.2" width="11.2" height="6.8" rx="3.2" fill="#e37f91" stroke="#141814" strokeWidth="1.3" />
          <circle cx="15.6" cy="21.6" r="1.2" fill="#4a2920" />
          <circle cx="20.4" cy="21.6" r="1.2" fill="#4a2920" />
          <circle cx="13.8" cy="15.4" r="1.5" fill="#fff" />
          <circle cx="22.2" cy="15.4" r="1.5" fill="#fff" />
          <circle cx="14" cy="15.4" r="0.9" fill="#14171c" />
          <circle cx="22" cy="15.4" r="0.9" fill="#14171c" />
        </svg>
      );

    case 'cow':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path d="M10 10.5 7 6.5l4.2 1.8Z" fill="#d9ccb2" stroke="#141814" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M26 10.5 29 6.5l-4.2 1.8Z" fill="#d9ccb2" stroke="#141814" strokeWidth="1.3" strokeLinejoin="round" />
          <rect x="9.2" y="10" width="17.6" height="17.5" rx="5.5" fill="#f2ece1" stroke="#141814" strokeWidth="1.9" />
          <rect x="9.8" y="10.6" width="8" height="9" rx="3.4" fill="#452f22" />
          <rect x="10.5" y="19.5" width="15" height="8.2" rx="3.8" fill="#e6b5ab" stroke="#141814" strokeWidth="1.4" />
          <circle cx="14.8" cy="23.5" r="1.2" fill="#4a2920" />
          <circle cx="21.2" cy="23.5" r="1.2" fill="#4a2920" />
          <circle cx="14.2" cy="15.4" r="1.5" fill="#fff" />
          <circle cx="21.8" cy="15.4" r="1.5" fill="#fff" />
          <circle cx="14.3" cy="15.4" r="0.9" fill="#14171c" />
          <circle cx="21.7" cy="15.4" r="0.9" fill="#14171c" />
        </svg>
      );

    case 'zombie':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <rect x="11" y="20" width="14" height="11" rx="2.6" fill="#2e6661" stroke="#141814" strokeWidth="1.8" />
          <rect x="11.2" y="8" width="13.6" height="12.5" rx="3" fill="#62964f" stroke="#141814" strokeWidth="1.8" />
          <path d="M11.2 11c0-2 1.4-3 3.4-3h6.8c2 0 3.4 1 3.4 3v1H11.2Z" fill="#253021" />
          <rect x="13.2" y="13.2" width="3.8" height="2.8" rx="0.8" fill="#17181b" />
          <rect x="19" y="13.2" width="3.8" height="2.8" rx="0.8" fill="#17181b" />
          <circle cx="15.1" cy="14.6" r="0.95" fill="#ffd15c" />
          <circle cx="20.9" cy="14.6" r="0.95" fill="#ffd15c" />
          <rect x="15" y="17.5" width="6" height="1.8" rx="0.6" fill="#17181b" />
        </svg>
      );

    case 'skeleton':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <rect x="12" y="22.5" width="12" height="7" rx="2" fill="#e6dfd1" stroke="#141814" strokeWidth="1.6" />
          <rect x="9.8" y="8" width="16.4" height="14.5" rx="5" fill="#e6dfd1" stroke="#141814" strokeWidth="1.9" />
          <rect x="12.4" y="13.4" width="4.2" height="3.8" rx="1.2" fill="#17181b" />
          <rect x="19.4" y="13.4" width="4.2" height="3.8" rx="1.2" fill="#17181b" />
          <circle cx="14.5" cy="15.3" r="0.75" fill="#9eeeff" />
          <circle cx="21.5" cy="15.3" r="0.75" fill="#9eeeff" />
          <polygon points="18,17.8 19.3,20.2 16.7,20.2" fill="#17181b" />
          <path d="M15 24.5v3.5M18 24.5v3.5M21 24.5v3.5" stroke="#17181b" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    case 'slime':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <rect x="6.5" y="7.5" width="23" height="22" rx="6" fill="#52d650" stroke="#141814" strokeWidth="2" />
          <rect x="11.5" y="12.5" width="13" height="12" rx="3.4" fill="#2d9c32" />
          <circle cx="13.6" cy="16.2" r="2.1" fill="#14171c" />
          <circle cx="22.4" cy="16.2" r="2.1" fill="#14171c" />
          <circle cx="13" cy="15.4" r="0.75" fill="#ffffff" />
          <circle cx="21.8" cy="15.4" r="0.75" fill="#ffffff" />
          <rect x="16.2" y="21.2" width="3.6" height="2" rx="0.9" fill="#14171c" />
          <circle cx="10.8" cy="11.2" r="1.4" fill="#b9ffad" opacity="0.8" />
        </svg>
      );

    case 'pickaxe':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path d="M9 28 24 13" stroke="#141814" strokeWidth="6.2" strokeLinecap="round" />
          <path d="M9 28 24 13" stroke="#8c5a32" strokeWidth="3.6" strokeLinecap="round" />
          <path d="M9 28 13.5 23.5" stroke="#52321d" strokeWidth="4" strokeLinecap="round" />
          <path d="M11 10.2c6.2-4.8 15.8-2.4 18.6 6.2l-4.4 2c-2-4.6-6.8-6-11.2-3.8Z" fill={tier.bladeHex} stroke="#141814" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M12.5 9.8c5.6-3.8 13.4-1.8 16 5.4" fill="none" stroke={tier.edgeHex} strokeWidth="1.3" strokeLinecap="round" />
          <circle cx="22.8" cy="13.8" r="2.6" fill={tier.hiltHex} stroke="#141814" strokeWidth="1.2" />
        </svg>
      );

    case 'axe':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path d="M10 28.5 23 11.5" stroke="#141814" strokeWidth="6.2" strokeLinecap="round" />
          <path d="M10 28.5 23 11.5" stroke="#8c5a32" strokeWidth="3.6" strokeLinecap="round" />
          <path d="M10 28.5 14 23.2" stroke="#52321d" strokeWidth="4" strokeLinecap="round" />
          <path d="M19 11.2 28.4 9.6c2.6 5.2 1.4 10.8-3.4 14l-6.6-4.8Z" fill={tier.bladeHex} stroke="#141814" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M27.6 10.8c2 4.4 1 9.2-2.6 11.8" fill="none" stroke={tier.edgeHex} strokeWidth="1.5" strokeLinecap="round" />
          <rect x="18.6" y="12.2" width="4.8" height="4.8" rx="1.2" fill={tier.hiltHex} stroke="#141814" strokeWidth="1.1" />
        </svg>
      );

    case 'sword':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path d="M9 27 14 22" stroke="#141814" strokeWidth="5.8" strokeLinecap="round" />
          <path d="M9 27 14 22" stroke="#52321d" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M10.2 18.2 17.8 25.8" stroke="#141814" strokeWidth="5.4" strokeLinecap="round" />
          <path d="M10.2 18.2 17.8 25.8" stroke={tier.hiltHex} strokeWidth="3" strokeLinecap="round" />
          <polygon points="15.5,17 26.5,6.2 29.8,6.2 29.8,9.5 19,20.5" fill={tier.bladeHex} stroke="#141814" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M17.8 18.2 28.4 7.6" stroke={tier.edgeHex} strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="8" cy="28" r="2.4" fill={tier.hiltHex} stroke="#141814" strokeWidth="1.2" />
        </svg>
      );

    case 'shovel':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path d="M10 27 22 15" stroke="#141814" strokeWidth="5.6" strokeLinecap="round" />
          <path d="M10 27 22 15" stroke="#8c5a32" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M7.5 24.5 12.5 29.5" stroke="#52321d" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M19.6 12.4 25.4 6.6c3.2 1.4 4.8 4.2 3.8 7.4L23.4 16.4Z" fill={tier.bladeHex} stroke="#141814" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M25.6 7.8c2.2 1.2 3.2 3.2 2.6 5.4" fill="none" stroke={tier.edgeHex} strokeWidth="1.3" strokeLinecap="round" />
          <circle cx="21.4" cy="14.6" r="1.9" fill={tier.hiltHex} />
        </svg>
      );

    case 'torch':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <rect x="14.5" y="16" width="7" height="15" rx="1.8" fill="#8c5a32" stroke="#141814" strokeWidth="1.8" />
          <rect x="14" y="14.5" width="8" height="3.2" rx="0.8" fill="#3a4046" />
          <path d="M18 4.5c4.5 4.2 6 8.2 3.8 11.2h-7.6C12 12.7 13.5 8.7 18 4.5Z" fill="#ff7b1a" stroke="#141814" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M18 9c2.2 2.2 3 4.5 1.8 6.4h-3.6C15 13.5 15.8 11.2 18 9Z" fill="#ffe985" />
        </svg>
      );

    case 'apple':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path d="M18 11V7" stroke="#6e4422" strokeWidth="2.4" strokeLinecap="round" />
          <ellipse cx="22.5" cy="9.2" rx="4.2" ry="2.2" transform="rotate(-24 22.5 9.2)" fill="#62b044" stroke="#141814" strokeWidth="1.2" />
          <circle cx="18" cy="21" r="10.2" fill="#d9342b" stroke="#141814" strokeWidth="2" />
          <ellipse cx="14.2" cy="17.2" rx="2.4" ry="3.8" transform="rotate(24 14.2 17.2)" fill="#ff8f85" opacity="0.65" />
        </svg>
      );

    case 'potion':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <rect x="14.8" y="5.5" width="6.4" height="5" rx="1.4" fill="#b08254" stroke="#141814" strokeWidth="1.5" />
          <rect x="13.8" y="9.8" width="8.4" height="3.2" rx="1" fill="#5e4b3c" />
          <circle cx="18" cy="22" r="9.4" fill="#a8e2f5" stroke="#141814" strokeWidth="1.8" />
          <path d="M10.4 22.5a7.6 7.6 0 0 0 15.2 0Z" fill="#e62958" />
          <circle cx="15" cy="25" r="1.4" fill="#ff8aa8" />
        </svg>
      );

    case 'compass':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="7.5" r="2.6" fill="none" stroke="#f5c443" strokeWidth="2.2" />
          <circle cx="18" cy="20" r="10.6" fill="#d9a441" stroke="#141814" strokeWidth="2" />
          <circle cx="18" cy="20" r="7.8" fill="#f4ecd8" />
          <polygon points="18,13.5 20.4,20 15.6,20" fill="#d62d26" />
          <polygon points="18,26.5 20.4,20 15.6,20" fill="#464d55" />
          <circle cx="18" cy="20" r="1.4" fill="#141814" />
        </svg>
      );

    case 'bread':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <rect x="5" y="13" width="26" height="12.5" rx="6.2" fill="#c98236" stroke="#141814" strokeWidth="2" />
          <path d="M11 16 14 21M17 15.5 20 20.5M23 16 26 21" stroke="#f0d5a4" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'bed':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path d="M4.5 20.5 18 13l13.5 7.5v5.8L18 33.2 4.5 26.3Z" fill="#141814" stroke="#141814" strokeWidth="2" strokeLinejoin="round" />
          <path d="M5.4 20.8 18 27.6v4.6L5.4 25.6Z" fill="#9c6638" />
          <path d="M30.6 20.8 18 27.6v4.6l12.6-6.6Z" fill="#754925" />
          <path d="M5.4 17.6 18 24.4v3.4L5.4 21Z" fill="#d9423a" />
          <path d="M30.6 17.6 18 24.4v3.4l12.6-6.8Z" fill="#b33029" />
          <path d="M18 11 30.6 17.6 18 24.4 5.4 17.6Z" fill="#e65149" />
          <path d="M18 11 26.2 15.3 20.4 18.4 12.2 14.1Z" fill="#f7f4ec" stroke="#d4cec0" strokeWidth="0.9" />
          <rect x="6" y="25.8" width="2.8" height="4.8" fill="#5e3a1c" />
          <rect x="27.2" y="25.8" width="2.8" height="4.8" fill="#4a2c14" />
        </svg>
      );

    default:
      return isBlockId(id) ? <BlockIcon id={id} className={className} /> : null;
  }
}
