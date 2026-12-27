import { useEffect, useMemo, useState } from 'react';
import { GAME_ASSETS } from './game/assetManifest';
import {
  clearCampaignProgress,
  getHighestUnlockedStage,
  getNextPlayableStage,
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
import {
  ALL_TOWER_IDS,
  TOWER_DEFS,
  TOWER_RARITIES,
  type TowerTypeId,
} from './game/towerData';
import { playHudClickSound } from './hud/soundFx';
import { LobbyModal, type LobbyModalKind } from './components/LobbyModals';
import {
  PixelArrowUp,
  PixelCard,
  PixelGear,
  PixelGem,
  PixelGroup,
  PixelPlay,
  PixelStar,
} from './components/PixelIcons';
import { StagePreviewScreen } from './components/StagePreviewScreen';

type AppView = 'lobby' | 'stage-preview';

const UPGRADE_BRANCHES: readonly MetaUpgradeBranch[] = [...ALL_TOWER_IDS, 'economy'];

function getInitialUrlParams(): { autostart: boolean; stageOverride: number | null } {
  if (typeof window === 'undefined') return { autostart: false, stageOverride: null };
  const params = new URLSearchParams(window.location.search);
  const autostart = params.get('autostart') === '1';
  const rawStage = Number(params.get('stage'));
  const stars = loadStageStars();
  const highest = getHighestUnlockedStage(stars);
  const stageOverride =
    Number.isInteger(rawStage) && rawStage >= 1 && rawStage <= TOTAL_STAGES
      ? Math.min(rawStage, highest)
      : null;
  return { autostart, stageOverride };
}

/**
 * Clean, compact Pixel-Art Tower Defense App Shell.
 * - Sequential campaign progression: win stage N to unlock N+1 (no free stage skipping).
 * - One primary hero CTA (`Bắt đầu`) + neat row of 4 optional buttons (`Lập nhóm`, `Nâng cấp`, `Rút thẻ`, `Cài đặt`).
 * - Live 64×64 animated pedestal displays the player's equipped squad (1–3 towers).
 */
export default function App() {
  const [urlInit] = useState(() => getInitialUrlParams());
  const [view, setView] = useState<AppView>(() => (urlInit.autostart ? 'stage-preview' : 'lobby'));
  const [selectedStage, setSelectedStage] = useState<number>(
    () => urlInit.stageOverride ?? getNextPlayableStage(loadStageStars()),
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

  const starsMap = useMemo(() => {
    void starTick;
    return loadStageStars();
  }, [starTick]);

  const totalStars = useMemo(
    () => Object.values(starsMap).reduce((acc, s) => acc + s, 0),
    [starsMap],
  );

  const highestUnlocked = getHighestUnlockedStage(starsMap);

  const hasAffordableUpgrade = UPGRADE_BRANCHES.some((b) => {
    const cost = getMetaUpgradeCost(b, meta.upgradeLevels[b] ?? 0);
    return cost !== null && meta.gems >= cost;
  });

  // Pre-rendered crisp 64×64 PNG frame URLs for the equipped squad (1–5 towers)
  const squadFrameUrls = useMemo(() => {
    if (typeof document === 'undefined') return {} as Partial<Record<TowerTypeId, string>>;
    const map: Partial<Record<TowerTypeId, string>> = {};
    meta.equippedSquad.forEach((tid, idx) => {
      map[tid] = getTowerCompositeThumb64(tid, (frameTick + idx * 3) % 15);
    });
    return map;
  }, [meta.equippedSquad, frameTick]);

  // Allow Enter / Space to start directly from the clean lobby (when no modal is open)
  useEffect(() => {
    if (view !== 'lobby' || activeLobbyModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setSelectedStage(getNextPlayableStage(loadStageStars()));
        setView('stage-preview');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view, activeLobbyModal]);

  if (view === 'stage-preview') {
    return (
      <StagePreviewScreen
        stage={selectedStage}
        meta={meta}
        onUpdateMeta={handleUpdateMeta}
        onChangeStage={(nextStage) => {
          const freshStars = loadStageStars();
          const maxAllowed = getHighestUnlockedStage(freshStars);
          const safeNext = Math.max(1, Math.min(maxAllowed, nextStage));
          setStarTick((t) => t + 1);
          setSelectedStage(safeNext);
        }}
        onBackToMap={() => {
          const freshStars = loadStageStars();
          setStarTick((t) => t + 1);
          setSelectedStage(getNextPlayableStage(freshStars));
          setView('lobby');
        }}
      />
    );
  }

  const chapter = getStoryChapter(highestUnlocked);
  const squadCount = meta.equippedSquad.length;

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
            'radial-gradient(circle at center, rgba(22, 16, 14, 0.18) 0%, rgba(18, 13, 12, 0.72) 100%)',
        }}
      />

      {/* Minimalist Top Bar (zero overlap, clean breathing room) */}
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
            Màn {highestUnlocked}/{TOTAL_STAGES} · {chapter.name}
          </span>
        </div>
      </header>

      {/* Clean Centered Lobby Stage (switches gracefully to horizontal 2-col on short mobile landscape) */}
      <div className="relative z-20 flex min-h-0 flex-1 items-center justify-center overflow-hidden px-3 py-2 sm:px-6">
        <section className="flex w-full max-w-[540px] flex-col items-center gap-3 sm:gap-4 [@media(max-height:480px)]:max-w-[740px] [@media(max-height:480px)]:flex-row [@media(max-height:480px)]:items-center [@media(max-height:480px)]:gap-5">
          {/* Brand Crest + Equipped Squad Live 64×64 Showcase */}
          <div className="flex w-full flex-col items-center gap-2.5 sm:gap-3 [@media(max-height:480px)]:flex-1">
            <div className="pixel-panel relative w-full px-4 py-2 text-center sm:px-6 sm:py-3">
              <div className="flex items-center justify-center gap-2">
                <h1 className="pixel-text-shadow-light text-2xl leading-none tracking-wide text-[#251b18] sm:text-4xl [@media(max-height:480px)]:text-2xl">
                  THỦ THÀNH PIXEL
                </h1>
              </div>
              <div className="mt-1 flex items-center justify-center gap-2">
                <span className="hidden text-xs text-[#695348] sm:inline [@media(max-height:480px)]:hidden">
                  {chapter.name} · Vượt ải mở màn mới
                </span>
                <span
                  data-version-badge="beta 0.1"
                  className="pixel-panel-dark inline-flex items-center px-1.5 py-[1px] text-[10px] leading-tight text-[#ffdf6b] sm:text-[11px]"
                >
                  beta 0.1
                </span>
              </div>
            </div>

            {/* Live Equipped Squad Pedestal (1..3 crisp 64×64 towers) */}
            <div className="pixel-panel-dark flex w-full flex-col gap-1.5 px-2.5 py-2 sm:px-4 sm:py-3 [@media(max-height:480px)]:py-2">
              <div className="flex items-end justify-around gap-1.5 sm:gap-2">
                {meta.equippedSquad.map((tid) => {
                  const def = TOWER_DEFS[tid];
                  const eqRarity = meta.equippedRarity[tid] ?? 'uncommon';
                  const rarityDef = TOWER_RARITIES[eqRarity];
                  const src = squadFrameUrls[tid] ?? '';
                  const imgSizeClass =
                    squadCount >= 5
                      ? 'h-12 w-12 sm:h-16 sm:w-16 [@media(max-height:480px)]:h-11 [@media(max-height:480px)]:w-11'
                      : 'h-14 w-14 sm:h-20 sm:w-20 [@media(max-height:480px)]:h-12 [@media(max-height:480px)]:w-12';
                  return (
                    <div key={tid} className="flex min-w-0 flex-col items-center gap-0.5">
                      {src ? (
                        <img
                          src={src}
                          alt={def.name}
                          draggable={false}
                          className={`pixelated ${imgSizeClass}`}
                          style={{ imageRendering: 'pixelated' }}
                        />
                      ) : null}
                      <span
                        className="h-[3px] w-7 sm:w-9"
                        style={{ backgroundColor: rarityDef.borderColor }}
                        aria-hidden="true"
                      />
                      <span className="truncate text-[10px] text-[#fff7e2] sm:text-xs">
                        {def.shortName}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Action Hub: 1 Bold Hero CTA (`Bắt đầu`) + 4 Clean Secondary Controls */}
          <div className="flex w-full flex-col gap-2 sm:gap-2.5 [@media(max-height:480px)]:w-[270px] [@media(max-height:480px)]:shrink-0">
            <button
              type="button"
              data-start="true"
              onClick={() => {
                playHudClickSound(meta.settings.soundEnabled, 'shield');
                setSelectedStage(getNextPlayableStage(loadStageStars()));
                setView('stage-preview');
              }}
              className="pixel-btn-green inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2.5 px-4 text-base tracking-wide sm:h-14 sm:text-lg [@media(max-height:480px)]:h-11"
            >
              <PixelPlay className="h-5 w-5 shrink-0" color="#fff9e8" />
              <span className="whitespace-nowrap">Bắt đầu · Màn {highestUnlocked}</span>
            </button>

            <div className="grid w-full grid-cols-4 gap-1.5 sm:gap-2 [@media(max-height:480px)]:grid-cols-2">
              <button
                type="button"
                data-lobby-btn="squad"
                onClick={() => {
                  playHudClickSound(meta.settings.soundEnabled, 'soft');
                  setActiveLobbyModal('squad');
                }}
                className="pixel-btn-gold inline-flex h-12 cursor-pointer flex-col items-center justify-center gap-0.5 px-1 text-[10.5px] sm:h-14 sm:text-xs"
              >
                <PixelGroup className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" color="#3b6ea5" />
                <span className="whitespace-nowrap">Lập nhóm</span>
              </button>

              <button
                type="button"
                data-lobby-btn="upgrade"
                onClick={() => {
                  playHudClickSound(meta.settings.soundEnabled, 'soft');
                  setActiveLobbyModal('upgrade');
                }}
                className="pixel-btn relative inline-flex h-12 cursor-pointer flex-col items-center justify-center gap-0.5 px-1 text-[10.5px] sm:h-14 sm:text-xs"
              >
                <PixelArrowUp className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" color="#376b36" />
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
                className="pixel-btn inline-flex h-12 cursor-pointer flex-col items-center justify-center gap-0.5 px-1 text-[10.5px] sm:h-14 sm:text-xs"
              >
                <PixelCard className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" color="#9942bd" />
                <span className="whitespace-nowrap">Rút thẻ</span>
              </button>

              <button
                type="button"
                data-lobby-btn="settings"
                onClick={() => {
                  playHudClickSound(meta.settings.soundEnabled, 'soft');
                  setActiveLobbyModal('settings');
                }}
                className="pixel-btn-dark inline-flex h-12 cursor-pointer flex-col items-center justify-center gap-0.5 px-1 text-[10.5px] sm:h-14 sm:text-xs"
              >
                <PixelGear className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" color="#fff9e8" />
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

