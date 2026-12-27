import { useMemo } from 'react';
import { getTowerCompositeThumb64 } from '../game/canvasSpriteCache';
import { resolveTowerAnimFrame } from '../game/pixelTowers';
import {
  TOWER_RARITIES,
  getTowerSkinRarity,
  type TowerRarityId,
  type TowerTypeId,
} from '../game/towerData';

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
 * Crisp 64×64 HD medieval pixel-art tower unit thumbnail / showcase component.
 * Uses cached PNG bitmaps generated from the EPX-upgraded 64×64 grid (zero SVG-in-SVG lag).
 */
export function TowerUnit({
  typeId,
  rarity = 'common',
  facing = 1,
  compact = false,
  elapsed = 0,
  drawProgress = 0,
}: TowerUnitProps) {
  const frameIdx = compact ? 0 : resolveTowerAnimFrame(elapsed, false, drawProgress, 10);

  const src = useMemo(() => {
    if (typeof document === 'undefined') return '';
    return getTowerCompositeThumb64(typeId, frameIdx);
  }, [typeId, frameIdx]);

  const skinRarity = getTowerSkinRarity(typeId, rarity);
  const rar = TOWER_RARITIES[skinRarity];

  return (
    <span className="relative block h-full w-full select-none">
      {!compact ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[-2%] left-1/2 h-[14%] w-[78%] -translate-x-1/2"
          style={{
            backgroundColor: 'rgba(22, 26, 16, 0.34)',
          }}
        />
      ) : null}

      {!compact && skinRarity !== 'common' ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[-4%] left-1/2 h-[18%] w-[86%] -translate-x-1/2 border-2"
          style={{
            borderColor: rar.borderColor,
            backgroundColor: rar.bgTint,
          }}
        />
      ) : null}

      {src ? (
        <img
          src={src}
          alt=""
          draggable={false}
          decoding="sync"
          className="pixelated pointer-events-none relative block h-full w-full object-contain object-bottom"
          style={{
            transform: facing === -1 ? 'scaleX(-1)' : undefined,
            transformOrigin: 'center bottom',
            imageRendering: 'pixelated',
          }}
        />
      ) : null}
    </span>
  );
}
