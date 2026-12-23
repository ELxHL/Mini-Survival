import { getArcherSpreadAngles } from '../game/roadMotion';
import { evalBowStringVibration } from '../game/geoArcherEngine';

interface SimpleSvgArcherTowerProps {
  level: 1 | 2 | 3;
  /** Direction archer faces (1 = right, -1 = left) */
  facing: 1 | -1;
  /** Aim angle in degrees relative to facing horizontal */
  aimAngleDeg: number;
  /** 0 (relaxed) -> 1 (fully drawn back) */
  drawProgress: number;
  /** Seconds since last shot for damped bowstring twang vibration */
  stringVibTime: number;
  /** Recoil kick distance in SVG units */
  recoilOffset: number;
  /** Elapsed time in seconds for idle bob, blink & flag wave */
  elapsed: number;
  /** 0..1 build drop-in elasticity */
  buildAnim: number;
  /** 0..1 brief flash when upgrading */
  upgradePulse: number;
}

const INK = '#2b221e';

/**
 * Minimalist, adorable flat-vector SVG Archer Tower ("Tháp Cung · Phổ biến").
 * Inspired by Kurzgesagt / Clash Mini / clean indie storybook UI:
 * - Bold consistent warm-dark outlines, flat 2-tone cel shading, zero messy textures.
 * - Simple low-detail chibi archer (round hood, tiny oval eyes, blush dots, NO ugly nose/hands/fingers).
 * - Fixed physical tower footprint across levels 1 -> 2 -> 3 (arrows grow 1 -> 2 -> 3).
 */
export function SimpleSvgArcherTower({
  level,
  facing,
  aimAngleDeg,
  drawProgress,
  stringVibTime,
  recoilOffset,
  elapsed,
  buildAnim,
  upgradePulse,
}: SimpleSvgArcherTowerProps) {
  // Elastic settle on build/rebuild, ALWAYS converging to scale(1) for all levels
  const scale =
    buildAnim >= 1
      ? 1
      : 1 - Math.pow(2, -8 * buildAnim) * Math.cos(buildAnim * Math.PI * 2.4) * 0.24;

  // Natural gentle idle breathing & blinking
  const idleBobY = Math.sin(elapsed * 3.1) * 1.4;
  const blinkCycle = elapsed % 3.6;
  const isBlinking = blinkCycle > 3.44 && blinkCycle < 3.56;
  const flagSkew = Math.sin(elapsed * 4.8) * 6;

  // Bow & string geometry in archer's shoulder-local coords
  const draw = Math.max(0, Math.min(1, drawProgress));
  const vib = evalBowStringVibration(stringVibTime) * 4.6;
  const clampedAim = Math.max(-36, Math.min(36, aimAngleDeg));
  const bowFrontX = 18 - draw * 1.5;
  const tipX = 7 - draw * 4.5;
  const tipY = 17 - draw * 1.8;
  const stringMidX = 6 - draw * 11 + vib;
  const spreadDegs = getArcherSpreadAngles(level);

  return (
    <g transform={`scale(${scale.toFixed(4)})`}>
      {/* Soft grounded shadow */}
      <ellipse cx="0" cy="40" rx="34" ry="10.5" fill="rgba(42, 68, 28, 0.28)" />

      {/* Subtle Common (Phổ biến) stone ring glow on upgrade */}
      {upgradePulse > 0.04 ? (
        <ellipse
          cx="0"
          cy="38"
          rx={36 + (1 - upgradePulse) * 26}
          ry={12 + (1 - upgradePulse) * 9}
          fill="none"
          stroke="#f8fafc"
          strokeWidth={3.5 * upgradePulse}
          opacity={upgradePulse * 0.85}
        />
      ) : null}

      {/* ---- Simple Storybook Stone & Timber Tower Base (FIXED size for L1-L3) ---- */}
      {/* Rounded stone footing */}
      <rect
        x="-28"
        y="25"
        width="56"
        height="15"
        rx="7.5"
        fill="#b8c0c9"
        stroke={INK}
        strokeWidth="3"
      />
      <rect x="-24" y="27" width="22" height="5" rx="2.5" fill="#d7dde4" />

      {/* 2 sturdy rounded wooden legs + crisp X-brace */}
      <line x1="-18" y1="26" x2="-15" y2="-1" stroke={INK} strokeWidth="10" strokeLinecap="round" />
      <line x1="-18" y1="26" x2="-15" y2="-1" stroke="#9e6d43" strokeWidth="5.2" strokeLinecap="round" />
      <line x1="18" y1="26" x2="15" y2="-1" stroke={INK} strokeWidth="10" strokeLinecap="round" />
      <line x1="18" y1="26" x2="15" y2="-1" stroke="#895c36" strokeWidth="5.2" strokeLinecap="round" />

      {/* Simple clean X-crossbeam */}
      <line x1="-16" y1="23" x2="16" y2="2" stroke={INK} strokeWidth="6.5" strokeLinecap="round" />
      <line x1="-16" y1="23" x2="16" y2="2" stroke="#b37f50" strokeWidth="2.8" strokeLinecap="round" />
      <line x1="16" y1="23" x2="-16" y2="2" stroke={INK} strokeWidth="6.5" strokeLinecap="round" />
      <line x1="16" y1="23" x2="-16" y2="2" stroke="#b37f50" strokeWidth="2.8" strokeLinecap="round" />

      {/* Tiny cute waving pennant flag on back-left corner pole (always visible clear of hood) */}
      <g transform="translate(-26, -8)">
        <line x1="0" y1="6" x2="0" y2="-40" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
        <g transform={`translate(1.5, -38) skewY(${flagSkew.toFixed(1)})`}>
          <path
            d="M0,0 L16,4.2 L0,10 Z"
            fill={level === 3 ? '#f59e0b' : level === 2 ? '#3b82f6' : '#dc4c46'}
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </g>
        <circle cx="0" cy="-41" r="2.4" fill="#e5b869" stroke={INK} strokeWidth="1.6" />
      </g>

      {/* Wooden platform floor (behind archer's feet) */}
      <rect
        x="-27"
        y="-7"
        width="54"
        height="11"
        rx="5.5"
        fill="#a87346"
        stroke={INK}
        strokeWidth="3"
      />
      <rect x="-23" y="-5" width="26" height="4" rx="2" fill="#cb9563" />

      {/* ---- Simple, Cute, Low-Detail Chibi Archer Standing on Deck ---- */}
      <g transform={`translate(0, ${(-7 + idleBobY).toFixed(2)}) scale(${facing}, 1)`}>
        <g transform={`translate(${(-recoilOffset * 0.45).toFixed(2)}, 0)`}>
          {/* Cute little pointed hood tail gently swaying behind head */}
          <path
            d="M-9,-30 Q-16,-29 -17,-23 Q-12,-22 -8,-25 Z"
            fill="#3a7d52"
            stroke={INK}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {/* Tiny quiver peeking behind shoulder */}
          <g transform="translate(-8, -14) rotate(-22)">
            <rect x="-3" y="-9" width="6" height="12" rx="2.5" fill="#8b5a34" stroke={INK} strokeWidth="2.2" />
            <line x1="-1.5" y1="-9" x2="-2.2" y2="-14" stroke="#f1f5f9" strokeWidth="2" strokeLinecap="round" />
            <line x1="1.8" y1="-9" x2="2.4" y2="-13.5" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" />
          </g>

          {/* Simple rounded capsule tunic body (zero cluttered armor/belts!) */}
          <rect
            x="-9.5"
            y="-18"
            width="19"
            height="19"
            rx="8.5"
            fill="#479662"
            stroke={INK}
            strokeWidth="2.8"
          />
          {/* Quiet warm leather sash dot/belt */}
          <rect x="-9" y="-7.5" width="18" height="4" rx="2" fill="#7c502f" stroke={INK} strokeWidth="1.6" />
          <rect x="-2" y="-8" width="5" height="5" rx="1.4" fill="#f1d07a" stroke={INK} strokeWidth="1.4" />

          {/* Clean big round head (friendly chibi silhouette!) */}
          <circle cx="0" cy="-27" r="11.5" fill="#f9d2ab" stroke={INK} strokeWidth="2.8" />

          {/* Smooth simple green hood cap covering top/back of head */}
          <path
            d="M-11.8,-25.5 C-13,-36 -5,-41.5 3.5,-39 C8.5,-37.5 11.5,-33 11.2,-27.5 C7,-32.5 -2,-33 -8.2,-27 Z"
            fill="#479662"
            stroke={INK}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          {/* Soft cel highlight on hood */}
          <path
            d="M-6,-35.5 Q0,-38.2 5.5,-35.5"
            fill="none"
            stroke="#78c68f"
            strokeWidth="2.2"
            strokeLinecap="round"
          />

          {/* Ultra-simple friendly eyes & tiny rosy cheeks (zero creepy noses/mouths!) */}
          {isBlinking ? (
            <>
              <line x1="-1.5" y1="-25.2" x2="2" y2="-25.2" stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
              <line x1="5" y1="-25.2" x2="8.2" y2="-25.2" stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
            </>
          ) : (
            <>
              <ellipse cx="0.6" cy="-25.5" rx="1.6" ry="2.2" fill={INK} />
              <ellipse cx="6.6" cy="-25.5" rx="1.6" ry="2.2" fill={INK} />
            </>
          )}
          <circle cx="-2.2" cy="-22.2" r="1.7" fill="#f29b8f" opacity="0.72" />
          <circle cx="8.6" cy="-22.2" r="1.6" fill="#f29b8f" opacity="0.72" />

          {/* ---- Aiming Simple Curved Wooden Bow & Elastic String ---- */}
          <g transform={`translate(2, -12.5) rotate(${clampedAim.toFixed(1)})`}>
            {/* Elastic bowstring */}
            <path
              d={
                Math.abs(vib) > 0.15 && draw < 0.05
                  ? `M${tipX},${-tipY} Q${stringMidX},0 ${tipX},${tipY}`
                  : `M${tipX},${-tipY} L${stringMidX},0 L${tipX},${tipY}`
              }
              fill="none"
              stroke={draw > 0.72 ? '#fef08a' : '#f8fafc'}
              strokeWidth="2.2"
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {/* Clean rounded wooden bow arc */}
            <path
              d={`M${tipX},${-tipY} Q${bowFrontX + 4},${(-tipY * 0.52).toFixed(1)} ${bowFrontX},0 Q${bowFrontX + 4},${(tipY * 0.52).toFixed(1)} ${tipX},${tipY}`}
              fill="none"
              stroke={INK}
              strokeWidth="7.2"
              strokeLinecap="round"
            />
            <path
              d={`M${tipX},${-tipY} Q${bowFrontX + 4},${(-tipY * 0.52).toFixed(1)} ${bowFrontX},0 Q${bowFrontX + 4},${(tipY * 0.52).toFixed(1)} ${tipX},${tipY}`}
              fill="none"
              stroke="#c78d52"
              strokeWidth="3.6"
              strokeLinecap="round"
            />

            {/* Simple round mitten hand holding grip (no ugly fingers!) */}
            <circle cx={bowFrontX - 1} cy="0" r="3.6" fill="#f9d2ab" stroke={INK} strokeWidth="2.2" />

            {/* Nocked crisp arrow(s) — strictly 1 at L1, 2 at L2, 3 at L3! */}
            {spreadDegs.map((deg) => (
              <g key={deg} transform={`rotate(${(deg * 0.5).toFixed(1)})`}>
                <line
                  x1={stringMidX}
                  y1="0"
                  x2={stringMidX + 20}
                  y2="0"
                  stroke="#5e3a1f"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <polygon
                  points={`${stringMidX + 25},0 ${stringMidX + 18},-3.5 ${stringMidX + 18},3.5`}
                  fill={draw > 0.72 ? '#fef08a' : '#eef2f6'}
                  stroke={INK}
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
                <polygon
                  points={`${stringMidX + 2},0 ${stringMidX - 3},-2.8 ${stringMidX - 3},2.8`}
                  fill="#dc4c46"
                />
              </g>
            ))}
          </g>
        </g>
      </g>

      {/* Low wooden front parapet railing (keeps archer cleanly grounded inside tower!) */}
      <rect
        x="-26"
        y="-6"
        width="52"
        height="10.5"
        rx="4"
        fill="#be8857"
        stroke={INK}
        strokeWidth="2.8"
      />
      {/* Vertical wooden balustrade posts */}
      {[-15, 0, 15].map((px) => (
        <line
          key={px}
          x1={px}
          y1="-5"
          x2={px}
          y2="3.5"
          stroke={INK}
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.45"
        />
      ))}

      {/* Subtle Common-tier level stars neatly tucked along lower beam (fixed tower size!) */}
      <g transform="translate(0, 16)">
        <rect
          x="-20"
          y="-7.5"
          width="40"
          height="13.5"
          rx="6.75"
          fill="#2d3748"
          stroke="#94a3b8"
          strokeWidth="1.8"
        />
        {[1, 2, 3].map((idx) => {
          const sx = (idx - 2) * 11;
          const filled = idx <= level;
          return (
            <path
              key={idx}
              transform={`translate(${sx}, -0.8)`}
              d="M0,-4.4 L1.3,-1.4 L4.6,-1.1 L2.1,1 L2.9,4.2 L0,2.5 L-2.9,4.2 L-2.1,1 L-4.6,-1.1 L-1.3,-1.4 Z"
              fill={filled ? '#fbbf24' : '#475569'}
              stroke={filled ? '#92400e' : '#334155'}
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
          );
        })}
      </g>
    </g>
  );
}
