import { useMemo, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { GAME_ASSETS, type AssetPropId } from '../game/assetManifest';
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

const PROP_BASE_SIZES: Record<AssetPropId, { w: number; h: number }> = {
  treeOak: { w: 78, h: 86 },
  treeBlossom: { w: 74, h: 84 },
  treePine: { w: 64, h: 88 },
  rock: { w: 60, h: 52 },
  fence: { w: 68, h: 56 },
  ruin: { w: 50, h: 62 },
  bushDaisy: { w: 72, h: 46 },
  flowersTuft: { w: 58, h: 38 },
  shrubStones: { w: 60, h: 40 },
  cottageHut: { w: 82, h: 82 },
  signpostLogs: { w: 74, h: 68 },
  fernsReeds: { w: 62, h: 48 },
};

/**
 * Handcrafted storybook TD battlefield preview (zero snow).
 * - Fixed 100dvh viewport with safe-area padding: ZERO vertical scroll on iPhone Safari landscape!
 * - Real AI-painted seamless sandy-pebble dirt road texture (no flat highway dashed stripes).
 * - Grounded timber-stone tunnel spawn gate, flat low-profile '+' tower plots,
 *   storybook village gatehouse defender base, and 18–24 layered environment props per stage.
 */
export function StagePreviewScreen({
  stage,
  onChangeStage,
  onBackToMap,
}: StagePreviewScreenProps) {
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const info = useMemo(() => getStageByNumber(stage), [stage]);
  const pathD = useMemo(() => buildSmoothSvgPath(info.pathPoints), [info.pathPoints]);
  const spawn = info.pathPoints[0];
  const base = info.pathPoints[info.pathPoints.length - 1];

  const handleShiftStage = (delta: number) => {
    const next = Math.max(1, Math.min(TOTAL_STAGES, stage + delta));
    if (next === stage) return;
    playHudClickSound(true, 'soft');
    setSelectedSlot(null);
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
      {/* Universal non-snowy meadow base with subtle per-stage lighting variation */}
      <img
        src={GAME_ASSETS.bg.arenaMeadow}
        alt="Sân đấu đồng cỏ không tuyết"
        draggable={false}
        decoding="async"
        referrerPolicy="no-referrer"
        style={{ filter: info.arenaToneFilter }}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-[filter] duration-300"
      />

      {/* Slim Compact Top Bar fitting cleanly inside short iPhone Safari landscape */}
      <header
        className="relative z-30 flex h-[40px] shrink-0 items-center justify-between gap-2 px-2.5 sm:h-[48px] sm:px-5"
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
          className="min-h-[28px] px-3 text-[11px] sm:min-h-[34px] sm:px-4 sm:text-sm"
        >
          <ArrowLeft className="h-3 w-3 sm:h-4 sm:w-4" aria-hidden="true" />
          <span>Bản đồ</span>
        </AiPlateButton>

        <AiPlate
          variant="navy"
          className="min-h-[28px] gap-1 px-2.5 sm:min-h-[34px] sm:gap-2 sm:px-4"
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

          <div className="flex items-center gap-1 text-[10.5px] sm:gap-1.5 sm:text-xs">
            <span className="font-extrabold text-amber-300 whitespace-nowrap">
              Màn {info.stage}/{TOTAL_STAGES}
            </span>
            <span className="hidden text-white/60 sm:inline" aria-hidden="true">·</span>
            <span className="hidden font-semibold text-white whitespace-nowrap sm:inline">
              {info.zoneName}
            </span>
            <span className="text-white/60" aria-hidden="true">·</span>
            <span className="font-semibold text-sky-200 whitespace-nowrap">{info.waveCount} đợt</span>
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
          variant={info.isBoss ? 'red' : 'navy'}
          className="min-h-[28px] px-3 text-[10.5px] font-extrabold text-amber-100 sm:min-h-[34px] sm:px-4 sm:text-xs"
        >
          <span>{info.difficulty}</span>
        </AiPlate>
      </header>

      {/* Main Battlefield Stage — strictly fits BOTH height & width so ZERO vertical scrolling occurs! */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-1 py-0.5 sm:px-2 sm:py-1">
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
          {/* SVG Layer: Hand-painted AI seamless dirt-and-pebble country trail (NO highway dashed stripes!) */}
          <svg
            viewBox={`0 0 ${ARENA_WIDTH} ${ARENA_HEIGHT}`}
            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <pattern
                id="handpaintedRoad"
                patternUnits="userSpaceOnUse"
                width="180"
                height="180"
              >
                <image
                  href={GAME_ASSETS.arena.roadTexture}
                  width="180"
                  height="180"
                  preserveAspectRatio="xMidYMid slice"
                />
              </pattern>
            </defs>

            {/* Soft ground contact shadow under worn path depression */}
            <path
              d={pathD}
              fill="none"
              stroke="#24471b"
              strokeWidth="76"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.18"
              transform="translate(0 3)"
            />

            {/* Organic grassy-earth outer shoulder */}
            <path
              d={pathD}
              fill="none"
              stroke="#5c7d32"
              strokeWidth="72"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.72"
            />

            {/* Thin hand-inked earthy brown edge matching storybook prop outlines */}
            <path
              d={pathD}
              fill="none"
              stroke="#7b613c"
              strokeWidth="62"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Seamless AI-painted sandy earth & pebble texture fill */}
            <path
              d={pathD}
              fill="none"
              stroke="url(#handpaintedRoad)"
              strokeWidth="56"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Subtle warm sunlit center wear track for natural depth */}
            <path
              d={pathD}
              fill="none"
              stroke="#f5e3ba"
              strokeWidth="20"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.22"
            />
          </svg>

          {/* Depth-sorted rich storybook environment props (18–24 per stage, ZERO snow!) */}
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            {info.props.map((prop, idx) => {
              const size = PROP_BASE_SIZES[prop.id];
              const widthPct = ((size.w * prop.scale) / ARENA_WIDTH) * 100;
              const leftPct = (prop.x / ARENA_WIDTH) * 100;
              const bottomPct = ((ARENA_HEIGHT - prop.y) / ARENA_HEIGHT) * 100;
              return (
                <div
                  key={`${info.stage}-prop-${idx}`}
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
                    className="h-auto w-full select-none drop-shadow-[0_4px_4px_rgba(24,48,18,0.28)]"
                    style={{
                      transform: prop.flip ? 'scaleX(-1)' : undefined,
                      transformOrigin: 'bottom center',
                    }}
                  />
                </div>
              );
            })}
          </div>

          {/* Interactive Flat Hand-Painted '+' Tower Foundation Plots */}
          {info.towerSlots.map((slot, idx) => {
            const active = selectedSlot === idx;
            const leftPct = (slot.x / ARENA_WIDTH) * 100;
            const topPct = (slot.y / ARENA_HEIGHT) * 100;

            return (
              <button
                key={`${info.stage}-slot-${idx}`}
                type="button"
                onClick={() => {
                  playHudClickSound(true, active ? 'soft' : 'shield');
                  setSelectedSlot(active ? null : idx);
                }}
                aria-label={`Ô đặt tháp số ${idx + 1}`}
                className={`group absolute flex -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center transition-transform duration-150 hover:scale-108 active:scale-95 focus-visible:outline-2 focus-visible:outline-white ${
                  active ? 'scale-110' : ''
                }`}
                style={{
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                  width: '7.2%',
                  minWidth: '28px',
                  maxWidth: '72px',
                  zIndex: Math.round(slot.y) + 8,
                }}
              >
                {active ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-1 rounded-full border-2 border-white shadow-[0_0_10px_rgba(255,255,255,0.75)]"
                  />
                ) : null}
                <img
                  src={GAME_ASSETS.arena.towerPad}
                  alt={`Ô đặt tháp #${idx + 1}`}
                  draggable={false}
                  decoding="async"
                  className={`h-auto w-full select-none drop-shadow-[0_2px_3px_rgba(20,42,14,0.3)] ${
                    active ? 'brightness-108' : 'group-hover:brightness-104'
                  }`}
                />
              </button>
            );
          })}

          {/* Grounded Hand-Painted Timber & Stone Spawn Gate Tunnel */}
          <div
            className="pointer-events-none absolute flex -translate-x-[52%] -translate-y-[66%] flex-col items-center"
            style={{
              left: `${(spawn.x / ARENA_WIDTH) * 100}%`,
              top: `${(spawn.y / ARENA_HEIGHT) * 100}%`,
              width: '8.8%',
              minWidth: '40px',
              maxWidth: '88px',
              zIndex: 990,
            }}
          >
            <img
              src={GAME_ASSETS.arena.spawnGate}
              alt="Cổng quái vật"
              draggable={false}
              decoding="async"
              className="h-auto w-full drop-shadow-[0_4px_5px_rgba(20,38,14,0.36)]"
            />
            <span
              className="mt-0.5 rounded-full border border-white/70 px-1.5 py-[1px] text-[8px] font-bold text-white whitespace-nowrap shadow sm:px-2 sm:text-[10px]"
              style={{ backgroundColor: 'rgba(112, 34, 30, 0.94)' }}
            >
              Cổng quái
            </span>
          </div>

          {/* Grounded Storybook Defender Gatehouse Castle Base */}
          <div
            className="pointer-events-none absolute flex -translate-x-[48%] -translate-y-[66%] flex-col items-center"
            style={{
              left: `${(base.x / ARENA_WIDTH) * 100}%`,
              top: `${(base.y / ARENA_HEIGHT) * 100}%`,
              width: '10.6%',
              minWidth: '48px',
              maxWidth: '108px',
              zIndex: 990,
            }}
          >
            <img
              src={GAME_ASSETS.arena.castleBase}
              alt="Thành phòng thủ"
              draggable={false}
              decoding="async"
              className="h-auto w-full drop-shadow-[0_4px_5px_rgba(20,38,14,0.36)]"
            />
            <span
              className="mt-0.5 rounded-full border border-white/70 px-1.5 py-[1px] text-[8px] font-bold text-white whitespace-nowrap shadow sm:px-2 sm:text-[10px]"
              style={{ backgroundColor: 'rgba(28, 56, 102, 0.94)' }}
            >
              Thành
            </span>
          </div>
        </div>
      </div>

      {/* Slim Bottom Info Caption fitting tightly within 100dvh */}
      <footer className="relative z-30 flex h-[30px] shrink-0 items-center justify-center px-3 sm:h-[36px]">
        <AiPlate
          variant="navy"
          className="max-w-[94vw] px-4 py-0.5 text-[10px] font-bold sm:px-5 sm:py-1 sm:text-xs"
        >
          <span className="truncate text-center">
            {selectedSlot !== null
              ? `Đã chọn ô #${selectedSlot + 1} · Sẵn sàng gắn tháp ở Bước 3`
              : `${info.towerSlots.length} ô đặt tháp · ${info.props.length} cảnh quan riêng · Màn ${info.stage}`}
          </span>
        </AiPlate>
      </footer>
    </main>
  );
}
