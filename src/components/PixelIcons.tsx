/**
 * Smooth Hand-Drawn 2D Cel-Shaded SVG UI Icons (Kingdom Rush / Gold TD Style).
 * Exports keep legacy component names so every screen upgrades seamlessly with
 * zero broken imports — zero crispEdges, zero blocky pixel staircases!
 */

interface IconProps {
  className?: string;
  color?: string;
}

const INK = '#1E120E';

export function PixelHeart({ className = 'h-4 w-4', color = '#E34646' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M32 54 C32 54 8 39 8 22 C8 13 15 8 22 8 C27 8 30 11 32 15 C34 11 37 8 42 8 C49 8 56 13 56 22 C56 39 32 54 32 54 Z"
        fill={color}
        stroke={INK}
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path
        d="M44 13 C50 15 53 20 51 28 C48 37 37 46 32 50 C40 42 46 32 45 22 C44 18 44 15 44 13 Z"
        fill="#991E26"
        opacity="0.55"
      />
      <ellipse cx="20" cy="21" rx="6" ry="3.8" transform="rotate(-32 20 21)" fill="#FFD6D6" />
      <circle cx="16" cy="28" r="2.2" fill="#FFFFFF" opacity="0.9" />
    </svg>
  );
}

export function PixelCrown({ className = 'h-4 w-4', color = '#F7C243' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M10 48 L6 18 L21 29 L32 11 L43 29 L58 18 L54 48 Q32 55 10 48 Z"
        fill={color}
        stroke={INK}
        strokeWidth="4.2"
        strokeLinejoin="round"
      />
      <path
        d="M32 16 L43 29 L54 22 L51 45 Q42 49 32 49 Z"
        fill="#CC8818"
        opacity="0.45"
      />
      <path d="M12 42 Q32 48 52 42" fill="none" stroke="#FFF4B8" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="32" cy="34" r="5" fill="#E33E44" stroke={INK} strokeWidth="2.8" />
      <circle cx="19" cy="36" r="3.5" fill="#4FD4FF" stroke={INK} strokeWidth="2.4" />
      <circle cx="45" cy="36" r="3.5" fill="#4FD4FF" stroke={INK} strokeWidth="2.4" />
      <circle cx="32" cy="11" r="4" fill="#FFE882" stroke={INK} strokeWidth="3" />
    </svg>
  );
}

export function PixelChevronLeft({ className = 'h-4 w-4', color = '#FFF8E8' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M41 12 L21 32 L41 52"
        fill="none"
        stroke={color}
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PixelChevronRight({ className = 'h-4 w-4', color = '#FFF8E8' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M23 12 L43 32 L23 52"
        fill="none"
        stroke={color}
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PixelArrowLeft({ className = 'h-4 w-4', color = '#FFF8E8' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M28 14 L10 32 L28 50 M12 32 L54 32"
        fill="none"
        stroke={color}
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PixelPlay({ className = 'h-4 w-4', color = '#FFFDF5' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M18 11 L52 32 L18 53 Z"
        fill={color}
        stroke={INK}
        strokeWidth="4.2"
        strokeLinejoin="round"
      />
      <path d="M22 18 L43 31" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

export function PixelPause({ className = 'h-4 w-4', color = '#FFFDF5' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="14" y="10" width="14" height="44" rx="5" fill={color} stroke={INK} strokeWidth="4" />
      <rect x="36" y="10" width="14" height="44" rx="5" fill={color} stroke={INK} strokeWidth="4" />
    </svg>
  );
}

export function PixelPlus({ className = 'h-4 w-4', color = '#FFFDF5' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M32 12 L32 52 M12 32 L52 32" stroke={color} strokeWidth="10" strokeLinecap="round" />
    </svg>
  );
}

export function PixelVolumeOn({ className = 'h-4 w-4', color = '#FFFDF5' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M10 24 L20 24 L34 12 L34 52 L20 40 L10 40 Z"
        fill={color}
        stroke={INK}
        strokeWidth="3.6"
        strokeLinejoin="round"
      />
      <path d="M43 22 Q50 32 43 42" fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" />
      <path d="M51 14 Q62 32 51 50" fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

export function PixelVolumeOff({ className = 'h-4 w-4', color = '#FFFDF5' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M10 24 L20 24 L34 12 L34 52 L20 40 L10 40 Z"
        fill={color}
        stroke={INK}
        strokeWidth="3.6"
        strokeLinejoin="round"
      />
      <path d="M42 22 L56 42 M56 22 L42 42" stroke="#FF6B6B" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

export function PixelRefresh({ className = 'h-4 w-4', color = '#FFFDF5' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M50 24 A20 20 0 1 0 52 38"
        fill="none"
        stroke={color}
        strokeWidth="7.5"
        strokeLinecap="round"
      />
      <path d="M40 26 L53 26 L52 12" fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function PixelTarget({ className = 'h-4 w-4', color = 'currentColor' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="21" fill="none" stroke={color} strokeWidth="5.5" />
      <path d="M32 6 L32 18 M32 46 L32 58 M6 32 L18 32 M46 32 L58 32" stroke={color} strokeWidth="5.5" strokeLinecap="round" />
      <circle cx="32" cy="32" r="6" fill="#FFD24D" stroke={INK} strokeWidth="2.5" />
    </svg>
  );
}

export function PixelClose({ className = 'h-4 w-4', color = '#FFF8E8' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M16 16 L48 48 M48 16 L16 48" stroke={color} strokeWidth="8.5" strokeLinecap="round" />
    </svg>
  );
}

export function PixelCoin({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="25" fill="#E89E22" stroke={INK} strokeWidth="4.6" />
      <circle cx="32" cy="32" r="19" fill="#FFCA42" />
      <path d="M44 18 A20 20 0 0 1 18 46 A19 19 0 0 0 44 18 Z" fill="#B87010" opacity="0.45" />
      <path d="M16 24 A19 19 0 0 1 36 12" fill="none" stroke="#FFF7BE" strokeWidth="4" strokeLinecap="round" />
      <path d="M32 19 L32 45" stroke="#B87010" strokeWidth="5.5" strokeLinecap="round" />
      <path d="M32 19 L32 45" stroke="#FFF2A8" strokeWidth="2" strokeLinecap="round" transform="translate(-1.5, 0)" />
    </svg>
  );
}

export function PixelStar({
  className = 'h-4 w-4',
  filled = true,
  color = '#FFD04D',
  emptyColor = '#61524B',
}: {
  className?: string;
  filled?: boolean;
  color?: string;
  emptyColor?: string;
}) {
  const fill = filled ? color : emptyColor;
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M32 6 L39.5 23 L58 25 L44 37.5 L48 56 L32 46.5 L16 56 L20 37.5 L6 25 L24.5 23 Z"
        fill={fill}
        stroke={INK}
        strokeWidth="4.4"
        strokeLinejoin="round"
      />
      {filled ? (
        <>
          <path d="M32 11 L26.5 25 L13 26.5" fill="none" stroke="#FFF7C4" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M32 46.5 L48 56 L44 37.5 L58 25 L39.5 23 Z" fill="#B87512" opacity="0.32" />
        </>
      ) : null}
    </svg>
  );
}

export function PixelShield({ className = 'h-4 w-4', color = '#D9E8F5' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M32 6 L54 14 C54 34 46 48 32 58 C18 48 10 34 10 14 Z"
        fill={color}
        stroke={INK}
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path d="M32 8 L52 15 C52 33 45 46 32 55 Z" fill="#7C98B8" opacity="0.45" />
      <path d="M16 18 L28 13" stroke="#FFFFFF" strokeWidth="3.8" strokeLinecap="round" />
    </svg>
  );
}

export function PixelArrowUp({ className = 'h-4 w-4', color = '#FFFDF5' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M32 8 L54 30 L40 30 L40 54 L24 54 L24 30 L10 30 Z"
        fill={color}
        stroke={INK}
        strokeWidth="4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PixelTrash({ className = 'h-4 w-4', color = '#FFFDF5' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="22" y="7" width="20" height="8" rx="3" fill={color} stroke={INK} strokeWidth="3.6" />
      <rect x="10" y="14" width="44" height="9" rx="4" fill={color} stroke={INK} strokeWidth="3.6" />
      <path d="M16 23 L48 23 L45 55 Q32 59 19 55 Z" fill={color} stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
      <path d="M26 30 L26 48 M38 30 L38 48" stroke={INK} strokeWidth="4" strokeLinecap="round" opacity="0.45" />
    </svg>
  );
}

export function PixelTower({ className = 'h-4 w-4', color = '#FFF8E8' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M12 8 L22 8 L22 15 L27 15 L27 8 L37 8 L37 15 L42 15 L42 8 L52 8 L52 24 L46 28 L49 54 L15 54 L18 28 L12 24 Z"
        fill={color}
        stroke={INK}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M26 54 L26 40 A6 6 0 0 1 38 40 L38 54 Z" fill="#E6A92E" stroke={INK} strokeWidth="3" />
    </svg>
  );
}

export function PixelSword({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M52 8 L56 12 L27 42 L21 36 Z"
        fill="#E6F2FF"
        stroke={INK}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M24 39 L53 10 L56 12 L27 42 Z" fill="#8BA4C2" opacity="0.55" />
      <path d="M12 31 L33 52" stroke="#F5C03A" strokeWidth="8.5" strokeLinecap="round" />
      <path d="M12 31 L33 52" stroke={INK} strokeWidth="12" strokeLinecap="round" opacity="0.2" />
      <path d="M10 54 L21 43" stroke="#7A4520" strokeWidth="8" strokeLinecap="round" />
      <circle cx="9" cy="55" r="5" fill="#F5C03A" stroke={INK} strokeWidth="3.2" />
    </svg>
  );
}

export function PixelBolt({ className = 'h-4 w-4', color = '#FFE04D' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M36 6 L14 35 L30 35 L24 58 L50 27 L34 27 Z"
        fill={color}
        stroke={INK}
        strokeWidth="4.2"
        strokeLinejoin="round"
      />
      <path d="M35 13 L21 32" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
    </svg>
  );
}

export function PixelMap({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M8 14 L24 10 L40 16 L56 11 L56 49 L40 54 L24 48 L8 53 Z"
        fill="#F5E3BA"
        stroke={INK}
        strokeWidth="4.2"
        strokeLinejoin="round"
      />
      <path d="M24 10 L24 48 M40 16 L40 54" stroke="#B89056" strokeWidth="2.8" />
      <path d="M16 32 Q28 24 34 35 T49 26" fill="none" stroke="#C94132" strokeWidth="4" strokeDasharray="5 4" strokeLinecap="round" />
    </svg>
  );
}

export function PixelGem({ className = 'h-4 w-4', color = '#4AD4FF' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M19 10 L45 10 L58 25 L32 56 L6 25 Z"
        fill={color}
        stroke={INK}
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path d="M19 10 L45 10 L39 25 L25 25 Z" fill="#C9F7FF" />
      <path d="M39 25 L58 25 L32 56 Z" fill="#1870BA" opacity="0.65" />
      <path d="M25 25 L39 25 L32 56 Z" fill="#6BE4FF" opacity="0.55" />
      <ellipse cx="22" cy="18" rx="4" ry="2.2" fill="#FFFFFF" />
    </svg>
  );
}

export function PixelCard({ className = 'h-4 w-4', color = '#B85CE6' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="11" y="6" width="42" height="52" rx="8" fill="#FFF3D4" stroke={INK} strokeWidth="4.2" />
      <rect x="18" y="13" width="28" height="38" rx="5" fill={color} stroke={INK} strokeWidth="2.8" />
      <path d="M32 20 L36 28 L44 32 L36 36 L32 44 L28 36 L20 32 L28 28 Z" fill="#FFE67A" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
    </svg>
  );
}

export function PixelGear({ className = 'h-4 w-4', color = '#FFF8E8' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M27 6 L37 6 L39 14 A19 19 0 0 1 46 18 L53 14 L59 22 L52 29 A19 19 0 0 1 52 35 L59 42 L53 50 L46 46 A19 19 0 0 1 39 50 L37 58 L27 58 L25 50 A19 19 0 0 1 18 46 L11 50 L5 42 L12 35 A19 19 0 0 1 12 29 L5 22 L11 14 L18 18 A19 19 0 0 1 25 14 Z"
        fill={color}
        stroke={INK}
        strokeWidth="3.8"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="32" r="10" fill="#4D3F39" stroke={INK} strokeWidth="3.6" />
    </svg>
  );
}

export function PixelGroup({ className = 'h-4 w-4', color = '#3C88DE' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="15" cy="24" r="7.5" fill="#F5CFA6" stroke={INK} strokeWidth="3.4" />
      <path d="M5 50 C5 38 25 38 25 50 Z" fill="#4E9E46" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
      <circle cx="49" cy="24" r="7.5" fill="#F5CFA6" stroke={INK} strokeWidth="3.4" />
      <path d="M39 50 C39 38 59 38 59 50 Z" fill="#D14B3F" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
      <circle cx="32" cy="18" r="10" fill="#FFE0C2" stroke={INK} strokeWidth="3.8" />
      <path d="M16 54 C16 34 48 34 48 54 Z" fill={color} stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
    </svg>
  );
}

export function PixelScroll({ className = 'h-4 w-4', color = '#F5C443' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="14" y="12" width="36" height="40" rx="5" fill="#FFF3D4" stroke={INK} strokeWidth="4" />
      <rect x="10" y="7" width="44" height="10" rx="5" fill={color} stroke={INK} strokeWidth="3.8" />
      <rect x="10" y="47" width="44" height="10" rx="5" fill={color} stroke={INK} strokeWidth="3.8" />
      <path d="M22 25 L42 25 M22 33 L38 33" stroke="#6E4E37" strokeWidth="3.8" strokeLinecap="round" />
      <circle cx="40" cy="40" r="4" fill="#D13B42" stroke={INK} strokeWidth="2.2" />
    </svg>
  );
}

export function PixelArrowRain({ className = 'h-4 w-4', color = '#7DF08E' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {[16, 32, 48].map((x, idx) => (
        <g key={x} transform={`translate(${x}, ${idx === 1 ? 6 : 0})`}>
          <path d="M0 6 L0 44" stroke="#B87A3E" strokeWidth="6" strokeLinecap="round" />
          <path d="M0 52 L-8 38 L8 38 Z" fill={color} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
        </g>
      ))}
    </svg>
  );
}

export function PixelMeteor({ className = 'h-4 w-4', color = '#FF943D' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M24 22 Q42 8 56 8 Q48 26 38 40 Z" fill="#F2562B" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
      <circle cx="24" cy="39" r="16" fill={color} stroke={INK} strokeWidth="4.2" />
      <circle cx="21" cy="42" r="9.5" fill="#FFDF6B" />
      <circle cx="19" cy="44" r="4.5" fill="#FFF9E0" />
    </svg>
  );
}

export function PixelSnowflake({ className = 'h-4 w-4', color = '#7AEBFF' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M32 7 L32 57 M7 32 L57 32 M14 14 L50 50 M50 14 L14 50"
        stroke={INK}
        strokeWidth="10"
        strokeLinecap="round"
      />
      <path
        d="M32 7 L32 57 M7 32 L57 32 M14 14 L50 50 M50 14 L14 50"
        stroke={color}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle cx="32" cy="32" r="7" fill="#FFFFFF" stroke={INK} strokeWidth="3.2" />
    </svg>
  );
}
