import { useEffect, useMemo, useRef, useState } from 'react';
import { TOTAL_STAGES, getStageByNumber } from '../game/chapterMapData';
import { PIXEL_TOWER_PAD_URI } from '../game/pixelProps';
import {
  PIXEL_ENEMY_ANIMS,
  resolveEnemyAnimFrame,
  type PixelEnemyKey,
} from '../game/pixelSprites';
import {
  PIXEL_TOWER_LAYERS,
  getTowerMuzzleOffset,
  resolveTowerAnimFrame,
} from '../game/pixelTowers';
import { getResolvedMapLayout } from '../game/realCampaignData';
import { TRIO_ARENA_H, TRIO_ARENA_W } from '../game/svgTrioEngine';
import {
  INITIAL_SANDBOX_GOLD,
  TOWER_DEFS,
  TOWER_LIST,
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
import {
  getArcherSpreadAngles,
  measurePolyline,
  offsetVectorByAngle,
  samplePolylineAt,
} from '../game/roadMotion';
import { playHudClickSound } from '../hud/soundFx';
import { GoalFlagMarker, StartMarkerDot } from './GoalFlagMarker';
import { ModularMapBase, ModularPropSprite } from './ModularMapLayer';
import {
  PixelArrowLeft,
  PixelArrowUp,
  PixelBolt,
  PixelChevronLeft,
  PixelChevronRight,
  PixelClose,
  PixelCoin,
  PixelPause,
  PixelPlay,
  PixelRefresh,
  PixelShield,
  PixelSword,
  PixelTarget,
  PixelTrash,
} from './PixelIcons';
import { TowerUnit } from './TowerUnit';

const INK = '#251b18';

interface TestSlime {
  id: number;
  progress: number;
  hp: number;
  maxHp: number;
  speed: number;
  hitFlash: number;
  enemyKey: PixelEnemyKey;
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

interface DyingSlime {
  id: number;
  x: number;
  y: number;
  enemyKey: PixelEnemyKey;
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
  slimes: TestSlime[];
  dyingSlimes: DyingSlime[];
  projectiles: ActiveProjectile[];
  blasts: BlastEffect[];
  pops: DamagePop[];
  towerAnims: Record<number, TowerAnimState>;
}

interface StagePreviewScreenProps {
  stage: number;
  onChangeStage: (nextStage: number) => void;
  onBackToMap: () => void;
}

const ENEMY_KEYS: readonly PixelEnemyKey[] = ['coral', 'amber', 'teal', 'violet'];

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

/**
 * Playable 50-stage Pixel-Art TD Campaign Screen.
 * - ZERO foreignObject inside SVG (100% locked coordinates on iOS Safari, Android, and desktop).
 * - Detailed 40x48 4-frame Common pixel-art towers rendered via native SVG <image>.
 * - Distinct sandstone + brass-rivet tower pads with bouncing golden '+' icons when empty.
 * - High-contrast double-stroke firing range ring + 'Tầm XXX' label rendered ABOVE terrain & props.
 */
export function StagePreviewScreen({
  stage,
  onChangeStage,
  onBackToMap,
}: StagePreviewScreenProps) {
  const info = useMemo(() => getStageByNumber(stage), [stage]);
  const layout = useMemo(() => getResolvedMapLayout(stage), [stage]);
  const activeModular = layout.modular ?? null;
  const activeBackdrop = activeModular ? activeModular.biome.backdropHex : layout.map.backdropHex;
  const propShadow = 'rgba(22, 26, 16, 0.30)';

  const [isLandscape, setIsLandscape] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= window.innerHeight : true,
  );
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number | null>(null);
  const [previewTypeId, setPreviewTypeId] = useState<TowerTypeId | null>(null);
  const [gold, setGold] = useState<number>(INITIAL_SANDBOX_GOLD);
  const [towers, setTowers] = useState<Record<number, BuiltTower>>({});
  const [isTestingFire, setIsTestingFire] = useState<boolean>(true);
  const [simSnap, setSimSnap] = useState<SimFrameSnapshot>({
    elapsed: 0,
    slimes: [],
    dyingSlimes: [],
    projectiles: [],
    blasts: [],
    pops: [],
    towerAnims: {},
  });

  useEffect(() => {
    const onResize = () => setIsLandscape(window.innerWidth >= window.innerHeight);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const roadMetrics = useMemo(() => measurePolyline(layout.lowerLane), [layout.lowerLane]);
  const spawn = layout.spawnPt;
  const base = layout.exitPt;
  const spawnAngleDeg = useMemo(() => {
    const p1 = layout.lowerLane[1] ?? spawn;
    return (Math.atan2(p1.y - spawn.y, p1.x - spawn.x) * 180) / Math.PI;
  }, [layout.lowerLane, spawn]);

  // Filter out ground-detail props so they are never double-rendered (ModularMapBase already draws them)
  const standingProps = useMemo(
    () => (activeModular ? activeModular.props.filter((p) => !p.isGroundDetail) : []),
    [activeModular],
  );

  const towersRef = useRef<Record<number, BuiltTower>>(towers);
  towersRef.current = towers;
  const slotsRef = useRef(layout.towerSlots);
  slotsRef.current = layout.towerSlots;
  const metricsRef = useRef(roadMetrics);
  metricsRef.current = roadMetrics;
  const testingRef = useRef(isTestingFire);
  testingRef.current = isTestingFire;

  const simRef = useRef<{
    elapsed: number;
    nextId: number;
    slimes: TestSlime[];
    dyingSlimes: DyingSlime[];
    projectiles: ActiveProjectile[];
    blasts: BlastEffect[];
    pops: DamagePop[];
    cooldowns: Record<number, number>;
    towerAnims: Record<number, TowerAnimState>;
    spawnTimer: number;
  }>({
    elapsed: 0,
    nextId: 1,
    slimes: [],
    dyingSlimes: [],
    projectiles: [],
    blasts: [],
    pops: [],
    cooldowns: {},
    towerAnims: {},
    spawnTimer: 0,
  });

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const s = simRef.current;
      s.elapsed += dt;
      const metrics = metricsRef.current;
      const activeTowers = towersRef.current;
      const builtAny = Object.keys(activeTowers).length > 0;
      const combatActive = testingRef.current && builtAny;

      if (!combatActive) {
        s.slimes = [];
        s.dyingSlimes = [];
        s.projectiles = [];
        s.blasts = [];
        s.pops = [];
        for (const key of Object.keys(activeTowers)) {
          const idx = Number(key);
          const prev = s.towerAnims[idx] ?? {
            facing: 1 as const,
            aimAngleDeg: 0,
            shotPulse: 0,
            fireFlashTimer: 0,
            attackProgress: -1,
            attackAnimAge: 0,
            attackAnimDuration: 0.45,
            drawProgress: 0,
          };
          s.towerAnims[idx] = { ...prev, drawProgress: 0, fireFlashTimer: 0, attackProgress: -1 };
        }
      } else {
        if (s.slimes.length === 0) {
          s.slimes.push(
            { id: s.nextId++, progress: 0.14, hp: 140, maxHp: 140, speed: 0.082, hitFlash: 0, enemyKey: 'coral' },
            { id: s.nextId++, progress: 0.34, hp: 165, maxHp: 165, speed: 0.076, hitFlash: 0, enemyKey: 'violet' },
          );
          s.spawnTimer = 1.6;
        }

        s.spawnTimer -= dt;
        if (s.spawnTimer <= 0 && s.slimes.length < 4) {
          const enemyKey = ENEMY_KEYS[s.nextId % ENEMY_KEYS.length];
          s.slimes.push({
            id: s.nextId++,
            progress: 0.02,
            hp: enemyKey === 'violet' ? 190 : 145,
            maxHp: enemyKey === 'violet' ? 190 : 145,
            speed: enemyKey === 'amber' ? 0.09 : 0.078,
            hitFlash: 0,
            enemyKey,
          });
          s.spawnTimer = 1.85;
        }

        for (const slime of s.slimes) {
          slime.progress += slime.speed * dt;
          slime.hitFlash = Math.max(0, slime.hitFlash - dt * 4.5);
        }
        const survivingSlimes: TestSlime[] = [];
        for (const sl of s.slimes) {
          if (sl.hp <= 0) {
            const p = samplePolylineAt(metrics, sl.progress);
            s.dyingSlimes.push({
              id: sl.id,
              x: p.x,
              y: p.y,
              enemyKey: sl.enemyKey,
              age: 0,
              duration: 0.45,
            });
          } else if (sl.progress < 0.99) {
            survivingSlimes.push(sl);
          }
        }
        s.slimes = survivingSlimes;
        for (const d of s.dyingSlimes) d.age += dt;
        s.dyingSlimes = s.dyingSlimes.filter((d) => d.age < d.duration);

        const slots = slotsRef.current;
        for (const key of Object.keys(activeTowers)) {
          const slotIdx = Number(key);
          const tower = activeTowers[slotIdx];
          const slot = slots[slotIdx];
          if (!tower || !slot) continue;

          const stats = getTowerStatsAtLevel(tower.typeId, tower.level, 'common');
          const firePeriod = 1 / stats.fireRate;
          s.cooldowns[slotIdx] = (s.cooldowns[slotIdx] ?? 0) - dt;

          let bestSlime: TestSlime | null = null;
          let bestPos = { x: 0, y: 0 };
          for (const slime of s.slimes) {
            const p = samplePolylineAt(metrics, slime.progress);
            const nx = (p.x - slot.x) / stats.range;
            const ny = (p.y - slot.y) / (stats.range * 0.72);
            if (nx * nx + ny * ny <= 1.04) {
              if (!bestSlime || slime.progress > bestSlime.progress) {
                bestSlime = slime;
                bestPos = p;
              }
            }
          }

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

          if (bestSlime) {
            const dx = bestPos.x - slot.x;
            const dy = bestPos.y - (slot.y - 38);
            const facing: 1 | -1 = dx >= 0 ? 1 : -1;
            const rawAngle = (Math.atan2(dy, Math.abs(dx)) * 180) / Math.PI;
            const cd = s.cooldowns[slotIdx];
            const drawWindow = Math.max(0.25, Math.min(0.55, firePeriod * 0.72));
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

              if (tower.typeId === 'archer') {
                const count = (stats.arrowsPerShot ?? 1) as 1 | 2 | 3;
                const angles = getArcherSpreadAngles(count);
                const leadIdx = Math.floor(angles.length / 2);
                const baseDx = bestPos.x - originX;
                const baseDy = bestPos.y - 10 - originY;
                angles.forEach((deg, ai) => {
                  const spread = offsetVectorByAngle(baseDx, baseDy, deg);
                  const tx = originX + spread.x;
                  const ty = originY + spread.y;
                  s.projectiles.push({
                    id: s.nextId++,
                    kind: 'archer',
                    level: tower.level,
                    startX: originX,
                    startY: originY,
                    targetX: tx,
                    targetY: ty,
                    targetId: ai === leadIdx ? bestSlime!.id : null,
                    x: originX,
                    y: originY,
                    angleDeg: (Math.atan2(ty - originY, tx - originX) * 180) / Math.PI,
                    progress: 0,
                    duration: 0.25,
                    damage: stats.damage,
                    splashRadius: 0,
                  });
                });
              } else if (tower.typeId === 'cannon') {
                s.projectiles.push({
                  id: s.nextId++,
                  kind: 'cannon',
                  level: tower.level,
                  startX: originX,
                  startY: originY,
                  targetX: bestPos.x,
                  targetY: bestPos.y - 6,
                  targetId: bestSlime.id,
                  x: originX,
                  y: originY,
                  angleDeg: 0,
                  progress: 0,
                  duration: 0.44,
                  damage: stats.damage,
                  splashRadius: stats.splashRadius ?? 52,
                });
              } else {
                s.projectiles.push({
                  id: s.nextId++,
                  kind: 'mage',
                  level: tower.level,
                  startX: originX,
                  startY: originY,
                  targetX: bestPos.x,
                  targetY: bestPos.y - 10,
                  targetId: bestSlime.id,
                  x: originX,
                  y: originY,
                  angleDeg: (Math.atan2(bestPos.y - originY, bestPos.x - originX) * 180) / Math.PI,
                  progress: 0,
                  duration: 0.32,
                  damage: stats.damage,
                  splashRadius: 0,
                });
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

        const survivingProj: ActiveProjectile[] = [];
        for (const p of s.projectiles) {
          p.progress += dt / p.duration;
          // Live homing onto moving target so arrows never miss when enemies pass behind towers!
          if (p.targetId !== null) {
            const liveEnemy = s.slimes.find((sl) => sl.id === p.targetId);
            if (liveEnemy) {
              const ep = samplePolylineAt(metrics, liveEnemy.progress);
              p.targetX = ep.x;
              p.targetY = ep.y - (p.kind === 'cannon' ? 6 : 10);
            }
          }
          const arc = p.kind === 'cannon' ? -Math.sin(Math.min(1, p.progress) * Math.PI) * 58 : 0;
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
                duration: 0.34,
              });
              for (const sl of s.slimes) {
                const sp = samplePolylineAt(metrics, sl.progress);
                if (Math.hypot(sp.x - p.targetX, sp.y - p.targetY) <= p.splashRadius + 18) {
                  sl.hp -= p.damage;
                  sl.hitFlash = 1;
                }
              }
              s.pops.push({
                id: s.nextId++,
                x: p.targetX,
                y: p.targetY - 22,
                text: `-${p.damage}`,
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
              let hitSlime: TestSlime | null = null;
              let bestDist = 36;
              for (const sl of s.slimes) {
                const sp = samplePolylineAt(metrics, sl.progress);
                const d = Math.hypot(sp.x - p.targetX, sp.y - p.targetY);
                if (d < bestDist) {
                  bestDist = d;
                  hitSlime = sl;
                }
              }
              if (hitSlime) {
                hitSlime.hp -= p.damage;
                hitSlime.hitFlash = 1;
                s.pops.push({
                  id: s.nextId++,
                  x: p.targetX,
                  y: p.targetY - 18,
                  text: `-${p.damage}`,
                  color: p.kind === 'mage' ? '#91ecff' : '#fff9e8',
                  age: 0,
                  duration: 0.56,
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
      }

      setSimSnap({
        elapsed: s.elapsed,
        slimes: s.slimes.map((x) => ({ ...x })),
        dyingSlimes: s.dyingSlimes.map((x) => ({ ...x })),
        projectiles: s.projectiles.map((x) => ({ ...x })),
        blasts: s.blasts.map((x) => ({ ...x })),
        pops: s.pops.map((x) => ({ ...x })),
        towerAnims: { ...s.towerAnims },
      });

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [stage]);

  const selectedSlot = selectedSlotIdx !== null ? layout.towerSlots[selectedSlotIdx] : null;
  const selectedTower = selectedSlotIdx !== null ? towers[selectedSlotIdx] ?? null : null;
  const builtCount = Object.keys(towers).length;

  // High-contrast unmistakably clear range ring (always visible when selecting/hovering/building!)
  const rangeOverlay = useMemo(() => {
    if (!selectedSlot) return null;
    if (selectedTower) {
      const stats = getTowerStatsAtLevel(selectedTower.typeId, selectedTower.level, 'common');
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
    const previewStats = getTowerStatsAtLevel(showType, 1, 'common');
    return {
      cx: selectedSlot.x,
      cy: selectedSlot.y,
      rx: previewStats.range,
      ry: previewStats.range * 0.72,
      rangeVal: previewStats.range,
      label: `${TOWER_DEFS[showType].name} · Tầm ${previewStats.range}`,
      theme: RANGE_THEMES[showType],
    };
  }, [selectedSlot, selectedTower, previewTypeId]);

  const handleShiftStage = (delta: number) => {
    const next = Math.max(1, Math.min(TOTAL_STAGES, stage + delta));
    if (next === stage) return;
    playHudClickSound(true, 'soft');
    setSelectedSlotIdx(null);
    setPreviewTypeId(null);
    setTowers({});
    setGold(INITIAL_SANDBOX_GOLD);
    onChangeStage(next);
  };

  const handleBuild = (typeId: TowerTypeId) => {
    if (selectedSlotIdx === null) return;
    const res = buildTowerOnSlot(gold, towers, selectedSlotIdx, typeId, 'common');
    if (!res.ok) return;
    playHudClickSound(true, 'shield');
    setGold(res.gold);
    setTowers(res.towers);
    setPreviewTypeId(null);
    // Keep newly built slot selected so its bold range ring & stats appear IMMEDIATELY!
  };

  const handleUpgrade = () => {
    if (selectedSlotIdx === null) return;
    const res = upgradeTowerOnSlot(gold, towers, selectedSlotIdx);
    if (!res.ok) return;
    playHudClickSound(true, 'shield');
    setGold(res.gold);
    setTowers(res.towers);
  };

  const handleSell = () => {
    if (selectedSlotIdx === null) return;
    const res = sellTowerOnSlot(gold, towers, selectedSlotIdx);
    if (!res.ok) return;
    playHudClickSound(true, 'soft');
    setGold(res.gold);
    setTowers(res.towers);
    setPreviewTypeId(null);
  };

  const handleResetTowers = () => {
    playHudClickSound(true, 'soft');
    setTowers({});
    setGold(INITIAL_SANDBOX_GOLD);
    setSelectedSlotIdx(null);
    setPreviewTypeId(null);
    simRef.current.cooldowns = {};
    simRef.current.towerAnims = {};
  };

  const plusBob = Math.round(Math.sin(simSnap.elapsed * 4.5) * 2.5);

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
      {/* Slim Crisp Floating Top Pixel HUD */}
      <header className="pointer-events-none absolute inset-x-0 top-1.5 z-[1100] flex h-[38px] items-center justify-between gap-1.5 px-2 sm:top-2 sm:h-[42px] sm:px-3.5">
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Bản đồ"
            onClick={() => {
              playHudClickSound(true, 'soft');
              onBackToMap();
            }}
            className="pixel-btn inline-flex h-[30px] cursor-pointer items-center gap-1.5 px-2 text-xs sm:h-[34px] sm:px-3 sm:text-sm"
          >
            <PixelArrowLeft className="h-3 w-3.5" color="#251b18" />
            <span className="hidden sm:inline">Bản đồ</span>
          </button>

          <div className="pixel-panel-dark flex h-[30px] items-center gap-1.5 px-2 text-xs text-[#ffdf6b] sm:h-[34px] sm:px-3 sm:text-sm">
            <PixelCoin className="h-3.5 w-3.5" />
            <span className="tabular-nums">{gold}</span>
          </div>
        </div>

        <div className="pixel-panel pointer-events-auto flex h-[30px] items-center gap-1 px-1 sm:h-[34px] sm:gap-1.5 sm:px-1.5">
          <button
            type="button"
            disabled={stage <= 1}
            onClick={() => handleShiftStage(-1)}
            aria-label="Màn trước"
            className="pixel-btn-dark flex h-[22px] w-[22px] cursor-pointer items-center justify-center disabled:opacity-40 sm:h-6 sm:w-6"
          >
            <PixelChevronLeft className="h-3 w-3" color="#fff9e8" />
          </button>

          <div className="flex items-center gap-1 px-1 text-xs text-[#251b18] sm:text-sm">
            <span className="whitespace-nowrap">
              Màn {info.stage}/{TOTAL_STAGES}
            </span>
            <span className="hidden text-[#786157] lg:inline">·</span>
            <span className="hidden whitespace-nowrap text-[#59463f] lg:inline">
              {layout.stageCfg.name}
            </span>
          </div>

          <button
            type="button"
            disabled={stage >= TOTAL_STAGES}
            onClick={() => handleShiftStage(1)}
            aria-label="Màn tiếp"
            className="pixel-btn-dark flex h-[22px] w-[22px] cursor-pointer items-center justify-center disabled:opacity-40 sm:h-6 sm:w-6"
          >
            <PixelChevronRight className="h-3 w-3" color="#fff9e8" />
          </button>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          {builtCount > 0 ? (
            <>
              <button
                type="button"
                onClick={() => {
                  playHudClickSound(true, 'soft');
                  setIsTestingFire((v) => !v);
                }}
                aria-label={isTestingFire ? 'Tạm dừng bắn thử' : 'Chạy bắn thử'}
                className={`${
                  isTestingFire ? 'pixel-btn-green' : 'pixel-btn-dark'
                } inline-flex h-[30px] cursor-pointer items-center gap-1 px-2 text-xs sm:h-[34px] sm:px-3`}
              >
                {isTestingFire ? (
                  <PixelPause className="h-3 w-3" color="#fff9e8" />
                ) : (
                  <PixelPlay className="h-3 w-3" color="#fff9e8" />
                )}
                <span className="hidden whitespace-nowrap sm:inline">
                  {isTestingFire ? 'Đang bắn' : 'Bắn thử'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleResetTowers}
                aria-label="Dỡ tất cả tháp"
                className="pixel-btn-dark flex h-[30px] w-[30px] cursor-pointer items-center justify-center sm:h-[34px] sm:w-[34px]"
              >
                <PixelRefresh className="h-3.5 w-3.5" color="#fff9e8" />
              </button>
            </>
          ) : null}

          <div
            className={`pixel-chip hidden h-[30px] items-center gap-1 px-2.5 text-xs sm:flex sm:h-[34px] sm:px-3 ${
              layout.stageCfg.isBoss ? 'bg-[#a83630] text-[#fff9e8]' : 'bg-[#3c6e3b] text-[#fff9e8]'
            }`}
          >
            <PixelShield
              className="h-3.5 w-3.5"
              color={layout.stageCfg.isBoss ? '#ffdf6b' : '#d6f5d6'}
            />
            <span className="whitespace-nowrap">
              {info.difficulty} · {info.waveCount} đợt
            </span>
          </div>
        </div>
      </header>

      {/* Main Full-Bleed Pixel-Art Battlefield (ZERO foreignObject, ZERO sidebars on landscape!) */}
      <div
        onClick={() => {
          setSelectedSlotIdx(null);
          setPreviewTypeId(null);
        }}
        className="relative z-0 flex h-full w-full items-center justify-center overflow-hidden"
      >
        <svg
          viewBox={`0 0 ${TRIO_ARENA_W} ${TRIO_ARENA_H}`}
          preserveAspectRatio={isLandscape ? 'xMidYMid slice' : 'xMidYMid meet'}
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

          {/* 2. Standing Animated Pixel Props (depth-sorted, ground-details already rendered once) */}
          {standingProps.map((p, i) => (
            <ModularPropSprite
              key={`prop-${i}`}
              prop={p}
              shadowRgba={propShadow}
              elapsed={simSnap.elapsed}
            />
          ))}

          {/* 3. High-Contrast Firing Range Ring — ON TOP of terrain & props, BELOW towers/enemies! */}
          {rangeOverlay ? (
            <g pointerEvents="none">
              <ellipse
                cx={rangeOverlay.cx}
                cy={rangeOverlay.cy}
                rx={rangeOverlay.rx}
                ry={rangeOverlay.ry}
                fill={rangeOverlay.theme.fill}
              />
              {/* Crisp dark ink outer ring for instant legibility over grass, road, AND water */}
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
              {/* Bright inner dashed ring matching tower element */}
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
              {/* Crisp 'Tầm XXX' pixel badge pinned cleanly at top arc (flips to bottom arc if near header) */}
              {(() => {
                const bx = Math.max(88, Math.min(TRIO_ARENA_W - 88, rangeOverlay.cx));
                const topY = rangeOverlay.cy - rangeOverlay.ry;
                const bottomY = rangeOverlay.cy + rangeOverlay.ry;
                const by = topY < 108 ? Math.min(TRIO_ARENA_H - 96, bottomY) : topY;
                return (
                  <g transform={`translate(${Math.round(bx)}, ${Math.round(by)})`} shapeRendering="crispEdges">
                    <rect x="-62" y="-11" width="124" height="22" fill={INK} />
                    <rect x="-60" y="-9" width="120" height="18" fill={rangeOverlay.theme.badgeBg} />
                    <rect x="-58" y="-7" width="116" height="14" fill="none" stroke={rangeOverlay.theme.ring} strokeWidth="2" />
                    <text
                      x="0"
                      y="4"
                      textAnchor="middle"
                      fontSize="11"
                      fill={rangeOverlay.theme.badgeText}
                    >
                      {rangeOverlay.label}
                    </text>
                  </g>
                );
              })()}
            </g>
          ) : null}

          {/* 4. Spawn & Goal Markers */}
          <StartMarkerDot x={spawn.x} y={spawn.y} angleDeg={spawnAngleDeg} />
          <GoalFlagMarker x={base.x} y={base.y} elapsed={simSnap.elapsed} hitFlash={0} />

          {/* 5. Distinct Sandstone Tower Pads + Native SVG <image> 40x48 Towers (NO foreignObject!) */}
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
                  playHudClickSound(true, isSelected ? 'soft' : 'shield');
                  setSelectedSlotIdx(isSelected ? null : idx);
                  setPreviewTypeId(null);
                }}
                className="cursor-pointer outline-none"
              >
                {/* Grounded stepped contact shadow under tower pad */}
                <g shapeRendering="crispEdges">
                  <rect x="-36" y="10" width="72" height="14" fill="rgba(22, 26, 16, 0.32)" />
                  <rect x="-42" y="14" width="84" height="6" fill="rgba(22, 26, 16, 0.24)" />
                </g>

                {/* Distinct warm carved sandstone & brass-rivet foundation pad */}
                <image
                  href={PIXEL_TOWER_PAD_URI}
                  x={-padW / 2}
                  y={-padH / 2 + 6}
                  width={padW}
                  height={padH}
                  preserveAspectRatio="xMidYMid meet"
                  style={{ imageRendering: 'pixelated' }}
                />

                {/* Crisp golden selection corner brackets */}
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

                {/* Empty Slot: Unmistakable bouncing golden '+' build marker */}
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
                  /* Built Tower: Split upright base + independently rotating 50-frame character */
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
                    {/* Compact beveled pixel level stars below footing */}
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

                {/* Generous touch target area */}
                <rect x="-44" y="-56" width="88" height="86" fill="transparent" />
              </g>
            );
          })}

          {/* 6. 50-Frame Animated Medieval Pixel Enemies (15 walk frames + 5 die frames) */}
          {simSnap.slimes.map((sl) => {
            const p = samplePolylineAt(roadMetrics, sl.progress);
            const hpPct = Math.max(0, Math.min(1, sl.hp / sl.maxHp));
            const frames = PIXEL_ENEMY_ANIMS[sl.enemyKey].walk;
            const frameIdx = resolveEnemyAnimFrame('walk', simSnap.elapsed + sl.id * 0.13, 12);
            const size = sl.enemyKey === 'violet' ? 50 : sl.enemyKey === 'teal' ? 44 : 38;
            return (
              <g key={sl.id} transform={`translate(${Math.round(p.x)}, ${Math.round(p.y)})`} pointerEvents="none">
                <rect x="-13" y="2" width="26" height="6" fill="rgba(22, 26, 16, 0.34)" />
                <image
                  href={frames[frameIdx]}
                  x={-size / 2}
                  y={-size + 6}
                  width={size}
                  height={size}
                  style={{
                    imageRendering: 'pixelated',
                    filter: sl.hitFlash > 0.25 ? 'brightness(2.2)' : undefined,
                  }}
                />
                <rect x="-16" y={-size - 3} width="32" height="6" fill={INK} />
                <rect
                  x="-14"
                  y={-size - 1}
                  width={Math.max(1, Math.round(28 * hpPct))}
                  height="2"
                  fill={hpPct > 0.45 ? '#70c466' : '#d9534f'}
                />
              </g>
            );
          })}

          {simSnap.dyingSlimes.map((d) => {
            const frames = PIXEL_ENEMY_ANIMS[d.enemyKey].die;
            const frameIdx = resolveEnemyAnimFrame('die', d.age / d.duration);
            const size = d.enemyKey === 'violet' ? 50 : d.enemyKey === 'teal' ? 44 : 38;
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
                <rect x="-7" y="-7" width="14" height="14" fill={INK} />
                <rect x="-5" y="-5" width="10" height="10" fill="#464e59" />
                <rect x="-3" y="-3" width="4" height="4" fill="#9aa6b5" />
              </g>
            ) : (
              <g key={pr.id} transform={`translate(${Math.round(pr.x)}, ${Math.round(pr.y)})`} pointerEvents="none">
                <rect x="-6" y="-6" width="12" height="12" fill="#1e74ab" />
                <rect x="-4" y="-4" width="8" height="8" fill="#91ecff" />
                <rect x="-2" y="-2" width="4" height="4" fill="#f5feff" />
              </g>
            ),
          )}

          {/* 8. Blocky Pixel Explosions, Magic Bursts & Sparks */}
          {simSnap.blasts.map((b) => {
            const t = Math.min(1, b.age / b.duration);
            const s = Math.max(4, Math.round(b.radius * (0.35 + t * 0.72)));
            const opacity = Math.max(0, 1 - t);
            if (b.kind === 'explosion') {
              return (
                <g key={b.id} transform={`translate(${Math.round(b.x)}, ${Math.round(b.y)})`} opacity={opacity} pointerEvents="none">
                  <rect x={-s} y={-s * 0.6} width={s * 2} height={s * 1.2} fill="#f2782e" />
                  <rect x={-s * 0.6} y={-s} width={s * 1.2} height={s * 2} fill="#ffdf6b" />
                  <rect x={-s * 0.3} y={-s * 0.3} width={s * 0.6} height={s * 0.6} fill="#fff9e6" />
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

          {/* 9. Crisp Pixel Damage Numbers */}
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

      {/* Detailed, Clear Medieval Pixel Bottom Dock */}
      <footer
        className="pointer-events-none absolute inset-x-0 bottom-1.5 z-[1100] flex items-center justify-center px-2 sm:bottom-2"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {selectedSlotIdx !== null && !selectedTower ? (
          <div className="pixel-panel pointer-events-auto flex max-w-[97vw] items-center gap-1.5 px-2 py-1.5 sm:gap-2.5 sm:px-3 sm:py-2">
            <span className="pixel-chip hidden bg-[#d9cbb0] px-2 py-0.5 text-[11px] text-[#251b18] md:inline-block">
              Phổ biến
            </span>

            {TOWER_LIST.map((def) => {
              const cost = getTowerBuildCost(def.id, 'common');
              const stats1 = getTowerStatsAtLevel(def.id, 1, 'common');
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
                    <TowerUnit typeId={def.id} level={1} rarity="common" compact />
                  </span>
                  <div className="flex flex-col leading-tight">
                    <span className="whitespace-nowrap text-xs text-[#251b18] sm:text-sm">
                      {def.name}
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
        ) : selectedSlotIdx !== null && selectedTower ? (
          (() => {
            const def = TOWER_DEFS[selectedTower.typeId];
            const stats = getTowerStatsAtLevel(selectedTower.typeId, selectedTower.level, 'common');
            const upgradeCost = getUpgradeCost(selectedTower);
            const refund = getSellRefund(selectedTower);
            const canUpgrade = upgradeCost !== null && gold >= upgradeCost;

            return (
              <div className="pixel-panel pointer-events-auto flex max-w-[97vw] items-center gap-2 px-2.5 py-1.5 sm:gap-3 sm:px-3.5 sm:py-2">
                <span className="h-10 w-8 shrink-0 sm:h-12 sm:w-10">
                  <TowerUnit
                    typeId={selectedTower.typeId}
                    level={selectedTower.level}
                    rarity="common"
                    compact
                  />
                </span>
                <div className="flex flex-col leading-tight">
                  <span className="flex items-center gap-1.5 whitespace-nowrap text-xs text-[#251b18] sm:text-sm">
                    <span>
                      {def.name} · Cấp {selectedTower.level}/3
                    </span>
                    <span className="pixel-chip hidden bg-[#d9cbb0] px-1.5 py-[1px] text-[10px] text-[#251b18] sm:inline-block">
                      Phổ biến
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
        ) : (
          <div className="pixel-panel-dark pointer-events-auto max-w-[94vw] px-3.5 py-1 text-xs text-[#fff9e8] sm:px-4 sm:py-1.5 sm:text-sm">
            <span className="block truncate text-center">
              {builtCount > 0
                ? `Đã dựng ${builtCount}/${layout.towerSlots.length} tháp · Chạm vào tháp để xem tầm đánh`
                : `Chạm vào ô (+) màu vàng để dựng tháp Phổ biến`}
            </span>
          </div>
        )}
      </footer>
    </main>
  );
}
