import { useMemo, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Shield } from 'lucide-react';
import { GAME_ASSETS, PROP_CATALOG, PROP_META } from '../game/assetManifest';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  TOTAL_STAGES,
  buildSmoothSvgPath,
  getStageByNumber,
} from '../game/chapterMapData';
import { playHudClickSound } from '../hud/soundFx';
import { AiPlate, AiPlateButton } from './AiPlate';

interface StagePreviewScreenProps {
  stage: number;
  onChangeStage: (nextStage: number) => void;
  onBackToMap: () => void;
}

/**
 * Clean, uncluttered non-snowy TD battlefield screen (ready for Bước 3: defense towers).
 * - Zero overlapping props, tower pads, or landmarks across all 50 stages.
 * - Spawn gate & castle keep sit safely inside the sunlit clearing, never clipping HUD bars.
 * - Fits 100% inside iPhone Safari landscape (`100dvh`) with zero vertical scroll.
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

  const handleShiftStage = (delta: number) => {
    const next = Math.max(1, Math.min(TOTAL_STAGES, stage + delta));
    if (next === stage) return;
    playHudClickSound(true, 'soft');
    setSelectedSlotIdx(null);
    onChangeStage(next);
  };

  return (
    <main
      className="fixed inset-0 flex h-[100dvh] max-h-[100dvh] w-full flex-col overflow-hidden bg-[#4e9946] select-none"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {/* Meadow clearing base */}
      <img
        src={GAME_ASSETS.bg.arenaMeadow}
        alt="Sân đấu đồng cỏ không tuyết"
        draggable={false}
        decoding="async"
        referrerPolicy="no-referrer"
        style={{ filter: info.arenaToneFilter }}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-[filter] duration-300"
      />

      {/* Sleek Top HUD Bar — sits strictly above the playable arena clearing */}
      <header
        className="relative z-30 flex h-[40px] shrink-0 items-center justify-between gap-2 px-2.5 sm:h-[46px] sm:px-5"
        style={{
          background:
            'linear-gradient(to bottom, rgba(16, 36, 58, 0.72) 0%, rgba(16, 36, 58, 0.14) 85%, rgba(16, 36, 58, 0) 100%)',
        }}
      >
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
          className="min-h-[28px] gap-1.5 px-2.5 sm:min-h-[34px] sm:gap-2 sm:px-4"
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
          className="min-h-[28px] px-2.5 text-[10.5px] font-bold sm:min-h-[34px] sm:px-4 sm:text-xs"
        >
          <Shield className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
          <span className="whitespace-nowrap">
            {info.difficulty} · {info.waveCount} đợt
          </span>
        </AiPlate>
      </header>

      {/* Main Battlefield Stage — strictly fits BOTH height & width inside 100dvh */}
      <div
        onClick={() => setSelectedSlotIdx(null)}
        className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-1 py-1"
      >
        <div
          className="relative"
          style={{
            aspectRatio: `${ARENA_WIDTH} / ${ARENA_HEIGHT}`,
            maxHeight: '100%',
            maxWidth: '100%',
            height: '100%',
            width: 'auto',
          }}
        >
          {/* SVG Layer: Velvety smooth hand-painted country dirt road */}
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

            {/* Wide soft mossy turf shoulder blending path naturally into the meadow */}
            <path
              d={pathD}
              fill="none"
              stroke="#4f7e2d"
              strokeWidth="74"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.32"
            />

            {/* Soft earth berm shadow */}
            <path
              d={pathD}
              fill="none"
              stroke="#4b5a22"
              strokeWidth="64"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.34"
              transform="translate(0 2)"
            />

            {/* Warm muted sepia hand-inked border */}
            <path
              d={pathD}
              fill="none"
              stroke="#8c6d42"
              strokeWidth="58"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Silky smooth warm golden-tan dirt texture fill */}
            <path
              d={pathD}
              fill="none"
              stroke="url(#smoothDirtRoad)"
              strokeWidth="53"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Gentle sunlit cream bevel along inner center lane */}
            <path
              d={pathD}
              fill="none"
              stroke="#f9ecc8"
              strokeWidth="28"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.24"
            />

            {/* Subtle worn inner wheel-track warmth */}
            <path
              d={pathD}
              fill="none"
              stroke="#b78e52"
              strokeWidth="6"
              strokeDasharray="24 22"
              strokeLinecap="round"
              opacity="0.22"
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
                  width: '6.4%',
                  minWidth: '28px',
                  maxWidth: '64px',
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

          {/* Clean, Iconic, Super-Readable Timber Spawn Gate (safely inside meadow clearing) */}
          <div
            className="pointer-events-none absolute flex -translate-x-[50%] -translate-y-[74%] flex-col items-center"
            style={{
              left: `${(spawn.x / ARENA_WIDTH) * 100}%`,
              top: `${(spawn.y / ARENA_HEIGHT) * 100}%`,
              width: '8.2%',
              minWidth: '38px',
              maxWidth: '82px',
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
              width: '10%',
              minWidth: '46px',
              maxWidth: '98px',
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

      {/* Slim Bottom Status Dock */}
      <footer className="relative z-30 flex h-[32px] shrink-0 items-center justify-center px-3 sm:h-[36px]">
        <AiPlate
          variant="navy"
          className="max-w-[94vw] px-4 py-0.5 text-[10px] font-bold sm:px-5 sm:py-1 sm:text-xs"
        >
          <span className="truncate text-center">
            {selectedSlotIdx !== null
              ? `Ô đặt tháp #${selectedSlotIdx + 1} · Sẵn sàng dựng tháp ở Bước 3`
              : `${info.towerSlots.length} ô đặt tháp · Màn ${info.stage} (${info.zoneName})`}
          </span>
        </AiPlate>
      </footer>
    </main>
  );
}
