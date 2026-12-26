import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GAME_ASSETS } from '../game/assetManifest';
import { loadStageStars } from '../game/campaignWaves';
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
import {
  PixelArrowLeft,
  PixelChevronLeft,
  PixelChevronRight,
  PixelCrown,
  PixelPlay,
  PixelStar,
  PixelTower,
} from './PixelIcons';

interface ChapterMapScreenProps {
  selectedStage: number;
  onSelectStage: (stage: number) => void;
  onOpenStagePreview: (stage: number) => void;
  onOpenTowerShowcase?: () => void;
  onBackToLobby: () => void;
}

/**
 * Cohesive medieval pixel-art 50-stage Chapter 1 Campaign Map.
 * - Matches Tiny5 pixel font, warm parchment/slate bevel UI, crisp square stage tiles,
 *   and crisp pixel icons throughout.
 * - Fits cleanly inside 100dvh on desktop and mobile.
 */
export function ChapterMapScreen({
  selectedStage,
  onSelectStage,
  onOpenStagePreview,
  onOpenTowerShowcase,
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
  const [savedStars, setSavedStars] = useState<Record<number, number>>(() => loadStageStars());

  useEffect(() => {
    setSavedStars(loadStageStars());
  }, [selectedStage]);

  const trailPath = useMemo(() => buildSmoothSvgPath(CHAPTER_1_STAGES), []);
  const currentStage = useMemo(() => getStageByNumber(selectedStage), [selectedStage]);
  const totalStars = useMemo(
    () => CHAPTER_1_STAGES.reduce((sum, s) => sum + (savedStars[s.stage] ?? 0), 0),
    [savedStars],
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
      className="fixed inset-0 flex h-[100dvh] max-h-[100dvh] w-full flex-col overflow-hidden bg-[#3c5938] select-none"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {/* Main Panoramic Scrollable 50-Stage World */}
      <div className="relative min-h-0 flex-1 overflow-hidden">
        {/* Crisp Medieval Pixel Top HUD */}
        <header
          className="pointer-events-none absolute inset-x-0 top-0 z-30 flex h-[48px] items-center justify-between gap-2 px-2.5 sm:h-[56px] sm:px-4"
          style={{
            backgroundColor: 'rgba(23, 16, 14, 0.38)',
            borderBottom: '2px solid rgba(37, 27, 24, 0.72)',
          }}
        >
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                playHudClickSound(true, 'soft');
                onBackToLobby();
              }}
              className="pixel-btn inline-flex h-[32px] cursor-pointer items-center gap-1.5 px-2.5 text-xs sm:h-[36px] sm:px-3 sm:text-sm"
            >
              <PixelArrowLeft className="h-3 w-3.5" color="#251b18" />
              <span className="hidden sm:inline">Trang chủ</span>
            </button>

            {onOpenTowerShowcase ? (
              <button
                type="button"
                onClick={() => {
                  playHudClickSound(true, 'soft');
                  onOpenTowerShowcase();
                }}
                className="pixel-btn-gold inline-flex h-[32px] cursor-pointer items-center gap-1.5 px-2.5 text-xs sm:h-[36px] sm:px-3 sm:text-sm"
              >
                <PixelTower className="h-3.5 w-3.5" color="#251b18" />
                <span className="whitespace-nowrap">Thử tháp</span>
              </button>
            ) : null}
          </div>

          <div className="pixel-panel pointer-events-auto flex h-[32px] max-w-[50vw] items-center px-3 text-xs text-[#251b18] sm:h-[36px] sm:px-4 sm:text-sm">
            <span className="pixel-text-shadow-light truncate">
              Chương 1 · {activeZoneName}
            </span>
          </div>

          <div className="pixel-chip pointer-events-auto flex h-[32px] items-center gap-1.5 bg-[#332723] px-2.5 text-xs text-[#fff3b0] sm:h-[36px] sm:px-3 sm:text-sm">
            <PixelStar className="h-3.5 w-3.5" filled />
            <span className="tabular-nums">
              {totalStars}/{TOTAL_STAGES * 3}
            </span>
          </div>
        </header>

        {/* Crisp Square Pixel Scroll Arrows */}
        <button
          type="button"
          aria-label="Cuộn bản đồ sang trái"
          onClick={() => scrollRef.current?.scrollBy({ left: -500, behavior: 'smooth' })}
          className="pixel-btn-dark absolute top-1/2 left-2 z-20 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center sm:h-10 sm:w-10"
        >
          <PixelChevronLeft className="h-4 w-4" color="#fff7e2" />
        </button>
        <button
          type="button"
          aria-label="Cuộn bản đồ sang phải"
          onClick={() => scrollRef.current?.scrollBy({ left: 500, behavior: 'smooth' })}
          className="pixel-btn-dark absolute top-1/2 right-2 z-20 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center sm:h-10 sm:w-10"
        >
          <PixelChevronRight className="h-4 w-4" color="#fff7e2" />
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
            {/* 3 seamless biome zones rendered crisp & pixelated */}
            <div className="absolute inset-0 h-full w-full overflow-hidden">
              <div className="absolute inset-y-0 left-0 w-[37%] overflow-hidden">
                <img
                  src={GAME_ASSETS.bg.zone1}
                  alt="Đồng Xanh — Màn 1 đến 16"
                  draggable={false}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="pixelated h-full w-full object-cover object-center"
                  style={{ imageRendering: 'pixelated' }}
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
                  alt="Thung Lũng Sông — Màn 17 đến 34"
                  draggable={false}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="pixelated h-full w-full object-cover object-center"
                  style={{ imageRendering: 'pixelated' }}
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
                  className="pixelated h-full w-full object-cover object-center"
                  style={{ imageRendering: 'pixelated' }}
                />
              </div>
            </div>

            {/* Subtle Medieval Pixel Zone Plaques */}
            {CHAPTER_ZONES.map((zone) => {
              const centerPct = (((zone.xStart + zone.xEnd) / 2) / WORLD_WIDTH) * 100;
              return (
                <div
                  key={zone.id}
                  aria-hidden="true"
                  style={{ left: `${centerPct}%`, top: '16%' }}
                  className="pointer-events-none absolute z-10 -translate-x-1/2"
                >
                  <div className="pixel-chip bg-[#332723] px-3 py-1 text-[11px] text-[#fff3b0] sm:px-4 sm:text-xs">
                    {zone.name} · Màn {zone.startStage}–{zone.endStage}
                  </div>
                </div>
              );
            })}

            {/* Crisp Blocky Dotted Trail Connecting Màn 1 -> 50 */}
            <svg
              viewBox={`0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}`}
              preserveAspectRatio="none"
              shapeRendering="crispEdges"
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <path
                d={trailPath}
                fill="none"
                stroke="#251b18"
                strokeWidth="9"
                strokeDasharray="10 14"
                opacity="0.62"
              />
              <path
                d={trailPath}
                fill="none"
                stroke="#f5e7c8"
                strokeWidth="4"
                strokeDasharray="10 14"
                opacity="0.95"
              />
            </svg>

            {/* Crisp Square Beveled Pixel Stage Tiles (1 -> 50) */}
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
                  className={`group absolute flex -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center transition-transform duration-100 hover:z-20 hover:-translate-y-[56%] active:translate-y-[-46%] ${
                    isSelected ? 'z-20 scale-115' : 'z-10'
                  }`}
                >
                  {node.isBoss ? (
                    <PixelCrown
                      className="mb-[1px] h-3 w-3.5 sm:h-3.5 sm:w-4"
                      color="#f5cc58"
                    />
                  ) : null}

                  <div
                    className={`relative flex h-7 w-7 items-center justify-center border-2 text-xs tabular-nums sm:h-8 sm:w-8 sm:text-sm ${
                      isSelected
                        ? 'border-[#251b18] bg-[#e8b84a] text-[#251b18]'
                        : node.isBoss
                          ? 'border-[#251b18] bg-[#b83f37] text-[#fff7e2]'
                          : 'border-[#251b18] bg-[#ede2c4] text-[#251b18]'
                    }`}
                    style={{
                      boxShadow: isSelected
                        ? 'inset 2px 2px 0 #fff4bd, inset -2px -2px 0 #9e6c1a, 0 0 0 2px #fff7e2, 0 3px 0 #251b18'
                        : node.isBoss
                          ? 'inset 2px 2px 0 #e06a60, inset -2px -2px 0 #701f1b, 0 3px 0 #251b18'
                          : 'inset 2px 2px 0 #fff8e8, inset -2px -2px 0 #c4b390, 0 3px 0 #251b18',
                    }}
                  >
                    <span>{node.stage}</span>
                  </div>

                  {/* Mini 3-star pixel row */}
                  <div className="mt-[2px] flex items-center gap-[1px]">
                    {[1, 2, 3].map((idx) => (
                      <PixelStar
                        key={idx}
                        filled={idx <= (savedStars[node.stage] ?? 0)}
                        className="h-2.5 w-2.5"
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Cohesive Medieval Pixel Bottom Dock */}
      <footer className="relative z-30 flex h-[50px] shrink-0 items-center gap-2 border-t-3 border-[#251b18] bg-[#332723] px-2.5 sm:h-[56px] sm:gap-3 sm:px-4">
        <div className="flex shrink-0 items-center gap-2 border-r-2 border-[#59463f] pr-2 sm:pr-3">
          <div className="flex items-center gap-1.5 text-xs text-[#fff7e2] sm:text-sm">
            <span className="whitespace-nowrap text-[#f5cc58]">
              Màn {currentStage.stage}
            </span>
            <span className="hidden text-[#b3a090] md:inline">·</span>
            <span className="hidden whitespace-nowrap text-[#e6dac0] md:inline">
              {currentStage.difficulty}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              playHudClickSound(true, 'shield');
              onOpenStagePreview(currentStage.stage);
            }}
            className="pixel-btn-green inline-flex h-[32px] cursor-pointer items-center gap-1.5 px-3 text-xs sm:h-[36px] sm:px-4 sm:text-sm"
          >
            <PixelPlay className="h-3 w-3" color="#fff7e2" />
            <span className="whitespace-nowrap">Vào màn</span>
          </button>
        </div>

        {/* Crisp Square Pixel 1..50 Quick-Jump Ribbon */}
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
                className={`flex h-7 min-w-[28px] shrink-0 cursor-pointer items-center justify-center border-2 px-1 text-xs tabular-nums ${
                  active
                    ? 'border-[#fff7e2] bg-[#e8b84a] text-[#251b18]'
                    : node.isBoss
                      ? 'border-[#251b18] bg-[#b83f37] text-[#fff7e2] hover:bg-[#cf4c44]'
                      : 'border-[#251b18] bg-[#59463f] text-[#f5ebd6] hover:bg-[#6e584f]'
                }`}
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
