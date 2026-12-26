import { useEffect, useState } from 'react';
import { GAME_ASSETS } from './game/assetManifest';
import {
  clearCampaignProgress,
  getStoryChapter,
  loadStageStars,
} from './game/campaignWaves';
import { TOTAL_STAGES } from './game/chapterMapData';
import { prebakeModularStage } from './game/modularMapBaker';
import {
  getMetaUpgradeCost,
  loadPlayerMeta,
  savePlayerMeta,
  type MetaUpgradeBranch,
  type PlayerMetaState,
} from './game/playerMetaStore';
import { PIXEL_TOWER_FRAMES } from './game/pixelTowers';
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
 * Main Pixel-Art Tower Defense app shell.
 * Full-viewport medieval pixel Lobby with optional feature buttons
 * (`Bắt đầu`, `Chọn màn`, `Nâng cấp`, `Rút thẻ`, `Cài đặt`) and zero forced dialogs.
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
  const [bgReady, setBgReady] = useState<boolean>(false);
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
    const id = window.setInterval(() => setFrameTick((t) => (t + 1) % 15), 110);
    return () => window.clearInterval(id);
  }, [view, selectedStage]);

  const totalStars = (() => {
    // Include starTick cleanly so resetting progress refreshes star count immediately
    void starTick;
    const stars = loadStageStars();
    return Object.values(stars).reduce((acc, s) => acc + s, 0);
  })();

  const hasAffordableUpgrade = UPGRADE_BRANCHES.some((b) => {
    const cost = getMetaUpgradeCost(b, meta.upgradeLevels[b] ?? 0);
    return cost !== null && meta.gems >= cost;
  });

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
      className="fixed inset-0 flex h-[100dvh] max-h-[100dvh] w-full flex-col items-center justify-center overflow-hidden bg-[#2b3f57] select-none"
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
            'radial-gradient(circle at center, rgba(22, 16, 14, 0.25) 0%, rgba(22, 16, 14, 0.66) 100%)',
        }}
      />

      {/* Lightweight Top Resource Perimeter (Gems & Campaign Stars) */}
      <header className="pointer-events-none absolute inset-x-0 top-2 z-20 flex items-center justify-between px-3 sm:top-3 sm:px-5">
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <div className="pixel-panel-dark flex h-7 items-center gap-1.5 px-2 text-xs text-[#9ce4ff] sm:h-8 sm:px-2.5 sm:text-sm">
            <PixelGem className="h-3.5 w-3.5" />
            <span className="tabular-nums">{meta.gems}</span>
          </div>
          <div className="pixel-panel-dark flex h-7 items-center gap-1 px-2 text-xs text-[#ffdf6b] sm:h-8 sm:px-2.5 sm:text-sm">
            <PixelStar className="h-3.5 w-3.5" />
            <span className="tabular-nums">
              {totalStars}/{TOTAL_STAGES * 3}
            </span>
          </div>
        </div>

        <div className="pixel-panel-dark pointer-events-auto hidden h-7 items-center px-2.5 text-xs text-[#fff3e6] sm:flex sm:h-8 sm:text-sm">
          <span>
            Màn {selectedStage}/{TOTAL_STAGES} · {chapter.name}
          </span>
        </div>
      </header>

      {/* Open Centerpiece Focal Hub (zero vertical clipping on mobile landscape & desktop) */}
      <section className="relative z-20 flex w-[min(94vw,540px)] flex-col items-center gap-2 px-2 py-2 sm:gap-3.5 sm:px-4">
        {/* Title Crest */}
        <div className="pixel-panel w-full px-4 py-2 text-center sm:px-6 sm:py-3">
          <h1 className="pixel-text-shadow-light text-2xl leading-none tracking-wide text-[#251b18] sm:text-4xl">
            THỦ THÀNH PIXEL
          </h1>
          <p className="mt-1 hidden text-xs text-[#695348] sm:block sm:text-sm">
            Màn {selectedStage}/{TOTAL_STAGES} · {chapter.name}
          </p>
        </div>

        {/* Live 15-Frame Animated Tower Trio Showcase */}
        <div className="pixel-panel-dark flex w-full items-end justify-around gap-2 px-3 py-2 sm:px-5 sm:py-3">
          {LOBBY_TOWERS.map((tw, i) => {
            const idx = (frameTick + i * 5) % PIXEL_TOWER_FRAMES[tw.id].frames.length;
            const eqRarity = meta.equippedRarity[tw.id];
            const rarityDef = TOWER_RARITIES[eqRarity];
            return (
              <div key={tw.id} className="flex flex-col items-center gap-0.5 sm:gap-1">
                <img
                  src={PIXEL_TOWER_FRAMES[tw.id].frames[idx]}
                  alt={tw.label}
                  draggable={false}
                  className="pixelated h-14 w-auto [@media(max-height:460px)]:h-11 sm:h-20 md:h-24"
                  style={{ imageRendering: 'pixelated' }}
                />
                <span className="text-[11px] text-[#fff7e2] sm:text-xs">{tw.label}</span>
                <span
                  className="hidden text-[10px] sm:inline-block"
                  style={{ color: rarityDef.color }}
                >
                  {rarityDef.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Primary Play Actions: Bắt đầu (instant entry) & Chọn màn */}
        <div className="flex w-full items-center justify-center gap-2 sm:gap-3">
          <button
            type="button"
            data-start="true"
            onClick={() => {
              playHudClickSound(meta.settings.soundEnabled, 'shield');
              setView('stage-preview');
            }}
            className="pixel-btn-green inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 px-3 text-sm sm:h-12 sm:text-base"
          >
            <PixelPlay className="h-3.5 w-3.5" color="#fff9e8" />
            <span className="whitespace-nowrap">Bắt đầu</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playHudClickSound(meta.settings.soundEnabled, 'soft');
              setView('chapter-map');
            }}
            className="pixel-btn-gold inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 px-3 text-sm sm:h-12 sm:text-base"
          >
            <PixelMap className="h-4 w-4" color="#251b18" />
            <span className="whitespace-nowrap">Chọn màn</span>
          </button>
        </div>

        {/* Optional Lobby Feature Buttons (zero forced selection) */}
        <div className="grid w-full grid-cols-3 gap-2">
          <button
            type="button"
            data-lobby-btn="upgrade"
            onClick={() => {
              playHudClickSound(meta.settings.soundEnabled, 'soft');
              setActiveLobbyModal('upgrade');
            }}
            className="pixel-btn relative inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 px-2 text-xs sm:h-10 sm:text-sm"
          >
            <PixelArrowUp className="h-3.5 w-3.5" color="#376b36" />
            <span className="whitespace-nowrap">Nâng cấp</span>
            {hasAffordableUpgrade ? (
              <span
                aria-hidden="true"
                className="h-2 w-2 border border-[#251b18] bg-[#eab242]"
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
            className="pixel-btn inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 px-2 text-xs sm:h-10 sm:text-sm"
          >
            <PixelCard className="h-3.5 w-3.5" color="#9942bd" />
            <span className="whitespace-nowrap">Rút thẻ</span>
          </button>

          <button
            type="button"
            data-lobby-btn="settings"
            onClick={() => {
              playHudClickSound(meta.settings.soundEnabled, 'soft');
              setActiveLobbyModal('settings');
            }}
            className="pixel-btn-dark inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 px-2 text-xs sm:h-10 sm:text-sm"
          >
            <PixelGear className="h-3.5 w-3.5" color="#fff9e8" />
            <span className="whitespace-nowrap">Cài đặt</span>
          </button>
        </div>
      </section>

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
