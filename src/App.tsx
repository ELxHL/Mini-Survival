import { useEffect, useState } from 'react';
import { GAME_ASSETS } from './game/assetManifest';
import { loadStageStars } from './game/campaignWaves';
import { TOTAL_STAGES } from './game/chapterMapData';
import { prebakeModularStage } from './game/modularMapBaker';
import { PIXEL_TOWER_FRAMES } from './game/pixelTowers';
import { getResolvedMapLayout } from './game/realCampaignData';
import { playHudClickSound } from './hud/soundFx';
import { ChapterMapScreen } from './components/ChapterMapScreen';
import { StagePreviewScreen } from './components/StagePreviewScreen';
import { PixelMap, PixelPlay } from './components/PixelIcons';

type AppView = 'chapter-map' | 'stage-preview' | 'lobby';

const LOBBY_TOWERS = [
  { id: 'archer' as const, label: 'Tháp Cung' },
  { id: 'cannon' as const, label: 'Tháp Pháo' },
  { id: 'mage' as const, label: 'Tháp Phép' },
];

function getInitialPlayStage(): number {
  const stars = loadStageStars();
  for (let s = 1; s <= TOTAL_STAGES; s++) {
    if (!stars[s]) return s;
  }
  return 1;
}

function getInitialUrlParams(): { autostart: boolean; stageOverride: number | null } {
  if (typeof window === 'undefined') return { autostart: false, stageOverride: null };
  const params = new URLSearchParams(window.location.search);
  const autostart = params.get('autostart') === '1';
  const rawStage = Number(params.get('stage'));
  const stageOverride =
    Number.isInteger(rawStage) && rawStage >= 1 && rawStage <= TOTAL_STAGES ? rawStage : null;
  return { autostart, stageOverride };
}

/**
 * Main Pixel-Art Tower Defense app shell.
 * Opens on the main medieval pixel-art Lobby (`lobby`) with direct `Bắt đầu`
 * gameplay entry and `Chọn màn` 50-stage campaign selector.
 */
export default function App() {
  const [urlInit] = useState(() => getInitialUrlParams());
  const [view, setView] = useState<AppView>(() => (urlInit.autostart ? 'stage-preview' : 'lobby'));
  const [selectedStage, setSelectedStage] = useState<number>(
    () => urlInit.stageOverride ?? getInitialPlayStage(),
  );
  const [bgReady, setBgReady] = useState<boolean>(false);
  const [frameTick, setFrameTick] = useState<number>(0);

  useEffect(() => {
    document.body.dataset.state = view === 'stage-preview' ? 'playing' : 'title';
  }, [view]);

  useEffect(() => {
    if (view !== 'lobby') return;
    const layout = getResolvedMapLayout(selectedStage);
    if (layout.modular) {
      prebakeModularStage(layout.modular, `stage-${selectedStage}`);
    }
    const id = window.setInterval(() => setFrameTick((t) => (t + 1) % 15), 110);
    return () => window.clearInterval(id);
  }, [view, selectedStage]);

  if (view === 'chapter-map') {
    return (
      <ChapterMapScreen
        selectedStage={selectedStage}
        onSelectStage={setSelectedStage}
        onOpenStagePreview={(stage) => {
          setSelectedStage(stage);
          setView('stage-preview');
        }}
        onBackToLobby={() => setView('lobby')}
      />
    );
  }

  if (view === 'stage-preview') {
    return (
      <StagePreviewScreen
        stage={selectedStage}
        onChangeStage={setSelectedStage}
        onBackToMap={() => setView('chapter-map')}
      />
    );
  }

  return (
    <main
      className="fixed inset-0 flex h-[100dvh] max-h-[100dvh] w-full flex-col items-center justify-center overflow-hidden bg-[#2b3f57] select-none"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {/* Full-bleed atmospheric backdrop with seamless dark gradient */}
      <img
        src={GAME_ASSETS.bg.lobbyWinter}
        alt="Bối cảnh lâu đài mùa đông"
        referrerPolicy="no-referrer"
        decoding="async"
        fetchPriority="high"
        onLoad={() => setBgReady(true)}
        className={`pixelated pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-200 ${
          bgReady ? 'opacity-100' : 'opacity-95'
        }`}
        style={{ imageRendering: 'pixelated' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at center, rgba(22, 16, 14, 0.30) 0%, rgba(22, 16, 14, 0.68) 100%)',
        }}
      />

      {/* Centered Clean Medieval Pixel Title Card + Animated 3 Detailed Common Towers */}
      <div className="pixel-panel relative z-20 flex w-[min(92vw,500px)] flex-col items-center gap-3 px-5 py-4 sm:gap-4 sm:px-7 sm:py-5">
        <div className="text-center">
          <h1 className="pixel-text-shadow-light text-2xl leading-none tracking-wide text-[#251b18] sm:text-4xl">
            THỦ THÀNH PIXEL
          </h1>
          <p className="mt-1 text-xs text-[#695348] sm:text-sm">
            Chương 1 · 50 Màn Chiến Dịch
          </p>
        </div>

        {/* Live 15-frame animated preview of all 3 detailed Common pixel-art towers */}
        <div className="pixel-inset flex w-full items-end justify-around gap-2 px-3 py-2.5 sm:py-3">
          {LOBBY_TOWERS.map((tw, i) => {
            const idx = (frameTick + i * 5) % PIXEL_TOWER_FRAMES[tw.id].frames.length;
            return (
              <div key={tw.id} className="flex flex-col items-center gap-1">
                <img
                  src={PIXEL_TOWER_FRAMES[tw.id].frames[idx]}
                  alt={tw.label}
                  draggable={false}
                  className="pixelated h-20 w-auto sm:h-24"
                  style={{ imageRendering: 'pixelated' }}
                />
                <span className="text-[11px] text-[#251b18] sm:text-xs">{tw.label}</span>
              </div>
            );
          })}
        </div>

        {/* Clean Primary Actions: Bắt đầu (vào chơi ngay) + Chọn màn (bản đồ 50 màn) */}
        <div className="flex w-full items-center justify-center gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={() => {
              playHudClickSound(true, 'shield');
              setView('stage-preview');
            }}
            className="pixel-btn-green inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 px-4 text-sm sm:h-11 sm:text-base"
          >
            <PixelPlay className="h-3.5 w-3.5" color="#fff9e8" />
            <span className="whitespace-nowrap">Bắt đầu</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playHudClickSound(true, 'soft');
              setView('chapter-map');
            }}
            className="pixel-btn-gold inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 px-4 text-sm sm:h-11 sm:text-base"
          >
            <PixelMap className="h-4 w-4" color="#251b18" />
            <span className="whitespace-nowrap">Chọn màn</span>
          </button>
        </div>
      </div>
    </main>
  );
}

