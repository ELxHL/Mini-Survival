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
  treePine: { w: 62, h: 88 },
  rock: { w: 62, h: 54 },
  fence: { w: 68, h: 58 },
  ruin: { w: 50, h: 64 },
};

/**
 * Distinct non-snowy battlefield preview for every stage (1..50).
 * Composes unique depth-sorted AI environment props (trees, boulders, fences, ruins),
 * AI stone/timber tower placement pads, AI spawn gate, AI defender castle,
 * and AI glossy UI plates — all loaded from compact cached external WebP files.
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
    <main className="relative flex h-screen w-screen flex-col overflow-hidden bg-[#4e9946] select-none">
      {/* Universal non-snowy meadow base with per-zone/per-stage subtle lighting variation */}
      <img
        src={GAME_ASSETS.bg.arenaMeadow}
        alt="Sân đấu đồng cỏ không tuyết"
        draggable={false}
        decoding="async"
        referrerPolicy="no-referrer"
        style={{ filter: info.arenaToneFilter }}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-[filter] duration-300"
      />

      {/* Crisp Single-Row Top Bar using AI glossy button plates (100% Safari-safe) */}
      <header
        className="relative z-30 flex shrink-0 items-center justify-between gap-1.5 px-2 py-1.5 sm:gap-3 sm:px-5 sm:py-2.5"
        style={{
          background:
            'linear-gradient(to bottom, rgba(16, 36, 58, 0.72) 0%, rgba(16, 36, 58, 0.18) 80%, rgba(16, 36, 58, 0) 100%)',
        }}
      >
        <AiPlateButton
          variant="navy"
          onClick={() => {
            playHudClickSound(true, 'soft');
            onBackToMap();
          }}
          className="min-h-[34px] px-3 text-[11px] sm:min-h-[40px] sm:px-5 sm:text-sm"
        >
          <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
          <span>Bản đồ</span>
        </AiPlateButton>

        <AiPlate
          variant="navy"
          className="min-h-[34px] gap-1 px-2.5 sm:min-h-[40px] sm:gap-2 sm:px-4"
        >
          <button
            type="button"
            disabled={stage <= 1}
            onClick={() => handleShiftStage(-1)}
            aria-label="Màn trước"
            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-white hover:brightness-125 disabled:opacity-35 sm:h-7 sm:w-7"
            style={{ backgroundColor: 'rgba(255, 255, 255, 0.18)' }}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-1 text-[11px] sm:gap-1.5 sm:text-sm">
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
            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-white hover:brightness-125 disabled:opacity-35 sm:h-7 sm:w-7"
            style={{ backgroundColor: 'rgba(255, 255, 255, 0.18)' }}
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </AiPlate>

        <AiPlate
          variant={info.isBoss ? 'red' : 'navy'}
          className="min-h-[34px] px-3 text-[11px] font-extrabold text-amber-200 sm:min-h-[40px] sm:px-4 sm:text-sm"
        >
          <span>{info.difficulty}</span>
        </AiPlate>
      </header>

      {/* Main Battlefield Stage: Dynamic Road + Composed AI Prop Pack + AI Tower Pads + Landmarks */}
      <div className="relative flex flex-1 items-center justify-center p-1 sm:p-3">
        <div
          className="relative w-full max-w-[1280px]"
          style={{ aspectRatio: `${ARENA_WIDTH} / ${ARENA_HEIGHT}` }}
        >
          {/* SVG Layer strictly for smooth winding dirt enemy path */}
          <svg
            viewBox={`0 0 ${ARENA_WIDTH} ${ARENA_HEIGHT}`}
            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
            aria-hidden="true"
          >
            <path
              d={pathD}
              fill="none"
              stroke="#1e4219"
              strokeWidth="74"
              strokeLinecap="round"
              strokeLinejoin="round"
              transform="translate(0 7)"
              opacity="0.22"
            />
            <path
              d={pathD}
              fill="none"
              stroke="#3f6e28"
              strokeWidth="70"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={pathD}
              fill="none"
              stroke="#c79e65"
              strokeWidth="58"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={pathD}
              fill="none"
              stroke="#ebd29e"
              strokeWidth="44"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={pathD}
              fill="none"
              stroke="#b5864c"
              strokeWidth="5"
              strokeDasharray="14 20"
              strokeLinecap="round"
              opacity="0.72"
            />
          </svg>

          {/* Depth-sorted unique AI environment props per stage (zero snow!) */}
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
                    className="h-auto w-full select-none drop-shadow-[0_6px_6px_rgba(22,48,18,0.34)]"
                    style={{
                      transform: prop.flip ? 'scaleX(-1)' : undefined,
                      transformOrigin: 'bottom center',
                    }}
                  />
                </div>
              );
            })}
          </div>

          {/* Interactive AI Stone & Timber Tower Placement Pads */}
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
                className={`group absolute flex -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center transition-transform duration-150 hover:scale-110 active:scale-95 focus-visible:outline-2 focus-visible:outline-amber-300 ${
                  active ? 'scale-115' : ''
                }`}
                style={{
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                  width: '6.8%',
                  minWidth: '28px',
                  maxWidth: '72px',
                  zIndex: Math.round(slot.y) + 10,
                }}
              >
                {active ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-1.5 rounded-full border-[3px] border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.9)]"
                    style={{ backgroundColor: 'rgba(251, 191, 36, 0.22)' }}
                  />
                ) : null}
                <img
                  src={GAME_ASSETS.arena.towerPad}
                  alt={`Ô đặt tháp #${idx + 1}`}
                  draggable={false}
                  decoding="async"
                  className={`h-auto w-full select-none drop-shadow-[0_5px_6px_rgba(18,40,14,0.42)] ${
                    active ? 'brightness-110' : 'group-hover:brightness-105'
                  }`}
                />
              </button>
            );
          })}

          {/* AI Enemy Spawn Gate Landmark */}
          <div
            className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-[66%] flex-col items-center"
            style={{
              left: `${(spawn.x / ARENA_WIDTH) * 100}%`,
              top: `${(spawn.y / ARENA_HEIGHT) * 100}%`,
              width: '8.4%',
              minWidth: '38px',
              maxWidth: '90px',
              zIndex: 990,
            }}
          >
            <img
              src={GAME_ASSETS.arena.spawnGate}
              alt="Cổng quái vật"
              draggable={false}
              decoding="async"
              className="h-auto w-full drop-shadow-[0_6px_8px_rgba(16,32,12,0.45)]"
            />
            <span
              className="mt-0.5 rounded-full border border-white/75 px-2 py-[1px] text-[8.5px] font-bold text-white whitespace-nowrap shadow sm:text-[10.5px]"
              style={{ backgroundColor: 'rgba(127, 29, 29, 0.96)' }}
            >
              Cổng quái
            </span>
          </div>

          {/* AI Defender Castle Keep Landmark */}
          <div
            className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-[68%] flex-col items-center"
            style={{
              left: `${(base.x / ARENA_WIDTH) * 100}%`,
              top: `${(base.y / ARENA_HEIGHT) * 100}%`,
              width: '9.8%',
              minWidth: '46px',
              maxWidth: '106px',
              zIndex: 990,
            }}
          >
            <img
              src={GAME_ASSETS.arena.castleBase}
              alt="Thành phòng thủ"
              draggable={false}
              decoding="async"
              className="h-auto w-full drop-shadow-[0_6px_8px_rgba(16,32,12,0.45)]"
            />
            <span
              className="mt-0.5 rounded-full border border-white/75 px-2 py-[1px] text-[8.5px] font-bold text-white whitespace-nowrap shadow sm:text-[10.5px]"
              style={{ backgroundColor: 'rgba(30, 58, 138, 0.96)' }}
            >
              Thành
            </span>
          </div>
        </div>
      </div>

      {/* Crisp Bottom Info Caption using AI glossy Navy plate */}
      <footer className="relative z-30 flex shrink-0 items-center justify-center px-3 pb-2.5 sm:pb-3.5">
        <AiPlate
          variant="navy"
          className="max-w-[94vw] px-4 py-1 text-[10.5px] font-bold sm:px-6 sm:py-1.5 sm:text-xs"
        >
          <span className="truncate text-center">
            {selectedSlot !== null
              ? `Đã chọn ô #${selectedSlot + 1} · Sẵn sàng đặt tháp ở Bước 3`
              : `${info.towerSlots.length} ô đặt tháp · ${info.props.length} cảnh quan riêng · Màn ${info.stage}`}
          </span>
        </AiPlate>
      </footer>
    </main>
  );
}
