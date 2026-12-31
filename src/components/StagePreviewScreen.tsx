import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ENEMY_ARCHETYPES,
  WAVE_CALL_COOLDOWN_SEC,
  advanceWaveCooldown,
  computeVictoryStars,
  evaluateWaveCallStatus,
  flattenWaveSpawns,
  getEarlyCallBonus,
  getStageWavePlan,
  loadStageStars,
  saveStageStar,
  selectTowerTargets,
} from '../game/campaignWaves';
import { selectSingleProjectileHitTarget } from '../game/combatTargeting';
import { TOTAL_STAGES, getStageDifficulty } from '../game/chapterMapData';
import { prebakeModularStage } from '../game/modularMapBaker';
import {
  applyMetaToTowerStats,
  awardHeroMetaXp,
  computeEndlessGoldReward,
  computeStageGemReward,
  computeStageGoldReward,
  getEffectiveStartingGold,
  loadPlayerMeta,
  savePlayerMeta,
  updatePlayerSettings,
  type PlayerMetaState,
} from '../game/playerMetaStore';
import { getTowerMuzzleOffset } from '../game/pixelTowers';
import { getResolvedMapLayout } from '../game/realCampaignData';
import { measurePolyline, samplePolylineAt } from '../game/roadMotion';
import { TRIO_ARENA_H, TRIO_ARENA_W } from '../game/svgTrioEngine';
import {
  SPELL_DEFS,
  SPELL_ORDER,
  TARGET_MODE_LABELS,
  formatWavePreviewCompact,
  getSpellDamage,
  getWavePreviewSummary,
  isSpellReady,
  resolveArcherCrit,
  tickSpellCooldowns,
  type SpellId,
} from '../game/combatExtras';
import type { QuestEventKind } from '../game/questStore';
import {
  TREASURE_CHEST_DEFS,
  createTreasureChest,
  nextBattleSpeed,
  parseTvDigitKey,
} from '../game/battleBonus';
import {
  HERO_DEFS,
  awardHeroXp,
  createInitialHeroState,
  getHeroEffectiveDamage,
  getHeroLevelMult,
  getHeroMetaStatMult,
  stepHeroMovement,
} from '../game/heroSystem';
import { getHeroThumb128 } from '../game/canvasSpriteCache';
import {
  LEGENDARY_TOWER_SKILLS,
  computeEffectiveMovementSpeed,
  getLegendarySkillDef,
  hasLegendarySkill,
  resolveClusterTargets,
  resolveDeathRayDamage,
} from '../game/legendarySkills';
import {
  PERK_DEFS,
  buildEndlessWave,
  computeEndlessGemReward,
  computePerkModifiers,
  getEnemyShieldAmount,
  getEnemySkillTrait,
  getStageMutator,
  loadEndlessBestWave,
  resolveTowerCombo,
  rollPerkChoices,
  saveEndlessBestWave,
  type PerkId,
} from '../game/rogueliteSystem';
import {
  TOWER_BRANCH_DEFS,
  TOWER_BRANCH_OPTIONS,
  TOWER_DEFS,
  TOWER_RARITIES,
  buildTowerOnSlot,
  cycleTowerTargetMode,
  getSellRefund,
  getTowerBuildCost,
  getTowerStatsAtLevel,
  getUpgradeCost,
  sellTowerOnSlot,
  upgradeTowerOnSlot,
  type BuiltTower,
  type TowerBranchId,
  type TowerTypeId,
} from '../game/towerData';
import {
  playBattleSfx,
  playHudClickSound,
  syncBackgroundMusic,
  unlockAudio,
} from '../hud/soundFx';
import {
  BattlefieldCanvas,
  type BattleSimState,
  type LiveEnemy,
  type TowerAnimState,
} from './BattlefieldCanvas';
import {
  PixelArrowLeft,
  PixelArrowRain,
  PixelArrowUp,
  PixelBolt,
  PixelClose,
  PixelCoin,
  PixelCrown,
  PixelGem,
  PixelHeart,
  PixelMeteor,
  PixelPause,
  PixelPlay,
  PixelRefresh,
  PixelSnowflake,
  PixelStar,
  PixelSword,
  PixelTarget,
  PixelTrash,
  PixelVolumeOff,
  PixelVolumeOn,
} from './PixelIcons';
import { TowerUnit } from './TowerUnit';

type MatchOutcome = 'playing' | 'victory' | 'defeat';

interface StagePreviewScreenProps {
  stage: number;
  isEndless?: boolean;
  meta?: PlayerMetaState;
  onUpdateMeta?: (next: PlayerMetaState) => void;
  onRecordQuest?: (event: QuestEventKind, amount?: number) => void;
  onChangeStage: (nextStage: number) => void;
  onBackToMap: () => void;
}

const RANGE_THEMES: Record<
  TowerTypeId,
  { fill: string; ring: string; badgeBg: string; badgeText: string }
> = {
  archer: {
    fill: 'rgba(118, 214, 128, 0.22)',
    ring: '#d4f792',
    badgeBg: '#376b36',
    badgeText: '#f4ffd6',
  },
  cannon: {
    fill: 'rgba(245, 166, 66, 0.22)',
    ring: '#ffdf78',
    badgeBg: '#8c4b18',
    badgeText: '#fff5cc',
  },
  mage: {
    fill: 'rgba(82, 200, 247, 0.22)',
    ring: '#9cf0ff',
    badgeBg: '#1e5b8a',
    badgeText: '#e6fbff',
  },
};

export function StagePreviewScreen({
  stage,
  isEndless = false,
  meta: externalMeta,
  onUpdateMeta,
  onRecordQuest,
  onChangeStage,
  onBackToMap,
}: StagePreviewScreenProps) {
  const [localMeta, setLocalMeta] = useState<PlayerMetaState>(() => externalMeta ?? loadPlayerMeta());
  const meta = externalMeta ?? localMeta;
  const applyMetaUpdate = useCallback(
    (next: PlayerMetaState) => {
      if (onUpdateMeta) {
        onUpdateMeta(next);
      } else {
        setLocalMeta(next);
        savePlayerMeta(next);
      }
    },
    [onUpdateMeta],
  );

  const wavePlan = useMemo(() => getStageWavePlan(stage), [stage]);
  const layout = useMemo(() => getResolvedMapLayout(stage), [stage]);
  const activeBackdrop = layout.modular ? layout.modular.biome.backdropHex : layout.map.backdropHex;

  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number | null>(null);
  const [previewTypeId, setPreviewTypeId] = useState<TowerTypeId | null>(null);
  const [gold, setGold] = useState<number>(() =>
    getEffectiveStartingGold(wavePlan.startingGold, meta),
  );
  const [hp, setHp] = useState<number>(wavePlan.maxHp);
  const [towers, setTowers] = useState<Record<number, BuiltTower>>({});
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [speedMult, setSpeedMult] = useState<1 | 2 | 3>(() => meta.settings.defaultSpeed);
  const [currentWave, setCurrentWave] = useState<number>(0);
  const [waveCooldown, setWaveCooldown] = useState<number>(0);
  const [enemiesAlive, setEnemiesAlive] = useState<number>(0);
  const [queuePending, setQueuePending] = useState<number>(0);
  const [kills, setKills] = useState<number>(0);
  const [outcome, setOutcome] = useState<MatchOutcome>('playing');
  const [earnedStars, setEarnedStars] = useState<1 | 2 | 3>(3);
  const [earnedGems, setEarnedGems] = useState<number>(0);
  const [earnedGold, setEarnedGold] = useState<number>(0);
  const [earnedHeroXp, setEarnedHeroXp] = useState<number>(0);
  const [autoWaveCountdown, setAutoWaveCountdown] = useState<number | null>(null);
  const [heroMoveMode, setHeroMoveMode] = useState<boolean>(false);
  const [waveBanner, setWaveBanner] = useState<string | null>(null);
  const [spellCooldowns, setSpellCooldowns] = useState<Record<SpellId, number>>({
    arrowRain: 0,
    meteor: 0,
    freeze: 0,
  });
  const [activeSpellTargeting, setActiveSpellTargeting] = useState<SpellId | null>(null);
  const [activeBossBar, setActiveBossBar] = useState<{
    name: string;
    hp: number;
    maxHp: number;
  } | null>(null);
  const [activePerks, setActivePerks] = useState<PerkId[]>([]);
  const [perkChoices, setPerkChoices] = useState<PerkId[] | null>(null);
  const [endlessBest, setEndlessBest] = useState<number>(() => loadEndlessBestWave());
  const [streakCount, setStreakCount] = useState<number>(0);
  const [maxStreak, setMaxStreak] = useState<number>(0);
  const [furyDisplay, setFuryDisplay] = useState<number>(0);
  const [heroLevelDisplay, setHeroLevelDisplay] = useState<number>(1);
  const [heroSkillCdDisplay, setHeroSkillCdDisplay] = useState<number>(0);
  const [heroIsDeadDisplay, setHeroIsDeadDisplay] = useState<boolean>(false);
  const streakCountRef = useRef<number>(0);
  const maxStreakRef = useRef<number>(0);
  const streakTimerRef = useRef<number>(0);
  const furyTimerRef = useRef<number>(0);
  const lastFuryDisplayRef = useRef<number>(0);
  const chestSpawnTimerRef = useRef<number>(20);
  const lastStreakDisplayRef = useRef<number>(0);
  const lastHeroCdDisplayRef = useRef<string>('0:0:1');
  const heroMetaXpRef = useRef<number>(0);
  const waveElapsedRef = useRef<number>(0);
  const waveClearTimerRef = useRef<number>(0);
  const lastAutoWaveDispRef = useRef<number | null>(null);
  const callNextWaveFnRef = useRef<() => void>(() => {});
  const draftShownWaveRef = useRef<number>(0);
  const activePerksRef = useRef<PerkId[]>(activePerks);
  activePerksRef.current = activePerks;
  const perkDraftOpenRef = useRef<boolean>(false);
  perkDraftOpenRef.current = perkChoices !== null;
  const isEndlessRef = useRef<boolean>(isEndless);
  isEndlessRef.current = isEndless;
  const mutator = useMemo(
    () => getStageMutator(stage, isEndless, Math.max(1, currentWave || 1)),
    [stage, isEndless, currentWave],
  );
  const mutatorRef = useRef(mutator);
  mutatorRef.current = mutator;

  const roadMetrics = useMemo(() => measurePolyline(layout.lowerLane), [layout.lowerLane]);
  const spawn = layout.spawnPt;
  const spawnAngleDeg = useMemo(() => {
    const p1 = layout.lowerLane[1] ?? spawn;
    return (Math.atan2(p1.y - spawn.y, p1.x - spawn.x) * 180) / Math.PI;
  }, [layout.lowerLane, spawn]);

  // Refs synced for zero-lag 60fps simulation loop (ZERO 60Hz React setState!)
  const towersRef = useRef<Record<number, BuiltTower>>(towers);
  towersRef.current = towers;
  const slotsRef = useRef(layout.towerSlots);
  slotsRef.current = layout.towerSlots;
  const metricsRef = useRef(roadMetrics);
  metricsRef.current = roadMetrics;
  const pausedRef = useRef(isPaused);
  pausedRef.current = isPaused;
  const speedMultRef = useRef<1 | 2 | 3>(speedMult);
  speedMultRef.current = speedMult;
  const outcomeRef = useRef<MatchOutcome>(outcome);
  outcomeRef.current = outcome;
  const wavePlanRef = useRef(wavePlan);
  wavePlanRef.current = wavePlan;
  const currentWaveRef = useRef(currentWave);
  currentWaveRef.current = currentWave;
  const hpRef = useRef(hp);
  hpRef.current = hp;
  const killsRef = useRef(kills);
  killsRef.current = kills;
  const aliveRef = useRef(enemiesAlive);
  const metaRef = useRef(meta);
  metaRef.current = meta;
  const applyMetaRef = useRef(applyMetaUpdate);
  applyMetaRef.current = applyMetaUpdate;
  const recordQuestRef = useRef(onRecordQuest);
  recordQuestRef.current = onRecordQuest;
  const spellCdRef = useRef<Record<SpellId, number>>({ arrowRain: 0, meteor: 0, freeze: 0 });
  const lastSpellDisplayRef = useRef<string>('0:0:0');
  const lastBossHudRef = useRef<string>('');

  const simRef = useRef<BattleSimState>({
    elapsed: 0,
    nextId: 1,
    enemies: [],
    dyingEnemies: [],
    projectiles: [],
    blasts: [],
    pops: [],
    cooldowns: {},
    legendaryCooldowns: {},
    towerAnims: {},
    spawnQueue: [],
    spawnTimer: 0,
    waveCooldown: 0,
    lastCooldownDisplay: 0,
    flagHitFlash: 0,
    bannerTimer: 0,
    shakeTimer: 0,
    hero: null,
    lightningArcs: [],
    beams: [],
    chests: [],
  });

  const resetStageState = useCallback(
    (plan: ReturnType<typeof getStageWavePlan>) => {
      const m = metaRef.current;
      setSelectedSlotIdx(null);
      setPreviewTypeId(null);
      setTowers({});
      setGold(getEffectiveStartingGold(plan.startingGold, m));
      setHp(plan.maxHp);
      hpRef.current = plan.maxHp;
      setCurrentWave(0);
      currentWaveRef.current = 0;
      setWaveCooldown(0);
      setEnemiesAlive(0);
      aliveRef.current = 0;
      setQueuePending(0);
      setKills(0);
      killsRef.current = 0;
      setEarnedGems(0);
      setEarnedGold(0);
      setEarnedHeroXp(0);
      setAutoWaveCountdown(null);
      setHeroMoveMode(false);
      setOutcome('playing');
      outcomeRef.current = 'playing';
      setIsPaused(false);
      setWaveBanner(null);
      setActiveSpellTargeting(null);
      setActiveBossBar(null);
      spellCdRef.current = { arrowRain: 0, meteor: 0, freeze: 0 };
      lastSpellDisplayRef.current = '0:0:0';
      lastBossHudRef.current = '';
      setSpellCooldowns({ arrowRain: 0, meteor: 0, freeze: 0 });
      const s = simRef.current;
      s.enemies = [];
      s.dyingEnemies = [];
      s.projectiles = [];
      s.blasts = [];
      s.pops = [];
      s.cooldowns = {};
      s.legendaryCooldowns = {};
      s.towerAnims = {};
      s.spawnQueue = [];
      s.spawnTimer = 0;
      s.waveCooldown = 0;
      s.lastCooldownDisplay = 0;
      s.flagHitFlash = 0;
      s.bannerTimer = 0;
      s.shakeTimer = 0;
      s.lightningArcs = [];
      s.beams = [];
      s.chests = [];
      const heroMetaLv = m.heroProgress[m.equippedHeroId]?.level ?? 1;
      const heroMetaMult = getHeroMetaStatMult(heroMetaLv);
      const heroSpawn = samplePolylineAt(metricsRef.current, 0.78);
      s.hero = createInitialHeroState(m.equippedHeroId, heroSpawn.x, heroSpawn.y, heroMetaMult);
      setActivePerks([]);
      activePerksRef.current = [];
      setPerkChoices(null);
      draftShownWaveRef.current = 0;
      streakCountRef.current = 0;
      maxStreakRef.current = 0;
      streakTimerRef.current = 0;
      furyTimerRef.current = 0;
      lastFuryDisplayRef.current = 0;
      chestSpawnTimerRef.current = 20;
      lastStreakDisplayRef.current = 0;
      lastHeroCdDisplayRef.current = '0:0:1';
      heroMetaXpRef.current = 0;
      waveElapsedRef.current = 0;
      waveClearTimerRef.current = 0;
      lastAutoWaveDispRef.current = null;
      setStreakCount(0);
      setMaxStreak(0);
      setFuryDisplay(0);
      setHeroLevelDisplay(1);
      setHeroSkillCdDisplay(0);
      setHeroIsDeadDisplay(false);
    },
    [],
  );

  useEffect(() => {
    resetStageState(wavePlan);
    if (stage < TOTAL_STAGES) {
      const nextLayout = getResolvedMapLayout(stage + 1);
      if (nextLayout.modular) {
        prebakeModularStage(nextLayout.modular, `stage-${stage + 1}`);
      }
    }
  }, [stage, isEndless, wavePlan, resetStageState]);

  useEffect(() => {
    if (outcome === 'playing') {
      syncBackgroundMusic(meta.settings.musicEnabled, 'battle');
    }
  }, [outcome, meta.settings.musicEnabled]);

  const handleCallNextWave = useCallback(() => {
    const plan = wavePlanRef.current;
    const curr = currentWaveRef.current;
    const s = simRef.current;
    const endless = isEndlessRef.current;
    const effectiveTotal = endless ? curr + 99 : plan.waves.length;
    const status = evaluateWaveCallStatus({
      outcome: outcomeRef.current,
      currentWave: curr,
      totalWaves: effectiveTotal,
      waveCooldown: s.waveCooldown,
      enemiesAlive: s.enemies.length,
      queuePending: s.spawnQueue.length,
    });
    if (!status.canCall || status.nextWaveNumber === null) return;

    const nextWaveNum = status.nextWaveNumber;
    const waveDef = endless ? buildEndlessWave(nextWaveNum) : plan.waves[nextWaveNum - 1];
    if (!waveDef) return;

    const wasActive = s.enemies.length > 0 || s.spawnQueue.length > 0;
    const bonus = curr > 0 && wasActive ? getEarlyCallBonus(nextWaveNum) : 0;

    unlockAudio();
    playBattleSfx(metaRef.current.settings.soundEnabled, 'wave_horn');
    waveElapsedRef.current = 0;
    waveClearTimerRef.current = 0;
    lastAutoWaveDispRef.current = null;
    setAutoWaveCountdown(null);
    if (bonus > 0) {
      setGold((g) => g + bonus);
      s.pops.push({
        id: s.nextId++,
        x: spawn.x + 26,
        y: spawn.y - 40,
        text: `+${bonus} vàng`,
        color: '#ffdf6b',
        age: 0,
        duration: 1.0,
      });
    }

    const added = flattenWaveSpawns(waveDef);
    s.spawnQueue.push(...added);
    if (s.spawnQueue.length > 0 && s.spawnTimer <= 0) {
      s.spawnTimer = 0.08;
    }
    const nextCd = endless || nextWaveNum < plan.waves.length ? WAVE_CALL_COOLDOWN_SEC : 0;
    s.waveCooldown = nextCd;
    s.lastCooldownDisplay = nextCd;
    setWaveCooldown(nextCd);
    setQueuePending(s.spawnQueue.length);
    setCurrentWave(nextWaveNum);
    currentWaveRef.current = nextWaveNum;
    setIsPaused(false);

    const isBossWave = added.some((item) => item.isBoss);
    setWaveBanner(
      endless
        ? `Vô tận · Đợt ${nextWaveNum} · ${waveDef.title}`
        : isBossWave && plan.bossTitle
          ? `ĐỢT ${nextWaveNum}/${plan.waves.length} · TRÙM: ${plan.bossTitle}!`
          : `Đợt ${nextWaveNum}/${plan.waves.length} · ${waveDef.title}`,
    );
    s.bannerTimer = 3.0;
  }, [spawn.x, spawn.y]);
  callNextWaveFnRef.current = handleCallNextWave;

  // Ultra-lightweight decoupled simulation loop (NO React re-render per frame!)
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const rawDt = Math.min(0.04, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const s = simRef.current;
      const subSteps = !pausedRef.current && outcomeRef.current === 'playing' ? speedMultRef.current : 1;

      for (let sub = 0; sub < subSteps; sub++) {
        const dt = rawDt;
        s.elapsed += pausedRef.current && sub > 0 ? 0 : dt;

        if (s.bannerTimer > 0) {
          s.bannerTimer -= dt;
          if (s.bannerTimer <= 0) {
            setWaveBanner(null);
          }
        }

        s.flagHitFlash = Math.max(0, s.flagHitFlash - dt * 2.6);
        s.shakeTimer = Math.max(0, s.shakeTimer - dt);

        if (!pausedRef.current && !perkDraftOpenRef.current && outcomeRef.current === 'playing') {
          const metrics = metricsRef.current;
          const activeTowers = towersRef.current;
          const perkMods = computePerkModifiers(activePerksRef.current);
          const curMut = mutatorRef.current;

          const applyDamage = (target: LiveEnemy, rawDmg: number) => {
            let rem = Math.max(1, Math.round(rawDmg));
            if ((target.shield ?? 0) > 0) {
              const absorbed = Math.min(target.shield ?? 0, rem);
              target.shield = (target.shield ?? 0) - absorbed;
              rem -= absorbed;
            }
            if (rem > 0) {
              target.hp -= rem;
            }
            target.hitFlash = 1;
          };

          // Tick active spell cooldowns (only update React when integer second changes!)
          const tickedSpells = tickSpellCooldowns(spellCdRef.current, dt);
          spellCdRef.current = tickedSpells;
          const spellKey = `${Math.ceil(tickedSpells.arrowRain)}:${Math.ceil(tickedSpells.meteor)}:${Math.ceil(tickedSpells.freeze)}`;
          if (spellKey !== lastSpellDisplayRef.current) {
            lastSpellDisplayRef.current = spellKey;
            setSpellCooldowns({
              arrowRain: Math.ceil(tickedSpells.arrowRain),
              meteor: Math.ceil(tickedSpells.meteor),
              freeze: Math.ceil(tickedSpells.freeze),
            });
          }

          // 1. Drain wave spawn queue (with special enemy skills & shield!)
          if (s.spawnQueue.length > 0) {
            s.spawnTimer -= dt;
            if (s.spawnTimer <= 0) {
              const next = s.spawnQueue.shift()!;
              const arch = ENEMY_ARCHETYPES[next.enemyKey];
              const maxHp = Math.max(12, Math.round(arch.baseHp * next.hpMult));
              const skillTrait = getEnemySkillTrait(next.enemyKey, next.isBoss);
              const maxShield = getEnemyShieldAmount(maxHp, skillTrait);
              s.enemies.push({
                id: s.nextId++,
                progress: 0.01,
                hp: maxHp,
                maxHp,
                speed: arch.baseSpeed * next.speedMult * curMut.enemySpeedMult,
                hitFlash: 0,
                slowFactor: 0,
                slowTimer: 0,
                stunTimer: 0,
                enemyKey: next.enemyKey,
                rewardGold: Math.max(1, Math.round(next.rewardGold * curMut.goldMult * perkMods.goldMult)),
                hpDamage: next.isBoss ? 5 : arch.hpDamage,
                isBoss: next.isBoss,
                bossName: next.bossName,
                skillTrait,
                shield: maxShield,
                maxShield,
                skillTimer: skillTrait === 'healer' ? 2.4 : 0,
                summonMask: 0,
                state: 'walk',
                attackAge: 0,
              });
              s.spawnTimer = s.spawnQueue[0]?.delay ?? 0;
              setQueuePending(s.spawnQueue.length);
            }
          }

          // 2. Advance marching enemies
          let hpLost = 0;
          let goldEarned = 0;
          let killsGained = 0;
          const survivingEnemies: LiveEnemy[] = [];

          const spawnedExtras: LiveEnemy[] = [];
          const hero = s.hero;
          const heroDef = hero ? HERO_DEFS[hero.heroId] : null;
          let heroBlockedCount = 0;

          for (const en of s.enemies) {
            en.hitFlash = Math.max(0, en.hitFlash - dt * 4.5);
            if (en.slowTimer > 0) {
              en.slowTimer = Math.max(0, en.slowTimer - dt);
              if (en.slowTimer <= 0) en.slowFactor = 0;
            }
            if (en.stunTimer > 0) {
              en.stunTimer = Math.max(0, en.stunTimer - dt);
            }
            if ((en.rootTimer ?? 0) > 0) {
              en.rootTimer = Math.max(0, (en.rootTimer ?? 0) - dt);
            }
            if ((en.poisonTimer ?? 0) > 0) {
              en.poisonTimer = Math.max(0, (en.poisonTimer ?? 0) - dt);
              const dps = en.poisonDps ?? 0;
              if (dps > 0) {
                en.hp -= dps * dt;
              }
              if (en.poisonTimer <= 0) {
                en.poisonDps = 0;
              }
            }
            if (en.hp <= 0) {
              const p = samplePolylineAt(metrics, en.progress);
              s.dyingEnemies.push({
                id: en.id,
                x: p.x,
                y: p.y,
                enemyKey: en.enemyKey,
                isBoss: en.isBoss,
                isMiniSplit: en.isMiniSplit,
                age: 0,
                duration: en.isBoss ? 0.65 : 0.45,
              });
              if (en.isBoss) {
                s.shakeTimer = Math.max(s.shakeTimer, 0.38);
                s.blasts.push({
                  id: s.nextId++,
                  kind: 'explosion',
                  x: p.x,
                  y: p.y - 10,
                  radius: 92,
                  age: 0,
                  duration: 0.56,
                });
                s.blasts.push({
                  id: s.nextId++,
                  kind: 'upgradeBurst',
                  x: p.x,
                  y: p.y,
                  radius: 76,
                  age: 0,
                  duration: 0.62,
                  color: '#ffe066',
                });
              }
              s.pops.push({
                id: s.nextId++,
                x: p.x,
                y: p.y - 28,
                text: en.isBoss ? `HẠ BOSS! +${en.rewardGold}` : `+${en.rewardGold}`,
                color: '#ffdf6b',
                age: 0,
                duration: en.isBoss ? 1.15 : 0.72,
                isCrit: Boolean(en.isBoss),
                scale: en.isBoss ? 1.32 : 0.96,
                vx: (en.id % 2 === 0 ? 1 : -1) * 0.25,
              });
              goldEarned += en.rewardGold;
              killsGained += 1;
              heroMetaXpRef.current += en.isBoss ? 40 : 6;
              playBattleSfx(metaRef.current.settings.soundEnabled, 'enemy_kill');
              streakCountRef.current += 1;
              if (streakCountRef.current > maxStreakRef.current) {
                maxStreakRef.current = streakCountRef.current;
                setMaxStreak(maxStreakRef.current);
              }
              streakTimerRef.current = 3.8;
              // Award Hero XP on kill + Level-Up burst!
              if (hero) {
                const hMetaLv = metaRef.current.heroProgress[hero.heroId]?.level ?? 1;
                const hTotalMight = perkMods.heroMightMult * getHeroMetaStatMult(hMetaLv);
                const leveled = awardHeroXp(
                  hero,
                  en.isBoss ? 35 : 8,
                  hTotalMight,
                );
                if (leveled) {
                  setHeroLevelDisplay(hero.level);
                  playBattleSfx(metaRef.current.settings.soundEnabled, 'hero_levelup');
                  s.blasts.push({
                    id: s.nextId++,
                    kind: 'heroSkill',
                    x: hero.x,
                    y: hero.y,
                    radius: 86,
                    age: 0,
                    duration: 0.65,
                    color: '#ffdf6b',
                  });
                  s.pops.push({
                    id: s.nextId++,
                    x: hero.x,
                    y: hero.y - 52,
                    text: `LÊN CẤP Lv.${hero.level}!`,
                    color: '#ffdf6b',
                    age: 0,
                    duration: 1.2,
                  });
                }
              }
              // Spawn Treasure Chest on Boss kill or every 10-kill streak!
              if (!s.chests) s.chests = [];
              if (
                s.chests.length < 3 &&
                (en.isBoss || (streakCountRef.current > 0 && streakCountRef.current % 10 === 0))
              ) {
                const kindOverride = en.isBoss ? 'gems' : undefined;
                s.chests.push(
                  createTreasureChest(
                    s.nextId++,
                    p.x,
                    p.y,
                    wavePlanRef.current.stage,
                    kindOverride,
                  ),
                );
              }
              continue;
            }

            // Healer enemy aura pulse every 3.2s
            if (en.skillTrait === 'healer') {
              en.skillTimer = (en.skillTimer ?? 2.5) - dt;
              if (en.skillTimer <= 0) {
                en.skillTimer = 3.2;
                const hpPos = samplePolylineAt(metrics, en.progress);
                s.blasts.push({
                  id: s.nextId++,
                  kind: 'healPulse',
                  x: hpPos.x,
                  y: hpPos.y,
                  radius: 82,
                  age: 0,
                  duration: 0.55,
                });
                for (const ally of s.enemies) {
                  if (ally.hp <= 0 || ally.hp >= ally.maxHp) continue;
                  const ap = samplePolylineAt(metrics, ally.progress);
                  if (Math.hypot(ap.x - hpPos.x, ap.y - hpPos.y) <= 90) {
                    ally.hp = Math.min(ally.maxHp, ally.hp + Math.round(ally.maxHp * 0.16));
                  }
                }
              }
            }

            // Boss summoner skill: spawn 2 fast minions at 65% and 35% HP
            if (en.isBoss && en.skillTrait === 'summoner') {
              const frac = en.hp / en.maxHp;
              const mask = en.summonMask ?? 0;
              if ((frac < 0.65 && (mask & 1) === 0) || (frac < 0.35 && (mask & 2) === 0)) {
                en.summonMask = mask | (frac < 0.35 ? 2 : 1);
                s.pops.push({
                  id: s.nextId++,
                  x: samplePolylineAt(metrics, en.progress).x,
                  y: samplePolylineAt(metrics, en.progress).y - 52,
                  text: 'GỌI ĐÀN!',
                  color: '#ff9d47',
                  age: 0,
                  duration: 0.85,
                });
                for (let m = 0; m < 2; m++) {
                  spawnedExtras.push({
                    id: s.nextId++,
                    progress: Math.max(0.02, en.progress - 0.03 - m * 0.02),
                    hp: Math.max(30, Math.round(en.maxHp * 0.12)),
                    maxHp: Math.max(30, Math.round(en.maxHp * 0.12)),
                    speed: en.speed * 1.65,
                    hitFlash: 0.4,
                    slowFactor: 0,
                    slowTimer: 0,
                    stunTimer: 0,
                    enemyKey: 'amber',
                    rewardGold: 6,
                    hpDamage: 1,
                    skillTrait: 'none',
                    isMiniSplit: true,
                    state: 'walk',
                    attackAge: 0,
                  });
                }
              }
            }

            if (en.state === 'attack') {
              en.attackAge += dt;
              if (en.attackAge >= 0.52) {
                hpLost += en.hpDamage;
                s.flagHitFlash = 1;
                playBattleSfx(metaRef.current.settings.soundEnabled, 'leak');
                const bp = samplePolylineAt(metrics, 0.99);
                s.pops.push({
                  id: s.nextId++,
                  x: bp.x - 10,
                  y: bp.y - 42,
                  text: `-${en.hpDamage} ❤`,
                  color: '#ff6b6b',
                  age: 0,
                  duration: 0.85,
                });
                continue;
              }
              survivingEnemies.push(en);
              continue;
            }

            // Hero blocking check (Knight blocks up to 2 nearby enemies!)
            let isBlockedByHero = false;
            if (hero && heroDef && !hero.isDead && heroDef.blockCap > 0 && heroBlockedCount < heroDef.blockCap) {
              const ep = samplePolylineAt(metrics, en.progress);
              if (Math.hypot(ep.x - hero.x, ep.y - hero.y) <= 46) {
                isBlockedByHero = true;
                heroBlockedCount += 1;
                hero.hp -= (en.isBoss ? 18 : 9) * dt;
                if (hero.hp <= 0) {
                  hero.hp = 0;
                  hero.isDead = true;
                  hero.dieAnimAge = 0;
                  hero.animState = 'die';
                  hero.reviveTimer = Math.max(4, heroDef.reviveSec / perkMods.heroMightMult);
                }
              }
            }

            const effSlow = Math.max(en.slowFactor, curMut.passiveSlow);
            const effSpeed = isBlockedByHero
              ? en.speed * 0.08
              : computeEffectiveMovementSpeed(en.speed, effSlow, en.stunTimer, en.rootTimer ?? 0);
            en.progress += effSpeed * dt;
            if (en.progress >= 0.985) {
              en.progress = 0.985;
              en.state = 'attack';
              en.attackAge = 0;
            }
            survivingEnemies.push(en);
          }
          s.enemies = spawnedExtras.length > 0 ? survivingEnemies.concat(spawnedExtras) : survivingEnemies;

          // 2b. Simulate Playable Hero (move, auto-attack, signature skill, revive)
          if (hero && heroDef) {
            const hMetaLv = metaRef.current.heroProgress[hero.heroId]?.level ?? 1;
            const totalHeroMight = perkMods.heroMightMult * getHeroMetaStatMult(hMetaLv);
            hero.hitFlash = Math.max(0, hero.hitFlash - dt * 4);
            hero.moveOrderRingTimer = Math.max(0, hero.moveOrderRingTimer - dt);
            hero.attackAnimTimer = Math.max(0, hero.attackAnimTimer - dt);
            hero.skillPulseTimer = Math.max(0, hero.skillPulseTimer - dt);
            if (hero.isDead) {
              hero.dieAnimAge += dt;
              hero.animState = 'die';
              hero.reviveTimer -= dt;
              if (hero.reviveTimer <= 0) {
                hero.isDead = false;
                hero.dieAnimAge = 0;
                hero.animState = 'idle';
                hero.maxHp = Math.round(heroDef.maxHp * totalHeroMight * getHeroLevelMult(hero.level));
                hero.hp = hero.maxHp;
                s.pops.push({
                  id: s.nextId++,
                  x: hero.x,
                  y: hero.y - 36,
                  text: 'HỒI SINH!',
                  color: heroDef.accentColor,
                  age: 0,
                  duration: 0.9,
                });
              }
            } else {
              hero.maxHp = Math.round(heroDef.maxHp * totalHeroMight * getHeroLevelMult(hero.level));
              hero.hp = Math.min(hero.maxHp, hero.hp + 3.5 * dt);
              const moving = stepHeroMovement(hero, dt, TRIO_ARENA_W, TRIO_ARENA_H);
              hero.attackCooldown = Math.max(0, hero.attackCooldown - dt);
              hero.skillCooldown = Math.max(0, hero.skillCooldown - dt);

              let nearest: LiveEnemy | null = null;
              let nearestPos = { x: hero.x, y: hero.y };
              let bestDist = heroDef.attackRange;
              let closestAny: { x: number; y: number } | null = null;
              let closestAnyDist = Infinity;
              for (const en of s.enemies) {
                if (en.hp <= 0) continue;
                const ep = samplePolylineAt(metrics, en.progress);
                const d = Math.hypot(ep.x - hero.x, ep.y - hero.y);
                if (d < closestAnyDist) {
                  closestAnyDist = d;
                  closestAny = ep;
                }
                if (d <= bestDist) {
                  bestDist = d;
                  nearest = en;
                  nearestPos = ep;
                }
              }

              if (nearest) {
                hero.facing = nearestPos.x >= hero.x ? 1 : -1;
              } else if (closestAny && !moving) {
                hero.facing = closestAny.x >= hero.x ? 1 : -1;
              } else if (moving && Math.abs(hero.targetX - hero.x) > 3) {
                hero.facing = hero.targetX >= hero.x ? 1 : -1;
              } else if (closestAny) {
                hero.facing = closestAny.x >= hero.x ? 1 : -1;
              }

              if (nearest) {
                if (hero.skillCooldown <= 0) {
                  hero.skillCooldown = heroDef.skillCooldown * perkMods.spellCooldownMult;
                  hero.attackAnimTimer = 0.56;
                  hero.skillPulseTimer = 0.55;
                  playBattleSfx(metaRef.current.settings.soundEnabled, 'hero_skill');
                  const hDmg = Math.round(getHeroEffectiveDamage(hero.heroId, totalHeroMight, hero.level) * 1.9);
                  s.blasts.push({
                    id: s.nextId++,
                    kind: 'heroSkill',
                    x: hero.heroId === 'knight' ? hero.x : nearestPos.x,
                    y: hero.heroId === 'knight' ? hero.y : nearestPos.y,
                    radius: heroDef.splashRadius || 68,
                    age: 0,
                    duration: 0.5,
                    color: heroDef.accentColor,
                  });
                  for (const en of s.enemies) {
                    if (en.hp <= 0) continue;
                    const ep = samplePolylineAt(metrics, en.progress);
                    const cx = hero.heroId === 'knight' ? hero.x : nearestPos.x;
                    const cy = hero.heroId === 'knight' ? hero.y : nearestPos.y;
                    if (Math.hypot(ep.x - cx, ep.y - cy) <= (heroDef.splashRadius || 72) + 18) {
                      applyDamage(en, hDmg);
                      if (heroDef.stunDuration > 0) en.stunTimer = Math.max(en.stunTimer, heroDef.stunDuration);
                      if (heroDef.slowFactor > 0) {
                        en.slowFactor = Math.max(en.slowFactor, heroDef.slowFactor);
                        en.slowTimer = Math.max(en.slowTimer, heroDef.slowDuration);
                      }
                    }
                  }
                  s.pops.push({
                    id: s.nextId++,
                    x: hero.x,
                    y: hero.y - 42,
                    text: `${heroDef.skillName.toUpperCase()}!`,
                    color: heroDef.accentColor,
                    age: 0,
                    duration: 0.78,
                  });
                } else if (hero.attackCooldown <= 0) {
                  hero.attackCooldown = heroDef.attackInterval;
                  hero.attackAnimTimer = 0.42;
                  playBattleSfx(metaRef.current.settings.soundEnabled, 'hero_slash');
                  const hDmg = getHeroEffectiveDamage(hero.heroId, totalHeroMight, hero.level);
                  applyDamage(nearest, hDmg);
                  if (heroDef.slowFactor > 0) {
                    nearest.slowFactor = Math.max(nearest.slowFactor, heroDef.slowFactor * 0.75);
                    nearest.slowTimer = Math.max(nearest.slowTimer, 1.4);
                  }
                  s.pops.push({
                    id: s.nextId++,
                    x: nearestPos.x,
                    y: nearestPos.y - 22,
                    text: `-${hDmg}`,
                    color: heroDef.accentColor,
                    age: 0,
                    duration: 0.45,
                  });
                }
              }
              hero.animState = hero.attackAnimTimer > 0 ? 'attack' : moving ? 'walk' : 'idle';
            }

            const heroCdInt = Math.ceil(hero.skillCooldown);
            const heroHudKey = `${hero.isDead ? 1 : 0}:${heroCdInt}:${hero.level}`;
            if (heroHudKey !== lastHeroCdDisplayRef.current) {
              lastHeroCdDisplayRef.current = heroHudKey;
              setHeroSkillCdDisplay(heroCdInt);
              setHeroIsDeadDisplay(hero.isDead);
              setHeroLevelDisplay(hero.level);
            }
          }

          // Tick Kill Streak Fever decay
          if (streakTimerRef.current > 0) {
            streakTimerRef.current -= dt;
            if (streakTimerRef.current <= 0) {
              streakCountRef.current = 0;
            }
          }
          if (streakCountRef.current !== lastStreakDisplayRef.current) {
            lastStreakDisplayRef.current = streakCountRef.current;
            setStreakCount(streakCountRef.current);
          }

          // Tick Fury buff & Treasure Chest timers + Hero auto-pickup
          if (furyTimerRef.current > 0) {
            furyTimerRef.current = Math.max(0, furyTimerRef.current - dt);
          }
          const furyInt = Math.ceil(furyTimerRef.current);
          if (furyInt !== lastFuryDisplayRef.current) {
            lastFuryDisplayRef.current = furyInt;
            setFuryDisplay(furyInt);
          }

          if (s.enemies.length > 0) {
            chestSpawnTimerRef.current -= dt;
            if (chestSpawnTimerRef.current <= 0) {
              chestSpawnTimerRef.current = 22 + Math.random() * 6;
              if (!s.chests) s.chests = [];
              if (s.chests.length < 3) {
                const pt = samplePolylineAt(metrics, 0.22 + Math.random() * 0.56);
                s.chests.push(
                  createTreasureChest(
                    s.nextId++,
                    pt.x + (Math.random() - 0.5) * 60,
                    pt.y + (Math.random() - 0.5) * 40,
                    wavePlanRef.current.stage,
                  ),
                );
              }
            }
          }

          if (s.chests && s.chests.length > 0) {
            const keptChests = [];
            for (const ch of s.chests) {
              ch.ttl -= dt;
              if (ch.ttl <= 0) continue;
              if (hero && !hero.isDead && Math.hypot(hero.x - ch.x, hero.y - ch.y) <= 48) {
                const cDef = TREASURE_CHEST_DEFS[ch.kind];
                if (ch.kind === 'gold') {
                  goldEarned += ch.rewardAmount;
                  const bonusLobbyGold = Math.round(ch.rewardAmount * 0.5);
                  applyMetaRef.current({
                    ...metaRef.current,
                    gold: metaRef.current.gold + bonusLobbyGold,
                  });
                } else if (ch.kind === 'gems') {
                  applyMetaRef.current({
                    ...metaRef.current,
                    gems: metaRef.current.gems + ch.rewardAmount,
                  });
                } else if (ch.kind === 'fury') {
                  furyTimerRef.current = Math.max(furyTimerRef.current, ch.rewardAmount);
                } else if (ch.kind === 'heal') {
                  const healedHp = Math.min(wavePlanRef.current.maxHp, hpRef.current + ch.rewardAmount);
                  hpRef.current = healedHp;
                  setHp(healedHp);
                  hero.hp = hero.maxHp;
                }
                s.blasts.push({
                  id: s.nextId++,
                  kind: 'comboBurst',
                  x: ch.x,
                  y: ch.y,
                  radius: 52,
                  age: 0,
                  duration: 0.45,
                  color: cDef.color,
                });
                s.pops.push({
                  id: s.nextId++,
                  x: ch.x,
                  y: ch.y - 26,
                  text:
                    ch.kind === 'gold'
                      ? `+${ch.rewardAmount} VÀNG`
                      : ch.kind === 'gems'
                        ? `+${ch.rewardAmount} KC`
                        : ch.kind === 'fury'
                          ? 'CUỒNG NỘ +30%!'
                          : `+${ch.rewardAmount} MÁU CỜ`,
                  color: cDef.color,
                  age: 0,
                  duration: 1.0,
                });
                playBattleSfx(metaRef.current.settings.soundEnabled, 'chest');
                continue;
              }
              keptChests.push(ch);
            }
            s.chests = keptChests;
          }

          // Update top Boss HP bar cleanly only when value changes
          const liveBoss = s.enemies.find((en) => en.isBoss) ?? null;
          const bossHudKey = liveBoss ? `${liveBoss.id}:${Math.max(0, Math.round(liveBoss.hp))}` : '';
          if (bossHudKey !== lastBossHudRef.current) {
            lastBossHudRef.current = bossHudKey;
            setActiveBossBar(
              liveBoss
                ? {
                    name: liveBoss.bossName ?? ENEMY_ARCHETYPES[liveBoss.enemyKey].label,
                    hp: Math.max(0, Math.round(liveBoss.hp)),
                    maxHp: liveBoss.maxHp,
                  }
                : null,
            );
          }

          if (s.enemies.length !== aliveRef.current) {
            aliveRef.current = s.enemies.length;
            setEnemiesAlive(s.enemies.length);
          }

          if (goldEarned > 0) setGold((g) => g + goldEarned);
          if (killsGained > 0) {
            killsRef.current += killsGained;
            setKills(killsRef.current);
            recordQuestRef.current?.('kill', killsGained);
          }
          if (hpLost > 0) {
            const nextHp = Math.max(0, hpRef.current - hpLost);
            hpRef.current = nextHp;
            setHp(nextHp);
            if (nextHp <= 0) {
              playBattleSfx(metaRef.current.settings.soundEnabled, 'defeat');
              const xpGain = Math.max(15, heroMetaXpRef.current);
              setEarnedHeroXp(xpGain);
              let nextMeta = awardHeroMetaXp(metaRef.current, metaRef.current.equippedHeroId, xpGain);
              if (isEndlessRef.current) {
                const cleared = Math.max(0, currentWaveRef.current - 1);
                const best = saveEndlessBestWave(cleared);
                setEndlessBest(best);
                const gemReward = computeEndlessGemReward(cleared);
                const goldReward = computeEndlessGoldReward(cleared, killsRef.current);
                setEarnedGems(gemReward);
                setEarnedGold(goldReward);
                nextMeta = {
                  ...nextMeta,
                  gems: nextMeta.gems + gemReward,
                  gold: nextMeta.gold + goldReward,
                };
              }
              applyMetaRef.current(nextMeta);
              outcomeRef.current = 'defeat';
              setOutcome('defeat');
            }
          }

          for (const d of s.dyingEnemies) d.age += dt;
          s.dyingEnemies = s.dyingEnemies.filter((d) => d.age < d.duration);

          // 3. Towers acquire UP TO maxTargets distinct enemies (Lv1=1, Lv2=2, Lv3=3)
          const slots = slotsRef.current;
          for (const key of Object.keys(activeTowers)) {
            const slotIdx = Number(key);
            const tower = activeTowers[slotIdx];
            const slot = slots[slotIdx];
            if (!tower || !slot) continue;

            const baseStats = applyMetaToTowerStats(
              getTowerStatsAtLevel(tower.typeId, tower.level, tower.rarity, tower.branch),
              tower.typeId,
              metaRef.current,
            );
            const stats = {
              ...baseStats,
              damage:
                tower.typeId === 'cannon'
                  ? Math.round(baseStats.damage * perkMods.cannonDmgMult)
                  : baseStats.damage,
              range: baseStats.range + curMut.rangeBonus,
              fireRate: (() => {
                const streakBoost =
                  streakCountRef.current >= 15
                    ? 1.3
                    : streakCountRef.current >= 10
                      ? 1.22
                      : streakCountRef.current >= 5
                        ? 1.15
                        : 1;
                const furyBoost = furyTimerRef.current > 0 ? 1.3 : 1;
                const archMult = tower.typeId === 'archer' ? perkMods.archerFireRateMult : 1;
                return Number((baseStats.fireRate * archMult * streakBoost * furyBoost).toFixed(2));
              })(),
              splashRadius:
                tower.typeId === 'cannon' && baseStats.splashRadius
                  ? baseStats.splashRadius + perkMods.cannonSplashBonus
                  : baseStats.splashRadius,
              critChance: (baseStats.critChance ?? 0) + (tower.typeId === 'archer' ? perkMods.archerCritChanceBonus : 0),
              critMult: (baseStats.critMult ?? 1.8) + (tower.typeId === 'archer' ? perkMods.archerCritMultBonus : 0),
              stunDuration: (baseStats.stunDuration ?? 0) + (tower.typeId === 'cannon' ? perkMods.cannonStunBonus : 0),
              slowFactor: Math.min(0.75, (baseStats.slowFactor ?? 0) + (tower.typeId === 'mage' ? perkMods.mageSlowBonus : 0)),
              slowDuration: (baseStats.slowDuration ?? 0) + (tower.typeId === 'mage' ? perkMods.mageSlowDurationBonus : 0),
            };
            const firePeriod = 1 / stats.fireRate;
            s.cooldowns[slotIdx] = (s.cooldowns[slotIdx] ?? 0) - dt;
            const legSkill = getLegendarySkillDef(tower.typeId, tower.rarity);
            if (!s.legendaryCooldowns) s.legendaryCooldowns = {};
            if (legSkill) {
              s.legendaryCooldowns[slotIdx] = Math.max(0, (s.legendaryCooldowns[slotIdx] ?? 0) - dt);
            }

            const inRange: Array<{ id: number; progress: number; hp: number; x: number; y: number }> = [];
            for (const en of s.enemies) {
              if (en.hp <= 0) continue;
              const p = samplePolylineAt(metrics, en.progress);
              const nx = (p.x - slot.x) / stats.range;
              const ny = (p.y - slot.y) / (stats.range * 0.72);
              if (nx * nx + ny * ny <= 1.04) {
                inRange.push({ id: en.id, progress: en.progress, hp: en.hp, x: p.x, y: p.y });
              }
            }

            const targets = selectTowerTargets(
              inRange,
              stats.maxTargets,
              tower.targetMode ?? 'first',
              slot,
            );
            const primary = targets[0] ?? null;

            const prevAnim = s.towerAnims[slotIdx] ?? {
              facing: 1 as const,
              aimAngleDeg: -6,
              shotPulse: 0,
              fireFlashTimer: 0,
              attackProgress: -1,
              attackAnimAge: 0,
              attackAnimDuration: 0.45,
              drawProgress: 0,
            };
            const nextFlash = Math.max(0, prevAnim.fireFlashTimer - dt);
            let nextAttackProg = prevAnim.attackProgress;
            let nextAttackAge = prevAnim.attackAnimAge;
            const nextAttackDur = prevAnim.attackAnimDuration;
            if (nextAttackProg >= 0) {
              nextAttackAge += dt;
              const followDur = Math.max(0.18, nextAttackDur * 0.42);
              const np = 0.62 + (nextAttackAge / followDur) * 0.38;
              nextAttackProg = np >= 1 ? -1 : np;
            }

            if (primary) {
              const dx = primary.x - slot.x;
              const dy = primary.y - (slot.y - 38);
              const facing: 1 | -1 = dx >= 0 ? 1 : -1;
              const rawAngle = (Math.atan2(dy, Math.abs(dx)) * 180) / Math.PI;
              const cd = s.cooldowns[slotIdx];
              const drawWindow = Math.max(0.24, Math.min(0.55, firePeriod * 0.72));
              const drawProgress =
                cd <= drawWindow ? Math.max(0, Math.min(1, 1 - cd / drawWindow)) : 0;

              const nextAnim: TowerAnimState = {
                facing,
                aimAngleDeg: Math.max(-28, Math.min(28, rawAngle)),
                shotPulse: prevAnim.shotPulse,
                fireFlashTimer: nextFlash,
                attackProgress: nextAttackProg,
                attackAnimAge: nextAttackAge,
                attackAnimDuration: nextAttackDur,
                drawProgress,
              };

              if (cd <= 0) {
                nextAnim.shotPulse = prevAnim.shotPulse + 1;
                nextAnim.fireFlashTimer = 0.24;
                nextAnim.drawProgress = 0;
                nextAnim.attackAnimAge = 0;
                nextAnim.attackAnimDuration = Math.min(0.62, Math.max(0.32, firePeriod * 0.72));
                nextAnim.attackProgress = 0.62;
                s.cooldowns[slotIdx] = firePeriod;
                const muzzleOff = getTowerMuzzleOffset(tower.typeId, facing);
                const originX = slot.x + muzzleOff.dx;
                const originY = slot.y + muzzleOff.dy;
                playBattleSfx(
                  metaRef.current.settings.soundEnabled,
                  tower.typeId === 'cannon'
                    ? 'cannon_shot'
                    : tower.typeId === 'mage'
                      ? 'mage_shot'
                      : 'archer_shot',
                );

                const isLeg = hasLegendarySkill(tower.rarity);
                const legReady = Boolean(legSkill && (s.legendaryCooldowns?.[slotIdx] ?? 0) <= 0);
                let triggeredLegCluster = false;

                // Exclusive Legendary Skill 1: Archer -> Dây Leo Rừng Thiêng (Wrath of the Forest)
                if (tower.typeId === 'archer' && legSkill && legReady) {
                  s.legendaryCooldowns![slotIdx] = legSkill.cooldown;
                  const rootR = legSkill.rootRadius ?? 72;
                  const rootDur = legSkill.rootDuration ?? 2.2;
                  const pDur = legSkill.poisonDuration ?? 3.0;
                  const pDps = Math.max(4, Math.round(stats.damage * (legSkill.poisonDpsRatio ?? 0.35)));
                  const burstDmg = Math.round(stats.damage * (legSkill.burstDamageMult ?? 1.45));
                  s.blasts.push({
                    id: s.nextId++,
                    kind: 'brambleTrap',
                    x: primary.x,
                    y: primary.y,
                    radius: rootR,
                    age: 0,
                    duration: 1.05,
                    color: legSkill.accentColor,
                  });
                  for (const en of s.enemies) {
                    if (en.hp <= 0) continue;
                    const sp = samplePolylineAt(metrics, en.progress);
                    if (Math.hypot(sp.x - primary.x, sp.y - primary.y) <= rootR + 14) {
                      en.rootTimer = Math.max(en.rootTimer ?? 0, rootDur);
                      en.poisonTimer = Math.max(en.poisonTimer ?? 0, pDur);
                      en.poisonDps = Math.max(en.poisonDps ?? 0, pDps);
                      applyDamage(en, burstDmg);
                    }
                  }
                  s.pops.push({
                    id: s.nextId++,
                    x: primary.x,
                    y: primary.y - 34,
                    text: legSkill.callout,
                    color: legSkill.accentColor,
                    age: 0,
                    duration: 0.9,
                    isCrit: true,
                    scale: 1.24,
                  });
                }

                // Exclusive Legendary Skill 3: Mage -> Tia Tử Thần (Death Ray)
                if (tower.typeId === 'mage' && legSkill && legReady) {
                  // Prefer highest-HP live enemy in range for maximum Kingdom Rush drama
                  let beamTarget = s.enemies.find((e) => e.id === primary.id) ?? null;
                  let bestHp = beamTarget?.hp ?? -1;
                  for (const cand of inRange) {
                    const live = s.enemies.find((e) => e.id === cand.id);
                    if (live && live.hp > bestHp) {
                      bestHp = live.hp;
                      beamTarget = live;
                    }
                  }
                  if (beamTarget) {
                    s.legendaryCooldowns![slotIdx] = legSkill.cooldown;
                    const bp = samplePolylineAt(metrics, beamTarget.progress);
                    const ray = resolveDeathRayDamage(
                      beamTarget.hp,
                      beamTarget.maxHp,
                      stats.damage,
                      Boolean(beamTarget.isBoss),
                    );
                    if (!s.beams) s.beams = [];
                    s.beams.push({
                      id: s.nextId++,
                      x1: originX,
                      y1: originY,
                      x2: bp.x,
                      y2: bp.y - 16,
                      age: 0,
                      duration: legSkill.beamDuration ?? 0.52,
                      color: legSkill.accentColor,
                      executed: ray.executed,
                    });
                    s.blasts.push({
                      id: s.nextId++,
                      kind: 'deathRayRing',
                      x: bp.x,
                      y: bp.y - 8,
                      radius: ray.executed ? 56 : 42,
                      age: 0,
                      duration: 0.54,
                      color: legSkill.accentColor,
                    });
                    s.shakeTimer = Math.max(s.shakeTimer, ray.executed ? 0.22 : 0.14);
                    applyDamage(beamTarget, ray.damage);
                    s.pops.push({
                      id: s.nextId++,
                      x: bp.x,
                      y: bp.y - 38,
                      text: ray.executed ? `KẾT LIỄU! -${ray.damage}` : `${legSkill.callout} -${ray.damage}`,
                      color: '#fda4af',
                      age: 0,
                      duration: 0.96,
                      isCrit: true,
                      scale: ray.executed ? 1.38 : 1.24,
                    });
                  }
                }

                // Exclusive Legendary Skill 2: Cannon -> Mưa Bom Chùm (Cluster Bomb)
                if (tower.typeId === 'cannon' && legSkill && legReady) {
                  s.legendaryCooldowns![slotIdx] = legSkill.cooldown;
                  triggeredLegCluster = true;
                  s.pops.push({
                    id: s.nextId++,
                    x: originX,
                    y: originY - 26,
                    text: legSkill.callout,
                    color: legSkill.accentColor,
                    age: 0,
                    duration: 0.78,
                    isCrit: true,
                    scale: 1.18,
                  });
                }

                for (let tIdx = 0; tIdx < targets.length; tIdx++) {
                  const t = targets[tIdx];
                  if (tower.typeId === 'archer') {
                    s.projectiles.push({
                      id: s.nextId++,
                      kind: 'archer',
                      level: tower.level,
                      startX: originX,
                      startY: originY,
                      targetX: t.x,
                      targetY: t.y - 10,
                      targetId: t.id,
                      x: originX,
                      y: originY,
                      angleDeg: (Math.atan2(t.y - 10 - originY, t.x - originX) * 180) / Math.PI,
                      progress: 0,
                      duration: 0.24,
                      damage: stats.damage,
                      splashRadius: 0,
                      critChance: stats.critChance ?? 0.16,
                      critMult: stats.critMult ?? 1.8,
                      stunDuration: 0,
                      slowFactor: 0,
                      slowDuration: 0,
                      isPoisonArrow: isLeg,
                      poisonDps: isLeg
                        ? Math.max(3, Math.round(stats.damage * (LEGENDARY_TOWER_SKILLS.archer.poisonDpsRatio ?? 0.35)))
                        : 0,
                      poisonDuration: isLeg ? (LEGENDARY_TOWER_SKILLS.archer.poisonDuration ?? 3.0) : 0,
                    });
                  } else if (tower.typeId === 'cannon') {
                    s.projectiles.push({
                      id: s.nextId++,
                      kind: 'cannon',
                      level: tower.level,
                      startX: originX,
                      startY: originY,
                      targetX: t.x,
                      targetY: t.y - 6,
                      targetId: t.id,
                      x: originX,
                      y: originY,
                      angleDeg: 0,
                      progress: 0,
                      duration: 0.44,
                      damage: stats.damage,
                      splashRadius: stats.splashRadius ?? 58,
                      critChance: 0,
                      critMult: 1,
                      stunDuration: stats.stunDuration ?? 0.28,
                      slowFactor: 0,
                      slowDuration: 0,
                      isLegendaryCluster: triggeredLegCluster && tIdx === 0,
                    });
                  } else {
                    s.projectiles.push({
                      id: s.nextId++,
                      kind: 'mage',
                      level: tower.level,
                      startX: originX,
                      startY: originY,
                      targetX: t.x,
                      targetY: t.y - 10,
                      targetId: t.id,
                      x: originX,
                      y: originY,
                      angleDeg: (Math.atan2(t.y - 10 - originY, t.x - originX) * 180) / Math.PI,
                      progress: 0,
                      duration: 0.32,
                      damage: stats.damage,
                      splashRadius: stats.splashRadius ?? 0,
                      critChance: 0,
                      critMult: 1,
                      stunDuration: 0,
                      slowFactor: stats.slowFactor ?? 0.25,
                      slowDuration: stats.slowDuration ?? 1.7,
                    });
                  }
                }
              }
              s.towerAnims[slotIdx] = nextAnim;
            } else {
              s.towerAnims[slotIdx] = {
                ...prevAnim,
                drawProgress: 0,
                fireFlashTimer: nextFlash,
                attackProgress: nextAttackProg,
                attackAnimAge: nextAttackAge,
                attackAnimDuration: nextAttackDur,
              };
            }
          }

          // 4. Advance homing projectiles + Cannon AoE splash
          const survivingProj = [];
          for (const p of s.projectiles) {
            p.progress += dt / p.duration;
            const isBomb = p.kind === 'cannon';
            if (p.targetId !== null) {
              const liveEnemy = s.enemies.find((en) => en.id === p.targetId && en.hp > 0);
              if (liveEnemy) {
                const ep = samplePolylineAt(metrics, liveEnemy.progress);
                p.targetX = ep.x;
                p.targetY = ep.y - (isBomb ? 6 : 10);
              } else {
                // Re-home gently if original target died mid-flight and a living neighbor is right nearby
                const fallbackTarget = s.enemies.find((en) => {
                  if (en.hp <= 0) return false;
                  const ep = samplePolylineAt(metrics, en.progress);
                  return Math.hypot(ep.x - p.targetX, ep.y - p.targetY) <= 52;
                });
                if (fallbackTarget) {
                  p.targetId = fallbackTarget.id;
                  const ep = samplePolylineAt(metrics, fallbackTarget.progress);
                  p.targetX = ep.x;
                  p.targetY = ep.y - (isBomb ? 6 : 10);
                }
              }
            }
            const arc = isBomb ? -Math.sin(Math.min(1, p.progress) * Math.PI) * 62 : 0;
            const t = Math.min(1, p.progress);
            const nx = p.startX + (p.targetX - p.startX) * t;
            const ny = p.startY + (p.targetY - p.startY) * t + arc;
            p.angleDeg = (Math.atan2(ny - p.y, nx - p.x) * 180) / Math.PI;
            p.x = nx;
            p.y = ny;

            if (p.progress >= 1) {
              if (isBomb) {
                playBattleSfx(metaRef.current.settings.soundEnabled, 'cannon_boom');
                s.shakeTimer = Math.max(s.shakeTimer, 0.14);
                s.blasts.push({
                  id: s.nextId++,
                  kind: 'explosion',
                  x: p.targetX,
                  y: p.targetY,
                  radius: p.splashRadius,
                  age: 0,
                  duration: 0.42,
                });
                let splashCount = 0;
                for (const en of s.enemies) {
                  if (en.hp <= 0) continue;
                  const sp = samplePolylineAt(metrics, en.progress);
                  if (Math.hypot(sp.x - p.targetX, sp.y - p.targetY) <= p.splashRadius + 16) {
                    const combo = resolveTowerCombo(
                      'cannon',
                      p.damage,
                      en.slowTimer > 0,
                      en.stunTimer > 0,
                      perkMods.comboDamageMult,
                    );
                    applyDamage(en, p.damage + (combo?.bonusDamage ?? 0));
                    if (combo) {
                      s.blasts.push({
                        id: s.nextId++,
                        kind: 'comboBurst',
                        x: sp.x,
                        y: sp.y,
                        radius: 42,
                        age: 0,
                        duration: 0.35,
                        color: combo.color,
                      });
                      s.pops.push({
                        id: s.nextId++,
                        x: sp.x,
                        y: sp.y - 38,
                        text: combo.label,
                        color: combo.color,
                        age: 0,
                        duration: 0.7,
                      });
                    }
                    if (p.stunDuration > 0) {
                      en.stunTimer = Math.max(en.stunTimer, p.stunDuration);
                    }
                    splashCount += 1;
                  }
                }
                s.pops.push({
                  id: s.nextId++,
                  x: p.targetX,
                  y: p.targetY - 24,
                  text: splashCount > 1 ? `-${p.damage}×${splashCount}` : `-${p.damage}`,
                  color: p.isClusterSub ? '#fb923c' : '#ffdf6b',
                  age: 0,
                  duration: p.isClusterSub ? 0.5 : 0.68,
                  isCrit: splashCount >= 2 || Boolean(p.isLegendaryCluster),
                  scale: p.isClusterSub ? 0.92 : splashCount >= 2 ? 1.18 : 1.02,
                  vx: ((s.nextId % 3) - 1) * 0.38,
                });
                // Spawn 5 arcing Cluster Bomb sub-munitions on Legendary cannon cluster impact!
                if (p.isLegendaryCluster) {
                  const spec = LEGENDARY_TOWER_SKILLS.cannon;
                  const drops = resolveClusterTargets(
                    p.targetX,
                    p.targetY,
                    spec.subBombCount ?? 5,
                    spec.spreadRadius ?? 66,
                    s.elapsed * 0.7,
                    TRIO_ARENA_W,
                    TRIO_ARENA_H,
                  );
                  for (let di = 0; di < drops.length; di++) {
                    const dp = drops[di];
                    survivingProj.push({
                      id: s.nextId++,
                      kind: 'cannon' as const,
                      level: p.level,
                      startX: p.targetX,
                      startY: p.targetY - 12,
                      targetX: dp.x,
                      targetY: dp.y,
                      targetId: null,
                      x: p.targetX,
                      y: p.targetY - 12,
                      angleDeg: 0,
                      progress: 0,
                      duration: 0.28 + di * 0.04,
                      damage: Math.max(12, Math.round(p.damage * (spec.subDamageMult ?? 0.58))),
                      splashRadius: spec.subSplashRadius ?? 48,
                      critChance: 0,
                      critMult: 1,
                      stunDuration: Math.max(0.18, p.stunDuration * 0.5),
                      slowFactor: 0,
                      slowDuration: 0,
                      isClusterSub: true,
                    });
                  }
                }
              } else {
                s.blasts.push({
                  id: s.nextId++,
                  kind: p.kind === 'mage' ? 'magic' : 'spark',
                  x: p.targetX,
                  y: p.targetY,
                  radius: p.kind === 'mage' ? Math.max(24 + p.level * 5, p.splashRadius) : 12,
                  age: 0,
                  duration: p.kind === 'mage' ? 0.28 : 0.18,
                });
                const hitCandidates = s.enemies.map((en) => {
                  const sp = samplePolylineAt(metrics, en.progress);
                  return { en, id: en.id, hp: en.hp, x: sp.x, y: sp.y };
                });
                const hitMatch = selectSingleProjectileHitTarget(
                  hitCandidates,
                  p.targetId,
                  p.targetX,
                  p.targetY,
                  56,
                  44,
                );
                const hitEnemy = hitMatch?.en ?? null;
                if (hitEnemy) {
                  if (p.kind === 'archer') {
                    const combo = resolveTowerCombo(
                      'archer',
                      p.damage,
                      hitEnemy.slowTimer > 0,
                      hitEnemy.stunTimer > 0,
                      perkMods.comboDamageMult,
                    );
                    const crit = resolveArcherCrit(p.damage, p.critChance, p.critMult);
                    const totalDmg = crit.damage + (combo?.bonusDamage ?? 0);
                    applyDamage(hitEnemy, totalDmg);
                    if (p.isPoisonArrow && (p.poisonDps ?? 0) > 0) {
                      hitEnemy.poisonTimer = Math.max(hitEnemy.poisonTimer ?? 0, p.poisonDuration ?? 3.0);
                      hitEnemy.poisonDps = Math.max(hitEnemy.poisonDps ?? 0, p.poisonDps ?? 0);
                    }
                    s.pops.push({
                      id: s.nextId++,
                      x: p.targetX,
                      y: p.targetY - (crit.isCrit || combo ? 26 : 18),
                      text: combo
                        ? `${combo.label} -${totalDmg}`
                        : crit.isCrit
                          ? `CHÍ MẠNG -${totalDmg}!`
                          : `-${totalDmg}`,
                      color: combo ? combo.color : crit.isCrit ? '#ffdf6b' : '#fff9e8',
                      age: 0,
                      duration: crit.isCrit || combo ? 0.78 : 0.56,
                      isCrit: crit.isCrit || Boolean(combo),
                      scale: combo ? 1.26 : crit.isCrit ? 1.32 : 0.98,
                      vx: ((s.nextId % 5) - 2) * 0.22,
                    });
                  } else {
                    const combo = resolveTowerCombo(
                      'mage',
                      p.damage,
                      hitEnemy.slowTimer > 0,
                      hitEnemy.stunTimer > 0,
                      perkMods.comboDamageMult,
                    );
                    if (p.splashRadius > 0) {
                      for (const en of s.enemies) {
                        if (en.hp <= 0) continue;
                        const sp = samplePolylineAt(metrics, en.progress);
                        if (Math.hypot(sp.x - p.targetX, sp.y - p.targetY) <= p.splashRadius + 16) {
                          applyDamage(en, en.id === hitEnemy.id ? p.damage : Math.round(p.damage * 0.65));
                          en.slowFactor = Math.max(en.slowFactor, p.slowFactor);
                          en.slowTimer = Math.max(en.slowTimer, p.slowDuration);
                        }
                      }
                    } else {
                      applyDamage(hitEnemy, p.damage);
                      hitEnemy.slowFactor = Math.max(hitEnemy.slowFactor, p.slowFactor);
                      hitEnemy.slowTimer = Math.max(hitEnemy.slowTimer, p.slowDuration);
                    }
                    if (combo?.chainArc) {
                      const origin = samplePolylineAt(metrics, hitEnemy.progress);
                      let chains = 0;
                      if (!s.lightningArcs) s.lightningArcs = [];
                      for (const other of s.enemies) {
                        if (other.hp <= 0 || other.id === hitEnemy.id || chains >= 2) continue;
                        const op = samplePolylineAt(metrics, other.progress);
                        if (Math.hypot(op.x - origin.x, op.y - origin.y) <= 135) {
                          applyDamage(other, combo.bonusDamage);
                          s.lightningArcs.push({
                            id: s.nextId++,
                            x1: origin.x,
                            y1: origin.y - 16,
                            x2: op.x,
                            y2: op.y - 16,
                            age: 0,
                            duration: 0.28,
                            color: combo.color,
                          });
                          chains += 1;
                        }
                      }
                    }
                    s.pops.push({
                      id: s.nextId++,
                      x: p.targetX,
                      y: p.targetY - 18,
                      text: combo ? `${combo.label} -${p.damage}` : `-${p.damage}`,
                      color: combo ? combo.color : '#91ecff',
                      age: 0,
                      duration: combo ? 0.74 : 0.56,
                      isCrit: Boolean(combo),
                      scale: combo ? 1.22 : 0.98,
                      vx: ((s.nextId % 5) - 2) * 0.2,
                    });
                  }
                }
              }
            } else {
              survivingProj.push(p);
            }
          }
          s.projectiles = survivingProj;

          if (s.lightningArcs && s.lightningArcs.length > 0) {
            for (const arc of s.lightningArcs) arc.age += dt;
            s.lightningArcs = s.lightningArcs.filter((arc) => arc.age < arc.duration);
          }

          if (s.beams && s.beams.length > 0) {
            for (const beam of s.beams) beam.age += dt;
            s.beams = s.beams.filter((beam) => beam.age < beam.duration);
          }

          for (const b of s.blasts) b.age += dt;
          s.blasts = s.blasts.filter((b) => b.age < b.duration);

          for (const pop of s.pops) pop.age += dt;
          s.pops = s.pops.filter((pop) => pop.age < pop.duration);

          // 5. Wave-call cooldown & auto-advance (5s after wave cleared / 20s while wave active!)
          const waveCleared =
            currentWaveRef.current > 0 && s.spawnQueue.length === 0 && s.enemies.length === 0;
          const nextCd = advanceWaveCooldown(s.waveCooldown, dt, waveCleared);
          s.waveCooldown = nextCd;
          const cdDisplay = nextCd > 0 ? Math.ceil(nextCd) : 0;
          if (cdDisplay !== s.lastCooldownDisplay) {
            s.lastCooldownDisplay = cdDisplay;
            setWaveCooldown(nextCd);
          }

          const hasMoreWaves =
            isEndlessRef.current || currentWaveRef.current < wavePlanRef.current.waves.length;

          // 5b. Roguelite 3-card Perk Draft — ONLY in Endless mode!
          const shouldOfferDraft =
            isEndlessRef.current &&
            waveCleared &&
            outcomeRef.current === 'playing' &&
            hpRef.current > 0 &&
            currentWaveRef.current > draftShownWaveRef.current;
          if (shouldOfferDraft) {
            draftShownWaveRef.current = currentWaveRef.current;
            setPerkChoices(rollPerkChoices(3));
          }

          // 5c. Auto-advance wave timers (when not paused / draft closed / waves remain)
          if (currentWaveRef.current > 0 && hasMoreWaves && outcomeRef.current === 'playing') {
            let nextDisp: number | null = null;
            if (waveCleared) {
              waveElapsedRef.current = 0;
              waveClearTimerRef.current += dt;
              const rem = Math.max(0, 5 - waveClearTimerRef.current);
              nextDisp = Math.ceil(rem);
              if (rem <= 0) {
                waveClearTimerRef.current = 0;
                s.waveCooldown = 0;
                callNextWaveFnRef.current();
              }
            } else {
              waveClearTimerRef.current = 0;
              waveElapsedRef.current += dt;
              const rem = Math.max(0, 20 - waveElapsedRef.current);
              nextDisp = Math.ceil(rem);
              if (rem <= 0) {
                waveElapsedRef.current = 0;
                s.waveCooldown = 0;
                callNextWaveFnRef.current();
              }
            }
            if (nextDisp !== lastAutoWaveDispRef.current) {
              lastAutoWaveDispRef.current = nextDisp;
              setAutoWaveCountdown(nextDisp);
            }
          } else if (lastAutoWaveDispRef.current !== null) {
            lastAutoWaveDispRef.current = null;
            setAutoWaveCountdown(null);
          }

          // 6. Victory check (Campaign only; Endless continues forever!)
          if (
            !isEndlessRef.current &&
            outcomeRef.current === 'playing' &&
            hpRef.current > 0 &&
            currentWaveRef.current >= wavePlanRef.current.waves.length &&
            s.spawnQueue.length === 0 &&
            s.enemies.length === 0
          ) {
            playBattleSfx(metaRef.current.settings.soundEnabled, 'victory');
            const prevStars = loadStageStars();
            const isFirstClear = !prevStars[wavePlanRef.current.stage];
            const stars = computeVictoryStars(hpRef.current, wavePlanRef.current.maxHp);
            saveStageStar(wavePlanRef.current.stage, stars);
            const gemReward = computeStageGemReward(
              wavePlanRef.current.stage,
              stars,
              isFirstClear,
            );
            const goldReward = computeStageGoldReward(
              wavePlanRef.current.stage,
              stars,
              isFirstClear,
              killsRef.current,
            );
            const xpGain = heroMetaXpRef.current + 60 + wavePlanRef.current.stage * 5;
            setEarnedStars(stars);
            setEarnedGems(gemReward);
            setEarnedGold(goldReward);
            setEarnedHeroXp(xpGain);
            const withXp = awardHeroMetaXp(
              {
                ...metaRef.current,
                gems: metaRef.current.gems + gemReward,
                gold: metaRef.current.gold + goldReward,
              },
              metaRef.current.equippedHeroId,
              xpGain,
            );
            applyMetaRef.current(withXp);
            recordQuestRef.current?.('victory', 1);
            outcomeRef.current = 'victory';
            setOutcome('victory');
            setWaveBanner(null);
            setActiveBossBar(null);
          }
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [stage]);

  const selectedSlot = selectedSlotIdx !== null ? layout.towerSlots[selectedSlotIdx] : null;
  const selectedTower = selectedSlotIdx !== null ? towers[selectedSlotIdx] ?? null : null;
  const totalWaves = isEndless ? Math.max(currentWave + 1, 99) : wavePlan.waves.length;
  const waveCallStatus = evaluateWaveCallStatus({
    outcome,
    currentWave,
    totalWaves: isEndless ? currentWave + 99 : wavePlan.waves.length,
    waveCooldown,
    enemiesAlive,
    queuePending,
  });
  const showWaveCallButton = outcome === 'playing' && (isEndless || currentWave < wavePlan.waves.length);
  const nextWaveNumber = waveCallStatus.nextWaveNumber ?? currentWave + 1;
  const isWaveActive = enemiesAlive > 0 || queuePending > 0;
  const earlyBonus =
    waveCallStatus.canCall && currentWave > 0 && isWaveActive ? getEarlyCallBonus(nextWaveNumber) : 0;

  const rangeOverlay = useMemo(() => {
    if (!selectedSlot) return null;
    if (selectedTower) {
      const stats = applyMetaToTowerStats(
        getTowerStatsAtLevel(
          selectedTower.typeId,
          selectedTower.level,
          selectedTower.rarity,
          selectedTower.branch,
        ),
        selectedTower.typeId,
        meta,
      );
      const branchLabel =
        selectedTower.level === 3 && selectedTower.branch
          ? ` · ${TOWER_BRANCH_DEFS[selectedTower.branch].shortName}`
          : '';
      return {
        cx: selectedSlot.x,
        cy: selectedSlot.y,
        rx: stats.range,
        ry: stats.range * 0.72,
        rangeVal: stats.range,
        label: `${TOWER_DEFS[selectedTower.typeId].name}${branchLabel} · Tầm ${stats.range}`,
        theme: RANGE_THEMES[selectedTower.typeId],
      };
    }
    const showType = previewTypeId ?? meta.equippedSquad[0] ?? 'archer';
    const eqRarity = meta.equippedRarity[showType] ?? 'uncommon';
    const previewStats = applyMetaToTowerStats(
      getTowerStatsAtLevel(showType, 1, eqRarity),
      showType,
      meta,
    );
    return {
      cx: selectedSlot.x,
      cy: selectedSlot.y,
      rx: previewStats.range,
      ry: previewStats.range * 0.72,
      rangeVal: previewStats.range,
      label: '',
      theme: RANGE_THEMES[showType],
    };
  }, [selectedSlot, selectedTower, previewTypeId, meta]);

  const handleCastSpellAt = useCallback(
    (x: number, y: number, spellOverride?: SpellId) => {
      const spellId = spellOverride ?? activeSpellTargeting;
      if (!spellId || outcomeRef.current !== 'playing') return;
      if (!isSpellReady(spellCdRef.current[spellId])) return;

      const def = SPELL_DEFS[spellId];
      const dmg = getSpellDamage(spellId, wavePlanRef.current.stage);
      const s = simRef.current;
      const metrics = metricsRef.current;

      playBattleSfx(
        metaRef.current.settings.soundEnabled,
        spellId === 'meteor' ? 'spell_meteor' : spellId === 'freeze' ? 'spell_freeze' : 'spell_arrow',
      );
      const cdrMult = computePerkModifiers(activePerksRef.current).spellCooldownMult;
      const effCd = Math.max(4, Math.round(def.cooldownSec * cdrMult));
      spellCdRef.current = { ...spellCdRef.current, [spellId]: effCd };
      lastSpellDisplayRef.current = '';
      setSpellCooldowns((prev) => ({ ...prev, [spellId]: effCd }));
      setActiveSpellTargeting(null);
      recordQuestRef.current?.('spell', 1);

      if (spellId === 'freeze') {
        s.blasts.push({
          id: s.nextId++,
          kind: 'freezeRing',
          x: TRIO_ARENA_W / 2,
          y: TRIO_ARENA_H / 2,
          radius: 620,
          age: 0,
          duration: 0.75,
        });
        for (const en of s.enemies) {
          if (en.hp <= 0) continue;
          en.hp -= dmg;
          en.hitFlash = 0.8;
          en.slowFactor = Math.max(en.slowFactor, def.slowFactor);
          en.slowTimer = Math.max(en.slowTimer, def.slowDuration);
        }
        s.pops.push({
          id: s.nextId++,
          x: TRIO_ARENA_W / 2,
          y: 130,
          text: `ĐÓNG BĂNG -${dmg}`,
          color: '#7ce8ff',
          age: 0,
          duration: 1.0,
        });
      } else {
        s.blasts.push({
          id: s.nextId++,
          kind: spellId === 'meteor' ? 'meteor' : 'arrowRain',
          x,
          y,
          radius: def.radius,
          age: 0,
          duration: spellId === 'meteor' ? 0.78 : 0.65,
        });
        if (spellId === 'meteor') {
          s.shakeTimer = 0.38;
        }
        let hitCount = 0;
        for (const en of s.enemies) {
          if (en.hp <= 0) continue;
          const ep = samplePolylineAt(metrics, en.progress);
          if (Math.hypot(ep.x - x, ep.y - y) <= def.radius + 18) {
            en.hp -= dmg;
            en.hitFlash = 1;
            if (def.stunDuration > 0) {
              en.stunTimer = Math.max(en.stunTimer, def.stunDuration);
            }
            hitCount += 1;
          }
        }
        s.pops.push({
          id: s.nextId++,
          x,
          y: y - 30,
          text: hitCount > 0 ? `${def.name.toUpperCase()} -${dmg}×${hitCount}` : def.name.toUpperCase(),
          color: def.accentColor,
          age: 0,
          duration: 0.9,
        });
      }
    },
    [activeSpellTargeting],
  );

  const handleSpellButton = useCallback(
    (spellId: SpellId) => {
      if (outcomeRef.current !== 'playing') return;
      if (!isSpellReady(spellCdRef.current[spellId])) return;
      const def = SPELL_DEFS[spellId];
      if (!def.targeted) {
        handleCastSpellAt(TRIO_ARENA_W / 2, TRIO_ARENA_H / 2, spellId);
        return;
      }
      playHudClickSound(metaRef.current.settings.soundEnabled, 'soft');
      setSelectedSlotIdx(null);
      setActiveSpellTargeting((prev) => (prev === spellId ? null : spellId));
    },
    [handleCastSpellAt],
  );

  const handleTriggerHeroSkill = useCallback(() => {
    if (outcomeRef.current !== 'playing') return;
    const s = simRef.current;
    const hero = s.hero;
    if (!hero || hero.isDead || hero.skillCooldown > 0) return;
    const heroDef = HERO_DEFS[hero.heroId];
    const perkMods = computePerkModifiers(activePerksRef.current);
    const metrics = metricsRef.current;

    let targetX = hero.x;
    let targetY = hero.y;
    let bestD = Infinity;
    for (const en of s.enemies) {
      if (en.hp <= 0) continue;
      const ep = samplePolylineAt(metrics, en.progress);
      const d = Math.hypot(ep.x - hero.x, ep.y - hero.y);
      if (d < bestD) {
        bestD = d;
        targetX = ep.x;
        targetY = ep.y;
      }
    }

    const cx = hero.heroId === 'knight' ? hero.x : bestD < Infinity ? targetX : hero.x;
    const cy = hero.heroId === 'knight' ? hero.y : bestD < Infinity ? targetY : hero.y;
    hero.facing = cx >= hero.x ? 1 : -1;
    hero.skillCooldown = heroDef.skillCooldown * perkMods.spellCooldownMult;
    hero.attackAnimTimer = 0.52;
    hero.skillPulseTimer = 0.65;

    const hDmg = Math.round(
      getHeroEffectiveDamage(hero.heroId, perkMods.heroMightMult, hero.level) * 2.4,
    );
    const radius = (heroDef.splashRadius || 78) + 28;
    s.blasts.push({
      id: s.nextId++,
      kind: 'heroSkill',
      x: cx,
      y: cy,
      radius,
      age: 0,
      duration: 0.58,
      color: heroDef.accentColor,
    });
    s.shakeTimer = Math.max(s.shakeTimer, 0.28);

    for (const en of s.enemies) {
      if (en.hp <= 0) continue;
      const ep = samplePolylineAt(metrics, en.progress);
      if (Math.hypot(ep.x - cx, ep.y - cy) <= radius + 16) {
        let rem = hDmg;
        if ((en.shield ?? 0) > 0) {
          const absorbed = Math.min(en.shield ?? 0, rem);
          en.shield = (en.shield ?? 0) - absorbed;
          rem -= absorbed;
        }
        if (rem > 0) en.hp -= rem;
        en.hitFlash = 1;
        if (heroDef.stunDuration > 0) en.stunTimer = Math.max(en.stunTimer, heroDef.stunDuration + 0.3);
        if (heroDef.slowFactor > 0) {
          en.slowFactor = Math.max(en.slowFactor, Math.min(0.75, heroDef.slowFactor + 0.1));
          en.slowTimer = Math.max(en.slowTimer, heroDef.slowDuration + 0.6);
        }
      }
    }

    s.pops.push({
      id: s.nextId++,
      x: hero.x,
      y: hero.y - 48,
      text: `${heroDef.skillName.toUpperCase()}!`,
      color: heroDef.accentColor,
      age: 0,
      duration: 0.92,
      isCrit: true,
      scale: 1.34,
    });
    playBattleSfx(metaRef.current.settings.soundEnabled, 'hero_skill');
    setHeroSkillCdDisplay(Math.ceil(hero.skillCooldown));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (outcomeRef.current !== 'playing') return;
      const k = e.key.toLowerCase();
      if (k === 'escape') {
        setActiveSpellTargeting(null);
        setHeroMoveMode(false);
        return;
      }
      if (k === 'q') handleSpellButton('arrowRain');
      else if (k === 'w') handleSpellButton('meteor');
      else if (k === 'e') handleSpellButton('freeze');
      else if (k === 'r') handleTriggerHeroSkill();
      else if (k === 'f') {
        setActiveSpellTargeting(null);
        setSelectedSlotIdx(null);
        setHeroMoveMode((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSpellButton, handleTriggerHeroSkill]);

  const handleBuild = (typeId: TowerTypeId) => {
    if (selectedSlotIdx === null) return;
    const eqRarity = meta.equippedRarity[typeId] ?? 'uncommon';
    const res = buildTowerOnSlot(gold, towers, selectedSlotIdx, typeId, eqRarity);
    if (!res.ok) return;
    playBattleSfx(meta.settings.soundEnabled, 'build');
    const slot = layout.towerSlots[selectedSlotIdx];
    if (slot) {
      const s = simRef.current;
      s.blasts.push({
        id: s.nextId++,
        kind: 'upgradeBurst',
        x: slot.x,
        y: slot.y - 6,
        radius: 56,
        age: 0,
        duration: 0.52,
        color: '#ffe066',
      });
      s.pops.push({
        id: s.nextId++,
        x: slot.x,
        y: slot.y - 54,
        text: 'MỚI!',
        color: '#fff2a0',
        age: 0,
        duration: 0.72,
        isCrit: true,
        scale: 1.12,
      });
    }
    setGold(res.gold);
    setTowers(res.towers);
    setPreviewTypeId(null);
  };

  const handleUpgrade = (branch?: TowerBranchId) => {
    if (selectedSlotIdx === null) return;
    const prev = towers[selectedSlotIdx];
    const res = upgradeTowerOnSlot(gold, towers, selectedSlotIdx, branch);
    if (!res.ok) return;
    playBattleSfx(meta.settings.soundEnabled, 'upgrade');
    const slot = layout.towerSlots[selectedSlotIdx];
    if (slot) {
      const isEvolve = Boolean(prev && prev.level === 2);
      const s = simRef.current;
      s.blasts.push({
        id: s.nextId++,
        kind: 'upgradeBurst',
        x: slot.x,
        y: slot.y - 8,
        radius: isEvolve ? 74 : 62,
        age: 0,
        duration: isEvolve ? 0.65 : 0.54,
        color: isEvolve ? '#ff9f43' : '#ffe066',
      });
      if (isEvolve) s.shakeTimer = Math.max(s.shakeTimer, 0.16);
      s.pops.push({
        id: s.nextId++,
        x: slot.x,
        y: slot.y - 58,
        text: isEvolve ? 'TIẾN HÓA!' : `CẤP ${(prev?.level ?? 1) + 1}!`,
        color: isEvolve ? '#ffd066' : '#fff5a6',
        age: 0,
        duration: 0.84,
        isCrit: true,
        scale: isEvolve ? 1.28 : 1.15,
      });
    }
    setGold(res.gold);
    setTowers(res.towers);
    if (prev && prev.level === 2) {
      recordQuestRef.current?.('evolve', 1);
    }
  };

  const handleCycleTargetMode = () => {
    if (selectedSlotIdx === null) return;
    playHudClickSound(meta.settings.soundEnabled, 'soft');
    setTowers((prev) => cycleTowerTargetMode(prev, selectedSlotIdx));
  };

  const handleSell = () => {
    if (selectedSlotIdx === null) return;
    const res = sellTowerOnSlot(gold, towers, selectedSlotIdx);
    if (!res.ok) return;
    playBattleSfx(meta.settings.soundEnabled, 'sell');
    setGold(res.gold);
    setTowers(res.towers);
    setPreviewTypeId(null);
  };

  const handleCollectChest = useCallback((chestId: number) => {
    const s = simRef.current;
    if (!s.chests || s.chests.length === 0) return;
    const idx = s.chests.findIndex((c) => c.id === chestId);
    if (idx === -1) return;
    const ch = s.chests[idx];
    s.chests.splice(idx, 1);
    const cDef = TREASURE_CHEST_DEFS[ch.kind];
    if (ch.kind === 'gold') {
      setGold((g) => g + ch.rewardAmount);
      const bonusLobbyGold = Math.round(ch.rewardAmount * 0.5);
      applyMetaRef.current({
        ...metaRef.current,
        gold: metaRef.current.gold + bonusLobbyGold,
      });
    } else if (ch.kind === 'gems') {
      applyMetaRef.current({
        ...metaRef.current,
        gems: metaRef.current.gems + ch.rewardAmount,
      });
    } else if (ch.kind === 'fury') {
      furyTimerRef.current = Math.max(furyTimerRef.current, ch.rewardAmount);
      setFuryDisplay(Math.ceil(furyTimerRef.current));
    } else if (ch.kind === 'heal') {
      const nextHp = Math.min(wavePlanRef.current.maxHp, hpRef.current + ch.rewardAmount);
      hpRef.current = nextHp;
      setHp(nextHp);
      if (s.hero && !s.hero.isDead) s.hero.hp = s.hero.maxHp;
    }
    s.blasts.push({
      id: s.nextId++,
      kind: 'comboBurst',
      x: ch.x,
      y: ch.y,
      radius: 52,
      age: 0,
      duration: 0.45,
      color: cDef.color,
    });
    s.pops.push({
      id: s.nextId++,
      x: ch.x,
      y: ch.y - 26,
      text:
        ch.kind === 'gold'
          ? `+${ch.rewardAmount} VÀNG`
          : ch.kind === 'gems'
            ? `+${ch.rewardAmount} KC`
            : ch.kind === 'fury'
              ? 'CUỒNG NỘ +30%!'
              : `+${ch.rewardAmount} MÁU CỜ`,
      color: cDef.color,
      age: 0,
      duration: 1.0,
    });
    playBattleSfx(metaRef.current.settings.soundEnabled, 'chest');
  }, []);

  const handleRestart = () => {
    playHudClickSound(meta.settings.soundEnabled, 'soft');
    resetStageState(wavePlan);
  };

  const showTvKeys = meta.settings.tvMode;

  useEffect(() => {
    const onTvKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      const k = e.key.toLowerCase();
      const digit = parseTvDigitKey(e.key);

      // Perk Draft open: 1 / 2 / 3 picks perk
      if (perkChoices && outcomeRef.current === 'playing') {
        if (digit !== null && digit >= 1 && digit <= perkChoices.length) {
          e.preventDefault();
          playHudClickSound(meta.settings.soundEnabled, 'shield');
          setActivePerks((prev) => [...prev, perkChoices[digit - 1]]);
          setPerkChoices(null);
        }
        return;
      }

      // Victory / Defeat modal: 1 restart/next, 2 restart, 0 lobby
      if (outcomeRef.current !== 'playing') {
        if (digit === 1) {
          e.preventDefault();
          if (outcomeRef.current === 'victory' && stage < TOTAL_STAGES) {
            playHudClickSound(meta.settings.soundEnabled, 'shield');
            onChangeStage(stage + 1);
          } else {
            handleRestart();
          }
        } else if (digit === 2 && outcomeRef.current === 'victory') {
          e.preventDefault();
          handleRestart();
        } else if (digit === 0 || k === 'escape') {
          e.preventDefault();
          playHudClickSound(meta.settings.soundEnabled, 'soft');
          onBackToMap();
        }
        return;
      }

      // Pause modal open: 1 resume, 2 restart, 3 sound, 0 lobby
      if (isPaused) {
        if (digit === 1 || k === 'p' || k === 'escape') {
          e.preventDefault();
          playHudClickSound(meta.settings.soundEnabled, 'shield');
          setIsPaused(false);
        } else if (digit === 2) {
          e.preventDefault();
          handleRestart();
        } else if (digit === 3) {
          e.preventDefault();
          const nextSound = !meta.settings.soundEnabled;
          if (nextSound) playHudClickSound(true, 'soft');
          applyMetaUpdate(updatePlayerSettings(meta, { soundEnabled: nextSound }));
        } else if (digit === 0) {
          e.preventDefault();
          playHudClickSound(meta.settings.soundEnabled, 'soft');
          onBackToMap();
        }
        return;
      }

      // Collect nearest chest with 'c' / 'b'
      if (k === 'c' || k === 'b') {
        const ch = simRef.current.chests?.[0];
        if (ch) handleCollectChest(ch.id);
        return;
      }
      if (k === 'p') {
        setIsPaused(true);
        return;
      }
      if (k === 's' || k === 't') {
        playHudClickSound(meta.settings.soundEnabled, 'soft');
        setSpeedMult((v) => nextBattleSpeed(v));
        return;
      }
      if (k === 'enter' || k === ' ') {
        e.preventDefault();
        handleCallNextWave();
        return;
      }

      if (digit === null) return;

      // Empty slot selected (build popover open): 1..3 build, 0 close
      if (selectedSlotIdx !== null && !towers[selectedSlotIdx]) {
        if (digit === 0) {
          e.preventDefault();
          setSelectedSlotIdx(null);
          setPreviewTypeId(null);
        } else if (digit >= 1 && digit <= meta.equippedSquad.length) {
          e.preventDefault();
          handleBuild(meta.equippedSquad[digit - 1]);
        }
        return;
      }

      // Built tower selected (upgrade bar open): 1 upgrade/branch1, 2 branch2, 3 target, 4 sell, 0 close
      if (selectedSlotIdx !== null && towers[selectedSlotIdx]) {
        const bt = towers[selectedSlotIdx];
        const branchOpts = bt.level === 2 ? TOWER_BRANCH_OPTIONS[bt.typeId] : null;
        if (digit === 0) {
          e.preventDefault();
          setSelectedSlotIdx(null);
        } else if (digit === 1) {
          e.preventDefault();
          handleUpgrade(branchOpts ? branchOpts[0] : undefined);
        } else if (digit === 2 && branchOpts) {
          e.preventDefault();
          handleUpgrade(branchOpts[1]);
        } else if (digit === 3) {
          e.preventDefault();
          handleCycleTargetMode();
        } else if (digit === 4) {
          e.preventDefault();
          handleSell();
        }
        return;
      }

      // Normal battle: 1..6 select tower pad, 7/8/9 spells, 0 Hero Ultimate
      if (digit >= 1 && digit <= layout.towerSlots.length) {
        e.preventDefault();
        playHudClickSound(meta.settings.soundEnabled, 'shield');
        setActiveSpellTargeting(null);
        setSelectedSlotIdx(digit - 1);
        setPreviewTypeId(null);
      } else if (digit === 7) {
        e.preventDefault();
        handleSpellButton('arrowRain');
      } else if (digit === 8) {
        e.preventDefault();
        handleSpellButton('meteor');
      } else if (digit === 9) {
        e.preventDefault();
        handleSpellButton('freeze');
      } else if (digit === 0) {
        e.preventDefault();
        handleTriggerHeroSkill();
      }
    };
    window.addEventListener('keydown', onTvKeyDown);
    return () => window.removeEventListener('keydown', onTvKeyDown);
  });

  const callBtnX = Math.max(58, Math.min(TRIO_ARENA_W - 58, Math.round(spawn.x)));
  const callBtnY = Math.max(72, Math.min(TRIO_ARENA_H - 96, Math.round(spawn.y - 44)));

  return (
    <main
      className="screen-lock select-none"
      style={{
        backgroundColor: activeBackdrop,
        paddingTop: 'env(safe-area-inset-top)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {/* Flagship Studio Forged-Brass Top Battle HUD Bar */}
      <header className="studio-battle-topbar relative z-[1100] flex h-[44px] shrink-0 items-center justify-between gap-1 px-1.5 sm:h-[50px] sm:gap-2 sm:px-4">
        <div className="flex min-w-0 shrink-0 items-center gap-1 sm:gap-2">
          <div className="studio-battle-chip studio-battle-chip-gold flex h-[28px] items-center gap-1 px-2 text-[11px] sm:h-[34px] sm:gap-1.5 sm:px-3 sm:text-sm">
            <PixelCoin className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
            <span className="font-extrabold tabular-nums">{gold}</span>
          </div>

          <div
            className={`studio-battle-chip flex h-[28px] items-center gap-1 px-2 text-[11px] sm:h-[34px] sm:gap-1.5 sm:px-3 sm:text-sm ${
              hp <= 5 ? 'studio-battle-chip-danger text-[#ff8787]' : 'text-[#fff5e8]'
            }`}
          >
            <PixelHeart className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" color={hp <= 5 ? '#ff5252' : '#ef4444'} />
            <span className="font-extrabold tabular-nums">
              {hp}/{wavePlan.maxHp}
            </span>
          </div>
        </div>

        <div className="studio-battle-wave-plaque flex h-[28px] min-w-0 items-center gap-1 px-2 sm:h-[34px] sm:gap-1.5 sm:px-4">
          <span className="whitespace-nowrap text-[11px] font-extrabold tracking-wide text-[#fff4d4] sm:hidden">
            {isEndless ? `VT · Đ${currentWave}` : `M${wavePlan.stage} · Đ${currentWave}/${wavePlan.waves.length}`}
          </span>
          <span className="hidden whitespace-nowrap text-xs font-extrabold tracking-wide text-[#fff4d4] sm:inline sm:text-sm">
            {isEndless ? `VÔ TẬN · ĐỢT ${currentWave}` : `MÀN ${wavePlan.stage} · ĐỢT ${currentWave}/${wavePlan.waves.length}`}
          </span>
          <span className="hidden text-[#c29754] md:inline">◆</span>
          <span className="hidden whitespace-nowrap text-[11px] font-bold text-[#e6cf9c] md:inline sm:text-xs">
            {mutator.id !== 'none' ? mutator.name : `${getStageDifficulty(wavePlan.stage)} · ${layout.towerSlots.length} ô`}
          </span>
          {activePerks.length > 0 ? (
            <span
              data-perk-count={activePerks.length}
              className="ml-0.5 inline-flex shrink-0 items-center rounded-full border border-[#d49b35] bg-[#2a1d14] px-1.5 py-[1px] text-[9px] font-extrabold text-[#ffe066] sm:ml-1 sm:px-2 sm:text-[10px]"
            >
              +{activePerks.length} Bùa
            </span>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            data-speed-toggle
            aria-pressed={speedMult > 1}
            aria-label={`Tốc độ x${speedMult} (nhấn để đổi)`}
            onClick={() => {
              playHudClickSound(meta.settings.soundEnabled, 'soft');
              setSpeedMult((v) => nextBattleSpeed(v));
            }}
            className={`${
              speedMult === 3
                ? 'pixel-btn-danger'
                : speedMult === 2
                  ? 'pixel-btn-gold'
                  : 'studio-battle-btn'
            } flex h-[28px] min-w-[32px] cursor-pointer items-center justify-center rounded-full px-1.5 text-[11px] font-extrabold tabular-nums sm:h-[34px] sm:min-w-[44px] sm:px-2 sm:text-sm`}
          >
            x{speedMult}
          </button>

          <button
            type="button"
            data-pause-menu
            onClick={() => {
              playHudClickSound(meta.settings.soundEnabled, 'soft');
              setIsPaused((v) => !v);
            }}
            aria-label={isPaused ? 'Tiếp tục' : 'Menu tạm dừng'}
            className={`${
              isPaused ? 'pixel-btn-gold' : 'studio-battle-btn'
            } flex h-[28px] w-[28px] shrink-0 cursor-pointer items-center justify-center rounded-full sm:h-[34px] sm:w-[34px]`}
          >
            {isPaused ? (
              <PixelPlay className="h-3.5 w-3.5" color="#251b18" />
            ) : (
              <PixelPause className="h-3.5 w-3.5" color="#ffe9b0" />
            )}
          </button>
        </div>
      </header>

      {/* Big Boss HP Bar (shown cleanly when a Boss is alive) */}
      {activeBossBar && outcome === 'playing' ? (
        <div
          data-boss-bar="true"
          className="pointer-events-none fixed inset-x-0 top-[42px] z-[1060] flex justify-center px-3 sm:top-[48px]"
        >
          <div className="pixel-panel-dark flex w-full max-w-[420px] flex-col gap-1 px-3 py-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs">
              <span className="inline-flex items-center gap-1 truncate text-[#ffdf6b]">
                <PixelCrown className="h-3.5 w-4 shrink-0" color="#f5cc58" />
                {activeBossBar.name}
              </span>
              <span className="shrink-0 tabular-nums text-[#fff3e6]">
                {activeBossBar.hp}/{activeBossBar.maxHp}
              </span>
            </div>
            <div className="h-3 w-full border-2 border-[#251b18] bg-[#402320]">
              <div
                className="h-full"
                style={{
                  width: `${Math.max(0, Math.min(100, (activeBossBar.hp / activeBossBar.maxHp) * 100))}%`,
                  backgroundColor: '#d94545',
                }}
              />
            </div>
          </div>
        </div>
      ) : null}

      {/* Brief wave announcement banner */}
      {waveBanner && !activeBossBar && outcome === 'playing' ? (
        <div className="pointer-events-none fixed inset-x-0 top-[44px] z-[1050] flex justify-center px-3 sm:top-[52px]">
          <div className="pixel-panel-dark max-w-[92vw] px-3 py-1 text-center text-[11px] text-[#fff3b0] sm:text-xs">
            {waveBanner}
          </div>
        </div>
      ) : null}

      {/* Compact upcoming wave preview chip + Stage Mutator indicator */}
      {showWaveCallButton && waveCallStatus.canCall && !activeBossBar && outcome === 'playing' ? (
        (() => {
          const nextWaveDef = isEndless
            ? buildEndlessWave(nextWaveNumber)
            : wavePlan.waves[nextWaveNumber - 1];
          const previewItems = getWavePreviewSummary(nextWaveDef);
          const line = formatWavePreviewCompact(previewItems);
          return (
            <div
              data-wave-preview="true"
              className="pointer-events-none fixed top-[54px] left-3 z-[1040] hidden max-w-[380px] flex-col gap-1 sm:top-[58px] sm:flex"
            >
              {line ? (
                <div className="pixel-panel-dark truncate px-2.5 py-1 text-[10.5px] text-[#fff3e6]">
                  <span className="text-[#ffdf6b]">Đợt {nextWaveNumber}: </span>
                  <span>{line}</span>
                </div>
              ) : null}
              {mutator.id !== 'none' ? (
                <div
                  data-mutator-badge={mutator.id}
                  className="pixel-panel-dark inline-flex w-fit items-center gap-1 px-2 py-0.5 text-[10px]"
                  style={{ color: mutator.badgeColor }}
                >
                  <span>Biến cố: {mutator.name} ({mutator.shortDesc})</span>
                </div>
              ) : null}
            </div>
          );
        })()
      ) : null}

      {/* Blazing-fast 60fps crisp 64×64 HTML5 Canvas Battlefield */}
      <BattlefieldCanvas
        stage={stage}
        layout={layout}
        wavePlan={wavePlan}
        roadMetrics={roadMetrics}
        simRef={simRef}
        towers={towers}
        selectedSlotIdx={selectedSlotIdx}
        rangeOverlay={rangeOverlay}
        isPaused={isPaused}
        showWaveCallButton={showWaveCallButton}
        waveCanCall={waveCallStatus.canCall}
        waveLockedByCooldown={waveCallStatus.lockedByCooldown}
        waveCooldownRemaining={waveCallStatus.cooldownRemaining}
        nextWaveNumber={nextWaveNumber}
        earlyBonus={earlyBonus}
        callBtnX={callBtnX}
        callBtnY={callBtnY}
        spawnAngleDeg={spawnAngleDeg}
        activeSpellTargeting={activeSpellTargeting}
        onCastSpellAt={handleCastSpellAt}
        mutatorId={mutator.id}
        mutatorTintRgba={mutator.tintRgba}
        streakCount={streakCount}
        showTvKeys={showTvKeys}
        onCollectChest={handleCollectChest}
        heroMoveMode={heroMoveMode}
        autoWaveCountdown={autoWaveCountdown}
        onMoveHero={(x, y) => {
          const h = simRef.current.hero;
          setHeroMoveMode(false);
          if (!h || h.isDead || outcomeRef.current !== 'playing') return;
          h.targetX = x;
          h.targetY = y;
          h.moveOrderRingTimer = 0.55;
          playHudClickSound(metaRef.current.settings.soundEnabled, 'soft');
        }}
        onSelectSlot={(idx) => {
          playHudClickSound(
            meta.settings.soundEnabled,
            selectedSlotIdx === idx ? 'soft' : 'shield',
          );
          setActiveSpellTargeting(null);
          setSelectedSlotIdx(selectedSlotIdx === idx ? null : idx);
          setPreviewTypeId(null);
        }}
        onDeselect={() => {
          setSelectedSlotIdx(null);
          setPreviewTypeId(null);
        }}
        onCallNextWave={handleCallNextWave}
        overlayNode={
          selectedSlot && !selectedTower ? (
            (() => {
              const squadIds = meta.equippedSquad;
              const padPctX = (selectedSlot.x / TRIO_ARENA_W) * 100;
              const padPctY = (selectedSlot.y / TRIO_ARENA_H) * 100;
              const nearCallBtn =
                showWaveCallButton &&
                Math.hypot(selectedSlot.x - callBtnX, selectedSlot.y - callBtnY) < 210;
              const openRight = nearCallBtn && padPctX < 32;
              const showAbove = selectedSlot.y > TRIO_ARENA_H * 0.44;
              const stylePos = openRight
                ? {
                    left: `${Math.min(62, padPctX + 7)}%`,
                    top: `${Math.max(10, Math.min(80, padPctY - 2))}%`,
                    transform: 'translate(0%, -35%)',
                  }
                : {
                    left: `${Math.max(20, Math.min(80, padPctX))}%`,
                    top: `${showAbove ? Math.max(6, padPctY - 14) : Math.min(94, padPctY + 11)}%`,
                    transform: showAbove ? 'translate(-50%, -100%)' : 'translate(-50%, 0%)',
                  };

              return (
                <div
                  data-build-popover
                  onClick={(e) => e.stopPropagation()}
                  style={stylePos}
                  className="pixel-panel pointer-events-auto absolute z-[1200] flex max-w-[94%] flex-wrap justify-center items-center gap-1 p-1 shadow-[0_6px_0_rgba(24,18,14,0.45)] sm:gap-1.5 sm:p-1.5 [@media(max-height:480px)]:gap-0.5 [@media(max-height:480px)]:p-1"
                >
                  {squadIds.map((tid, bIdx) => {
                    const def = TOWER_DEFS[tid];
                    const eqRarity = meta.equippedRarity[tid] ?? 'uncommon';
                    const rarityDef = TOWER_RARITIES[eqRarity];
                    const cost = getTowerBuildCost(tid, eqRarity);
                    const affordable = gold >= cost;
                    const isPreviewing = previewTypeId === tid;

                    return (
                      <button
                        key={tid}
                        type="button"
                        data-build-tower={tid}
                        disabled={!affordable}
                        onMouseEnter={() => setPreviewTypeId(tid)}
                        onMouseLeave={() => setPreviewTypeId(null)}
                        onFocus={() => setPreviewTypeId(tid)}
                        onClick={() => handleBuild(tid)}
                        aria-label={`Dựng ${def.name} giá ${cost} vàng`}
                        style={{
                          borderTopWidth: '3px',
                          borderTopColor: eqRarity === 'common' ? '#d8c39b' : rarityDef.color,
                        }}
                        className={`${
                          isPreviewing ? 'pixel-btn-gold' : 'pixel-btn'
                        } relative flex w-[54px] shrink-0 cursor-pointer flex-col items-center gap-0.5 px-1 py-1 text-center disabled:cursor-not-allowed disabled:opacity-45 sm:w-[62px] [@media(max-height:480px)]:w-[44px] [@media(max-height:480px)]:px-0.5 [@media(max-height:480px)]:py-0.5`}
                      >
                        {showTvKeys ? <span className="tv-key absolute top-0.5 left-0.5">{bIdx + 1}</span> : null}
                        <span className="h-8 w-8 shrink-0 sm:h-10 sm:w-10 [@media(max-height:480px)]:h-7 [@media(max-height:480px)]:w-7">
                          <TowerUnit typeId={tid} level={1} rarity={eqRarity} compact />
                        </span>
                        <span className="max-w-full truncate text-[9.5px] leading-none text-[#251b18] sm:text-[10.5px] [@media(max-height:480px)]:text-[8.5px]">
                          {def.shortName}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[9.5px] leading-none text-[#8a5b10] tabular-nums sm:text-[10px] [@media(max-height:480px)]:text-[8.5px]">
                          <PixelCoin className="h-2.5 w-2.5 [@media(max-height:480px)]:h-2 [@media(max-height:480px)]:w-2" />
                          {cost}
                        </span>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSlotIdx(null);
                      setPreviewTypeId(null);
                    }}
                    aria-label="Đóng bảng dựng tháp"
                    className="pixel-btn-dark ml-0.5 flex h-6 shrink-0 cursor-pointer items-center justify-center gap-0.5 self-start px-1 sm:h-7 [@media(max-height:480px)]:h-5"
                  >
                    {showTvKeys ? <span className="tv-key">0</span> : null}
                    <PixelClose className="h-3 w-3 [@media(max-height:480px)]:h-2.5 [@media(max-height:480px)]:w-2.5" color="#fff9e8" />
                  </button>
                </div>
              );
            })()
          ) : null
        }
      />

      {/* Flagship Studio Active Commander Spell & Hero Dock */}
      {outcome === 'playing' && !(selectedSlotIdx !== null && selectedTower) ? (
        <footer
          data-spell-bar="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[1100] flex flex-col-reverse items-center justify-center gap-1 px-2 pt-1"
          style={{ paddingBottom: 'max(8px, env(safe-area-inset-bottom))' }}
        >
          <div className="studio-spell-dock pointer-events-auto flex max-w-full items-center gap-1 px-2 py-1.5 sm:gap-2 sm:px-3">
            {SPELL_ORDER.map((spellId) => {
              const def = SPELL_DEFS[spellId];
              const cd = Math.ceil(spellCooldowns[spellId] ?? 0);
              const ready = cd <= 0;
              const isAiming = activeSpellTargeting === spellId;
              return (
                <button
                  key={spellId}
                  type="button"
                  data-spell-btn={spellId}
                  disabled={!ready}
                  aria-label={`${def.name} (${def.hotkey})${ready ? '' : ` hồi ${cd} giây`}`}
                  aria-pressed={isAiming}
                  onClick={() => handleSpellButton(spellId)}
                  style={{
                    background: isAiming
                      ? 'linear-gradient(180deg, #ffe878 0%, #e0981c 100%)'
                      : `linear-gradient(180deg, ${def.bgColor} 0%, #17110f 100%)`,
                    borderColor: isAiming ? '#fff6c4' : ready ? def.accentColor : '#54463d',
                    boxShadow: isAiming
                      ? '0 0 12px rgba(255,214,78,0.65), inset 0 2px 0 rgba(255,255,255,0.5)'
                      : ready
                        ? 'inset 0 1.5px 0 rgba(255,244,218,0.22), 0 3px 0 #120b08'
                        : '0 2px 0 #120b08',
                  }}
                  className="relative flex h-11 w-[52px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-1 transition-transform hover:-translate-y-0.5 active:translate-y-[1px] disabled:cursor-not-allowed disabled:opacity-55 sm:h-12 sm:w-16"
                >
                  <span className="h-4.5 w-4.5 sm:h-5 sm:w-5">
                    {spellId === 'arrowRain' ? (
                      <PixelArrowRain className="h-full w-full" color={isAiming ? '#251b18' : def.accentColor} />
                    ) : spellId === 'meteor' ? (
                      <PixelMeteor className="h-full w-full" color={isAiming ? '#251b18' : def.accentColor} />
                    ) : (
                      <PixelSnowflake className="h-full w-full" color={isAiming ? '#251b18' : def.accentColor} />
                    )}
                  </span>
                  <span
                    className="text-[9.5px] font-extrabold leading-none sm:text-[10px]"
                    style={{ color: isAiming ? '#251b18' : '#fff7e6' }}
                  >
                    {ready ? def.shortName : `${cd}s`}
                  </span>
                  <span className="absolute -top-1.5 -right-1 flex h-4 min-w-4 items-center justify-center rounded bg-[#18100c] px-1 text-[8px] font-extrabold leading-none text-[#ffe066] ring-1 ring-[#d4a03a]">
                    {showTvKeys ? (spellId === 'arrowRain' ? '7' : spellId === 'meteor' ? '8' : '9') : def.hotkey}
                  </span>
                </button>
              );
            })}

            <span className="mx-0.5 h-8 w-[1.5px] bg-gradient-to-b from-transparent via-[#c79948]/70 to-transparent" aria-hidden="true" />

            {/* Explicit Hero Move Command Toggle Button (F hotkey) */}
            <button
              type="button"
              data-hero-move-btn="true"
              aria-pressed={heroMoveMode}
              disabled={heroIsDeadDisplay}
              onClick={() => {
                playHudClickSound(meta.settings.soundEnabled, 'soft');
                setActiveSpellTargeting(null);
                setSelectedSlotIdx(null);
                setHeroMoveMode((v) => !v);
              }}
              style={{
                background: heroMoveMode
                  ? 'linear-gradient(180deg, #ffe878 0%, #e0981c 100%)'
                  : 'linear-gradient(180deg, #2d445c 0%, #192636 100%)',
                borderColor: heroMoveMode ? '#fff6c4' : '#74e4ff',
                boxShadow: heroMoveMode
                  ? '0 0 12px rgba(255,214,78,0.65), inset 0 2px 0 rgba(255,255,255,0.5)'
                  : 'inset 0 1.5px 0 rgba(190,242,255,0.28), 0 3px 0 #120b08',
              }}
              className="relative flex h-11 w-[54px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-1 transition-transform hover:-translate-y-0.5 active:translate-y-[1px] disabled:cursor-not-allowed disabled:opacity-45 sm:h-12 sm:w-16"
            >
              <PixelTarget className="h-4.5 w-4.5 sm:h-5 sm:w-5" color={heroMoveMode ? '#251b18' : '#74e4ff'} />
              <span
                className="truncate text-[8.5px] font-extrabold leading-none sm:text-[9.5px]"
                style={{ color: heroMoveMode ? '#251b18' : '#fff7e6' }}
              >
                {heroMoveMode ? 'Hủy đi' : 'Di chuyển'}
              </span>
              <span className="absolute -top-1.5 -right-1 flex h-4 min-w-4 items-center justify-center rounded bg-[#18100c] px-1 text-[8px] font-extrabold leading-none text-[#ffe066] ring-1 ring-[#d4a03a]">
                F
              </span>
            </button>

            {/* Manual Hero Ultimate Button (R hotkey) */}
            {(() => {
              const hDef = HERO_DEFS[meta.equippedHeroId];
              const ready = !heroIsDeadDisplay && heroSkillCdDisplay <= 0;
              return (
                <button
                  type="button"
                  data-hero-skill-btn="true"
                  disabled={!ready}
                  aria-label={`Kỹ năng tướng ${hDef.skillName} (R)${ready ? '' : ` hồi ${heroSkillCdDisplay} giây`}`}
                  onClick={handleTriggerHeroSkill}
                  style={{
                    background: ready
                      ? 'linear-gradient(180deg, #6e451e 0%, #331e0d 100%)'
                      : 'linear-gradient(180deg, #332924 0%, #1d1613 100%)',
                    borderColor: ready ? '#ffd95e' : '#5e524d',
                    boxShadow: ready
                      ? '0 0 12px rgba(255,204,70,0.42), inset 0 1.5px 0 rgba(255,244,196,0.42), 0 3px 0 #120b08'
                      : '0 2px 0 #120b08',
                  }}
                  className="relative flex h-11 w-14 cursor-pointer flex-col items-center justify-center rounded-xl border-2 px-1 transition-transform hover:-translate-y-0.5 active:translate-y-[1px] disabled:cursor-not-allowed disabled:opacity-55 sm:h-12 sm:w-16"
                >
                  <img
                    src={getHeroThumb128(meta.equippedHeroId, 0)}
                    alt={hDef.name}
                    className="h-6 w-6 object-contain sm:h-7 sm:w-7"
                  />
                  <span className="truncate text-[8.5px] font-extrabold leading-none text-[#ffe899] sm:text-[9.5px]">
                    {heroIsDeadDisplay ? 'Hồi...' : ready ? `Lv.${heroLevelDisplay}` : `${heroSkillCdDisplay}s`}
                  </span>
                  <span className="absolute -top-1.5 -right-1 flex h-4 min-w-4 items-center justify-center rounded bg-[#18100c] px-1 text-[8px] font-extrabold leading-none text-[#ffe066] ring-1 ring-[#d4a03a]">
                    {showTvKeys ? '0' : 'R'}
                  </span>
                </button>
              );
            })()}
          </div>

          {furyDisplay > 0 ? (
            <div
              data-fury-badge="true"
              className="pixel-panel-dark pointer-events-none inline-flex items-center gap-1 border-[#ff7d4d] px-2 py-1 text-[10px] text-[#ff9d47] sm:text-[11px]"
            >
              <span>CUỒNG NỘ {furyDisplay}s</span>
              <span className="text-[9px] text-[#fff4bd]">+30% tốc</span>
            </div>
          ) : null}

          {streakCount >= 3 ? (
            <div
              data-streak-badge="true"
              className="pixel-panel-dark pointer-events-none inline-flex items-center gap-1 px-2 py-1 text-[10px] sm:text-[11px]"
              style={{
                color: streakCount >= 15 ? '#ff7c4d' : streakCount >= 10 ? '#ffbd4a' : '#ffdf6b',
                borderColor: streakCount >= 10 ? '#ff9d47' : '#d9a42e',
              }}
            >
              <span>Liên Kích ×{streakCount}</span>
              {streakCount >= 5 ? (
                <span className="text-[9px] text-[#fff4bd]">
                  +{streakCount >= 15 ? 30 : streakCount >= 10 ? 22 : 15}% tốc
                </span>
              ) : null}
            </div>
          ) : null}
        </footer>
      ) : null}

      {/* Sleek Single-Row Upgrade / Branch Evolution / Target Mode / Sell Bar */}
      {selectedSlotIdx !== null && selectedTower ? (
        <footer
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[1100] flex items-center justify-center px-2 pt-1"
          style={{ paddingBottom: 'max(6px, env(safe-area-inset-bottom))' }}
        >
          {
            (() => {
              const def = TOWER_DEFS[selectedTower.typeId];
              const rarityDef = TOWER_RARITIES[selectedTower.rarity];
              const stats = applyMetaToTowerStats(
                getTowerStatsAtLevel(
                  selectedTower.typeId,
                  selectedTower.level,
                  selectedTower.rarity,
                  selectedTower.branch,
                ),
                selectedTower.typeId,
                meta,
              );
              const upgradeCost = getUpgradeCost(selectedTower);
              const refund = getSellRefund(selectedTower);
              const canUpgrade = upgradeCost !== null && gold >= upgradeCost;
              const targetMode = selectedTower.targetMode ?? 'first';
              const branchOpts =
                selectedTower.level === 2 ? TOWER_BRANCH_OPTIONS[selectedTower.typeId] : null;
              const activeBranch =
                selectedTower.level === 3 && selectedTower.branch
                  ? TOWER_BRANCH_DEFS[selectedTower.branch]
                  : null;

              return (
                <div className="pixel-panel pointer-events-auto flex max-w-[98vw] flex-wrap items-center justify-center gap-1.5 px-2.5 py-1 sm:gap-2.5 sm:px-3.5 sm:py-1.5">
                  <span className="h-9 w-9 shrink-0 sm:h-10 sm:w-10">
                    <TowerUnit
                      typeId={selectedTower.typeId}
                      level={selectedTower.level}
                      rarity={selectedTower.rarity}
                      compact
                    />
                  </span>
                  <div className="flex flex-col leading-tight">
                    <span className="flex items-center gap-1 whitespace-nowrap text-xs text-[#251b18] sm:text-sm">
                      <span>
                        {def.shortName} · Cấp {selectedTower.level}/3
                      </span>
                      {activeBranch ? (
                        <span
                          className="pixel-chip px-1.5 py-[1px] text-[10px]"
                          style={{ backgroundColor: '#261f2d', color: activeBranch.badgeColor }}
                        >
                          {activeBranch.shortName}
                        </span>
                      ) : (
                        <span
                          className="pixel-chip hidden px-1.5 py-[1px] text-[10px] sm:inline-block"
                          style={{ backgroundColor: '#362924', color: rarityDef.color }}
                        >
                          {rarityDef.shortLabel}
                        </span>
                      )}
                    </span>
                    <span className="flex items-center gap-2 whitespace-nowrap text-[10px] text-[#59463f] sm:text-[11px]">
                      <span className="inline-flex items-center gap-0.5">
                        <PixelSword className="h-3 w-3" />
                        {stats.damage}
                      </span>
                      <span className="inline-flex items-center gap-0.5">
                        <PixelTarget className="h-3 w-3" />
                        {stats.range}
                      </span>
                      <span className="inline-flex items-center gap-0.5">
                        <PixelBolt className="h-3 w-3" color="#c9841c" />
                        {stats.fireRate}/s
                      </span>
                    </span>
                    {(() => {
                      const legSkill = getLegendarySkillDef(selectedTower.typeId, selectedTower.rarity);
                      if (!legSkill) return null;
                      const cdRem = Math.ceil(simRef.current.legendaryCooldowns?.[selectedTower.slotIndex] ?? 0);
                      return (
                        <span
                          className="mt-0.5 inline-flex items-center gap-1 whitespace-nowrap text-[10px] font-black"
                          style={{ color: '#9c5600' }}
                          title={legSkill.description}
                        >
                          <span
                            className="inline-block h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: legSkill.accentColor }}
                          />
                          ★ {legSkill.shortName}
                          <span className="font-semibold text-[#59463f] tabular-nums">
                            {cdRem > 0 ? `· ${cdRem}s` : '· Sẵn sàng'}
                          </span>
                        </span>
                      );
                    })()}
                  </div>

                  {/* Target mode cycle button */}
                  <button
                    type="button"
                    data-target-mode-btn
                    onClick={handleCycleTargetMode}
                    aria-label={`Đổi mục tiêu: ${TARGET_MODE_LABELS[targetMode]}`}
                    className="pixel-btn inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 px-2 text-[10.5px] sm:h-9 sm:text-xs"
                  >
                    <PixelTarget className="h-3 w-3" color="#3b6ea5" />
                    {showTvKeys ? <span className="tv-key">3</span> : null}
                    <span className="whitespace-nowrap">{TARGET_MODE_LABELS[targetMode]}</span>
                  </button>

                  {branchOpts && upgradeCost !== null ? (
                    <div className="flex items-center gap-1">
                      {branchOpts.map((branchId, bIdx) => {
                        const bDef = TOWER_BRANCH_DEFS[branchId];
                        return (
                          <button
                            key={branchId}
                            type="button"
                            data-upgrade-branch={branchId}
                            disabled={!canUpgrade}
                            title={bDef.desc}
                            onClick={() => handleUpgrade(branchId)}
                            className="pixel-btn-green inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 px-2 text-[10px] disabled:cursor-not-allowed disabled:opacity-55 sm:h-9 sm:text-[11px]"
                            style={{ borderTopWidth: '3px', borderTopColor: bDef.badgeColor }}
                          >
                            {showTvKeys ? <span className="tv-key">{bIdx + 1}</span> : null}
                            <PixelArrowUp className="h-3 w-3" color="#fff9e8" />
                            <span className="whitespace-nowrap">
                              {bDef.shortName} ({upgradeCost})
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : upgradeCost !== null ? (
                    <button
                      type="button"
                      disabled={!canUpgrade}
                      onClick={() => handleUpgrade()}
                      className="pixel-btn-green inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 px-2 text-xs disabled:cursor-not-allowed disabled:opacity-65 disabled:brightness-90 sm:h-9 sm:px-3 sm:text-sm"
                    >
                      {showTvKeys ? <span className="tv-key">1</span> : null}
                      <PixelArrowUp className="h-3.5 w-3.5" color="#fff9e8" />
                      <span className="whitespace-nowrap">Nâng ({upgradeCost})</span>
                    </button>
                  ) : (
                    <span className="pixel-chip whitespace-nowrap bg-[#eab242] px-2 py-1 text-xs text-[#251b18]">
                      Tối đa
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={handleSell}
                    className="pixel-btn-danger inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 px-2 text-xs sm:h-9 sm:px-2.5 sm:text-sm"
                  >
                    {showTvKeys ? <span className="tv-key">4</span> : null}
                    <PixelTrash className="h-3.5 w-3.5" color="#fff9e8" />
                    <span className="whitespace-nowrap">+{refund}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedSlotIdx(null)}
                    aria-label="Đóng thông tin tháp"
                    className="pixel-btn-dark flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1 px-2"
                  >
                    {showTvKeys ? <span className="tv-key">0</span> : null}
                    <PixelClose className="h-3.5 w-3.5" color="#fff9e8" />
                  </button>
                </div>
              );
            })()
          }
        </footer>
      ) : null}


      {/* Landscape-safe Pause Modal */}
      {isPaused && outcome === 'playing' ? (
        <div
          className="tv-overlay-full z-[1280] p-2.5 sm:p-4"
          style={{ backgroundColor: 'rgba(20, 14, 12, 0.74)', zIndex: 1280 }}
          onClick={() => setIsPaused(false)}
        >
          <div
            className="pixel-panel modal-max-h flex flex-col gap-2 overflow-y-auto px-4 py-3.5 text-center sm:gap-2.5 sm:px-5 sm:py-4"
            style={{ width: '92%', maxWidth: 360 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <h2 className="text-lg text-[#251b18] sm:text-xl">TẠM DỪNG</h2>
              <p className="text-xs text-[#695348]">
                Màn {wavePlan.stage} · {wavePlan.chapterName}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2 [@media(max-height:420px)]:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  playHudClickSound(meta.settings.soundEnabled, 'shield');
                  setIsPaused(false);
                }}
                className="pixel-btn-green inline-flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 text-xs sm:h-10 sm:text-sm"
              >
                {showTvKeys ? <span className="tv-key">1</span> : null}
                <PixelPlay className="h-4 w-4" color="#fff9e8" />
                <span>Tiếp tục</span>
              </button>

              <button
                type="button"
                onClick={handleRestart}
                className="pixel-btn inline-flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 text-xs sm:text-sm"
              >
                {showTvKeys ? <span className="tv-key">2</span> : null}
                <PixelRefresh className="h-4 w-4" color="#251b18" />
                <span>Chơi lại</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const nextSound = !meta.settings.soundEnabled;
                  if (nextSound) playHudClickSound(true, 'soft');
                  applyMetaUpdate(updatePlayerSettings(meta, { soundEnabled: nextSound }));
                }}
                className="pixel-btn inline-flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 text-xs sm:text-sm"
              >
                {showTvKeys ? <span className="tv-key">3</span> : null}
                {meta.settings.soundEnabled ? (
                  <PixelVolumeOn className="h-4 w-4" color="#376b36" />
                ) : (
                  <PixelVolumeOff className="h-4 w-4" color="#a83630" />
                )}
                <span>Âm thanh: {meta.settings.soundEnabled ? 'Bật' : 'Tắt'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playHudClickSound(meta.settings.soundEnabled, 'soft');
                  onBackToMap();
                }}
                className="pixel-btn-dark inline-flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 text-xs sm:text-sm"
              >
                {showTvKeys ? <span className="tv-key">0</span> : null}
                <PixelArrowLeft className="h-4 w-4" color="#fff9e8" />
                <span>Về bản đồ</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Roguelite 3-Card Perk Draft Modal (pops after clearing each wave!) */}
      {perkChoices && outcome === 'playing' ? (
        <div
          data-perk-draft="true"
          className="tv-overlay-full z-[1350] p-3"
          style={{ backgroundColor: 'rgba(18, 12, 10, 0.8)', zIndex: 1350 }}
        >
          <div
            className="pixel-panel modal-max-h flex flex-col items-center gap-2.5 overflow-y-auto px-4 py-3.5 sm:px-5 sm:py-4"
            style={{ width: '96%', maxWidth: 640 }}
          >
            <div className="text-center">
              <h2 className="text-base text-[#251b18] sm:text-xl">CHỌN 1 BÙA LỢI</h2>
              <p className="text-[11px] text-[#59463f]">
                Vượt đợt {currentWave}! Nâng sức mạnh cộng dồn cho cả trận.
              </p>
            </div>
            <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-2.5">
              {perkChoices.map((perkId, pIdx) => {
                const pDef = PERK_DEFS[perkId];
                return (
                  <button
                    key={perkId}
                    type="button"
                    data-perk-card={perkId}
                    onClick={() => {
                      playHudClickSound(meta.settings.soundEnabled, 'shield');
                      setActivePerks((prev) => [...prev, perkId]);
                      setPerkChoices(null);
                    }}
                    style={{
                      borderTopWidth: '4px',
                      borderTopColor: pDef.accentColor,
                      backgroundColor: '#f5ebd1',
                    }}
                    className="pixel-btn relative flex cursor-pointer flex-col items-center gap-1.5 px-3 py-3 text-center transition-transform hover:-translate-y-0.5 active:translate-y-[1px]"
                  >
                    {showTvKeys ? <span className="tv-key absolute top-1.5 left-1.5">{pIdx + 1}</span> : null}
                    <span
                      className="border border-[#251b18] px-2 py-0.5 text-[10px]"
                      style={{ backgroundColor: pDef.bgColor, color: pDef.accentColor }}
                    >
                      {pDef.tag}
                    </span>
                    <span className="text-xs text-[#251b18] sm:text-sm">{pDef.title}</span>
                    <span className="text-[11px] text-[#376b36]">{pDef.shortLabel}</span>
                    <span className="text-[10px] leading-snug text-[#59463f]">{pDef.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {/* Landscape-safe Victory / Defeat Modal */}
      {outcome !== 'playing' ? (
        <div
          className="tv-overlay-full z-[1300] p-2.5 sm:p-4"
          style={{ backgroundColor: 'rgba(22, 16, 14, 0.76)', zIndex: 1300 }}
        >
          <div
            className="pixel-panel modal-max-h flex flex-col items-center gap-2 overflow-y-auto px-4 py-3.5 text-center sm:gap-3 sm:px-6 sm:py-5"
            style={{ width: '94%', maxWidth: 440 }}
          >
            {outcome === 'victory' ? (
              <>
                <div className="flex items-center gap-1.5">
                  <PixelCrown className="h-5 w-6" color="#f5cc58" />
                  <h2 className="pixel-text-shadow-light text-xl text-[#251b18] sm:text-3xl">
                    CHIẾN THẮNG!
                  </h2>
                  <PixelCrown className="h-5 w-6" color="#f5cc58" />
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2" aria-label={`Đạt ${earnedStars} sao`}>
                  {[1, 2, 3].map((idx) => (
                    <PixelStar
                      key={idx}
                      filled={idx <= earnedStars}
                      className="h-7 w-7 sm:h-9 sm:w-9"
                    />
                  ))}
                  {earnedGold > 0 ? (
                    <div className="pixel-panel-dark inline-flex items-center gap-1 px-2 py-1 text-xs text-[#ffdf6b]">
                      <PixelCoin className="h-3.5 w-3.5" />
                      <span>+{earnedGold} Vàng</span>
                    </div>
                  ) : null}
                  {earnedGems > 0 ? (
                    <div className="pixel-panel-dark inline-flex items-center gap-1 px-2 py-1 text-xs text-[#9ce4ff]">
                      <PixelGem className="h-3.5 w-3.5" />
                      <span>+{earnedGems} KC</span>
                    </div>
                  ) : null}
                  {earnedHeroXp > 0 ? (
                    <div className="pixel-panel-dark inline-flex items-center gap-1 px-2 py-1 text-xs text-[#7de889]">
                      <span>+{earnedHeroXp} EXP Hero</span>
                    </div>
                  ) : null}
                </div>

                <p className="text-xs leading-snug text-[#59463f] sm:text-sm">
                  {wavePlan.victoryEpilogue}
                </p>
              </>
            ) : (
              <>
                <h2 className="text-xl text-[#a83630] sm:text-3xl">
                  {isEndless ? 'KẾT THÚC VÔ TẬN' : 'THẤT BẠI'}
                </h2>
                <p className="text-xs leading-snug text-[#59463f] sm:text-sm">
                  {isEndless
                    ? `Bạn đã vượt ${Math.max(0, currentWave - 1)} đợt · Kỷ lục cá nhân: Đợt ${endlessBest}`
                    : `Lá cờ ${wavePlan.chapterName} đã bị chọc thủng. Hãy nâng cấp thêm tháp và thử lại!`}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {earnedGold > 0 ? (
                    <div className="pixel-panel-dark inline-flex items-center gap-1 px-2 py-1 text-xs text-[#ffdf6b]">
                      <PixelCoin className="h-3.5 w-3.5" />
                      <span>+{earnedGold} Vàng</span>
                    </div>
                  ) : null}
                  {earnedGems > 0 ? (
                    <div className="pixel-panel-dark inline-flex items-center gap-1 px-2 py-1 text-xs text-[#9ce4ff]">
                      <PixelGem className="h-3.5 w-3.5" />
                      <span>+{earnedGems} KC</span>
                    </div>
                  ) : null}
                  {earnedHeroXp > 0 ? (
                    <div className="pixel-panel-dark inline-flex items-center gap-1 px-2 py-1 text-xs text-[#7de889]">
                      <span>+{earnedHeroXp} EXP Hero</span>
                    </div>
                  ) : null}
                </div>
              </>
            )}

            <div className="pixel-inset grid w-full grid-cols-3 gap-1.5 px-2 py-1.5 text-center sm:grid-cols-6 sm:px-2.5 sm:py-2">
              <div>
                <div className="text-[10px] text-[#786157]">Máu cờ</div>
                <div className="text-xs text-[#251b18] tabular-nums sm:text-sm">
                  {hp}/{wavePlan.maxHp}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#786157]">Vàng</div>
                <div className="text-xs text-[#9e6718] tabular-nums sm:text-sm">{gold}</div>
              </div>
              <div>
                <div className="text-[10px] text-[#786157]">Quái hạ</div>
                <div className="text-xs text-[#251b18] tabular-nums sm:text-sm">{kills}</div>
              </div>
              <div>
                <div className="text-[10px] text-[#786157]">Đợt</div>
                <div className="text-xs text-[#251b18] tabular-nums sm:text-sm">
                  {isEndless ? `Đợt ${currentWave}` : `${currentWave}/${totalWaves}`}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#786157]">Liên kích</div>
                <div className="text-xs text-[#b45309] tabular-nums sm:text-sm">×{maxStreak}</div>
              </div>
              <div>
                <div className="text-[10px] text-[#786157]">Hero</div>
                <div className="text-xs text-[#2563eb] tabular-nums sm:text-sm">Lv.{heroLevelDisplay}</div>
              </div>
            </div>

            <div className="flex w-full items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleRestart}
                className="pixel-btn inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1 px-2 text-xs sm:h-10 sm:text-sm"
              >
                {showTvKeys ? <span className="tv-key">{outcome === 'victory' ? '2' : '1'}</span> : null}
                <PixelRefresh className="h-4 w-4" color="#251b18" />
                <span className="whitespace-nowrap">Chơi lại</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playHudClickSound(meta.settings.soundEnabled, 'soft');
                  onBackToMap();
                }}
                className="pixel-btn-dark inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1 px-2 text-xs sm:h-10 sm:text-sm"
              >
                {showTvKeys ? <span className="tv-key">0</span> : null}
                <PixelArrowLeft className="h-4 w-4" color="#fff9e8" />
                <span className="whitespace-nowrap">Về bản đồ</span>
              </button>

              {outcome === 'victory' && stage < TOTAL_STAGES ? (
                <button
                  type="button"
                  onClick={() => {
                    playHudClickSound(meta.settings.soundEnabled, 'shield');
                    onChangeStage(stage + 1);
                  }}
                  className="pixel-btn-green inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1 px-2 text-xs sm:h-10 sm:text-sm"
                >
                  {showTvKeys ? <span className="tv-key">1</span> : null}
                  <PixelPlay className="h-4 w-4" color="#fff9e8" />
                  <span className="whitespace-nowrap">Màn tiếp</span>
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
