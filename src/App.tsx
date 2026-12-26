import { useEffect, useState } from 'react';
import { GAME_ASSETS } from './game/assetManifest';
import { PIXEL_TOWER_FRAMES } from './game/pixelTowers';
import { playHudClickSound } from './hud/soundFx';
import { ChapterMapScreen } from './components/ChapterMapScreen';
import { StagePreviewScreen } from './components/StagePreviewScreen';
import { SvgTrioShowcase } from './components/SvgTrioShowcase';
import { PixelPlay, PixelTower } from './components/PixelIcons';

type AppView = 'chapter-map' | 'stage-preview' | 'svg-trio' | 'lobby';

const LOBBY_TOWERS = [
  { id: 'archer' as const, label: 'Tháp Cung' },
  { id: 'cannon' as const, label: 'Tháp Pháo' },
  { id: 'mage' as const, label: 'Tháp Phép' },
];

/**
 * Main Pixel-Art Tower Defense app shell.
 * Opens directly into the REAL 50-stage campaign map (`chapter-map`) ->
 * playable pixel-art stages (`stage-preview`) using the detailed 40x48 Common pixel towers.
 */
export default function App() {
  const [view, setView] = useState<AppView>('chapter-map');
  const [selectedStage, setSelectedStage] = useState<number>(1);
  const [bgReady, setBgReady] = useState<boolean>(false);
  const [frameTick, setFrameTick] = useState<number>(0);

  useEffect(() => {
    if (view !== 'lobby') return;
    const id = window.setInterval(() => setFrameTick((t) => (t + 1) % 15), 110);
    return () => window.clearInterval(id);
  }, [view]);

  if (view === 'chapter-map') {
    return (
      <ChapterMapScreen
        selectedStage={selectedStage}
        onSelectStage={setSelectedStage}
        onOpenStagePreview={(stage) => {
          setSelectedStage(stage);
          setView('stage-preview');
        }}
        onOpenTowerShowcase={() => setView('svg-trio')}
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

  if (view === 'svg-trio') {
    return (
      <SvgTrioShowcase
        onOpenLegacyMap={() => setView('chapter-map')}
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
      {/* Full-bleed atmospheric backdrop with seamless dark gradient (ZERO horizontal cut stripes) */}
      <img
        src={GAME_ASSETS.bg.lobbyWinter}
        alt="Bối cảnh lâu đài mùa đông"
        referrerPolicy="no-referrer"
        decoding="async"
        fetchPriority="high"
        onLoad={() => setBgReady(true)}
        className={`pixelated pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-300 ${
          bgReady ? 'opacity-100' : 'opacity-90'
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

        {/* Clean Primary Actions (zero duplicate buttons, zero mismatched cartoon icons) */}
        <div className="flex w-full items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              playHudClickSound(true, 'shield');
              setView('chapter-map');
            }}
            className="pixel-btn-green inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 px-4 text-sm sm:h-11 sm:text-base"
          >
            <PixelPlay className="h-3.5 w-3.5" color="#fff9e8" />
            <span className="whitespace-nowrap">Chơi Ngay</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playHudClickSound(true, 'soft');
              setView('svg-trio');
            }}
            className="pixel-btn-gold inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 px-4 text-sm sm:h-11 sm:text-base"
          >
            <PixelTower className="h-3.5 w-3.5" color="#251b18" />
            <span className="whitespace-nowrap">Thử 3 Tháp</span>
          </button>
        </div>
      </div>
    </main>
  );
}
