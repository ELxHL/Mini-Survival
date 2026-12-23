import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpCircle,
  ChevronLeft,
  ChevronRight,
  Coins,
  RotateCcw,
  Shield,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { GAME_ASSETS, PROP_CATALOG, PROP_META } from '../game/assetManifest';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  TOTAL_STAGES,
  buildSmoothSvgPath,
  getStageByNumber,
  type RoadThemeId,
} from '../game/chapterMapData';
import {
  INITIAL_SANDBOX_GOLD,
  TOWER_DEFS,
  TOWER_LIST,
  buildTowerOnSlot,
  getSellRefund,
  getTowerStatsAtLevel,
  getUpgradeCost,
  sellTowerOnSlot,
  upgradeTowerOnSlot,
  type BuiltTower,
  type TowerTypeId,
} from '../game/towerData';
import { playHudClickSound } from '../hud/soundFx';
import { AiPlate, AiPlateButton } from './AiPlate';

interface StagePreviewScreenProps {
  stage: number;
  onChangeStage: (nextStage: number) => void;
  onBackToMap: () => void;
}

interface RoadPalette {
  shoulder: string;
  shadow: string;
  border: string;
  tint: string;
  tintOpacity: number;
  centerBevel: string;
  seamColor: string;
  seamDash: string;
  bgFallback: string;
}

const ROAD_PALETTES: Record<RoadThemeId, RoadPalette> = {
  dirt: {
    shoulder: '#4f7e2d',
    shadow: '#4b5a22',
    border: '#8c6d42',
    tint: '#e2bd84',
    tintOpacity: 0.12,
    centerBevel: '#f9ecc8',
    seamColor: '#b78e52',
    seamDash: '24 22',
    bgFallback: '#4e9946',
  },
  autumnDirt: {
    shoulder: '#6c7424',
    shadow: '#4d411c',
    border: '#7a542d',
    tint: '#e5b873',
    tintOpacity: 0.24,
    centerBevel: '#fae5ba',
    seamColor: '#9c6c39',
    seamDash: '24 22',
    bgFallback: '#7e8632',
  },
  riverSand: {
    shoulder: '#32784f',
    shadow: '#2b5239',
    border: '#5f734b',
    tint: '#f2e8cf',
    tintOpacity: 0.34,
    centerBevel: '#fcf8ea',
    seamColor: '#9ea88b',
    seamDash: '18 24',
    bgFallback: '#2e8857',
  },
  mossStone: {
    shoulder: '#3a622a',
    shadow: '#2f3d26',
    border: '#4d5443',
    tint: '#bcc0ab',
    tintOpacity: 0.56,
    centerBevel: '#e5e7d8',
    seamColor: '#69705d',
    seamDash: '14 10',
    bgFallback: '#3c682f',
  },
  highlandCobble: {
    shoulder: '#5d6b2d',
    shadow: '#47432a',
    border: '#685b46',
    tint: '#dfd1b4',
    tintOpacity: 0.48,
    centerBevel: '#f5ecd8',
    seamColor: '#8d7d62',
    seamDash: '16 10',
    bgFallback: '#6b7b37',
  },
};

/**
 * Full-bleed Widescreen TD Battlefield Screen (1200x560 clearing) with Step 3 Defense Towers.
 * - Tap any '+' foundation pad to build one of 3 hand-painted manned towers (Cung, Pháo, Phép).
 * - Live SVG range preview ring around the selected slot/tower.
 * - Upgrade towers Cấp 1 -> 2 -> 3 or sell for 70% gold refund inside a compact mobile-safe bottom dock.
 */
export function StagePreviewScreen({
  stage,
  onChangeStage,
  onBackToMap,
}: StagePreviewScreenProps) {
  const info = useMemo(() => getStageByNumber(stage), [stage]);
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number | null>(null);
  const [previewTypeId, setPreviewTypeId] = useState<TowerTypeId | null>(null);
  const [gold, setGold] = useState<number>(INITIAL_SANDBOX_GOLD);
  const [towers, setTowers] = useState<Record<number, BuiltTower>>({});

  const pathD = useMemo(() => buildSmoothSvgPath(info.pathPoints), [info.pathPoints]);
  const spawn = info.pathPoints[0];
  const base = info.pathPoints[info.pathPoints.length - 1];
  const roadStyle = ROAD_PALETTES[info.roadTheme];
  const arenaBgUrl = GAME_ASSETS.bg[info.arenaBgKey];

  const selectedSlot = selectedSlotIdx !== null ? info.towerSlots[selectedSlotIdx] : null;
  const selectedTower = selectedSlotIdx !== null ? towers[selectedSlotIdx] ?? null : null;
  const builtCount = Object.keys(towers).length;

  // Determine active SVG range ring (built tower OR hovered/previewed build choice)
  const rangeOverlay = useMemo(() => {
    if (!selectedSlot) return null;
    if (selectedTower) {
      const def = TOWER_DEFS[selectedTower.typeId];
      const stats = getTowerStatsAtLevel(selectedTower.typeId, selectedTower.level);
      return {
        cx: selectedSlot.x,
        cy: selectedSlot.y,
        r: stats.range,
        fill: def.rangeFill,
        stroke: def.rangeStroke,
      };
    }
    if (previewTypeId) {
      const def = TOWER_DEFS[previewTypeId];
      return {
        cx: selectedSlot.x,
        cy: selectedSlot.y,
        r: def.levels[0].range,
        fill: def.rangeFill,
        stroke: def.rangeStroke,
      };
    }
    return null;
  }, [selectedSlot, selectedTower, previewTypeId]);

  const handleShiftStage = (delta: number) => {
    const next = Math.max(1, Math.min(TOTAL_STAGES, stage + delta));
    if (next === stage) return;
    playHudClickSound(true, 'soft');
    setSelectedSlotIdx(null);
    setPreviewTypeId(null);
    setTowers({});
    setGold(INITIAL_SANDBOX_GOLD);
    onChangeStage(next);
  };

  const handleBuild = (typeId: TowerTypeId) => {
    if (selectedSlotIdx === null) return;
    const res = buildTowerOnSlot(gold, towers, selectedSlotIdx, typeId);
    if (!res.ok) return;
    playHudClickSound(true, 'shield');
    setGold(res.gold);
    setTowers(res.towers);
    setPreviewTypeId(null);
  };

  const handleUpgrade = () => {
    if (selectedSlotIdx === null) return;
    const res = upgradeTowerOnSlot(gold, towers, selectedSlotIdx);
    if (!res.ok) return;
    playHudClickSound(true, 'shield');
    setGold(res.gold);
    setTowers(res.towers);
  };

  const handleSell = () => {
    if (selectedSlotIdx === null) return;
    const res = sellTowerOnSlot(gold, towers, selectedSlotIdx);
    if (!res.ok) return;
    playHudClickSound(true, 'soft');
    setGold(res.gold);
    setTowers(res.towers);
    setPreviewTypeId(null);
  };

  const handleResetTowers = () => {
    playHudClickSound(true, 'soft');
    setTowers({});
    setGold(INITIAL_SANDBOX_GOLD);
    setSelectedSlotIdx(null);
    setPreviewTypeId(null);
  };

  return (
    <main
      className="fixed inset-0 flex h-[100dvh] max-h-[100dvh] w-full items-center justify-center overflow-hidden select-none"
      style={{
        backgroundColor: roadStyle.bgFallback,
        paddingTop: 'env(safe-area-inset-top)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {/* Full-bleed Biome Terrain Background (5 unique non-snowy backdrops) */}
      <img
        src={arenaBgUrl}
        alt={`Nền sân đấu ${info.biomeLabel}`}
        draggable={false}
        decoding="async"
        referrerPolicy="no-referrer"
        style={{
          filter: info.arenaToneFilter,
          transform: info.arenaBgFlip ? 'scaleX(-1)' : undefined,
        }}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-[filter] duration-300"
      />

      {/* Floating Top HUD Bar */}
      <header
        className="pointer-events-none absolute inset-x-0 top-0 z-[1100] flex h-[40px] items-center justify-between gap-2 px-2.5 sm:h-[46px] sm:px-5"
        style={{
          paddingTop: 'env(safe-area-inset-top)',
          background:
            'linear-gradient(to bottom, rgba(16, 36, 58, 0.68) 0%, rgba(16, 36, 58, 0.14) 80%, rgba(16, 36, 58, 0) 100%)',
        }}
      >
        <div className="pointer-events-auto flex items-center gap-1.5">
          <AiPlateButton
            variant="navy"
            onClick={() => {
              playHudClickSound(true, 'soft');
              onBackToMap();
            }}
            className="min-h-[28px] px-2.5 text-[10.5px] sm:min-h-[34px] sm:px-4 sm:text-xs"
          >
            <ArrowLeft className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            <span>Bản đồ</span>
          </AiPlateButton>

          <AiPlate
            variant="navy"
            className="min-h-[28px] gap-1 px-2.5 text-[10.5px] font-bold sm:min-h-[34px] sm:px-3.5 sm:text-xs"
          >
            <Coins className="h-3 w-3 text-amber-300 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            <span className="font-mono tabular-nums text-amber-200">{gold}</span>
          </AiPlate>
        </div>

        <AiPlate
          variant="navy"
          className="pointer-events-auto min-h-[28px] gap-1.5 px-2.5 sm:min-h-[34px] sm:gap-2 sm:px-4"
        >
          <button
            type="button"
            disabled={stage <= 1}
            onClick={() => handleShiftStage(-1)}
            aria-label="Màn trước"
            className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-white hover:brightness-125 disabled:opacity-35 sm:h-6 sm:w-6"
            style={{ backgroundColor: 'rgba(255, 255, 255, 0.18)' }}
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-1.5 text-[10.5px] sm:text-xs">
            <span className="font-extrabold text-amber-300 whitespace-nowrap">
              Màn {info.stage}/{TOTAL_STAGES}
            </span>
            <span className="hidden text-white/60 md:inline">·</span>
            <span className="hidden font-semibold text-white whitespace-nowrap md:inline">
              {info.zoneName}
            </span>
          </div>

          <button
            type="button"
            disabled={stage >= TOTAL_STAGES}
            onClick={() => handleShiftStage(1)}
            aria-label="Màn tiếp"
            className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-white hover:brightness-125 disabled:opacity-35 sm:h-6 sm:w-6"
            style={{ backgroundColor: 'rgba(255, 255, 255, 0.18)' }}
          >
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </AiPlate>

        <div className="pointer-events-auto flex items-center gap-1.5">
          {builtCount > 0 ? (
            <button
              type="button"
              onClick={handleResetTowers}
              aria-label="Dỡ tất cả tháp"
              title="Dỡ tất cả tháp và trả vàng thử nghiệm"
              className="flex h-[28px] w-[28px] cursor-pointer items-center justify-center rounded-full border border-white/60 text-white shadow hover:brightness-125 sm:h-[34px] sm:w-[34px]"
              style={{ backgroundColor: 'rgba(18, 38, 56, 0.85)' }}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}

          <AiPlate
            variant={info.isBoss ? 'red' : 'green'}
            className="min-h-[28px] px-2.5 text-[10.5px] font-bold sm:min-h-[34px] sm:px-4 sm:text-xs"
          >
            <Shield className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            <span className="whitespace-nowrap">
              {info.difficulty} · {info.waveCount} đợt
            </span>
          </AiPlate>
        </div>
      </header>

      {/* Main Widescreen 1200x560 Battlefield Stage (isolated stacking context so props never cover HUD) */}
      <div
        onClick={() => {
          setSelectedSlotIdx(null);
          setPreviewTypeId(null);
        }}
        className="relative z-0 isolate flex h-full w-full items-center justify-center overflow-hidden"
      >
        <div
          className="relative"
          style={{
            width:
              'min(100%, calc((100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom)) * 1200 / 560))',
            aspectRatio: `${ARENA_WIDTH} / ${ARENA_HEIGHT}`,
          }}
        >
          {/* SVG Layer: Smooth hand-painted biome-matched path + live tower range ring */}
          <svg
            viewBox={`0 0 ${ARENA_WIDTH} ${ARENA_HEIGHT}`}
            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <pattern id="smoothDirtRoad" patternUnits="userSpaceOnUse" width="240" height="240">
                <image
                  href={GAME_ASSETS.arena.roadTexture}
                  width="240"
                  height="240"
                  preserveAspectRatio="xMidYMid slice"
                />
              </pattern>
            </defs>

            <path
              d={pathD}
              fill="none"
              stroke={roadStyle.shoulder}
              strokeWidth="76"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.32"
            />
            <path
              d={pathD}
              fill="none"
              stroke={roadStyle.shadow}
              strokeWidth="66"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.34"
              transform="translate(0 2)"
            />
            <path
              d={pathD}
              fill="none"
              stroke={roadStyle.border}
              strokeWidth="60"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={pathD}
              fill="none"
              stroke="url(#smoothDirtRoad)"
              strokeWidth="54"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={pathD}
              fill="none"
              stroke={roadStyle.tint}
              strokeWidth="54"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={roadStyle.tintOpacity}
            />
            <path
              d={pathD}
              fill="none"
              stroke={roadStyle.centerBevel}
              strokeWidth="28"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.24"
            />
            <path
              d={pathD}
              fill="none"
              stroke={roadStyle.seamColor}
              strokeWidth="6"
              strokeDasharray={roadStyle.seamDash}
              strokeLinecap="round"
              opacity="0.28"
            />

            {/* Tower firing range preview ring */}
            {rangeOverlay ? (
              <ellipse
                cx={rangeOverlay.cx}
                cy={rangeOverlay.cy}
                rx={rangeOverlay.r}
                ry={rangeOverlay.r * 0.72}
                fill={rangeOverlay.fill}
                stroke={rangeOverlay.stroke}
                strokeWidth="2.5"
                strokeDasharray="10 7"
              />
            ) : null}
          </svg>

          {/* Depth-sorted, strictly non-overlapping decoration props */}
          <div className="pointer-events-none absolute inset-0">
            {info.props.map((prop, idx) => {
              const meta = PROP_META[prop.id] ?? PROP_CATALOG[0];
              const widthPct = ((meta.w * prop.scale) / ARENA_WIDTH) * 100;
              const leftPct = (prop.x / ARENA_WIDTH) * 100;
              const bottomPct = ((ARENA_HEIGHT - prop.y) / ARENA_HEIGHT) * 100;

              return (
                <div
                  key={`${stage}-prop-${idx}-${prop.id}`}
                  aria-hidden="true"
                  className="absolute flex -translate-x-1/2 flex-col items-center"
                  style={{
                    left: `${leftPct}%`,
                    bottom: `${bottomPct}%`,
                    width: `${widthPct}%`,
                    zIndex: Math.round(prop.y),
                  }}
                >
                  <img
                    src={GAME_ASSETS.props[prop.id]}
                    alt=""
                    draggable={false}
                    decoding="async"
                    className="h-auto w-full select-none drop-shadow-[0_3px_4px_rgba(22,46,16,0.26)]"
                    style={{
                      transform: prop.flip ? 'scaleX(-1)' : undefined,
                      transformOrigin: 'bottom center',
                    }}
                  />
                </div>
              );
            })}
          </div>

          {/* Interactive Tower Plots & Built Defense Towers */}
          {info.towerSlots.map((slot, idx) => {
            const leftPct = (slot.x / ARENA_WIDTH) * 100;
            const topPct = (slot.y / ARENA_HEIGHT) * 100;
            const isSelected = selectedSlotIdx === idx;
            const built = towers[idx] ?? null;
            const tierScale = built ? 1 + (built.level - 1) * 0.08 : 1;

            return (
              <button
                key={`${stage}-slot-${idx}`}
                type="button"
                data-tower-slot={idx}
                onClick={(e) => {
                  e.stopPropagation();
                  playHudClickSound(true, isSelected ? 'soft' : 'shield');
                  setSelectedSlotIdx(isSelected ? null : idx);
                  setPreviewTypeId(null);
                }}
                aria-label={
                  built
                    ? `${TOWER_DEFS[built.typeId].name} cấp ${built.level} tại ô ${idx + 1}`
                    : `Ô đặt tháp số ${idx + 1}`
                }
                className={`group absolute flex -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center transition-transform duration-150 ${
                  isSelected ? 'scale-105' : 'hover:scale-108 active:scale-95'
                }`}
                style={{
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                  width: '6.2%',
                  minWidth: '30px',
                  maxWidth: '74px',
                  zIndex: isSelected ? Math.round(slot.y) + 40 : Math.round(slot.y) + 8,
                }}
              >
                {isSelected ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-1.5 rounded-full border-2 border-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.85)]"
                  />
                ) : null}

                {/* Base stone/wood tower foundation pad */}
                <img
                  src={GAME_ASSETS.arena.towerPad}
                  alt={built ? '' : `Ô đặt tháp #${idx + 1}`}
                  draggable={false}
                  decoding="async"
                  className="h-auto w-full select-none drop-shadow-[0_2px_3px_rgba(20,42,14,0.28)]"
                />

                {/* Standing Defense Tower sprite anchored neatly on top of the pad */}
                {built ? (
                  <>
                    <img
                      src={GAME_ASSETS.towers[built.typeId]}
                      alt={`${TOWER_DEFS[built.typeId].name} cấp ${built.level}`}
                      draggable={false}
                      decoding="async"
                      style={{
                        transform: `translateX(-50%) scale(${tierScale})`,
                        transformOrigin: 'bottom center',
                        filter:
                          built.level === 3
                            ? 'drop-shadow(0 0 8px rgba(251, 191, 36, 0.72)) drop-shadow(0 4px 5px rgba(18, 32, 16, 0.42))'
                            : 'drop-shadow(0 4px 5px rgba(18, 32, 16, 0.40))',
                      }}
                      className="pointer-events-none absolute bottom-[14%] left-1/2 w-[98%] max-w-none select-none object-contain transition-transform duration-200"
                    />

                    {/* Subtle level pips underneath the tower base */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-1.5 left-1/2 flex -translate-x-1/2 items-center gap-[1px] rounded-full border border-white/70 px-1 py-[1px]"
                      style={{ backgroundColor: 'rgba(15, 32, 48, 0.88)' }}
                    >
                      {[1, 2, 3].map((lvl) => (
                        <Star
                          key={lvl}
                          className={`h-2 w-2 sm:h-2.5 sm:w-2.5 ${
                            lvl <= built.level
                              ? 'fill-amber-300 text-amber-500'
                              : 'fill-slate-700 text-slate-500'
                          }`}
                        />
                      ))}
                    </span>
                  </>
                ) : null}
              </button>
            );
          })}

          {/* Clean, Iconic Cedar-Timber Spawn Gate */}
          <div
            className="pointer-events-none absolute flex -translate-x-[50%] -translate-y-[74%] flex-col items-center"
            style={{
              left: `${(spawn.x / ARENA_WIDTH) * 100}%`,
              top: `${(spawn.y / ARENA_HEIGHT) * 100}%`,
              width: '7.8%',
              minWidth: '42px',
              maxWidth: '94px',
              zIndex: 990,
            }}
          >
            <img
              src={GAME_ASSETS.arena.spawnGate}
              alt="Cổng quái vật"
              draggable={false}
              decoding="async"
              className="h-auto w-full drop-shadow-[0_4px_5px_rgba(20,38,14,0.34)]"
            />
            <span
              className="mt-0.5 rounded-full border border-white/75 px-1.5 py-[1px] text-[8px] font-bold text-white whitespace-nowrap shadow sm:px-2 sm:text-[10px]"
              style={{ backgroundColor: 'rgba(136, 36, 32, 0.96)' }}
            >
              Cổng quái
            </span>
          </div>

          {/* Storybook Defender Gatehouse Keep */}
          <div
            className="pointer-events-none absolute flex -translate-x-[48%] -translate-y-[66%] flex-col items-center"
            style={{
              left: `${(base.x / ARENA_WIDTH) * 100}%`,
              top: `${(base.y / ARENA_HEIGHT) * 100}%`,
              width: '9.4%',
              minWidth: '50px',
              maxWidth: '112px',
              zIndex: 990,
            }}
          >
            <img
              src={GAME_ASSETS.arena.castleBase}
              alt="Thành phòng thủ"
              draggable={false}
              decoding="async"
              className="h-auto w-full drop-shadow-[0_4px_5px_rgba(20,38,14,0.34)]"
            />
            <span
              className="mt-0.5 rounded-full border border-white/75 px-1.5 py-[1px] text-[8px] font-bold text-white whitespace-nowrap shadow sm:px-2 sm:text-[10px]"
              style={{ backgroundColor: 'rgba(28, 56, 102, 0.96)' }}
            >
              Thành
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Floating Dock: Build 3 Manned Towers OR Upgrade/Sell Selected Tower OR Slim Status */}
      <footer
        className="pointer-events-none absolute inset-x-0 bottom-1.5 z-[1100] flex items-center justify-center px-2"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {selectedSlotIdx !== null && !selectedTower ? (
          <div
            className="pointer-events-auto flex max-w-[96vw] items-center gap-1.5 rounded-2xl border border-white/35 px-2.5 py-1.5 shadow-xl sm:gap-2.5 sm:px-3.5 sm:py-2"
            style={{ backgroundColor: 'rgba(13, 29, 46, 0.94)' }}
          >
            {TOWER_LIST.map((def) => {
              const affordable = gold >= def.buildCost;
              const isPreviewing = previewTypeId === def.id;
              return (
                <button
                  key={def.id}
                  type="button"
                  disabled={!affordable}
                  onMouseEnter={() => setPreviewTypeId(def.id)}
                  onMouseLeave={() => setPreviewTypeId(null)}
                  onFocus={() => setPreviewTypeId(def.id)}
                  onClick={() => handleBuild(def.id)}
                  aria-label={`Dựng ${def.name} giá ${def.buildCost} vàng`}
                  className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-2 py-1 text-left transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 sm:gap-2 sm:px-3 sm:py-1.5 ${
                    isPreviewing ? 'border-amber-300 ring-1 ring-amber-300' : 'border-white/20 hover:border-amber-200'
                  }`}
                  style={{
                    backgroundColor: isPreviewing
                      ? 'rgba(251, 191, 36, 0.20)'
                      : 'rgba(255, 255, 255, 0.10)',
                  }}
                >
                  <img
                    src={GAME_ASSETS.towers[def.id]}
                    alt={def.name}
                    draggable={false}
                    className="h-10 w-7 shrink-0 object-contain sm:h-14 sm:w-9"
                  />
                  <div className="flex flex-col leading-tight">
                    <span className="whitespace-nowrap text-[10px] font-bold text-white sm:text-xs">
                      {def.name}
                    </span>
                    <span className="hidden whitespace-nowrap text-[9px] text-white/75 md:inline">
                      {def.role}
                    </span>
                    <span className="inline-flex items-center gap-0.5 font-mono text-[9.5px] font-bold text-amber-300 sm:text-[10.5px]">
                      <Coins className="h-2.5 w-2.5" aria-hidden="true" />
                      {def.buildCost}
                    </span>
                  </div>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setSelectedSlotIdx(null);
                setPreviewTypeId(null);
              }}
              aria-label="Đóng bảng dựng tháp"
              className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/30 text-white hover:brightness-125"
              style={{ backgroundColor: 'rgba(255, 255, 255, 0.12)' }}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : selectedSlotIdx !== null && selectedTower ? (
          (() => {
            const def = TOWER_DEFS[selectedTower.typeId];
            const stats = getTowerStatsAtLevel(selectedTower.typeId, selectedTower.level);
            const upgradeCost = getUpgradeCost(selectedTower);
            const refund = getSellRefund(selectedTower);
            const canUpgrade = upgradeCost !== null && gold >= upgradeCost;

            return (
              <div
                className="pointer-events-auto flex max-w-[96vw] items-center gap-2 rounded-2xl border border-white/35 px-3 py-1.5 text-white shadow-xl sm:gap-3 sm:px-4 sm:py-2"
                style={{ backgroundColor: 'rgba(13, 29, 46, 0.94)' }}
              >
                <img
                  src={GAME_ASSETS.towers[selectedTower.typeId]}
                  alt={def.name}
                  draggable={false}
                  className="h-10 w-8 shrink-0 object-contain sm:h-14 sm:w-9"
                />
                <div className="flex flex-col leading-tight">
                  <span className="whitespace-nowrap text-[11px] font-extrabold text-amber-300 sm:text-xs">
                    {def.name} · Cấp {selectedTower.level}/3
                  </span>
                  <span className="whitespace-nowrap text-[9.5px] text-white/85 sm:text-[10.5px]">
                    Sát thương {stats.damage} · Tầm {stats.range} · Tốc độ {stats.fireRate}/s
                  </span>
                </div>

                {upgradeCost !== null ? (
                  <button
                    type="button"
                    disabled={!canUpgrade}
                    onClick={handleUpgrade}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-emerald-200/70 bg-emerald-600 px-2.5 py-1.5 text-[10.5px] font-bold text-white shadow hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-45 sm:px-3 sm:text-xs"
                  >
                    <ArrowUpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="whitespace-nowrap">Nâng cấp ({upgradeCost})</span>
                  </button>
                ) : (
                  <span className="whitespace-nowrap rounded-xl border border-amber-300/60 px-2.5 py-1 text-[10px] font-bold text-amber-200">
                    Tối đa
                  </span>
                )}

                <button
                  type="button"
                  onClick={handleSell}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-red-200/60 bg-red-600 px-2.5 py-1.5 text-[10.5px] font-bold text-white shadow hover:bg-red-500 sm:px-3 sm:text-xs"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="whitespace-nowrap">Bán (+{refund})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedSlotIdx(null)}
                  aria-label="Đóng thông tin tháp"
                  className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/30 text-white hover:brightness-125"
                  style={{ backgroundColor: 'rgba(255, 255, 255, 0.12)' }}
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          })()
        ) : (
          <AiPlate
            variant="navy"
            className="pointer-events-auto max-w-[94vw] px-4 py-0.5 text-[10px] font-bold sm:px-5 sm:py-1 sm:text-xs"
          >
            <span className="truncate text-center">
              {builtCount > 0
                ? `Đã dựng ${builtCount}/${info.towerSlots.length} tháp · Màn ${info.stage} · ${info.biomeLabel}`
                : `Bấm vào ô (+) để dựng 1 trong 3 loại tháp · ${info.biomeLabel}`}
            </span>
          </AiPlate>
        )}
      </footer>
    </main>
  );
}
