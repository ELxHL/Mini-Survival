const INK = '#1e120e';

interface GoalFlagMarkerProps {
  x: number;
  y: number;
  elapsed: number;
  hitFlash: number;
}

/**
 * Smooth 2D cel-shaded waving Goal Flag.
 * Enemies crossing past this flag subtract player HP and trigger a flash/shake.
 */
export function GoalFlagMarker({ x, y, elapsed, hitFlash }: GoalFlagMarkerProps) {
  const wave = Math.sin(elapsed * 5.2) * 3.5;
  const shakeX = hitFlash > 0.05 ? Math.sin(elapsed * 72) * hitFlash * 3.5 : 0;
  const isFlashing = hitFlash > 0.2;
  const flagMain = isFlashing ? '#f5cf58' : '#bf363b';
  const flagHi = isFlashing ? '#fff5be' : '#df5d56';
  const heartFill = isFlashing ? '#a8343c' : '#fff8ec';

  return (
    <g transform={`translate(${(x + shakeX).toFixed(1)}, ${y.toFixed(1)})`} strokeLinejoin="round" strokeLinecap="round">
      <ellipse cx="0" cy="6" rx="16" ry="6" fill="rgba(22, 16, 12, 0.34)" />
      <ellipse cx="0" cy="3" rx="12" ry="5.5" fill="#7c756d" stroke={INK} strokeWidth="2.8" />
      <ellipse cx="-2" cy="1.5" rx="6" ry="2.5" fill="#b4aa9d" opacity="0.7" />

      {hitFlash > 0.08 ? (
        <ellipse
          cx="0"
          cy="3"
          rx={14 + (1 - hitFlash) * 24}
          ry={7 + (1 - hitFlash) * 11}
          fill="none"
          stroke="#e5524b"
          strokeWidth="3.5"
          opacity={hitFlash.toFixed(2)}
        />
      ) : null}

      {/* Timber pole */}
      <rect x="-3.5" y="-58" width="7" height="60" rx="3.5" fill="#8f6036" stroke={INK} strokeWidth="2.6" />
      <line x1="-1.2" y1="-55" x2="-1.2" y2="-3" stroke="#bf8a52" strokeWidth="1.6" />

      {/* Waving curved pennant */}
      <path
        d={`M 2 -54 Q 16 ${-58 + wave * 0.45} 34 ${-51 + wave} Q 29 ${-43 + wave * 0.7} 34 ${-34 + wave} Q 16 ${-29 + wave * 0.4} 2 -30 Z`}
        fill={flagMain}
        stroke={INK}
        strokeWidth="2.8"
      />
      <path
        d={`M 4 -51 Q 16 ${-55 + wave * 0.45} 30 ${-49 + wave} L 28 ${-44 + wave * 0.7} Q 15 ${-48 + wave * 0.35} 4 -45 Z`}
        fill={flagHi}
        opacity="0.75"
      />

      {/* Crisp heart emblem */}
      <path
        d={`M 14 ${-37 + wave * 0.25} C 10 ${-40 + wave * 0.25} 8 ${-44 + wave * 0.25} 11 ${-46 + wave * 0.25} C 12.6 ${-47 + wave * 0.25} 13.8 ${-45.6 + wave * 0.25} 14 ${-44.2 + wave * 0.25} C 14.2 ${-45.6 + wave * 0.25} 15.4 ${-47 + wave * 0.25} 17 ${-46 + wave * 0.25} C 20 ${-44 + wave * 0.25} 18 ${-40 + wave * 0.25} 14 ${-37 + wave * 0.25} Z`}
        fill={heartFill}
      />

      {/* Brass finial orb */}
      <circle cx="0" cy="-61" r="6" fill="#ecc043" stroke={INK} strokeWidth="2.6" />
      <circle cx="-2" cy="-63" r="2" fill="#fff6bd" />
    </g>
  );
}

/** Smooth 2D cel-shaded start-of-road directional badge */
export function StartMarkerDot({ x, y, angleDeg = 0 }: { x: number; y: number; angleDeg?: number }) {
  return (
    <g
      transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${angleDeg.toFixed(0)})`}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <circle cx="0" cy="0" r="12" fill="#fff5df" stroke={INK} strokeWidth="3" />
      <path d="M -4 -6 L 5 0 L -4 6 Z" fill="#c93b34" stroke={INK} strokeWidth="2" />
    </g>
  );
}
