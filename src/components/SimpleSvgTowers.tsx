import { getArcherSpreadAngles } from '../game/roadMotion';
import { evalBowStringVibration } from '../game/geoArcherEngine';
import { PIXEL_TOWER_LAYERS, resolveTowerAnimFrame } from '../game/pixelTowers';
import { getTowerSkinRarity, type TowerRarityId, type TowerTypeId } from '../game/towerData';

export interface SimpleSvgTowerProps {
  typeId: TowerTypeId;
  rarity: TowerRarityId;
  level: 1 | 2 | 3;
  facing: 1 | -1;
  aimAngleDeg: number;
  drawProgress: number;
  attackProgress?: number;
  stringVibTime: number;
  recoilOffset: number;
  muzzleFlash: number;
  elapsed: number;
  buildAnim: number;
  upgradePulse: number;
  customTowerHref?: string;
  customHeroHref?: string;
}

const INK = '#2a221d';

interface RarityMaterial {
  ringColor: string;
  trim: string;
  accent: string;
  glow: string;
  // Optional luxury marble/gold material swaps for Epic/Legendary!
  stoneMain: string;
  stoneLight: string;
  woodMain: string;
  woodDark: string;
  woodLight: string;
  cloakMain: string;
  cloakDark: string;
  cloakHi: string;
  metalMain: string;
  metalHi: string;
  orbCore: string;
  orbOuter: string;
  hasAura: boolean;
  hasSparkles: boolean;
}

function getMaterial(typeId: TowerTypeId, rarity: TowerRarityId): RarityMaterial {
  const isLegend = rarity === 'legendary';
  const isEpic = rarity === 'epic';
  const isRare = rarity === 'rare';
  const isUncommon = rarity === 'uncommon';

  // Clean material palette swap: keeps silhouettes simple & gorgeous at Legendary!
  const ringColor = isLegend
    ? '#f59e0b'
    : isEpic
      ? '#a855f7'
      : isRare
        ? '#38bdf8'
        : isUncommon
          ? '#22c55e'
          : '#94a3b8';

  const trim = isLegend
    ? '#f59e0b'
    : isEpic
      ? '#9333ea'
      : isRare
        ? '#0284c7'
        : isUncommon
          ? '#16a34a'
          : '#64748b';

  const stoneMain = isLegend
    ? '#f3efe6'
    : isEpic
      ? '#d8d0e5'
      : typeId === 'mage'
        ? '#c7cddf'
        : '#b7c0c9';

  const stoneLight = isLegend
    ? '#fffdf8'
    : isEpic
      ? '#eee8f7'
      : typeId === 'mage'
        ? '#e8ecf6'
        : '#dae1e8';

  const woodMain = isLegend ? '#d4a03a' : isEpic ? '#7c568c' : '#a87447';
  const woodDark = isLegend ? '#9c6e18' : isEpic ? '#573a63' : '#7f532d';
  const woodLight = isLegend ? '#f6d27a' : isEpic ? '#b086c4' : '#cb9764';

  const cloakMain = isLegend
    ? typeId === 'archer'
      ? '#e19f24'
      : typeId === 'cannon'
        ? '#b45309'
        : '#f59e0b'
    : isEpic
      ? typeId === 'mage'
        ? '#7c3aed'
        : '#6d4c9e'
      : typeId === 'archer'
        ? '#3f8f5c'
        : typeId === 'cannon'
          ? '#8c4b3a'
          : '#4a5aa8';

  const cloakDark = isLegend
    ? '#9a6510'
    : isEpic
      ? '#4c2c7a'
      : typeId === 'archer'
        ? '#2e6e46'
        : typeId === 'cannon'
          ? '#643326'
          : '#344080';

  const cloakHi = isLegend
    ? '#fde68a'
    : isEpic
      ? '#c4b5fd'
      : typeId === 'archer'
        ? '#76c78c'
        : typeId === 'cannon'
          ? '#c47b67'
          : '#8494e0';

  const metalMain = isLegend ? '#e5a92f' : isEpic ? '#565c75' : '#4a5562';
  const metalHi = isLegend ? '#fef08a' : isEpic ? '#9ca3c4' : '#7c8999';

  const orbOuter = isLegend ? '#f59e0b' : isEpic ? '#a855f7' : '#38bdf8';
  const orbCore = isLegend ? '#fffbeb' : isEpic ? '#f3e8ff' : '#e0f2fe';

  return {
    ringColor,
    trim,
    accent: isLegend ? '#fde047' : ringColor,
    glow: isLegend
      ? 'rgba(245, 158, 11, 0.42)'
      : isEpic
        ? 'rgba(168, 85, 247, 0.30)'
        : isRare
          ? 'rgba(56, 189, 248, 0.24)'
          : isUncommon
            ? 'rgba(34, 197, 94, 0.18)'
            : 'rgba(148, 163, 184, 0.14)',
    stoneMain,
    stoneLight,
    woodMain,
    woodDark,
    woodLight,
    cloakMain,
    cloakDark,
    cloakHi,
    metalMain,
    metalHi,
    orbCore,
    orbOuter,
    hasAura: rarity !== 'common',
    hasSparkles: isEpic || isLegend,
  };
}

/** Crisp pixel-art 4-point cross sparkle used for Epic & Legendary towers. */
function SparkleStar({ x, y, s, color }: { x: number; y: number; s: number; color: string }) {
  const px = Math.round(x / 2) * 2;
  const py = Math.round(y / 2) * 2;
  const u = Math.max(2, Math.round(s * 2.6));
  return (
    <g transform={`translate(${px}, ${py})`} shapeRendering="crispEdges">
      <rect x={-u / 2} y={-u * 1.5} width={u} height={u * 3} fill={INK} />
      <rect x={-u * 1.5} y={-u / 2} width={u * 3} height={u} fill={INK} />
      <rect x={-u * 0.25} y={-u * 1.1} width={u * 0.5} height={u * 2.2} fill={color} />
      <rect x={-u * 1.1} y={-u * 0.25} width={u * 2.2} height={u * 0.5} fill={color} />
    </g>
  );
}

/** Crisp beveled pixel-art level badge with 3 pixel stars beneath the tower base. */
function TowerStarBadge({ level, trim }: { level: 1 | 2 | 3; trim: string }) {
  return (
    <g transform="translate(0, 26)" shapeRendering="crispEdges">
      <rect x="-22" y="-8" width="44" height="16" fill={INK} />
      <rect x="-20" y="-6" width="40" height="12" fill={trim} />
      <rect x="-18" y="-4" width="36" height="8" fill="#2a2422" />
      {[1, 2, 3].map((idx) => {
        const sx = (idx - 2) * 11;
        const filled = idx <= level;
        const fill = filled ? '#f0b848' : '#574f4c';
        const hi = filled ? '#fff3b0' : '#736a66';
        return (
          <g key={idx} transform={`translate(${sx}, 0)`}>
            <rect x="-1" y="-4" width="2" height="8" fill={fill} />
            <rect x="-4" y="-1" width="8" height="2" fill={fill} />
            <rect x="-2" y="-2" width="4" height="4" fill={fill} />
            <rect x="-1" y="-2" width="2" height="2" fill={hi} />
          </g>
        );
      })}
    </g>
  );
}

/**
 * Crisp stepped pixel-art contact shadow, rarity glow disc, and rotating pixel rune markers.
 */
function RarityGroundEffects({
  mat,
  elapsed,
  rarity,
  upgradePulse,
}: {
  mat: RarityMaterial;
  elapsed: number;
  rarity: TowerRarityId;
  upgradePulse: number;
}) {
  const isLegend = rarity === 'legendary';
  const isEpic = rarity === 'epic';
  const dotCount = isLegend ? 16 : 12;
  const rx = isLegend ? 48 : isEpic ? 44 : 40;
  const ry = isLegend ? 16 : 14;

  return (
    <g shapeRendering="crispEdges">
      {/* Stepped pixel contact shadow */}
      <rect x="-32" y="34" width="64" height="18" fill="rgba(22, 26, 16, 0.34)" />
      <rect x="-40" y="38" width="80" height="10" fill="rgba(22, 26, 16, 0.28)" />

      {/* Colored pixel rarity floor glow */}
      {mat.hasAura ? (
        <>
          <rect x={-rx + 8} y={42 - ry} width={(rx - 8) * 2} height={ry * 2} fill={mat.glow} />
          <rect x={-rx} y={42 - ry + 4} width={rx * 2} height={(ry - 4) * 2} fill={mat.glow} />
        </>
      ) : null}

      {/* Orbiting crisp pixel rune squares for Epic & Legendary */}
      {isEpic || isLegend
        ? Array.from({ length: dotCount }).map((_, i) => {
            const ang = (i / dotCount) * Math.PI * 2 + elapsed * (isLegend ? 1.1 : 0.7);
            const dx = Math.round((Math.cos(ang) * rx) / 2) * 2;
            const dy = Math.round((42 + Math.sin(ang) * ry) / 2) * 2;
            const col = isLegend
              ? i % 2 === 0
                ? '#fff3b0'
                : '#e6a83a'
              : '#c9b3eb';
            return <rect key={`rune-${i}`} x={dx - 2} y={dy - 2} width="4" height="4" fill={col} />;
          })
        : null}

      {/* Blocky pixel upgrade pulse */}
      {upgradePulse > 0.04 ? (
        <rect
          x={-(40 + Math.round((1 - upgradePulse) * 28))}
          y={28 - Math.round((1 - upgradePulse) * 10)}
          width={(40 + Math.round((1 - upgradePulse) * 28)) * 2}
          height={24 + Math.round((1 - upgradePulse) * 20)}
          fill="none"
          stroke={mat.accent}
          strokeWidth="4"
          opacity={upgradePulse * 0.9}
        />
      ) : null}
    </g>
  );
}

/** Floating crisp diamond sparkles around Epic & Legendary towers (composited cleanly). */
function RaritySparkles({
  mat,
  elapsed,
  rarity,
}: {
  mat: RarityMaterial;
  elapsed: number;
  rarity: TowerRarityId;
}) {
  if (!mat.hasSparkles) return null;
  const isLegend = rarity === 'legendary';
  const count = isLegend ? 4 : 2;
  const color = isLegend ? '#fef08a' : '#e9d5ff';

  return (
    <g pointerEvents="none">
      {Array.from({ length: count }).map((_, i) => {
        const phase = (elapsed * 0.95 + i * (1 / count)) % 1;
        const side = i % 2 === 0 ? -1 : 1;
        const x = side * (29 + Math.sin(elapsed * 2.2 + i * 2.1) * 7);
        const y = 18 - phase * 76;
        const s = Math.sin(phase * Math.PI) * (isLegend ? 1.15 : 0.9);
        if (s < 0.12) return null;
        return <SparkleStar key={i} x={x} y={y} s={s} color={color} />;
      })}
    </g>
  );
}

/**
 * Properly Proportioned Flat-Vector SVG Tower Trio:
 * - Sturdy tall tower body (~68 SVG units tall, ~68 wide)
 * - Compact cute low-detail chibi defender standing on top (~27 SVG units tall, ~40% of tower!)
 * - Clean balanced bow, chunky bomb cannon, glowing wizard staff!
 */
export function SimpleSvgTower({
  typeId,
  rarity,
  level,
  facing,
  aimAngleDeg,
  drawProgress,
  attackProgress = -1,
  stringVibTime,
  recoilOffset,
  muzzleFlash,
  elapsed,
  buildAnim,
  upgradePulse,
  customTowerHref,
  customHeroHref,
}: SimpleSvgTowerProps) {
  const skinRarity = getTowerSkinRarity(typeId, rarity);
  const mat = getMaterial(typeId, skinRarity);
  const scale =
    buildAnim >= 1
      ? 1
      : 1 - Math.pow(2, -8 * buildAnim) * Math.cos(buildAnim * Math.PI * 2.4) * 0.22;

  const idleBobY = Math.sin(elapsed * 3.1) * 1.1;
  const blinkCycle = elapsed % 3.6;
  const isBlinking = blinkCycle > 3.44 && blinkCycle < 3.56;
  const flagSkew = Math.sin(elapsed * 4.8) * 6;
  const draw = Math.max(0, Math.min(1, drawProgress));
  const clampedAim = Math.max(-32, Math.min(32, aimAngleDeg));
  const isLegend = skinRarity === 'legendary';

  const clampMuzzle = Math.max(0, Math.min(1, muzzleFlash));
  const usePixelCommon = !customTowerHref && !customHeroHref;

  if (usePixelCommon) {
    const layers = PIXEL_TOWER_LAYERS[typeId];
    const baseIdx = Math.floor(elapsed * 4) % layers.base.length;
    const isAttacking = attackProgress >= 0 || clampMuzzle > 0.14 || recoilOffset > 2.0 || draw > 0.04;
    const charFrameIdx = resolveTowerAnimFrame(
      elapsed,
      clampMuzzle > 0.14 || recoilOffset > 2.2,
      draw,
      10,
      attackProgress,
    );
    const baseHref = layers.base[baseIdx];
    const charHref = isAttacking ? layers.char.attack[charFrameIdx] : layers.char.idle[charFrameIdx];
    const liftY = upgradePulse > 0.1 ? -upgradePulse * 4 : 0;

    return (
      <g transform={`scale(${scale.toFixed(4)})`}>
        <RarityGroundEffects mat={mat} elapsed={elapsed} rarity={rarity} upgradePulse={upgradePulse} />

        {/* Fixed upright architectural base (NEVER flips when enemy walks past!) */}
        <g transform={`translate(0, ${liftY.toFixed(2)})`}>
          <image
            href={baseHref}
            x="-50"
            y="-74"
            width="100"
            height="120"
            preserveAspectRatio="xMidYMax meet"
            style={{ imageRendering: 'pixelated' }}
          />
          {/* Independently rotating 50-frame defender character + weapon layer */}
          <g transform={`scale(${facing}, 1)`}>
            <image
              href={charHref}
              x="-50"
              y="-74"
              width="100"
              height="120"
              preserveAspectRatio="xMidYMax meet"
              style={{ imageRendering: 'pixelated' }}
            />
          </g>
        </g>

        <TowerStarBadge level={level} trim={mat.trim} />
        <RaritySparkles mat={mat} elapsed={elapsed} rarity={rarity} />
      </g>
    );
  }

  if (customTowerHref) {
    const towerIsPixelPng = customTowerHref.startsWith('data:image/png');
    const heroIsPixelPng = Boolean(customHeroHref && customHeroHref.startsWith('data:image/png'));
    const recoilShift = facing * recoilOffset * 0.45;
    const muzzleColor =
      typeId === 'mage'
        ? isLegend
          ? '#fde047'
          : '#38bdf8'
        : typeId === 'cannon'
          ? '#fb923c'
          : '#a3e635';

    return (
      <g transform={`scale(${scale.toFixed(4)})`}>
        <RarityGroundEffects mat={mat} elapsed={elapsed} rarity={rarity} upgradePulse={upgradePulse} />
        {/* Grounded custom tower building (stays upright without flipping architecture) */}
        <g transform={`translate(${customHeroHref ? -10 : 0}, ${(upgradePulse > 0.1 ? -upgradePulse * 4 : 0).toFixed(2)})`}>
          <image
            href={customTowerHref}
            x="-48"
            y="-64"
            width="96"
            height="108"
            preserveAspectRatio="xMidYMax meet"
            style={towerIsPixelPng ? { imageRendering: 'pixelated' } : undefined}
          />
          {muzzleFlash > 0.18 ? (
            <g shapeRendering="crispEdges" transform={`translate(0, ${typeId === 'mage' ? -46 : -36})`}>
              <rect
                x={-(4 + Math.round(muzzleFlash * 6))}
                y={-(4 + Math.round(muzzleFlash * 6))}
                width={(4 + Math.round(muzzleFlash * 6)) * 2}
                height={(4 + Math.round(muzzleFlash * 6)) * 2}
                fill={muzzleColor}
                opacity={(muzzleFlash * 0.78).toFixed(2)}
              />
              <rect x="-4" y="-4" width="8" height="8" fill="#fff7e2" opacity={(muzzleFlash * 0.9).toFixed(2)} />
            </g>
          ) : null}
        </g>

        {/* Custom Hero Defender standing guard right beside the tower base */}
        {customHeroHref ? (
          <g transform={`translate(${(27 - recoilShift).toFixed(2)}, 43)`}>
            <g shapeRendering="crispEdges">
              <rect x="-14" y="-3" width="28" height="6" fill="rgba(22, 26, 16, 0.36)" />
              <rect x="-10" y="-5" width="20" height="10" fill="rgba(22, 26, 16, 0.24)" />
            </g>
            <g transform={`translate(0, ${idleBobY.toFixed(2)}) scale(${facing}, 1)`}>
              <image
                href={customHeroHref}
                x="-26"
                y="-52"
                width="52"
                height="52"
                preserveAspectRatio="xMidYMax meet"
                style={heroIsPixelPng ? { imageRendering: 'pixelated' } : undefined}
              />
            </g>
          </g>
        ) : null}

        <g transform={customHeroHref ? 'translate(-10, 0)' : undefined}>
          <TowerStarBadge level={level} trim={mat.trim} />
        </g>
        <RaritySparkles mat={mat} elapsed={elapsed} rarity={rarity} />
      </g>
    );
  }

  if (typeId === 'archer') {
    const vib = evalBowStringVibration(stringVibTime) * 3.4;
    // Properly proportioned recurve bow matching the compact chibi archer!
    const bowFrontX = 11.5 - draw * 1.0;
    const tipX = 5.5 - draw * 2.6;
    const tipY = 10.5 - draw * 1.1;
    const stringMidX = 4.8 - draw * 6.8 + vib;
    const spreadDegs = getArcherSpreadAngles(level);

    return (
      <g transform={`scale(${scale.toFixed(4)})`}>
        <RarityGroundEffects mat={mat} elapsed={elapsed} rarity={rarity} upgradePulse={upgradePulse} />

        {/* ---- TALL STURDY WOOD & STONE WATCHTOWER (deck at y=-20, footing y=44!) ---- */}
        {/* Wide stone base pedestal */}
        <rect x="-34" y="28" width="68" height="16" rx="8" fill={mat.stoneMain} stroke={INK} strokeWidth="3" />
        <rect x="-29" y="30" width="28" height="5" rx="2.5" fill={mat.stoneLight} />

        {/* 2 tall sturdy timber pillars + crisp recessed plank backing */}
        <rect x="-24" y="-12" width="48" height="42" rx="4" fill={mat.woodDark} stroke={INK} strokeWidth="2.8" />
        <line x1="-22" y1="28" x2="-19" y2="-16" stroke={INK} strokeWidth="11" strokeLinecap="round" />
        <line x1="-22" y1="28" x2="-19" y2="-16" stroke={mat.woodMain} strokeWidth="6" strokeLinecap="round" />
        <line x1="22" y1="28" x2="19" y2="-16" stroke={INK} strokeWidth="11" strokeLinecap="round" />
        <line x1="22" y1="28" x2="19" y2="-16" stroke={mat.woodMain} strokeWidth="6" strokeLinecap="round" />

        {/* Clean X-crossbeam */}
        <line x1="-19" y1="26" x2="19" y2="-8" stroke={INK} strokeWidth="7" strokeLinecap="round" />
        <line x1="-19" y1="26" x2="19" y2="-8" stroke={mat.woodLight} strokeWidth="3" strokeLinecap="round" />
        <line x1="19" y1="26" x2="-19" y2="-8" stroke={INK} strokeWidth="7" strokeLinecap="round" />
        <line x1="19" y1="26" x2="-19" y2="-8" stroke={mat.woodLight} strokeWidth="3" strokeLinecap="round" />

        {/* Waving pennant flag on back-left pole clear of the smaller archer */}
        <g transform="translate(-31, -18)">
          <line x1="0" y1="6" x2="0" y2="-36" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <g transform={`translate(1.5, -34) skewY(${flagSkew.toFixed(1)})`}>
            <path
              d="M0,0 L16,4 L0,9.5 Z"
              fill={isLegend ? '#f59e0b' : level === 3 ? '#f59e0b' : level === 2 ? '#3b82f6' : '#dc4c46'}
              stroke={INK}
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
          </g>
          <circle cx="0" cy="-37" r="2.6" fill="#fde047" stroke={INK} strokeWidth="1.6" />
        </g>

        {/* Wide spacious timber platform floor */}
        <rect x="-33" y="-21" width="66" height="10" rx="5" fill={mat.woodMain} stroke={INK} strokeWidth="3" />
        <rect x="-28" y="-19" width="32" height="4" rx="2" fill={mat.woodLight} />

        {/* ---- COMPACT, CUTE LOW-DETAIL CHIBI ARCHER (~40% height of tower!) ---- */}
        <g transform={`translate(0, ${(-21 + idleBobY).toFixed(2)}) scale(${facing}, 1)`}>
          <g transform={`translate(${(-recoilOffset * 0.35).toFixed(2)}, 0)`}>
            {customHeroHref ? (
              <image
                href={customHeroHref}
                x="-22"
                y="-44"
                width="44"
                height="44"
                preserveAspectRatio="xMidYMax meet"
              />
            ) : (
              <>
            {/* Tiny soft hood tail */}
            <path
              d="M-6,-22 Q-12,-21 -12,-16 Q-8,-15 -5,-18 Z"
              fill={mat.cloakDark}
              stroke={INK}
              strokeWidth="2.1"
              strokeLinejoin="round"
            />

            {/* Tiny quiver on back */}
            <g transform="translate(-6.5, -10) rotate(-22)">
              <rect x="-2.4" y="-6.5" width="4.8" height="9" rx="2" fill="#784c2c" stroke={INK} strokeWidth="1.8" />
              <line x1="-1" y1="-6.5" x2="-1.5" y2="-10" stroke="#f8fafc" strokeWidth="1.6" strokeLinecap="round" />
            </g>

            {/* Simple rounded capsule tunic */}
            <rect x="-7.5" y="-13.5" width="15" height="14.5" rx="6.5" fill={mat.cloakMain} stroke={INK} strokeWidth="2.3" />
            <rect x="-7" y="-5.5" width="14" height="3.2" rx="1.6" fill="#6b4428" stroke={INK} strokeWidth="1.2" />

            {/* Compact round head */}
            <circle cx="0" cy="-19.5" r="8.6" fill="#f9d2ab" stroke={INK} strokeWidth="2.3" />
            {/* Smooth rounded hood cap */}
            <path
              d="M-9,-18.5 C-9.8,-26.5 -3.6,-30.5 2.8,-28.5 C6.8,-27.2 8.8,-24 8.6,-19.8 C5.2,-23.5 -1.6,-23.8 -6.4,-19.5 Z"
              fill={mat.cloakMain}
              stroke={INK}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M-4,-26 Q0,-28 4,-25.8" fill="none" stroke={mat.cloakHi} strokeWidth="1.8" strokeLinecap="round" />

            {/* Minimalist cute eyes & blush */}
            {isBlinking ? (
              <>
                <line x1="-1" y1="-18" x2="1.8" y2="-18" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
                <line x1="3.8" y1="-18" x2="6.4" y2="-18" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
              </>
            ) : (
              <>
                <ellipse cx="0.6" cy="-18.3" rx="1.2" ry="1.7" fill={INK} />
                <ellipse cx="5.2" cy="-18.3" rx="1.2" ry="1.7" fill={INK} />
              </>
            )}
            <circle cx="-1.6" cy="-15.8" r="1.3" fill="#f29b8f" opacity="0.7" />
            <circle cx="6.8" cy="-15.8" r="1.2" fill="#f29b8f" opacity="0.7" />

            {/* Properly Proportioned Compact Wooden Recurve Bow */}
            <g transform={`translate(2, -9.5) rotate(${clampedAim.toFixed(1)})`}>
              <path
                d={
                  Math.abs(vib) > 0.15 && draw < 0.05
                    ? `M${tipX},${-tipY} Q${stringMidX},0 ${tipX},${tipY}`
                    : `M${tipX},${-tipY} L${stringMidX},0 L${tipX},${tipY}`
                }
                fill="none"
                stroke={isLegend ? '#fef08a' : draw > 0.72 ? '#fef08a' : '#f8fafc'}
                strokeWidth="1.8"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              <path
                d={`M${tipX},${-tipY} Q${bowFrontX + 3.2},${(-tipY * 0.5).toFixed(1)} ${bowFrontX},0 Q${bowFrontX + 3.2},${(tipY * 0.5).toFixed(1)} ${tipX},${tipY}`}
                fill="none"
                stroke={INK}
                strokeWidth="5.4"
                strokeLinecap="round"
              />
              <path
                d={`M${tipX},${-tipY} Q${bowFrontX + 3.2},${(-tipY * 0.5).toFixed(1)} ${bowFrontX},0 Q${bowFrontX + 3.2},${(tipY * 0.5).toFixed(1)} ${tipX},${tipY}`}
                fill="none"
                stroke={isLegend ? '#facc15' : '#c78d52'}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              {/* Simple round mitten hand */}
              <circle cx={bowFrontX - 0.8} cy="0" r="2.7" fill="#f9d2ab" stroke={INK} strokeWidth="1.8" />

              {/* Compact proportional arrow(s) (1 at L1, 2 at L2, 3 at L3) */}
              {spreadDegs.map((deg) => (
                <g key={deg} transform={`rotate(${(deg * 0.45).toFixed(1)})`}>
                  <line
                    x1={stringMidX}
                    y1="0"
                    x2={stringMidX + 14.5}
                    y2="0"
                    stroke={isLegend ? '#fde047' : '#5e3a1f'}
                    strokeWidth="2.0"
                    strokeLinecap="round"
                  />
                  <polygon
                    points={`${stringMidX + 18.5},0 ${stringMidX + 13},-2.8 ${stringMidX + 13},2.8`}
                    fill={isLegend ? '#fffbeb' : '#eef2f6'}
                    stroke={INK}
                    strokeWidth="1.2"
                    strokeLinejoin="round"
                  />
                </g>
              ))}
            </g>
              </>
            )}
          </g>
        </g>

        {/* Front wooden parapet railing */}
        <rect x="-32" y="-19" width="64" height="10.5" rx="4" fill={mat.woodLight} stroke={INK} strokeWidth="2.8" />
        {[-18, 0, 18].map((px) => (
          <line key={px} x1={px} y1="-17.5" x2={px} y2="-10" stroke={INK} strokeWidth="2" strokeLinecap="round" opacity="0.38" />
        ))}

        {/* Small clean corner metal trim brackets for Uncommon+ */}
        {rarity !== 'common' ? (
          <>
            <rect x="-31" y="-17.5" width="7" height="7" rx="2" fill={mat.trim} stroke={INK} strokeWidth="1.6" />
            <rect x="24" y="-17.5" width="7" height="7" rx="2" fill={mat.trim} stroke={INK} strokeWidth="1.6" />
          </>
        ) : null}

        <TowerStarBadge level={level} trim={mat.trim} />
        <RaritySparkles mat={mat} elapsed={elapsed} rarity={rarity} />
      </g>
    );
  }

  if (typeId === 'cannon') {
    return (
      <g transform={`scale(${scale.toFixed(4)})`}>
        <RarityGroundEffects mat={mat} elapsed={elapsed} rarity={rarity} upgradePulse={upgradePulse} />

        {/* ---- STURDY WIDE ROUND STONE BASTION TOWER (height ~64, width ~70) ---- */}
        <rect x="-35" y="27" width="70" height="17" rx="8.5" fill={mat.stoneMain} stroke={INK} strokeWidth="3" />
        <rect x="-30" y="29" width="29" height="5" rx="2.5" fill={mat.stoneLight} />

        {/* Heavy circular stone drum body */}
        <path
          d="M-30,29 L-27,-16 L27,-16 L30,29 Z"
          fill={mat.stoneMain}
          stroke={INK}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <rect x="-24" y="-12" width="12" height="36" rx="4" fill={mat.stoneLight} opacity="0.55" />
        {/* Tiny clean iron reinforcing bands */}
        <rect x="-28.5" y="4" width="57" height="5" rx="2" fill={mat.metalMain} stroke={INK} strokeWidth="2" />
        {/* Tiny dark arch slit window */}
        <path d="M-5.5,18 L-5.5,12 A5.5,5.5 0 0,1 5.5,12 L5.5,18 Z" fill="#2d333b" stroke={INK} strokeWidth="1.8" />

        {/* Wide circular stone battlement crown floor */}
        <rect x="-35" y="-21" width="70" height="10" rx="5" fill={mat.stoneLight} stroke={INK} strokeWidth="3" />

        {/* ---- COMPACT CUTE CHIBI GUNNER + CHUNKY ROUND BOMB CANNON ---- */}
        <g transform={`translate(-14, ${(-21 + idleBobY).toFixed(2)}) scale(${facing}, 1)`}>
          {customHeroHref ? (
            <image
              href={customHeroHref}
              x="-18"
              y="-36"
              width="36"
              height="36"
              preserveAspectRatio="xMidYMax meet"
            />
          ) : (
            <>
              {/* Simple capsule jacket */}
              <rect x="-7" y="-13" width="14" height="13.5" rx="6" fill={mat.cloakMain} stroke={INK} strokeWidth="2.2" />
              {/* Cute round head */}
              <circle cx="0" cy="-19" r="8.2" fill="#f9d2ab" stroke={INK} strokeWidth="2.2" />
              {/* Simple rounded dome helmet + brass goggle rim */}
              <path
                d="M-8.6,-19 C-8.6,-28 8.6,-28 8.6,-19 Z"
                fill={mat.metalMain}
                stroke={INK}
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <rect x="-8" y="-20.5" width="16" height="3.2" rx="1.6" fill={isLegend ? '#fde047' : '#d99e3a'} stroke={INK} strokeWidth="1.4" />
              {/* Minimal cute eyes */}
              {isBlinking ? (
                <>
                  <line x1="-3.5" y1="-16.2" x2="-1" y2="-16.2" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
                  <line x1="1.8" y1="-16.2" x2="4.3" y2="-16.2" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
                </>
              ) : (
                <>
                  <ellipse cx="-2.1" cy="-16.5" rx="1.1" ry="1.6" fill={INK} />
                  <ellipse cx="3.1" cy="-16.5" rx="1.1" ry="1.6" fill={INK} />
                </>
              )}
            </>
          )}
        </g>

        {/* Rotating Chunky Bomb Cannon on right side of deck */}
        <g transform={`translate(9, -24) scale(${facing}, 1)`}>
          <g transform={`rotate(${(clampedAim * 0.45).toFixed(1)}) translate(${(-recoilOffset * 0.6).toFixed(1)}, 0)`}>
            {/* Rounded stubby cannon barrel */}
            <path
              d="M-10,-8 L16,-10.5 L16,10.5 L-10,8 Z"
              fill={mat.metalMain}
              stroke={INK}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <rect x="-8" y="-5.8" width="20" height="4" rx="2" fill={mat.metalHi} opacity="0.65" />
            {/* Gold / iron muzzle lip ring */}
            <rect x="13" y="-11.5" width="6" height="23" rx="3" fill={isLegend ? '#fde047' : mat.trim} stroke={INK} strokeWidth="2.4" />
            <ellipse cx="16.5" cy="0" rx="2.6" ry="7" fill="#18181b" />
            {/* Brief warm muzzle flash burst */}
            {muzzleFlash > 0.15 ? (
              <circle
                cx="24"
                cy="0"
                r={8 + muzzleFlash * 7}
                fill={isLegend ? '#fef08a' : '#fb923c'}
                opacity={muzzleFlash * 0.9}
              />
            ) : null}
          </g>
          {/* Wooden carriage wheel anchor */}
          <circle cx="-1" cy="2.5" r="7" fill={mat.woodMain} stroke={INK} strokeWidth="2.4" />
          <circle cx="-1" cy="2.5" r="2.6" fill={mat.woodLight} />
        </g>

        {/* Stone battlement front merlons (keeps turret cleanly seated) */}
        <rect x="-34" y="-19" width="68" height="9" rx="3.5" fill={mat.stoneLight} stroke={INK} strokeWidth="2.6" />
        <rect x="-32" y="-23" width="14" height="7" rx="2" fill={mat.stoneLight} stroke={INK} strokeWidth="2.3" />
        <rect x="18" y="-23" width="14" height="7" rx="2" fill={mat.stoneLight} stroke={INK} strokeWidth="2.3" />

        <TowerStarBadge level={level} trim={mat.trim} />
        <RaritySparkles mat={mat} elapsed={elapsed} rarity={rarity} />
      </g>
    );
  }

  /* ---- MAGE TOWER (Tháp Phép): Tall Cream-Indigo Spire + Cute Chibi Wizard ---- */
  const orbBob = Math.sin(elapsed * 4.2) * 2.2;
  const orbScale = 1 + muzzleFlash * 0.55 + draw * 0.25;

  return (
    <g transform={`scale(${scale.toFixed(4)})`}>
      <RarityGroundEffects mat={mat} elapsed={elapsed} rarity={rarity} upgradePulse={upgradePulse} />

      {/* Wide stepped stone footing */}
      <rect x="-33" y="28" width="66" height="16" rx="8" fill={mat.stoneMain} stroke={INK} strokeWidth="3" />
      <rect x="-28" y="30" width="26" height="5" rx="2.5" fill={mat.stoneLight} />

      {/* Tall tapering elegant spire shaft (y=-22..30) */}
      <path
        d="M-26,30 L-22,-18 L22,-18 L26,30 Z"
        fill={mat.stoneMain}
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M-20,26 L-17,-14 L-6,-14 L-6,26 Z" fill={mat.stoneLight} opacity="0.6" />

      {/* Glowing vertical rune stripe / arch window */}
      <path
        d="M-6,16 L-6,0 A6,6 0 0,1 6,0 L6,16 Z"
        fill={isLegend ? '#3b2c1a' : '#26315e'}
        stroke={INK}
        strokeWidth="2.2"
      />
      <circle cx="0" cy="4" r="3.4" fill={mat.orbOuter} opacity={0.75 + Math.sin(elapsed * 3.5) * 0.25} />

      {/* Ornate colored collar beneath wizard deck */}
      <rect x="-30" y="-22" width="60" height="10" rx="5" fill={mat.cloakMain} stroke={INK} strokeWidth="2.8" />
      <rect x="-26" y="-20" width="26" height="3.8" rx="1.9" fill={mat.cloakHi} opacity="0.6" />

      {/* ---- COMPACT CUTE CHIBI WIZARD (~38% height of tall spire!) ---- */}
      <g transform={`translate(0, ${(-22 + idleBobY).toFixed(2)}) scale(${facing}, 1)`}>
        <g transform={`translate(${(-recoilOffset * 0.3).toFixed(2)}, 0)`}>
          {customHeroHref ? (
            <image
              href={customHeroHref}
              x="-22"
              y="-44"
              width="44"
              height="44"
              preserveAspectRatio="xMidYMax meet"
            />
          ) : (
            <>
          {/* Clean simple robe capsule */}
          <path
            d="M-8,1 L-6.5,-13.5 C-6.5,-15 6.5,-15 6.5,-13.5 L8,1 Z"
            fill={mat.cloakMain}
            stroke={INK}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <rect x="-7.2" y="-5.5" width="14.4" height="3" rx="1.5" fill={isLegend ? '#fef08a' : '#e5b869'} stroke={INK} strokeWidth="1.2" />

          {/* Compact round head */}
          <circle cx="0" cy="-19" r="8.2" fill="#f9d2ab" stroke={INK} strokeWidth="2.3" />
          {/* Cute minimal eyes & blush */}
          {isBlinking ? (
            <>
              <line x1="-1" y1="-17.8" x2="1.6" y2="-17.8" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
              <line x1="3.6" y1="-17.8" x2="6.2" y2="-17.8" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
            </>
          ) : (
            <>
              <ellipse cx="0.6" cy="-18" rx="1.2" ry="1.6" fill={INK} />
              <ellipse cx="5.2" cy="-18" rx="1.2" ry="1.6" fill={INK} />
            </>
          )}
          <circle cx="-1.6" cy="-15.5" r="1.2" fill="#f29b8f" opacity="0.7" />
          <circle cx="6.6" cy="-15.5" r="1.2" fill="#f29b8f" opacity="0.7" />

          {/* Iconic Cute Simple Pointed Wizard Hat */}
          <ellipse cx="0" cy="-23.5" rx="11.8" ry="3.6" fill={mat.cloakDark} stroke={INK} strokeWidth="2.2" />
          <path
            d="M-7.5,-24 L-1,-39.5 Q1,-40 2,-38 L7.5,-24 Z"
            fill={mat.cloakMain}
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="0.5" cy="-30.5" r="1.9" fill="#fde047" />

          {/* Clean wooden/gold wand staff + floating glowing crystal orb */}
          <g transform={`translate(11, -11) rotate(${(clampedAim * 0.25).toFixed(1)})`}>
            <line x1="0" y1="11" x2="3" y2="-14" stroke={INK} strokeWidth="4.6" strokeLinecap="round" />
            <line x1="0" y1="11" x2="3" y2="-14" stroke={isLegend ? '#f59e0b' : '#8b5a34'} strokeWidth="2.2" strokeLinecap="round" />
            <g transform={`translate(3.5, ${(-18 + orbBob).toFixed(1)}) scale(${orbScale.toFixed(2)})`}>
              <circle cx="0" cy="0" r="8.2" fill={mat.orbOuter} opacity="0.34" />
              <circle cx="0" cy="0" r="5" fill={mat.orbOuter} stroke={INK} strokeWidth="1.8" />
              <circle cx="-1.4" cy="-1.4" r="2.1" fill={mat.orbCore} />
            </g>
          </g>
            </>
          )}
        </g>
      </g>

      {/* Low front stone lip keeping wizard neatly anchored */}
      <rect x="-29" y="-20" width="58" height="8.5" rx="4" fill={mat.stoneLight} stroke={INK} strokeWidth="2.6" />

      <TowerStarBadge level={level} trim={mat.trim} />
      <RaritySparkles mat={mat} elapsed={elapsed} rarity={rarity} />
    </g>
  );
}
