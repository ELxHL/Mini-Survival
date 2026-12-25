import { useEffect, useMemo, useRef, useState } from 'react';
import { TOTAL_STAGES, getStageByNumber } from '../game/chapterMapData';
import { PIXEL_TOWER_PAD_URI } from '../game/pixelProps';
import { PIXEL_ENEMY_FRAMES, type PixelEnemyKey } from '../game/pixelSprites';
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
  PixelChevronLeft,
  PixelChevronRight,
  PixelClose,
  PixelCoin,
  PixelPause,
  PixelPlay,
  PixelRefresh,
  PixelShield,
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

interface TowerAnimState {
  facing: 1 | -1;
  aimAngleDeg: number;
  shotPulse: number;
  drawProgress: number;
}

interface SimFrameSnapshot {
  elapsed: number;
  slimes: TestSlime[];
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

/**
 * Playable 50-stage Pixel-Art TD Campaign Screen.
 * - Uses the cohesive tiled pixel-art biome terrain, winding pixel road, pixel river,
 *   bridges, and depth-sorted animated pixel props (`ModularMapBase` & `ModularPropSprite`).
 * - Uses strictly aligned 4-frame animated Common (Phổ biến) pixel-art towers (`TowerUnit`).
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

  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number | null>(null);
  const [previewTypeId, setPreviewTypeId] = useState<TowerTypeId | null>(null);
  const [gold, setGold] = useState<number>(INITIAL_SANDBOX_GOLD);
  const [towers, setTowers] = useState<Record<number, BuiltTower>>({});
  const [isTestingFire, setIsTestingFire] = useState<boolean>(true);
  const [simSnap, setSimSnap] = useState<SimFrameSnapshot>({
    elapsed: 0,
    slimes: [],
    projectiles: [],
    blasts: [],
    pops: [],
    towerAnims: {},
  });

  const roadMetrics = useMemo(() => measurePolyline(layout.lowerLane), [layout.lowerLane]);
  const spawn = layout.spawnPt;
  const base = layout.exitPt;
  const spawnAngleDeg = useMemo(() => {
    const p1 = layout.lowerLane[1] ?? spawn;
    return (Math.atan2(p1.y - spawn.y, p1.x - spawn.x) * 180) / Math.PI;
  }, [layout.lowerLane, spawn]);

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
        s.projectiles = [];
        s.blasts = [];
        s.pops = [];
        for (const key of Object.keys(activeTowers)) {
          const idx = Number(key);
          const prev = s.towerAnims[idx] ?? {
            facing: 1 as const,
            aimAngleDeg: 0,
            shotPulse: 0,
            drawProgress: 0,
          };
          s.towerAnims[idx] = { ...prev, drawProgress: 0 };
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
        s.slimes = s.slimes.filter((sl) => sl.progress < 0.99 && sl.hp > 0);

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
            if (nx * nx + ny * ny <= 1.06) {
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
            drawProgress: 0,
          };

          if (bestSlime) {
            const dx = bestPos.x - slot.x;
            const dy = bestPos.y - (slot.y - 38);
            const facing: 1 | -1 = dx >= 0 ? 1 : -1;
            const rawAngle = (Math.atan2(dy, Math.abs(dx)) * 180) / Math.PI;
            const cd = s.cooldowns[slotIdx];
            const drawProgress = Math.max(0, Math.min(1, 1 - cd / Math.max(0.15, firePeriod)));

            const nextAnim: TowerAnimState = {
              facing,
              aimAngleDeg: Math.max(-28, Math.min(28, rawAngle)),
              shotPulse: prevAnim.shotPulse,
              drawProgress,
            };

            if (cd <= 0) {
              nextAnim.shotPulse = prevAnim.shotPulse + 1;
              nextAnim.drawProgress = 0;
              s.cooldowns[slotIdx] = firePeriod;
              const originX = slot.x + facing * 14;
              const originY = slot.y - 44;

              if (tower.typeId === 'archer') {
                const count = (stats.arrowsPerShot ?? 1) as 1 | 2 | 3;
                const angles = getArcherSpreadAngles(count);
                const baseDx = bestPos.x - originX;
                const baseDy = bestPos.y - 10 - originY;
                for (const deg of angles) {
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
                    x: originX,
                    y: originY,
                    angleDeg: (Math.atan2(ty - originY, tx - originX) * 180) / Math.PI,
                    progress: 0,
                    duration: 0.25,
                    damage: stats.damage,
                    splashRadius: 0,
                  });
                }
              } else if (tower.typeId === 'cannon') {
                s.projectiles.push({
                  id: s.nextId++,
                  kind: 'cannon',
                  level: tower.level,
                  startX: originX,
                  startY: originY - 6,
                  targetX: bestPos.x,
                  targetY: bestPos.y - 6,
                  x: originX,
                  y: originY - 6,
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
                  startY: originY - 14,
                  targetX: bestPos.x,
                  targetY: bestPos.y - 10,
                  x: originX,
                  y: originY - 14,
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
            s.towerAnims[slotIdx] = { ...prevAnim, drawProgress: 0 };
          }
        }

        const survivingProj: ActiveProjectile[] = [];
        for (const p of s.projectiles) {
          p.progress += dt / p.duration;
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
                  color: p.kind === 'mage' ? '#80e5ff' : '#fff7e2',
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

  const rangeOverlay = useMemo(() => {
    if (!selectedSlot) return null;
    if (selectedTower) {
      const def = TOWER_DEFS[selectedTower.typeId];
      const stats = getTowerStatsAtLevel(selectedTower.typeId, selectedTower.level, 'common');
      return {
        cx: selectedSlot.x,
        cy: selectedSlot.y,
        r: stats.range,
        fill: def.rangeFill,
        stroke: '#fff3b0',
      };
    }
    if (previewTypeId) {
      const def = TOWER_DEFS[previewTypeId];
      const previewStats = getTowerStatsAtLevel(previewTypeId, 1, 'common');
      return {
        cx: selectedSlot.x,
        cy: selectedSlot.y,
        r: previewStats.range,
        fill: def.rangeFill,
        stroke: '#fff7e2',
      };
    }
    return null;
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
      {/* Crisp Medieval Pixel Top HUD Bar */}
      <header
        className="pointer-events-none absolute inset-x-0 top-0 z-[1100] flex h-[44px] items-center justify-between gap-2 px-2.5 sm:h-[52px] sm:px-4"
        style={{
          backgroundColor: 'rgba(23, 16, 14, 0.36)',
          borderBottom: '2px solid rgba(37, 27, 24, 0.72)',
        }}
      >
        <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Bản đồ"
              onClick={() => {
                playHudClickSound(true, 'soft');
                onBackToMap();
              }}
              className="pixel-btn inline-flex h-[30px] cursor-pointer items-center gap-1.5 px-2.5 text-xs sm:h-[34px] sm:px-3 sm:text-sm"
            >
              <PixelArrowLeft className="h-3 w-3.5" color="#251b18" />
              <span className="hidden sm:inline">Bản đồ</span>
            </button>

          <div className="pixel-chip flex h-[30px] items-center gap-1.5 bg-[#332723] px-2.5 text-xs text-[#ffdf6b] sm:h-[34px] sm:px-3 sm:text-sm">
            <PixelCoin className="h-3.5 w-3.5" />
            <span className="tabular-nums">{gold}</span>
          </div>
        </div>

        <div className="pixel-panel pointer-events-auto flex h-[30px] items-center gap-1.5 px-1.5 sm:h-[34px] sm:gap-2 sm:px-2">
          <button
            type="button"
            disabled={stage <= 1}
            onClick={() => handleShiftStage(-1)}
            aria-label="Màn trước"
            className="pixel-btn-dark flex h-6 w-6 cursor-pointer items-center justify-center disabled:opacity-40"
          >
            <PixelChevronLeft className="h-3 w-3" color="#fff7e2" />
          </button>

          <div className="flex items-center gap-1.5 px-1 text-xs text-[#251b18] sm:text-sm">
            <span className="whitespace-nowrap">
              Màn {info.stage}/{TOTAL_STAGES}
            </span>
            <span className="hidden text-[#786157] md:inline">·</span>
            <span className="hidden whitespace-nowrap text-[#59463f] md:inline">
              {layout.stageCfg.name}
            </span>
          </div>

          <button
            type="button"
            disabled={stage >= TOTAL_STAGES}
            onClick={() => handleShiftStage(1)}
            aria-label="Màn tiếp"
            className="pixel-btn-dark flex h-6 w-6 cursor-pointer items-center justify-center disabled:opacity-40"
          >
            <PixelChevronRight className="h-3 w-3" color="#fff7e2" />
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
                } inline-flex h-[30px] cursor-pointer items-center gap-1 px-2.5 text-xs sm:h-[34px] sm:px-3`}
              >
                {isTestingFire ? (
                  <PixelPause className="h-3 w-3" color="#fff7e2" />
                ) : (
                  <PixelPlay className="h-3 w-3" color="#fff7e2" />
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
                <PixelRefresh className="h-3.5 w-3.5" color="#fff7e2" />
              </button>
            </>
          ) : null}

          <div
            className={`pixel-chip hidden h-[30px] items-center gap-1 px-2.5 text-xs sm:flex sm:h-[34px] sm:px-3 ${
              layout.stageCfg.isBoss ? 'bg-[#a83630] text-[#fff7e2]' : 'bg-[#3c6e3b] text-[#fff7e2]'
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

      {/* Main Cohesive Pixel-Art 1000x560 Battlefield Stage */}
      <div
        onClick={() => {
          setSelectedSlotIdx(null);
          setPreviewTypeId(null);
        }}
        className="relative z-0 flex h-full w-full items-center justify-center overflow-hidden"
      >
        <div
          className="relative flex h-full w-full items-center justify-center pt-[44px] pb-[52px] sm:pt-[52px] sm:pb-[64px]"
        >
          {/* SVG Terrain Layer: True Pixel-Art Tiles, River, Bridges, Winding Pixel Road & Props */}
          <svg
            viewBox={`0 0 ${TRIO_ARENA_W} ${TRIO_ARENA_H}`}
            preserveAspectRatio="xMidYMid meet"
            shapeRendering="crispEdges"
            className="h-full w-full"
          >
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

            {/* Outlined pixel range ring dots */}
            {rangeOverlay ? (
              <g shapeRendering="crispEdges">
                <ellipse
                  cx={rangeOverlay.cx}
                  cy={rangeOverlay.cy}
                  rx={rangeOverlay.r}
                  ry={rangeOverlay.r * 0.72}
                  fill={rangeOverlay.fill}
                  opacity="0.72"
                />
                {Array.from({ length: 28 }).map((_, i) => {
                  const ang = (i / 28) * Math.PI * 2;
                  const px = Math.round((rangeOverlay.cx + Math.cos(ang) * rangeOverlay.r) / 2) * 2;
                  const py = Math.round((rangeOverlay.cy + Math.sin(ang) * (rangeOverlay.r * 0.72)) / 2) * 2;
                  return (
                    <g key={`rd-${i}`}>
                      <rect x={px - 3} y={py - 3} width="6" height="6" fill={INK} />
                      <rect x={px - 2} y={py - 2} width="4" height="4" fill={rangeOverlay.stroke} />
                    </g>
                  );
                })}
              </g>
            ) : null}

            {/* Animated Pixel Environment Props */}
            {activeModular?.props.map((p, i) => (
              <ModularPropSprite
                key={`prop-${i}`}
                prop={p}
                shadowRgba={propShadow}
                elapsed={simSnap.elapsed}
              />
            ))}

            {/* Spawn & Goal Pixel Markers */}
            <StartMarkerDot x={spawn.x} y={spawn.y} angleDeg={spawnAngleDeg} />
            <GoalFlagMarker x={base.x} y={base.y} elapsed={simSnap.elapsed} hitFlash={0} />

            {/* Animated Pixel Tower Foundation Pads & Interactive Slots */}
            {layout.towerSlots.map((slot, idx) => {
              const isSelected = selectedSlotIdx === idx;
              const built = towers[idx] ?? null;
              const anim = simSnap.towerAnims[idx];
              const padW = 76;
              const padH = 38;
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
                  {/* Pixel pad base */}
                  <image
                    href={PIXEL_TOWER_PAD_URI}
                    x={-padW / 2}
                    y={-padH / 2 + 12}
                    width={padW}
                    height={padH}
                    preserveAspectRatio="xMidYMid meet"
                    style={{ imageRendering: 'pixelated' }}
                  />

                  {/* Crisp corner selection brackets */}
                  {isSelected ? (
                    <g shapeRendering="crispEdges" transform="translate(0, 6)">
                      <rect x="-42" y="-22" width="12" height="4" fill="#fff3b0" />
                      <rect x="-42" y="-22" width="4" height="12" fill="#fff3b0" />
                      <rect x="30" y="-22" width="12" height="4" fill="#fff3b0" />
                      <rect x="38" y="-22" width="4" height="12" fill="#fff3b0" />
                      <rect x="-42" y="20" width="12" height="4" fill="#fff3b0" />
                      <rect x="-42" y="12" width="4" height="12" fill="#fff3b0" />
                      <rect x="30" y="20" width="12" height="4" fill="#fff3b0" />
                      <rect x="38" y="12" width="4" height="12" fill="#fff3b0" />
                    </g>
                  ) : null}

                  {/* Hit area when empty */}
                  <rect x="-42" y="-44" width="84" height="82" fill="transparent" />

                  {/* Strictly aligned 4-frame Common Pixel-Art Tower (matches Showcase proportions) */}
                  {built ? (
                    <g transform="translate(0, 4)">
                      <foreignObject x="-48" y="-92" width="96" height="112" style={{ overflow: 'visible', pointerEvents: 'none' }}>
                        <div style={{ width: '96px', height: '112px' }}>
                          <TowerUnit
                            typeId={built.typeId}
                            level={built.level}
                            rarity="common"
                            facing={anim?.facing ?? 1}
                            aimAngleDeg={anim?.aimAngleDeg ?? -6}
                            shotPulse={anim?.shotPulse ?? 0}
                            elapsed={simSnap.elapsed}
                            drawProgress={anim?.drawProgress ?? 0}
                          />
                        </div>
                      </foreignObject>
                      {/* Crisp beveled pixel star badge cleanly below tower footing */}
                      <g transform="translate(0, 24)" shapeRendering="crispEdges">
                        <rect x="-22" y="-8" width="44" height="16" fill={INK} />
                        <rect x="-20" y="-6" width="40" height="12" fill="#59463f" />
                        <rect x="-18" y="-4" width="36" height="8" fill="#2a2422" />
                        {[1, 2, 3].map((lvl) => {
                          const sx = (lvl - 2) * 11;
                          const filled = lvl <= built.level;
                          return (
                            <g key={lvl} transform={`translate(${sx}, 0)`}>
                              <rect x="-1" y="-3" width="2" height="6" fill={filled ? '#f5cc58' : '#574f4c'} />
                              <rect x="-3" y="-1" width="6" height="2" fill={filled ? '#f5cc58' : '#574f4c'} />
                              <rect x="-1" y="-1" width="2" height="2" fill={filled ? '#fff4bd' : '#736a66'} />
                            </g>
                          );
                        })}
                      </g>
                    </g>
                  ) : null}
                </g>
              );
            })}

            {/* 3-Frame Animated Medieval Pixel Enemies */}
            {simSnap.slimes.map((sl) => {
              const p = samplePolylineAt(roadMetrics, sl.progress);
              const hpPct = Math.max(0, Math.min(1, sl.hp / sl.maxHp));
              const frames = PIXEL_ENEMY_FRAMES[sl.enemyKey];
              const frameIdx = Math.floor(simSnap.elapsed * 6) % frames.length;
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

            {/* Crisp Pixel Projectiles */}
            {simSnap.projectiles.map((pr) =>
              pr.kind === 'archer' ? (
                <g
                  key={pr.id}
                  transform={`translate(${Math.round(pr.x)}, ${Math.round(pr.y)}) rotate(${pr.angleDeg})`}
                  pointerEvents="none"
                >
                  <rect x="-12" y="-1" width="18" height="2" fill="#694224" />
                  <rect x="6" y="-3" width="4" height="6" fill="#fff7e2" />
                  <rect x="10" y="-1" width="3" height="2" fill="#d4f26b" />
                  <rect x="-14" y="-3" width="3" height="6" fill="#d9534f" />
                </g>
              ) : pr.kind === 'cannon' ? (
                <g key={pr.id} transform={`translate(${Math.round(pr.x)}, ${Math.round(pr.y)})`} pointerEvents="none">
                  <rect x="-7" y="-7" width="14" height="14" fill={INK} />
                  <rect x="-5" y="-5" width="10" height="10" fill="#464e59" />
                  <rect x="-3" y="-3" width="4" height="4" fill="#8e99a6" />
                </g>
              ) : (
                <g key={pr.id} transform={`translate(${Math.round(pr.x)}, ${Math.round(pr.y)})`} pointerEvents="none">
                  <rect x="-6" y="-6" width="12" height="12" fill="#1e78ad" />
                  <rect x="-4" y="-4" width="8" height="8" fill="#80e5ff" />
                  <rect x="-2" y="-2" width="4" height="4" fill="#f2fcff" />
                </g>
              ),
            )}

            {/* Blocky Pixel Explosions, Magic Bursts & Sparks */}
            {simSnap.blasts.map((b) => {
              const t = Math.min(1, b.age / b.duration);
              const s = Math.max(4, Math.round(b.radius * (0.35 + t * 0.72)));
              const opacity = Math.max(0, 1 - t);
              if (b.kind === 'explosion') {
                return (
                  <g key={b.id} transform={`translate(${Math.round(b.x)}, ${Math.round(b.y)})`} opacity={opacity} pointerEvents="none">
                    <rect x={-s} y={-s * 0.6} width={s * 2} height={s * 1.2} fill="#f28738" />
                    <rect x={-s * 0.6} y={-s} width={s * 1.2} height={s * 2} fill="#ffdf6b" />
                    <rect x={-s * 0.3} y={-s * 0.3} width={s * 0.6} height={s * 0.6} fill="#fff7e2" />
                  </g>
                );
              }
              if (b.kind === 'magic') {
                return (
                  <g key={b.id} transform={`translate(${Math.round(b.x)}, ${Math.round(b.y)})`} opacity={opacity} pointerEvents="none">
                    <rect x={-s} y={-s} width={s * 2} height={s * 2} fill="none" stroke="#80e5ff" strokeWidth="4" />
                    <rect x={-s * 0.4} y={-s * 0.4} width={s * 0.8} height={s * 0.8} fill="#f2fcff" />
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

            {/* Crisp Pixel Damage Numbers */}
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
      </div>

      {/* Crisp Medieval Pixel Bottom Dock: Build Common Towers OR Upgrade/Sell */}
      <footer
        className="pointer-events-none absolute inset-x-0 bottom-2 z-[1100] flex items-center justify-center px-2"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {selectedSlotIdx !== null && !selectedTower ? (
          <div className="pixel-panel pointer-events-auto flex max-w-[97vw] flex-wrap items-center justify-center gap-1.5 px-2.5 py-2 sm:gap-2.5 sm:px-3.5">
            <span className="pixel-chip hidden bg-[#d9cbb0] px-2 py-0.5 text-[11px] text-[#251b18] sm:inline-block">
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
                  } flex shrink-0 cursor-pointer items-center gap-1.5 px-2 py-1 text-left disabled:cursor-not-allowed disabled:opacity-45 sm:gap-2 sm:px-3 sm:py-1.5`}
                >
                  <span className="h-9 w-8 shrink-0 sm:h-11 sm:w-9">
                    <TowerUnit typeId={def.id} level={1} rarity="common" compact />
                  </span>
                  <div className="flex flex-col leading-tight">
                    <span className="whitespace-nowrap text-xs text-[#251b18] sm:text-sm">
                      {def.name}
                    </span>
                    <span className="hidden whitespace-nowrap text-[10px] text-[#59463f] md:inline">
                      ST {stats1.damage} · {def.role}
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
              <PixelClose className="h-3 w-3" color="#fff7e2" />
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
              <div className="pixel-panel pointer-events-auto flex max-w-[97vw] flex-wrap items-center justify-center gap-2 px-3 py-1.5 sm:gap-3 sm:px-4 sm:py-2">
                <span className="h-10 w-9 shrink-0 sm:h-12 sm:w-10">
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
                    <span className="pixel-chip bg-[#d9cbb0] px-1.5 py-[1px] text-[10px] text-[#251b18]">
                      Phổ biến
                    </span>
                  </span>
                  <span className="whitespace-nowrap text-[10.5px] text-[#59463f] sm:text-xs">
                    ST {stats.damage} · Tầm {stats.range}
                    {stats.arrowsPerShot ? ` · ${stats.arrowsPerShot} mũi tên` : ''}
                    {stats.splashRadius ? ` · Nổ ${stats.splashRadius}` : ''}
                    {` · ${stats.fireRate}/s`}
                  </span>
                </div>

                {upgradeCost !== null ? (
                  <button
                    type="button"
                    disabled={!canUpgrade}
                    onClick={handleUpgrade}
                    className="pixel-btn-green inline-flex shrink-0 cursor-pointer items-center gap-1 px-2.5 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-45 sm:px-3 sm:text-sm"
                  >
                    <PixelArrowUp className="h-3 w-3" color="#fff7e2" />
                    <span className="whitespace-nowrap">Nâng ({upgradeCost})</span>
                  </button>
                ) : (
                  <span className="pixel-chip whitespace-nowrap bg-[#e8b84a] px-2.5 py-1 text-xs text-[#251b18]">
                    Tối đa
                  </span>
                )}

                <button
                  type="button"
                  onClick={handleSell}
                  className="pixel-btn-danger inline-flex shrink-0 cursor-pointer items-center gap-1 px-2.5 py-1.5 text-xs sm:px-3 sm:text-sm"
                >
                  <PixelTrash className="h-3 w-3" color="#fff7e2" />
                  <span className="whitespace-nowrap">Bán (+{refund})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedSlotIdx(null)}
                  aria-label="Đóng thông tin tháp"
                  className="pixel-btn-dark flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center"
                >
                  <PixelClose className="h-3 w-3" color="#fff7e2" />
                </button>
              </div>
            );
          })()
        ) : (
          <div className="pixel-panel-dark pointer-events-auto max-w-[94vw] px-4 py-1 text-xs text-[#fff7e2] sm:px-5 sm:py-1.5 sm:text-sm">
            <span className="block truncate text-center">
              {builtCount > 0
                ? `Đã dựng ${builtCount}/${layout.towerSlots.length} tháp · Màn ${info.stage} · ${layout.stageCfg.name}`
                : `Bấm vào ô đá để dựng tháp Phổ biến · ${layout.stageCfg.name}`}
            </span>
          </div>
        )}
      </footer>
    </main>
  );
}
