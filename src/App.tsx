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
import { getCelLobbyBackdropUrl } from './game/celTerrainBaker';
import { renderSunFalconConceptSheet } from './game/legendarySunFalconTower';
import { renderArcherLineupSheet } from './game/archerLineupPixel';
import { renderCelShadedTowerDemo, type CelTowerPose } from './game/celShadedTowerDemo';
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
import { ChapterMapScreen } from './components/ChapterMapScreen';
import { StagePreviewScreen } from './components/StagePreviewScreen';

type AppView = 'lobby' | 'chapter-map' | 'stage-preview' | 'concept-sheet' | 'archer-lineup' | 'cel-tower';

const UPGRADE_BRANCHES: readonly MetaUpgradeBranch[] = [...ALL_TOWER_IDS, 'economy'];

function getInitialUrlParams(): {
  autostart: boolean;
  stageOverride: number | null;
  conceptSheet: boolean;
  archerLineup: boolean;
  celTower: boolean;
} {
  if (typeof window === 'undefined') {
    return { autostart: false, stageOverride: null, conceptSheet: false, archerLineup: false, celTower: false };
  }
  const params = new URLSearchParams(window.location.search);
  const autostart = params.get('autostart') === '1';
  const conceptParam = params.get('concept');
  const conceptSheet = conceptParam === 'sun-falcon';
  const archerLineup = conceptParam === 'archer-lineup';
  const celTower = conceptParam === 'cel-tower';
  const rawStage = Number(params.get('stage'));
  const stars = loadStageStars();
  const highest = getHighestUnlockedStage(stars);
  const stageOverride =
    Number.isInteger(rawStage) && rawStage >= 1 && rawStage <= TOTAL_STAGES
      ? Math.min(rawStage, highest)
      : null;
  return { autostart, stageOverride, conceptSheet, archerLineup, celTower };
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
    urlInit.celTower
      ? 'cel-tower'
      : urlInit.archerLineup
        ? 'archer-lineup'
        : urlInit.conceptSheet
          ? 'concept-sheet'
          : urlInit.autostart
            ? 'stage-preview'
            : 'lobby',
  );
  const conceptCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lineupCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const celTowerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [celPose, setCelPose] = useState<CelTowerPose>('attack');
  const [celInkOnly, setCelInkOnly] = useState<boolean>(false);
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

  const lobbyBackdropUrl = useMemo(() => getCelLobbyBackdropUrl(), []);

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
          setView('chapter-map');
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
        setView('chapter-map');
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

  useEffect(() => {
    if (view !== 'cel-tower' || !celTowerCanvasRef.current) return;
    const canvas = celTowerCanvasRef.current;
    const t0 = performance.now();
    renderCelShadedTowerDemo(canvas, {
      pose: celPose,
      timeSec: 0,
      inkOnly: celInkOnly,
    });
    let rafId = 0;
    let lastDraw = 0;
    const tick = (now: number) => {
      if (now - lastDraw >= 55) {
        lastDraw = now;
        renderCelShadedTowerDemo(canvas, {
          pose: celPose,
          timeSec: (now - t0) / 1000,
          inkOnly: celInkOnly,
        });
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [view, celPose, celInkOnly]);

  if (view === 'cel-tower') {
    return (
      <div className="flex min-h-screen w-screen flex-col items-center justify-center bg-[#D7D1C1] px-3 py-4 text-[#251812]">
        <div className="flex w-full max-w-[740px] flex-col items-center">
          <div className="mb-2.5 text-center">
            <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#694832]">
              2D Cel-Shading · Kingdom Rush / Gold TD Style
            </div>
            <h1 className="mt-0.5 text-xl font-black tracking-tight text-[#241610] sm:text-2xl">
              Tháp Canh Rừng Xanh · Vẽ Tay 3 Lớp Bóng
            </h1>
          </div>

          <div className="relative w-full max-w-[680px] overflow-hidden border-[3px] border-[#1C100D] bg-[#EFEADF] shadow-[0_10px_28px_rgba(32,20,14,0.22)]">
            <canvas
              ref={celTowerCanvasRef}
              width={900}
              height={900}
              data-testid="cel-tower-canvas"
              className="block aspect-square w-full"
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setCelPose((p) => (p === 'attack' ? 'idle' : 'attack'))}
              className="cursor-pointer border-2 border-[#1C100D] bg-[#339D65] px-4 py-2 text-xs font-extrabold text-white shadow-[0_3px_0_#1C100D] active:translate-y-[1px]"
            >
              {celPose === 'attack' ? 'Tư thế: Bắn tên (đổi Đứng canh)' : 'Tư thế: Đứng canh (đổi Bắn tên)'}
            </button>
            <button
              type="button"
              onClick={() => setCelInkOnly((v) => !v)}
              className="cursor-pointer border-2 border-[#1C100D] bg-[#E8D5A7] px-4 py-2 text-xs font-extrabold text-[#241610] shadow-[0_3px_0_#1C100D] active:translate-y-[1px]"
            >
              {celInkOnly ? 'Xem đủ màu 3 lớp' : 'Soi nét vẽ tay'}
            </button>
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined') {
                  const u = new URL(window.location.href);
                  u.searchParams.delete('concept');
                  window.history.replaceState({}, '', u.toString());
                }
                setView('lobby');
              }}
              className="cursor-pointer border-2 border-[#1C100D] bg-[#362822] px-4 py-2 text-xs font-extrabold text-[#FFE694] shadow-[0_3px_0_#1C100D] active:translate-y-[1px]"
            >
              Vào game
            </button>
          </div>
        </div>
      </div>
    );
  }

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

  if (view === 'chapter-map') {
    return (
      <ChapterMapScreen
        selectedStage={selectedStage}
        highestUnlocked={highestUnlocked}
        onSelectStage={(nextStage) => setSelectedStage(nextStage)}
        onOpenStagePreview={(stageNum) => {
          const safeNext = Math.max(1, Math.min(highestUnlocked, stageNum));
          setIsEndless(false);
          setSelectedStage(safeNext);
          setView('stage-preview');
        }}
        onBackToLobby={() => {
          setStarTick((t) => t + 1);
          setView('lobby');
        }}
      />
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
          setView('chapter-map');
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

  const sunMotes = [
    { left: '7%', size: 6, dur: '12s', delay: '0s' },
    { left: '16%', size: 4, dur: '15s', delay: '-4s' },
    { left: '25%', size: 7, dur: '13s', delay: '-2s' },
    { left: '36%', size: 4, dur: '16s', delay: '-7s' },
    { left: '47%', size: 6, dur: '11s', delay: '-1s' },
    { left: '59%', size: 5, dur: '14s', delay: '-6s' },
    { left: '70%', size: 7, dur: '12.5s', delay: '-3s' },
    { left: '80%', size: 4, dur: '15.5s', delay: '-8s' },
    { left: '89%', size: 6, dur: '13.5s', delay: '-5s' },
    { left: '95%', size: 5, dur: '17s', delay: '-2.5s' },
  ];

  // Arrange hero centerpiece with flanking towers (e.g. [T1, T2, HERO, T3] or symmetric split)
  const leftTowers = meta.equippedSquad.slice(0, Math.ceil(meta.equippedSquad.length / 2));
  const rightTowers = meta.equippedSquad.slice(Math.ceil(meta.equippedSquad.length / 2));

  const renderTowerPedestal = (tid: TowerTypeId) => {
    const def = TOWER_DEFS[tid];
    const eqRarity = meta.equippedRarity[tid] ?? 'uncommon';
    const rarityDef = TOWER_RARITIES[eqRarity];
    const src = squadFrameUrls[tid] ?? '';
    return (
      <button
        key={tid}
        type="button"
        onClick={() => {
          playHudClickSound(meta.settings.soundEnabled, 'soft');
          setActiveLobbyModal('squad');
        }}
        aria-label={`Đổi đội hình tháp ${def.name}`}
        className={`studio-tower-pedestal ${squadCount >= 5 ? 'studio-tower-pedestal-compact' : ''}`}
        style={{
          ['--rarity-col' as string]: rarityDef.borderColor,
        }}
      >
        <span className="studio-pedestal-arch" aria-hidden="true" />
        <span
          className="studio-pedestal-glow"
          aria-hidden="true"
          style={{
            background: `radial-gradient(ellipse at 50% 62%, ${rarityDef.borderColor}44 0%, transparent 72%)`,
          }}
        />
        {src ? (
          <img
            src={src}
            alt={def.name}
            draggable={false}
            className="studio-tower-sprite"
          />
        ) : null}
        <span className="studio-tower-dais" aria-hidden="true" />
        <span className="studio-tower-meta">
          <span
            className="studio-rarity-chip"
            style={{
              borderColor: rarityDef.borderColor,
              color: rarityDef.borderColor,
            }}
          >
            {rarityDef.shortLabel}
          </span>
          <span className="studio-tower-name">{def.shortName}</span>
        </span>
      </button>
    );
  };

  return (
    <main
      className="screen-lock studio-lobby-root select-none"
      style={{ backgroundColor: '#1f2b3d' }}
    >
      {/* Full-bleed pure-code 2D cel-shaded fantasy citadel backdrop */}
      <div
        aria-hidden="true"
        className="lobby-bg"
        style={{
          backgroundImage: lobbyBackdropUrl ? `url("${lobbyBackdropUrl}")` : undefined,
        }}
      />
      <div aria-hidden="true" className="studio-lobby-atmosphere" />
      {/* Drifting pure-SVG clouds & gentle sweeping sunbeams (GPU-only) */}
      <div aria-hidden="true" className="studio-lobby-clouds">
        <svg viewBox="0 0 220 82" className="studio-cloud studio-cloud-a">
          <path
            d="M36 68 Q18 68 18 51 Q18 35 37 35 Q45 14 74 16 Q98 4 128 19 Q158 14 172 34 Q198 34 198 52 Q198 68 176 68 Z"
            fill="#FFFDF5"
            fillOpacity="0.62"
          />
          <path
            d="M34 66 Q18 66 20 56 L196 56 Q198 66 178 66 Z"
            fill="#F4D7B0"
            fillOpacity="0.34"
          />
        </svg>
        <svg viewBox="0 0 180 68" className="studio-cloud studio-cloud-b">
          <path
            d="M28 56 Q14 56 14 42 Q14 30 30 30 Q40 12 66 14 Q90 4 116 17 Q142 15 152 32 Q168 32 168 45 Q168 56 150 56 Z"
            fill="#FFFBF0"
            fillOpacity="0.52"
          />
        </svg>
      </div>
      <div aria-hidden="true" className="studio-lobby-sunrays" />
      <div aria-hidden="true" className="lobby-snow-layer">
        {sunMotes.map((f, idx) => (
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
        {[
          { left: '11%', dur: '16s', delay: '-2s', hue: '#8CE06C' },
          { left: '31%', dur: '19s', delay: '-8s', hue: '#FFE06E' },
          { left: '66%', dur: '17s', delay: '-5s', hue: '#9BE87A' },
          { left: '84%', dur: '20s', delay: '-11s', hue: '#FFD36E' },
        ].map((lf, idx) => (
          <span
            key={`leaf-${idx}`}
            className="studio-lobby-leaf"
            style={{
              left: lf.left,
              backgroundColor: lf.hue,
              animationDuration: lf.dur,
              animationDelay: lf.delay,
            }}
          />
        ))}
      </div>

      {/* Floating Corner HUD Clusters (no flat web header bar!) */}
      <header className="studio-hud-top">
        {/* Top-Left: Commander Profile Banner + Glossy Resource Counters */}
        <div className="studio-hud-left">
          <button
            type="button"
            onClick={() => {
              playHudClickSound(meta.settings.soundEnabled, 'soft');
              setActiveLobbyModal('hero');
            }}
            aria-label="Hồ sơ Anh Hùng"
            className="studio-profile-pill"
          >
            <span className="studio-avatar-frame">
              {heroThumbUrl ? (
                <img
                  src={heroThumbUrl}
                  alt={HERO_DEFS[meta.equippedHeroId].name}
                  draggable={false}
                  className="studio-avatar-img"
                />
              ) : null}
              <span className="studio-avatar-lv">Lv.{equippedHeroProg.level}</span>
            </span>
            <span className="studio-profile-text">
              <span className="studio-profile-rank">TƯỚNG QUÂN</span>
              <span className="studio-profile-name">{HERO_DEFS[meta.equippedHeroId].shortName}</span>
            </span>
          </button>

          <div className="studio-res-group">
            <div className="studio-res-pill studio-res-gold">
              <PixelCoin className="studio-res-ico" />
              <span className="tabular-nums" data-lobby-gold={meta.gold}>{meta.gold}</span>
            </div>
            <div className="studio-res-pill studio-res-gem">
              <PixelGem className="studio-res-ico" />
              <span className="tabular-nums" data-lobby-gems={meta.gems}>{meta.gems}</span>
            </div>
            <div className="studio-res-pill studio-res-star">
              <PixelStar className="studio-res-ico" />
              <span className="tabular-nums">
                {totalStars}/{TOTAL_STAGES * 3}
              </span>
            </div>
          </div>
        </div>

        {/* Top-Right: Campaign Stage Medallion + Round Floating Utility Icons */}
        <div className="studio-hud-right">
          <div className="studio-stage-medallion">
            {highestUnlocked > 1 ? (
              <button
                type="button"
                aria-label="Chọn màn trước"
                disabled={activeLobbyStage <= 1}
                onClick={() => {
                  playHudClickSound(meta.settings.soundEnabled, 'soft');
                  setSelectedStage((s) => Math.max(1, s - 1));
                }}
                className="studio-stage-arrow"
              >
                <PixelChevronLeft className="lobby-svg-14" color="#ffe9a6" />
              </button>
            ) : null}
            <button
              type="button"
              data-open-campaign-map="true"
              aria-label="Mở bản đồ hành trình 50 màn"
              onClick={() => {
                playHudClickSound(meta.settings.soundEnabled, 'soft');
                setView('chapter-map');
              }}
              className="studio-stage-medallion-core studio-stage-map-btn"
            >
              <span className="studio-stage-medallion-title tabular-nums">
                <svg viewBox="0 0 24 24" className="studio-stage-map-ico" aria-hidden="true">
                  <path
                    d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5V6.5z"
                    fill="#ffe078"
                    stroke="#28160c"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <path d="M9 4v13.5M15 6.5V20" stroke="#7d4a14" strokeWidth="1.7" />
                </svg>
                MÀN {activeLobbyStage}/{TOTAL_STAGES}
              </span>
              <span className="studio-stage-medallion-sub" style={{ color: diffColor }}>
                {stageDiff} · {stagePadCount} ô · Bản đồ
              </span>
            </button>
            {highestUnlocked > 1 ? (
              <button
                type="button"
                aria-label="Chọn màn sau"
                disabled={activeLobbyStage >= highestUnlocked}
                onClick={() => {
                  playHudClickSound(meta.settings.soundEnabled, 'soft');
                  setSelectedStage((s) => Math.min(highestUnlocked, s + 1));
                }}
                className="studio-stage-arrow"
              >
                <PixelChevronRight className="lobby-svg-14" color="#ffe9a6" />
              </button>
            ) : null}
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
            className={`studio-round-btn ${meta.settings.musicEnabled ? 'studio-round-btn-on' : ''}`}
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
            className={`studio-round-btn studio-round-btn-tv ${showKeyBadges ? 'studio-round-btn-gold' : ''}`}
          >
            <span>{showKeyBadges ? 'TV:ON' : 'TV'}</span>
          </button>
        </div>
      </header>

      {/* Open-Air Grand Studio Lobby Arena */}
      <div className="studio-arena">
        {/* Iconic Floating Royal Emblem Logo (pure-code SVG + bold outlined gold lettering) */}
        <div className="studio-emblem-wrap">
          <svg
            viewBox="0 0 680 128"
            className="studio-emblem-svg"
            role="img"
            aria-label="Thủ Thành Hoàng Gia"
          >
            <defs>
              <linearGradient id="logoGoldGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFDE0" />
                <stop offset="42%" stopColor="#FFD954" />
                <stop offset="85%" stopColor="#E39214" />
                <stop offset="100%" stopColor="#AD5B06" />
              </linearGradient>
              <linearGradient id="ribbonCrimson" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#EB4946" />
                <stop offset="55%" stopColor="#B81F28" />
                <stop offset="100%" stopColor="#6E1019" />
              </linearGradient>
              <linearGradient id="shieldBrass" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFF8C4" />
                <stop offset="50%" stopColor="#F0B126" />
                <stop offset="100%" stopColor="#99580A" />
              </linearGradient>
              <filter id="logoDrop" x="-10%" y="-15%" width="120%" height="145%">
                <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#140b08" floodOpacity="0.62" />
              </filter>
            </defs>

            <g filter="url(#logoDrop)">
              {/* Crossed Golden Sword Hilts peeking behind central crown */}
              <g stroke="#24130C" strokeWidth="4" strokeLinejoin="round">
                <path d="M292 6 L310 24 L302 32 L284 14 Z" fill="url(#shieldBrass)" />
                <path d="M388 6 L370 24 L378 32 L396 14 Z" fill="url(#shieldBrass)" />
              </g>

              {/* Royal Crown Crest Centerpiece */}
              <path
                d="M300 44 L294 18 L320 31 L340 8 L360 31 L386 18 L380 44 Z"
                fill="url(#shieldBrass)"
                stroke="#24130C"
                strokeWidth="4.5"
                strokeLinejoin="round"
              />
              <circle cx="294" cy="18" r="5" fill="#FFF7B5" stroke="#24130C" strokeWidth="3" />
              <circle cx="340" cy="8" r="6" fill="#FFF7B5" stroke="#24130C" strokeWidth="3" />
              <circle cx="386" cy="18" r="5" fill="#FFF7B5" stroke="#24130C" strokeWidth="3" />
              <circle cx="340" cy="30" r="6.5" fill="#E82E35" stroke="#24130C" strokeWidth="2.8" />
              <circle cx="338" cy="28" r="2.2" fill="#FFD1C7" />

              {/* Left & Right Swallow-Tail Crimson Ribbon Banners */}
              <path
                d="M18 58 L92 48 L92 104 L18 112 L42 84 Z"
                fill="url(#ribbonCrimson)"
                stroke="#24130C"
                strokeWidth="4.5"
                strokeLinejoin="round"
              />
              <path
                d="M662 58 L588 48 L588 104 L662 112 L638 84 Z"
                fill="url(#ribbonCrimson)"
                stroke="#24130C"
                strokeWidth="4.5"
                strokeLinejoin="round"
              />
              <path d="M92 48 L112 62 L92 104 Z" fill="#4D0A12" stroke="#24130C" strokeWidth="3.5" />
              <path d="M588 48 L568 62 L588 104 Z" fill="#4D0A12" stroke="#24130C" strokeWidth="3.5" />

              {/* Swept Main Arched Banner Plaque */}
              <path
                d="M66 46 Q340 20 614 46 L602 104 Q340 124 78 104 Z"
                fill="url(#ribbonCrimson)"
                stroke="#24130C"
                strokeWidth="5.5"
                strokeLinejoin="round"
              />
              {/* Inner Gold Piping */}
              <path
                d="M78 55 Q340 31 602 55 L592 96 Q340 114 88 96 Z"
                fill="none"
                stroke="#FFD95E"
                strokeWidth="3.2"
                strokeLinejoin="round"
                opacity="0.92"
              />
              {/* Corner brass rivets */}
              <circle cx="90" cy="60" r="4" fill="#FFE885" stroke="#24130C" strokeWidth="2.2" />
              <circle cx="590" cy="60" r="4" fill="#FFE885" stroke="#24130C" strokeWidth="2.2" />
              <circle cx="96" cy="92" r="4" fill="#FFE885" stroke="#24130C" strokeWidth="2.2" />
              <circle cx="584" cy="92" r="4" fill="#FFE885" stroke="#24130C" strokeWidth="2.2" />

              {/* Crisp Bold Outlined Title Text */}
              <text
                x="340"
                y="84"
                textAnchor="middle"
                fontFamily="'Baloo 2', 'Be Vietnam Pro', system-ui, sans-serif"
                fontSize="38"
                fontWeight="800"
                letterSpacing="1"
                stroke="#211009"
                strokeWidth="10"
                strokeLinejoin="round"
                paintOrder="stroke fill"
                fill="url(#logoGoldGrad)"
              >
                THỦ THÀNH HOÀNG GIA
              </text>
            </g>
          </svg>
          {/* Accessible semantic H1 hidden visually because SVG renders the sculpted title */}
          <h1 className="sr-only">THỦ THÀNH HOÀNG GIA</h1>

          <div className="studio-chapter-ribbon">
            <span className="studio-chapter-tag">{chapter.name}</span>
            <span className="studio-chapter-sep" aria-hidden="true">◆</span>
            <span data-version-badge="beta 0.1" className="studio-version-tag">
              beta 0.1
            </span>
          </div>
        </div>

        {/* Open-Air Heroic Living Showcase: Radiant Hero Centerpiece + Flanking Arched Tower Alcoves */}
        <section className="studio-showcase" aria-label="Đội hình ra trận">
          <div className="studio-showcase-side studio-showcase-left">
            {leftTowers.map((tid) => renderTowerPedestal(tid))}
          </div>

          <button
            type="button"
            onClick={() => {
              playHudClickSound(meta.settings.soundEnabled, 'soft');
              setActiveLobbyModal('hero');
            }}
            aria-label={`Xem và nâng cấp ${HERO_DEFS[meta.equippedHeroId].name}`}
            className="studio-hero-spotlight"
          >
            <span className="studio-hero-beam" aria-hidden="true" />
            <span className="studio-hero-aura" aria-hidden="true" />
            {heroThumbUrl ? (
              <img
                src={heroThumbUrl}
                alt={HERO_DEFS[meta.equippedHeroId].name}
                draggable={false}
                className="studio-hero-sprite"
              />
            ) : null}
            <span className="studio-hero-dais" aria-hidden="true" />
            <span className="studio-hero-plate">
              <span className="studio-hero-lv">Lv.{equippedHeroProg.level}</span>
              <span className="studio-hero-name">{HERO_DEFS[meta.equippedHeroId].shortName}</span>
            </span>
            <span className="studio-hero-xp-wrap">
              <span className="studio-hero-xp-bar" style={{ width: `${equippedHeroXpPct}%` }} />
            </span>
          </button>

          <div className="studio-showcase-side studio-showcase-right">
            {rightTowers.map((tid) => renderTowerPedestal(tid))}
            {rightTowers.length < leftTowers.length ? (
              <button
                type="button"
                onClick={() => {
                  playHudClickSound(meta.settings.soundEnabled, 'soft');
                  setActiveLobbyModal('squad');
                }}
                aria-label="Mở Lập nhóm để thêm tháp"
                className={`studio-tower-pedestal studio-tower-pedestal-empty ${squadCount >= 5 ? 'studio-tower-pedestal-compact' : ''}`}
              >
                <span className="studio-pedestal-arch studio-pedestal-arch-empty" aria-hidden="true">
                  <span className="studio-empty-plus">+</span>
                </span>
                <span className="studio-tower-dais studio-tower-dais-empty" aria-hidden="true" />
                <span className="studio-tower-meta">
                  <span className="studio-tower-name studio-tower-name-empty">Thêm tháp</span>
                </span>
              </button>
            ) : null}
          </div>
        </section>

        {/* Primary Battle Launch Cluster floating cleanly above the bottom dock */}
        <div className="studio-battle-row">
          <button
            type="button"
            data-start="true"
            onClick={() => {
              unlockAudio();
              playHudClickSound(meta.settings.soundEnabled, 'shield');
              setIsEndless(false);
              setSelectedStage(activeLobbyStage);
              setView('chapter-map');
            }}
            className="btn-royal-emerald studio-cta-battle"
          >
            <span className="studio-cta-sheen" aria-hidden="true" />
            {showKeyBadges ? (
              <span className="tv-key" style={{ position: 'absolute', top: 5, left: 5 }}>1</span>
            ) : null}
            <span className="studio-cta-shield">
              <PixelPlay className="studio-cta-play-ico" color="#fffdf0" />
            </span>
            <span className="lobby-cta-text-col">
              <span className="studio-cta-main">
                BẮT ĐẦU · BẢN ĐỒ
              </span>
              <span className="studio-cta-sub">
                {`50 màn · ${chapter.name} · Màn ${activeLobbyStage}`}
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
            className="btn-royal-ruby studio-cta-endless"
          >
            {showKeyBadges ? (
              <span className="tv-key" style={{ position: 'absolute', top: 5, left: 5 }}>2</span>
            ) : null}
            <span className="studio-cta-endless-main">VÔ TẬN</span>
            <span className="studio-cta-endless-sub">
              {endlessBestWave > 0 ? `Kỷ lục Đ${endlessBestWave}` : 'Thử thách bùa lợi'}
            </span>
          </button>
        </div>

        {showKeyBadges ? (
          <div className="pixel-panel-dark lobby-tv-hint">
            Phím số TV: [1–8] Chọn mục · [9] Đổi màn · [0] Ẩn/Hiện số
          </div>
        ) : null}
      </div>

      {/* Unified Forged-Walnut & Hammered-Brass Studio Bottom Navigation Dock */}
      <nav className="studio-bottom-dock" aria-label="Menu sảnh chính">
        <div className="studio-dock-inner">
          <button
            type="button"
            data-lobby-btn="hero"
            onClick={() => {
              playHudClickSound(meta.settings.soundEnabled, 'soft');
              setActiveLobbyModal('hero');
            }}
            className="studio-dock-tab studio-dock-tab-hero"
          >
            {showKeyBadges ? <span className="tv-key studio-dock-key">3</span> : null}
            <span className="studio-dock-ico">
              <PixelSword className="lobby-svg-18" />
            </span>
            <span className="studio-dock-lbl">Hero</span>
            {hasAffordableHeroUpgrade ? (
              <span aria-hidden="true" className="studio-dock-dot studio-dock-dot-green" />
            ) : null}
          </button>

          <button
            type="button"
            data-lobby-btn="squad"
            onClick={() => {
              playHudClickSound(meta.settings.soundEnabled, 'soft');
              setActiveLobbyModal('squad');
            }}
            className="studio-dock-tab"
          >
            {showKeyBadges ? <span className="tv-key studio-dock-key">4</span> : null}
            <span className="studio-dock-ico">
              <PixelGroup className="lobby-svg-18" color="#f7e3b2" />
            </span>
            <span className="studio-dock-lbl">Lập nhóm</span>
          </button>

          <button
            type="button"
            data-lobby-btn="upgrade"
            onClick={() => {
              playHudClickSound(meta.settings.soundEnabled, 'soft');
              setActiveLobbyModal('upgrade');
            }}
            className="studio-dock-tab"
          >
            {showKeyBadges ? <span className="tv-key studio-dock-key">5</span> : null}
            <span className="studio-dock-ico">
              <PixelArrowUp className="lobby-svg-18" color="#8cf08f" />
            </span>
            <span className="studio-dock-lbl">Nâng cấp</span>
            {hasAffordableUpgrade ? (
              <span aria-hidden="true" className="studio-dock-dot studio-dock-dot-gold" />
            ) : null}
          </button>

          <button
            type="button"
            data-lobby-btn="summon"
            onClick={() => {
              playHudClickSound(meta.settings.soundEnabled, 'soft');
              setActiveLobbyModal('summon');
            }}
            className="studio-dock-tab"
          >
            {showKeyBadges ? <span className="tv-key studio-dock-key">6</span> : null}
            <span className="studio-dock-ico">
              <PixelCard className="lobby-svg-18" color="#dcb0ff" />
            </span>
            <span className="studio-dock-lbl">Rút thẻ</span>
          </button>

          <button
            type="button"
            data-lobby-btn="quests"
            onClick={() => {
              playHudClickSound(meta.settings.soundEnabled, 'soft');
              setActiveLobbyModal('quests');
            }}
            className="studio-dock-tab"
          >
            {showKeyBadges ? <span className="tv-key studio-dock-key">7</span> : null}
            <span className="studio-dock-ico">
              <PixelScroll className="lobby-svg-18" />
            </span>
            <span className="studio-dock-lbl">Nhiệm vụ</span>
            {claimableQuestsCount > 0 ? (
              <span
                aria-label={`${claimableQuestsCount} nhiệm vụ chờ nhận`}
                className="studio-dock-count"
              >
                {claimableQuestsCount}
              </span>
            ) : null}
          </button>

          <button
            type="button"
            data-lobby-btn="settings"
            onClick={() => {
              playHudClickSound(meta.settings.soundEnabled, 'soft');
              setActiveLobbyModal('settings');
            }}
            className="studio-dock-tab"
          >
            {showKeyBadges ? <span className="tv-key studio-dock-key">8</span> : null}
            <span className="studio-dock-ico">
              <PixelGear className="lobby-svg-18" color="#dfd0b8" />
            </span>
            <span className="studio-dock-lbl">Cài đặt</span>
          </button>
        </div>
      </nav>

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

