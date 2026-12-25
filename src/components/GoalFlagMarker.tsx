const INK = '#251b18';

interface GoalFlagMarkerProps {
  x: number;
  y: number;
  elapsed: number;
  hitFlash: number;
}

/**
 * Crisp medieval pixel-art waving Goal Flag replacing the old monster castle.
 * Enemies crossing past this flag subtract player HP and trigger a flash/shake.
 */
export function GoalFlagMarker({ x, y, elapsed, hitFlash }: GoalFlagMarkerProps) {
  const waveStep = Math.round(Math.sin(elapsed * 5.2) * 1.4) * 4;
  const shakeX = hitFlash > 0.05 ? Math.round(Math.sin(elapsed * 72) * hitFlash * 2) * 2 : 0;
  const isFlashing = hitFlash > 0.2;
  const flagMain = isFlashing ? '#f0c850' : '#a8343c';
  const flagHi = isFlashing ? '#fff3b0' : '#d15654';
  const heartFill = isFlashing ? '#a8343c' : '#f5efe6';

  return (
    <g transform={`translate(${(x + shakeX).toFixed(0)}, ${y.toFixed(0)})`} shapeRendering="crispEdges">
      {/* Stepped pixel shadow */}
      <rect x="-12" y="4" width="28" height="8" fill="rgba(22, 18, 14, 0.36)" />
      {/* Pixel stone base socket */}
      <rect x="-10" y="0" width="20" height="8" fill="#69757e" stroke={INK} strokeWidth="2" />
      <rect x="-8" y="0" width="12" height="4" fill="#9daab3" />

      {/* Hit ripple ring when enemy slips past flag */}
      {hitFlash > 0.08 ? (
        <rect
          x={-16 - Math.round((1 - hitFlash) * 20)}
          y={-4 - Math.round((1 - hitFlash) * 8)}
          width={32 + Math.round((1 - hitFlash) * 40)}
          height={16 + Math.round((1 - hitFlash) * 16)}
          fill="none"
          stroke="#d15654"
          strokeWidth="4"
          opacity={hitFlash.toFixed(2)}
        />
      ) : null}

      {/* Sturdy pixel timber pole */}
      <rect x="-4" y="-56" width="8" height="58" fill={INK} />
      <rect x="-2" y="-54" width="4" height="54" fill="#8a5e34" />
      <rect x="-2" y="-54" width="2" height="54" fill="#a87644" />

      {/* Stepped pixel waving pennant */}
      <rect x="2" y="-54" width="16" height="24" fill={flagMain} stroke={INK} strokeWidth="2" />
      <rect x="16" y={-52 + waveStep * 0.5} width="12" height="20" fill={flagMain} stroke={INK} strokeWidth="2" />
      <rect x="26" y={-48 + waveStep} width="10" height="12" fill={flagMain} stroke={INK} strokeWidth="2" />
      {/* Top cloth highlight pixels */}
      <rect x="4" y="-52" width="12" height="4" fill={flagHi} />
      <rect x="18" y={-50 + waveStep * 0.5} width="8" height="4" fill={flagHi} />

      {/* Crisp pixel heart emblem inside banner */}
      <rect x="8" y="-46" width="4" height="4" fill={heartFill} />
      <rect x="14" y="-46" width="4" height="4" fill={heartFill} />
      <rect x="8" y="-42" width="10" height="4" fill={heartFill} />
      <rect x="10" y="-38" width="6" height="4" fill={heartFill} />

      {/* Pixel brass finial ball */}
      <rect x="-5" y="-64" width="10" height="10" fill={INK} />
      <rect x="-3" y="-62" width="6" height="6" fill="#e8c448" />
      <rect x="-3" y="-62" width="3" height="3" fill="#fff3b0" />
    </g>
  );
}

/** Crisp pixel-art start-of-road directional chevron */
export function StartMarkerDot({ x, y, angleDeg = 0 }: { x: number; y: number; angleDeg?: number }) {
  return (
    <g
      transform={`translate(${Math.round(x)}, ${Math.round(y)}) rotate(${angleDeg.toFixed(0)})`}
      shapeRendering="crispEdges"
    >
      <rect x="-10" y="-10" width="20" height="20" fill="rgba(245, 239, 228, 0.82)" stroke={INK} strokeWidth="3" />
      <rect x="-5" y="-6" width="4" height="12" fill="#a8343c" />
      <rect x="-1" y="-4" width="4" height="8" fill="#d15654" />
      <rect x="3" y="-2" width="4" height="4" fill="#d15654" />
    </g>
  );
}
