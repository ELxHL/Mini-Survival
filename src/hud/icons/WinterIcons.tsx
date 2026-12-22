import type { HudButtonId } from '../types';

interface IconProps {
  className?: string;
}

/** Crisp beveled gold coin resource icon */
export function GoldCoinIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <circle cx="18" cy="18" r="15.5" fill="#d97706" stroke="#182235" strokeWidth="2.8" />
      <circle cx="18" cy="17.5" r="12" fill="#facc15" />
      <circle cx="18" cy="17.5" r="8.5" fill="none" stroke="#b45309" strokeWidth="2" />
      <path d="M18 11.5 L20.2 16 L25 16.6 L21.4 19.7 L22.4 24.4 L18 22 L13.6 24.4 L14.6 19.7 L11 16.6 L15.8 16 Z" fill="#fef08a" stroke="#92400e" strokeWidth="1" strokeLinejoin="round" />
      <path d="M9.5 11.5 C12 7.8 16.5 6.8 20.5 7.6" fill="none" stroke="#fffbeb" strokeWidth="2.1" strokeLinecap="round" opacity="0.85" />
    </svg>
  );
}

/** Crisp ice-faceted diamond gem resource icon */
export function FrostGemIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <polygon points="18,3 31,13 18,33 5,13" fill="#0ea5e9" stroke="#182235" strokeWidth="2.8" strokeLinejoin="round" />
      <polygon points="18,3 25,13 18,13" fill="#bae6fd" />
      <polygon points="18,3 11,13 5,13" fill="#38bdf8" />
      <polygon points="11,13 25,13 18,33" fill="#7dd3fc" opacity="0.7" />
      <polygon points="18,13 31,13 18,33" fill="#0284c7" opacity="0.65" />
      <line x1="12" y1="13" x2="24" y2="13" stroke="#f0f9ff" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/** Crisp crimson-amber energy flame/crystal icon */
export function EnergyBoltIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <path
        d="M21 3 L8 20 H17 L15 33 L28 16 H19 Z"
        fill="#f97316"
        stroke="#182235"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <path d="M19.8 7.5 L12 18 H18 L17.1 26 L24 17 H18.4 Z" fill="#fde047" />
    </svg>
  );
}

/** Reusable winter snow-cap crest overlaid cleanly on circular dock buttons */
export function SnowCapOverlay({
  className = 'w-full',
  width,
  height,
}: {
  className?: string;
  width?: number;
  height?: number;
}) {
  return (
    <svg
      viewBox="0 0 100 32"
      width={width}
      height={height}
      className={className}
      aria-hidden="true"
    >
      <path
        d="M12 22 C11 12 24 4 38 6 C46 1 60 2 67 8 C79 6 90 13 88 22 C83 18 76 23 70 20 C62 26 52 19 44 23 C36 28 28 19 21 22 C17 24 14 23 12 22 Z"
        fill="#f4f9fd"
        stroke="#172438"
        strokeWidth="3.6"
        strokeLinejoin="round"
      />
      <path
        d="M20 15 C26 10 35 9 43 11 C49 7 58 8 64 12"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M24 20 C31 23 39 18 47 20 C56 22 65 17 75 20"
        fill="none"
        stroke="#bfdbfe"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export const START_SHIELD_VIEWBOX = { width: 264, height: 218 } as const;

/** Shared inner artwork for the heroic gold & sapphire Shield with crossed swords */
export function StartShieldArtwork({ label = 'Bắt đầu' }: { label?: string }) {
  const parts = label.trim().split(/\s+/);
  const topWord = parts.length > 1 ? parts.slice(0, -1).join(' ') : label;
  const bottomWord = parts.length > 1 ? parts[parts.length - 1] : '';

  return (
    <>
      <defs>
        <linearGradient id="ws-shield-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="52%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id="ws-shield-core" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3b82f6" />
          <stop offset="55%" stopColor="#1d4ed8" />
          <stop offset="100%" stopColor="#1e3a8a" />
        </linearGradient>
        <linearGradient id="ws-blade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="55%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
      </defs>

      {/* Soft grounded drop shadow */}
      <ellipse cx="132" cy="196" rx="64" ry="11" fill="#172554" opacity="0.28" />

      {/* Left-up Crossed Sword (blade bursts out upper-left, hilt & pommel out lower-right) */}
      <g transform="translate(132 108) rotate(-46)">
        <path
          d="M-8.5 -98 L0 -122 L8.5 -98 L8.5 68 L-8.5 68 Z"
          fill="url(#ws-blade)"
          stroke="#152236"
          strokeWidth="4.4"
          strokeLinejoin="round"
        />
        <line x1="0" y1="-108" x2="0" y2="54" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" opacity="0.78" />
        <rect x="-25" y="66" width="50" height="12" rx="4" fill="#d97706" stroke="#152236" strokeWidth="4.2" />
        <rect x="-7" y="78" width="14" height="26" rx="3" fill="#7c2d12" stroke="#152236" strokeWidth="3.8" />
        <circle cx="0" cy="108" r="8.5" fill="#fbbf24" stroke="#152236" strokeWidth="3.8" />
      </g>

      {/* Right-up Crossed Sword (blade bursts out upper-right, hilt & pommel out lower-left) */}
      <g transform="translate(132 108) rotate(46)">
        <path
          d="M-8.5 -98 L0 -122 L8.5 -98 L8.5 68 L-8.5 68 Z"
          fill="url(#ws-blade)"
          stroke="#152236"
          strokeWidth="4.4"
          strokeLinejoin="round"
        />
        <line x1="0" y1="-108" x2="0" y2="54" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" opacity="0.78" />
        <rect x="-25" y="66" width="50" height="12" rx="4" fill="#d97706" stroke="#152236" strokeWidth="4.2" />
        <rect x="-7" y="78" width="14" height="26" rx="3" fill="#7c2d12" stroke="#152236" strokeWidth="3.8" />
        <circle cx="0" cy="108" r="8.5" fill="#fbbf24" stroke="#152236" strokeWidth="3.8" />
      </g>

      {/* Outer Gold Shield Rim */}
      <path
        d="M132 30 L194 46 L188 116 C184 148 160 170 132 182 C104 170 80 148 76 116 L70 46 Z"
        fill="url(#ws-shield-gold)"
        stroke="#152236"
        strokeWidth="6"
        strokeLinejoin="round"
      />

      {/* Inner Sapphire Frost Core */}
      <path
        d="M132 43 L181 56 L176 114 C172 140 154 157 132 168 C110 157 92 140 88 114 L83 56 Z"
        fill="url(#ws-shield-core)"
        stroke="#152236"
        strokeWidth="3.8"
        strokeLinejoin="round"
      />

      {/* Subtle diagonal glass glint inside the shield */}
      <path
        d="M90 61 L125 49 L109 152 C99 142 92 129 90 114 Z"
        fill="#93c5fd"
        opacity="0.24"
      />

      {/* Corner Brass Rivets */}
      <circle cx="91" cy="60" r="3.4" fill="#fef3c7" stroke="#92400e" strokeWidth="1.4" />
      <circle cx="173" cy="60" r="3.4" fill="#fef3c7" stroke="#92400e" strokeWidth="1.4" />
      <circle cx="132" cy="159" r="3.4" fill="#fef3c7" stroke="#92400e" strokeWidth="1.4" />

      {/* Frost snow tuft kissing the top rim */}
      <path
        d="M84 46 C88 32 106 30 118 36 C126 28 144 29 151 36 C164 31 178 35 180 46 C170 43 161 48 151 43 C142 49 129 42 120 47 C109 51 96 42 84 46 Z"
        fill="#f0f9ff"
        stroke="#152236"
        strokeWidth="4.2"
        strokeLinejoin="round"
      />
      <path
        d="M94 40 C102 35 112 36 118 39 M130 36 C139 33 146 36 150 38"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Bold Crisp Vietnamese CTA Label */}
      <text
        x="132"
        y={bottomWord ? '104' : '120'}
        textAnchor="middle"
        fill="#ffffff"
        stroke="#0f172a"
        strokeWidth="8"
        paintOrder="stroke fill"
        strokeLinejoin="round"
        style={{
          fontFamily: '"Be Vietnam Pro", system-ui, sans-serif',
          fontSize: '29px',
          fontWeight: 800,
          letterSpacing: '0.2px',
        }}
      >
        {topWord}
      </text>
      {bottomWord ? (
        <text
          x="132"
          y="136"
          textAnchor="middle"
          fill="#fef08a"
          stroke="#0f172a"
          strokeWidth="8"
          paintOrder="stroke fill"
          strokeLinejoin="round"
          style={{
            fontFamily: '"Be Vietnam Pro", system-ui, sans-serif',
            fontSize: '29px',
            fontWeight: 800,
            letterSpacing: '0.2px',
          }}
        >
          {bottomWord}
        </text>
      ) : null}
    </>
  );
}

/** Iconic heroic beveled gold & sapphire Shield with crossed swords ("Bắt đầu") */
export function StartShieldGraphic({
  label = 'Bắt đầu',
  className = 'w-48 h-40',
}: {
  label?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox={`0 0 ${START_SHIELD_VIEWBOX.width} ${START_SHIELD_VIEWBOX.height}`}
      className={className}
      role="img"
      aria-label={label}
    >
      <StartShieldArtwork label={label} />
    </svg>
  );
}

/**
 * Hand-crafted thick-outlined winter 2D RPG icon for each modular HUD button.
 */
export function WinterButtonIcon({
  id,
  className = 'w-12 h-12',
  width,
  height,
}: {
  id: HudButtonId;
  className?: string;
  width?: number;
  height?: number;
}) {
  switch (id) {
    case 'team':
      return (
        <svg viewBox="0 0 64 64" width={width} height={height} className={className} aria-hidden="true">
          <path d="M14 52 L14 26 L32 16 L50 26 L50 52 Z" fill="#cbd5e1" stroke="#152236" strokeWidth="3.8" strokeLinejoin="round" />
          <path d="M11 27 L32 12 L53 27 Z" fill="#38bdf8" stroke="#152236" strokeWidth="3.8" strokeLinejoin="round" />
          <path d="M25 52 V38 C25 34 39 34 39 38 V52 Z" fill="#1e3a8a" stroke="#152236" strokeWidth="3.5" />
          <path d="M32 13 V6" stroke="#152236" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M32 6 L46 10 L32 15 Z" fill="#ef4444" stroke="#152236" strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M19 42 H25 M39 42 H45" stroke="#64748b" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'upgrade':
      return (
        <svg viewBox="0 0 64 64" width={width} height={height} className={className} aria-hidden="true">
          <path d="M32 10 L50 18 L47 40 C45 48 39 53 32 56 C25 53 19 48 17 40 L14 18 Z" fill="#f59e0b" stroke="#152236" strokeWidth="3.8" strokeLinejoin="round" />
          <path d="M32 16 L44 21 L42 38 C40 44 36 48 32 50 C28 48 24 44 22 38 L20 21 Z" fill="#fbbf24" />
          <path d="M32 20 L43 33 H36 V44 H28 V33 H21 Z" fill="#ffffff" stroke="#152236" strokeWidth="3.2" strokeLinejoin="round" />
        </svg>
      );
    case 'summon':
      return (
        <svg viewBox="0 0 64 64" width={width} height={height} className={className} aria-hidden="true">
          <rect x="13" y="13" width="28" height="38" rx="4" transform="rotate(-12 27 32)" fill="#7c3aed" stroke="#152236" strokeWidth="3.6" />
          <rect x="23" y="13" width="28" height="38" rx="4" transform="rotate(10 37 32)" fill="#ef4444" stroke="#152236" strokeWidth="3.6" />
          <path d="M37 22 L40.5 29.5 L48.5 30.5 L42.5 36 L44 44 L37 40 L30 44 L31.5 36 L25.5 30.5 L33.5 29.5 Z" fill="#fde047" stroke="#152236" strokeWidth="2.8" strokeLinejoin="round" />
        </svg>
      );
    case 'shop':
      return (
        <svg viewBox="0 0 64 64" width={width} height={height} className={className} aria-hidden="true">
          <path d="M12 28 C12 18 20 14 32 14 C44 14 52 18 52 28 Z" fill="#b45309" stroke="#152236" strokeWidth="3.8" strokeLinejoin="round" />
          <rect x="12" y="28" width="40" height="23" rx="3" fill="#d97706" stroke="#152236" strokeWidth="3.8" />
          <rect x="20" y="14" width="6" height="37" fill="#fbbf24" stroke="#152236" strokeWidth="2.8" />
          <rect x="38" y="14" width="6" height="37" fill="#fbbf24" stroke="#152236" strokeWidth="2.8" />
          <circle cx="32" cy="28" r="5.5" fill="#fef08a" stroke="#152236" strokeWidth="3" />
          <polygon points="32,18 39,23 32,27 25,23" fill="#38bdf8" stroke="#152236" strokeWidth="2.4" strokeLinejoin="round" />
        </svg>
      );
    case 'quest':
      return (
        <svg viewBox="0 0 64 64" width={width} height={height} className={className} aria-hidden="true">
          <rect x="16" y="12" width="32" height="42" rx="4" fill="#fef3c7" stroke="#152236" strokeWidth="3.8" />
          <rect x="12" y="10" width="40" height="7" rx="3.5" fill="#d97706" stroke="#152236" strokeWidth="3.4" />
          <rect x="12" y="48" width="40" height="7" rx="3.5" fill="#d97706" stroke="#152236" strokeWidth="3.4" />
          <path d="M23 25 H41 M23 32 H39 M23 39 H34" stroke="#78350f" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="41" cy="40" r="6" fill="#dc2626" stroke="#152236" strokeWidth="2.8" />
        </svg>
      );
    case 'mail':
      return (
        <svg viewBox="0 0 64 64" width={width} height={height} className={className} aria-hidden="true">
          <rect x="10" y="17" width="44" height="31" rx="4" fill="#e0f2fe" stroke="#152236" strokeWidth="4" />
          <path d="M12 19 L32 35 L52 19" fill="#bae6fd" stroke="#152236" strokeWidth="3.8" strokeLinejoin="round" />
          <circle cx="32" cy="34" r="5.5" fill="#f59e0b" stroke="#152236" strokeWidth="2.8" />
        </svg>
      );
    case 'settings':
      return (
        <svg viewBox="0 0 64 64" width={width} height={height} className={className} aria-hidden="true">
          <path
            d="M27 10 H37 L38.5 16.5 C40.5 17.2 42.3 18.2 43.9 19.6 L50 17.2 L55 25.8 L49.8 30.2 C50 31.4 50 32.6 49.8 33.8 L55 38.2 L50 46.8 L43.9 44.4 C42.3 45.8 40.5 46.8 38.5 47.5 L37 54 H27 L25.5 47.5 C23.5 46.8 21.7 45.8 20.1 44.4 L14 46.8 L9 38.2 L14.2 33.8 C14 32.6 14 31.4 14.2 30.2 L9 25.8 L14 17.2 L20.1 19.6 C21.7 18.2 23.5 17.2 25.5 16.5 Z"
            fill="#94a3b8"
            stroke="#152236"
            strokeWidth="3.8"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="32" r="9.5" fill="#f1f5f9" stroke="#152236" strokeWidth="3.8" />
          <circle cx="32" cy="32" r="4.2" fill="#f59e0b" />
        </svg>
      );
    case 'event':
      return (
        <svg viewBox="0 0 64 64" width={width} height={height} className={className} aria-hidden="true">
          <path d="M18 44 C18 26 22 18 32 18 C42 18 46 26 46 44 L50 48 H14 Z" fill="#fbbf24" stroke="#152236" strokeWidth="3.8" strokeLinejoin="round" />
          <circle cx="32" cy="51" r="4.5" fill="#d97706" stroke="#152236" strokeWidth="3" />
          <path d="M22 16 L32 21 L42 16 L39 10 L32 15 L25 10 Z" fill="#dc2626" stroke="#152236" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="32" cy="17" r="3" fill="#fde047" stroke="#152236" strokeWidth="2.2" />
        </svg>
      );
    case 'pvp':
      return (
        <svg viewBox="0 0 64 64" width={width} height={height} className={className} aria-hidden="true">
          <g transform="translate(32 32) rotate(-42)">
            <rect x="-4" y="-22" width="8" height="32" rx="2" fill="#e2e8f0" stroke="#152236" strokeWidth="3.2" />
            <rect x="-11" y="7" width="22" height="5.5" rx="2" fill="#f59e0b" stroke="#152236" strokeWidth="2.8" />
            <rect x="-3" y="12" width="6" height="10" rx="2" fill="#7c2d12" stroke="#152236" strokeWidth="2.6" />
          </g>
          <g transform="translate(32 32) rotate(42)">
            <rect x="-4" y="-22" width="8" height="32" rx="2" fill="#f8fafc" stroke="#152236" strokeWidth="3.2" />
            <rect x="-11" y="7" width="22" height="5.5" rx="2" fill="#f59e0b" stroke="#152236" strokeWidth="2.8" />
            <rect x="-3" y="12" width="6" height="10" rx="2" fill="#7c2d12" stroke="#152236" strokeWidth="2.6" />
          </g>
        </svg>
      );
    case 'guild':
      return (
        <svg viewBox="0 0 64 64" width={width} height={height} className={className} aria-hidden="true">
          <path d="M16 12 H48 V40 L32 54 L16 40 Z" fill="#2563eb" stroke="#152236" strokeWidth="3.8" strokeLinejoin="round" />
          <path d="M32 18 L35 26 L43 26 L36.5 31 L39 39 L32 34 L25 39 L27.5 31 L21 26 L29 26 Z" fill="#fde047" stroke="#152236" strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="12" y1="12" x2="52" y2="12" stroke="#f59e0b" strokeWidth="5" strokeLinecap="round" />
        </svg>
      );
    case 'codex':
      return (
        <svg viewBox="0 0 64 64" width={width} height={height} className={className} aria-hidden="true">
          <path d="M14 14 H44 C48 14 50 16 50 20 V50 H18 C15 50 14 48 14 46 Z" fill="#dc2626" stroke="#152236" strokeWidth="3.8" strokeLinejoin="round" />
          <path d="M18 44 H50 V52 H18 C14 52 14 44 18 44 Z" fill="#fef3c7" stroke="#152236" strokeWidth="3.2" strokeLinejoin="round" />
          <rect x="23" y="21" width="18" height="14" rx="2" fill="#fbbf24" stroke="#152236" strokeWidth="2.8" />
          <circle cx="32" cy="28" r="3.5" fill="#fef9c3" />
        </svg>
      );
    case 'start':
    default:
      return <StartShieldGraphic className={className} />;
  }
}
