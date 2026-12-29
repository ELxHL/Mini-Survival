import { useEffect, useMemo, useRef, useState } from 'react';
import {
  clearCampaignProgress,
  getHighestUnlockedStage,
  getNextPlayableStage,
  getStoryChapter,
  loadStageStars,
} from './game/campaignWaves';
import {
  getHeroThumb128,
  getTowerCompositeThumb64,
  onPaintedAssetsReady,
  preloadCorePaintedAssets,
} from './game/canvasSpriteCache';
import { getHiResLobbyBackdropUrl } from './game/hiResPixelWorld';
import { renderSunFalconConceptSheet } from './game/legendarySunFalconTower';
import { renderArcherLineupSheet } from './game/archerLineupPixel';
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
  PixelCrown,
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

type AppView = 'lobby' | 'stage-preview' | 'concept-sheet' | 'archer-lineup';

const UPGRADE_BRANCHES: readonly MetaUpgradeBranch[] = [...ALL_TOWER_IDS, 'economy'];

function getInitialUrlParams(): {
  autostart: boolean;
  stageOverride: number | null;
  conceptSheet: boolean;
  archerLineup: boolean;
} {
  if (typeof window === 'undefined') {
    return { autostart: false, stageOverride: null, conceptSheet: false, archerLineup: false };
  }
  const params = new URLSearchParams(window.location.search);
  const autostart = params.get('autostart') === '1';
  const conceptParam = params.get('concept');
  const conceptSheet = conceptParam === 'sun-falcon';
  const archerLineup = conceptParam === 'archer-lineup';
  const rawStage = Number(params.get('stage'));
  const stars = loadStageStars();
  const highest = getHighestUnlockedStage(stars);
  const stageOverride =
    Number.isInteger(rawStage) && rawStage >= 1 && rawStage <= TOTAL_STAGES
      ? Math.min(rawStage, highest)
      : null;
  return { autostart, stageOverride, conceptSheet, archerLineup };
}

/**
 * Clean, compact Tower Defense App Shell.
 * - Sequential campaign progression: win stage N to unlock N+1 (no free stage skipping).
 * - One primary hero CTA (`Bắt đầu`) + neat row of optional buttons (`Lập nhóm`, `Nâng cấp`, `Rút thẻ`, `Cài đặt`).
 * - Live animated pedestal displays the player's equipped squad (1–3 towers).
 */
export default function App() {
  const [urlInit] = useState(() => getInitialUrlParams());
  const [view, setView] = useState<AppView>(() =>
    urlInit.archerLineup
      ? 'archer-lineup'
      : urlInit.conceptSheet
        ? 'concept-sheet'
        : urlInit.autostart
          ? 'stage-preview'
          : 'lobby',
  );
  const conceptCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lineupCanvasRef = useRef<HTMLCanvasElement | null>(null);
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
    preloadCorePaintedAssets();
    return onPaintedAssetsReady(() => setFrameTick((t) => (t + 1) % 30));
  }, []);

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
    return getHeroThumb128(meta.equippedHeroId, frameTick % 10);
  }, [meta.equippedHeroId, frameTick]);

  const lobbyBackdropUrl = useMemo(() => getHiResLobbyBackdropUrl(), []);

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

  useEffect(() => {
    if (view !== 'concept-sheet' || !conceptCanvasRef.current) return;
    renderSunFalconConceptSheet(conceptCanvasRef.current, 7, 'attack');
  }, [view]);

  useEffect(() => {
    if (view !== 'archer-lineup' || !lineupCanvasRef.current) return;
    renderArcherLineupSheet(lineupCanvasRef.current, 2);
  }, [view]);

  if (view === 'archer-lineup') {
    return (
      <div className="flex h-screen w-screen items-center justify-center overflow-hidden bg-[#E6E8EB]">
        <canvas
          ref={lineupCanvasRef}
          className="h-auto w-[min(98vw,1520px)] max-h-[96vh]"
          style={{ imageRendering: 'pixelated' }}
        />
      </div>
    );
  }

  if (view === 'concept-sheet') {
    return (
      <div className="flex h-screen w-screen items-center justify-center overflow-hidden bg-[#E5E7EB]">
        <canvas
          ref={conceptCanvasRef}
          width={800}
          height={800}
          className="h-[min(92vmin,720px)] w-[min(92vmin,720px)]"
        />
      </div>
    );
  }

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

  const snowFlakes = [
    { left: '6%', size: 4, dur: '11s', delay: '0s' },
    { left: '14%', size: 3, dur: '14s', delay: '-4s' },
    { left: '23%', size: 5, dur: '12s', delay: '-2s' },
    { left: '34%', size: 3, dur: '15s', delay: '-7s' },
    { left: '46%', size: 4, dur: '10s', delay: '-1s' },
    { left: '58%', size: 3, dur: '13s', delay: '-6s' },
    { left: '69%', size: 5, dur: '11.5s', delay: '-3s' },
    { left: '79%', size: 3, dur: '14.5s', delay: '-8s' },
    { left: '89%', size: 4, dur: '12.5s', delay: '-5s' },
    { left: '95%', size: 3, dur: '16s', delay: '-2.5s' },
  ];

  return (
    <main
      className="screen-lock select-none"
      style={{
        backgroundColor: '#263952',
      }}
    >
      {/* Full-bleed pure-code pixel art winter fortress backdrop */}
      <div
        aria-hidden="true"
        className="lobby-bg"
        style={{
          backgroundImage: lobbyBackdropUrl ? `url("${lobbyBackdropUrl}")` : undefined,
        }}
      />
      <div aria-hidden="true" className="lobby-vignette" />
      <div aria-hidden="true" className="lobby-snow-layer">
        {snowFlakes.map((f, idx) => (
          <span
            key={idx}
            className="lobby-flake"
            style={{
              left: f.left,
              width: f.size,
              height: f.size,
              animationDuration: f.dur,
              animationDelay: f.delay,
            }}
          />
        ))}
      </div>

      {/* Ornate Forged Timber Top Resource Bar */}
      <header className="lobby-header">
        <div className="lobby-header-group">
          <div className="pixel-panel-dark lobby-res-chip lobby-res-chip-gold">
            <PixelCoin className="lobby-svg-16 lobby-svg-mr" />
            <span className="tabular-nums" data-lobby-gold={meta.gold}>{meta.gold}</span>
          </div>
          <div className="pixel-panel-dark lobby-res-chip lobby-res-chip-gem">
            <PixelGem className="lobby-svg-16 lobby-svg-mr" />
            <span className="tabular-nums" data-lobby-gems={meta.gems}>{meta.gems}</span>
          </div>
          <div className="pixel-panel-dark lobby-res-chip lobby-res-chip-star">
            <PixelStar className="lobby-svg-16 lobby-svg-mr" />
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
            } lobby-icon-btn lobby-icon-btn-sq`}
          >
            {meta.settings.musicEnabled ? (
              <PixelVolumeOn className="lobby-svg-14" color="#fff9e8" />
            ) : (
              <PixelVolumeOff className="lobby-svg-14" color="#ff9e9e" />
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
              showKeyBadges ? 'btn-royal-gold' : 'pixel-btn-dark'
            } lobby-icon-btn`}
          >
            <span>{showKeyBadges ? 'TV: BẬT' : 'TV'}</span>
          </button>
        </div>

        <div className="pixel-panel-dark lobby-res-chip lobby-res-chip-stage">
          {highestUnlocked > 1 ? (
            <button
              type="button"
              aria-label="Chọn màn trước"
              disabled={activeLobbyStage <= 1}
              onClick={() => {
                playHudClickSound(meta.settings.soundEnabled, 'soft');
                setSelectedStage((s) => Math.max(1, s - 1));
              }}
              className="lobby-stage-arrow"
              style={{ marginRight: 4 }}
            >
              <PixelChevronLeft className="lobby-svg-14" color="#fff9e8" />
            </button>
          ) : null}
          <span style={{ padding: '0 4px', whiteSpace: 'nowrap' }}>
            Màn {activeLobbyStage}/{TOTAL_STAGES}
          </span>
          <span className="lobby-diff-pill" style={{ color: diffColor }}>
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
              className="lobby-stage-arrow"
              style={{ marginLeft: 4 }}
            >
              <PixelChevronRight className="lobby-svg-14" color="#fff9e8" />
            </button>
          ) : null}
        </div>
      </header>

      {/* Centered Royal Lobby Stage */}
      <div className="lobby-stage">
        <section className="lobby-content">
          {/* Left/Top Column: Riveted Title Crest + Illuminated Showcase Pedestal */}
          <div className="lobby-col-left">
            <div className="lobby-crest">
              <span className="lobby-rivet lobby-rivet-tl" aria-hidden="true" />
              <span className="lobby-rivet lobby-rivet-tr" aria-hidden="true" />
              <span className="lobby-rivet lobby-rivet-bl" aria-hidden="true" />
              <span className="lobby-rivet lobby-rivet-br" aria-hidden="true" />

              <div className="lobby-crest-inner">
                <div className="lobby-title-row">
                  <PixelCrown className="lobby-svg-crown lobby-svg-crown-l" color="#eab242" />
                  <h1 className="lobby-title">THỦ THÀNH PIXEL</h1>
                  <PixelCrown className="lobby-svg-crown lobby-svg-crown-r" color="#eab242" />
                </div>

                <div className="lobby-badges-row">
                  <span className="lobby-badge-chapter">{chapter.name}</span>
                  <span className="pixel-panel-dark lobby-badge-dark" style={{ color: diffColor }}>
                    {stageDiff} · {stagePadCount} ô tháp
                  </span>
                  <span data-version-badge="beta 0.1" className="lobby-badge-dark">
                    beta 0.1
                  </span>
                </div>
              </div>
            </div>

            {/* Lit Stone & Oak Squad Showcase Pedestal with Individual Rarity Alcoves */}
            <div className="lobby-pedestal">
              <span className="lobby-rivet lobby-rivet-tl" aria-hidden="true" />
              <span className="lobby-rivet lobby-rivet-tr" aria-hidden="true" />
              <span className="lobby-rivet lobby-rivet-bl" aria-hidden="true" />
              <span className="lobby-rivet lobby-rivet-br" aria-hidden="true" />

              <div className="lobby-slots-row">
                {meta.equippedSquad.map((tid) => {
                  const def = TOWER_DEFS[tid];
                  const eqRarity = meta.equippedRarity[tid] ?? 'uncommon';
                  const rarityDef = TOWER_RARITIES[eqRarity];
                  const src = squadFrameUrls[tid] ?? '';
                  return (
                    <div
                      key={tid}
                      className="lobby-tower-alcove"
                      style={{
                        borderColor: rarityDef.borderColor,
                        boxShadow: `inset 0 1px 0 rgba(255,244,214,0.22), inset 0 -3px 0 ${rarityDef.borderColor}44`,
                      }}
                    >
                      {src ? (
                        <img
                          src={src}
                          alt={def.name}
                          draggable={false}
                          className="lobby-sprite-tower"
                          style={{
                            imageRendering: 'pixelated',
                            width: squadCount >= 5 ? 58 : undefined,
                            height: squadCount >= 5 ? 58 : undefined,
                          }}
                        />
                      ) : null}
                      <span
                        className="lobby-rarity-tag"
                        style={{
                          borderColor: rarityDef.borderColor,
                          color: rarityDef.borderColor,
                        }}
                      >
                        {rarityDef.shortLabel}
                      </span>
                      <span className="lobby-slot-name">{def.shortName}</span>
                    </div>
                  );
                })}

                <button
                  type="button"
                  onClick={() => {
                    playHudClickSound(meta.settings.soundEnabled, 'soft');
                    setActiveLobbyModal('hero');
                  }}
                  className="lobby-hero-alcove"
                >
                  <span className="lobby-lv-badge">Lv.{equippedHeroProg.level}</span>
                  {heroThumbUrl ? (
                    <img
                      src={heroThumbUrl}
                      alt={HERO_DEFS[meta.equippedHeroId].name}
                      draggable={false}
                      className="lobby-sprite-hero"
                      style={{ imageRendering: 'pixelated' }}
                    />
                  ) : null}
                  <div className="lobby-xp-track">
                    <div
                      className="lobby-xp-fill"
                      style={{ width: `${equippedHeroXpPct}%` }}
                    />
                  </div>
                  <span className="lobby-hero-name">
                    {HERO_DEFS[meta.equippedHeroId].shortName}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Right/Bottom Column: Forged 3D Action Hub */}
          <div className="lobby-col-right">
            <div className="lobby-cta-row">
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
                className="btn-royal-emerald lobby-cta-play lobby-cta-play-inner"
              >
                {showKeyBadges ? (
                  <span className="tv-key" style={{ position: 'absolute', top: 4, left: 4 }}>1</span>
                ) : null}
                <span className="lobby-cta-icon-box">
                  <PixelPlay className="lobby-svg-16" color="#fffdf0" />
                </span>
                <span className="lobby-cta-text-col">
                  <span className="lobby-cta-title">
                    {activeLobbyStage < highestUnlocked
                      ? `Chơi · Màn ${activeLobbyStage}`
                      : `Bắt đầu · Màn ${activeLobbyStage}`}
                  </span>
                  <span className="lobby-cta-sub">
                    {stageDiff} · {stagePadCount} ô tháp
                  </span>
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
                className="btn-royal-ruby lobby-cta-endless lobby-cta-endless-inner"
              >
                {showKeyBadges ? (
                  <span className="tv-key" style={{ position: 'absolute', top: 4, left: 4 }}>2</span>
                ) : null}
                <span className="lobby-cta-endless-title">Vô tận</span>
                <span className="lobby-cta-endless-sub">
                  {endlessBestWave > 0 ? `Kỷ lục: Đ${endlessBestWave}` : 'Bùa lợi'}
                </span>
              </button>
            </div>

            <div className="lobby-hub-row">
              <div className="lobby-hub-cell">
                <button
                  type="button"
                  data-lobby-btn="hero"
                  onClick={() => {
                    playHudClickSound(meta.settings.soundEnabled, 'soft');
                    setActiveLobbyModal('hero');
                  }}
                  className="btn-royal-gold lobby-hub-tile"
                >
                  {showKeyBadges ? (
                    <span className="tv-key" style={{ position: 'absolute', top: 2, left: 2 }}>3</span>
                  ) : null}
                  <span className="lobby-hub-icon">
                    <PixelSword className="lobby-svg-18" />
                  </span>
                  <span className="lobby-hub-label">Hero</span>
                  {hasAffordableHeroUpgrade ? (
                    <span
                      aria-hidden="true"
                      className="lobby-badge-dot"
                      style={{ backgroundColor: '#4ade80' }}
                    />
                  ) : null}
                </button>
              </div>

              <div className="lobby-hub-cell">
                <button
                  type="button"
                  data-lobby-btn="squad"
                  onClick={() => {
                    playHudClickSound(meta.settings.soundEnabled, 'soft');
                    setActiveLobbyModal('squad');
                  }}
                  className="btn-royal-sapphire lobby-hub-tile"
                >
                  {showKeyBadges ? (
                    <span className="tv-key" style={{ position: 'absolute', top: 3, left: 3 }}>4</span>
                  ) : null}
                  <span className="lobby-hub-icon">
                    <PixelGroup className="lobby-svg-18" color="#fffdf5" />
                  </span>
                  <span className="lobby-hub-label">Lập nhóm</span>
                </button>
              </div>

              <div className="lobby-hub-cell">
                <button
                  type="button"
                  data-lobby-btn="upgrade"
                  onClick={() => {
                    playHudClickSound(meta.settings.soundEnabled, 'soft');
                    setActiveLobbyModal('upgrade');
                  }}
                  className="btn-royal-emerald lobby-hub-tile"
                >
                  {showKeyBadges ? (
                    <span className="tv-key" style={{ position: 'absolute', top: 3, left: 3 }}>5</span>
                  ) : null}
                  <span className="lobby-hub-icon">
                    <PixelArrowUp className="lobby-svg-18" color="#fffdf5" />
                  </span>
                  <span className="lobby-hub-label">Nâng cấp</span>
                  {hasAffordableUpgrade ? (
                    <span
                      aria-hidden="true"
                      className="lobby-badge-dot"
                      style={{ backgroundColor: '#ffe066' }}
                    />
                  ) : null}
                </button>
              </div>

              <div className="lobby-hub-cell">
                <button
                  type="button"
                  data-lobby-btn="summon"
                  onClick={() => {
                    playHudClickSound(meta.settings.soundEnabled, 'soft');
                    setActiveLobbyModal('summon');
                  }}
                  className="btn-royal-amethyst lobby-hub-tile"
                >
                  {showKeyBadges ? (
                    <span className="tv-key" style={{ position: 'absolute', top: 3, left: 3 }}>6</span>
                  ) : null}
                  <span className="lobby-hub-icon">
                    <PixelCard className="lobby-svg-18" color="#fffdf5" />
                  </span>
                  <span className="lobby-hub-label">Rút thẻ</span>
                </button>
              </div>

              <div className="lobby-hub-cell">
                <button
                  type="button"
                  data-lobby-btn="quests"
                  onClick={() => {
                    playHudClickSound(meta.settings.soundEnabled, 'soft');
                    setActiveLobbyModal('quests');
                  }}
                  className="btn-royal-parchment lobby-hub-tile"
                >
                  {showKeyBadges ? (
                    <span className="tv-key" style={{ position: 'absolute', top: 3, left: 3 }}>7</span>
                  ) : null}
                  <span className="lobby-hub-icon">
                    <PixelScroll className="lobby-svg-18" />
                  </span>
                  <span className="lobby-hub-label">Nhiệm vụ</span>
                  {claimableQuestsCount > 0 ? (
                    <span
                      aria-label={`${claimableQuestsCount} nhiệm vụ chờ nhận`}
                      className="lobby-badge-dot"
                      style={{ backgroundColor: '#4ade80' }}
                    />
                  ) : null}
                </button>
              </div>

              <div className="lobby-hub-cell">
                <button
                  type="button"
                  data-lobby-btn="settings"
                  onClick={() => {
                    playHudClickSound(meta.settings.soundEnabled, 'soft');
                    setActiveLobbyModal('settings');
                  }}
                  className="btn-royal-iron lobby-hub-tile"
                >
                  {showKeyBadges ? (
                    <span className="tv-key" style={{ position: 'absolute', top: 3, left: 3 }}>8</span>
                  ) : null}
                  <span className="lobby-hub-icon">
                    <PixelGear className="lobby-svg-18" color="#fff9e8" />
                  </span>
                  <span className="lobby-hub-label">Cài đặt</span>
                </button>
              </div>
            </div>

            {showKeyBadges ? (
              <div className="pixel-panel-dark lobby-tv-hint">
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

