import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Compass,
  Map as MapIcon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GAME_ASSETS, type AssetPropId } from '../game/assetManifest';
import { buildSmoothSvgPath } from '../game/chapterMapData';
import {
  TRIO_ARENA_H,
  TRIO_ARENA_W,
  TRIO_TOWER_SLOTS,
  TRIO_TRACK_POINTS,
  createTrioSimState,
  evalEnemyPose,
  getTrioTowerRange,
  setTrioTowerLevel,
  setTrioTowerRarity,
  spawnTrioEnemy,
  stepTrioSim,
  triggerTrioRebuild,
  triggerTrioWave,
  type TrioEnemy,
  type TrioSimState,
} from '../game/svgTrioEngine';
import {
  RARITY_ORDER,
  TOWER_DEFS,
  TOWER_RARITIES,
  getTowerStatsAtLevel,
  type TowerRarityId,
} from '../game/towerData';
import { playGeoBowSound, playHudClickSound } from '../hud/soundFx';
import { SimpleSvgTower } from './SimpleSvgTowers';

interface SvgTrioShowcaseProps {
  onOpenLegacyMap: () => void;
}

const INK = '#2a221d';
const TRACK_PATH_D = buildSmoothSvgPath(TRIO_TRACK_POINTS);
const SHORT_NAMES = ['Cung', 'Bom', 'Phép'] as const;

interface BiomePreset {
  id: string;
  label: string;
  bg: string;
  backdropHex: string;
  roadRim: string;
  roadFill: string;
  roadDash: string;
  props: ReadonlyArray<{ id: AssetPropId; x: number; y: number; w: number; h: number }>;
}

// Reuses existing AI-generated biome maps & props while keeping our simple SVG towers center stage
const BIOME_PRESETS: readonly BiomePreset[] = [
  {
    id: 'meadow',
    label: 'Đồng cỏ',
    bg: GAME_ASSETS.bg.arenaMeadow,
    backdropHex: '#5b993f',
    roadRim: '#a9804e',
    roadFill: '#e8cfa0',
    roadDash: '#c6a066',
    props: [
      { id: 'windmill', x: 148, y: 112, w: 68, h: 86 },
      { id: 'bushDaisy', x: 256, y: 118, w: 58, h: 38 },
      { id: 'flowersTuft', x: 416, y: 112, w: 50, h: 34 },
      { id: 'lanternPost', x: 586, y: 118, w: 32, h: 66 },
      { id: 'cottageHut', x: 850, y: 120, w: 72, h: 72 },
      { id: 'haystack', x: 158, y: 388, w: 56, h: 50 },
      { id: 'lilyPond', x: 232, y: 454, w: 86, h: 52 },
      { id: 'rock', x: 758, y: 446, w: 54, h: 46 },
      { id: 'treeOak', x: 874, y: 394, w: 72, h: 80 },
    ],
  },
  {
    id: 'blossom',
    label: 'Anh đào',
    bg: GAME_ASSETS.bg.arenaBlossom,
    backdropHex: '#6da557',
    roadRim: '#b58d7a',
    roadFill: '#f3e1d6',
    roadDash: '#d7b2a2',
    props: [
      { id: 'treeBlossom', x: 146, y: 116, w: 70, h: 78 },
      { id: 'stoneBench', x: 412, y: 118, w: 66, h: 44 },
      { id: 'lanternPost', x: 588, y: 116, w: 32, h: 66 },
      { id: 'treeBlossom', x: 854, y: 118, w: 72, h: 80 },
      { id: 'flowersTuft', x: 170, y: 392, w: 54, h: 36 },
      { id: 'lilyPond', x: 248, y: 454, w: 86, h: 52 },
      { id: 'wishingWell', x: 854, y: 394, w: 58, h: 74 },
      { id: 'shrubStones', x: 748, y: 446, w: 54, h: 38 },
    ],
  },
  {
    id: 'autumn',
    label: 'Rừng phong',
    bg: GAME_ASSETS.bg.arenaAutumn,
    backdropHex: '#6f853b',
    roadRim: '#8d5b34',
    roadFill: '#dfb886',
    roadDash: '#b8834b',
    props: [
      { id: 'autumnTree', x: 146, y: 116, w: 70, h: 78 },
      { id: 'pumpkinPatch', x: 408, y: 118, w: 68, h: 44 },
      { id: 'campfire', x: 588, y: 120, w: 64, h: 36 },
      { id: 'cottageHut', x: 852, y: 122, w: 72, h: 72 },
      { id: 'haystack', x: 158, y: 390, w: 56, h: 50 },
      { id: 'mushrooms', x: 242, y: 450, w: 56, h: 42 },
      { id: 'autumnTree', x: 866, y: 394, w: 72, h: 80 },
      { id: 'rock', x: 754, y: 448, w: 54, h: 46 },
    ],
  },
  {
    id: 'coast',
    label: 'Bờ biển',
    bg: GAME_ASSETS.bg.arenaCoast,
    backdropHex: '#3f95a3',
    roadRim: '#9d8968',
    roadFill: '#f1dfb9',
    roadDash: '#cbb286',
    props: [
      { id: 'scoutTent', x: 146, y: 120, w: 70, h: 54 },
      { id: 'shrubStones', x: 410, y: 116, w: 56, h: 38 },
      { id: 'signpostLogs', x: 590, y: 120, w: 62, h: 56 },
      { id: 'treePine', x: 858, y: 116, w: 62, h: 80 },
      { id: 'rock', x: 154, y: 392, w: 56, h: 48 },
      { id: 'fernsReeds', x: 246, y: 448, w: 56, h: 42 },
      { id: 'campfire', x: 846, y: 394, w: 66, h: 36 },
      { id: 'rock', x: 750, y: 448, w: 52, h: 44 },
    ],
  },
  {
    id: 'highland',
    label: 'Cao nguyên',
    bg: GAME_ASSETS.bg.arenaHighland,
    backdropHex: '#5a7852',
    roadRim: '#6a6f75',
    roadFill: '#d2cfc4',
    roadDash: '#9b988d',
    props: [
      { id: 'obelisk', x: 146, y: 116, w: 42, h: 74 },
      { id: 'ruin', x: 410, y: 116, w: 48, h: 56 },
      { id: 'lanternPost', x: 590, y: 118, w: 32, h: 66 },
      { id: 'treePine', x: 858, y: 116, w: 62, h: 80 },
      { id: 'rock', x: 158, y: 392, w: 56, h: 48 },
      { id: 'ruin', x: 244, y: 444, w: 48, h: 54 },
      { id: 'scoutTent', x: 854, y: 394, w: 72, h: 56 },
      { id: 'shrubStones', x: 748, y: 448, w: 56, h: 38 },
    ],
  },
];

// Tuned display size per AI enemy archetype (slime small, goblin nimble, orc sturdy, golem heavy)
const ENEMY_SIZE: Record<TrioEnemy['colorKey'], { w: number; h: number; hpY: number }> = {
  coral: { w: 42, h: 42, hpY: -56 },
  amber: { w: 48, h: 48, hpY: -56 },
  teal: { w: 50, h: 50, hpY: -56 },
  violet: { w: 58, h: 58, hpY: -64 },
};

export function SvgTrioShowcase({ onOpenLegacyMap }: SvgTrioShowcaseProps) {
  const simRef = useRef<TrioSimState>(createTrioSimState());
  const [, setTick] = useState(0);

  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [biomeIdx, setBiomeIdx] = useState<number>(0);
  const [paused, setPaused] = useState<boolean>(false);
  const [speed, setSpeed] = useState<0.35 | 1 | 2>(1);
  const [showRange, setShowRange] = useState<boolean>(true);
  const [soundOn, setSoundOn] = useState<boolean>(true);

  const cfgRef = useRef({ speed, soundOn });
  cfgRef.current = { speed, soundOn };

  useEffect(() => {
    if (paused) return;
    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const cfg = cfgRef.current;

      stepTrioSim(simRef.current, dt * cfg.speed, (ev) => {
        playGeoBowSound(cfg.soundOn, ev);
      });
      setTick((t) => (t + 1) % 100000);
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [paused]);

  const sim = simRef.current;
  const biome = BIOME_PRESETS[biomeIdx];
  const activeTower = sim.towers[selectedIdx];
  const activeSlot = TRIO_TOWER_SLOTS[selectedIdx];
  const activeDef = TOWER_DEFS[activeTower.typeId];
  const activeRar = TOWER_RARITIES[activeTower.rarity];
  const activeStats = getTowerStatsAtLevel(activeTower.typeId, activeTower.level, activeTower.rarity);
  const activeRange = getTrioTowerRange(activeTower.typeId, activeTower.level, activeTower.rarity);

  const handleSetLevel = (lv: 1 | 2 | 3) => {
    setTrioTowerLevel(simRef.current, selectedIdx, lv);
    playGeoBowSound(soundOn, 'upgrade');
    setTick((t) => t + 1);
  };

  const handleSetRarity = (rarity: TowerRarityId) => {
    setTrioTowerRarity(simRef.current, selectedIdx, rarity);
    playGeoBowSound(soundOn, 'upgrade');
    setTick((t) => t + 1);
  };

  const handleRebuild = () => {
    triggerTrioRebuild(simRef.current, selectedIdx);
    playGeoBowSound(soundOn, 'build');
    setTick((t) => t + 1);
  };

  const handleSpawnWave = () => {
    triggerTrioWave(simRef.current);
    playHudClickSound(soundOn, 'shield');
    setTick((t) => t + 1);
  };

  const handleCycleBiome = () => {
    setBiomeIdx((i) => (i + 1) % BIOME_PRESETS.length);
    playHudClickSound(soundOn, 'soft');
  };

  const startPt = TRIO_TRACK_POINTS[0];
  const endPt = TRIO_TRACK_POINTS[TRIO_TRACK_POINTS.length - 1];

  return (
    <main
      className="fixed inset-0 flex h-[100dvh] w-full flex-col overflow-hidden text-[#2a221d] select-none"
      style={{ backgroundColor: biome.backdropHex }}
    >
      {/* Full-bleed AI-painted arena background matching active biome */}
      <img
        src={biome.bg}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
      />
      {/* Gentle edge vignette so top stats & bottom dock stay crystal-clear without heavy boxes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/35 to-transparent"
      />

      {/* Hybrid Battlefield: AI Map + AI Props + AI Enemies + Hand-Drawn Simple SVG Towers */}
      <div
        onClick={() => {
          spawnTrioEnemy(simRef.current);
          playHudClickSound(soundOn, 'soft');
          setTick((t) => t + 1);
        }}
        className="relative z-10 flex flex-1 cursor-pointer items-center justify-center overflow-hidden pt-[40px] pb-[76px] sm:pt-[46px] sm:pb-[84px]"
      >
        <svg
          viewBox={`0 0 ${TRIO_ARENA_W} ${TRIO_ARENA_H}`}
          preserveAspectRatio="xMidYMid meet"
          className="h-full w-full"
          role="img"
          aria-label="Ba tháp phòng thủ SVG đơn giản trên bản đồ và quái ảnh AI"
        >
          {/* Clean winding sandy/stone road matching the active AI biome */}
          <path d={TRACK_PATH_D} fill="none" stroke="rgba(26,20,14,0.28)" strokeWidth="58" strokeLinecap="round" strokeLinejoin="round" />
          <path d={TRACK_PATH_D} fill="none" stroke={biome.roadRim} strokeWidth="49" strokeLinecap="round" strokeLinejoin="round" />
          <path d={TRACK_PATH_D} fill="none" stroke={biome.roadFill} strokeWidth="39" strokeLinecap="round" strokeLinejoin="round" />
          <path d={TRACK_PATH_D} fill="none" stroke="rgba(255,255,255,0.34)" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
          <path
            d={TRACK_PATH_D}
            fill="none"
            stroke={biome.roadDash}
            strokeWidth="3.5"
            strokeDasharray="10 16"
            strokeDashoffset={-sim.elapsed * 26}
            strokeLinecap="round"
            opacity="0.78"
          />

          {/* AI-painted scenery props framing the road cleanly */}
          {biome.props.map((prop, i) => (
            <g key={`${biome.id}-${prop.id}-${i}`} transform={`translate(${prop.x}, ${prop.y})`}>
              <ellipse cx="0" cy={prop.h * 0.36} rx={prop.w * 0.42} ry={prop.h * 0.14} fill="rgba(24, 34, 16, 0.28)" />
              <image
                href={GAME_ASSETS.props[prop.id]}
                x={-prop.w / 2}
                y={-prop.h / 2}
                width={prop.w}
                height={prop.h}
                preserveAspectRatio="xMidYMax meet"
              />
            </g>
          ))}

          {/* Range circle around currently selected tower */}
          {showRange ? (
            <circle
              cx={activeSlot.x}
              cy={activeSlot.y + 18}
              r={activeRange}
              fill="rgba(255, 255, 255, 0.08)"
              stroke={activeTower.rarity === 'common' ? 'rgba(255, 255, 255, 0.78)' : activeRar.borderColor}
              strokeWidth="2.6"
              strokeDasharray="9 8"
            />
          ) : null}

          {/* AI-painted Spawn Gate */}
          <g transform={`translate(${startPt.x}, ${startPt.y - 4})`}>
            <ellipse cx="0" cy="24" rx="34" ry="11" fill="rgba(24, 30, 16, 0.34)" />
            <image
              href={GAME_ASSETS.arena.spawnGate}
              x="-42"
              y="-48"
              width="84"
              height="80"
              preserveAspectRatio="xMidYMax meet"
            />
          </g>

          {/* AI-painted Defender Castle (shakes & flashes briefly when enemy reaches door) */}
          <g
            transform={`translate(${(endPt.x - 4 + (sim.castleFlash > 0.05 ? Math.sin(sim.elapsed * 65) * sim.castleFlash * 4 : 0)).toFixed(1)}, ${endPt.y - 4})`}
          >
            <ellipse cx="0" cy="26" rx="44" ry="13" fill="rgba(24, 30, 16, 0.34)" />
            <image
              href={GAME_ASSETS.arena.castleBase}
              x="-54"
              y="-64"
              width="108"
              height="96"
              preserveAspectRatio="xMidYMax meet"
              style={sim.castleFlash > 0.25 ? { filter: `brightness(${(1 + sim.castleFlash * 0.55).toFixed(2)})` } : undefined}
            />
          </g>

          {/* AI-painted stone tower pads under all 3 SVG towers */}
          {TRIO_TOWER_SLOTS.map((slot) => (
            <image
              key={`pad-${slot.typeId}`}
              href={GAME_ASSETS.arena.towerPad}
              x={slot.x - 54}
              y={slot.y + 14}
              width="108"
              height="56"
              preserveAspectRatio="xMidYMid meet"
              opacity="0.96"
            />
          ))}

          {/* Crisp selection ring framing selected tower pad */}
          <ellipse
            cx={activeSlot.x}
            cy={activeSlot.y + 42}
            rx="59"
            ry="23"
            fill="none"
            stroke={activeTower.rarity === 'common' ? '#fffdf5' : activeRar.color}
            strokeWidth="3"
            strokeDasharray="10 6"
            opacity="0.94"
          />

          {/* The 3 Hand-Drawn Simple Flat-Vector SVG Towers (Archer, Bomb, Mage) */}
          {sim.towers.map((tower, idx) => {
            const slot = TRIO_TOWER_SLOTS[idx];
            const cosAim = Math.cos(tower.aimAngle);
            const facing: 1 | -1 = cosAim >= -0.04 ? 1 : -1;
            const aimAngleDeg =
              facing === 1
                ? (Math.atan2(Math.sin(tower.aimAngle), Math.max(0.05, cosAim)) * 180) / Math.PI
                : (Math.atan2(Math.sin(tower.aimAngle), Math.max(0.05, -cosAim)) * 180) / Math.PI;

            return (
              <g
                key={tower.typeId}
                transform={`translate(${slot.x}, ${slot.y})`}
                className="cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedIdx(idx);
                  playHudClickSound(soundOn, 'soft');
                }}
              >
                <SimpleSvgTower
                  typeId={tower.typeId}
                  rarity={tower.rarity}
                  level={tower.level}
                  facing={facing}
                  aimAngleDeg={aimAngleDeg}
                  drawProgress={tower.drawProgress}
                  stringVibTime={tower.stringVibTime}
                  recoilOffset={tower.recoilOffset}
                  muzzleFlash={tower.muzzleFlash}
                  elapsed={sim.elapsed}
                  buildAnim={tower.buildAnim}
                  upgradePulse={tower.upgradePulse}
                />
                <text
                  x="0"
                  y="60"
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="800"
                  fill={selectedIdx === idx ? '#fef08a' : '#ffffff'}
                  stroke={INK}
                  strokeWidth="3.4"
                  paintOrder="stroke"
                >
                  {TOWER_DEFS[tower.typeId].name}
                </text>
              </g>
            );
          })}

          {/* AI-generated Cartoon Enemies with full procedural animations (spawn, gait, hit recoil, flash, aura) */}
          {sim.enemies.map((e) => {
            const sz = ENEMY_SIZE[e.colorKey];
            const pose = evalEnemyPose(e, sim.elapsed);
            const hpPct = Math.max(0, Math.min(1, e.hp / e.maxHp));
            const dir = Math.cos(e.angle) >= -0.05 ? 1 : -1;
            const href = GAME_ASSETS.enemies[e.colorKey];
            const isFlashing = e.hitFlash > 0.22;

            return (
              <g key={e.id} transform={`translate(${(e.x + pose.offsetX).toFixed(1)}, ${e.y.toFixed(1)})`} opacity={pose.opacity.toFixed(2)}>
                {/* Dynamic contact shadow shrinks on jump & widens on stomp landing */}
                <ellipse
                  cx="0"
                  cy="8"
                  rx={(sz.w * 0.35 * pose.shadowScale).toFixed(1)}
                  ry={(6.8 * pose.shadowScale).toFixed(1)}
                  fill="rgba(22, 26, 16, 0.38)"
                />
                {/* Transform anchored cleanly at enemy feet (y=+8) so squash & tilt stay grounded! */}
                <g
                  transform={`translate(0, ${(8 + pose.offsetY).toFixed(1)}) rotate(${(dir * pose.tiltDeg).toFixed(1)}) scale(${(dir * pose.scaleX).toFixed(3)}, ${pose.scaleY.toFixed(3)})`}
                >
                  {/* Subtle amethyst crystal aura behind Golem */}
                  {e.colorKey === 'violet' ? (
                    <circle
                      cx={-sz.w * 0.22}
                      cy={-sz.h * 0.62}
                      r={10 + pose.crystalPulse * 4}
                      fill="#c084fc"
                      opacity={(0.18 + pose.crystalPulse * 0.16).toFixed(2)}
                    />
                  ) : null}
                  <image
                    href={href}
                    x={-sz.w / 2}
                    y={-sz.h + 2}
                    width={sz.w}
                    height={sz.h}
                    preserveAspectRatio="xMidYMax meet"
                    style={isFlashing ? { filter: 'brightness(2.5) saturate(0.2)' } : undefined}
                  />
                </g>
                {e.hp < e.maxHp ? (
                  <g transform={`translate(0, ${sz.hpY})`}>
                    <rect x="-17" y="0" width="34" height="5.5" rx="2.7" fill="rgba(26, 20, 16, 0.78)" />
                    <rect
                      x="-15.5"
                      y="1.2"
                      width={Math.max(2, 31 * hpPct)}
                      height="3.1"
                      rx="1.6"
                      fill={hpPct > 0.42 ? '#6ee77b' : '#f87171'}
                    />
                  </g>
                ) : null}
              </g>
            );
          })}

          {/* Defeated Enemies tumbling upward & fading out dramatically */}
          {sim.dyingEnemies.map((d) => {
            const sz = ENEMY_SIZE[d.colorKey];
            const t = Math.min(1, d.age / d.duration);
            const rot = d.spinDir * t * 145;
            const sc = Math.max(0.25, 1 + Math.sin(t * Math.PI) * 0.18 - t * 0.52);
            const op = Math.max(0, 1 - t * t);
            return (
              <g
                key={`die-${d.id}`}
                transform={`translate(${d.x.toFixed(1)}, ${d.y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${(d.dir * sc).toFixed(2)}, ${sc.toFixed(2)})`}
                opacity={op.toFixed(2)}
              >
                <image
                  href={GAME_ASSETS.enemies[d.colorKey]}
                  x={-sz.w / 2}
                  y={-sz.h + 10}
                  width={sz.w}
                  height={sz.h}
                  preserveAspectRatio="xMidYMax meet"
                  style={t < 0.25 ? { filter: 'brightness(2.8) saturate(0.15)' } : undefined}
                />
              </g>
            );
          })}

          {/* Projectiles: Arrows, Arcing Bombs & Glowing Magic Bolts */}
          {sim.projectiles.map((p) => {
            if (p.kind === 'arrow') {
              const deg = (p.angle * 180) / Math.PI;
              const isLeg = p.rarity === 'legendary';
              return (
                <g key={p.id} transform={`translate(${p.x}, ${p.y}) rotate(${deg.toFixed(1)})`}>
                  <line
                    x1="-20"
                    y1="0"
                    x2="-4"
                    y2="0"
                    stroke={isLeg ? 'rgba(254, 240, 138, 0.9)' : 'rgba(255,255,255,0.62)'}
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                  <line x1="-10" y1="0" x2="7" y2="0" stroke={isLeg ? '#f59e0b' : '#5e3a1f'} strokeWidth="2.5" strokeLinecap="round" />
                  <polygon points="13.5,0 5.5,-3.6 5.5,3.6" fill={isLeg ? '#fef08a' : '#f8fafc'} stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
                  <polygon points="-8,0 -13.5,-3 -11,0 -13.5,3" fill={isLeg ? '#f59e0b' : '#dc4c46'} />
                </g>
              );
            }

            if (p.kind === 'bomb') {
              const isLeg = p.rarity === 'legendary';
              return (
                <g key={p.id} transform={`translate(${p.x}, ${p.y})`}>
                  <circle cx="0" cy="0" r="8.5" fill={isLeg ? '#e5a92f' : '#2f3640'} stroke={INK} strokeWidth="2.4" />
                  <circle cx="-2.5" cy="-2.5" r="2.4" fill={isLeg ? '#fef08a' : '#7f8c8d'} />
                  <line x1="2" y1="-8" x2="6" y2="-13" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
                  <circle cx="6.5" cy="-13.5" r="3" fill="#fb923c" />
                  <circle cx="6.5" cy="-13.5" r="1.4" fill="#fef08a" />
                </g>
              );
            }

            const orbOuter = p.rarity === 'legendary' ? '#f59e0b' : p.rarity === 'epic' ? '#a855f7' : '#38bdf8';
            const orbCore = p.rarity === 'legendary' ? '#fffbeb' : '#e0f2fe';
            return (
              <g key={p.id} transform={`translate(${p.x}, ${p.y})`}>
                <circle cx="0" cy="0" r="10.5" fill={orbOuter} opacity="0.45" />
                <circle cx="0" cy="0" r="6" fill={orbOuter} stroke={INK} strokeWidth="1.8" />
                <circle cx="-1.5" cy="-1.5" r="2.4" fill={orbCore} />
              </g>
            );
          })}

          {/* Crisp Bomb Explosions, Magic Rune Bursts, Golem Stomps, Spawn Puffs & Death Rings */}
          {sim.blasts.map((b) => {
            const t = Math.min(1, b.age / b.duration);
            const r = b.radius * (0.35 + t * 0.8);
            const op = Math.max(0, 1 - t);
            if (b.kind === 'explosion') {
              return (
                <g key={b.id} transform={`translate(${b.x}, ${b.y})`} opacity={op}>
                  <circle cx="0" cy="0" r={r} fill={b.rarity === 'legendary' ? '#fde047' : '#fb923c'} opacity="0.48" />
                  <circle cx="0" cy="0" r={r * 0.68} fill="none" stroke="#fef08a" strokeWidth="4" />
                  <circle cx="0" cy="0" r={r * 0.36} fill="#fff7ed" />
                </g>
              );
            }
            if (b.kind === 'magic') {
              const stroke = b.rarity === 'legendary' ? '#fde047' : b.rarity === 'epic' ? '#d8b4fe' : '#38bdf8';
              return (
                <g key={b.id} transform={`translate(${b.x}, ${b.y})`} opacity={op}>
                  <circle cx="0" cy="0" r={r} fill="none" stroke={stroke} strokeWidth="3.5" />
                  <circle cx="0" cy="0" r={r * 0.45} fill="#ffffff" opacity="0.72" />
                </g>
              );
            }
            if (b.kind === 'stomp') {
              return (
                <ellipse
                  key={b.id}
                  cx={b.x}
                  cy={b.y}
                  rx={r * 1.1}
                  ry={r * 0.36}
                  fill="none"
                  stroke={b.color ?? '#cbd5e1'}
                  strokeWidth="2.6"
                  opacity={op * 0.78}
                />
              );
            }
            if (b.kind === 'death') {
              return (
                <g key={b.id} transform={`translate(${b.x}, ${b.y})`} opacity={op}>
                  <circle cx="0" cy="0" r={r * 1.05} fill={b.color ?? '#fde047'} opacity="0.28" />
                  <circle cx="0" cy="0" r={r * 0.85} fill="none" stroke={b.color ?? '#ffffff'} strokeWidth="3.4" />
                </g>
              );
            }
            if (b.kind === 'spawn') {
              return (
                <circle
                  key={b.id}
                  cx={b.x}
                  cy={b.y}
                  r={r * 0.9}
                  fill={b.color ?? '#f5e6c8'}
                  opacity={op * 0.52}
                />
              );
            }
            return <circle key={b.id} cx={b.x} cy={b.y} r={r * 0.65} fill="none" stroke="#fffdf5" strokeWidth="2.4" opacity={op} />;
          })}

          {/* Crisp impact particles */}
          {sim.particles.map((pt, i) => {
            const t = Math.min(1, pt.life / pt.maxLife);
            return <circle key={`pt-${i}`} cx={pt.x} cy={pt.y} r={Math.max(1, pt.size * (1 - t * 0.45))} fill={pt.color} opacity={Math.max(0, 1 - t)} />;
          })}

          {/* Floating damage pops */}
          {sim.pops.map((pop) => {
            const t = Math.min(1, pop.life / pop.maxLife);
            return (
              <text
                key={pop.id}
                x={pop.x}
                y={pop.y}
                textAnchor="middle"
                fontSize="14.5"
                fontWeight="800"
                fill={pop.color}
                stroke={INK}
                strokeWidth="3.4"
                paintOrder="stroke"
                opacity={Math.max(0, 1 - t * t)}
              >
                {pop.text}
              </text>
            );
          })}
        </svg>
      </div>

      {/* Minimal Top Bar */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-3 py-2 sm:px-5 sm:py-3">
        <div className="pointer-events-auto flex flex-col leading-tight">
          <div className="flex items-baseline gap-2">
            <h1 className="whitespace-nowrap font-display text-base font-extrabold tracking-tight text-white drop-shadow-[0_1.5px_0_#2a221d] sm:text-xl">
              {activeDef.name}
            </h1>
            <span
              className="whitespace-nowrap text-xs font-bold drop-shadow-[0_1px_0_#2a221d] sm:text-sm"
              style={{ color: activeTower.rarity === 'common' ? '#f1f5f9' : activeRar.color }}
            >
              {activeRar.label} · Cấp {activeTower.level}
            </span>
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold tabular-nums text-white/95 drop-shadow-[0_1px_0_#2a221d] sm:text-xs">
            <span>ST {activeStats.damage}</span>
            {activeStats.arrowsPerShot ? (
              <>
                <span aria-hidden="true">·</span>
                <span>{activeStats.arrowsPerShot} mũi</span>
              </>
            ) : null}
            {activeStats.splashRadius ? (
              <>
                <span aria-hidden="true">·</span>
                <span>Nổ {activeStats.splashRadius}</span>
              </>
            ) : null}
            <span aria-hidden="true">·</span>
            <span>{activeStats.fireRate}/s</span>
          </div>
        </div>

        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={handleCycleBiome}
            title="Đổi nền bản đồ AI"
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#2a221d] bg-[#fffaf0] px-2.5 text-xs font-bold text-[#2a221d] shadow-[0_2px_0_#2a221d] whitespace-nowrap shrink-0"
          >
            <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{biome.label}</span>
          </button>

          <button
            type="button"
            onClick={() => setSoundOn((v) => !v)}
            aria-label={soundOn ? 'Tắt âm thanh' : 'Bật âm thanh'}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border-2 border-[#2a221d] bg-[#fffaf0] text-[#2a221d] shadow-[0_2px_0_#2a221d]"
          >
            {soundOn ? <Volume2 className="h-4 w-4" aria-hidden="true" /> : <VolumeX className="h-4 w-4" aria-hidden="true" />}
          </button>

          <button
            type="button"
            onClick={() => {
              playHudClickSound(soundOn, 'soft');
              onOpenLegacyMap();
            }}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#2a221d] bg-[#fffaf0] px-3 text-xs font-bold text-[#2a221d] shadow-[0_2px_0_#2a221d] whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Bản đồ cũ</span>
          </button>
        </div>
      </header>

      {/* Compact Two-Row Control Dock */}
      <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-center justify-center px-2 pb-2 sm:pb-3">
        <div className="pointer-events-auto flex max-w-[98vw] flex-col items-center gap-1 rounded-2xl border-2 border-[#2a221d] bg-[#fffaf0] p-1.5 shadow-[0_3px_0_#2a221d]">
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <div role="group" aria-label="Chọn tháp" className="flex items-center gap-0.5 rounded-xl bg-[#ede4d3] p-0.5">
              {SHORT_NAMES.map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    setSelectedIdx(idx);
                    playHudClickSound(soundOn, 'soft');
                  }}
                  className={`cursor-pointer whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition-colors sm:text-xs ${
                    selectedIdx === idx ? 'bg-[#2a221d] text-white' : 'text-[#5b4c42] hover:text-[#2a221d]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div role="group" aria-label="Độ hiếm tháp" className="flex items-center gap-0.5 rounded-xl bg-[#ede4d3] p-0.5">
              {RARITY_ORDER.map((rid) => {
                const r = TOWER_RARITIES[rid];
                const active = activeTower.rarity === rid;
                return (
                  <button
                    key={rid}
                    type="button"
                    onClick={() => handleSetRarity(rid)}
                    className={`cursor-pointer whitespace-nowrap rounded-lg px-2 py-1 text-[10.5px] font-extrabold transition-colors sm:px-2.5 sm:text-[11px] ${
                      active ? 'text-[#1c1917] shadow-xs' : 'text-[#5b4c42] hover:text-[#1c1917]'
                    }`}
                    style={
                      active
                        ? { backgroundColor: r.color, boxShadow: `0 0 0 1.5px ${r.borderColor} inset` }
                        : undefined
                    }
                  >
                    {r.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5">
            <div role="group" aria-label="Cấp độ tháp" className="flex items-center gap-0.5 rounded-xl bg-[#ede4d3] p-0.5">
              {([1, 2, 3] as const).map((lv) => (
                <button
                  key={lv}
                  type="button"
                  onClick={() => handleSetLevel(lv)}
                  className={`cursor-pointer whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-extrabold transition-colors sm:px-2.5 ${
                    activeTower.level === lv ? 'bg-[#479662] text-white' : 'text-[#5b4c42] hover:text-[#2a221d]'
                  }`}
                >
                  Cấp {lv}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setPaused((p) => !p);
                playHudClickSound(soundOn, 'soft');
              }}
              aria-label={paused ? 'Tiếp tục' : 'Tạm dừng'}
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-[#cbbda7] bg-[#f4ecde] px-2 text-[11px] font-bold text-[#2a221d] whitespace-nowrap shrink-0"
            >
              {paused ? <Play className="h-3 w-3" aria-hidden="true" /> : <Pause className="h-3 w-3" aria-hidden="true" />}
              <span className="hidden sm:inline">{paused ? 'Chạy' : 'Dừng'}</span>
            </button>

            <div role="group" aria-label="Tốc độ" className="flex items-center gap-0.5 rounded-lg bg-[#ede4d3] p-0.5">
              {([0.35, 1, 2] as const).map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => {
                    setSpeed(sp);
                    playHudClickSound(soundOn, 'soft');
                  }}
                  className={`cursor-pointer whitespace-nowrap rounded-md px-1.5 py-0.5 font-mono text-[10.5px] font-bold tabular-nums ${
                    speed === sp ? 'bg-white text-[#2a221d] shadow-xs' : 'text-[#6c5b50]'
                  }`}
                >
                  {sp}×
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleSpawnWave}
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-[#2a221d] bg-[#f2b144] px-2 text-[11px] font-extrabold text-[#2a221d] whitespace-nowrap shrink-0"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              <span>Thả đợt</span>
            </button>

            <button
              type="button"
              onClick={handleRebuild}
              aria-label="Phát lại hoạt ảnh xây tháp"
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-[#cbbda7] bg-[#f4ecde] px-2 text-[11px] font-bold text-[#2a221d] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span className="hidden sm:inline">Xây lại</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowRange((r) => !r);
                playHudClickSound(soundOn, 'soft');
              }}
              aria-pressed={showRange}
              aria-label={showRange ? 'Ẩn tầm bắn' : 'Hiện tầm bắn'}
              className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border px-2 text-[11px] font-bold whitespace-nowrap shrink-0 ${
                showRange ? 'border-[#2a221d] bg-[#2a221d] text-white' : 'border-[#cbbda7] bg-[#f4ecde] text-[#6c5b50]'
              }`}
            >
              <Compass className="h-3 w-3" aria-hidden="true" />
              <span className="hidden md:inline">Tầm bắn</span>
            </button>
          </div>
        </div>
      </footer>
    </main>
  );
}
