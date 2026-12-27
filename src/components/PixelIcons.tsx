/**
 * Crisp 64×64 medieval pixel-art UI icons (`viewBox="0 0 64 64"`, `shapeRendering="crispEdges"`)
 * matching the dark warm ink (#251b18) medieval palette across the Lobby, Map, and Battle HUD.
 * Every icon renders clean beveled pixel volume, specular glints, and hard square edges
 * with zero anti-aliasing, zero smooth gradients, and sharp readability on mobile landscape.
 */

interface IconProps {
  className?: string;
  color?: string;
}

const INK = '#251b18';

export function PixelHeart({ className = 'h-4 w-4', color = '#d94545' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      {/* Crisp stepped dark ink outer border */}
      <rect x="12" y="8" width="14" height="4" fill={INK} />
      <rect x="38" y="8" width="14" height="4" fill={INK} />
      <rect x="8" y="12" width="4" height="4" fill={INK} />
      <rect x="26" y="12" width="4" height="4" fill={INK} />
      <rect x="34" y="12" width="4" height="4" fill={INK} />
      <rect x="52" y="12" width="4" height="4" fill={INK} />
      <rect x="4" y="16" width="4" height="16" fill={INK} />
      <rect x="30" y="16" width="4" height="6" fill={INK} />
      <rect x="56" y="16" width="4" height="16" fill={INK} />
      <rect x="8" y="32" width="4" height="6" fill={INK} />
      <rect x="52" y="32" width="4" height="6" fill={INK} />
      <rect x="12" y="38" width="4" height="4" fill={INK} />
      <rect x="48" y="38" width="4" height="4" fill={INK} />
      <rect x="16" y="42" width="4" height="4" fill={INK} />
      <rect x="44" y="42" width="4" height="4" fill={INK} />
      <rect x="20" y="46" width="4" height="4" fill={INK} />
      <rect x="40" y="46" width="4" height="4" fill={INK} />
      <rect x="24" y="50" width="4" height="4" fill={INK} />
      <rect x="36" y="50" width="4" height="4" fill={INK} />
      <rect x="28" y="54" width="8" height="4" fill={INK} />
      {/* Base crimson fill */}
      <rect x="12" y="12" width="14" height="20" fill={color} />
      <rect x="38" y="12" width="14" height="20" fill={color} />
      <rect x="8" y="16" width="22" height="16" fill={color} />
      <rect x="34" y="16" width="22" height="16" fill={color} />
      <rect x="30" y="22" width="4" height="10" fill={color} />
      <rect x="12" y="32" width="40" height="6" fill={color} />
      <rect x="16" y="38" width="32" height="4" fill={color} />
      <rect x="20" y="42" width="24" height="4" fill={color} />
      <rect x="24" y="46" width="16" height="4" fill={color} />
      <rect x="28" y="50" width="8" height="4" fill={color} />
      {/* Lower bevel shadow */}
      <rect x="48" y="20" width="4" height="14" fill="#992626" />
      <rect x="44" y="32" width="4" height="8" fill="#992626" />
      <rect x="38" y="38" width="6" height="4" fill="#992626" />
      <rect x="34" y="42" width="6" height="4" fill="#992626" />
      <rect x="30" y="46" width="6" height="4" fill="#992626" />
      <rect x="28" y="50" width="6" height="4" fill="#992626" />
      {/* Crisp 64px specular glints */}
      <rect x="14" y="16" width="8" height="4" fill="#ff9e9e" />
      <rect x="12" y="20" width="6" height="8" fill="#fff0eb" />
      <rect x="18" y="16" width="4" height="4" fill="#fff0eb" />
      <rect x="40" y="16" width="6" height="4" fill="#ff8f8f" />
    </svg>
  );
}

export function PixelCrown({ className = 'h-4 w-4', color = '#f0b848' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="4" y="16" width="4" height="36" fill={INK} />
      <rect x="56" y="16" width="4" height="36" fill={INK} />
      <rect x="4" y="50" width="56" height="4" fill={INK} />
      <rect x="28" y="10" width="8" height="4" fill={INK} />
      <rect x="8" y="12" width="4" height="4" fill={INK} />
      <rect x="52" y="12" width="4" height="4" fill={INK} />
      <rect x="12" y="16" width="4" height="8" fill={INK} />
      <rect x="48" y="16" width="4" height="8" fill={INK} />
      <rect x="16" y="24" width="6" height="4" fill={INK} />
      <rect x="42" y="24" width="6" height="4" fill={INK} />
      <rect x="22" y="20" width="4" height="6" fill={INK} />
      <rect x="38" y="20" width="4" height="6" fill={INK} />
      <rect x="26" y="14" width="2" height="6" fill={INK} />
      <rect x="36" y="14" width="2" height="6" fill={INK} />
      {/* Gold body */}
      <rect x="8" y="16" width="4" height="28" fill={color} />
      <rect x="52" y="16" width="4" height="28" fill={color} />
      <rect x="12" y="24" width="4" height="20" fill={color} />
      <rect x="48" y="24" width="4" height="20" fill={color} />
      <rect x="16" y="28" width="32" height="16" fill={color} />
      <rect x="22" y="24" width="20" height="4" fill={color} />
      <rect x="28" y="14" width="8" height="10" fill={color} />
      {/* Specular & bevel */}
      <rect x="28" y="14" width="4" height="8" fill="#fff4bd" />
      <rect x="8" y="16" width="2" height="16" fill="#fff4bd" />
      <rect x="8" y="42" width="48" height="8" fill="#b87b16" />
      <rect x="8" y="42" width="48" height="2" fill="#ffe184" />
      {/* Jewels */}
      <rect x="28" y="32" width="8" height="8" fill={INK} />
      <rect x="30" y="34" width="4" height="4" fill="#e04343" />
      <rect x="14" y="34" width="6" height="6" fill="#4ec4f7" />
      <rect x="44" y="34" width="6" height="6" fill="#4ec4f7" />
    </svg>
  );
}

export function PixelChevronLeft({ className = 'h-4 w-4', color = INK }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="36" y="8" width="12" height="10" fill={color} />
      <rect x="26" y="18" width="12" height="10" fill={color} />
      <rect x="16" y="28" width="12" height="8" fill={color} />
      <rect x="26" y="36" width="12" height="10" fill={color} />
      <rect x="36" y="46" width="12" height="10" fill={color} />
    </svg>
  );
}

export function PixelChevronRight({ className = 'h-4 w-4', color = INK }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="16" y="8" width="12" height="10" fill={color} />
      <rect x="26" y="18" width="12" height="10" fill={color} />
      <rect x="36" y="28" width="12" height="8" fill={color} />
      <rect x="26" y="36" width="12" height="10" fill={color} />
      <rect x="16" y="46" width="12" height="10" fill={color} />
    </svg>
  );
}

export function PixelArrowLeft({ className = 'h-4 w-4', color = INK }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="26" y="10" width="8" height="8" fill={color} />
      <rect x="18" y="18" width="10" height="8" fill={color} />
      <rect x="10" y="26" width="44" height="12" fill={color} />
      <rect x="6" y="29" width="48" height="6" fill={color} />
      <rect x="18" y="38" width="10" height="8" fill={color} />
      <rect x="26" y="46" width="8" height="8" fill={color} />
    </svg>
  );
}

export function PixelPlay({ className = 'h-4 w-4', color = INK }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="14" y="8" width="10" height="48" fill={color} />
      <rect x="24" y="14" width="10" height="36" fill={color} />
      <rect x="34" y="20" width="10" height="24" fill={color} />
      <rect x="44" y="26" width="8" height="12" fill={color} />
      <rect x="52" y="30" width="4" height="4" fill={color} />
    </svg>
  );
}

export function PixelPause({ className = 'h-4 w-4', color = INK }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="14" y="10" width="14" height="44" fill={color} />
      <rect x="36" y="10" width="14" height="44" fill={color} />
    </svg>
  );
}

export function PixelPlus({ className = 'h-4 w-4', color = INK }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="24" y="8" width="16" height="48" fill={color} />
      <rect x="8" y="24" width="48" height="16" fill={color} />
    </svg>
  );
}

export function PixelVolumeOn({ className = 'h-4 w-4', color = INK }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="8" y="22" width="10" height="20" fill={color} />
      <rect x="18" y="16" width="8" height="32" fill={color} />
      <rect x="26" y="10" width="10" height="44" fill={color} />
      <rect x="42" y="18" width="6" height="28" fill={color} />
      <rect x="52" y="12" width="6" height="40" fill={color} />
    </svg>
  );
}

export function PixelVolumeOff({ className = 'h-4 w-4', color = INK }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="8" y="22" width="10" height="20" fill={color} />
      <rect x="18" y="16" width="8" height="32" fill={color} />
      <rect x="26" y="10" width="10" height="44" fill={color} />
      <rect x="42" y="18" width="6" height="6" fill="#d94545" />
      <rect x="54" y="18" width="6" height="6" fill="#d94545" />
      <rect x="46" y="24" width="10" height="16" fill="#d94545" />
      <rect x="42" y="40" width="6" height="6" fill="#d94545" />
      <rect x="54" y="40" width="6" height="6" fill="#d94545" />
    </svg>
  );
}

export function PixelRefresh({ className = 'h-4 w-4', color = INK }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="18" y="8" width="28" height="10" fill={color} />
      <rect x="42" y="14" width="10" height="10" fill={color} />
      <rect x="46" y="24" width="10" height="16" fill={color} />
      <rect x="40" y="40" width="10" height="8" fill={color} />
      <rect x="18" y="46" width="24" height="10" fill={color} />
      <rect x="8" y="28" width="10" height="18" fill={color} />
      <rect x="10" y="14" width="10" height="14" fill={color} />
      <rect x="6" y="18" width="18" height="8" fill={color} />
    </svg>
  );
}

export function PixelTarget({ className = 'h-4 w-4', color = 'currentColor' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="18" y="6" width="28" height="6" fill={color} />
      <rect x="18" y="52" width="28" height="6" fill={color} />
      <rect x="6" y="18" width="6" height="28" fill={color} />
      <rect x="52" y="18" width="6" height="28" fill={color} />
      <rect x="12" y="12" width="6" height="6" fill={color} />
      <rect x="46" y="12" width="6" height="6" fill={color} />
      <rect x="12" y="46" width="6" height="6" fill={color} />
      <rect x="46" y="46" width="6" height="6" fill={color} />
      <rect x="29" y="12" width="6" height="12" fill={color} />
      <rect x="29" y="40" width="6" height="12" fill={color} />
      <rect x="12" y="29" width="12" height="6" fill={color} />
      <rect x="40" y="29" width="12" height="6" fill={color} />
      <rect x="28" y="28" width="8" height="8" fill="#f5cc58" />
    </svg>
  );
}

export function PixelClose({ className = 'h-4 w-4', color = INK }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="10" y="10" width="12" height="12" fill={color} />
      <rect x="42" y="10" width="12" height="12" fill={color} />
      <rect x="18" y="18" width="28" height="28" fill={color} opacity="0.25" />
      <rect x="22" y="22" width="20" height="20" fill={color} />
      <rect x="10" y="42" width="12" height="12" fill={color} />
      <rect x="42" y="42" width="12" height="12" fill={color} />
    </svg>
  );
}

export function PixelCoin({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="18" y="4" width="28" height="56" fill={INK} />
      <rect x="4" y="18" width="56" height="28" fill={INK} />
      <rect x="10" y="10" width="44" height="44" fill={INK} />
      <rect x="18" y="8" width="28" height="48" fill="#c78318" />
      <rect x="8" y="18" width="48" height="28" fill="#c78318" />
      <rect x="14" y="14" width="36" height="36" fill="#e6a92e" />
      <rect x="18" y="18" width="28" height="28" fill="#f5cc58" />
      <rect x="18" y="12" width="16" height="6" fill="#fff4bd" />
      <rect x="14" y="16" width="6" height="14" fill="#fff4bd" />
      <rect x="28" y="20" width="8" height="24" fill="#a86d10" />
      <rect x="26" y="22" width="4" height="18" fill="#fff0a6" />
    </svg>
  );
}

export function PixelStar({
  className = 'h-4 w-4',
  filled = true,
  color = '#f5cc58',
  emptyColor = '#594e4a',
}: {
  className?: string;
  filled?: boolean;
  color?: string;
  emptyColor?: string;
}) {
  const fill = filled ? color : emptyColor;
  const hi = filled ? '#fff4bd' : '#7a6d67';
  const sh = filled ? '#b87b16' : '#3b3330';
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="26" y="4" width="12" height="14" fill={INK} />
      <rect x="4" y="20" width="56" height="16" fill={INK} />
      <rect x="12" y="34" width="40" height="14" fill={INK} />
      <rect x="10" y="46" width="18" height="14" fill={INK} />
      <rect x="36" y="46" width="18" height="14" fill={INK} />
      <rect x="28" y="10" width="8" height="14" fill={fill} />
      <rect x="10" y="24" width="44" height="8" fill={fill} />
      <rect x="16" y="32" width="32" height="12" fill={fill} />
      <rect x="16" y="44" width="10" height="10" fill={fill} />
      <rect x="38" y="44" width="10" height="10" fill={fill} />
      <rect x="28" y="12" width="4" height="12" fill={hi} />
      <rect x="12" y="24" width="16" height="4" fill={hi} />
      <rect x="36" y="44" width="10" height="8" fill={sh} />
    </svg>
  );
}

export function PixelShield({ className = 'h-4 w-4', color = '#d6e3f0' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="10" y="4" width="44" height="10" fill={INK} />
      <rect x="6" y="10" width="52" height="28" fill={INK} />
      <rect x="12" y="38" width="40" height="10" fill={INK} />
      <rect x="18" y="48" width="28" height="6" fill={INK} />
      <rect x="26" y="54" width="12" height="6" fill={INK} />
      <rect x="12" y="10" width="40" height="26" fill={color} />
      <rect x="18" y="36" width="28" height="8" fill={color} />
      <rect x="24" y="44" width="16" height="6" fill={color} />
      <rect x="28" y="50" width="8" height="4" fill={color} />
      <rect x="32" y="10" width="20" height="26" fill="#8fa3b8" />
      <rect x="14" y="12" width="14" height="12" fill="#f5f9fc" />
    </svg>
  );
}

export function PixelArrowUp({ className = 'h-4 w-4', color = '#fff7e2' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="28" y="6" width="8" height="8" fill={color} />
      <rect x="20" y="14" width="24" height="8" fill={color} />
      <rect x="12" y="22" width="40" height="8" fill={color} />
      <rect x="24" y="30" width="16" height="28" fill={color} />
    </svg>
  );
}

export function PixelTrash({ className = 'h-4 w-4', color = '#fff7e2' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="22" y="6" width="20" height="6" fill={color} />
      <rect x="10" y="12" width="44" height="8" fill={color} />
      <rect x="16" y="22" width="32" height="32" fill={color} />
      <rect x="24" y="28" width="4" height="20" fill={INK} opacity="0.55" />
      <rect x="36" y="28" width="4" height="20" fill={INK} opacity="0.55" />
      <rect x="18" y="54" width="28" height="4" fill={color} />
    </svg>
  );
}

export function PixelTower({ className = 'h-4 w-4', color = INK }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="10" y="6" width="10" height="12" fill={color} />
      <rect x="27" y="6" width="10" height="12" fill={color} />
      <rect x="44" y="6" width="10" height="12" fill={color} />
      <rect x="10" y="18" width="44" height="10" fill={color} />
      <rect x="16" y="28" width="32" height="26" fill={color} />
      <rect x="28" y="38" width="8" height="14" fill="#f5cc58" />
      <rect x="10" y="52" width="44" height="6" fill={color} />
    </svg>
  );
}

export function PixelSword({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="44" y="6" width="14" height="14" fill={INK} />
      <rect x="32" y="16" width="16" height="16" fill={INK} />
      <rect x="20" y="28" width="16" height="16" fill={INK} />
      <rect x="46" y="10" width="8" height="8" fill="#f5f9fc" />
      <rect x="38" y="18" width="8" height="8" fill="#d0dae6" />
      <rect x="30" y="26" width="8" height="8" fill="#b4c2d1" />
      <rect x="22" y="34" width="8" height="8" fill="#90a0b2" />
      <rect x="10" y="30" width="12" height="8" fill="#e8b948" />
      <rect x="28" y="44" width="8" height="12" fill="#e8b948" />
      <rect x="18" y="36" width="12" height="12" fill="#f5cc58" />
      <rect x="6" y="48" width="12" height="10" fill="#694224" />
    </svg>
  );
}

export function PixelBolt({ className = 'h-4 w-4', color = '#f5cc58' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="30" y="6" width="18" height="14" fill={color} />
      <rect x="20" y="20" width="22" height="12" fill={color} />
      <rect x="12" y="30" width="38" height="8" fill={color} />
      <rect x="20" y="38" width="22" height="12" fill={color} />
      <rect x="14" y="48" width="16" height="10" fill={color} />
    </svg>
  );
}

export function PixelMap({ className = 'h-4 w-4', color = INK }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="4" y="10" width="56" height="44" fill={color} />
      <rect x="8" y="14" width="16" height="36" fill="#fff7e2" />
      <rect x="24" y="18" width="16" height="32" fill="#d9c6a3" />
      <rect x="40" y="14" width="16" height="36" fill="#fff7e2" />
      <rect x="12" y="26" width="10" height="6" fill="#c73f3a" />
      <rect x="26" y="32" width="12" height="6" fill="#4e914a" />
      <rect x="42" y="22" width="8" height="12" fill="#c73f3a" />
      <rect x="14" y="40" width="6" height="4" fill="#3a7ab8" />
    </svg>
  );
}

export function PixelGem({ className = 'h-4 w-4', color = '#4ec4f7' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="16" y="6" width="32" height="6" fill={INK} />
      <rect x="8" y="12" width="8" height="8" fill={INK} />
      <rect x="48" y="12" width="8" height="8" fill={INK} />
      <rect x="4" y="20" width="56" height="12" fill={INK} />
      <rect x="10" y="32" width="44" height="8" fill={INK} />
      <rect x="18" y="40" width="28" height="8" fill={INK} />
      <rect x="24" y="48" width="16" height="8" fill={INK} />
      <rect x="18" y="12" width="28" height="8" fill="#b8f2ff" />
      <rect x="10" y="20" width="44" height="10" fill={color} />
      <rect x="16" y="30" width="32" height="8" fill={color} />
      <rect x="22" y="38" width="20" height="8" fill="#207ab8" />
      <rect x="28" y="46" width="8" height="6" fill="#175987" />
      <rect x="14" y="18" width="12" height="6" fill="#ffffff" />
      <rect x="20" y="12" width="10" height="4" fill="#ffffff" />
    </svg>
  );
}

export function PixelCard({ className = 'h-4 w-4', color = '#b85fe0' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="10" y="4" width="44" height="56" fill={INK} />
      <rect x="16" y="10" width="32" height="44" fill="#fff7e2" />
      <rect x="20" y="14" width="24" height="36" fill={color} />
      <rect x="28" y="20" width="8" height="24" fill="#fff9e8" />
      <rect x="22" y="28" width="20" height="8" fill="#fff9e8" />
      <rect x="28" y="28" width="8" height="8" fill="#f5cc58" />
    </svg>
  );
}

export function PixelGear({ className = 'h-4 w-4', color = INK }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="24" y="4" width="16" height="12" fill={color} />
      <rect x="24" y="48" width="16" height="12" fill={color} />
      <rect x="4" y="24" width="12" height="16" fill={color} />
      <rect x="48" y="24" width="12" height="16" fill={color} />
      <rect x="10" y="10" width="12" height="12" fill={color} />
      <rect x="42" y="10" width="12" height="12" fill={color} />
      <rect x="10" y="42" width="12" height="12" fill={color} />
      <rect x="42" y="42" width="12" height="12" fill={color} />
      <rect x="16" y="16" width="32" height="32" fill={color} />
      <rect x="24" y="24" width="16" height="16" fill="#fff9e8" />
      <rect x="28" y="28" width="8" height="8" fill={color} />
    </svg>
  );
}

export function PixelGroup({ className = 'h-4 w-4', color = '#3b6ea5' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      {/* Center commander */}
      <rect x="22" y="10" width="20" height="20" fill={INK} />
      <rect x="26" y="14" width="12" height="12" fill="#f5cfa6" />
      <rect x="22" y="8" width="20" height="8" fill={color} />
      <rect x="16" y="30" width="32" height="24" fill={INK} />
      <rect x="20" y="34" width="24" height="16" fill={color} />
      <rect x="28" y="34" width="8" height="12" fill="#f5cc58" />
      {/* Left ally */}
      <rect x="6" y="18" width="14" height="14" fill={INK} />
      <rect x="8" y="20" width="10" height="10" fill="#f5cfa6" />
      <rect x="4" y="32" width="16" height="18" fill="#4e914a" />
      {/* Right ally */}
      <rect x="44" y="18" width="14" height="14" fill={INK} />
      <rect x="46" y="20" width="10" height="10" fill="#f5cfa6" />
      <rect x="44" y="32" width="16" height="18" fill="#c7523a" />
    </svg>
  );
}

export function PixelScroll({ className = 'h-4 w-4', color = '#f5cc58' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="10" y="6" width="44" height="12" fill={INK} />
      <rect x="14" y="16" width="36" height="32" fill={INK} />
      <rect x="10" y="46" width="44" height="12" fill={INK} />
      <rect x="14" y="10" width="36" height="6" fill={color} />
      <rect x="18" y="16" width="28" height="32" fill="#f5e6c8" />
      <rect x="14" y="48" width="36" height="6" fill={color} />
      <rect x="22" y="22" width="20" height="4" fill="#694e3f" />
      <rect x="22" y="30" width="16" height="4" fill="#694e3f" />
      <rect x="22" y="38" width="20" height="4" fill="#c94c38" />
    </svg>
  );
}

export function PixelArrowRain({ className = 'h-4 w-4', color = '#7de889' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="12" y="6" width="6" height="28" fill="#8c6239" />
      <rect x="10" y="30" width="10" height="6" fill={INK} />
      <rect x="12" y="34" width="6" height="8" fill={color} />
      <rect x="29" y="14" width="6" height="30" fill="#8c6239" />
      <rect x="27" y="40" width="10" height="6" fill={INK} />
      <rect x="29" y="44" width="6" height="10" fill={color} />
      <rect x="46" y="4" width="6" height="28" fill="#8c6239" />
      <rect x="44" y="28" width="10" height="6" fill={INK} />
      <rect x="46" y="32" width="6" height="8" fill={color} />
    </svg>
  );
}

export function PixelMeteor({ className = 'h-4 w-4', color = '#ff9d47' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="34" y="6" width="22" height="10" fill="#f25c2e" />
      <rect x="24" y="14" width="26" height="12" fill={color} />
      <rect x="14" y="24" width="32" height="30" fill={INK} />
      <rect x="18" y="28" width="24" height="22" fill="#d9452b" />
      <rect x="22" y="32" width="16" height="14" fill="#ffdf6b" />
      <rect x="26" y="36" width="8" height="6" fill="#fff9e6" />
    </svg>
  );
}

export function PixelSnowflake({ className = 'h-4 w-4', color = '#7ce8ff' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="28" y="6" width="8" height="52" fill={INK} />
      <rect x="6" y="28" width="52" height="8" fill={INK} />
      <rect x="14" y="14" width="10" height="10" fill={color} />
      <rect x="40" y="14" width="10" height="10" fill={color} />
      <rect x="14" y="40" width="10" height="10" fill={color} />
      <rect x="40" y="40" width="10" height="10" fill={color} />
      <rect x="30" y="10" width="4" height="44" fill={color} />
      <rect x="10" y="30" width="44" height="4" fill={color} />
      <rect x="26" y="26" width="12" height="12" fill="#f5feff" />
    </svg>
  );
}

