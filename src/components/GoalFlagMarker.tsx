const INK = '#2a221d';

interface GoalFlagMarkerProps {
  x: number;
  y: number;
  elapsed: number;
  hitFlash: number;
}

/**
 * Clean minimal waving Goal Flag replacing the old monster castle.
 * Enemies crossing past this flag subtract player HP and trigger a red shake/flash.
 */
export function GoalFlagMarker({ x, y, elapsed, hitFlash }: GoalFlagMarkerProps) {
  const wave = Math.sin(elapsed * 5.2) * 3.2;
  const shakeX = hitFlash > 0.05 ? Math.sin(elapsed * 72) * hitFlash * 5 : 0;
  const isFlashing = hitFlash > 0.2;
  const flagFill = isFlashing ? '#fef08a' : '#ef4444';

  return (
    <g transform={`translate(${(x + shakeX).toFixed(1)}, ${y.toFixed(1)})`}>
      {/* Soft shadow on the road */}
      <ellipse cx="3" cy="6" rx="18" ry="6.5" fill="rgba(26, 20, 14, 0.34)" />

      {/* Grounded stone socket */}
      <ellipse cx="0" cy="4" rx="10" ry="4.6" fill="#94a3b8" stroke={INK} strokeWidth="2.4" />

      {/* Hit ripple ring when monster slips past the flag */}
      {hitFlash > 0.08 ? (
        <ellipse
          cx="0"
          cy="4"
          rx={(18 + (1 - hitFlash) * 28).toFixed(1)}
          ry={(8 + (1 - hitFlash) * 12).toFixed(1)}
          fill="none"
          stroke="#ef4444"
          strokeWidth="3.2"
          opacity={hitFlash.toFixed(2)}
        />
      ) : null}

      {/* Sturdy timber flagpole */}
      <line x1="0" y1="3" x2="0" y2="-54" stroke={INK} strokeWidth="7.5" strokeLinecap="round" />
      <line x1="0" y1="3" x2="0" y2="-54" stroke="#b07a45" strokeWidth="3.4" strokeLinecap="round" />

      {/* Fluttering crimson pennant */}
      <path
        d={`M 1 -52 Q 16 ${(-55 + wave * 0.7).toFixed(1)} 36 ${(-44 + wave).toFixed(1)} Q 18 ${(-31 + wave * 0.5).toFixed(1)} 1 -28 Z`}
        fill={flagFill}
        stroke={INK}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      {/* Crisp white shield/heart emblem inside flag */}
      <path
        d={`M 13 -42.5 C 13 -45 16.2 -46 17.6 -43.6 C 19 -46 22.2 -45 22.2 -42.5 C 22.2 -39.5 17.6 -36.8 17.6 -36.8 C 17.6 -36.8 13 -39.5 13 -42.5 Z`}
        fill={isFlashing ? '#ef4444' : '#fffdf5'}
      />

      {/* Brass finial ball */}
      <circle cx="0" cy="-56" r="4.4" fill="#facc15" stroke={INK} strokeWidth="2.2" />
    </g>
  );
}

/** Minimal clean start-of-road chevron (replaces heavy monster spawn gate) */
export function StartMarkerDot({ x, y, angleDeg = 0 }: { x: number; y: number; angleDeg?: number }) {
  return (
    <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${angleDeg.toFixed(1)})`}>
      <circle cx="0" cy="0" r="10" fill="rgba(255, 250, 240, 0.72)" stroke={INK} strokeWidth="2.2" />
      <polygon points="-3,-4.5 5,0 -3,4.5" fill="#dc2626" />
    </g>
  );
}
