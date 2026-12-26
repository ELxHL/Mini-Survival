/**
 * Crisp 16-bit pixel-art UI icons (`shapeRendering="crispEdges"`)
 * matching the dark warm ink (#251b18) medieval palette across the HUD.
 */

interface IconProps {
  className?: string;
  color?: string;
}

export function PixelHeart({ className = 'h-4 w-4', color = '#d14343' }: IconProps) {
  return (
    <svg viewBox="0 0 11 10" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="2" y="0" width="2" height="1" fill="#251b18" />
      <rect x="7" y="0" width="2" height="1" fill="#251b18" />
      <rect x="1" y="1" width="1" height="1" fill="#251b18" />
      <rect x="4" y="1" width="1" height="1" fill="#251b18" />
      <rect x="6" y="1" width="1" height="1" fill="#251b18" />
      <rect x="9" y="1" width="1" height="1" fill="#251b18" />
      <rect x="0" y="2" width="1" height="3" fill="#251b18" />
      <rect x="5" y="2" width="1" height="1" fill="#251b18" />
      <rect x="10" y="2" width="1" height="3" fill="#251b18" />
      <rect x="1" y="5" width="1" height="1" fill="#251b18" />
      <rect x="9" y="5" width="1" height="1" fill="#251b18" />
      <rect x="2" y="6" width="1" height="1" fill="#251b18" />
      <rect x="8" y="6" width="1" height="1" fill="#251b18" />
      <rect x="3" y="7" width="1" height="1" fill="#251b18" />
      <rect x="7" y="7" width="1" height="1" fill="#251b18" />
      <rect x="4" y="8" width="1" height="1" fill="#251b18" />
      <rect x="6" y="8" width="1" height="1" fill="#251b18" />
      <rect x="5" y="9" width="1" height="1" fill="#251b18" />
      {/* fill */}
      <rect x="2" y="1" width="2" height="1" fill={color} />
      <rect x="7" y="1" width="2" height="1" fill={color} />
      <rect x="1" y="2" width="4" height="3" fill={color} />
      <rect x="6" y="2" width="4" height="3" fill={color} />
      <rect x="5" y="3" width="1" height="2" fill={color} />
      <rect x="2" y="5" width="7" height="1" fill={color} />
      <rect x="3" y="6" width="5" height="1" fill={color} />
      <rect x="4" y="7" width="3" height="1" fill={color} />
      <rect x="5" y="8" width="1" height="1" fill={color} />
      {/* crisp highlight */}
      <rect x="2" y="2" width="1" height="2" fill="#fff0eb" />
      <rect x="3" y="2" width="1" height="1" fill="#fff0eb" />
    </svg>
  );
}

export function PixelCrown({ className = 'h-3.5 w-3.5', color = '#f0b848' }: IconProps) {
  return (
    <svg viewBox="0 0 11 8" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="0" y="1" width="1" height="6" fill="#251b18" />
      <rect x="10" y="1" width="1" height="6" fill="#251b18" />
      <rect x="0" y="7" width="11" height="1" fill="#251b18" />
      <rect x="5" y="0" width="1" height="1" fill="#251b18" />
      <rect x="1" y="2" width="1" height="4" fill={color} />
      <rect x="2" y="3" width="2" height="3" fill={color} />
      <rect x="4" y="2" width="3" height="4" fill={color} />
      <rect x="5" y="1" width="1" height="1" fill="#fff3b0" />
      <rect x="7" y="3" width="2" height="3" fill={color} />
      <rect x="9" y="2" width="1" height="4" fill={color} />
      <rect x="1" y="6" width="9" height="1" fill="#9e6718" />
      <rect x="5" y="4" width="1" height="1" fill="#c23b3b" />
    </svg>
  );
}

export function PixelChevronLeft({ className = 'h-3.5 w-3.5', color = '#251b18' }: IconProps) {
  return (
    <svg viewBox="0 0 6 9" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="4" y="0" width="2" height="2" fill={color} />
      <rect x="2" y="2" width="2" height="2" fill={color} />
      <rect x="0" y="4" width="2" height="1" fill={color} />
      <rect x="2" y="5" width="2" height="2" fill={color} />
      <rect x="4" y="7" width="2" height="2" fill={color} />
    </svg>
  );
}

export function PixelChevronRight({ className = 'h-3.5 w-3.5', color = '#251b18' }: IconProps) {
  return (
    <svg viewBox="0 0 6 9" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="0" y="0" width="2" height="2" fill={color} />
      <rect x="2" y="2" width="2" height="2" fill={color} />
      <rect x="4" y="4" width="2" height="1" fill={color} />
      <rect x="2" y="5" width="2" height="2" fill={color} />
      <rect x="0" y="7" width="2" height="2" fill={color} />
    </svg>
  );
}

export function PixelArrowLeft({ className = 'h-3.5 w-3.5', color = '#251b18' }: IconProps) {
  return (
    <svg viewBox="0 0 9 7" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="3" y="0" width="1" height="1" fill={color} />
      <rect x="2" y="1" width="2" height="1" fill={color} />
      <rect x="1" y="2" width="8" height="3" fill={color} />
      <rect x="0" y="3" width="9" height="1" fill={color} />
      <rect x="2" y="5" width="2" height="1" fill={color} />
      <rect x="3" y="6" width="1" height="1" fill={color} />
    </svg>
  );
}

export function PixelPlay({ className = 'h-3 w-3', color = '#251b18' }: IconProps) {
  return (
    <svg viewBox="0 0 7 9" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="0" y="0" width="2" height="9" fill={color} />
      <rect x="2" y="1" width="2" height="7" fill={color} />
      <rect x="4" y="2" width="2" height="5" fill={color} />
      <rect x="6" y="4" width="1" height="1" fill={color} />
    </svg>
  );
}

export function PixelPause({ className = 'h-3 w-3', color = '#251b18' }: IconProps) {
  return (
    <svg viewBox="0 0 7 9" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="0" y="0" width="2" height="9" fill={color} />
      <rect x="5" y="0" width="2" height="9" fill={color} />
    </svg>
  );
}

export function PixelPlus({ className = 'h-3 w-3', color = '#251b18' }: IconProps) {
  return (
    <svg viewBox="0 0 7 7" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="2" y="0" width="3" height="7" fill={color} />
      <rect x="0" y="2" width="7" height="3" fill={color} />
    </svg>
  );
}

export function PixelVolumeOn({ className = 'h-4 w-4', color = '#251b18' }: IconProps) {
  return (
    <svg viewBox="0 0 10 9" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="0" y="3" width="2" height="3" fill={color} />
      <rect x="2" y="2" width="1" height="5" fill={color} />
      <rect x="3" y="1" width="2" height="7" fill={color} />
      <rect x="6" y="2" width="1" height="5" fill={color} />
      <rect x="8" y="1" width="1" height="7" fill={color} />
      <rect x="9" y="2" width="1" height="5" fill={color} />
    </svg>
  );
}

export function PixelVolumeOff({ className = 'h-4 w-4', color = '#251b18' }: IconProps) {
  return (
    <svg viewBox="0 0 10 9" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="0" y="3" width="2" height="3" fill={color} />
      <rect x="2" y="2" width="1" height="5" fill={color} />
      <rect x="3" y="1" width="2" height="7" fill={color} />
      <rect x="6" y="2" width="1" height="1" fill="#c23b3b" />
      <rect x="9" y="2" width="1" height="1" fill="#c23b3b" />
      <rect x="7" y="3" width="2" height="1" fill="#c23b3b" />
      <rect x="7" y="4" width="2" height="1" fill="#c23b3b" />
      <rect x="6" y="5" width="1" height="1" fill="#c23b3b" />
      <rect x="9" y="5" width="1" height="1" fill="#c23b3b" />
      <rect x="6" y="6" width="1" height="1" fill="#c23b3b" />
      <rect x="9" y="6" width="1" height="1" fill="#c23b3b" />
    </svg>
  );
}

export function PixelRefresh({ className = 'h-3 w-3', color = '#251b18' }: IconProps) {
  return (
    <svg viewBox="0 0 9 9" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="2" y="0" width="5" height="2" fill={color} />
      <rect x="6" y="2" width="2" height="2" fill={color} />
      <rect x="7" y="4" width="2" height="2" fill={color} />
      <rect x="2" y="7" width="5" height="2" fill={color} />
      <rect x="0" y="3" width="2" height="4" fill={color} />
      <rect x="1" y="1" width="2" height="2" fill={color} />
    </svg>
  );
}

export function PixelTarget({ className = 'h-3 w-3', color = 'currentColor' }: IconProps) {
  return (
    <svg viewBox="0 0 9 9" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="2" y="0" width="5" height="1" fill={color} />
      <rect x="2" y="8" width="5" height="1" fill={color} />
      <rect x="0" y="2" width="1" height="5" fill={color} />
      <rect x="8" y="2" width="1" height="5" fill={color} />
      <rect x="4" y="1" width="1" height="2" fill={color} />
      <rect x="4" y="6" width="1" height="2" fill={color} />
      <rect x="1" y="4" width="2" height="1" fill={color} />
      <rect x="6" y="4" width="2" height="1" fill={color} />
      <rect x="4" y="4" width="1" height="1" fill="#f0b848" />
    </svg>
  );
}

export function PixelClose({ className = 'h-3.5 w-3.5', color = '#251b18' }: IconProps) {
  return (
    <svg viewBox="0 0 7 7" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="0" y="0" width="2" height="2" fill={color} />
      <rect x="5" y="0" width="2" height="2" fill={color} />
      <rect x="2" y="2" width="3" height="3" fill={color} />
      <rect x="0" y="5" width="2" height="2" fill={color} />
      <rect x="5" y="5" width="2" height="2" fill={color} />
    </svg>
  );
}

export function PixelCoin({ className = 'h-3.5 w-3.5' }: IconProps) {
  return (
    <svg viewBox="0 0 9 9" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="2" y="0" width="5" height="9" fill="#251b18" />
      <rect x="0" y="2" width="9" height="5" fill="#251b18" />
      <rect x="1" y="1" width="7" height="7" fill="#251b18" />
      <rect x="2" y="1" width="5" height="7" fill="#d99a26" />
      <rect x="1" y="2" width="7" height="5" fill="#d99a26" />
      <rect x="2" y="2" width="5" height="5" fill="#f5cc58" />
      <rect x="3" y="2" width="2" height="1" fill="#fff4bd" />
      <rect x="4" y="3" width="1" height="3" fill="#b87b16" />
    </svg>
  );
}

export function PixelStar({
  className = 'h-3 w-3',
  filled = true,
  color = '#f0b848',
  emptyColor = '#524946',
}: {
  className?: string;
  filled?: boolean;
  color?: string;
  emptyColor?: string;
}) {
  const fill = filled ? color : emptyColor;
  const hi = filled ? '#fff3b0' : '#736a66';
  return (
    <svg viewBox="0 0 9 9" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="3" y="0" width="3" height="2" fill="#251b18" />
      <rect x="0" y="2" width="9" height="3" fill="#251b18" />
      <rect x="1" y="5" width="7" height="3" fill="#251b18" />
      <rect x="1" y="7" width="3" height="2" fill="#251b18" />
      <rect x="5" y="7" width="3" height="2" fill="#251b18" />
      <rect x="4" y="1" width="1" height="2" fill={fill} />
      <rect x="1" y="3" width="7" height="1" fill={fill} />
      <rect x="2" y="4" width="5" height="2" fill={fill} />
      <rect x="2" y="6" width="2" height="2" fill={fill} />
      <rect x="5" y="6" width="2" height="2" fill={fill} />
      <rect x="4" y="2" width="1" height="2" fill={hi} />
    </svg>
  );
}

export function PixelShield({ className = 'h-3.5 w-3.5', color = '#d6e3f0' }: IconProps) {
  return (
    <svg viewBox="0 0 9 10" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="1" y="0" width="7" height="2" fill="#251b18" />
      <rect x="0" y="1" width="9" height="5" fill="#251b18" />
      <rect x="1" y="6" width="7" height="2" fill="#251b18" />
      <rect x="2" y="8" width="5" height="1" fill="#251b18" />
      <rect x="3" y="9" width="3" height="1" fill="#251b18" />
      <rect x="1" y="1" width="7" height="5" fill={color} />
      <rect x="2" y="6" width="5" height="1" fill={color} />
      <rect x="3" y="7" width="3" height="1" fill={color} />
      <rect x="4" y="8" width="1" height="1" fill={color} />
      <rect x="2" y="2" width="2" height="2" fill="#ffffff" opacity="0.6" />
    </svg>
  );
}

export function PixelArrowUp({ className = 'h-3.5 w-3.5', color = '#fff7e2' }: IconProps) {
  return (
    <svg viewBox="0 0 9 9" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="4" y="0" width="1" height="1" fill={color} />
      <rect x="3" y="1" width="3" height="1" fill={color} />
      <rect x="2" y="2" width="5" height="1" fill={color} />
      <rect x="1" y="3" width="7" height="1" fill={color} />
      <rect x="3" y="4" width="3" height="5" fill={color} />
    </svg>
  );
}

export function PixelTrash({ className = 'h-3.5 w-3.5', color = '#fff7e2' }: IconProps) {
  return (
    <svg viewBox="0 0 9 9" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="3" y="0" width="3" height="1" fill={color} />
      <rect x="1" y="1" width="7" height="1" fill={color} />
      <rect x="2" y="3" width="5" height="5" fill={color} />
      <rect x="3" y="4" width="1" height="3" fill="#251b18" opacity="0.55" />
      <rect x="5" y="4" width="1" height="3" fill="#251b18" opacity="0.55" />
      <rect x="2" y="8" width="5" height="1" fill={color} />
    </svg>
  );
}

export function PixelTower({ className = 'h-3.5 w-3.5', color = '#251b18' }: IconProps) {
  return (
    <svg viewBox="0 0 9 10" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="1" y="0" width="2" height="2" fill={color} />
      <rect x="4" y="0" width="1" height="2" fill={color} />
      <rect x="6" y="0" width="2" height="2" fill={color} />
      <rect x="1" y="2" width="7" height="2" fill={color} />
      <rect x="2" y="4" width="5" height="5" fill={color} />
      <rect x="4" y="6" width="1" height="2" fill="#f0b848" />
      <rect x="1" y="9" width="7" height="1" fill={color} />
    </svg>
  );
}

export function PixelSword({ className = 'h-3.5 w-3.5' }: IconProps) {
  return (
    <svg viewBox="0 0 9 9" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="6" y="0" width="3" height="3" fill="#251b18" />
      <rect x="4" y="2" width="3" height="3" fill="#251b18" />
      <rect x="2" y="4" width="3" height="3" fill="#251b18" />
      <rect x="7" y="1" width="1" height="1" fill="#f2f6fa" />
      <rect x="6" y="2" width="1" height="1" fill="#d0dae6" />
      <rect x="5" y="3" width="1" height="1" fill="#b4c2d1" />
      <rect x="4" y="4" width="1" height="1" fill="#90a0b2" />
      <rect x="1" y="4" width="2" height="1" fill="#e8b948" />
      <rect x="4" y="7" width="1" height="2" fill="#e8b948" />
      <rect x="2" y="5" width="2" height="2" fill="#e8b948" />
      <rect x="0" y="7" width="2" height="2" fill="#694224" />
    </svg>
  );
}

export function PixelBolt({ className = 'h-3 w-3', color = '#f5cc58' }: IconProps) {
  return (
    <svg viewBox="0 0 7 9" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="3" y="0" width="3" height="2" fill={color} />
      <rect x="2" y="2" width="3" height="2" fill={color} />
      <rect x="1" y="4" width="5" height="1" fill={color} />
      <rect x="2" y="5" width="3" height="2" fill={color} />
      <rect x="1" y="7" width="2" height="2" fill={color} />
    </svg>
  );
}

export function PixelMap({ className = 'h-3.5 w-3.5', color = '#251b18' }: IconProps) {
  return (
    <svg viewBox="0 0 11 9" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="0" y="1" width="1" height="7" fill={color} />
      <rect x="10" y="1" width="1" height="7" fill={color} />
      <rect x="1" y="0" width="3" height="1" fill={color} />
      <rect x="4" y="1" width="3" height="1" fill={color} />
      <rect x="7" y="0" width="3" height="1" fill={color} />
      <rect x="1" y="8" width="3" height="1" fill={color} />
      <rect x="4" y="7" width="3" height="1" fill={color} />
      <rect x="7" y="8" width="3" height="1" fill={color} />
      <rect x="1" y="1" width="3" height="7" fill="#fff7e2" />
      <rect x="4" y="2" width="3" height="5" fill="#d9c6a3" />
      <rect x="7" y="1" width="3" height="7" fill="#fff7e2" />
      <rect x="2" y="3" width="2" height="1" fill="#c73f3a" />
      <rect x="5" y="4" width="2" height="1" fill="#4e914a" />
      <rect x="8" y="3" width="1" height="2" fill="#c73f3a" />
    </svg>
  );
}

export function PixelGem({ className = 'h-3.5 w-3.5', color = '#4ec4f7' }: IconProps) {
  return (
    <svg viewBox="0 0 9 9" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="2" y="0" width="5" height="1" fill="#251b18" />
      <rect x="1" y="1" width="1" height="1" fill="#251b18" />
      <rect x="7" y="1" width="1" height="1" fill="#251b18" />
      <rect x="0" y="2" width="1" height="2" fill="#251b18" />
      <rect x="8" y="2" width="1" height="2" fill="#251b18" />
      <rect x="1" y="4" width="1" height="1" fill="#251b18" />
      <rect x="7" y="4" width="1" height="1" fill="#251b18" />
      <rect x="2" y="5" width="1" height="1" fill="#251b18" />
      <rect x="6" y="5" width="1" height="1" fill="#251b18" />
      <rect x="3" y="6" width="1" height="1" fill="#251b18" />
      <rect x="5" y="6" width="1" height="1" fill="#251b18" />
      <rect x="4" y="7" width="1" height="1" fill="#251b18" />
      <rect x="2" y="1" width="5" height="1" fill="#b8f2ff" />
      <rect x="1" y="2" width="7" height="2" fill={color} />
      <rect x="2" y="4" width="5" height="1" fill={color} />
      <rect x="3" y="5" width="3" height="1" fill="#207ab8" />
      <rect x="4" y="6" width="1" height="1" fill="#207ab8" />
      <rect x="2" y="2" width="2" height="1" fill="#ffffff" />
    </svg>
  );
}

export function PixelCard({ className = 'h-3.5 w-3.5', color = '#e898f5' }: IconProps) {
  return (
    <svg viewBox="0 0 9 10" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="1" y="0" width="7" height="10" fill="#251b18" />
      <rect x="2" y="1" width="5" height="8" fill="#fff7e2" />
      <rect x="3" y="2" width="3" height="6" fill={color} />
      <rect x="4" y="3" width="1" height="4" fill="#fff9e8" />
      <rect x="3" y="4" width="3" height="2" fill="#fff9e8" />
    </svg>
  );
}

export function PixelGear({ className = 'h-3.5 w-3.5', color = '#251b18' }: IconProps) {
  return (
    <svg viewBox="0 0 9 9" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="3" y="0" width="3" height="2" fill={color} />
      <rect x="3" y="7" width="3" height="2" fill={color} />
      <rect x="0" y="3" width="2" height="3" fill={color} />
      <rect x="7" y="3" width="2" height="3" fill={color} />
      <rect x="1" y="1" width="2" height="2" fill={color} />
      <rect x="6" y="1" width="2" height="2" fill={color} />
      <rect x="1" y="6" width="2" height="2" fill={color} />
      <rect x="6" y="6" width="2" height="2" fill={color} />
      <rect x="2" y="2" width="5" height="5" fill={color} />
      <rect x="3" y="3" width="3" height="3" fill="#fff9e8" />
    </svg>
  );
}


