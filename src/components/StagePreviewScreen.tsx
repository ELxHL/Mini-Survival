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
  type QueuedSpawn,
} from '../game/campaignWaves';
import { TOTAL_STAGES } from '../game/chapterMapData';
import {
  applyMetaToTowerStats,
  computeStageGemReward,
  getEffectiveStartingGold,
  loadPlayerMeta,
  savePlayerMeta,
  updatePlayerSettings,
  type PlayerMetaState,
} from '../game/playerMetaStore';
import { PIXEL_TOWER_PAD_URI } from '../game/pixelProps';
import {
  PIXEL_ENEMY_ANIMS,
  getEnemySpriteSize,
  resolveEnemyAnimFrame,
  type PixelEnemyKey,
} from '../game/pixelSprites';
import {
  PIXEL_TOWER_LAYERS,
  getTowerMuzzleOffset,
  resolveTowerAnimFrame,
} from '../game/pixelTowers';
import { prebakeModularStage } from '../game/modularMapBaker';
import { getResolvedMapLayout } from '../game/realCampaignData';
import { measurePolyline, samplePolylineAt } from '../game/roadMotion';
import { TRIO_ARENA_H, TRIO_ARENA_W } from '../game/svgTrioEngine';
import {
  TOWER_DEFS,
  TOWER_LIST,
  TOWER_RARITIES,
  buildTowerOnSlot,
  getSellRefund,
  getTowerBuildCost,
  getTowerStatsAtLevel,
  getUpgradeCost,
  sellTowerOnSlot,
  upgradeTowerOnSlot,
  type BuiltTower,
  type TowerTypeId,
} from '../game/towerData';
import { playHudClickSound } from '../hud/soundFx';
import { GoalFlagMarker, StartMarkerDot } from './GoalFlagMarker';
import { ModularMapBase, ModularPropSprite } from './ModularMapLayer';
import {
  PixelArrowLeft,
  PixelArrowUp,
  PixelBolt,
  PixelClose,
  PixelCoin,
  PixelCrown,
  PixelGem,
  PixelHeart,
  PixelPause,
  PixelPlay,
  PixelRefresh,
  PixelStar,
  PixelSword,
  PixelTarget,
  PixelTrash,
  PixelVolumeOff,
  PixelVolumeOn,
} from './PixelIcons';
import { TowerUnit } from './TowerUnit';

const INK = '#251b18';

interface LiveEnemy {
  id: number;
  progress: number;
  hp: number;
  maxHp: number;
  speed: number;
  hitFlash: number;
  enemyKey: PixelEnemyKey;
  rewardGold: number;
  hpDamage: number;
  isBoss?: boolean;
  bossName?: string;
  state: 'walk' | 'attack'; // attack plays 15-frame strike right at goal flag before deducting HP
  attackAge: number;
}

interface ActiveProjectile {
  id: number;
  kind: TowerTypeId;
  level: 1 | 2 | 3;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  targetId: number | null;
  x: number;
  y: number;
  angleDeg: number;
  progress: number;
  duration: number;
  damage: number;
  splashRadius: number;
}

interface BlastEffect {
  id: number;
  kind: 'explosion' | 'magic' | 'spark';
  x: number;
  y: number;
  radius: number;
  age: number;
  duration: number;
}

interface DamagePop {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  age: number;
  duration: number;
}

interface DyingEnemy {
  id: number;
  x: number;
  y: number;
  enemyKey: PixelEnemyKey;
  isBoss?: boolean;
  age: number;
  duration: number;
}

interface TowerAnimState {
  facing: 1 | -1;
  aimAngleDeg: number;
  shotPulse: number;
  fireFlashTimer: number;
  attackProgress: number; // -1 idle/draw, 0..1 release follow-through
  attackAnimAge: number;
  attackAnimDuration: number;
  drawProgress: number;
}

interface SimFrameSnapshot {
  elapsed: number;
  enemies: LiveEnemy[];
  dyingEnemies: DyingEnemy[];
  projectiles: ActiveProjectile[];
  blasts: BlastEffect[];
  pops: DamagePop[];
  towerAnims: Record<number, TowerAnimState>;
  flagHitFlash: number;
}

type MatchOutcome = 'playing' | 'victory' | 'defeat';

interface StagePreviewScreenProps {
  stage: number;
  meta?: PlayerMetaState;
  onUpdateMeta?: (next: PlayerMetaState) => void;
  onChangeStage: (nextStage: number) => void;
  onBackToMap: () => void;
}

const RANGE_THEMES: Record<TowerTypeId, { fill: string; ring: string; badgeBg: string; badgeText: string }> = {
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
  meta: externalMeta,
  onUpdateMeta,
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
  const activeModular = layout.modular ?? null;
  const activeBackdrop = activeModular ? activeModular.biome.backdropHex : layout.map.backdropHex;
  const propShadow = 'rgba(22, 26, 16, 0.30)';

  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number | null>(null);
  const [previewTypeId, setPreviewTypeId] = useState<TowerTypeId | null>(null);
  const [gold, setGold] = useState<number>(() =>
    getEffectiveStartingGold(wavePlan.startingGold, meta),
  );
  const [hp, setHp] = useState<number>(wavePlan.maxHp);
  const [towers, setTowers] = useState<Record<number, BuiltTower>>({});
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [speedMult, setSpeedMult] = useState<1 | 2>(() => meta.settings.defaultSpeed);
  const [currentWave, setCurrentWave] = useState<number>(0); // 0 = before Wave 1
  const [waveCooldown, setWaveCooldown] = useState<number>(0);
  const [queuePending, setQueuePending] = useState<number>(0);
  const [kills, setKills] = useState<number>(0);
  const [outcome, setOutcome] = useState<MatchOutcome>('playing');
  const [earnedStars, setEarnedStars] = useState<1 | 2 | 3>(3);
  const [earnedGems, setEarnedGems] = useState<number>(0);
  const [waveBanner, setWaveBanner] = useState<string | null>(null);
  const [simSnap, setSimSnap] = useState<SimFrameSnapshot>({
    elapsed: 0,
    enemies: [],
    dyingEnemies: [],
    projectiles: [],
    blasts: [],
    pops: [],
    towerAnims: {},
    flagHitFlash: 0,
  });

  const roadMetrics = useMemo(() => measurePolyline(layout.lowerLane), [layout.lowerLane]);
  const spawn = layout.spawnPt;
  const base = layout.exitPt;
  const spawnAngleDeg = useMemo(() => {
    const p1 = layout.lowerLane[1] ?? spawn;
    return (Math.atan2(p1.y - spawn.y, p1.x - spawn.x) * 180) / Math.PI;
  }, [layout.lowerLane, spawn]);

  const standingProps = useMemo(
    () => (activeModular ? activeModular.props.filter((p) => !p.isGroundDetail) : []),
    [activeModular],
  );

  // Refs synced for the 60fps requestAnimationFrame simulation loop
  const towersRef = useRef<Record<number, BuiltTower>>(towers);
  towersRef.current = towers;
  const slotsRef = useRef(layout.towerSlots);
  slotsRef.current = layout.towerSlots;
  const metricsRef = useRef(roadMetrics);
  metricsRef.current = roadMetrics;
  const pausedRef = useRef(isPaused);
  pausedRef.current = isPaused;
  const speedMultRef = useRef<1 | 2>(speedMult);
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
  const metaRef = useRef(meta);
  metaRef.current = meta;
  const applyMetaRef = useRef(applyMetaUpdate);
  applyMetaRef.current = applyMetaUpdate;

  const simRef = useRef<{
    elapsed: number;
    nextId: number;
    enemies: LiveEnemy[];
    dyingEnemies: DyingEnemy[];
    projectiles: ActiveProjectile[];
    blasts: BlastEffect[];
    pops: DamagePop[];
    cooldowns: Record<number, number>;
    towerAnims: Record<number, TowerAnimState>;
    spawnQueue: QueuedSpawn[];
    spawnTimer: number;
    waveCooldown: number;
    lastCooldownDisplay: number;
    flagHitFlash: number;
    bannerTimer: number;
  }>({
    elapsed: 0,
    nextId: 1,
    enemies: [],
    dyingEnemies: [],
    projectiles: [],
    blasts: [],
    pops: [],
    cooldowns: {},
    towerAnims: {},
    spawnQueue: [],
    spawnTimer: 0,
    waveCooldown: 0,
    lastCooldownDisplay: 0,
    flagHitFlash: 0,
    bannerTimer: 4.5,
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
      setQueuePending(0);
      setKills(0);
      killsRef.current = 0;
      setEarnedGems(0);
      setOutcome('playing');
      outcomeRef.current = 'playing';
      setIsPaused(false);
      setWaveBanner(null);
      const s = simRef.current;
      s.enemies = [];
      s.dyingEnemies = [];
      s.projectiles = [];
      s.blasts = [];
      s.pops = [];
      s.cooldowns = {};
      s.towerAnims = {};
      s.spawnQueue = [];
      s.spawnTimer = 0;
      s.waveCooldown = 0;
      s.lastCooldownDisplay = 0;
      s.flagHitFlash = 0;
      s.bannerTimer = 3.5;
    },
    [],
  );

  // Reset campaign state cleanly whenever stage number changes + pre-bake next stage quietly
  useEffect(() => {
    resetStageState(wavePlan);
    if (stage < TOTAL_STAGES) {
      const nextLayout = getResolvedMapLayout(stage + 1);
      if (nextLayout.modular) {
        prebakeModularStage(nextLayout.modular, `stage-${stage + 1}`);
      }
    }
  }, [stage, wavePlan, resetStageState]);

  const handleCallNextWave = useCallback(() => {
    const plan = wavePlanRef.current;
    const curr = currentWaveRef.current;
    const s = simRef.current;
    const status = evaluateWaveCallStatus({
      outcome: outcomeRef.current,
      currentWave: curr,
      totalWaves: plan.waves.length,
      waveCooldown: s.waveCooldown,
      enemiesAlive: s.enemies.length,
      queuePending: s.spawnQueue.length,
    });
    if (!status.canCall || status.nextWaveNumber === null) return;

    const nextWaveNum = status.nextWaveNumber;
    const waveDef = plan.waves[nextWaveNum - 1];
    if (!waveDef) return;

    const wasActive = s.enemies.length > 0 || s.spawnQueue.length > 0;
    const bonus = curr > 0 && wasActive ? getEarlyCallBonus(nextWaveNum) : 0;

    playHudClickSound(metaRef.current.settings.soundEnabled, 'shield');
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
    // Start strict 20-second cooldown immediately so only 1 wave can be called at a time
    const nextCd = nextWaveNum < plan.waves.length ? WAVE_CALL_COOLDOWN_SEC : 0;
    s.waveCooldown = nextCd;
    s.lastCooldownDisplay = nextCd;
    setWaveCooldown(nextCd);
    setQueuePending(s.spawnQueue.length);
    setCurrentWave(nextWaveNum);
    currentWaveRef.current = nextWaveNum;
    setIsPaused(false);

    const isBossWave = added.some((item) => item.isBoss);
    setWaveBanner(
      isBossWave && plan.bossTitle
        ? `ĐỢT ${nextWaveNum}/${plan.waves.length} · TRÙM: ${plan.bossTitle}!`
        : `Đợt ${nextWaveNum}/${plan.waves.length} · ${waveDef.title}`,
    );
    s.bannerTimer = 3.2;
  }, [spawn.x, spawn.y]);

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

        if (!pausedRef.current && outcomeRef.current === 'playing') {
          const metrics = metricsRef.current;
          const activeTowers = towersRef.current;

        // 1. Drain wave spawn queue at exact per-group cadence
        if (s.spawnQueue.length > 0) {
          s.spawnTimer -= dt;
          if (s.spawnTimer <= 0) {
            const next = s.spawnQueue.shift()!;
            const arch = ENEMY_ARCHETYPES[next.enemyKey];
            const maxHp = Math.max(12, Math.round(arch.baseHp * next.hpMult));
            s.enemies.push({
              id: s.nextId++,
              progress: 0.01,
              hp: maxHp,
              maxHp,
              speed: arch.baseSpeed * next.speedMult,
              hitFlash: 0,
              enemyKey: next.enemyKey,
              rewardGold: next.rewardGold,
              hpDamage: next.isBoss ? 5 : arch.hpDamage,
              isBoss: next.isBoss,
              bossName: next.bossName,
              state: 'walk',
              attackAge: 0,
            });
            s.spawnTimer = s.spawnQueue[0]?.delay ?? 0;
            setQueuePending(s.spawnQueue.length);
          }
        }

        // 2. Advance marching enemies + play 15-frame attack animation at goal flag before breaching
        let hpLost = 0;
        let goldEarned = 0;
        let killsGained = 0;
        const survivingEnemies: LiveEnemy[] = [];

        for (const en of s.enemies) {
          en.hitFlash = Math.max(0, en.hitFlash - dt * 4.5);
          if (en.hp <= 0) {
            const p = samplePolylineAt(metrics, en.progress);
            s.dyingEnemies.push({
              id: en.id,
              x: p.x,
              y: p.y,
              enemyKey: en.enemyKey,
              isBoss: en.isBoss,
              age: 0,
              duration: en.isBoss ? 0.65 : 0.45,
            });
            s.pops.push({
              id: s.nextId++,
              x: p.x,
              y: p.y - 28,
              text: `+${en.rewardGold}`,
              color: '#ffdf6b',
              age: 0,
              duration: 0.72,
            });
            goldEarned += en.rewardGold;
            killsGained += 1;
            continue;
          }

          if (en.state === 'attack') {
            en.attackAge += dt;
            if (en.attackAge >= 0.52) {
              hpLost += en.hpDamage;
              s.flagHitFlash = 1;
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

          en.progress += en.speed * dt;
          if (en.progress >= 0.985) {
            en.progress = 0.985;
            en.state = 'attack';
            en.attackAge = 0;
          }
          survivingEnemies.push(en);
        }
        s.enemies = survivingEnemies;

        if (goldEarned > 0) setGold((g) => g + goldEarned);
        if (killsGained > 0) {
          killsRef.current += killsGained;
          setKills(killsRef.current);
        }
        if (hpLost > 0) {
          const nextHp = Math.max(0, hpRef.current - hpLost);
          hpRef.current = nextHp;
          setHp(nextHp);
          if (nextHp <= 0) {
            outcomeRef.current = 'defeat';
            setOutcome('defeat');
          }
        }

        for (const d of s.dyingEnemies) d.age += dt;
        s.dyingEnemies = s.dyingEnemies.filter((d) => d.age < d.duration);

        // 3. Towers acquire UP TO maxTargets distinct enemies (Lv1=1, Lv2=2, Lv3=3)
        // If only 1 enemy is in range (even at Lv 3), fire ONLY 1 projectile!
        const slots = slotsRef.current;
        for (const key of Object.keys(activeTowers)) {
          const slotIdx = Number(key);
          const tower = activeTowers[slotIdx];
          const slot = slots[slotIdx];
          if (!tower || !slot) continue;

          const stats = applyMetaToTowerStats(
            getTowerStatsAtLevel(tower.typeId, tower.level, tower.rarity),
            tower.typeId,
            metaRef.current,
          );
          const firePeriod = 1 / stats.fireRate;
          s.cooldowns[slotIdx] = (s.cooldowns[slotIdx] ?? 0) - dt;

          const inRange: Array<{ id: number; progress: number; x: number; y: number }> = [];
          for (const en of s.enemies) {
            const p = samplePolylineAt(metrics, en.progress);
            const nx = (p.x - slot.x) / stats.range;
            const ny = (p.y - slot.y) / (stats.range * 0.72);
            if (nx * nx + ny * ny <= 1.04) {
              inRange.push({ id: en.id, progress: en.progress, x: p.x, y: p.y });
            }
          }

          const targets = selectTowerTargets(inRange, stats.maxTargets);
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
          let nextAttackDur = prevAnim.attackAnimDuration;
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
            const drawProgress = cd <= drawWindow ? Math.max(0, Math.min(1, 1 - cd / drawWindow)) : 0;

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

              for (const t of targets) {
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
                    splashRadius: 0,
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

        // 4. Advance homing projectiles + Cannon AoE splash explosions
        const survivingProj: ActiveProjectile[] = [];
        for (const p of s.projectiles) {
          p.progress += dt / p.duration;
          if (p.targetId !== null) {
            const liveEnemy = s.enemies.find((en) => en.id === p.targetId);
            if (liveEnemy) {
              const ep = samplePolylineAt(metrics, liveEnemy.progress);
              p.targetX = ep.x;
              p.targetY = ep.y - (p.kind === 'cannon' ? 6 : 10);
            }
          }
          const arc = p.kind === 'cannon' ? -Math.sin(Math.min(1, p.progress) * Math.PI) * 62 : 0;
          const t = Math.min(1, p.progress);
          const nx = p.startX + (p.targetX - p.startX) * t;
          const ny = p.startY + (p.targetY - p.startY) * t + arc;
          p.angleDeg = (Math.atan2(ny - p.y, nx - p.x) * 180) / Math.PI;
          p.x = nx;
          p.y = ny;

          if (p.progress >= 1) {
            if (p.kind === 'cannon') {
              s.blasts.push({
                id: s.nextId++,
                kind: 'explosion',
                x: p.targetX,
                y: p.targetY,
                radius: p.splashRadius,
                age: 0,
                duration: 0.38,
              });
              let splashCount = 0;
              for (const en of s.enemies) {
                const sp = samplePolylineAt(metrics, en.progress);
                if (Math.hypot(sp.x - p.targetX, sp.y - p.targetY) <= p.splashRadius + 16) {
                  en.hp -= p.damage;
                  en.hitFlash = 1;
                  splashCount += 1;
                }
              }
              s.pops.push({
                id: s.nextId++,
                x: p.targetX,
                y: p.targetY - 24,
                text: splashCount > 1 ? `-${p.damage}×${splashCount}` : `-${p.damage}`,
                color: '#ffdf6b',
                age: 0,
                duration: 0.65,
              });
            } else {
              s.blasts.push({
                id: s.nextId++,
                kind: p.kind === 'mage' ? 'magic' : 'spark',
                x: p.targetX,
                y: p.targetY,
                radius: p.kind === 'mage' ? 24 + p.level * 5 : 12,
                age: 0,
                duration: p.kind === 'mage' ? 0.28 : 0.18,
              });
              let hitEnemy: LiveEnemy | null = null;
              let bestDist = 42;
              for (const en of s.enemies) {
                const sp = samplePolylineAt(metrics, en.progress);
                const d = Math.hypot(sp.x - p.targetX, sp.y - p.targetY);
                if (d < bestDist) {
                  bestDist = d;
                  hitEnemy = en;
                }
              }
              if (hitEnemy) {
                hitEnemy.hp -= p.damage;
                hitEnemy.hitFlash = 1;
                s.pops.push({
                  id: s.nextId++,
                  x: p.targetX,
                  y: p.targetY - 18,
                  text: `-${p.damage}`,
                  color: p.kind === 'mage' ? '#91ecff' : '#fff9e8',
                  age: 0,
                  duration: 0.54,
                });
              }
            }
          } else {
            survivingProj.push(p);
          }
        }
        s.projectiles = survivingProj;

        for (const b of s.blasts) b.age += dt;
        s.blasts = s.blasts.filter((b) => b.age < b.duration);

        for (const pop of s.pops) pop.age += dt;
        s.pops = s.pops.filter((pop) => pop.age < pop.duration);

        // 5. Tick 20s wave-call cooldown (unlocks immediately once active wave is cleared!)
        const waveCleared =
          currentWaveRef.current > 0 && s.spawnQueue.length === 0 && s.enemies.length === 0;
        const nextCd = advanceWaveCooldown(s.waveCooldown, dt, waveCleared);
        s.waveCooldown = nextCd;
        const cdDisplay = nextCd > 0 ? Math.ceil(nextCd) : 0;
        if (cdDisplay !== s.lastCooldownDisplay) {
          s.lastCooldownDisplay = cdDisplay;
          setWaveCooldown(nextCd);
        }

        // 6. Check Victory: all waves called, spawn queue empty, 0 live enemies, HP > 0!
        if (
          outcomeRef.current === 'playing' &&
          hpRef.current > 0 &&
          currentWaveRef.current >= wavePlanRef.current.waves.length &&
          s.spawnQueue.length === 0 &&
          s.enemies.length === 0
        ) {
          const prevStars = loadStageStars();
          const isFirstClear = !prevStars[wavePlanRef.current.stage];
          const stars = computeVictoryStars(hpRef.current, wavePlanRef.current.maxHp);
          saveStageStar(wavePlanRef.current.stage, stars);
          const gemReward = computeStageGemReward(wavePlanRef.current.stage, stars, isFirstClear);
          setEarnedStars(stars);
          setEarnedGems(gemReward);
          applyMetaRef.current({
            ...metaRef.current,
            gems: metaRef.current.gems + gemReward,
          });
          outcomeRef.current = 'victory';
          setOutcome('victory');
          setWaveBanner(null);
        }
      }
      }

      setSimSnap({
        elapsed: s.elapsed,
        enemies: s.enemies.map((x) => ({ ...x })),
        dyingEnemies: s.dyingEnemies.map((x) => ({ ...x })),
        projectiles: s.projectiles.map((x) => ({ ...x })),
        blasts: s.blasts.map((x) => ({ ...x })),
        pops: s.pops.map((x) => ({ ...x })),
        towerAnims: { ...s.towerAnims },
        flagHitFlash: s.flagHitFlash,
      });

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [stage]);

  const selectedSlot = selectedSlotIdx !== null ? layout.towerSlots[selectedSlotIdx] : null;
  const selectedTower = selectedSlotIdx !== null ? towers[selectedSlotIdx] ?? null : null;
  const totalWaves = wavePlan.waves.length;
  const waveCallStatus = evaluateWaveCallStatus({
    outcome,
    currentWave,
    totalWaves,
    waveCooldown,
    enemiesAlive: simSnap.enemies.length,
    queuePending,
  });
  const showWaveCallButton = outcome === 'playing' && currentWave < totalWaves;
  const nextWaveNumber = waveCallStatus.nextWaveNumber ?? currentWave + 1;
  const isWaveActive = simSnap.enemies.length > 0 || queuePending > 0;
  const earlyBonus =
    waveCallStatus.canCall && currentWave > 0 && isWaveActive ? getEarlyCallBonus(nextWaveNumber) : 0;

  // High-contrast range ring for selected / previewed tower (reflecting equipped rarity + Lobby upgrades)
  const rangeOverlay = useMemo(() => {
    if (!selectedSlot) return null;
    if (selectedTower) {
      const stats = applyMetaToTowerStats(
        getTowerStatsAtLevel(selectedTower.typeId, selectedTower.level, selectedTower.rarity),
        selectedTower.typeId,
        meta,
      );
      return {
        cx: selectedSlot.x,
        cy: selectedSlot.y,
        rx: stats.range,
        ry: stats.range * 0.72,
        rangeVal: stats.range,
        label: `${TOWER_DEFS[selectedTower.typeId].name} · Tầm ${stats.range}`,
        theme: RANGE_THEMES[selectedTower.typeId],
      };
    }
    const showType = previewTypeId ?? 'archer';
    const eqRarity = meta.equippedRarity[showType] ?? 'common';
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
      label: `${TOWER_DEFS[showType].name} · Tầm ${previewStats.range}`,
      theme: RANGE_THEMES[showType],
    };
  }, [selectedSlot, selectedTower, previewTypeId, meta]);

  const handleBuild = (typeId: TowerTypeId) => {
    if (selectedSlotIdx === null) return;
    const eqRarity = meta.equippedRarity[typeId] ?? 'common';
    const res = buildTowerOnSlot(gold, towers, selectedSlotIdx, typeId, eqRarity);
    if (!res.ok) return;
    playHudClickSound(meta.settings.soundEnabled, 'shield');
    setGold(res.gold);
    setTowers(res.towers);
    setPreviewTypeId(null);
  };

  const handleUpgrade = () => {
    if (selectedSlotIdx === null) return;
    const res = upgradeTowerOnSlot(gold, towers, selectedSlotIdx);
    if (!res.ok) return;
    playHudClickSound(meta.settings.soundEnabled, 'shield');
    setGold(res.gold);
    setTowers(res.towers);
  };

  const handleSell = () => {
    if (selectedSlotIdx === null) return;
    const res = sellTowerOnSlot(gold, towers, selectedSlotIdx);
    if (!res.ok) return;
    playHudClickSound(meta.settings.soundEnabled, 'soft');
    setGold(res.gold);
    setTowers(res.towers);
    setPreviewTypeId(null);
  };

  const handleRestart = () => {
    playHudClickSound(meta.settings.soundEnabled, 'soft');
    resetStageState(wavePlan);
  };

  const plusBob = Math.round(Math.sin(simSnap.elapsed * 4.5) * 2.5);
  const wavePulse = Math.sin(simSnap.elapsed * 5.2) * 0.5 + 0.5;
  const callBtnX = Math.max(54, Math.min(TRIO_ARENA_W - 54, Math.round(spawn.x)));
  const callBtnY = Math.max(96, Math.min(TRIO_ARENA_H - 108, Math.round(spawn.y - 44)));

  return (
    <main
      className="fixed inset-0 flex h-[100dvh] max-h-[100dvh] w-full flex-col overflow-hidden select-none"
      style={{
        backgroundColor: activeBackdrop,
        paddingTop: 'env(safe-area-inset-top)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {/* Decluttered Slim Floating Top HUD (Gold, Hearts | Stage·Wave | Speed, Pause Menu) */}
      <header className="pointer-events-none absolute inset-x-0 top-1.5 z-[1100] flex h-[36px] items-center justify-between gap-1 px-2 sm:top-2 sm:h-[40px] sm:px-3.5">
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5">
          <div className="pixel-panel-dark flex h-[30px] items-center gap-1 px-2 text-xs text-[#ffdf6b] sm:h-[34px] sm:gap-1.5 sm:px-2.5 sm:text-sm">
            <PixelCoin className="h-3.5 w-3.5" />
            <span className="tabular-nums">{gold}</span>
          </div>

          <div
            className={`pixel-panel-dark flex h-[30px] items-center gap-1 px-2 text-xs sm:h-[34px] sm:gap-1.5 sm:px-2.5 sm:text-sm ${
              hp <= 5 ? 'text-[#ff7878]' : 'text-[#fff3e6]'
            }`}
          >
            <PixelHeart className="h-3 w-3.5" color={hp <= 5 ? '#ff5252' : '#d14343'} />
            <span className="tabular-nums">
              {hp}/{wavePlan.maxHp}
            </span>
          </div>
        </div>

        <div className="pixel-panel pointer-events-auto flex h-[30px] items-center gap-1 px-2.5 sm:h-[34px] sm:px-3.5">
          <div className="flex items-center gap-1 text-xs text-[#251b18] sm:text-sm">
            <span className="whitespace-nowrap">
              Màn {wavePlan.stage} · Đợt {currentWave}/{totalWaves}
            </span>
            <span className="hidden text-[#786157] lg:inline">·</span>
            <span className="hidden whitespace-nowrap text-[#59463f] lg:inline">
              {wavePlan.chapterName}
            </span>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            data-speed-toggle
            aria-pressed={speedMult === 2}
            aria-label={speedMult === 2 ? 'Tốc độ x2 (nhấn để về x1)' : 'Bật tốc độ x2'}
            onClick={() => {
              playHudClickSound(meta.settings.soundEnabled, 'soft');
              setSpeedMult((v) => (v === 1 ? 2 : 1));
            }}
            className={`${
              speedMult === 2 ? 'pixel-btn-gold' : 'pixel-btn-dark'
            } flex h-[30px] min-w-[34px] cursor-pointer items-center justify-center px-1.5 text-xs tabular-nums sm:h-[34px] sm:min-w-[38px] sm:text-sm`}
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
              isPaused ? 'pixel-btn-gold' : 'pixel-btn-dark'
            } flex h-[30px] w-[30px] cursor-pointer items-center justify-center sm:h-[34px] sm:w-[34px]`}
          >
            {isPaused ? (
              <PixelPlay className="h-3 w-3" color="#251b18" />
            ) : (
              <PixelPause className="h-3 w-3" color="#fff9e8" />
            )}
          </button>
        </div>
      </header>

      {/* Brief Story / Wave Announcement Strip */}
      {waveBanner && outcome === 'playing' ? (
        <div className="pointer-events-none fixed inset-x-0 top-[46px] z-[1050] flex justify-center px-3 sm:top-[52px]">
          <div className="pixel-panel-dark max-w-[92vw] px-3 py-1 text-center text-[11px] text-[#fff3b0] sm:text-xs">
            {waveBanner}
          </div>
        </div>
      ) : null}

      {/* Main Full-Bleed Pixel-Art Battlefield */}
      <div
        onClick={() => {
          setSelectedSlotIdx(null);
          setPreviewTypeId(null);
        }}
        className="relative z-0 flex h-full w-full items-center justify-center overflow-hidden"
      >
        <svg
          viewBox={`0 0 ${TRIO_ARENA_W} ${TRIO_ARENA_H}`}
          preserveAspectRatio="xMidYMid meet"
          shapeRendering="crispEdges"
          className="h-full w-full"
        >
          {/* 1. Cohesive Pixel-Art Terrain, Road, River, Bridges & Ground Details */}
          {activeModular ? (
            <ModularMapBase
              map={activeModular}
              bakeKey={`stage-${stage}`}
              elapsed={simSnap.elapsed}
            />
          ) : (
            <image
              href={layout.map.bgSrc}
              x="0"
              y="0"
              width={TRIO_ARENA_W}
              height={TRIO_ARENA_H}
              preserveAspectRatio="xMidYMid slice"
              style={{ imageRendering: 'pixelated' }}
            />
          )}

          {/* 2. Standing Animated Pixel Props */}
          {standingProps.map((p, i) => (
            <ModularPropSprite
              key={`prop-${i}`}
              prop={p}
              shadowRgba={propShadow}
              elapsed={simSnap.elapsed}
            />
          ))}

          {/* 3. High-Contrast Firing Range Ring */}
          {rangeOverlay ? (
            <g pointerEvents="none">
              <ellipse
                cx={rangeOverlay.cx}
                cy={rangeOverlay.cy}
                rx={rangeOverlay.rx}
                ry={rangeOverlay.ry}
                fill={rangeOverlay.theme.fill}
              />
              <ellipse
                cx={rangeOverlay.cx}
                cy={rangeOverlay.cy}
                rx={rangeOverlay.rx}
                ry={rangeOverlay.ry}
                fill="none"
                stroke={INK}
                strokeWidth="6.5"
                strokeDasharray="14 10"
                opacity="0.72"
              />
              <ellipse
                cx={rangeOverlay.cx}
                cy={rangeOverlay.cy}
                rx={rangeOverlay.rx}
                ry={rangeOverlay.ry}
                fill="none"
                stroke={rangeOverlay.theme.ring}
                strokeWidth="3.2"
                strokeDasharray="14 10"
              />
              {(() => {
                const bx = Math.max(88, Math.min(TRIO_ARENA_W - 88, rangeOverlay.cx));
                const topY = rangeOverlay.cy - rangeOverlay.ry;
                const bottomY = rangeOverlay.cy + rangeOverlay.ry;
                const by = topY < 108 ? Math.min(TRIO_ARENA_H - 96, bottomY) : topY;
                return (
                  <g transform={`translate(${Math.round(bx)}, ${Math.round(by)})`} shapeRendering="crispEdges">
                    <rect x="-64" y="-11" width="128" height="22" fill={INK} />
                    <rect x="-62" y="-9" width="124" height="18" fill={rangeOverlay.theme.badgeBg} />
                    <rect x="-60" y="-7" width="120" height="14" fill="none" stroke={rangeOverlay.theme.ring} strokeWidth="2" />
                    <text x="0" y="4" textAnchor="middle" fontSize="11" fill={rangeOverlay.theme.badgeText}>
                      {rangeOverlay.label}
                    </text>
                  </g>
                );
              })()}
            </g>
          ) : null}

          {/* 4. Spawn & Goal Markers */}
          <StartMarkerDot x={spawn.x} y={spawn.y} angleDeg={spawnAngleDeg} />
          <GoalFlagMarker
            x={base.x}
            y={base.y}
            elapsed={simSnap.elapsed}
            hitFlash={simSnap.flagHitFlash}
          />

          {/* 5. Distinct Sandstone Tower Pads + Native SVG <image> 40x48 Towers */}
          {layout.towerSlots.map((slot, idx) => {
            const isSelected = selectedSlotIdx === idx;
            const built = towers[idx] ?? null;
            const anim = simSnap.towerAnims[idx];
            const padW = 84;
            const padH = 42;
            const layers = built ? PIXEL_TOWER_LAYERS[built.typeId] : null;
            const baseIdx = layers ? Math.floor(simSnap.elapsed * 4) % layers.base.length : 0;
            const isFiringFrame = Boolean(anim && anim.fireFlashTimer > 0);
            const attackProg = anim?.attackProgress ?? -1;
            const drawProg = anim?.drawProgress ?? 0;
            const isAttacking = attackProg >= 0 || isFiringFrame || drawProg > 0.04;
            const towerFrameIdx = built
              ? resolveTowerAnimFrame(simSnap.elapsed, isFiringFrame, drawProg, 10, attackProg)
              : 0;
            const baseHref = layers ? layers.base[baseIdx] : '';
            const charHref = layers
              ? isAttacking
                ? layers.char.attack[towerFrameIdx]
                : layers.char.idle[towerFrameIdx]
              : '';

            return (
              <g
                key={`slot-${idx}`}
                transform={`translate(${slot.x}, ${slot.y})`}
                data-tower-slot={idx}
                role="button"
                tabIndex={0}
                aria-label={
                  built
                    ? `${TOWER_DEFS[built.typeId].name} cấp ${built.level} tại ô ${idx + 1}`
                    : `Ô đặt tháp số ${idx + 1}`
                }
                onClick={(e) => {
                  e.stopPropagation();
                  playHudClickSound(meta.settings.soundEnabled, isSelected ? 'soft' : 'shield');
                  setSelectedSlotIdx(isSelected ? null : idx);
                  setPreviewTypeId(null);
                }}
                className="cursor-pointer outline-none"
              >
                <g shapeRendering="crispEdges">
                  <rect x="-36" y="10" width="72" height="14" fill="rgba(22, 26, 16, 0.32)" />
                  <rect x="-42" y="14" width="84" height="6" fill="rgba(22, 26, 16, 0.24)" />
                </g>

                <image
                  href={PIXEL_TOWER_PAD_URI}
                  x={-padW / 2}
                  y={-padH / 2 + 6}
                  width={padW}
                  height={padH}
                  preserveAspectRatio="xMidYMid meet"
                  style={{ imageRendering: 'pixelated' }}
                />

                {isSelected ? (
                  <g shapeRendering="crispEdges" transform="translate(0, 4)">
                    <rect x="-44" y="-22" width="12" height="4" fill={INK} />
                    <rect x="-44" y="-22" width="4" height="12" fill={INK} />
                    <rect x="32" y="-22" width="12" height="4" fill={INK} />
                    <rect x="40" y="-22" width="4" height="12" fill={INK} />
                    <rect x="-44" y="18" width="12" height="4" fill={INK} />
                    <rect x="-44" y="10" width="4" height="12" fill={INK} />
                    <rect x="32" y="18" width="12" height="4" fill={INK} />
                    <rect x="40" y="10" width="4" height="12" fill={INK} />
                    <rect x="-42" y="-20" width="10" height="2" fill="#fff2b5" />
                    <rect x="-42" y="-20" width="2" height="10" fill="#fff2b5" />
                    <rect x="32" y="-20" width="10" height="2" fill="#fff2b5" />
                    <rect x="40" y="-20" width="2" height="10" fill="#fff2b5" />
                    <rect x="-42" y="18" width="10" height="2" fill="#fff2b5" />
                    <rect x="-42" y="10" width="2" height="10" fill="#fff2b5" />
                    <rect x="32" y="18" width="10" height="2" fill="#fff2b5" />
                    <rect x="40" y="10" width="2" height="10" fill="#fff2b5" />
                  </g>
                ) : null}

                {!built ? (
                  <g transform={`translate(0, ${-8 + plusBob})`} shapeRendering="crispEdges">
                    <rect x="-12" y="-12" width="24" height="24" fill={INK} />
                    <rect x="-10" y="-10" width="20" height="20" fill={isSelected ? '#ffdf6b' : '#eab242'} />
                    <rect x="-10" y="-10" width="20" height="2" fill="#fff4bd" />
                    <rect x="-10" y="8" width="20" height="2" fill="#9e6718" />
                    <rect x="-2" y="-6" width="4" height="12" fill={INK} />
                    <rect x="-6" y="-2" width="12" height="4" fill={INK} />
                  </g>
                ) : (
                  <g>
                    <image
                      href={baseHref}
                      x="-48"
                      y="-94"
                      width="96"
                      height="112"
                      preserveAspectRatio="xMidYMax meet"
                      style={{ imageRendering: 'pixelated' }}
                    />
                    <g transform={`scale(${anim?.facing ?? 1}, 1)`}>
                      <image
                        href={charHref}
                        x="-48"
                        y="-94"
                        width="96"
                        height="112"
                        preserveAspectRatio="xMidYMax meet"
                        style={{ imageRendering: 'pixelated' }}
                      />
                    </g>
                    <g transform="translate(0, 22)" shapeRendering="crispEdges">
                      <rect x="-22" y="-7" width="44" height="14" fill={INK} />
                      <rect x="-20" y="-5" width="40" height="10" fill="#362924" />
                      {[1, 2, 3].map((lvl) => {
                        const sx = (lvl - 2) * 12;
                        const filled = lvl <= built.level;
                        return (
                          <g key={lvl} transform={`translate(${sx}, 0)`}>
                            <rect x="-1" y="-3" width="2" height="6" fill={filled ? '#f5cc58' : '#5e524d'} />
                            <rect x="-3" y="-1" width="6" height="2" fill={filled ? '#f5cc58' : '#5e524d'} />
                            <rect x="-1" y="-1" width="2" height="2" fill={filled ? '#fff4bd' : '#7a6d67'} />
                          </g>
                        );
                      })}
                    </g>
                  </g>
                )}

                <rect x="-44" y="-56" width="88" height="86" fill="transparent" />
              </g>
            );
          })}

          {/* 6. 50-Frame Animated Pixel Enemies (idle 15 / walk 15 / attack 15 / die 5) */}
          {simSnap.enemies.map((en) => {
            const p = samplePolylineAt(roadMetrics, en.progress);
            const hpPct = Math.max(0, Math.min(1, en.hp / en.maxHp));
            const animKey = isPaused ? 'idle' : en.state === 'attack' ? 'attack' : 'walk';
            const frames = PIXEL_ENEMY_ANIMS[en.enemyKey][animKey];
            const frameIdx = resolveEnemyAnimFrame(
              animKey,
              animKey === 'attack' ? en.attackAge / 0.52 : simSnap.elapsed + en.id * 0.13,
              animKey === 'idle' ? 8 : 12,
            );
            const size = getEnemySpriteSize(en.enemyKey, en.isBoss);
            return (
              <g key={en.id} transform={`translate(${Math.round(p.x)}, ${Math.round(p.y)})`} pointerEvents="none">
                <rect x={en.isBoss ? -18 : -13} y="2" width={en.isBoss ? 36 : 26} height="6" fill="rgba(22, 18, 14, 0.34)" />
                <image
                  href={frames[frameIdx]}
                  x={-size / 2}
                  y={-size + 6}
                  width={size}
                  height={size}
                  style={{
                    imageRendering: 'pixelated',
                    filter: en.hitFlash > 0.25 ? 'brightness(2.2)' : undefined,
                  }}
                />
                {en.isBoss ? (
                  <g transform={`translate(0, ${-size - 12})`} shapeRendering="crispEdges">
                    <rect x="-8" y="2" width="16" height="6" fill="#251b18" />
                    <rect x="-6" y="0" width="4" height="4" fill="#f5cc58" />
                    <rect x="-2" y="-2" width="4" height="6" fill="#fff3b0" />
                    <rect x="2" y="0" width="4" height="4" fill="#f5cc58" />
                    <rect x="-6" y="4" width="12" height="2" fill="#b87b16" />
                  </g>
                ) : null}
                <rect x={en.isBoss ? -22 : -16} y={-size - 3} width={en.isBoss ? 44 : 32} height="6" fill={INK} />
                <rect
                  x={en.isBoss ? -20 : -14}
                  y={-size - 1}
                  width={Math.max(1, Math.round((en.isBoss ? 40 : 28) * hpPct))}
                  height="2"
                  fill={en.isBoss ? '#f5cc58' : hpPct > 0.45 ? '#70c466' : '#d9534f'}
                />
              </g>
            );
          })}

          {simSnap.dyingEnemies.map((d) => {
            const frames = PIXEL_ENEMY_ANIMS[d.enemyKey].die;
            const frameIdx = resolveEnemyAnimFrame('die', d.age / d.duration);
            const size = getEnemySpriteSize(d.enemyKey, d.isBoss);
            return (
              <g
                key={`die-${d.id}`}
                transform={`translate(${Math.round(d.x)}, ${Math.round(d.y)})`}
                opacity={Math.max(0, 1 - Math.pow(d.age / d.duration, 2)).toFixed(2)}
                pointerEvents="none"
              >
                <image
                  href={frames[frameIdx]}
                  x={-size / 2}
                  y={-size + 6}
                  width={size}
                  height={size}
                  style={{ imageRendering: 'pixelated' }}
                />
              </g>
            );
          })}

          {/* 7. Crisp Pixel Projectiles */}
          {simSnap.projectiles.map((pr) =>
            pr.kind === 'archer' ? (
              <g
                key={pr.id}
                transform={`translate(${Math.round(pr.x)}, ${Math.round(pr.y)}) rotate(${pr.angleDeg})`}
                pointerEvents="none"
              >
                <rect x="-12" y="-1" width="18" height="2" fill="#694224" />
                <rect x="6" y="-3" width="4" height="6" fill="#fff9e8" />
                <rect x="10" y="-1" width="3" height="2" fill="#d4f56b" />
                <rect x="-14" y="-3" width="3" height="6" fill="#e05850" />
              </g>
            ) : pr.kind === 'cannon' ? (
              <g key={pr.id} transform={`translate(${Math.round(pr.x)}, ${Math.round(pr.y)})`} pointerEvents="none">
                <rect x="-8" y="-8" width="16" height="16" fill={INK} />
                <rect x="-6" y="-6" width="12" height="12" fill="#3a404a" />
                <rect x="-4" y="-4" width="4" height="4" fill="#9aa6b5" />
                <rect x="2" y="-9" width="4" height="4" fill="#ffdf6b" />
              </g>
            ) : (
              <g key={pr.id} transform={`translate(${Math.round(pr.x)}, ${Math.round(pr.y)})`} pointerEvents="none">
                <rect x="-6" y="-6" width="12" height="12" fill="#1e74ab" />
                <rect x="-4" y="-4" width="8" height="8" fill="#91ecff" />
                <rect x="-2" y="-2" width="4" height="4" fill="#f5feff" />
              </g>
            ),
          )}

          {/* 8. Blocky Pixel Explosions (Cannon AoE Splash Ring + Fire), Magic Bursts & Sparks */}
          {simSnap.blasts.map((b) => {
            const t = Math.min(1, b.age / b.duration);
            const s = Math.max(4, Math.round(b.radius * (0.45 + t * 0.6)));
            const opacity = Math.max(0, 1 - t);
            if (b.kind === 'explosion') {
              return (
                <g key={b.id} transform={`translate(${Math.round(b.x)}, ${Math.round(b.y)})`} opacity={opacity} pointerEvents="none">
                  {/* Clear AoE splash shockwave ring showing exact damage radius */}
                  <ellipse
                    cx="0"
                    cy="0"
                    rx={Math.round(b.radius * (0.65 + t * 0.4))}
                    ry={Math.round(b.radius * 0.72 * (0.65 + t * 0.4))}
                    fill="rgba(242, 120, 46, 0.24)"
                    stroke="#ffdf6b"
                    strokeWidth="4"
                  />
                  <rect x={-s * 0.75} y={-s * 0.45} width={s * 1.5} height={s * 0.9} fill="#f2782e" />
                  <rect x={-s * 0.45} y={-s * 0.75} width={s * 0.9} height={s * 1.5} fill="#ffdf6b" />
                  <rect x={-s * 0.22} y={-s * 0.22} width={s * 0.44} height={s * 0.44} fill="#fff9e6" />
                </g>
              );
            }
            if (b.kind === 'magic') {
              return (
                <g key={b.id} transform={`translate(${Math.round(b.x)}, ${Math.round(b.y)})`} opacity={opacity} pointerEvents="none">
                  <rect x={-s} y={-s} width={s * 2} height={s * 2} fill="none" stroke="#91ecff" strokeWidth="4" />
                  <rect x={-s * 0.4} y={-s * 0.4} width={s * 0.8} height={s * 0.8} fill="#f5feff" />
                </g>
              );
            }
            return (
              <rect
                key={b.id}
                x={Math.round(b.x - s / 2)}
                y={Math.round(b.y - s / 2)}
                width={s}
                height={s}
                fill="#ffdf6b"
                opacity={opacity}
                pointerEvents="none"
              />
            );
          })}

          {/* 9. Large Tactile Pixel Skull Wave-Call Button (20s cooldown or wave clear gate) */}
          {showWaveCallButton ? (
            <g
              transform={`translate(${callBtnX}, ${callBtnY})`}
              data-wave-call={nextWaveNumber}
              data-wave-ready={waveCallStatus.canCall ? 'true' : 'false'}
              role="button"
              tabIndex={0}
              aria-disabled={!waveCallStatus.canCall}
              aria-label={
                waveCallStatus.canCall
                  ? `Gọi đợt ${nextWaveNumber}`
                  : `Đợt ${nextWaveNumber} đang hồi ${waveCallStatus.cooldownRemaining} giây`
              }
              onClick={(e) => {
                e.stopPropagation();
                handleCallNextWave();
              }}
              className={`${waveCallStatus.canCall ? 'cursor-pointer' : 'cursor-not-allowed'} outline-none`}
              shapeRendering="crispEdges"
            >
              {/* Outer pulsing golden ring ONLY when ready */}
              {waveCallStatus.canCall ? (
                <rect
                  x={-33 - Math.round(wavePulse * 7)}
                  y={-33 - Math.round(wavePulse * 7)}
                  width={66 + Math.round(wavePulse * 14)}
                  height={66 + Math.round(wavePulse * 14)}
                  fill="none"
                  stroke="#ffdf6b"
                  strokeWidth="4"
                  opacity={(0.88 - wavePulse * 0.56).toFixed(2)}
                />
              ) : null}

              {/* Large 58x58 beveled medieval crimson/iron skull shield */}
              <rect x="-29" y="-29" width="58" height="58" fill={INK} />
              <rect
                x="-25"
                y="-25"
                width="50"
                height="50"
                fill={waveCallStatus.canCall ? '#c93b34' : '#4b403c'}
              />
              {/* Cooldown vertical recharge fill when waiting */}
              {waveCallStatus.lockedByCooldown ? (
                (() => {
                  const pct = Math.max(0, Math.min(1, 1 - waveCooldown / WAVE_CALL_COOLDOWN_SEC));
                  const fillH = Math.round(50 * pct);
                  return fillH > 0 ? (
                    <rect x="-25" y={25 - fillH} width="50" height={fillH} fill="#7d3b32" />
                  ) : null;
                })()
              ) : null}
              <rect
                x="-25"
                y="-25"
                width="50"
                height="5"
                fill={waveCallStatus.canCall ? '#f07268' : '#73645e'}
              />
              <rect
                x="-25"
                y="20"
                width="50"
                height="5"
                fill={waveCallStatus.canCall ? '#7d1f1b' : '#2e2522'}
              />

              {/* Large detailed 24x24 Pixel Skull Icon */}
              <g opacity={waveCallStatus.canCall ? '1' : '0.68'}>
                <rect x="-10" y="-16" width="20" height="4" fill={INK} />
                <rect x="-14" y="-12" width="28" height="14" fill={INK} />
                <rect x="-10" y="-12" width="20" height="12" fill="#fff3d6" />
                <rect x="-12" y="-10" width="24" height="8" fill="#fff3d6" />
                <rect x="-10" y="-12" width="20" height="3" fill="#fffdf5" />
                {/* Dark brow & big expressive eyes */}
                <rect x="-8" y="-6" width="5" height="5" fill={INK} />
                <rect x="3" y="-6" width="5" height="5" fill={INK} />
                {waveCallStatus.canCall ? (
                  <>
                    <rect x="-6" y="-4" width="2" height="2" fill="#ff5e4d" />
                    <rect x="5" y="-4" width="2" height="2" fill="#ff5e4d" />
                  </>
                ) : null}
                {/* Nose cavity & jaw teeth */}
                <rect x="-2" y="0" width="4" height="3" fill={INK} />
                <rect x="-8" y="2" width="16" height="8" fill={INK} />
                <rect x="-6" y="3" width="12" height="5" fill="#e8d8b5" />
                <rect x="-3" y="4" width="2" height="4" fill={INK} />
                <rect x="1" y="4" width="2" height="4" fill={INK} />
              </g>

              {/* Wide legible label plate under skull: Ready -> "Đợt X" | Locked -> "Chờ 18s" */}
              <rect x="-42" y="30" width="84" height="20" fill={INK} />
              <rect
                x="-39"
                y="33"
                width="78"
                height="14"
                fill={waveCallStatus.canCall ? '#eab242' : '#3b302b'}
              />
              <text
                x="0"
                y="43.5"
                textAnchor="middle"
                fontSize="11"
                fill={waveCallStatus.canCall ? INK : '#e6d8c3'}
              >
                {waveCallStatus.canCall
                  ? `Đợt ${nextWaveNumber}`
                  : `Chờ ${waveCallStatus.cooldownRemaining}s`}
              </text>

              {earlyBonus > 0 ? (
                <g transform="translate(0, -40)">
                  <rect x="-26" y="-8" width="52" height="15" fill={INK} />
                  <rect x="-24" y="-6" width="48" height="11" fill="#376b36" />
                  <text x="0" y="3" textAnchor="middle" fontSize="10" fill="#f4ffd6">
                    +{earlyBonus}v
                  </text>
                </g>
              ) : null}
              <rect x="-44" y="-44" width="88" height="96" fill="transparent" />
            </g>
          ) : null}

          {/* 10. Crisp Pixel Damage & Gold Popups */}
          {simSnap.pops.map((pop) => {
            const t = Math.min(1, pop.age / pop.duration);
            return (
              <text
                key={pop.id}
                x={Math.round(pop.x)}
                y={Math.round(pop.y - t * 24)}
                textAnchor="middle"
                fontSize="16"
                fill={pop.color}
                stroke={INK}
                strokeWidth="4"
                paintOrder="stroke"
                opacity={Math.max(0, 1 - t * 0.9)}
                pointerEvents="none"
              >
                {pop.text}
              </text>
            );
          })}
        </svg>
      </div>

      {/* Bottom Tower Build / Upgrade Dock (ONLY shown when a tower or build pad is actively selected) */}
      {selectedSlotIdx !== null ? (
        <footer
          className="pointer-events-none fixed inset-x-0 bottom-1.5 z-[1100] flex items-center justify-center px-2 sm:bottom-2"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          {!selectedTower ? (
            <div className="pixel-panel pointer-events-auto flex max-w-[97vw] items-center gap-1.5 px-2 py-1.5 sm:gap-2.5 sm:px-3 sm:py-2">
              {TOWER_LIST.map((def) => {
                const eqRarity = meta.equippedRarity[def.id] ?? 'common';
                const rarityDef = TOWER_RARITIES[eqRarity];
                const cost = getTowerBuildCost(def.id, eqRarity);
                const stats1 = applyMetaToTowerStats(
                  getTowerStatsAtLevel(def.id, 1, eqRarity),
                  def.id,
                  meta,
                );
                const affordable = gold >= cost;
                const isPreviewing = previewTypeId === def.id;

                return (
                  <button
                    key={def.id}
                    type="button"
                    disabled={!affordable}
                    onMouseEnter={() => setPreviewTypeId(def.id)}
                    onMouseLeave={() => setPreviewTypeId(null)}
                    onFocus={() => setPreviewTypeId(def.id)}
                    onClick={() => handleBuild(def.id)}
                    aria-label={`Dựng ${def.name} giá ${cost} vàng`}
                    className={`${
                      isPreviewing ? 'pixel-btn-gold' : 'pixel-btn'
                    } flex shrink-0 cursor-pointer items-center gap-1.5 px-2 py-1 text-left disabled:cursor-not-allowed disabled:opacity-45 sm:gap-2 sm:px-2.5 sm:py-1.5`}
                  >
                    <span className="h-10 w-8 shrink-0 sm:h-11 sm:w-9">
                      <TowerUnit typeId={def.id} level={1} rarity={eqRarity} compact />
                    </span>
                    <div className="flex flex-col leading-tight">
                      <span className="flex items-center gap-1 whitespace-nowrap text-xs text-[#251b18] sm:text-sm">
                        <span>{def.name}</span>
                        {eqRarity !== 'common' ? (
                          <span
                            className="hidden border border-[#251b18] px-1 text-[9px] sm:inline-block"
                            style={{ backgroundColor: '#362924', color: rarityDef.color }}
                          >
                            {rarityDef.shortLabel}
                          </span>
                        ) : null}
                      </span>
                      <span className="hidden items-center gap-2 whitespace-nowrap text-[10px] text-[#59463f] md:flex">
                        <span className="inline-flex items-center gap-0.5">
                          <PixelSword className="h-2.5 w-2.5" />
                          {stats1.damage}
                        </span>
                        <span className="inline-flex items-center gap-0.5">
                          <PixelTarget className="h-2.5 w-2.5" />
                          {stats1.range}
                        </span>
                        {def.id === 'cannon' ? (
                          <span className="text-[#8c4b18]">Nổ lan</span>
                        ) : def.id === 'archer' ? (
                          <span className="text-[#376b36]">Xa</span>
                        ) : (
                          <span className="text-[#1e5b8a]">Vừa</span>
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#8a5b10]">
                        <PixelCoin className="h-3 w-3" />
                        {cost}
                      </span>
                    </div>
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
                className="pixel-btn-dark flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center"
              >
                <PixelClose className="h-3 w-3" color="#fff9e8" />
              </button>
            </div>
          ) : (
            (() => {
              const def = TOWER_DEFS[selectedTower.typeId];
              const rarityDef = TOWER_RARITIES[selectedTower.rarity];
              const stats = applyMetaToTowerStats(
                getTowerStatsAtLevel(selectedTower.typeId, selectedTower.level, selectedTower.rarity),
                selectedTower.typeId,
                meta,
              );
              const upgradeCost = getUpgradeCost(selectedTower);
              const refund = getSellRefund(selectedTower);
              const canUpgrade = upgradeCost !== null && gold >= upgradeCost;

              return (
                <div className="pixel-panel pointer-events-auto flex max-w-[97vw] items-center gap-2 px-2.5 py-1.5 sm:gap-3 sm:px-3.5 sm:py-2">
                  <span className="h-10 w-8 shrink-0 sm:h-12 sm:w-10">
                    <TowerUnit
                      typeId={selectedTower.typeId}
                      level={selectedTower.level}
                      rarity={selectedTower.rarity}
                      compact
                    />
                  </span>
                  <div className="flex flex-col leading-tight">
                    <span className="flex items-center gap-1.5 whitespace-nowrap text-xs text-[#251b18] sm:text-sm">
                      <span>
                        {def.name} · Cấp {selectedTower.level}/3
                      </span>
                      <span
                        className="pixel-chip hidden px-1.5 py-[1px] text-[10px] sm:inline-block"
                        style={{ backgroundColor: '#362924', color: rarityDef.color }}
                      >
                        {rarityDef.shortLabel}
                      </span>
                    </span>
                    <span className="flex flex-wrap items-center gap-2 whitespace-nowrap text-[10.5px] text-[#59463f] sm:text-xs">
                      <span className="inline-flex items-center gap-0.5">
                        <PixelSword className="h-3 w-3" />
                        ST {stats.damage}
                      </span>
                      <span className="inline-flex items-center gap-0.5">
                        <PixelTarget className="h-3 w-3" />
                        Tầm {stats.range}
                      </span>
                      <span className="inline-flex items-center gap-0.5">
                        <PixelBolt className="h-3 w-2.5" color="#c9841c" />
                        {stats.fireRate}/s
                      </span>
                      {selectedTower.typeId === 'cannon' && stats.splashRadius ? (
                        <span className="hidden text-[#8c4b18] sm:inline">
                          Nổ {stats.splashRadius}
                        </span>
                      ) : null}
                    </span>
                  </div>

                  {upgradeCost !== null ? (
                    <button
                      type="button"
                      disabled={!canUpgrade}
                      onClick={handleUpgrade}
                      className="pixel-btn-green inline-flex shrink-0 cursor-pointer items-center gap-1 px-2 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-45 sm:px-3 sm:text-sm"
                    >
                      <PixelArrowUp className="h-3 w-3" color="#fff9e8" />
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
                    className="pixel-btn-danger inline-flex shrink-0 cursor-pointer items-center gap-1 px-2 py-1.5 text-xs sm:px-3 sm:text-sm"
                  >
                    <PixelTrash className="h-3 w-3" color="#fff9e8" />
                    <span className="whitespace-nowrap">+{refund}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedSlotIdx(null)}
                    aria-label="Đóng thông tin tháp"
                    className="pixel-btn-dark flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center"
                  >
                    <PixelClose className="h-3 w-3" color="#fff9e8" />
                  </button>
                </div>
              );
            })()
          )}
        </footer>
      ) : null}

      {/* Clean Pause / Battle Menu Modal (Tiếp tục, Chơi lại, Âm thanh, Về bản đồ) */}
      {isPaused && outcome === 'playing' ? (
        <div
          className="fixed inset-0 z-[1280] flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(20, 14, 12, 0.72)' }}
          onClick={() => setIsPaused(false)}
        >
          <div
            className="pixel-panel flex w-[min(90vw,340px)] flex-col gap-2.5 px-5 py-4 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-xl text-[#251b18]">TẠM DỪNG</h2>
            <p className="text-xs text-[#695348]">
              Màn {wavePlan.stage} · {wavePlan.chapterName}
            </p>

            <button
              type="button"
              onClick={() => {
                playHudClickSound(meta.settings.soundEnabled, 'shield');
                setIsPaused(false);
              }}
              className="pixel-btn-green inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 text-sm"
            >
              <PixelPlay className="h-3.5 w-3.5" color="#fff9e8" />
              <span>Tiếp tục</span>
            </button>

            <button
              type="button"
              onClick={handleRestart}
              className="pixel-btn inline-flex h-9 w-full cursor-pointer items-center justify-center gap-2 text-xs sm:text-sm"
            >
              <PixelRefresh className="h-3.5 w-3.5" color="#251b18" />
              <span>Chơi lại màn này</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const nextSound = !meta.settings.soundEnabled;
                if (nextSound) playHudClickSound(true, 'soft');
                applyMetaUpdate(updatePlayerSettings(meta, { soundEnabled: nextSound }));
              }}
              className="pixel-btn inline-flex h-9 w-full cursor-pointer items-center justify-center gap-2 text-xs sm:text-sm"
            >
              {meta.settings.soundEnabled ? (
                <PixelVolumeOn className="h-3.5 w-3.5" color="#376b36" />
              ) : (
                <PixelVolumeOff className="h-3.5 w-3.5" color="#a83630" />
              )}
              <span>Âm thanh: {meta.settings.soundEnabled ? 'Bật' : 'Tắt'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playHudClickSound(meta.settings.soundEnabled, 'soft');
                onBackToMap();
              }}
              className="pixel-btn-dark inline-flex h-9 w-full cursor-pointer items-center justify-center gap-2 text-xs sm:text-sm"
            >
              <PixelArrowLeft className="h-3 w-3.5" color="#fff9e8" />
              <span>Về bản đồ</span>
            </button>
          </div>
        </div>
      ) : null}

      {/* Victory / Defeat Medieval Pixel Modal */}
      {outcome !== 'playing' ? (
        <div
          className="fixed inset-0 z-[1300] flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(22, 16, 14, 0.72)' }}
        >
          <div className="pixel-panel flex w-[min(92vw,420px)] flex-col items-center gap-3 px-5 py-5 text-center sm:px-7 sm:py-6">
            {outcome === 'victory' ? (
              <>
                <div className="flex items-center gap-1.5">
                  <PixelCrown className="h-5 w-6" color="#f5cc58" />
                  <h2 className="pixel-text-shadow-light text-2xl text-[#251b18] sm:text-3xl">
                    CHIẾN THẮNG!
                  </h2>
                  <PixelCrown className="h-5 w-6" color="#f5cc58" />
                </div>

                {/* 3 Earned Pixel Stars + Gem Reward */}
                <div className="flex items-center justify-center gap-2 py-1" aria-label={`Đạt ${earnedStars} sao`}>
                  {[1, 2, 3].map((idx) => (
                    <PixelStar
                      key={idx}
                      filled={idx <= earnedStars}
                      className="h-8 w-8 sm:h-9 sm:w-9"
                    />
                  ))}
                </div>

                {earnedGems > 0 ? (
                  <div className="pixel-panel-dark inline-flex items-center gap-1.5 px-3 py-1 text-xs text-[#9ce4ff]">
                    <PixelGem className="h-3.5 w-3.5" />
                    <span>+{earnedGems} Ngọc</span>
                  </div>
                ) : null}

                <p className="text-xs leading-relaxed text-[#59463f] sm:text-sm">
                  {wavePlan.victoryEpilogue}
                </p>
              </>
            ) : (
              <>
                <h2 className="text-2xl text-[#a83630] sm:text-3xl">THẤT BẠI</h2>
                <p className="text-xs leading-relaxed text-[#59463f] sm:text-sm">
                  Lá cờ {wavePlan.chapterName} đã bị chọc thủng. Hãy nâng cấp thêm tháp và thử lại!
                </p>
              </>
            )}

            {/* Compact Stats Grid */}
            <div className="pixel-inset grid w-full grid-cols-4 gap-1.5 px-2.5 py-2 text-center">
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
                  {currentWave}/{totalWaves}
                </div>
              </div>
            </div>

            <div className="flex w-full items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleRestart}
                className="pixel-btn inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 px-3 text-xs sm:text-sm"
              >
                <PixelRefresh className="h-3.5 w-3.5" color="#251b18" />
                <span className="whitespace-nowrap">Chơi lại</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playHudClickSound(meta.settings.soundEnabled, 'soft');
                  onBackToMap();
                }}
                className="pixel-btn-dark inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 px-3 text-xs sm:text-sm"
              >
                <PixelArrowLeft className="h-3 w-3.5" color="#fff9e8" />
                <span className="whitespace-nowrap">Bản đồ</span>
              </button>

              {outcome === 'victory' && stage < TOTAL_STAGES ? (
                <button
                  type="button"
                  onClick={() => {
                    playHudClickSound(meta.settings.soundEnabled, 'shield');
                    onChangeStage(stage + 1);
                  }}
                  className="pixel-btn-green inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 px-3 text-xs sm:text-sm"
                >
                  <PixelPlay className="h-3 w-3" color="#fff9e8" />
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
