import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Compass,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  TRIO_ARENA_H,
  TRIO_ARENA_W,
  TRIO_TOWER_SLOTS,
  TRIO_TRACK_POINTS,
  createTrioSimState,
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
import { buildSmoothSvgPath } from '../game/chapterMapData';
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

const ENEMY_FILL: Record<TrioEnemy['colorKey'], string> = {
  coral: '#e86a68',
  amber: '#f2b144',
  teal: '#4da7d4',
  violet: '#9c78d6',
};

const ENEMY_HIGHLIGHT: Record<TrioEnemy['colorKey'], string> = {
  coral: '#f59c9b',
  amber: '#f9d07f',
  teal: '#8ad0ee',
  violet: '#c3aae8',
};

const MEADOW_PROPS: ReadonlyArray<{ x: number; y: number; s: number; kind: 'tree' | 'bush' | 'rock' }> = [
  { x: 108, y: 122, s: 1.0, kind: 'tree' },
  { x: 112, y: 392, s: 0.94, kind: 'tree' },
  { x: 215, y: 452, s: 0.88, kind: 'bush' },
  { x: 892, y: 122, s: 0.98, kind: 'tree' },
  { x: 882, y: 396, s: 0.92, kind: 'bush' },
  { x: 408, y: 118, s: 0.82, kind: 'rock' },
  { x: 594, y: 118, s: 0.86, kind: 'bush' },
  { x: 785, y: 454, s: 0.84, kind: 'rock' },
];

export function SvgTrioShowcase({ onOpenLegacyMap }: SvgTrioShowcaseProps) {
  const simRef = useRef<TrioSimState>(createTrioSimState());
  const [, setTick] = useState(0);

  const [selectedIdx, setSelectedIdx] = useState<number>(0);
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

  const startPt = TRIO_TRACK_POINTS[0];
  const endPt = TRIO_TRACK_POINTS[TRIO_TRACK_POINTS.length - 1];

  return (
    <main className="fixed inset-0 flex h-[100dvh] w-full flex-col overflow-hidden bg-[#79bc58] text-[#2a221d] select-none">
      {/* Cheerful sunlit flat-vector SVG meadow showing all 3 towers together */}
      <div
        onClick={() => {
          spawnTrioEnemy(simRef.current);
          playHudClickSound(soundOn, 'soft');
          setTick((t) => t + 1);
        }}
        className="relative flex flex-1 cursor-pointer items-center justify-center overflow-hidden pt-[42px] pb-[78px] sm:pt-[48px] sm:pb-[86px]"
      >
        <svg
          viewBox={`0 0 ${TRIO_ARENA_W} ${TRIO_ARENA_H}`}
          preserveAspectRatio="xMidYMid meet"
          className="h-full w-full"
          role="img"
          aria-label="Ba tháp phòng thủ SVG đơn giản: Tháp Cung, Tháp Bom và Tháp Phép"
        >
          {/* Soft sunlit grass mounds */}
          <ellipse cx="185" cy="480" rx="220" ry="95" fill="#6fb04f" opacity="0.55" />
          <ellipse cx="820" cy="115" rx="210" ry="95" fill="#88c965" opacity="0.52" />
          <ellipse cx="500" cy="285" rx="260" ry="125" fill="#84c561" opacity="0.4" />

          {/* Clean winding sandy road */}
          <path d={TRACK_PATH_D} fill="none" stroke="#5a943d" strokeWidth="58" strokeLinecap="round" strokeLinejoin="round" opacity="0.42" />
          <path d={TRACK_PATH_D} fill="none" stroke="#a9804e" strokeWidth="48" strokeLinecap="round" strokeLinejoin="round" />
          <path d={TRACK_PATH_D} fill="none" stroke="#e8cfa0" strokeWidth="38" strokeLinecap="round" strokeLinejoin="round" />
          <path d={TRACK_PATH_D} fill="none" stroke="#f5e6c8" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" opacity="0.48" />
          <path
            d={TRACK_PATH_D}
            fill="none"
            stroke="#c9a56e"
            strokeWidth="3.5"
            strokeDasharray="10 16"
            strokeDashoffset={-sim.elapsed * 26}
            strokeLinecap="round"
            opacity="0.7"
          />

          {/* Simple low-detail trees, bushes & stones framing the arena */}
          {MEADOW_PROPS.map((prop, i) => (
            <g key={i} transform={`translate(${prop.x}, ${prop.y}) scale(${prop.s})`}>
              {prop.kind === 'tree' ? (
                <>
                  <ellipse cx="0" cy="16" rx="19" ry="7" fill="rgba(42, 72, 26, 0.22)" />
                  <rect x="-4.5" y="1" width="9" height="15" rx="3" fill="#8c5c34" stroke={INK} strokeWidth="2.4" />
                  <circle cx="0" cy="-10" r="19" fill="#4f9b4d" stroke={INK} strokeWidth="2.6" />
                  <circle cx="-5.5" cy="-15" r="9.5" fill="#70bd61" />
                </>
              ) : prop.kind === 'bush' ? (
                <>
                  <ellipse cx="0" cy="8" rx="18" ry="6" fill="rgba(42, 72, 26, 0.2)" />
                  <path
                    d="M-16,7 C-17,-6 -6,-11 0,-5 C6,-13 18,-6 16,7 Z"
                    fill="#58a651"
                    stroke={INK}
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                  />
                  <circle cx="4" cy="-3" r="4.5" fill="#7ec968" />
                </>
              ) : (
                <>
                  <ellipse cx="0" cy="6" rx="14" ry="4.8" fill="rgba(42, 72, 26, 0.18)" />
                  <path d="M-13,6 L-8,-6 L4,-7 L13,6 Z" fill="#9faab5" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
                  <path d="M-5,-4 L3,-4.5 L6,0 L-6,0 Z" fill="#c7d0d9" />
                </>
              )}
            </g>
          ))}

          {/* Range circle around currently selected tower */}
          {showRange ? (
            <circle
              cx={activeSlot.x}
              cy={activeSlot.y + 18}
              r={activeRange}
              fill="rgba(255, 255, 255, 0.08)"
              stroke={activeTower.rarity === 'common' ? 'rgba(255, 255, 255, 0.65)' : activeRar.borderColor}
              strokeWidth="2.4"
              strokeDasharray="9 8"
            />
          ) : null}

          {/* Clean wooden Spawn Gate */}
          <g transform={`translate(${startPt.x}, ${startPt.y})`}>
            <ellipse cx="0" cy="14" rx="22" ry="7" fill="rgba(42, 68, 28, 0.25)" />
            <rect x="-18" y="-22" width="36" height="36" rx="7" fill="#7c5231" stroke={INK} strokeWidth="2.8" />
            <path d="M-11,14 L-11,-5 A11,11 0 0,1 11,-5 L11,14 Z" fill="#3a2923" stroke={INK} strokeWidth="2.2" />
            <line x1="0" y1="-22" x2="0" y2="-36" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
            <path d="M1,-35 L14,-31 L1,-26 Z" fill="#dc4c46" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          </g>

          {/* Clean stone Defender Castle */}
          <g transform={`translate(${endPt.x}, ${endPt.y})`}>
            <ellipse cx="0" cy="16" rx="28" ry="8" fill="rgba(42, 68, 28, 0.25)" />
            <rect x="-22" y="-14" width="44" height="30" rx="4" fill="#d3dbe3" stroke={INK} strokeWidth="2.8" />
            <rect x="-25" y="-22" width="14" height="10" rx="2" fill="#e6ecf2" stroke={INK} strokeWidth="2.4" />
            <rect x="11" y="-22" width="14" height="10" rx="2" fill="#e6ecf2" stroke={INK} strokeWidth="2.4" />
            <polygon points="-13,-14 0,-32 13,-14" fill="#3b6ea5" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
            <path d="M-7,16 L-7,5 A7,7 0 0,1 7,5 L7,16 Z" fill="#5e3a1f" stroke={INK} strokeWidth="2.2" />
          </g>

          {/* Soft selection indicator ring evenly framing selected tower base */}
          <ellipse
            cx={activeSlot.x}
            cy={activeSlot.y + 42}
            rx="56"
            ry="19"
            fill="none"
            stroke={activeTower.rarity === 'common' ? '#fffdf5' : activeRar.color}
            strokeWidth="2.8"
            strokeDasharray="10 6"
            opacity="0.92"
          />

          {/* The 3 Properly Proportioned SVG Towers (Archer, Bomb, Mage) */}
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
                {/* Quiet short tower name neatly underneath footing */}
                <text
                  x="0"
                  y="60"
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="800"
                  fill={selectedIdx === idx ? '#fef08a' : '#ffffff'}
                  stroke={INK}
                  strokeWidth="3.2"
                  paintOrder="stroke"
                >
                  {TOWER_DEFS[tower.typeId].name}
                </text>
              </g>
            );
          })}

          {/* Cute bouncing blob enemies */}
          {sim.enemies.map((e) => {
            const hopY = Math.abs(Math.sin(sim.elapsed * 7.2 + e.wobblePhase)) * 5.0;
            const squish = 1 + e.scalePunch * 0.2;
            const hpPct = Math.max(0, Math.min(1, e.hp / e.maxHp));
            const dir = Math.cos(e.angle) >= 0 ? 1 : -1;

            return (
              <g key={e.id} transform={`translate(${e.x}, ${e.y})`}>
                <ellipse cx="0" cy="7" rx="13" ry="5" fill="rgba(42, 68, 28, 0.28)" />
                <g transform={`translate(0, ${-hopY.toFixed(1)}) scale(${(dir * squish).toFixed(2)}, ${(1 / Math.sqrt(squish)).toFixed(2)})`}>
                  <path
                    d="M-13,5 Q-14,-15 0,-16 Q14,-15 13,5 Q0,10 -13,5 Z"
                    fill={e.hitFlash > 0.25 ? '#ffffff' : ENEMY_FILL[e.colorKey]}
                    stroke={INK}
                    strokeWidth="2.6"
                    strokeLinejoin="round"
                  />
                  {e.hitFlash <= 0.25 ? (
                    <ellipse cx="-4" cy="-9" rx="4.5" ry="2.6" fill={ENEMY_HIGHLIGHT[e.colorKey]} opacity="0.85" />
                  ) : null}
                  <circle cx="2" cy="-3" r="2" fill={INK} />
                  <circle cx="7.5" cy="-3" r="2" fill={INK} />
                </g>
                {e.hp < e.maxHp ? (
                  <g transform="translate(0, -27)">
                    <rect x="-15" y="0" width="30" height="5" rx="2.5" fill="rgba(32, 26, 22, 0.72)" />
                    <rect x="-14" y="1" width={Math.max(2, 28 * hpPct)} height="3" rx="1.5" fill={hpPct > 0.42 ? '#6ee77b' : '#f87171'} />
                  </g>
                ) : null}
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
                    stroke={isLeg ? 'rgba(254, 240, 138, 0.85)' : 'rgba(255,255,255,0.58)'}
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
                  {/* Tiny burning spark fuse */}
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
                <circle cx="0" cy="0" r="10.5" fill={orbOuter} opacity="0.4" />
                <circle cx="0" cy="0" r="6" fill={orbOuter} stroke={INK} strokeWidth="1.8" />
                <circle cx="-1.5" cy="-1.5" r="2.4" fill={orbCore} />
              </g>
            );
          })}

          {/* Crisp Bomb Explosions, Magic Rune Bursts & Arrow Sparks */}
          {sim.blasts.map((b) => {
            const t = Math.min(1, b.age / b.duration);
            const r = b.radius * (0.35 + t * 0.8);
            const op = Math.max(0, 1 - t);
            if (b.kind === 'explosion') {
              return (
                <g key={b.id} transform={`translate(${b.x}, ${b.y})`} opacity={op}>
                  <circle cx="0" cy="0" r={r} fill={b.rarity === 'legendary' ? '#fde047' : '#fb923c'} opacity="0.46" />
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
                  <circle cx="0" cy="0" r={r * 0.45} fill="#ffffff" opacity="0.7" />
                </g>
              );
            }
            return <circle key={b.id} cx={b.x} cy={b.y} r={r * 0.65} fill="none" stroke="#fffdf5" strokeWidth="2.4" opacity={op} />;
          })}

          {/* Crisp particles */}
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

      {/* Compact Two-Row Control Dock: Row 1 = Tower + Rarity, Row 2 = Level + Playback + Wave */}
      <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-center justify-center px-2 pb-2 sm:pb-3">
        <div className="pointer-events-auto flex max-w-[98vw] flex-col items-center gap-1 rounded-2xl border-2 border-[#2a221d] bg-[#fffaf0] p-1.5 shadow-[0_3px_0_#2a221d]">
          {/* Row 1: Quick select tower & live 5-tier rarity transform */}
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

          {/* Row 2: Level + Playback + Speed + Wave + Rebuild + Range */}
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
