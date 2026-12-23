import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Crown, Play, Star } from 'lucide-react';
import { GAME_ASSETS } from '../game/assetManifest';
import {
  CHAPTER_1_STAGES,
  CHAPTER_ZONES,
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
 * Clean, spacious, horizontal 50-stage Chapter 1 Map (non-snowy general theme).
 * - Seamless 3-zone panorama fills behind the floating top header (no jarring green top bar).
 * - Wide stage pin spacing keeps all 50 markers crisp and uncrowded on both phones & desktops.
 * - Fits 100% inside iPhone Safari landscape via fixed 100dvh (zero vertical scroll).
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
    playHudClickSound(true, 'soft');
    onSelectStage(node.stage);
    scrollToStage(node.stage, 'smooth');
  };

  return (
    <main
      className="fixed inset-0 flex h-[100dvh] max-h-[100dvh] w-full flex-col overflow-hidden bg-[#4d9352] select-none"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {/* Main Panoramic Scrollable 50-Stage World (extends cleanly under floating top HUD) */}
      <div className="relative min-h-0 flex-1 overflow-hidden">
        {/* Floating Slim Top Header */}
        <header
          className="pointer-events-none absolute inset-x-0 top-0 z-30 flex h-[44px] items-center justify-between gap-2 px-2.5 sm:h-[52px] sm:px-5"
          style={{
            background:
              'linear-gradient(to bottom, rgba(16, 36, 58, 0.62) 0%, rgba(16, 36, 58, 0.14) 75%, rgba(16, 36, 58, 0) 100%)',
          }}
        >
          <div className="pointer-events-auto">
            <AiPlateButton
              variant="navy"
              onClick={() => {
                playHudClickSound(true, 'soft');
                onBackToLobby();
              }}
              className="min-h-[30px] px-3 text-[11px] sm:min-h-[36px] sm:px-4 sm:text-sm"
            >
              <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              <span>Quay lại</span>
            </AiPlateButton>
          </div>

          <AiPlate
            variant="red"
            className="pointer-events-auto min-h-[30px] max-w-[54vw] px-3.5 text-[11px] font-extrabold sm:min-h-[36px] sm:px-6 sm:text-sm"
          >
            <span className="truncate">Chương 1 · {activeZoneName}</span>
          </AiPlate>

          <AiPlate
            variant="navy"
            className="pointer-events-auto min-h-[30px] px-3 text-[11px] font-bold sm:min-h-[36px] sm:px-4 sm:text-sm"
          >
            <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" aria-hidden="true" />
            <span className="font-mono tabular-nums">
              {totalStars}/{TOTAL_STAGES * 3}
            </span>
          </AiPlate>
        </header>

        <button
          type="button"
          aria-label="Cuộn bản đồ sang trái"
          onClick={() => scrollRef.current?.scrollBy({ left: -500, behavior: 'smooth' })}
          className="absolute top-1/2 left-2 z-20 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/80 text-white shadow transition-transform hover:scale-105 active:scale-95 sm:h-10 sm:w-10"
          style={{ backgroundColor: 'rgba(18, 38, 56, 0.78)' }}
        >
          <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Cuộn bản đồ sang phải"
          onClick={() => scrollRef.current?.scrollBy({ left: 500, behavior: 'smooth' })}
          className="absolute top-1/2 right-2 z-20 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/80 text-white shadow transition-transform hover:scale-105 active:scale-95 sm:h-10 sm:w-10"
          style={{ backgroundColor: 'rgba(18, 38, 56, 0.78)' }}
        >
          <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
        </button>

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
          <div className="relative h-full min-w-[2600px] sm:min-w-[3100px] lg:min-w-[3600px]">
            {/* 3 seamless sunlit non-snowy zones cross-faded cleanly */}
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

            {/* Subtle Zone Horizon Landmarks */}
            {CHAPTER_ZONES.map((zone) => {
              const centerPct = (((zone.xStart + zone.xEnd) / 2) / WORLD_WIDTH) * 100;
              return (
                <div
                  key={zone.id}
                  aria-hidden="true"
                  style={{ left: `${centerPct}%`, top: '16%' }}
                  className="pointer-events-none absolute z-10 -translate-x-1/2"
                >
                  <div
                    className="rounded-full border border-white/45 px-3 py-0.5 text-[10px] font-bold text-white shadow sm:px-4 sm:py-1 sm:text-xs"
                    style={{ backgroundColor: 'rgba(18, 42, 66, 0.72)' }}
                  >
                    {zone.name} · Màn {zone.startStage}–{zone.endStage}
                  </div>
                </div>
              );
            })}

            {/* Soft storybook dotted trail connecting Màn 1 -> 50 */}
            <svg
              viewBox={`0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}`}
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <path
                d={trailPath}
                fill="none"
                stroke="#2d3b1e"
                strokeWidth="8"
                strokeDasharray="10 16"
                strokeLinecap="round"
                opacity="0.32"
              />
              <path
                d={trailPath}
                fill="none"
                stroke="#fbf5df"
                strokeWidth="4.5"
                strokeDasharray="10 16"
                strokeLinecap="round"
                opacity="0.92"
              />
            </svg>

            {/* Clean, spacious circular stage pins */}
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
                  className={`group absolute flex -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center transition-transform duration-150 hover:z-20 hover:scale-110 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                    isSelected ? 'z-20 scale-115' : 'z-10'
                  }`}
                >
                  <div
                    className={`relative flex h-7 w-7 items-center justify-center rounded-full border-2 font-mono text-[11px] font-extrabold shadow-[0_2px_4px_rgba(15,23,42,0.45)] sm:h-8 sm:w-8 sm:text-xs ${
                      isSelected
                        ? 'border-white text-white ring-2 ring-amber-300'
                        : node.isBoss
                          ? 'border-amber-200 text-amber-100'
                          : 'border-[#e8dec0] text-[#2c2519]'
                    }`}
                    style={{
                      backgroundColor: isSelected
                        ? '#1f5e9c'
                        : node.isBoss
                          ? '#8c3b34'
                          : '#f7efd8',
                    }}
                  >
                    {node.isBoss ? (
                      <Crown
                        className="absolute -top-2.5 h-3 w-3 fill-amber-300 text-amber-700"
                        aria-hidden="true"
                      />
                    ) : null}
                    <span className="tabular-nums">{node.stage}</span>
                  </div>

                  {/* Minimal subtle 3-star indicator */}
                  <div className="mt-0.5 flex items-center gap-[1px]">
                    {[1, 2, 3].map((idx) => (
                      <Star
                        key={idx}
                        aria-hidden="true"
                        className={`h-2 w-2 sm:h-2.5 sm:w-2.5 ${
                          idx <= node.starsEarned
                            ? 'fill-amber-300 text-amber-600'
                            : 'fill-slate-900 text-white'
                        }`}
                        style={{ opacity: idx <= node.starsEarned ? 1 : 0.6 }}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ONE Single Sleek Bottom Dock: Selected Stage Info + Play + Calm 1..50 Strip */}
      <footer
        className="relative z-30 flex h-[44px] shrink-0 items-center gap-2 border-t border-white/25 px-2.5 sm:h-[50px] sm:gap-3 sm:px-4"
        style={{ backgroundColor: 'rgba(18, 36, 52, 0.96)' }}
      >
        <div className="flex shrink-0 items-center gap-2 pr-2 sm:border-r sm:border-white/20 sm:pr-3">
          <div className="flex items-center gap-1.5 text-[11px] text-white sm:text-xs">
            <span className="font-extrabold text-amber-300 whitespace-nowrap">
              Màn {currentStage.stage}
            </span>
            <span className="hidden text-white/60 md:inline">·</span>
            <span className="hidden font-medium text-white md:inline whitespace-nowrap">
              {currentStage.difficulty}
            </span>
          </div>

          <AiPlateButton
            variant="green"
            onClick={() => {
              playHudClickSound(true, 'shield');
              onOpenStagePreview(currentStage.stage);
            }}
            className="min-h-[30px] px-3 text-[11px] sm:min-h-[34px] sm:px-4 sm:text-xs"
          >
            <Play className="h-3 w-3 fill-white" aria-hidden="true" />
            <span>Vào màn</span>
          </AiPlateButton>
        </div>

        {/* Calm Muted 1 -> 50 Quick-Jump Ribbon */}
        <div
          ref={stripRef}
          className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto py-1"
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
                className={`flex h-6 min-w-[26px] shrink-0 cursor-pointer items-center justify-center rounded-md border px-1 font-mono text-[10.5px] font-bold tabular-nums transition-colors sm:h-7 sm:min-w-[28px] sm:text-[11px] ${
                  active
                    ? 'border-white bg-[#1f5e9c] text-white'
                    : node.isBoss
                      ? 'border-amber-300/80 bg-[#7a3530] text-amber-100 hover:bg-[#91403a]'
                      : 'border-white/20 text-white/90 hover:brightness-125'
                }`}
                style={
                  active || node.isBoss
                    ? undefined
                    : { backgroundColor: 'rgba(255, 255, 255, 0.12)' }
                }
              >
                {node.stage}
              </button>
            );
          })}
        </div>
      </footer>
    </main>
  );
}
