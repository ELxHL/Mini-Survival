import { useEffect, useMemo, useState } from 'react';
import { GAME_ASSETS } from './game/assetManifest';
import {
  clearCampaignProgress,
  getStoryChapter,
  loadStageStars,
} from './game/campaignWaves';
import { getTowerCompositeThumb64 } from './game/canvasSpriteCache';
import { TOTAL_STAGES } from './game/chapterMapData';
import { prebakeModularStage } from './game/modularMapBaker';
import {
  getMetaUpgradeCost,
  loadPlayerMeta,
  savePlayerMeta,
  type MetaUpgradeBranch,
  type PlayerMetaState,
} from './game/playerMetaStore';
import { getResolvedMapLayout } from './game/realCampaignData';
import { TOWER_RARITIES } from './game/towerData';
import { playHudClickSound } from './hud/soundFx';
import { ChapterMapScreen } from './components/ChapterMapScreen';
import { LobbyModal, type LobbyModalKind } from './components/LobbyModals';
import {
  PixelArrowUp,
  PixelCard,
  PixelGear,
  PixelGem,
  PixelMap,
  PixelPlay,
  PixelStar,
} from './components/PixelIcons';
import { StagePreviewScreen } from './components/StagePreviewScreen';

type AppView = 'chapter-map' | 'stage-preview' | 'lobby';

const LOBBY_TOWERS = [
  { id: 'archer' as const, label: 'Tháp Cung' },
  { id: 'cannon' as const, label: 'Tháp Pháo' },
  { id: 'mage' as const, label: 'Tháp Phép' },
];

const UPGRADE_BRANCHES: readonly MetaUpgradeBranch[] = [
  'archer',
  'cannon',
  'mage',
  'economy',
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
 * Main Pixel-Art Tower Defense App Shell.
 * - Real flex-column viewport layout (NO absolute overlapping header!).
 * - Dedicated 2-column horizontal layout on short mobile landscape phones (even 667×300!).
 * - Crisp 64×64 HD pixel-art animated tower showcase and 64×64 UI icons.
 */
export default function App() {
  const [urlInit] = useState(() => getInitialUrlParams());
  const [view, setView] = useState<AppView>(() => (urlInit.autostart ? 'stage-preview' : 'lobby'));
  const [selectedStage, setSelectedStage] = useState<number>(
    () => urlInit.stageOverride ?? getInitialPlayStage(),
  );
  const [meta, setMeta] = useState<PlayerMetaState>(() => loadPlayerMeta());
  const [activeLobbyModal, setActiveLobbyModal] = useState<LobbyModalKind | null>(null);
  const [starTick, setStarTick] = useState(0);
  const [frameTick, setFrameTick] = useState<number>(0);

  const handleUpdateMeta = (next: PlayerMetaState) => {
    setMeta(next);
    savePlayerMeta(next);
  };

  useEffect(() => {
    document.body.dataset.state = view === 'stage-preview' ? 'playing' : 'title';
  }, [view]);

  useEffect(() => {
    if (view !== 'lobby') return;
    const layout = getResolvedMapLayout(selectedStage);
    if (layout.modular) {
      prebakeModularStage(layout.modular, `stage-${selectedStage}`);
    }
    const id = window.setInterval(() => setFrameTick((t) => (t + 1) % 15), 140);
    return () => window.clearInterval(id);
  }, [view, selectedStage]);

  const totalStars = (() => {
    void starTick;
    const stars = loadStageStars();
    return Object.values(stars).reduce((acc, s) => acc + s, 0);
  })();

  const hasAffordableUpgrade = UPGRADE_BRANCHES.some((b) => {
    const cost = getMetaUpgradeCost(b, meta.upgradeLevels[b] ?? 0);
    return cost !== null && meta.gems >= cost;
  });

  // Pre-rendered crisp 64×64 PNG frame URLs (cached globally, zero SVG churn!)
  const towerFrameUrls = useMemo(() => {
    if (typeof document === 'undefined') return null;
    return {
      archer: getTowerCompositeThumb64('archer', frameTick % 15),
      cannon: getTowerCompositeThumb64('cannon', (frameTick + 5) % 15),
      mage: getTowerCompositeThumb64('mage', (frameTick + 10) % 15),
    };
  }, [frameTick]);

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
        meta={meta}
        onUpdateMeta={handleUpdateMeta}
        onChangeStage={setSelectedStage}
        onBackToMap={() => setView('chapter-map')}
      />
    );
  }

  const chapter = getStoryChapter(selectedStage);

  return (
    <main
      className="fixed inset-0 flex h-[100dvh] max-h-[100dvh] w-full flex-col overflow-hidden bg-[#2b3f57] select-none"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {/* Full-bleed pixel-art winter fortress backdrop */}
      <img
        src={GAME_ASSETS.bg.lobbyWinter}
        alt="Bối cảnh lâu đài mùa đông"
        referrerPolicy="no-referrer"
        decoding="async"
        fetchPriority="high"
        className="pixelated pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
        style={{ imageRendering: 'pixelated' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at center, rgba(22, 16, 14, 0.22) 0%, rgba(22, 16, 14, 0.68) 100%)',
        }}
      />

      {/* Dedicated non-overlapping top resource bar (shrink-0, NEVER collides with hub!) */}
      <header className="relative z-20 flex h-[40px] shrink-0 items-center justify-between gap-2 px-3 sm:h-[48px] sm:px-5">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="pixel-panel-dark flex h-[28px] items-center gap-1.5 px-2 text-xs text-[#9ce4ff] sm:h-[32px] sm:px-2.5 sm:text-sm">
            <PixelGem className="h-4 w-4 shrink-0" />
            <span className="tabular-nums">{meta.gems}</span>
          </div>
          <div className="pixel-panel-dark flex h-[28px] items-center gap-1 px-2 text-xs text-[#ffdf6b] sm:h-[32px] sm:px-2.5 sm:text-sm">
            <PixelStar className="h-4 w-4 shrink-0" />
            <span className="tabular-nums">
              {totalStars}/{TOTAL_STAGES * 3}
            </span>
          </div>
        </div>

        <div className="pixel-panel-dark flex h-[28px] items-center px-2.5 text-[11px] text-[#fff3e6] sm:h-[32px] sm:px-3 sm:text-sm">
          <span className="whitespace-nowrap">
            Màn {selectedStage}/{TOTAL_STAGES} · {chapter.name}
          </span>
        </div>
      </header>

      {/* Main flexible lobby area — switches to crisp 2-column horizontal layout on short landscape phones! */}
      <div className="relative z-20 flex min-h-0 flex-1 items-center justify-center overflow-hidden px-3 py-2 sm:px-5 sm:py-3">
        <section className="grid w-full max-w-[600px] grid-cols-1 items-center gap-2.5 sm:gap-3.5 [@media(max-height:520px)]:max-w-[760px] [@media(max-height:520px)]:grid-cols-[1.08fr_0.92fr] [@media(max-height:520px)]:gap-4">
          {/* LEFT (Landscape) / TOP (Portrait & Desktop): Title Crest + 64×64 Live Tower Trio */}
          <div className="flex flex-col items-center gap-2 sm:gap-3">
            <div className="pixel-panel w-full px-3 py-1.5 text-center sm:px-6 sm:py-3">
              <h1 className="pixel-text-shadow-light text-xl leading-none tracking-wide text-[#251b18] sm:text-4xl [@media(max-height:520px)]:text-2xl">
                THỦ THÀNH PIXEL
              </h1>
              <p className="mt-1 hidden text-xs text-[#695348] sm:block sm:text-sm [@media(max-height:520px)]:hidden">
                50 Màn Chiến Dịch · Đồ Họa Pixel 64×64
              </p>
            </div>

            <div className="pixel-panel-dark flex w-full items-end justify-around gap-2 px-2.5 py-2 sm:px-5 sm:py-3 [@media(max-height:520px)]:py-1.5">
              {LOBBY_TOWERS.map((tw) => {
                const eqRarity = meta.equippedRarity[tw.id];
                const rarityDef = TOWER_RARITIES[eqRarity];
                const src = towerFrameUrls?.[tw.id] ?? '';
                return (
                  <div key={tw.id} className="flex flex-col items-center gap-0.5 sm:gap-1">
                    {src ? (
                      <img
                        src={src}
                        alt={tw.label}
                        draggable={false}
                        className="pixelated h-16 w-16 sm:h-24 sm:w-24 [@media(max-height:520px)]:h-14 [@media(max-height:520px)]:w-14 [@media(max-height:360px)]:h-12 [@media(max-height:360px)]:w-12"
                        style={{ imageRendering: 'pixelated' }}
                      />
                    ) : null}
                    <span className="text-[11px] text-[#fff7e2] sm:text-xs">{tw.label}</span>
                    <span
                      className="hidden text-[10px] sm:inline-block [@media(max-height:520px)]:hidden"
                      style={{ color: rarityDef.color }}
                    >
                      {rarityDef.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT (Landscape) / BOTTOM (Portrait & Desktop): Clean Dedicated Button Slots */}
          <div className="flex w-full flex-col gap-2 sm:gap-2.5">
            {/* Primary Actions */}
            <div className="grid grid-cols-2 gap-2 sm:gap-2.5 [@media(max-height:520px)]:grid-cols-1">
              <button
                type="button"
                data-start="true"
                onClick={() => {
                  playHudClickSound(meta.settings.soundEnabled, 'shield');
                  setView('stage-preview');
                }}
                className="pixel-btn-green inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 px-3 text-sm sm:h-12 sm:text-base [@media(max-height:520px)]:h-11"
              >
                <PixelPlay className="h-4 w-4 shrink-0" color="#fff9e8" />
                <span className="whitespace-nowrap">Bắt đầu</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playHudClickSound(meta.settings.soundEnabled, 'soft');
                  setView('chapter-map');
                }}
                className="pixel-btn-gold inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 px-3 text-sm sm:h-12 sm:text-base [@media(max-height:520px)]:h-10"
              >
                <PixelMap className="h-4 w-4 shrink-0" color="#251b18" />
                <span className="whitespace-nowrap">Chọn màn</span>
              </button>
            </div>

            {/* Optional Feature Slots (zero forced selection!) */}
            <div className="grid w-full grid-cols-3 gap-2">
              <button
                type="button"
                data-lobby-btn="upgrade"
                onClick={() => {
                  playHudClickSound(meta.settings.soundEnabled, 'soft');
                  setActiveLobbyModal('upgrade');
                }}
                className="pixel-btn relative inline-flex h-9 cursor-pointer flex-row items-center justify-center gap-1 px-1.5 text-[11px] sm:h-10 sm:gap-1.5 sm:px-2 sm:text-sm [@media(max-height:520px)]:h-11 [@media(max-height:520px)]:flex-col [@media(max-height:520px)]:gap-0.5"
              >
                <PixelArrowUp className="h-4 w-4 shrink-0" color="#376b36" />
                <span className="whitespace-nowrap">Nâng cấp</span>
                {hasAffordableUpgrade ? (
                  <span
                    aria-hidden="true"
                    className="absolute top-1 right-1 h-2 w-2 border border-[#251b18] bg-[#eab242]"
                  />
                ) : null}
              </button>

              <button
                type="button"
                data-lobby-btn="summon"
                onClick={() => {
                  playHudClickSound(meta.settings.soundEnabled, 'soft');
                  setActiveLobbyModal('summon');
                }}
                className="pixel-btn inline-flex h-9 cursor-pointer flex-row items-center justify-center gap-1 px-1.5 text-[11px] sm:h-10 sm:gap-1.5 sm:px-2 sm:text-sm [@media(max-height:520px)]:h-11 [@media(max-height:520px)]:flex-col [@media(max-height:520px)]:gap-0.5"
              >
                <PixelCard className="h-4 w-4 shrink-0" color="#9942bd" />
                <span className="whitespace-nowrap">Rút thẻ</span>
              </button>

              <button
                type="button"
                data-lobby-btn="settings"
                onClick={() => {
                  playHudClickSound(meta.settings.soundEnabled, 'soft');
                  setActiveLobbyModal('settings');
                }}
                className="pixel-btn-dark inline-flex h-9 cursor-pointer flex-row items-center justify-center gap-1 px-1.5 text-[11px] sm:h-10 sm:gap-1.5 sm:px-2 sm:text-sm [@media(max-height:520px)]:h-11 [@media(max-height:520px)]:flex-col [@media(max-height:520px)]:gap-0.5"
              >
                <PixelGear className="h-4 w-4 shrink-0" color="#fff9e8" />
                <span className="whitespace-nowrap">Cài đặt</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      {activeLobbyModal ? (
        <LobbyModal
          kind={activeLobbyModal}
          meta={meta}
          onUpdateMeta={handleUpdateMeta}
          onResetCampaign={() => {
            clearCampaignProgress();
            setSelectedStage(1);
            setStarTick((t) => t + 1);
          }}
          onClose={() => setActiveLobbyModal(null)}
        />
      ) : null}
    </main>
  );
}
