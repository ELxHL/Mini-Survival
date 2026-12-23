import { GAME_ASSETS } from '../game/assetManifest';
import type { TowerTypeId } from '../game/towerData';

interface TowerUnitProps {
  typeId: TowerTypeId;
  level: 1 | 2 | 3;
  /** Direction character faces (-1 = left, 1 = right) */
  facing?: 1 | -1;
  /** Counter bumped whenever tower fires to trigger recoil/flash */
  shotPulse?: number;
  /** Simplified sizing for dock thumbnails */
  compact?: boolean;
  /** Aim angle in degrees for cannon barrel / bow */
  aimAngleDeg?: number;
}

/**
 * Hand-painted empty tower base (WebP) paired with a simple, clean, low-detail
 * animated defender standing visibly on top.
 *
 * IMPORTANT: Never put CSS `td-anim-*` classes directly on SVG `<g transform="...">`
 * positioning wrappers — CSS `transform` overrides SVG `transform` attributes!
 * Every animation class lives strictly on an inner `<g>`.
 *
 * Tower physical dimensions STAY FIXED across levels 1 -> 2 -> 3 (no growth on upgrade).
 */
export function TowerUnit({
  typeId,
  level,
  facing = 1,
  shotPulse = 0,
  compact = false,
  aimAngleDeg = -8,
}: TowerUnitProps) {
  const isFiring = shotPulse > 0;
  const clampedAim = Math.max(-28, Math.min(28, aimAngleDeg));

  return (
    <span className="relative block h-full w-full select-none">
      {/* Subtle golden ground shimmer ONLY at Max Level 3 (same tower size, zero scaling) */}
      {level === 3 && !compact ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[-4%] left-1/2 h-[22%] w-[92%] -translate-x-1/2 rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(251, 191, 36, 0.55) 0%, rgba(251, 191, 36, 0) 72%)',
          }}
        />
      ) : null}

      {/* Hand-painted empty tower structure (FIXED size for level 1, 2, 3) */}
      <img
        src={GAME_ASSETS.towers[typeId]}
        alt=""
        draggable={false}
        decoding="async"
        className="pointer-events-none block h-full w-full object-contain object-bottom drop-shadow-[0_3px_4px_rgba(18,32,16,0.38)]"
      />

      {/* Simple, low-detail, bold-outlined animated defender standing on open deck */}
      <svg
        viewBox="0 0 120 110"
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 overflow-visible"
        style={{
          width: typeId === 'cannon' ? '92%' : '84%',
          bottom: typeId === 'archer' ? '63%' : typeId === 'cannon' ? '64%' : '71%',
        }}
      >
        {typeId === 'archer' ? (
          <g>
            {/* Waving crimson pennant flag pole mounted on back-left rail */}
            <g transform="translate(22, 94)">
              <line x1="0" y1="0" x2="0" y2="-66" stroke="#4f2f16" strokeWidth="4.5" strokeLinecap="round" />
              <g transform="translate(1, -63)">
                <g className="td-anim-flag">
                  <path
                    d="M0,0 L28,7 L0,16 Z"
                    fill={level === 3 ? '#f59e0b' : '#dc3535'}
                    stroke="#2a1612"
                    strokeWidth="2.8"
                    strokeLinejoin="round"
                  />
                </g>
              </g>
            </g>

            {/* Simple chibi Archer standing solidly on wooden platform */}
            <g transform={`translate(62, 94) scale(${facing}, 1)`}>
              <g className="td-anim-bob">
                {/* Tiny quiver showing arrow fletchings matching level (1, 2, or 3) */}
                <g transform="translate(-16, -34) rotate(-20)">
                  <rect x="-5" y="-12" width="10" height="24" rx="2.5" fill="#7c4a21" stroke="#26170c" strokeWidth="2.6" />
                  <line x1="-2" y1="-12" x2="-3" y2="-21" stroke="#e53e3e" strokeWidth="3.2" strokeLinecap="round" />
                  {level >= 2 ? (
                    <line x1="3" y1="-12" x2="4" y2="-22" stroke="#f6ad55" strokeWidth="3.2" strokeLinecap="round" />
                  ) : null}
                  {level >= 3 ? (
                    <line x1="0" y1="-12" x2="0" y2="-24" stroke="#fef08a" strokeWidth="3.2" strokeLinecap="round" />
                  ) : null}
                </g>

                {/* Simple dark brown cloak */}
                <path
                  d="M-13,-34 Q-20,-10 -15,0 L12,0 L10,-34 Z"
                  fill="#5c3a21"
                  stroke="#26170c"
                  strokeWidth="2.8"
                  strokeLinejoin="round"
                />
                {/* Simple green tunic body */}
                <rect
                  x="-11"
                  y="-34"
                  width="22"
                  height="26"
                  rx="6"
                  fill={level === 3 ? '#1e6e5c' : '#2d7a47'}
                  stroke="#1c291e"
                  strokeWidth="2.8"
                />
                <rect x="-11" y="-17" width="22" height="5" fill="#4f2f16" />
                <rect x="-3" y="-18" width="6" height="6" rx="1" fill="#f0c450" stroke="#26170c" strokeWidth="1.5" />

                {/* Simple boots */}
                <rect x="-9" y="-9" width="8" height="10" rx="3" fill="#3f2614" stroke="#1e1209" strokeWidth="2.4" />
                <rect x="2" y="-9" width="8" height="10" rx="3" fill="#3f2614" stroke="#1e1209" strokeWidth="2.4" />

                {/* Simple rounded head + minimal dot eyes */}
                <circle cx="0" cy="-48" r="14" fill="#f7cfb0" stroke="#2b1b11" strokeWidth="3" />
                <path
                  d="M-15,-51 Q-1,-72 16,-52 Q2,-46 -15,-51 Z"
                  fill={level === 3 ? '#1e6e5c' : '#286e3e'}
                  stroke="#1a291c"
                  strokeWidth="2.8"
                  strokeLinejoin="round"
                />
                <path
                  d="M-11,-59 Q-22,-71 -8,-74 Q-7,-65 -11,-59 Z"
                  fill={level === 3 ? '#fbbf24' : '#e04236'}
                  stroke="#2b1b11"
                  strokeWidth="2"
                />
                <circle cx="5" cy="-46" r="2.3" fill="#1f1510" />
                <circle cx="-2" cy="-46" r="2.1" fill="#1f1510" />

                {/* Bow arm + simple curved wooden bow that aims & recoils inside wrapper */}
                <g transform={`translate(4, -26) rotate(${clampedAim})`}>
                  <g key={shotPulse} className={isFiring ? 'td-anim-recoil' : ''}>
                    <line x1="0" y1="0" x2="18" y2="0" stroke="#2d7a47" strokeWidth="6" strokeLinecap="round" />
                    <path
                      d="M17,-20 Q32,0 17,20"
                      fill="none"
                      stroke="#8f5425"
                      strokeWidth="4.6"
                      strokeLinecap="round"
                    />
                    <polyline points="17,-20 8,0 17,20" fill="none" stroke="#fff7e2" strokeWidth="1.9" />
                    <line x1="8" y1="0" x2="31" y2="0" stroke="#4f2f16" strokeWidth="2.8" strokeLinecap="round" />
                    <polygon points="36,0 28,-4 28,4" fill="#e5e9ed" stroke="#23282e" strokeWidth="1.6" />
                    <circle cx="19" cy="0" r="3.6" fill="#f7cfb0" stroke="#2b1b11" strokeWidth="2" />
                  </g>
                </g>
              </g>
            </g>
          </g>
        ) : typeId === 'cannon' ? (
          <g>
            {/* Simple artillery Gunner standing solidly beside cannon on stone deck */}
            <g transform="translate(38, 94)">
              <g className="td-anim-bob">
                {/* Boots */}
                <rect x="-8" y="-9" width="7" height="10" rx="2.5" fill="#3a281d" stroke="#1e140e" strokeWidth="2.2" />
                <rect x="2" y="-9" width="7" height="10" rx="2.5" fill="#3a281d" stroke="#1e140e" strokeWidth="2.2" />
                {/* Simple red artillery coat */}
                <rect
                  x="-11"
                  y="-34"
                  width="22"
                  height="26"
                  rx="6"
                  fill={level === 3 ? '#9f2222' : '#c93c34'}
                  stroke="#2c1514"
                  strokeWidth="2.8"
                />
                <rect x="-11" y="-17" width="22" height="5" fill="#3b2619" />
                <circle cx="0" cy="-26" r="2" fill="#f0c450" />

                {/* Round simple face + dot eyes */}
                <circle cx="0" cy="-47" r="13.5" fill="#f7cfb0" stroke="#2b1b11" strokeWidth="2.8" />
                <path
                  d="M-14,-49 Q0,-66 14,-49 L14,-45 Q0,-41 -14,-45 Z"
                  fill="#4a5159"
                  stroke="#1f2326"
                  strokeWidth="2.6"
                />
                <circle cx="-4.5" cy="-50" r="3.8" fill="#67d4f5" stroke="#d4a03a" strokeWidth="2.2" />
                <circle cx="5.5" cy="-50" r="3.8" fill="#67d4f5" stroke="#d4a03a" strokeWidth="2.2" />
                <circle cx="4" cy="-43" r="1.9" fill="#1f1510" />
                <circle cx="-2" cy="-43" r="1.8" fill="#1f1510" />

                {/* Arm raising match torch with flickering flame (wrapped cleanly!) */}
                <line x1="-10" y1="-26" x2="-19" y2="-44" stroke="#c93c34" strokeWidth="5.5" strokeLinecap="round" />
                <line x1="-19" y1="-41" x2="-22" y2="-61" stroke="#694020" strokeWidth="3.8" strokeLinecap="round" />
                <g transform="translate(-22, -62)">
                  <g className="td-anim-flame">
                    <path
                      d="M0,0 Q-7,-10 0,-18 Q7,-10 0,0 Z"
                      fill="#ff9214"
                      stroke="#b83a0d"
                      strokeWidth="1.6"
                    />
                    <circle cx="0" cy="-5" r="3" fill="#fff2a6" />
                  </g>
                </g>
              </g>
            </g>

            {/* Simple chunky animated cannon on wooden carriage */}
            <g transform={`translate(76, 86) scale(${facing}, 1)`}>
              <polygon points="-20,8 14,8 18,-8 -14,-8" fill="#8f5b2e" stroke="#2c1b10" strokeWidth="2.8" />
              <circle cx="-4" cy="8" r="10" fill="#6e4220" stroke="#2c1b10" strokeWidth="2.8" />
              <circle cx="-4" cy="8" r="3.2" fill="#e5b84b" />

              {/* Rotating cannon barrel with recoil kick & muzzle flash inside wrapper */}
              <g transform={`rotate(${clampedAim - 10} 0 -8)`}>
                <g key={shotPulse} className={isFiring ? 'td-anim-recoil' : ''}>
                  <path
                    d="M-20,-20 L26,-16 L26,4 L-20,8 Q-28,-6 -20,-20 Z"
                    fill="#3e454c"
                    stroke="#1c1f22"
                    strokeWidth="3"
                    strokeLinejoin="round"
                  />
                  <circle cx="-25" cy="-6" r="5" fill="#e5b84b" stroke="#261c0a" strokeWidth="2" />
                  <rect x="-4" y="-19" width="7" height="26" rx="1.5" fill="#e5b84b" stroke="#261c0a" strokeWidth="1.8" />
                  <rect x="16" y="-17" width="8" height="22" rx="1.5" fill="#f0c75c" stroke="#261c0a" strokeWidth="1.8" />
                  <ellipse cx="26" cy="-6" rx="4" ry="9" fill="#181b1e" />

                  {isFiring ? (
                    <g transform="translate(30, -6)">
                      <circle r="10" fill="#ff9f1c" opacity="0.88" />
                      <circle r="5.5" fill="#fff6bd" />
                    </g>
                  ) : null}
                </g>
              </g>
            </g>
          </g>
        ) : (
          /* Simple, charming elder Wizard standing on rune balcony */
          <g transform={`translate(60, 96) scale(${facing}, 1)`}>
            <g className="td-anim-bob">
              {/* Simple royal indigo robe with gold stripe */}
              <path
                d="M-13,-36 L13,-36 L19,0 Q0,6 -19,0 Z"
                fill={level === 3 ? '#323ea8' : '#4050b8'}
                stroke="#1c2047"
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
              <rect x="-3.5" y="-36" width="7" height="38" fill="#f0c450" stroke="#5e4312" strokeWidth="1.2" />

              {/* Round head + clean white triangle beard + dot eyes */}
              <circle cx="0" cy="-48" r="13.5" fill="#f7cfb0" stroke="#2b1b11" strokeWidth="2.8" />
              <path
                d="M-9,-44 Q0,-22 9,-44 Z"
                fill="#f8fafc"
                stroke="#475569"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <circle cx="-4" cy="-48" r="2" fill="#1e224d" />
              <circle cx="4.5" cy="-48" r="2" fill="#1e224d" />

              {/* Tall simple pointed hat with gold band */}
              <ellipse cx="0" cy="-56" rx="22" ry="7" fill="#2f377a" stroke="#181c3e" strokeWidth="2.8" />
              <path
                d="M-13,-57 Q-2,-96 14,-98 Q7,-76 13,-57 Z"
                fill={level === 3 ? '#3b48c4' : '#4755c2'}
                stroke="#181c3e"
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
              <path d="M-12,-58 Q0,-54 12,-58" fill="none" stroke="#f0c450" strokeWidth="3.8" />

              {/* Simple wooden staff + bobbing glowing crystal orb inside wrapper */}
              <line x1="12" y1="-28" x2="26" y2="-32" stroke="#4050b8" strokeWidth="6" strokeLinecap="round" />
              <circle cx="27" cy="-32" r="3.6" fill="#f7cfb0" stroke="#2b1b11" strokeWidth="1.8" />
              <line x1="27" y1="2" x2="27" y2="-68" stroke="#754620" strokeWidth="4.6" strokeLinecap="round" />
              <g transform="translate(27, -75)">
                <g className="td-anim-orb">
                  <circle r={level === 3 ? 13 : 10} fill="#38bdf8" opacity={isFiring ? 0.65 : 0.35} />
                  <circle r={level === 3 ? 8 : 6.8} fill="#38bdf8" stroke="#1d4ed8" strokeWidth="2.4" />
                  <circle cx="-2" cy="-2" r="2.2" fill="#e0f2fe" />
                </g>
              </g>

              {/* Left hand twinkling magic sparkle inside wrapper */}
              <line x1="-12" y1="-28" x2="-26" y2="-40" stroke="#4050b8" strokeWidth="5.5" strokeLinecap="round" />
              <circle cx="-27" cy="-41" r="3.5" fill="#f7cfb0" stroke="#2b1b11" strokeWidth="1.8" />
              <g transform="translate(-31, -54)">
                <g className="td-anim-twinkle">
                  <polygon
                    points="0,-9 2.5,-2.5 9,0 2.5,2.5 0,9 -2.5,2.5 -9,0 -2.5,-2.5"
                    fill={level === 3 ? '#fef08a' : '#7dd3fc'}
                  />
                </g>
              </g>
            </g>
          </g>
        )}
      </svg>
    </span>
  );
}
