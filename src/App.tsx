import { useCallback, useState } from 'react';
import { GAME_ASSETS } from './game/assetManifest';
import { AI_HUD_BUTTONS, type AiHudButton } from './hud/aiButtons';
import { playHudClickSound } from './hud/soundFx';
import { ChapterMapScreen } from './components/ChapterMapScreen';
import { StagePreviewScreen } from './components/StagePreviewScreen';
import { SvgTrioShowcase } from './components/SvgTrioShowcase';
import { PixelPlay, PixelTower } from './components/PixelIcons';

type AppView = 'chapter-map' | 'stage-preview' | 'svg-trio' | 'lobby';

/**
 * Main Pixel-Art Tower Defense app shell.
 * Opens directly into the REAL 50-stage campaign map (`chapter-map`) ->
 * playable pixel-art stages (`stage-preview`) using the 4-frame Common pixel towers.
 */
export default function App() {
  const [view, setView] = useState<AppView>('chapter-map');
  const [selectedStage, setSelectedStage] = useState<number>(1);
  const [activeId, setActiveId] = useState<AiHudButton['id'] | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [bgReady, setBgReady] = useState<boolean>(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 1800);
  }, []);

  const handlePress = useCallback(
    (btn: AiHudButton) => {
      playHudClickSound(true, btn.variant === 'shield' ? 'shield' : 'soft');
      setActiveId(btn.id);
      window.setTimeout(() => setActiveId((curr) => (curr === btn.id ? null : curr)), 160);

      if (btn.id === 'play') {
        setView('chapter-map');
        return;
      }
      showToast(btn.label);
    },
    [showToast],
  );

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
      className="fixed inset-0 flex h-[100dvh] max-h-[100dvh] w-full flex-col justify-between overflow-hidden bg-[#2b3f57] select-none"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {/* Full-bleed pixel-rendered backdrop */}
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

      {/* Flat stepped dark scrims for crisp pixel text legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[#17100e]/45"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-[#17100e]/55"
      />

      {/* Crisp medieval pixel title banner */}
      <header className="relative z-20 mx-auto mt-6 flex flex-col items-center gap-3 px-4 text-center sm:mt-10">
        <div className="pixel-panel px-5 py-2.5 sm:px-7 sm:py-3">
          <h1 className="pixel-text-shadow-light text-2xl leading-none tracking-wide text-[#251b18] sm:text-4xl">
            THỦ THÀNH PIXEL
          </h1>
          <p className="mt-1 text-xs text-[#59463f] sm:text-sm">
            Chương 1 · 50 Màn Chiến Dịch
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              playHudClickSound(true, 'shield');
              setView('chapter-map');
            }}
            className="pixel-btn-green inline-flex h-10 cursor-pointer items-center gap-2 px-5 text-sm sm:h-11 sm:text-base"
          >
            <PixelPlay className="h-3.5 w-3.5" color="#fff7e2" />
            <span>Vào Bản Đồ 50 Màn</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playHudClickSound(true, 'soft');
              setView('svg-trio');
            }}
            className="pixel-btn-gold inline-flex h-10 cursor-pointer items-center gap-2 px-4 text-sm sm:h-11 sm:text-base"
          >
            <PixelTower className="h-3.5 w-3.5" color="#251b18" />
            <span>Xem 3 Tháp</span>
          </button>
        </div>
      </header>

      {/* Transient pixel feedback toast */}
      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed top-4 left-1/2 z-30 -translate-x-1/2"
        >
          <div className="pixel-panel-dark px-4 py-1.5 text-xs text-[#fff7e2]">
            {toast}
          </div>
        </div>
      ) : null}

      {/* Compact pixel bottom nav bar */}
      <nav
        aria-label="Thanh nút giao diện thủ thành"
        className="relative z-20 mx-auto flex w-full max-w-[780px] flex-row flex-wrap items-center justify-center gap-2 px-3 pb-4 sm:gap-3 sm:pb-6"
      >
        {AI_HUD_BUTTONS.map((btn) => {
          const isActive = activeId === btn.id;
          const isPlay = btn.id === 'play';
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => handlePress(btn)}
              aria-label={btn.label}
              data-hud-button={btn.id}
              className={`${
                isPlay ? 'pixel-btn-green' : 'pixel-btn'
              } inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs sm:px-3.5 sm:py-2 sm:text-sm ${
                isActive ? 'translate-y-[2px]' : ''
              }`}
            >
              <img
                src={btn.src}
                alt=""
                draggable={false}
                decoding="async"
                className="pixelated h-5 w-5 object-contain sm:h-6 sm:w-6"
                style={{ imageRendering: 'pixelated' }}
              />
              <span className="whitespace-nowrap">{btn.label}</span>
            </button>
          );
        })}
      </nav>
    </main>
  );
}
