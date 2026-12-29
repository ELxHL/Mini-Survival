import { useEffect, useMemo, useState } from 'react';
import { GAME_ASSETS } from './game/assetManifest';
import {
  clearCampaignProgress,
  getHighestUnlockedStage,
  getNextPlayableStage,
  getStoryChapter,
  loadStageStars,
} from './game/campaignWaves';
import { getHeroThumb128, getTowerCompositeThumb64 } from './game/canvasSpriteCache';
import {
  ALL_HERO_IDS,
  HERO_DEFS,
  MAX_META_HERO_LEVEL,
  getHeroMetaGoldCost,
  getHeroMetaXpRequired,
} from './game/heroSystem';
import { loadEndlessBestWave } from './game/rogueliteSystem';
import { TOTAL_STAGES, getStageDifficulty } from './game/chapterMapData';
import { prebakeModularStage } from './game/modularMapBaker';
import {
  getMetaUpgradeCost,
  loadPlayerMeta,
  savePlayerMeta,
  updatePlayerSettings,
  type MetaUpgradeBranch,
  type PlayerMetaState,
} from './game/playerMetaStore';
import { parseTvDigitKey } from './game/battleBonus';
import {
  advanceQuestProgress,
  claimQuestReward,
  countClaimableQuests,
  loadQuestState,
  resetQuestState,
  saveQuestState,
  type QuestEventKind,
  type QuestState,
} from './game/questStore';
import { getResolvedMapLayout } from './game/realCampaignData';
import {
  ALL_TOWER_IDS,
  TOWER_DEFS,
  TOWER_RARITIES,
  type TowerTypeId,
} from './game/towerData';
import { playHudClickSound, syncBackgroundMusic, unlockAudio } from './hud/soundFx';
import { LobbyModal, type LobbyModalKind } from './components/LobbyModals';
import {
  PixelArrowUp,
  PixelCard,
  PixelChevronLeft,
  PixelChevronRight,
  PixelCoin,
  PixelGear,
  PixelGem,
  PixelGroup,
  PixelPlay,
  PixelScroll,
  PixelStar,
  PixelSword,
  PixelVolumeOff,
  PixelVolumeOn,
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
  const [questState, setQuestState] = useState<QuestState>(() => loadQuestState());
  const [activeLobbyModal, setActiveLobbyModal] = useState<LobbyModalKind | null>(null);
  const [starTick, setStarTick] = useState(0);
  const [frameTick, setFrameTick] = useState<number>(0);
  const [isEndless, setIsEndless] = useState<boolean>(false);

  const handleUpdateMeta = (next: PlayerMetaState) => {
    setMeta(next);
    savePlayerMeta(next);
  };

  const handleRecordQuest = (event: QuestEventKind, amount = 1) => {
    setQuestState((prev) => {
      const next = advanceQuestProgress(prev, event, amount);
      saveQuestState(next);
      return next;
    });
  };

  const handleClaimQuest = (questId: string) => {
    const res = claimQuestReward(questState, questId);
    if (!res.ok) return;
    setQuestState(res.state);
    saveQuestState(res.state);
    handleUpdateMeta({
      ...meta,
      gold: meta.gold + res.rewardGold,
      gems: meta.gems + res.rewardGems,
    });
  };

  useEffect(() => {
    const onFirstGesture = () => unlockAudio();
    window.addEventListener('pointerdown', onFirstGesture, { once: true });
    window.addEventListener('keydown', onFirstGesture, { once: true });
    return () => {
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
    };
  }, []);

  useEffect(() => {
    if (view === 'lobby') {
      syncBackgroundMusic(meta.settings.musicEnabled, 'lobby');
    }
  }, [view, meta.settings.musicEnabled]);

  useEffect(() => {
    document.body.dataset.state = view === 'stage-preview' ? 'playing' : 'title';
  }, [view]);

  useEffect(() => {
    if (view !== 'lobby') return;
    const layout = getResolvedMapLayout(selectedStage);
    if (layout.modular) {
      prebakeModularStage(layout.modular, `stage-${selectedStage}`);
    }
    const id = window.setInterval(() => setFrameTick((t) => (t + 1) % 30), 140);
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

  const endlessBestWave = useMemo(() => {
    void starTick;
    return loadEndlessBestWave();
  }, [starTick]);

  const highestUnlocked = getHighestUnlockedStage(starsMap);

  const hasAffordableUpgrade = UPGRADE_BRANCHES.some((b) => {
    const cost = getMetaUpgradeCost(b, meta.upgradeLevels[b] ?? 0);
    return cost !== null && meta.gold >= cost;
  });

  const hasAffordableHeroUpgrade = ALL_HERO_IDS.some((hid) => {
    const p = meta.heroProgress[hid] ?? { level: 1, xp: 0 };
    if (p.level >= MAX_META_HERO_LEVEL) return false;
    return p.xp >= getHeroMetaXpRequired(p.level) && meta.gold >= getHeroMetaGoldCost(p.level);
  });

  const claimableQuestsCount = countClaimableQuests(questState);

  // Pre-rendered crisp 64×64 PNG frame URLs for the equipped squad (1–5 towers)
  const squadFrameUrls = useMemo(() => {
    if (typeof document === 'undefined') return {} as Partial<Record<TowerTypeId, string>>;
    const map: Partial<Record<TowerTypeId, string>> = {};
    meta.equippedSquad.forEach((tid, idx) => {
      map[tid] = getTowerCompositeThumb64(
        tid,
        (frameTick + idx * 3) % 15,
        meta.equippedRarity[tid] ?? 'uncommon',
      );
    });
    return map;
  }, [meta.equippedSquad, meta.equippedRarity, frameTick]);

  const heroThumbUrl = useMemo(() => {
    if (typeof document === 'undefined') return '';
    return getHeroThumb128(meta.equippedHeroId, frameTick % 2);
  }, [meta.equippedHeroId, frameTick]);

  // TV Remote / Keyboard numeric shortcuts (1..7 actions, 8/9 stage switch, 0 toggle TV badges, Enter/Space start)
  useEffect(() => {
    if (view !== 'lobby' || activeLobbyModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const digit = parseTvDigitKey(e.key);
      if (digit !== null) {
        e.preventDefault();
        const freshStars = loadStageStars();
        const maxU = getHighestUnlockedStage(freshStars);
        const currStage = Math.max(1, Math.min(maxU, selectedStage));
        if (digit === 1) {
          playHudClickSound(meta.settings.soundEnabled, 'shield');
          setIsEndless(false);
          setSelectedStage(currStage);
          setView('stage-preview');
        } else if (digit === 2) {
          playHudClickSound(meta.settings.soundEnabled, 'shield');
          setIsEndless(true);
          setSelectedStage(currStage);
          setView('stage-preview');
        } else if (digit === 3) {
          playHudClickSound(meta.settings.soundEnabled, 'soft');
          setActiveLobbyModal('hero');
        } else if (digit === 4) {
          playHudClickSound(meta.settings.soundEnabled, 'soft');
          setActiveLobbyModal('squad');
        } else if (digit === 5) {
          playHudClickSound(meta.settings.soundEnabled, 'soft');
          setActiveLobbyModal('upgrade');
        } else if (digit === 6) {
          playHudClickSound(meta.settings.soundEnabled, 'soft');
          setActiveLobbyModal('summon');
        } else if (digit === 7) {
          playHudClickSound(meta.settings.soundEnabled, 'soft');
          setActiveLobbyModal('quests');
        } else if (digit === 8) {
          playHudClickSound(meta.settings.soundEnabled, 'soft');
          setActiveLobbyModal('settings');
        } else if (digit === 9 && maxU > 1) {
          playHudClickSound(meta.settings.soundEnabled, 'soft');
          setSelectedStage((s) => (s >= maxU ? 1 : s + 1));
        } else if (digit === 0) {
          playHudClickSound(meta.settings.soundEnabled, 'soft');
          handleUpdateMeta(updatePlayerSettings(meta, { tvMode: !meta.settings.tvMode }));
        }
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setIsEndless(false);
        setSelectedStage(getNextPlayableStage(loadStageStars()));
        setView('stage-preview');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view, activeLobbyModal, selectedStage, meta]);

  if (view === 'stage-preview') {
    return (
      <StagePreviewScreen
        stage={selectedStage}
        isEndless={isEndless}
        meta={meta}
        onUpdateMeta={handleUpdateMeta}
        onRecordQuest={handleRecordQuest}
        onChangeStage={(nextStage) => {
          const freshStars = loadStageStars();
          const maxAllowed = getHighestUnlockedStage(freshStars);
          const safeNext = Math.max(1, Math.min(maxAllowed, nextStage));
          setIsEndless(false);
          setStarTick((t) => t + 1);
          setSelectedStage(safeNext);
        }}
        onBackToMap={() => {
          const freshStars = loadStageStars();
          setIsEndless(false);
          setStarTick((t) => t + 1);
          setSelectedStage(Math.min(selectedStage, getHighestUnlockedStage(freshStars)));
          setView('lobby');
        }}
      />
    );
  }

  const activeLobbyStage = Math.max(1, Math.min(highestUnlocked, selectedStage));
  const chapter = getStoryChapter(activeLobbyStage);
  const stageDiff = getStageDifficulty(activeLobbyStage);
  const stagePadCount = getResolvedMapLayout(activeLobbyStage).towerSlots.length;
  const diffColor =
    stageDiff === 'Trùm'
      ? '#ff6b6b'
      : stageDiff === 'Khó' || stageDiff === 'Tinh anh'
        ? '#ff9d47'
        : stageDiff === 'Vừa'
          ? '#ffdf6b'
          : '#7de889';
  const equippedHeroProg = meta.heroProgress[meta.equippedHeroId] ?? { level: 1, xp: 0 };
  const equippedHeroXpReq = getHeroMetaXpRequired(equippedHeroProg.level);
  const equippedHeroXpPct =
    equippedHeroProg.level >= MAX_META_HERO_LEVEL
      ? 100
      : Math.min(100, Math.round((equippedHeroProg.xp / Math.max(1, equippedHeroXpReq)) * 100));
  const squadCount = meta.equippedSquad.length;
  const showKeyBadges = meta.settings.tvMode;

  return (
    <main
      className="screen-lock bg-[#2b3f57] select-none"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {/* Full-bleed winter fortress backdrop (smooth scaling prevents Smart TV GPU tiling) */}
      <img
        src={GAME_ASSETS.bg.lobbyWinter}
        alt="Bối cảnh lâu đài mùa đông"
        referrerPolicy="no-referrer"
        decoding="async"
        fetchPriority="high"
        className="pointer-events-none absolute top-0 right-0 bottom-0 left-0 h-full w-full object-cover object-center"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 bottom-0 left-0"
        style={{
          background:
            'radial-gradient(circle at center, rgba(22, 16, 14, 0.18) 0%, rgba(18, 13, 12, 0.72) 100%)',
        }}
      />

      {/* Polished Top Resource Bar: Gold, Gems, Stars, Music, TV & Stage Selector */}
      <header className="relative z-20 flex h-[42px] shrink-0 items-center justify-between gap-2 border-b-2 border-[#251b18] bg-[#1f1613]/85 px-2.5 sm:h-[50px] sm:px-5">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="pixel-panel-dark flex h-[28px] items-center gap-1 px-2 text-xs text-[#ffdf6b] sm:h-[32px] sm:px-2.5 sm:text-sm">
            <PixelCoin className="h-4 w-4 shrink-0" />
            <span className="tabular-nums" data-lobby-gold={meta.gold}>{meta.gold}</span>
          </div>
          <div className="pixel-panel-dark flex h-[28px] items-center gap-1 px-2 text-xs text-[#9ce4ff] sm:h-[32px] sm:px-2.5 sm:text-sm">
            <PixelGem className="h-4 w-4 shrink-0" />
            <span className="tabular-nums" data-lobby-gems={meta.gems}>{meta.gems}</span>
          </div>
          <div className="pixel-panel-dark hidden h-[28px] items-center gap-1 px-2 text-xs text-[#fff3b0] sm:flex sm:h-[32px] sm:px-2.5 sm:text-sm">
            <PixelStar className="h-4 w-4 shrink-0" />
            <span className="tabular-nums">
              {totalStars}/{TOTAL_STAGES * 3}
            </span>
          </div>
          <button
            type="button"
            aria-label={meta.settings.musicEnabled ? 'Tắt nhạc nền' : 'Bật nhạc nền'}
            aria-pressed={meta.settings.musicEnabled}
            onClick={() => {
              unlockAudio();
              playHudClickSound(meta.settings.soundEnabled, 'soft');
              handleUpdateMeta(
                updatePlayerSettings(meta, { musicEnabled: !meta.settings.musicEnabled }),
              );
            }}
            className={`${
              meta.settings.musicEnabled ? 'pixel-btn-green' : 'pixel-btn-dark'
            } flex h-[28px] w-[28px] cursor-pointer items-center justify-center sm:h-[32px] sm:w-[32px]`}
          >
            {meta.settings.musicEnabled ? (
              <PixelVolumeOn className="h-3.5 w-3.5" color="#fff9e8" />
            ) : (
              <PixelVolumeOff className="h-3.5 w-3.5" color="#ff9e9e" />
            )}
          </button>
          <button
            type="button"
            data-tv-mode-toggle="true"
            aria-pressed={showKeyBadges}
            onClick={() => {
              playHudClickSound(meta.settings.soundEnabled, 'soft');
              handleUpdateMeta(updatePlayerSettings(meta, { tvMode: !showKeyBadges }));
            }}
            className={`${
              showKeyBadges ? 'pixel-btn-gold' : 'pixel-btn-dark'
            } flex h-[28px] cursor-pointer items-center gap-1 px-2 text-[10px] sm:h-[32px] sm:text-xs`}
          >
            <span>{showKeyBadges ? 'TV: BẬT' : 'TV'}</span>
          </button>
        </div>

        <div className="pixel-panel-dark flex h-[28px] items-center gap-1 px-1.5 text-[11px] text-[#fff3e6] sm:h-[32px] sm:gap-1.5 sm:px-2.5 sm:text-sm">
          {highestUnlocked > 1 ? (
            <button
              type="button"
              aria-label="Chọn màn trước"
              disabled={activeLobbyStage <= 1}
              onClick={() => {
                playHudClickSound(meta.settings.soundEnabled, 'soft');
                setSelectedStage((s) => Math.max(1, s - 1));
              }}
              className="flex h-5 w-5 cursor-pointer items-center justify-center hover:bg-[#4f3e36] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <PixelChevronLeft className="h-3 w-3" color="#fff9e8" />
            </button>
          ) : null}
          <span className="whitespace-nowrap px-1">
            Màn {activeLobbyStage}/{TOTAL_STAGES}
          </span>
          <span
            className="hidden border border-[#251b18] px-1.5 py-[1px] text-[10px] sm:inline-block"
            style={{ backgroundColor: '#2a201c', color: diffColor }}
          >
            {stageDiff}
          </span>
          {highestUnlocked > 1 ? (
            <button
              type="button"
              aria-label="Chọn màn sau"
              disabled={activeLobbyStage >= highestUnlocked}
              onClick={() => {
                playHudClickSound(meta.settings.soundEnabled, 'soft');
                setSelectedStage((s) => Math.min(highestUnlocked, s + 1));
              }}
              className="flex h-5 w-5 cursor-pointer items-center justify-center hover:bg-[#4f3e36] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <PixelChevronRight className="h-3 w-3" color="#fff9e8" />
            </button>
          ) : null}
        </div>
      </header>

      {/* Clean Centered Professional Lobby Stage */}
      <div className="relative z-20 flex min-h-0 flex-1 items-center justify-center overflow-hidden px-3 py-2 sm:px-6">
        <section className="flex w-full max-w-[600px] flex-col items-center gap-3 sm:gap-4 [@media(max-height:480px)]:max-w-[760px] [@media(max-height:480px)]:flex-row [@media(max-height:480px)]:items-center [@media(max-height:480px)]:gap-5">
          {/* Brand Crest + Equipped Squad Live Pedestal */}
          <div className="flex w-full flex-col items-center gap-2.5 sm:gap-3 [@media(max-height:480px)]:flex-1">
            <div className="pixel-panel relative w-full px-4 py-2.5 text-center sm:px-6 sm:py-3.5">
              <div className="flex items-center justify-center gap-2">
                <h1 className="pixel-text-shadow-light text-2xl leading-none tracking-wide text-[#251b18] sm:text-4xl [@media(max-height:480px)]:text-2xl">
                  THỦ THÀNH PIXEL
                </h1>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5">
                <span className="text-[11px] text-[#59463f] sm:text-xs">
                  {chapter.name}
                </span>
                <span
                  className="pixel-panel-dark inline-flex items-center px-1.5 py-[1px] text-[10px] leading-tight"
                  style={{ color: diffColor }}
                >
                  {stageDiff} · {stagePadCount} ô tháp
                </span>
                <span
                  data-version-badge="beta 0.1"
                  className="pixel-panel-dark inline-flex items-center px-1.5 py-[1px] text-[10px] leading-tight text-[#ffdf6b] sm:text-[11px]"
                >
                  beta 0.1
                </span>
              </div>
            </div>

            {/* Live Equipped Squad & Hero Showcase Pedestal */}
            <div className="pixel-panel-dark flex w-full flex-col gap-1.5 px-3 py-2.5 sm:px-4 sm:py-3 [@media(max-height:480px)]:py-2">
              <div className="flex items-end justify-around gap-1.5 sm:gap-2.5">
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
                <button
                  type="button"
                  onClick={() => {
                    playHudClickSound(meta.settings.soundEnabled, 'soft');
                    setActiveLobbyModal('hero');
                  }}
                  className="flex min-w-0 cursor-pointer flex-col items-center gap-0.5 border-l-2 border-[#59463f] pl-2.5 transition-transform hover:-translate-y-0.5 sm:pl-3.5"
                >
                  <span className="border border-[#251b18] bg-[#3a2d27] px-1.5 py-[1px] text-[9px] text-[#ffdf6b] tabular-nums">
                    Lv.{equippedHeroProg.level}
                  </span>
                  {heroThumbUrl ? (
                    <img
                      src={heroThumbUrl}
                      alt={HERO_DEFS[meta.equippedHeroId].name}
                      draggable={false}
                      className="pixelated h-16 w-16 sm:h-[82px] sm:w-[82px] [@media(max-height:480px)]:h-13 [@media(max-height:480px)]:w-13"
                      style={{ imageRendering: 'pixelated' }}
                    />
                  ) : null}
                  <div className="h-[5px] w-14 border border-[#251b18] bg-[#4a3a31]">
                    <div
                      className="h-full bg-[#5ad2ff]"
                      style={{ width: `${equippedHeroXpPct}%` }}
                    />
                  </div>
                  <span className="truncate text-[10px] text-[#ffdf6b] sm:text-xs">
                    {HERO_DEFS[meta.equippedHeroId].shortName}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Action Hub: Hero CTA (`Bắt đầu`) + `Vô tận` + 6 Clean Professional Buttons */}
          <div className="flex w-full flex-col gap-2 sm:gap-2.5 [@media(max-height:480px)]:w-[290px] [@media(max-height:480px)]:shrink-0">
            <div className="grid w-full grid-cols-[1.55fr_1fr] gap-2">
              <button
                type="button"
                data-start="true"
                onClick={() => {
                  unlockAudio();
                  playHudClickSound(meta.settings.soundEnabled, 'shield');
                  setIsEndless(false);
                  setSelectedStage(activeLobbyStage);
                  setView('stage-preview');
                }}
                className="pixel-btn-green relative inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 px-3 text-sm tracking-wide sm:h-14 sm:text-base [@media(max-height:480px)]:h-11"
              >
                {showKeyBadges ? <span className="tv-key absolute top-1 left-1">1</span> : null}
                <PixelPlay className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" color="#fff9e8" />
                <span className="whitespace-nowrap">
                  {activeLobbyStage < highestUnlocked
                    ? `Chơi · Màn ${activeLobbyStage}`
                    : `Bắt đầu · Màn ${activeLobbyStage}`}
                </span>
              </button>

              <button
                type="button"
                data-start-endless="true"
                onClick={() => {
                  unlockAudio();
                  playHudClickSound(meta.settings.soundEnabled, 'shield');
                  setIsEndless(true);
                  setSelectedStage(Math.max(1, activeLobbyStage));
                  setView('stage-preview');
                }}
                className="pixel-btn-danger relative inline-flex h-12 w-full cursor-pointer flex-col items-center justify-center gap-0 px-2 leading-tight sm:h-14 [@media(max-height:480px)]:h-11"
              >
                {showKeyBadges ? <span className="tv-key absolute top-1 left-1">2</span> : null}
                <span className="whitespace-nowrap text-xs sm:text-sm">Vô tận</span>
                <span className="whitespace-nowrap text-[9px] text-[#ffdf6b] sm:text-[10px]">
                  {endlessBestWave > 0 ? `Kỷ lục: Đ${endlessBestWave}` : 'Bùa lợi'}
                </span>
              </button>
            </div>

            <div className="grid w-full grid-cols-3 gap-1.5 sm:grid-cols-6 sm:gap-2 [@media(max-height:480px)]:grid-cols-3">
              <button
                type="button"
                data-lobby-btn="hero"
                onClick={() => {
                  playHudClickSound(meta.settings.soundEnabled, 'soft');
                  setActiveLobbyModal('hero');
                }}
                className="pixel-btn-gold relative inline-flex h-12 cursor-pointer flex-col items-center justify-center gap-0.5 px-1 text-[10px] sm:h-14 sm:text-xs"
              >
                {showKeyBadges ? <span className="tv-key absolute top-0.5 left-0.5">3</span> : null}
                <PixelSword className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" />
                <span className="whitespace-nowrap">Hero</span>
                {hasAffordableHeroUpgrade ? (
                  <span
                    aria-hidden="true"
                    className="absolute top-1 right-1 h-2.5 w-2.5 border border-[#251b18] bg-[#4ade80]"
                  />
                ) : null}
              </button>

              <button
                type="button"
                data-lobby-btn="squad"
                onClick={() => {
                  playHudClickSound(meta.settings.soundEnabled, 'soft');
                  setActiveLobbyModal('squad');
                }}
                className="pixel-btn relative inline-flex h-12 cursor-pointer flex-col items-center justify-center gap-0.5 px-1 text-[10px] sm:h-14 sm:text-xs"
              >
                {showKeyBadges ? <span className="tv-key absolute top-0.5 left-0.5">4</span> : null}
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
                className="pixel-btn relative inline-flex h-12 cursor-pointer flex-col items-center justify-center gap-0.5 px-1 text-[10px] sm:h-14 sm:text-xs"
              >
                {showKeyBadges ? <span className="tv-key absolute top-0.5 left-0.5">5</span> : null}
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
                className="pixel-btn relative inline-flex h-12 cursor-pointer flex-col items-center justify-center gap-0.5 px-1 text-[10px] sm:h-14 sm:text-xs"
              >
                {showKeyBadges ? <span className="tv-key absolute top-0.5 left-0.5">6</span> : null}
                <PixelCard className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" color="#9942bd" />
                <span className="whitespace-nowrap">Rút thẻ</span>
              </button>

              <button
                type="button"
                data-lobby-btn="quests"
                onClick={() => {
                  playHudClickSound(meta.settings.soundEnabled, 'soft');
                  setActiveLobbyModal('quests');
                }}
                className="pixel-btn relative inline-flex h-12 cursor-pointer flex-col items-center justify-center gap-0.5 px-1 text-[10px] sm:h-14 sm:text-xs"
              >
                {showKeyBadges ? <span className="tv-key absolute top-0.5 left-0.5">7</span> : null}
                <PixelScroll className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" />
                <span className="whitespace-nowrap">Nhiệm vụ</span>
                {claimableQuestsCount > 0 ? (
                  <span
                    aria-label={`${claimableQuestsCount} nhiệm vụ chờ nhận`}
                    className="absolute top-1 right-1 h-2.5 w-2.5 border border-[#251b18] bg-[#4ade80]"
                  />
                ) : null}
              </button>

              <button
                type="button"
                data-lobby-btn="settings"
                onClick={() => {
                  playHudClickSound(meta.settings.soundEnabled, 'soft');
                  setActiveLobbyModal('settings');
                }}
                className="pixel-btn-dark relative inline-flex h-12 cursor-pointer flex-col items-center justify-center gap-0.5 px-1 text-[10px] sm:h-14 sm:text-xs"
              >
                {showKeyBadges ? <span className="tv-key absolute top-0.5 left-0.5">8</span> : null}
                <PixelGear className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" color="#fff9e8" />
                <span className="whitespace-nowrap">Cài đặt</span>
              </button>
            </div>
            {showKeyBadges ? (
              <div className="pixel-panel-dark px-2.5 py-1 text-center text-[10px] text-[#ffdf6b] sm:text-[11px]">
                Phím số TV: [1–8] Chọn mục · [9] Đổi màn · [0] Ẩn/Hiện số
              </div>
            ) : null}
          </div>
        </section>
      </div>

      {activeLobbyModal ? (
        <LobbyModal
          kind={activeLobbyModal}
          meta={meta}
          questState={questState}
          onClaimQuest={handleClaimQuest}
          onCardDrawn={(count) => handleRecordQuest('draw', count)}
          onUpdateMeta={handleUpdateMeta}
          onResetCampaign={() => {
            clearCampaignProgress();
            setQuestState(resetQuestState());
            setSelectedStage(1);
            setStarTick((t) => t + 1);
          }}
          onClose={() => setActiveLobbyModal(null)}
        />
      ) : null}
    </main>
  );
}

