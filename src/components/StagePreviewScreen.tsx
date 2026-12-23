import { useMemo, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Shield } from 'lucide-react';
import { GAME_ASSETS, PROP_CATALOG, PROP_META } from '../game/assetManifest';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  TOTAL_STAGES,
  buildSmoothSvgPath,
  getStageByNumber,
  type RoadThemeId,
} from '../game/chapterMapData';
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
 * Full-bleed Widescreen TD Battlefield Screen (1200x560 clearing).
 * - Uses floating top/bottom HUD bars so mobile landscape uses 100% of screen height.
 * - Cycles across 5 distinct hand-painted non-snowy biomes + matched road palettes.
 * - Zero overlapping props, spacious 4-5 tower pads, crisp readable landmarks.
 */
export function StagePreviewScreen({
  stage,
  onChangeStage,
  onBackToMap,
}: StagePreviewScreenProps) {
  const info = useMemo(() => getStageByNumber(stage), [stage]);
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number | null>(null);

  const pathD = useMemo(() => buildSmoothSvgPath(info.pathPoints), [info.pathPoints]);
  const spawn = info.pathPoints[0];
  const base = info.pathPoints[info.pathPoints.length - 1];
  const roadStyle = ROAD_PALETTES[info.roadTheme];
  const arenaBgUrl = GAME_ASSETS.bg[info.arenaBgKey];

  const handleShiftStage = (delta: number) => {
    const next = Math.max(1, Math.min(TOTAL_STAGES, stage + delta));
    if (next === stage) return;
    playHudClickSound(true, 'soft');
    setSelectedSlotIdx(null);
    onChangeStage(next);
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

      {/* Floating Top HUD Bar — zero lost height on compact mobile landscape */}
      <header
        className="pointer-events-none absolute inset-x-0 top-0 z-30 flex h-[40px] items-center justify-between gap-2 px-2.5 sm:h-[46px] sm:px-5"
        style={{
          paddingTop: 'env(safe-area-inset-top)',
          background:
            'linear-gradient(to bottom, rgba(16, 36, 58, 0.68) 0%, rgba(16, 36, 58, 0.14) 80%, rgba(16, 36, 58, 0) 100%)',
        }}
      >
        <div className="pointer-events-auto">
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
            <span className="hidden text-white/60 sm:inline">·</span>
            <span className="hidden font-semibold text-white whitespace-nowrap sm:inline">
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

        <AiPlate
          variant={info.isBoss ? 'red' : 'green'}
          className="pointer-events-auto min-h-[28px] px-2.5 text-[10.5px] font-bold sm:min-h-[34px] sm:px-4 sm:text-xs"
        >
          <Shield className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
          <span className="whitespace-nowrap">
            {info.difficulty} · {info.waveCount} đợt
          </span>
        </AiPlate>
      </header>

      {/* Main Widescreen 1200x560 Battlefield Stage — fills maximum landscape area */}
      <div
        onClick={() => setSelectedSlotIdx(null)}
        className="relative flex h-full w-full items-center justify-center overflow-hidden"
      >
        <div
          className="relative"
          style={{
            width:
              'min(100%, calc((100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom)) * 1200 / 560))',
            aspectRatio: `${ARENA_WIDTH} / ${ARENA_HEIGHT}`,
          }}
        >
          {/* SVG Layer: Smooth hand-painted biome-matched path */}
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

            {/* Soft turf shoulder */}
            <path
              d={pathD}
              fill="none"
              stroke={roadStyle.shoulder}
              strokeWidth="76"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.32"
            />

            {/* Ground depth shadow */}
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

            {/* Hand-inked outer edge */}
            <path
              d={pathD}
              fill="none"
              stroke={roadStyle.border}
              strokeWidth="60"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Base silky dirt fill */}
            <path
              d={pathD}
              fill="none"
              stroke="url(#smoothDirtRoad)"
              strokeWidth="54"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Biome color glaze */}
            <path
              d={pathD}
              fill="none"
              stroke={roadStyle.tint}
              strokeWidth="54"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={roadStyle.tintOpacity}
            />

            {/* Gentle sunlit inner bevel */}
            <path
              d={pathD}
              fill="none"
              stroke={roadStyle.centerBevel}
              strokeWidth="28"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.24"
            />

            {/* Subtle inner wheel-track / stone seams */}
            <path
              d={pathD}
              fill="none"
              stroke={roadStyle.seamColor}
              strokeWidth="6"
              strokeDasharray={roadStyle.seamDash}
              strokeLinecap="round"
              opacity="0.28"
            />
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

          {/* Spacious, well-separated '+' Tower Foundation Plots */}
          {info.towerSlots.map((slot, idx) => {
            const leftPct = (slot.x / ARENA_WIDTH) * 100;
            const topPct = (slot.y / ARENA_HEIGHT) * 100;
            const isSelected = selectedSlotIdx === idx;

            return (
              <button
                key={`${stage}-slot-${idx}`}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  playHudClickSound(true, isSelected ? 'soft' : 'shield');
                  setSelectedSlotIdx(isSelected ? null : idx);
                }}
                aria-label={`Ô đặt tháp số ${idx + 1}`}
                className={`group absolute flex -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center transition-transform duration-150 hover:scale-108 active:scale-95 ${
                  isSelected ? 'scale-110' : ''
                }`}
                style={{
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                  width: '6.2%',
                  minWidth: '30px',
                  maxWidth: '74px',
                  zIndex: Math.round(slot.y) + 8,
                }}
              >
                {isSelected ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-1 rounded-full border-2 border-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.85)]"
                  />
                ) : null}
                <img
                  src={GAME_ASSETS.arena.towerPad}
                  alt={`Ô đặt tháp #${idx + 1}`}
                  draggable={false}
                  decoding="async"
                  className="h-auto w-full select-none drop-shadow-[0_2px_3px_rgba(20,42,14,0.28)]"
                />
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

      {/* Floating Slim Bottom Status Pill */}
      <footer
        className="pointer-events-none absolute inset-x-0 bottom-1 z-30 flex items-center justify-center px-3"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <AiPlate
          variant="navy"
          className="pointer-events-auto max-w-[94vw] px-4 py-0.5 text-[10px] font-bold sm:px-5 sm:py-1 sm:text-xs"
        >
          <span className="truncate text-center">
            {selectedSlotIdx !== null
              ? `Ô đặt tháp #${selectedSlotIdx + 1} · Sẵn sàng dựng tháp ở Bước 3`
              : `${info.towerSlots.length} ô đặt tháp · Màn ${info.stage} · ${info.biomeLabel}`}
          </span>
        </AiPlate>
      </footer>
    </main>
  );
}
