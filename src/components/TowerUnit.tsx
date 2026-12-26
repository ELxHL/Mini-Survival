import { useEffect, useState } from 'react';
import { PIXEL_TOWER_FRAMES, resolveTowerAnimFrame } from '../game/pixelTowers';
import { TOWER_RARITIES, type TowerRarityId, type TowerTypeId } from '../game/towerData';

interface TowerUnitProps {
  typeId: TowerTypeId;
  level: 1 | 2 | 3;
  rarity?: TowerRarityId;
  /** Direction character faces (-1 = left, 1 = right) */
  facing?: 1 | -1;
  /** Counter bumped whenever tower fires to trigger recoil/flash frame */
  shotPulse?: number;
  /** Simplified sizing for dock thumbnails */
  compact?: boolean;
  /** Aim angle in degrees (reserved for future directional hooks) */
  aimAngleDeg?: number;
  /** Elapsed battle time for idle breathing animation */
  elapsed?: number;
  /** Optional charge progress 0..1 */
  drawProgress?: number;
}

/**
 * Crisp 4-frame animated Common (Phổ biến) medieval pixel-art tower unit.
 * - Uses strictly aligned 24x28 native pixel grids from `pixelTowers.ts`.
 * - Locked footing row across all 4 frames (Idle A, Idle B, Charge, Fire/Recoil).
 * - Zero mixels, zero smooth glows, crisp stepped pixel contact shadow.
 */
export function TowerUnit({
  typeId,
  rarity = 'common',
  facing = 1,
  shotPulse = 0,
  compact = false,
  elapsed = 0,
  drawProgress = 0,
}: TowerUnitProps) {
  const [fireActive, setFireActive] = useState(false);

  useEffect(() => {
    if (compact || shotPulse <= 0) return;
    setFireActive(true);
    const id = window.setTimeout(() => setFireActive(false), 180);
    return () => window.clearTimeout(id);
  }, [shotPulse, compact]);

  const entry = PIXEL_TOWER_FRAMES[typeId];
  const frameIdx = compact
    ? 0
    : resolveTowerAnimFrame(elapsed, fireActive, drawProgress, 10);
  const src = entry.frames[frameIdx];
  const rar = TOWER_RARITIES[rarity];

  return (
    <span className="relative block h-full w-full select-none">
      {/* Crisp stepped pixel contact shadow underneath tower base */}
      {!compact ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[-2%] left-1/2 h-[14%] w-[78%] -translate-x-1/2"
          style={{
            backgroundColor: 'rgba(22, 26, 16, 0.34)',
            clipPath: 'polygon(8% 0%, 92% 0%, 92% 28%, 100% 28%, 100% 72%, 92% 72%, 92% 100%, 8% 100%, 8% 72%, 0% 72%, 0% 28%, 8% 28%)',
          }}
        />
      ) : null}

      {/* Subtle crisp pixel border accent only for non-common rarities */}
      {!compact && rarity !== 'common' ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[-4%] left-1/2 h-[18%] w-[86%] -translate-x-1/2 border-2"
          style={{
            borderColor: rar.borderColor,
            backgroundColor: rar.bgTint,
          }}
        />
      ) : null}

      {/* Native 24x28 crisp pixel-art tower sprite (strictly aligned base) */}
      <img
        src={src}
        alt=""
        draggable={false}
        decoding="async"
        className="pixelated pointer-events-none relative block h-full w-full object-contain object-bottom"
        style={{
          transform: facing === -1 ? 'scaleX(-1)' : undefined,
          transformOrigin: 'center bottom',
          imageRendering: 'pixelated',
        }}
      />
    </span>
  );
}
