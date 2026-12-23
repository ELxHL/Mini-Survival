import { GAME_ASSETS } from '../game/assetManifest';
import {
  TOWER_RARITIES,
  type TowerRarityId,
  type TowerTypeId,
} from '../game/towerData';

interface TowerUnitProps {
  typeId: TowerTypeId;
  level: 1 | 2 | 3;
  rarity?: TowerRarityId;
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
 * Hand-painted empty tower base (WebP) paired with our simple, charming,
 * AI-painted chibi defender WebP sprite standing visibly on top.
 *
 * - Tower & defender dimensions STAY FIXED across levels 1 -> 2 -> 3 AND rarities.
 * - Rarity communicates strength clearly via colored aura ring (Phổ biến grey -> Huyền thoại gold).
 */
export function TowerUnit({
  typeId,
  level,
  rarity = 'common',
  facing = 1,
  shotPulse = 0,
  compact = false,
  aimAngleDeg = -8,
}: TowerUnitProps) {
  const isFiring = shotPulse > 0;
  const clampedAim = Math.max(-22, Math.min(22, aimAngleDeg));
  const rar = TOWER_RARITIES[rarity];

  return (
    <span className="relative block h-full w-full select-none">
      {/* Subtle rarity ground ring at the base (same tower dimensions, zero scaling) */}
      {!compact ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[-3%] left-1/2 h-[24%] w-[94%] -translate-x-1/2 rounded-full"
          style={{
            background:
              rarity === 'common'
                ? 'radial-gradient(ellipse at center, rgba(148, 163, 184, 0.30) 0%, rgba(148, 163, 184, 0) 70%)'
                : `radial-gradient(ellipse at center, ${rar.glowColor} 0%, rgba(0, 0, 0, 0) 72%)`,
            boxShadow:
              rarity === 'legendary' || rarity === 'epic'
                ? `0 0 8px ${rar.glowColor}`
                : undefined,
          }}
        />
      ) : null}

      {/* Hand-painted empty tower structure (FIXED size for level 1, 2, 3 & all rarities) */}
      <img
        src={GAME_ASSETS.towers[typeId]}
        alt=""
        draggable={false}
        decoding="async"
        className="pointer-events-none block h-full w-full object-contain object-bottom drop-shadow-[0_3px_4px_rgba(18,32,16,0.38)]"
      />

      {/* Simple, charming hand-drawn chibi defender sprites standing squarely on deck */}
      {typeId === 'archer' ? (
        <span
          className="pointer-events-none absolute left-1/2 -translate-x-1/2"
          style={{ bottom: '62%', width: '74%', height: '48%' }}
        >
          {/* Tiny waving flag on back-left post */}
          {!compact ? (
            <svg
              viewBox="0 0 32 52"
              aria-hidden="true"
              className="pointer-events-none absolute left-[-16%] bottom-[12%] h-[92%] w-auto overflow-visible"
            >
              <line x1="6" y1="50" x2="6" y2="4" stroke="#4f2f16" strokeWidth="4" strokeLinecap="round" />
              <g transform="translate(7, 6)">
                <g className="td-anim-flag">
                  <path
                    d="M0,0 L21,5 L0,13 Z"
                    fill={level === 3 ? '#fbbf24' : '#dc3535'}
                    stroke="#2a1612"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                </g>
              </g>
            </svg>
          ) : null}

          <span
            className="block h-full w-full"
            style={{ transform: `scaleX(${facing})` }}
          >
            <span
              key={shotPulse}
              className={`block h-full w-full ${isFiring ? 'td-anim-recoil' : 'td-anim-bob'}`}
            >
              <img
                src={GAME_ASSETS.defenders.archer}
                alt=""
                draggable={false}
                decoding="async"
                className="h-full w-full object-contain object-bottom drop-shadow-[0_2px_2px_rgba(20,30,18,0.32)]"
              />
            </span>
          </span>
        </span>
      ) : typeId === 'cannon' ? (
        <span
          className="pointer-events-none absolute left-1/2 -translate-x-1/2"
          style={{ bottom: '64%', width: '98%', height: '46%' }}
        >
          {/* Gunner standing neatly on left side of circular stone parapet */}
          <span
            className="absolute bottom-[-2%] left-[-2%] h-[102%] w-[52%]"
          >
            <span className="block h-full w-full td-anim-bob">
              <img
                src={GAME_ASSETS.defenders.gunner}
                alt=""
                draggable={false}
                decoding="async"
                className="h-full w-full object-contain object-bottom drop-shadow-[0_2px_2px_rgba(20,25,20,0.32)]"
              />
            </span>
          </span>

          {/* Chunky cannon turret on right side — rotates toward target & recoils on fire */}
          <span
            className="absolute bottom-[-4%] right-[-4%] h-[86%] w-[60%]"
            style={{ transform: `scaleX(${facing})` }}
          >
            <span
              className="relative block h-full w-full"
              style={{
                transform: `rotate(${clampedAim * 0.45}deg)`,
                transformOrigin: '45% 75%',
              }}
            >
              <span
                key={shotPulse}
                className={`block h-full w-full ${isFiring ? 'td-anim-recoil' : ''}`}
              >
                <img
                  src={GAME_ASSETS.defenders.cannon}
                  alt=""
                  draggable={false}
                  decoding="async"
                  className="h-full w-full object-contain object-bottom drop-shadow-[0_2px_2px_rgba(20,25,20,0.34)]"
                />
                {isFiring && !compact ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-[-14%] top-[8%] h-4 w-4 rounded-full"
                    style={{
                      background:
                        'radial-gradient(circle, #fff7cc 0%, #ff9f1c 58%, rgba(255, 110, 0, 0) 78%)',
                    }}
                  />
                ) : null}
              </span>
            </span>
          </span>
        </span>
      ) : (
        /* Charming chibi Wizard standing squarely inside cream-indigo rune terrace */
        <span
          className="pointer-events-none absolute left-1/2 -translate-x-1/2"
          style={{ bottom: '70%', width: '72%', height: '50%' }}
        >
          <span
            className="block h-full w-full"
            style={{ transform: `scaleX(${facing})` }}
          >
            <span
              key={shotPulse}
              className={`relative block h-full w-full ${isFiring ? 'td-anim-recoil' : 'td-anim-bob'}`}
            >
              <img
                src={GAME_ASSETS.defenders.mage}
                alt=""
                draggable={false}
                decoding="async"
                className="h-full w-full object-contain object-bottom drop-shadow-[0_2px_2px_rgba(22,26,52,0.34)]"
              />
              {!compact ? (
                <span
                  aria-hidden="true"
                  className="td-anim-orb pointer-events-none absolute right-[2%] top-[22%] h-3 w-3 rounded-full"
                  style={{
                    background:
                      level === 3
                        ? 'radial-gradient(circle, #fef9c3 0%, #38bdf8 62%, rgba(56, 189, 248, 0) 80%)'
                        : 'radial-gradient(circle, #e0f2fe 0%, #38bdf8 60%, rgba(56, 189, 248, 0) 80%)',
                    opacity: isFiring ? 0.95 : 0.6,
                  }}
                />
              ) : null}
            </span>
          </span>
        </span>
      )}
    </span>
  );
}
