import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Crown, Play, Star } from 'lucide-react';
import { GAME_ASSETS } from '../game/assetManifest';
import {
  CHAPTER_1_STAGES,
  TOTAL_STAGES,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  buildSmoothSvgPath,
  getStageByNumber,
  getZoneForScrollX,
  type StageNode,
} from '../game/chapterMapData';
import { playHudClickSound } from '../hud/soundFx';
import { AiPlate, AiPlateButton } from './AiPlate';

interface ChapterMapScreenProps {
  selectedStage: number;
  onSelectStage: (stage: number) => void;
  onOpenStagePreview: (stage: number) => void;
  onBackToLobby: () => void;
}

/**
 * Horizontal panoramic 50-stage single-chapter overworld map (non-snowy general theme).
 * Uses compact cached external WebP backgrounds and AI-rendered glossy button plates.
 */
export function ChapterMapScreen({
  selectedStage,
  onSelectStage,
  onOpenStagePreview,
  onBackToLobby,
}: ChapterMapScreenProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const stripRef = useRef<HTMLDivElement | null>(null);
  const dragState = useRef<{ active: boolean; startX: number; scrollLeft: number }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
  });

  const [activeZoneName, setActiveZoneName] = useState(getStageByNumber(selectedStage).zoneName);

  const trailPath = useMemo(() => buildSmoothSvgPath(CHAPTER_1_STAGES), []);
  const currentStage = useMemo(() => getStageByNumber(selectedStage), [selectedStage]);
  const totalStars = useMemo(
    () => CHAPTER_1_STAGES.reduce((sum, s) => sum + s.starsEarned, 0),
    [],
  );

  // Smoothly scroll the panoramic map so a chosen stage pin sits centered in view
  const scrollToStage = useCallback((stageNum: number, behavior: ScrollBehavior = 'smooth') => {
    const el = scrollRef.current;
    if (!el) return;
    const node = getStageByNumber(stageNum);
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const targetX = (node.x / WORLD_WIDTH) * el.scrollWidth - el.clientWidth / 2;
    el.scrollTo({ left: Math.max(0, Math.min(maxScroll, targetX)), behavior });

    const pill = stripRef.current?.querySelector(`[data-jump-stage="${stageNum}"]`) as HTMLElement | null;
    pill?.scrollIntoView({ behavior, block: 'nearest', inline: 'center' });
  }, []);

  useEffect(() => {
    scrollToStage(selectedStage, 'auto');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el || el.scrollWidth === 0) return;
    const centerLogicalX = ((el.scrollLeft + el.clientWidth / 2) / el.scrollWidth) * WORLD_WIDTH;
    setActiveZoneName(getZoneForScrollX(centerLogicalX).name);
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (!el) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      el.scrollLeft += e.deltaY;
    }
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    const el = scrollRef.current;
    if (!el) return;
    dragState.current = { active: true, startX: e.clientX, scrollLeft: el.scrollLeft };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.active) return;
    const el = scrollRef.current;
    if (!el) return;
    el.scrollLeft = dragState.current.scrollLeft - (e.clientX - dragState.current.startX);
  };

  const handlePointerUp = () => {
    dragState.current.active = false;
  };

  const handlePickStage = (node: StageNode) => {
    playHudClickSound(true, node.isBoss ? 'shield' : 'soft');
    onSelectStage(node.stage);
    scrollToStage(node.stage, 'smooth');
  };

  const handleStep = (delta: number) => {
    const next = Math.max(1, Math.min(TOTAL_STAGES, selectedStage + delta));
    playHudClickSound(true, 'soft');
    onSelectStage(next);
    scrollToStage(next, 'smooth');
  };

  return (
    <main className="relative flex h-screen w-screen flex-col overflow-hidden bg-[#58a860] select-none">
      {/* Compact Top Bar using AI glossy WebP plates (Safari-safe) */}
      <header
        className="relative z-30 flex shrink-0 items-center justify-between gap-2 px-2.5 py-1.5 sm:px-5 sm:py-2.5"
        style={{
          background:
            'linear-gradient(to bottom, rgba(16, 36, 58, 0.72) 0%, rgba(16, 36, 58, 0.25) 75%, rgba(16, 36, 58, 0) 100%)',
        }}
      >
        <AiPlateButton
          variant="navy"
          onClick={() => {
            playHudClickSound(true, 'soft');
            onBackToLobby();
          }}
          className="min-h-[36px] px-4 text-xs sm:min-h-[42px] sm:px-5 sm:text-sm"
        >
          <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
          <span>Quay lại</span>
        </AiPlateButton>

        <AiPlate
          variant="red"
          className="min-h-[36px] max-w-[52vw] px-4 text-xs font-extrabold sm:min-h-[42px] sm:px-7 sm:text-base"
        >
          <span className="truncate drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]">
            Chương 1 · {activeZoneName}
          </span>
        </AiPlate>

        <AiPlate variant="navy" className="min-h-[36px] px-3.5 text-xs font-bold sm:min-h-[42px] sm:px-5 sm:text-sm">
          <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300 sm:h-4 sm:w-4" aria-hidden="true" />
          <span className="font-mono tabular-nums">
            {totalStars}/{TOTAL_STAGES * 3}
          </span>
        </AiPlate>
      </header>

      {/* Main Panoramic Scrollable 50-Stage Map */}
      <div className="relative flex-1 overflow-hidden">
        {/* Left/Right quick-pan arrows (explicit rgba for Safari compatibility) */}
        <button
          type="button"
          aria-label="Cuộn bản đồ sang trái"
          onClick={() => scrollRef.current?.scrollBy({ left: -520, behavior: 'smooth' })}
          className="absolute top-1/2 left-2 z-20 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-2 border-white text-white shadow-md transition-transform hover:scale-105 active:scale-95 sm:h-11 sm:w-11"
          style={{ backgroundColor: 'rgba(16, 37, 63, 0.88)' }}
        >
          <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Cuộn bản đồ sang phải"
          onClick={() => scrollRef.current?.scrollBy({ left: 520, behavior: 'smooth' })}
          className="absolute top-1/2 right-2 z-20 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-2 border-white text-white shadow-md transition-transform hover:scale-105 active:scale-95 sm:h-11 sm:w-11"
          style={{ backgroundColor: 'rgba(16, 37, 63, 0.88)' }}
        >
          <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
        </button>

        {/* Scrollable World Container */}
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className="h-full w-full cursor-grab overflow-x-auto overflow-y-hidden active:cursor-grabbing"
          style={{ scrollbarWidth: 'none' }}
        >
          <div className="relative h-full min-w-[2100px] sm:min-w-[2800px] lg:min-w-[3400px]">
            {/* 3 seamless non-snowy sunlit WebP zones cross-faded with horizontal alpha masks */}
            <div className="absolute inset-0 h-full w-full overflow-hidden">
              <div className="absolute inset-y-0 left-0 w-[37%] overflow-hidden">
                <img
                  src={GAME_ASSETS.bg.zone1}
                  alt="Đồng Xanh — Màn 1 đến 17"
                  draggable={false}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center"
                />
              </div>
              <div
                className="absolute inset-y-0 left-[30.5%] w-[39%] overflow-hidden"
                style={{
                  maskImage: 'linear-gradient(to right, transparent 0%, black 14%, black 86%, transparent 100%)',
                  WebkitMaskImage:
                    'linear-gradient(to right, transparent 0%, black 14%, black 86%, transparent 100%)',
                }}
              >
                <img
                  src={GAME_ASSETS.bg.zone2}
                  alt="Thung Lũng Sông — Màn 18 đến 34"
                  draggable={false}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center"
                />
              </div>
              <div
                className="absolute inset-y-0 right-0 w-[37%] overflow-hidden"
                style={{
                  maskImage: 'linear-gradient(to right, transparent 0%, black 15%, black 100%)',
                  WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 15%, black 100%)',
                }}
              >
                <img
                  src={GAME_ASSETS.bg.zone3}
                  alt="Cao Nguyên Pháo Đài — Màn 35 đến 50"
                  draggable={false}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center"
                />
              </div>
            </div>

            {/* Winding dashed trail connecting Màn 1 -> 50 */}
            <svg
              viewBox={`0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}`}
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <path
                d={trailPath}
                fill="none"
                stroke="#2c3e18"
                strokeWidth="12"
                strokeDasharray="18 16"
                strokeLinecap="round"
                opacity="0.34"
              />
              <path
                d={trailPath}
                fill="none"
                stroke="#fff8db"
                strokeWidth="7"
                strokeDasharray="18 16"
                strokeLinecap="round"
              />
            </svg>

            {/* 50 Interactive Stage Shield Pins */}
            {CHAPTER_1_STAGES.map((node) => {
              const isSelected = node.stage === selectedStage;
              const leftPct = (node.x / WORLD_WIDTH) * 100;
              const topPct = (node.y / WORLD_HEIGHT) * 100;

              return (
                <button
                  key={node.stage}
                  type="button"
                  data-map-stage={node.stage}
                  onClick={() => handlePickStage(node)}
                  aria-label={`Màn ${node.stage}${node.isBoss ? ' (Trùm)' : ''}`}
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  className={`group absolute flex -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center transition-transform duration-150 hover:z-20 hover:scale-110 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 ${
                    isSelected ? 'z-20 scale-115' : 'z-10'
                  }`}
                >
                  {isSelected ? (
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[58%] rounded-full border-[3px] border-amber-300 shadow-[0_0_18px_rgba(251,191,36,0.85)] ${
                        node.isBoss ? 'h-16 w-16 sm:h-[72px] sm:w-[72px]' : 'h-14 w-14'
                      }`}
                      style={{ backgroundColor: 'rgba(251, 191, 36, 0.25)' }}
                    />
                  ) : null}

                  <div
                    className={`relative flex items-center justify-center rounded-xl border-[2.5px] font-mono font-extrabold shadow-[0_3px_0_rgba(15,23,42,0.55),0_5px_10px_rgba(0,0,0,0.3)] ${
                      node.isBoss
                        ? 'h-9 w-10 border-amber-200 bg-gradient-to-b from-[#ef4444] to-[#b91c1c] text-sm text-amber-100 sm:h-11 sm:w-12 sm:text-base'
                        : isSelected
                          ? 'h-8 w-8 border-white bg-gradient-to-b from-[#2563eb] to-[#1d4ed8] text-xs text-white sm:h-10 sm:w-10 sm:text-sm'
                          : 'h-7 w-7 border-[#fef3c7] bg-gradient-to-b from-[#f59e0b] to-[#d97706] text-xs text-white sm:h-9 sm:w-9 sm:text-sm'
                    }`}
                  >
                    {node.isBoss ? (
                      <Crown
                        className="absolute -top-2.5 h-3.5 w-3.5 fill-amber-300 text-amber-600 sm:-top-3 sm:h-4 sm:w-4"
                        aria-hidden="true"
                      />
                    ) : null}
                    <span className="tabular-nums">{node.stage}</span>
                  </div>

                  <div className="mt-0.5 flex items-center gap-[1px]">
                    {[1, 2, 3].map((idx) => (
                      <Star
                        key={idx}
                        aria-hidden="true"
                        className={`h-2.5 w-2.5 sm:h-3 sm:w-3 ${
                          idx <= node.starsEarned
                            ? 'fill-amber-300 text-amber-500'
                            : 'fill-slate-900 text-white'
                        }`}
                        style={{ opacity: idx <= node.starsEarned ? 1 : 0.72 }}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Floating Selected-Stage Action Bar using AI glossy Navy + Emerald Green plates */}
        <div className="pointer-events-none fixed inset-x-0 bottom-[52px] z-20 flex justify-center px-3 sm:bottom-[58px]">
          <div className="pointer-events-auto">
            <AiPlate variant="navy" className="gap-2.5 px-4 py-1.5 sm:gap-4 sm:px-6 sm:py-2">
              <div className="flex items-center gap-1.5 text-xs sm:gap-2 sm:text-sm">
                <span className="font-extrabold text-amber-300 whitespace-nowrap">
                  Màn {currentStage.stage}
                </span>
                <span className="text-white/60" aria-hidden="true">·</span>
                <span className="font-semibold text-white whitespace-nowrap">
                  {currentStage.difficulty}
                </span>
                <span className="hidden text-white/60 sm:inline" aria-hidden="true">·</span>
                <span className="hidden text-sky-200 whitespace-nowrap sm:inline">
                  {currentStage.waveCount} đợt quái
                </span>
              </div>

              <AiPlateButton
                variant="green"
                onClick={() => {
                  playHudClickSound(true, 'shield');
                  onOpenStagePreview(currentStage.stage);
                }}
                className="min-h-[34px] px-4 text-xs sm:min-h-[38px] sm:px-5 sm:text-sm"
              >
                <Play className="h-3.5 w-3.5 fill-white" aria-hidden="true" />
                <span className="drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]">Xem sân đấu</span>
              </AiPlateButton>
            </AiPlate>
          </div>
        </div>
      </div>

      {/* Bottom Quick-Jump Number Ribbon (1 -> 50) — Safari-safe solid rgba */}
      <footer
        className="relative z-30 flex h-[44px] shrink-0 items-center gap-1.5 border-t border-white/30 px-2 sm:h-[50px] sm:px-4"
        style={{ backgroundColor: 'rgba(14, 33, 56, 0.96)' }}
      >
        <button
          type="button"
          onClick={() => handleStep(-10)}
          aria-label="Lùi 10 màn"
          className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-white/30 text-xs font-bold text-white hover:brightness-125 sm:h-8 sm:w-8"
          style={{ backgroundColor: 'rgba(255, 255, 255, 0.14)' }}
        >
          «
        </button>

        <div
          ref={stripRef}
          className="flex flex-1 items-center gap-1 overflow-x-auto py-1"
          style={{ scrollbarWidth: 'none' }}
        >
          {CHAPTER_1_STAGES.map((node) => {
            const active = node.stage === selectedStage;
            return (
              <button
                key={node.stage}
                type="button"
                data-jump-stage={node.stage}
                onClick={() => handlePickStage(node)}
                className={`flex h-7 min-w-[28px] shrink-0 cursor-pointer items-center justify-center rounded-md border px-1.5 font-mono text-[11px] font-extrabold tabular-nums transition-colors sm:h-8 sm:min-w-[32px] sm:text-xs ${
                  active
                    ? 'border-emerald-200 bg-emerald-500 text-white shadow-[0_0_0_2px_rgba(110,231,183,0.45)]'
                    : node.isBoss
                      ? 'border-amber-300 bg-red-600 text-amber-100 hover:bg-red-500'
                      : 'border-amber-200 bg-amber-400 text-[#1b2b3a] hover:bg-amber-300'
                }`}
              >
                {node.stage}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => handleStep(10)}
          aria-label="Tiến 10 màn"
          className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-white/30 text-xs font-bold text-white hover:brightness-125 sm:h-8 sm:w-8"
          style={{ backgroundColor: 'rgba(255, 255, 255, 0.14)' }}
        >
          »
        </button>
      </footer>
    </main>
  );
}
