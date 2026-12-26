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
import { TOTAL_STAGES } from '../game/chapterMapData';
import { prebakeModularStage } from '../game/modularMapBaker';
import {
  applyMetaToTowerStats,
  computeStageGemReward,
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
  TOWER_DEFS,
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
import {
  BattlefieldCanvas,
  type BattleSimState,
  type LiveEnemy,
  type TowerAnimState,
} from './BattlefieldCanvas';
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

type MatchOutcome = 'playing' | 'victory' | 'defeat';

interface StagePreviewScreenProps {
  stage: number;
  meta?: PlayerMetaState;
  onUpdateMeta?: (next: PlayerMetaState) => void;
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
  crossbow: {
    fill: 'rgba(109, 232, 156, 0.22)',
    ring: '#8df5b4',
    badgeBg: '#235e44',
    badgeText: '#e6fff0',
  },
  cannon: {
    fill: 'rgba(245, 166, 66, 0.22)',
    ring: '#ffdf78',
    badgeBg: '#8c4b18',
    badgeText: '#fff5cc',
  },
  mortar: {
    fill: 'rgba(255, 122, 41, 0.24)',
    ring: '#ffad66',
    badgeBg: '#7a2b16',
    badgeText: '#fff0e0',
  },
  mage: {
    fill: 'rgba(82, 200, 247, 0.22)',
    ring: '#9cf0ff',
    badgeBg: '#1e5b8a',
    badgeText: '#e6fbff',
  },
  frost: {
    fill: 'rgba(79, 209, 255, 0.24)',
    ring: '#b8f3ff',
    badgeBg: '#18547a',
    badgeText: '#ebfaff',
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
  const activeBackdrop = layout.modular ? layout.modular.biome.backdropHex : layout.map.backdropHex;

  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number | null>(null);
  const [previewTypeId, setPreviewTypeId] = useState<TowerTypeId | null>(null);
  const [gold, setGold] = useState<number>(() =>
    getEffectiveStartingGold(wavePlan.startingGold, meta),
  );
  const [hp, setHp] = useState<number>(wavePlan.maxHp);
  const [towers, setTowers] = useState<Record<number, BuiltTower>>({});
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [speedMult, setSpeedMult] = useState<1 | 2>(() => meta.settings.defaultSpeed);
  const [currentWave, setCurrentWave] = useState<number>(0);
  const [waveCooldown, setWaveCooldown] = useState<number>(0);
  const [enemiesAlive, setEnemiesAlive] = useState<number>(0);
  const [queuePending, setQueuePending] = useState<number>(0);
  const [kills, setKills] = useState<number>(0);
  const [outcome, setOutcome] = useState<MatchOutcome>('playing');
  const [earnedStars, setEarnedStars] = useState<1 | 2 | 3>(3);
  const [earnedGems, setEarnedGems] = useState<number>(0);
  const [waveBanner, setWaveBanner] = useState<string | null>(null);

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
  const aliveRef = useRef(enemiesAlive);
  const metaRef = useRef(meta);
  metaRef.current = meta;
  const applyMetaRef = useRef(applyMetaUpdate);
  applyMetaRef.current = applyMetaUpdate;

  const simRef = useRef<BattleSimState>({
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
    bannerTimer: 0,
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
      s.bannerTimer = 0;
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
    s.bannerTimer = 3.0;
  }, [spawn.x, spawn.y]);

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

        if (!pausedRef.current && outcomeRef.current === 'playing') {
          const metrics = metricsRef.current;
          const activeTowers = towersRef.current;

          // 1. Drain wave spawn queue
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

          // 2. Advance marching enemies
          let hpLost = 0;
          let goldEarned = 0;
          let killsGained = 0;
          const survivingEnemies: LiveEnemy[] = [];

          for (const en of s.enemies) {
            en.hitFlash = Math.max(0, en.hitFlash - dt * 4.5);
            if ((en.slowTimer ?? 0) > 0) {
              en.slowTimer = Math.max(0, (en.slowTimer ?? 0) - dt);
              if (en.slowTimer <= 0) en.slowFactor = 1;
            }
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

            const slowMult = (en.slowTimer ?? 0) > 0 ? en.slowFactor ?? 1 : 1;
            en.progress += en.speed * slowMult * dt;
            if (en.progress >= 0.985) {
              en.progress = 0.985;
              en.state = 'attack';
              en.attackAge = 0;
            }
            survivingEnemies.push(en);
          }
          s.enemies = survivingEnemies;

          if (s.enemies.length !== aliveRef.current) {
            aliveRef.current = s.enemies.length;
            setEnemiesAlive(s.enemies.length);
          }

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

                for (const t of targets) {
                  if (tower.typeId === 'archer' || tower.typeId === 'crossbow') {
                    s.projectiles.push({
                      id: s.nextId++,
                      kind: tower.typeId,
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
                      duration: tower.typeId === 'crossbow' ? 0.21 : 0.24,
                      damage: stats.damage,
                      splashRadius: 0,
                    });
                  } else if (tower.typeId === 'cannon' || tower.typeId === 'mortar') {
                    s.projectiles.push({
                      id: s.nextId++,
                      kind: tower.typeId,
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
                      duration: tower.typeId === 'mortar' ? 0.62 : 0.44,
                      damage: stats.damage,
                      splashRadius: stats.splashRadius ?? (tower.typeId === 'mortar' ? 78 : 58),
                    });
                  } else {
                    s.projectiles.push({
                      id: s.nextId++,
                      kind: tower.typeId,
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
                      duration: tower.typeId === 'frost' ? 0.30 : 0.32,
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

          // 4. Advance homing projectiles + Cannon/Mortar AoE splash + Frost slow
          const survivingProj = [];
          for (const p of s.projectiles) {
            p.progress += dt / p.duration;
            const isBomb = p.kind === 'cannon' || p.kind === 'mortar';
            if (p.targetId !== null) {
              const liveEnemy = s.enemies.find((en) => en.id === p.targetId);
              if (liveEnemy) {
                const ep = samplePolylineAt(metrics, liveEnemy.progress);
                p.targetX = ep.x;
                p.targetY = ep.y - (isBomb ? 6 : 10);
              }
            }
            const arc =
              p.kind === 'mortar'
                ? -Math.sin(Math.min(1, p.progress) * Math.PI) * 96
                : p.kind === 'cannon'
                  ? -Math.sin(Math.min(1, p.progress) * Math.PI) * 62
                  : 0;
            const t = Math.min(1, p.progress);
            const nx = p.startX + (p.targetX - p.startX) * t;
            const ny = p.startY + (p.targetY - p.startY) * t + arc;
            p.angleDeg = (Math.atan2(ny - p.y, nx - p.x) * 180) / Math.PI;
            p.x = nx;
            p.y = ny;

            if (p.progress >= 1) {
              if (isBomb) {
                const isMortar = p.kind === 'mortar';
                s.blasts.push({
                  id: s.nextId++,
                  kind: isMortar ? 'mortar' : 'explosion',
                  x: p.targetX,
                  y: p.targetY,
                  radius: p.splashRadius,
                  age: 0,
                  duration: isMortar ? 0.46 : 0.38,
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
                  color: isMortar ? '#ffad66' : '#ffdf6b',
                  age: 0,
                  duration: 0.65,
                });
              } else {
                const isFrost = p.kind === 'frost';
                s.blasts.push({
                  id: s.nextId++,
                  kind: isFrost ? 'frost' : p.kind === 'mage' ? 'magic' : 'spark',
                  x: p.targetX,
                  y: p.targetY,
                  radius: isFrost ? 28 + p.level * 5 : p.kind === 'mage' ? 24 + p.level * 5 : 12,
                  age: 0,
                  duration: isFrost ? 0.32 : p.kind === 'mage' ? 0.28 : 0.18,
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
                  if (isFrost) {
                    const frostLvl = TOWER_DEFS.frost.levels[p.level - 1];
                    const nextSlow = frostLvl.slowFactor ?? 0.65;
                    const nextDur = frostLvl.slowDuration ?? 2.0;
                    hitEnemy.slowFactor =
                      (hitEnemy.slowTimer ?? 0) > 0
                        ? Math.min(hitEnemy.slowFactor ?? 1, nextSlow)
                        : nextSlow;
                    hitEnemy.slowTimer = Math.max(hitEnemy.slowTimer ?? 0, nextDur);
                  }
                  s.pops.push({
                    id: s.nextId++,
                    x: p.targetX,
                    y: p.targetY - 18,
                    text: `-${p.damage}`,
                    color: isFrost
                      ? '#b8f3ff'
                      : p.kind === 'mage'
                        ? '#91ecff'
                        : p.kind === 'crossbow'
                          ? '#9ef5bc'
                          : '#fff9e8',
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

          // 5. Wave-call cooldown (updates React state only when integer second ticks!)
          const waveCleared =
            currentWaveRef.current > 0 && s.spawnQueue.length === 0 && s.enemies.length === 0;
          const nextCd = advanceWaveCooldown(s.waveCooldown, dt, waveCleared);
          s.waveCooldown = nextCd;
          const cdDisplay = nextCd > 0 ? Math.ceil(nextCd) : 0;
          if (cdDisplay !== s.lastCooldownDisplay) {
            s.lastCooldownDisplay = cdDisplay;
            setWaveCooldown(nextCd);
          }

          // 6. Victory check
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
            const gemReward = computeStageGemReward(
              wavePlanRef.current.stage,
              stars,
              isFirstClear,
            );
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
    enemiesAlive,
    queuePending,
  });
  const showWaveCallButton = outcome === 'playing' && currentWave < totalWaves;
  const nextWaveNumber = waveCallStatus.nextWaveNumber ?? currentWave + 1;
  const isWaveActive = enemiesAlive > 0 || queuePending > 0;
  const earlyBonus =
    waveCallStatus.canCall && currentWave > 0 && isWaveActive ? getEarlyCallBonus(nextWaveNumber) : 0;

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
    const showType = previewTypeId ?? meta.equippedSquad[0] ?? 'archer';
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
      label: '',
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

  const callBtnX = Math.max(58, Math.min(TRIO_ARENA_W - 58, Math.round(spawn.x)));
  const callBtnY = Math.max(72, Math.min(TRIO_ARENA_H - 96, Math.round(spawn.y - 44)));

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
      {/* Non-overlapping dedicated slim top HUD bar (ZERO overlap with trees/pads/wave button!) */}
      <header className="relative z-[1100] flex h-[38px] shrink-0 items-center justify-between gap-1.5 border-b-2 border-[#251b18] bg-[#2a201c] px-2 sm:h-[44px] sm:px-3.5">
        <div className="flex items-center gap-1.5">
          <div className="pixel-panel-dark flex h-[28px] items-center gap-1 px-2 text-xs text-[#ffdf6b] sm:h-[32px] sm:gap-1.5 sm:px-2.5 sm:text-sm">
            <PixelCoin className="h-4 w-4 shrink-0" />
            <span className="tabular-nums">{gold}</span>
          </div>

          <div
            className={`pixel-panel-dark flex h-[28px] items-center gap-1 px-2 text-xs sm:h-[32px] sm:gap-1.5 sm:px-2.5 sm:text-sm ${
              hp <= 5 ? 'text-[#ff7878]' : 'text-[#fff3e6]'
            }`}
          >
            <PixelHeart className="h-4 w-4 shrink-0" color={hp <= 5 ? '#ff5252' : '#d94545'} />
            <span className="tabular-nums">
              {hp}/{wavePlan.maxHp}
            </span>
          </div>
        </div>

        <div className="pixel-panel flex h-[28px] items-center gap-1 px-2.5 sm:h-[32px] sm:px-3.5">
          <span className="whitespace-nowrap text-xs text-[#251b18] sm:text-sm">
            Màn {wavePlan.stage} · Đợt {currentWave}/{totalWaves}
          </span>
          <span className="hidden text-[#786157] md:inline">·</span>
          <span className="hidden whitespace-nowrap text-xs text-[#59463f] md:inline sm:text-sm">
            {wavePlan.chapterName}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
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
            } flex h-[28px] min-w-[34px] cursor-pointer items-center justify-center px-1.5 text-xs tabular-nums sm:h-[32px] sm:min-w-[38px] sm:text-sm`}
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
            } flex h-[28px] w-[28px] cursor-pointer items-center justify-center sm:h-[32px] sm:w-[32px]`}
          >
            {isPaused ? (
              <PixelPlay className="h-3.5 w-3.5" color="#251b18" />
            ) : (
              <PixelPause className="h-3.5 w-3.5" color="#fff9e8" />
            )}
          </button>
        </div>
      </header>

      {/* Brief wave announcement banner */}
      {waveBanner && outcome === 'playing' ? (
        <div className="pointer-events-none fixed inset-x-0 top-[44px] z-[1050] flex justify-center px-3 sm:top-[52px]">
          <div className="pixel-panel-dark max-w-[92vw] px-3 py-1 text-center text-[11px] text-[#fff3b0] sm:text-xs">
            {waveBanner}
          </div>
        </div>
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
        onSelectSlot={(idx) => {
          playHudClickSound(
            meta.settings.soundEnabled,
            selectedSlotIdx === idx ? 'soft' : 'shield',
          );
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
                  className="pixel-panel pointer-events-auto absolute z-[1200] flex max-w-[92%] items-center gap-1 p-1 shadow-[0_6px_0_rgba(24,18,14,0.45)] sm:gap-1.5 sm:p-1.5 [@media(max-height:480px)]:gap-0.5 [@media(max-height:480px)]:p-1"
                >
                  {squadIds.map((tid) => {
                    const def = TOWER_DEFS[tid];
                    const eqRarity = meta.equippedRarity[tid] ?? 'common';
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
                        } flex w-[54px] shrink-0 cursor-pointer flex-col items-center gap-0.5 px-1 py-1 text-center disabled:cursor-not-allowed disabled:opacity-45 sm:w-[62px] [@media(max-height:480px)]:w-[44px] [@media(max-height:480px)]:px-0.5 [@media(max-height:480px)]:py-0.5`}
                      >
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
                    className="pixel-btn-dark ml-0.5 flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center self-start sm:h-7 sm:w-7 [@media(max-height:480px)]:h-5 [@media(max-height:480px)]:w-5"
                  >
                    <PixelClose className="h-3 w-3 [@media(max-height:480px)]:h-2.5 [@media(max-height:480px)]:w-2.5" color="#fff9e8" />
                  </button>
                </div>
              );
            })()
          ) : null
        }
      />

      {/* Sleek Single-Row Upgrade / Sell Bar (ONLY shown when an existing tower is selected) */}
      {selectedSlotIdx !== null && selectedTower ? (
        <footer
          className="pointer-events-none fixed inset-x-0 bottom-1.5 z-[1100] flex items-center justify-center px-2 sm:bottom-2"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          {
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
                <div className="pixel-panel pointer-events-auto flex max-w-[98vw] items-center gap-2 px-2.5 py-1 sm:gap-3 sm:px-3.5 sm:py-1.5">
                  <span className="h-9 w-9 shrink-0 sm:h-11 sm:w-11">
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
                    <span className="flex items-center gap-2 whitespace-nowrap text-[10.5px] text-[#59463f] sm:text-xs">
                      <span className="inline-flex items-center gap-0.5">
                        <PixelSword className="h-3.5 w-3.5" />
                        {stats.damage}
                      </span>
                      <span className="inline-flex items-center gap-0.5">
                        <PixelTarget className="h-3.5 w-3.5" />
                        {stats.range}
                      </span>
                      <span className="inline-flex items-center gap-0.5">
                        <PixelBolt className="h-3.5 w-3.5" color="#c9841c" />
                        {stats.fireRate}/s
                      </span>
                    </span>
                  </div>

                  {upgradeCost !== null ? (
                    <button
                      type="button"
                      disabled={!canUpgrade}
                      onClick={handleUpgrade}
                      className="pixel-btn-green inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 px-2 text-xs disabled:cursor-not-allowed disabled:opacity-65 disabled:brightness-90 sm:h-9 sm:px-3 sm:text-sm"
                    >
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
                    className="pixel-btn-danger inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 px-2 text-xs sm:h-9 sm:px-3 sm:text-sm"
                  >
                    <PixelTrash className="h-3.5 w-3.5" color="#fff9e8" />
                    <span className="whitespace-nowrap">+{refund}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedSlotIdx(null)}
                    aria-label="Đóng thông tin tháp"
                    className="pixel-btn-dark flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center"
                  >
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
          className="fixed inset-0 z-[1280] flex items-center justify-center p-2.5 sm:p-4"
          style={{ backgroundColor: 'rgba(20, 14, 12, 0.72)' }}
          onClick={() => setIsPaused(false)}
        >
          <div
            className="pixel-panel flex max-h-[92dvh] w-[min(92vw,360px)] flex-col gap-2 overflow-y-auto px-4 py-3.5 text-center sm:gap-2.5 sm:px-5 sm:py-4"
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
                <PixelPlay className="h-4 w-4" color="#fff9e8" />
                <span>Tiếp tục</span>
              </button>

              <button
                type="button"
                onClick={handleRestart}
                className="pixel-btn inline-flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 text-xs sm:text-sm"
              >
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
                <PixelArrowLeft className="h-4 w-4" color="#fff9e8" />
                <span>Về sảnh</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Landscape-safe Victory / Defeat Modal */}
      {outcome !== 'playing' ? (
        <div
          className="fixed inset-0 z-[1300] flex items-center justify-center p-2.5 sm:p-4"
          style={{ backgroundColor: 'rgba(22, 16, 14, 0.74)' }}
        >
          <div className="pixel-panel flex max-h-[92dvh] w-[min(94vw,440px)] flex-col items-center gap-2 overflow-y-auto px-4 py-3.5 text-center sm:gap-3 sm:px-6 sm:py-5">
            {outcome === 'victory' ? (
              <>
                <div className="flex items-center gap-1.5">
                  <PixelCrown className="h-5 w-6" color="#f5cc58" />
                  <h2 className="pixel-text-shadow-light text-xl text-[#251b18] sm:text-3xl">
                    CHIẾN THẮNG!
                  </h2>
                  <PixelCrown className="h-5 w-6" color="#f5cc58" />
                </div>

                <div className="flex items-center justify-center gap-2" aria-label={`Đạt ${earnedStars} sao`}>
                  {[1, 2, 3].map((idx) => (
                    <PixelStar
                      key={idx}
                      filled={idx <= earnedStars}
                      className="h-7 w-7 sm:h-9 sm:w-9"
                    />
                  ))}
                  {earnedGems > 0 ? (
                    <div className="pixel-panel-dark ml-2 inline-flex items-center gap-1.5 px-2.5 py-1 text-xs text-[#9ce4ff]">
                      <PixelGem className="h-4 w-4" />
                      <span>+{earnedGems} Ngọc</span>
                    </div>
                  ) : null}
                </div>

                <p className="text-xs leading-snug text-[#59463f] sm:text-sm">
                  {wavePlan.victoryEpilogue}
                </p>
              </>
            ) : (
              <>
                <h2 className="text-xl text-[#a83630] sm:text-3xl">THẤT BẠI</h2>
                <p className="text-xs leading-snug text-[#59463f] sm:text-sm">
                  Lá cờ {wavePlan.chapterName} đã bị chọc thủng. Hãy nâng cấp thêm tháp và thử lại!
                </p>
              </>
            )}

            <div className="pixel-inset grid w-full grid-cols-4 gap-1.5 px-2 py-1.5 text-center sm:px-2.5 sm:py-2">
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
                className="pixel-btn inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1 px-2 text-xs sm:h-10 sm:text-sm"
              >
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
                <PixelArrowLeft className="h-4 w-4" color="#fff9e8" />
                <span className="whitespace-nowrap">Về sảnh</span>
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
