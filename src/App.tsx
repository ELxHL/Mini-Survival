import { useCallback, useState } from 'react';
import { Download } from 'lucide-react';
import { GAME_ASSETS } from './game/assetManifest';
import { AI_HUD_BUTTONS, type AiHudButton } from './hud/aiButtons';
import { playHudClickSound } from './hud/soundFx';
import { SnowfallCanvas } from './hud/components/SnowfallCanvas';
import { ChapterMapScreen } from './components/ChapterMapScreen';
import { StagePreviewScreen } from './components/StagePreviewScreen';
import { SvgArcherShowcase } from './components/SvgArcherShowcase';
import { AiPlate } from './components/AiPlate';

type AppView = 'svg-archer' | 'lobby' | 'chapter-map' | 'stage-preview';

/**
 * Pure Horizontal Winter Tower Defense UI/HUD Button Kit + 50-Stage Non-Snowy Chapter Map.
 * All UI visuals load as lightweight cached external WebP files (zero base64 JS bloat).
 */
export default function App() {
  const [view, setView] = useState<AppView>('svg-archer');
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

  const handleDownload = useCallback(
    (btn: AiHudButton) => {
      playHudClickSound(true, 'soft');
      const a = document.createElement('a');
      a.href = btn.src;
      a.download = btn.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast(`Đã tải ${btn.filename}`);
    },
    [showToast],
  );

  if (view === 'svg-archer') {
    return (
      <SvgArcherShowcase
        onOpenLegacyMap={() => setView('chapter-map')}
      />
    );
  }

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
      className="fixed inset-0 flex h-[100dvh] max-h-[100dvh] w-full flex-col justify-end overflow-hidden bg-[#5f89b8] select-none"
      style={{
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {/* Full-bleed horizontal winter snow castle backdrop (compact cached WebP) */}
      <img
        src={GAME_ASSETS.bg.lobbyWinter}
        alt="Bối cảnh lâu đài mùa đông phủ tuyết"
        referrerPolicy="no-referrer"
        decoding="async"
        fetchPriority="high"
        onLoad={() => setBgReady(true)}
        className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-300 ${
          bgReady ? 'opacity-100' : 'opacity-90'
        }`}
      />

      {/* Gentle bottom legibility scrim (explicit rgba for iOS Safari 15/16 compatibility) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-44"
        style={{
          background:
            'linear-gradient(to top, rgba(16, 35, 60, 0.56) 0%, rgba(16, 35, 60, 0.20) 55%, rgba(16, 35, 60, 0) 100%)',
        }}
      />

      {/* Subtle ambient falling snow */}
      <SnowfallCanvas enabled />

      {/* Transient feedback toast using AI glossy navy plate */}
      {toast ? (
        <div role="status" aria-live="polite" className="pointer-events-none fixed top-4 left-1/2 z-30 -translate-x-1/2">
          <AiPlate variant="navy" className="min-h-[34px] px-5 text-xs font-bold">
            {toast}
          </AiPlate>
        </div>
      ) : null}

      {/* Strictly HORIZONTAL HUD Button Row — balanced compact sizing */}
      <nav
        aria-label="Thanh nút giao diện thủ thành mùa đông"
        className="relative z-20 mx-auto flex w-full max-w-[920px] flex-row flex-nowrap items-end justify-center gap-[clamp(6px,1.5vw,20px)] px-3 pb-[clamp(8px,3.2vh,26px)]"
      >
        {AI_HUD_BUTTONS.map((btn) => {
          const isShield = btn.variant === 'shield';
          const isActive = activeId === btn.id;

          return (
            <div
              key={btn.id}
              className={`group relative flex shrink-0 flex-col items-center ${
                isShield ? 'mr-[clamp(2px,0.8vw,10px)]' : ''
              }`}
            >
              {/* Discreet corner download action shown on hover/focus */}
              <button
                type="button"
                onClick={() => handleDownload(btn)}
                aria-label={`Tải WebP ${btn.label}`}
                title={`Tải ${btn.filename}`}
                className="absolute -top-1 -right-1 z-30 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-2 border-[#152236] text-[#152236] opacity-0 shadow-md transition-opacity duration-150 hover:bg-amber-100 focus-visible:opacity-100 group-hover:opacity-100"
                style={{ backgroundColor: 'rgba(255, 255, 255, 0.96)' }}
              >
                <Download className="h-3 w-3" aria-hidden="true" />
              </button>

              {/* Main tactile AI-painted button */}
              <button
                type="button"
                onClick={() => handlePress(btn)}
                aria-label={btn.label}
                data-hud-button={btn.id}
                className={`relative flex cursor-pointer flex-col items-center transition-transform duration-150 hover:-translate-y-1 hover:scale-[1.03] active:translate-y-0.5 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-300 ${
                  isActive ? 'scale-[0.95]' : ''
                }`}
              >
                <div
                  className={`relative flex items-end justify-center ${
                    isShield
                      ? 'h-[clamp(48px,min(8.6vw,31vh),104px)] w-[clamp(48px,min(8.6vw,31vh),104px)]'
                      : 'h-[clamp(42px,min(7.4vw,26vh),88px)] w-[clamp(42px,min(7.4vw,26vh),88px)]'
                  }`}
                >
                  <img
                    src={btn.src}
                    alt={btn.label}
                    draggable={false}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain object-bottom drop-shadow-[0_4px_9px_rgba(12,24,44,0.34)]"
                  />
                </div>

                {/* Crisp Vietnamese label using compact navy pill (Safari-safe) */}
                <span
                  className="mt-1 whitespace-nowrap rounded-full border border-white/40 px-[clamp(6px,0.9vw,10px)] py-[1.5px] text-[clamp(9px,min(1.05vw,3.4vh),11.5px)] font-bold leading-snug tracking-normal text-white antialiased shadow-[0_2px_5px_rgba(8,20,40,0.42)]"
                  style={{ backgroundColor: 'rgba(14, 33, 61, 0.92)' }}
                >
                  {btn.label}
                </span>
              </button>
            </div>
          );
        })}
      </nav>
    </main>
  );
}
