import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpCircle,
  ChevronLeft,
  ChevronRight,
  Coins,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { GAME_ASSETS, PROP_CATALOG, PROP_META } from '../game/assetManifest';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  TOTAL_STAGES,
  buildSmoothSvgPath,
  getStageByNumber,
  type RoadThemeId,
} from '../game/chapterMapData';
import {
  INITIAL_SANDBOX_GOLD,
  RARITY_ORDER,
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
  type TowerRarityId,
  type TowerTypeId,
} from '../game/towerData';
import {
  getArcherSpreadAngles,
  measurePolyline,
  offsetVectorByAngle,
  samplePolylineAt,
} from '../game/roadMotion';
import { playHudClickSound } from '../hud/soundFx';
import { AiPlate, AiPlateButton } from './AiPlate';
import { TowerUnit } from './TowerUnit';

interface TestSlime {
  id: number;
  progress: number;
  hp: number;
  maxHp: number;
  speed: number; // progress per second
  hitFlash: number; // 0..1
  color: string;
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
}

interface SimFrameSnapshot {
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

interface RoadPalette {
  shoulder: string;
  shadow: string;
  border: string;
  tint: string;
  tintOpacity: number;
  centerBevel: string;
  seamColor: string;
  seamDash: string;
  bgFallback: string;
}

const ROAD_PALETTES: Record<RoadThemeId, RoadPalette> = {
  dirt: {
    shoulder: '#4f7e2d', shadow: '#4b5a22', border: '#8c6d42', tint: '#e2bd84',
    tintOpacity: 0.12, centerBevel: '#f9ecc8', seamColor: '#b78e52', seamDash: '24 22', bgFallback: '#4e9946',
  },
  blossomPath: {
    shoulder: '#4f8236', shadow: '#44592c', border: '#9c7c66', tint: '#f3dfd0',
    tintOpacity: 0.34, centerBevel: '#fff5ec', seamColor: '#b8947e', seamDash: '20 22', bgFallback: '#589b49',
  },
  autumnDirt: {
    shoulder: '#6c7424', shadow: '#4d411c', border: '#7a542d', tint: '#e5b873',
    tintOpacity: 0.24, centerBevel: '#fae5ba', seamColor: '#9c6c39', seamDash: '24 22', bgFallback: '#7e8632',
  },
  bambooStone: {
    shoulder: '#3a6e41', shadow: '#2b4731', border: '#5c6b52', tint: '#cfd8be',
    tintOpacity: 0.44, centerBevel: '#f0f4e6', seamColor: '#7f8c74', seamDash: '16 14', bgFallback: '#3c7a48',
  },
  riverSand: {
    shoulder: '#32784f', shadow: '#2b5239', border: '#5f734b', tint: '#f2e8cf',
    tintOpacity: 0.34, centerBevel: '#fcf8ea', seamColor: '#9ea88b', seamDash: '18 24', bgFallback: '#2e8857',
  },
  coastSand: {
    shoulder: '#3f8a64', shadow: '#355c4a', border: '#9e8b64', tint: '#f7ead0',
    tintOpacity: 0.46, centerBevel: '#fffbf0', seamColor: '#b9a67c', seamDash: '22 22', bgFallback: '#3d9978',
  },
  sunsetDirt: {
    shoulder: '#706825', shadow: '#4e3c1b', border: '#875731', tint: '#f0ba73',
    tintOpacity: 0.28, centerBevel: '#fce3b8', seamColor: '#a66b3a', seamDash: '24 20', bgFallback: '#887430',
  },
  canyonSand: {
    shoulder: '#9c6d39', shadow: '#634121', border: '#7d4d2a', tint: '#edd0a4',
    tintOpacity: 0.32, centerBevel: '#faebd2', seamColor: '#a67444', seamDash: '20 22', bgFallback: '#a87642',
  },
  mossStone: {
    shoulder: '#3a622a', shadow: '#2f3d26', border: '#4d5443', tint: '#bcc0ab',
    tintOpacity: 0.56, centerBevel: '#e5e7d8', seamColor: '#69705d', seamDash: '14 10', bgFallback: '#3c682f',
  },
  highlandCobble: {
    shoulder: '#5d6b2d', shadow: '#47432a', border: '#685b46', tint: '#dfd1b4',
    tintOpacity: 0.48, centerBevel: '#f5ecd8', seamColor: '#8d7d62', seamDash: '16 10', bgFallback: '#6b7b37',
  },
};

/**
 * Full-bleed Widescreen TD Battlefield Screen (1200x560 clearing) with Step 3 Defense Towers.
 * - Tap any '+' foundation pad to build one of 3 hand-painted manned towers (Cung, Pháo, Phép).
 * - Live SVG range preview ring around the selected slot/tower.
 * - Upgrade towers Cấp 1 -> 2 -> 3 or sell for 70% gold refund inside a compact mobile-safe bottom dock.
 */
export function StagePreviewScreen({
  stage,
  onChangeStage,
  onBackToMap,
}: StagePreviewScreenProps) {
  const info = useMemo(() => getStageByNumber(stage), [stage]);
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number | null>(null);
  const [previewTypeId, setPreviewTypeId] = useState<TowerTypeId | null>(null);
  const [selectedRarity, setSelectedRarity] = useState<TowerRarityId>('common');
  const [gold, setGold] = useState<number>(INITIAL_SANDBOX_GOLD);
  const [towers, setTowers] = useState<Record<number, BuiltTower>>({});
  const [isTestingFire, setIsTestingFire] = useState<boolean>(true);
  const [simSnap, setSimSnap] = useState<SimFrameSnapshot>({
    slimes: [],
    projectiles: [],
    blasts: [],
    pops: [],
    towerAnims: {},
  });

  const pathD = useMemo(() => buildSmoothSvgPath(info.pathPoints), [info.pathPoints]);
  const roadMetrics = useMemo(() => measurePolyline(info.pathPoints), [info.pathPoints]);
  const spawn = info.pathPoints[0];
  const base = info.pathPoints[info.pathPoints.length - 1];
  const roadStyle = ROAD_PALETTES[info.roadTheme];
  const arenaBgUrl = GAME_ASSETS.bg[info.arenaBgKey];

  // Mutable simulation state kept in refs for crisp 60fps animation without React churn
  const towersRef = useRef<Record<number, BuiltTower>>(towers);
  towersRef.current = towers;
  const slotsRef = useRef(info.towerSlots);
  slotsRef.current = info.towerSlots;
  const metricsRef = useRef(roadMetrics);
  metricsRef.current = roadMetrics;
  const simRef = useRef<{
    nextId: number;
    slimes: TestSlime[];
    projectiles: ActiveProjectile[];
    blasts: BlastEffect[];
    pops: DamagePop[];
    cooldowns: Record<number, number>;
    towerAnims: Record<number, TowerAnimState>;
    spawnTimer: number;
  }>({
    nextId: 1,
    slimes: [],
    projectiles: [],
    blasts: [],
    pops: [],
    cooldowns: {},
    towerAnims: {},
    spawnTimer: 0,
  });

  // Smooth preview combat loop (cute marching practice slimes + real aiming/firing animations)
  useEffect(() => {
    const builtAny = Object.keys(towers).length > 0;
    if (!isTestingFire || !builtAny) {
      setSimSnap((prev) =>
        prev.slimes.length || prev.projectiles.length || prev.blasts.length || prev.pops.length
          ? { slimes: [], projectiles: [], blasts: [], pops: [], towerAnims: {} }
          : prev,
      );
      simRef.current.slimes = [];
      simRef.current.projectiles = [];
      simRef.current.blasts = [];
      simRef.current.pops = [];
      return;
    }

    // Seed 2 starter slimes right along the opening path so player sees immediate action
    if (simRef.current.slimes.length === 0) {
      const s = simRef.current;
      s.slimes.push(
        { id: s.nextId++, progress: 0.14, hp: 140, maxHp: 140, speed: 0.088, hitFlash: 0, color: '#e05763' },
        { id: s.nextId++, progress: 0.34, hp: 140, maxHp: 140, speed: 0.088, hitFlash: 0, color: '#a855f7' },
      );
      s.spawnTimer = 1.6;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const s = simRef.current;
      const metrics = metricsRef.current;

      // Spawn lightweight practice slimes continuously (cap 4 on screen)
      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0 && s.slimes.length < 4) {
        const colors = ['#e05763', '#a855f7', '#38bdf8', '#f59e0b'];
        const color = colors[s.nextId % colors.length];
        s.slimes.push({
          id: s.nextId++,
          progress: 0.02,
          hp: 150,
          maxHp: 150,
          speed: 0.084,
          hitFlash: 0,
          color,
        });
        s.spawnTimer = 1.9;
      }

      // Move slimes smoothly along road
      for (const slime of s.slimes) {
        slime.progress += slime.speed * dt;
        slime.hitFlash = Math.max(0, slime.hitFlash - dt * 4.5);
      }
      s.slimes = s.slimes.filter((sl) => sl.progress < 0.99 && sl.hp > 0);

      // Update tower cooldowns, aiming, and firing (1/2/3 arrows for archer!)
      const activeTowers = towersRef.current;
      const slots = slotsRef.current;
      for (const key of Object.keys(activeTowers)) {
        const slotIdx = Number(key);
        const tower = activeTowers[slotIdx];
        const slot = slots[slotIdx];
        if (!tower || !slot) continue;

        const stats = getTowerStatsAtLevel(tower.typeId, tower.level, tower.rarity);
        s.cooldowns[slotIdx] = (s.cooldowns[slotIdx] ?? 0) - dt;

        // Find farthest-along slime within elliptical firing range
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

        const prevAnim = s.towerAnims[slotIdx] ?? { facing: 1 as const, aimAngleDeg: -6, shotPulse: 0 };
        if (bestSlime) {
          const dx = bestPos.x - slot.x;
          const dy = bestPos.y - (slot.y - 38);
          const facing: 1 | -1 = dx >= 0 ? 1 : -1;
          const rawAngle = (Math.atan2(dy, Math.abs(dx)) * 180) / Math.PI;
          const nextAnim: TowerAnimState = {
            facing,
            aimAngleDeg: Math.max(-28, Math.min(28, rawAngle)),
            shotPulse: prevAnim.shotPulse,
          };

          if (s.cooldowns[slotIdx] <= 0) {
            nextAnim.shotPulse = prevAnim.shotPulse + 1;
            s.cooldowns[slotIdx] = 1 / stats.fireRate;
            const originX = slot.x + facing * 14;
            const originY = slot.y - 42;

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
        }
      }

      // Advance projectiles & apply hits/explosions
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
              color: '#fbbf24',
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
            // Hit closest slime near impact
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
                color: p.kind === 'mage' ? '#7dd3fc' : '#ffffff',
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

      setSimSnap({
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
  }, [isTestingFire, towers, stage]);

  const selectedSlot = selectedSlotIdx !== null ? info.towerSlots[selectedSlotIdx] : null;
  const selectedTower = selectedSlotIdx !== null ? towers[selectedSlotIdx] ?? null : null;
  const builtCount = Object.keys(towers).length;

  // Determine active SVG range ring (built tower OR hovered/previewed build choice)
  const rangeOverlay = useMemo(() => {
    if (!selectedSlot) return null;
    if (selectedTower) {
      const def = TOWER_DEFS[selectedTower.typeId];
      const rar = TOWER_RARITIES[selectedTower.rarity];
      const stats = getTowerStatsAtLevel(selectedTower.typeId, selectedTower.level, selectedTower.rarity);
      return {
        cx: selectedSlot.x,
        cy: selectedSlot.y,
        r: stats.range,
        fill: def.rangeFill,
        stroke: selectedTower.rarity === 'common' ? def.rangeStroke : rar.borderColor,
      };
    }
    if (previewTypeId) {
      const def = TOWER_DEFS[previewTypeId];
      const rar = TOWER_RARITIES[selectedRarity];
      const previewStats = getTowerStatsAtLevel(previewTypeId, 1, selectedRarity);
      return {
        cx: selectedSlot.x,
        cy: selectedSlot.y,
        r: previewStats.range,
        fill: def.rangeFill,
        stroke: selectedRarity === 'common' ? def.rangeStroke : rar.borderColor,
      };
    }
    return null;
  }, [selectedSlot, selectedTower, previewTypeId, selectedRarity]);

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
    const res = buildTowerOnSlot(gold, towers, selectedSlotIdx, typeId, selectedRarity);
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
      className="fixed inset-0 flex h-[100dvh] max-h-[100dvh] w-full items-center justify-center overflow-hidden select-none"
      style={{
        backgroundColor: roadStyle.bgFallback,
        paddingTop: 'env(safe-area-inset-top)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {/* Full-bleed Biome Terrain Background (5 unique non-snowy backdrops) */}
      <img
        src={arenaBgUrl}
        alt={`Nền sân đấu ${info.biomeLabel}`}
        draggable={false}
        decoding="async"
        referrerPolicy="no-referrer"
        style={{
          filter: info.arenaToneFilter,
          transform: info.arenaBgFlip ? 'scaleX(-1)' : undefined,
        }}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-[filter] duration-300"
      />

      {/* Floating Top HUD Bar */}
      <header
        className="pointer-events-none absolute inset-x-0 top-0 z-[1100] flex h-[40px] items-center justify-between gap-2 px-2.5 sm:h-[46px] sm:px-5"
        style={{
          paddingTop: 'env(safe-area-inset-top)',
          background:
            'linear-gradient(to bottom, rgba(16, 36, 58, 0.68) 0%, rgba(16, 36, 58, 0.14) 80%, rgba(16, 36, 58, 0) 100%)',
        }}
      >
        <div className="pointer-events-auto flex items-center gap-1.5">
          <AiPlateButton
            variant="navy"
            onClick={() => {
              playHudClickSound(true, 'soft');
              onBackToMap();
            }}
            className="min-h-[28px] px-2.5 text-[10.5px] sm:min-h-[34px] sm:px-4 sm:text-xs"
          >
            <ArrowLeft className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            <span>Bản đồ</span>
          </AiPlateButton>

          <AiPlate
            variant="navy"
            className="min-h-[28px] gap-1 px-2.5 text-[10.5px] font-bold sm:min-h-[34px] sm:px-3.5 sm:text-xs"
          >
            <Coins className="h-3 w-3 text-amber-300 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            <span className="font-mono tabular-nums text-amber-200">{gold}</span>
          </AiPlate>
        </div>

        <AiPlate
          variant="navy"
          className="pointer-events-auto min-h-[28px] gap-1.5 px-2.5 sm:min-h-[34px] sm:gap-2 sm:px-4"
        >
          <button
            type="button"
            disabled={stage <= 1}
            onClick={() => handleShiftStage(-1)}
            aria-label="Màn trước"
            className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-white hover:brightness-125 disabled:opacity-35 sm:h-6 sm:w-6"
            style={{ backgroundColor: 'rgba(255, 255, 255, 0.18)' }}
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-1.5 text-[10.5px] sm:text-xs">
            <span className="font-extrabold text-amber-300 whitespace-nowrap">
              Màn {info.stage}/{TOTAL_STAGES}
            </span>
            <span className="hidden text-white/60 md:inline">·</span>
            <span className="hidden font-semibold text-white whitespace-nowrap md:inline">
              {info.zoneName}
            </span>
          </div>

          <button
            type="button"
            disabled={stage >= TOTAL_STAGES}
            onClick={() => handleShiftStage(1)}
            aria-label="Màn tiếp"
            className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-white hover:brightness-125 disabled:opacity-35 sm:h-6 sm:w-6"
            style={{ backgroundColor: 'rgba(255, 255, 255, 0.18)' }}
          >
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </AiPlate>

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
                title={isTestingFire ? 'Tạm dừng hoạt ảnh bắn thử' : 'Chạy hoạt ảnh bắn thử'}
                className="inline-flex h-[28px] cursor-pointer items-center gap-1 rounded-full border border-white/60 px-2.5 text-[10px] font-bold text-white shadow hover:brightness-125 sm:h-[34px] sm:px-3 sm:text-xs"
                style={{
                  backgroundColor: isTestingFire
                    ? 'rgba(22, 101, 52, 0.90)'
                    : 'rgba(18, 38, 56, 0.85)',
                }}
              >
                {isTestingFire ? (
                  <Pause className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <Play className="h-3 w-3" aria-hidden="true" />
                )}
                <span className="hidden whitespace-nowrap sm:inline">
                  {isTestingFire ? 'Đang bắn thử' : 'Bắn thử'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleResetTowers}
                aria-label="Dỡ tất cả tháp"
                title="Dỡ tất cả tháp và trả vàng thử nghiệm"
                className="flex h-[28px] w-[28px] cursor-pointer items-center justify-center rounded-full border border-white/60 text-white shadow hover:brightness-125 sm:h-[34px] sm:w-[34px]"
                style={{ backgroundColor: 'rgba(18, 38, 56, 0.85)' }}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </>
          ) : null}

          <AiPlate
            variant={info.isBoss ? 'red' : 'green'}
            className="min-h-[28px] px-2.5 text-[10.5px] font-bold sm:min-h-[34px] sm:px-4 sm:text-xs"
          >
            <Shield className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            <span className="whitespace-nowrap">
              {info.difficulty} · {info.waveCount} đợt
            </span>
          </AiPlate>
        </div>
      </header>

      {/* Main Widescreen 1200x560 Battlefield Stage (isolated stacking context so props never cover HUD) */}
      <div
        onClick={() => {
          setSelectedSlotIdx(null);
          setPreviewTypeId(null);
        }}
        className="relative z-0 isolate flex h-full w-full items-center justify-center overflow-hidden"
      >
        <div
          className="relative"
          style={{
            width:
              'min(100%, calc((100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom)) * 1200 / 560))',
            aspectRatio: `${ARENA_WIDTH} / ${ARENA_HEIGHT}`,
          }}
        >
          {/* SVG Layer: Smooth hand-painted biome-matched path + live tower range ring */}
          <svg
            viewBox={`0 0 ${ARENA_WIDTH} ${ARENA_HEIGHT}`}
            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <pattern id="smoothDirtRoad" patternUnits="userSpaceOnUse" width="240" height="240">
                <image
                  href={GAME_ASSETS.arena.roadTexture}
                  width="240"
                  height="240"
                  preserveAspectRatio="xMidYMid slice"
                />
              </pattern>
            </defs>

            <path
              d={pathD}
              fill="none"
              stroke={roadStyle.shoulder}
              strokeWidth="76"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.32"
            />
            <path
              d={pathD}
              fill="none"
              stroke={roadStyle.shadow}
              strokeWidth="66"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.34"
              transform="translate(0 2)"
            />
            <path
              d={pathD}
              fill="none"
              stroke={roadStyle.border}
              strokeWidth="60"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={pathD}
              fill="none"
              stroke="url(#smoothDirtRoad)"
              strokeWidth="54"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={pathD}
              fill="none"
              stroke={roadStyle.tint}
              strokeWidth="54"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={roadStyle.tintOpacity}
            />
            <path
              d={pathD}
              fill="none"
              stroke={roadStyle.centerBevel}
              strokeWidth="28"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.24"
            />
            <path
              d={pathD}
              fill="none"
              stroke={roadStyle.seamColor}
              strokeWidth="6"
              strokeDasharray={roadStyle.seamDash}
              strokeLinecap="round"
              opacity="0.28"
            />

            {/* Tower firing range preview ring */}
            {rangeOverlay ? (
              <ellipse
                cx={rangeOverlay.cx}
                cy={rangeOverlay.cy}
                rx={rangeOverlay.r}
                ry={rangeOverlay.r * 0.72}
                fill={rangeOverlay.fill}
                stroke={rangeOverlay.stroke}
                strokeWidth="2.5"
                strokeDasharray="10 7"
              />
            ) : null}
          </svg>

          {/* Depth-sorted, strictly non-overlapping decoration props */}
          <div className="pointer-events-none absolute inset-0">
            {info.props.map((prop, idx) => {
              const meta = PROP_META[prop.id] ?? PROP_CATALOG[0];
              const widthPct = ((meta.w * prop.scale) / ARENA_WIDTH) * 100;
              const leftPct = (prop.x / ARENA_WIDTH) * 100;
              const bottomPct = ((ARENA_HEIGHT - prop.y) / ARENA_HEIGHT) * 100;

              return (
                <div
                  key={`${stage}-prop-${idx}-${prop.id}`}
                  aria-hidden="true"
                  className="absolute flex -translate-x-1/2 flex-col items-center"
                  style={{
                    left: `${leftPct}%`,
                    bottom: `${bottomPct}%`,
                    width: `${widthPct}%`,
                    zIndex: Math.round(prop.y),
                  }}
                >
                  <img
                    src={GAME_ASSETS.props[prop.id]}
                    alt=""
                    draggable={false}
                    decoding="async"
                    className="h-auto w-full select-none drop-shadow-[0_3px_4px_rgba(22,46,16,0.26)]"
                    style={{
                      transform: prop.flip ? 'scaleX(-1)' : undefined,
                      transformOrigin: 'bottom center',
                    }}
                  />
                </div>
              );
            })}
          </div>

          {/* Interactive Tower Plots & Built Defense Towers (FIXED size across L1->L2->L3) */}
          {info.towerSlots.map((slot, idx) => {
            const leftPct = (slot.x / ARENA_WIDTH) * 100;
            const topPct = (slot.y / ARENA_HEIGHT) * 100;
            const isSelected = selectedSlotIdx === idx;
            const built = towers[idx] ?? null;
            const anim = simSnap.towerAnims[idx];

            return (
              <button
                key={`${stage}-slot-${idx}`}
                type="button"
                data-tower-slot={idx}
                onClick={(e) => {
                  e.stopPropagation();
                  playHudClickSound(true, isSelected ? 'soft' : 'shield');
                  setSelectedSlotIdx(isSelected ? null : idx);
                  setPreviewTypeId(null);
                }}
                aria-label={
                  built
                    ? `${TOWER_DEFS[built.typeId].name} cấp ${built.level} tại ô ${idx + 1}`
                    : `Ô đặt tháp số ${idx + 1}`
                }
                className={`group absolute flex -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center transition-transform duration-150 ${
                  isSelected ? 'scale-105' : 'hover:scale-108 active:scale-95'
                }`}
                style={{
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                  width: '6.2%',
                  minWidth: '30px',
                  maxWidth: '74px',
                  zIndex: isSelected ? Math.round(slot.y) + 40 : Math.round(slot.y) + 8,
                }}
              >
                {isSelected ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-1.5 rounded-full border-2 border-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.85)]"
                  />
                ) : null}

                {/* Base stone/wood tower foundation pad */}
                <img
                  src={GAME_ASSETS.arena.towerPad}
                  alt={built ? '' : `Ô đặt tháp #${idx + 1}`}
                  draggable={false}
                  decoding="async"
                  className="h-auto w-full select-none drop-shadow-[0_2px_3px_rgba(20,42,14,0.28)]"
                />

                {/* Standing Hand-Painted Base + Simple Painted Chibi Defender (FIXED size for L1, L2, L3 & all rarities) */}
                {built ? (
                  <>
                    <span className="pointer-events-none absolute bottom-[14%] left-1/2 h-[175%] w-[108%] -translate-x-1/2">
                      <TowerUnit
                        typeId={built.typeId}
                        level={built.level}
                        rarity={built.rarity}
                        facing={anim?.facing ?? 1}
                        aimAngleDeg={anim?.aimAngleDeg ?? -6}
                        shotPulse={anim?.shotPulse ?? 0}
                      />
                    </span>

                    {/* Compact rarity-tinted border + level stars underneath tower base */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-1.5 left-1/2 flex -translate-x-1/2 items-center gap-[1px] rounded-full border px-1 py-[1px]"
                      style={{
                        backgroundColor: 'rgba(15, 32, 48, 0.90)',
                        borderColor: TOWER_RARITIES[built.rarity].borderColor,
                      }}
                    >
                      {[1, 2, 3].map((lvl) => (
                        <Star
                          key={lvl}
                          className={`h-2 w-2 sm:h-2.5 sm:w-2.5 ${
                            lvl <= built.level
                              ? 'fill-amber-300 text-amber-500'
                              : 'fill-slate-700 text-slate-500'
                          }`}
                        />
                      ))}
                    </span>
                  </>
                ) : null}
              </button>
            );
          })}

          {/* Live Animation Overlay: Cute Practice Slimes, 1/2/3 Arrows, Cannonballs, Magic Bolts & Damage Pops */}
          {simSnap.slimes.length > 0 ||
          simSnap.projectiles.length > 0 ||
          simSnap.blasts.length > 0 ||
          simSnap.pops.length > 0 ? (
            <svg
              viewBox={`0 0 ${ARENA_WIDTH} ${ARENA_HEIGHT}`}
              className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
              style={{ zIndex: 960 }}
              aria-hidden="true"
            >
              {/* Practice Slimes marching along curved road */}
              {simSnap.slimes.map((sl) => {
                const p = samplePolylineAt(roadMetrics, sl.progress);
                const hpPct = Math.max(0, Math.min(1, sl.hp / sl.maxHp));
                return (
                  <g key={sl.id} transform={`translate(${p.x}, ${p.y})`}>
                    <ellipse cx="0" cy="4" rx="14" ry="5.5" fill="rgba(22, 38, 16, 0.30)" />
                    <g className="td-anim-slime">
                      <path
                        d="M-14,2 Q-15,-18 0,-19 Q15,-18 14,2 Q0,8 -14,2 Z"
                        fill={sl.hitFlash > 0.25 ? '#ffffff' : sl.color}
                        stroke="#241822"
                        strokeWidth="2.8"
                        strokeLinejoin="round"
                      />
                      <circle cx="-4.5" cy="-6" r="2.2" fill="#1b141a" />
                      <circle cx="5" cy="-6" r="2.2" fill="#1b141a" />
                    </g>
                    {/* Tiny crisp HP bar */}
                    <rect x="-15" y="-29" width="30" height="4.5" rx="2" fill="rgba(15, 23, 42, 0.78)" />
                    <rect
                      x="-14"
                      y="-28"
                      width={28 * hpPct}
                      height="2.5"
                      rx="1.2"
                      fill={hpPct > 0.45 ? '#4ade80' : '#f87171'}
                    />
                  </g>
                );
              })}

              {/* Projectiles */}
              {simSnap.projectiles.map((pr) =>
                pr.kind === 'archer' ? (
                  <g
                    key={pr.id}
                    transform={`translate(${pr.x}, ${pr.y}) rotate(${pr.angleDeg})`}
                  >
                    <line x1="-18" y1="0" x2="8" y2="0" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
                    <line x1="-10" y1="0" x2="9" y2="0" stroke="#4f2f16" strokeWidth="2.8" strokeLinecap="round" />
                    <polygon points="14,0 6,-4 6,4" fill="#eef2f6" stroke="#1f2937" strokeWidth="1.2" />
                    <polygon points="-10,0 -15,-3.5 -12,0 -15,3.5" fill="#e53e3e" />
                  </g>
                ) : pr.kind === 'cannon' ? (
                  <g key={pr.id} transform={`translate(${pr.x}, ${pr.y})`}>
                    <circle r="7.5" fill="#2d343b" stroke="#111315" strokeWidth="2" />
                    <circle cx="-2.2" cy="-2.2" r="2.1" fill="#8b95a1" />
                  </g>
                ) : (
                  <g key={pr.id} transform={`translate(${pr.x}, ${pr.y})`}>
                    <circle r={6 + pr.level * 1.5} fill="#38bdf8" opacity="0.45" />
                    <circle r={3.8 + pr.level * 0.9} fill="#e0f2fe" stroke="#2563eb" strokeWidth="2" />
                  </g>
                ),
              )}

              {/* Impact explosions, magic bursts & arrow sparks */}
              {simSnap.blasts.map((b) => {
                const t = Math.min(1, b.age / b.duration);
                const r = b.radius * (0.35 + t * 0.85);
                const opacity = Math.max(0, 1 - t);
                if (b.kind === 'explosion') {
                  return (
                    <g key={b.id} transform={`translate(${b.x}, ${b.y})`} opacity={opacity}>
                      <circle r={r} fill="#fb923c" opacity="0.48" />
                      <circle r={r * 0.65} fill="none" stroke="#fef08a" strokeWidth="4" />
                      <circle r={r * 0.38} fill="#fff7ed" />
                    </g>
                  );
                }
                if (b.kind === 'magic') {
                  return (
                    <g key={b.id} transform={`translate(${b.x}, ${b.y})`} opacity={opacity}>
                      <circle r={r} fill="none" stroke="#38bdf8" strokeWidth="3.5" />
                      <circle r={r * 0.5} fill="#bae6fd" opacity="0.65" />
                    </g>
                  );
                }
                return (
                  <circle
                    key={b.id}
                    cx={b.x}
                    cy={b.y}
                    r={r}
                    fill="#fef08a"
                    opacity={opacity}
                  />
                );
              })}

              {/* Crisp floating damage pops */}
              {simSnap.pops.map((pop) => {
                const t = Math.min(1, pop.age / pop.duration);
                return (
                  <text
                    key={pop.id}
                    x={pop.x}
                    y={pop.y - t * 24}
                    textAnchor="middle"
                    fontSize="15"
                    fontWeight="800"
                    fill={pop.color}
                    stroke="#0f172a"
                    strokeWidth="3.2"
                    paintOrder="stroke"
                    opacity={Math.max(0, 1 - t * 0.9)}
                  >
                    {pop.text}
                  </text>
                );
              })}
            </svg>
          ) : null}

          {/* Clean, Iconic Cedar-Timber Spawn Gate */}
          <div
            className="pointer-events-none absolute flex -translate-x-[50%] -translate-y-[74%] flex-col items-center"
            style={{
              left: `${(spawn.x / ARENA_WIDTH) * 100}%`,
              top: `${(spawn.y / ARENA_HEIGHT) * 100}%`,
              width: '7.8%',
              minWidth: '42px',
              maxWidth: '94px',
              zIndex: 990,
            }}
          >
            <img
              src={GAME_ASSETS.arena.spawnGate}
              alt="Cổng quái vật"
              draggable={false}
              decoding="async"
              className="h-auto w-full drop-shadow-[0_4px_5px_rgba(20,38,14,0.34)]"
            />
            <span
              className="mt-0.5 rounded-full border border-white/75 px-1.5 py-[1px] text-[8px] font-bold text-white whitespace-nowrap shadow sm:px-2 sm:text-[10px]"
              style={{ backgroundColor: 'rgba(136, 36, 32, 0.96)' }}
            >
              Cổng quái
            </span>
          </div>

          {/* Storybook Defender Gatehouse Keep */}
          <div
            className="pointer-events-none absolute flex -translate-x-[48%] -translate-y-[66%] flex-col items-center"
            style={{
              left: `${(base.x / ARENA_WIDTH) * 100}%`,
              top: `${(base.y / ARENA_HEIGHT) * 100}%`,
              width: '9.4%',
              minWidth: '50px',
              maxWidth: '112px',
              zIndex: 990,
            }}
          >
            <img
              src={GAME_ASSETS.arena.castleBase}
              alt="Thành phòng thủ"
              draggable={false}
              decoding="async"
              className="h-auto w-full drop-shadow-[0_4px_5px_rgba(20,38,14,0.34)]"
            />
            <span
              className="mt-0.5 rounded-full border border-white/75 px-1.5 py-[1px] text-[8px] font-bold text-white whitespace-nowrap shadow sm:px-2 sm:text-[10px]"
              style={{ backgroundColor: 'rgba(28, 56, 102, 0.96)' }}
            >
              Thành
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Floating Dock: Build 3 Manned Towers OR Upgrade/Sell Selected Tower OR Slim Status */}
      <footer
        className="pointer-events-none absolute inset-x-0 bottom-1.5 z-[1100] flex items-center justify-center px-2"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {selectedSlotIdx !== null && !selectedTower ? (
          <div
            className="pointer-events-auto flex max-w-[97vw] flex-col items-center gap-1 rounded-2xl border border-white/30 px-2 py-1.5 shadow-xl sm:gap-1.5 sm:px-3 sm:py-2"
            style={{ backgroundColor: 'rgba(13, 29, 46, 0.95)' }}
          >
            {/* 5-Tier Rarity Selector (Phổ biến weakest -> Huyền thoại strongest) */}
            <div className="flex flex-wrap items-center justify-center gap-1">
              {RARITY_ORDER.map((rid) => {
                const r = TOWER_RARITIES[rid];
                const active = selectedRarity === rid;
                return (
                  <button
                    key={rid}
                    type="button"
                    onClick={() => {
                      playHudClickSound(true, 'soft');
                      setSelectedRarity(rid);
                    }}
                    className={`cursor-pointer whitespace-nowrap rounded-full border px-2 py-[2px] text-[9px] font-bold transition-transform active:scale-95 sm:px-2.5 sm:text-[10.5px] ${
                      active ? 'scale-[1.04] shadow-sm' : 'opacity-72 hover:opacity-100'
                    }`}
                    style={{
                      color: active ? '#0f172a' : r.color,
                      backgroundColor: active ? r.color : 'rgba(255,255,255,0.06)',
                      borderColor: r.borderColor,
                    }}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>

            {/* 3 Tower Buttons priced for selected rarity */}
            <div className="flex items-center gap-1.5 sm:gap-2.5">
              {TOWER_LIST.map((def) => {
                const cost = getTowerBuildCost(def.id, selectedRarity);
                const r = TOWER_RARITIES[selectedRarity];
                const stats1 = getTowerStatsAtLevel(def.id, 1, selectedRarity);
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
                    aria-label={`Dựng ${def.name} ${r.label} giá ${cost} vàng`}
                    className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-2 py-1 text-left transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 sm:gap-2 sm:px-3 sm:py-1.5 ${
                      isPreviewing ? 'ring-1' : ''
                    }`}
                    style={{
                      backgroundColor: isPreviewing ? r.bgTint : 'rgba(255, 255, 255, 0.08)',
                      borderColor: isPreviewing ? r.color : r.borderColor,
                    }}
                  >
                    <span className="mt-1 h-9 w-7 shrink-0 sm:h-11 sm:w-8">
                      <TowerUnit typeId={def.id} level={1} rarity={selectedRarity} compact />
                    </span>
                    <div className="flex flex-col leading-tight">
                      <span className="whitespace-nowrap text-[10px] font-bold text-white sm:text-xs">
                        {def.name}
                      </span>
                      <span className="hidden whitespace-nowrap text-[9px] text-white/75 md:inline">
                        ST {stats1.damage} · {def.role}
                      </span>
                      <span className="inline-flex items-center gap-0.5 font-mono text-[9.5px] font-bold text-amber-300 sm:text-[10.5px]">
                        <Coins className="h-2.5 w-2.5" aria-hidden="true" />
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
                className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/30 text-white hover:brightness-125"
                style={{ backgroundColor: 'rgba(255, 255, 255, 0.12)' }}
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : selectedSlotIdx !== null && selectedTower ? (
          (() => {
            const def = TOWER_DEFS[selectedTower.typeId];
            const rar = TOWER_RARITIES[selectedTower.rarity];
            const stats = getTowerStatsAtLevel(selectedTower.typeId, selectedTower.level, selectedTower.rarity);
            const upgradeCost = getUpgradeCost(selectedTower);
            const refund = getSellRefund(selectedTower);
            const canUpgrade = upgradeCost !== null && gold >= upgradeCost;

            return (
              <div
                className="pointer-events-auto flex max-w-[96vw] items-center gap-2 rounded-2xl border px-3 py-1.5 text-white shadow-xl sm:gap-3 sm:px-4 sm:py-2"
                style={{
                  backgroundColor: 'rgba(13, 29, 46, 0.95)',
                  borderColor: rar.borderColor,
                }}
              >
                <span className="mt-1 h-10 w-8 shrink-0 sm:h-12 sm:w-9">
                  <TowerUnit
                    typeId={selectedTower.typeId}
                    level={selectedTower.level}
                    rarity={selectedTower.rarity}
                    compact
                  />
                </span>
                <div className="flex flex-col leading-tight">
                  <span className="flex items-center gap-1.5 whitespace-nowrap text-[11px] font-extrabold text-white sm:text-xs">
                    <span>{def.name} · Cấp {selectedTower.level}/3</span>
                    <span
                      className="rounded-full border px-1.5 py-[1px] text-[8.5px] font-bold sm:text-[9.5px]"
                      style={{
                        color: rar.color,
                        backgroundColor: rar.bgTint,
                        borderColor: rar.borderColor,
                      }}
                    >
                      {rar.label}
                    </span>
                  </span>
                  <span className="whitespace-nowrap text-[9.5px] text-white/85 sm:text-[10.5px]">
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
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-emerald-200/70 bg-emerald-600 px-2.5 py-1.5 text-[10.5px] font-bold text-white shadow hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-45 sm:px-3 sm:text-xs"
                  >
                    <ArrowUpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="whitespace-nowrap">Nâng cấp ({upgradeCost})</span>
                  </button>
                ) : (
                  <span className="whitespace-nowrap rounded-xl border border-amber-300/60 px-2.5 py-1 text-[10px] font-bold text-amber-200">
                    Tối đa
                  </span>
                )}

                <button
                  type="button"
                  onClick={handleSell}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-red-200/60 bg-red-600 px-2.5 py-1.5 text-[10.5px] font-bold text-white shadow hover:bg-red-500 sm:px-3 sm:text-xs"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="whitespace-nowrap">Bán (+{refund})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedSlotIdx(null)}
                  aria-label="Đóng thông tin tháp"
                  className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/30 text-white hover:brightness-125"
                  style={{ backgroundColor: 'rgba(255, 255, 255, 0.12)' }}
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          })()
        ) : (
          <AiPlate
            variant="navy"
            className="pointer-events-auto max-w-[94vw] px-4 py-0.5 text-[10px] font-bold sm:px-5 sm:py-1 sm:text-xs"
          >
            <span className="truncate text-center">
              {builtCount > 0
                ? `Đã dựng ${builtCount}/${info.towerSlots.length} tháp · Màn ${info.stage} · ${info.biomeLabel}`
                : `Bấm vào ô (+) để dựng 1 trong 3 loại tháp · ${info.biomeLabel}`}
            </span>
          </AiPlate>
        )}
      </footer>
    </main>
  );
}
