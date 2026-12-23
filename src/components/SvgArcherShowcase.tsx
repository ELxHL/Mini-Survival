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
  GEO_ARENA_H,
  GEO_ARENA_W,
  GEO_TOWER_POS,
  GEO_TRACK_POINTS,
  createGeoArcherState,
  getGeoTowerRange,
  setGeoLevel,
  spawnEnemyAtProgress,
  stepGeoArcher,
  triggerGeoBuildAnim,
  triggerGeoWave,
  type GeoArcherState,
  type GeoEnemy,
} from '../game/geoArcherEngine';
import { buildSmoothSvgPath } from '../game/chapterMapData';
import { getTowerStatsAtLevel } from '../game/towerData';
import { playGeoBowSound, playHudClickSound } from '../hud/soundFx';
import { SimpleSvgArcherTower } from './SimpleSvgArcherTower';

interface SvgArcherShowcaseProps {
  onOpenLegacyMap: () => void;
}

const INK = '#2b221e';
const TRACK_PATH_D = buildSmoothSvgPath(GEO_TRACK_POINTS);

const PHASE_LABEL = {
  idle: 'Đang canh',
  lock: 'Ngắm bắn',
  draw: 'Kéo cung',
  release: 'Bắn tên',
} as const;

const ENEMY_FILL: Record<GeoEnemy['colorKey'], string> = {
  coral: '#e86a68',
  amber: '#f2b144',
  teal: '#4da7d4',
  violet: '#9c78d6',
};

const ENEMY_HIGHLIGHT: Record<GeoEnemy['colorKey'], string> = {
  coral: '#f59c9b',
  amber: '#f9d07f',
  teal: '#8ad0ee',
  violet: '#c3aae8',
};

/** Small set of simple, clean flat-vector shrubs & rocks framing the meadow with zero clutter. */
const MEADOW_PROPS: ReadonlyArray<{ x: number; y: number; s: number; kind: 'tree' | 'bush' | 'rock' }> = [
  { x: 86, y: 274, s: 1.0, kind: 'tree' },
  { x: 205, y: 315, s: 0.9, kind: 'tree' },
  { x: 120, y: 425, s: 0.95, kind: 'bush' },
  { x: 842, y: 310, s: 1.02, kind: 'tree' },
  { x: 778, y: 438, s: 0.9, kind: 'bush' },
  { x: 412, y: 112, s: 0.85, kind: 'rock' },
  { x: 584, y: 112, s: 0.92, kind: 'bush' },
  { x: 902, y: 438, s: 0.8, kind: 'rock' },
];

export function SvgArcherShowcase({ onOpenLegacyMap }: SvgArcherShowcaseProps) {
  const simRef = useRef<GeoArcherState>(createGeoArcherState(1));
  const [, setTick] = useState(0);

  const [level, setLevel] = useState<1 | 2 | 3>(1);
  const [paused, setPaused] = useState<boolean>(false);
  const [speed, setSpeed] = useState<0.35 | 1 | 2>(1);
  const [showRange, setShowRange] = useState<boolean>(true);
  const [soundOn, setSoundOn] = useState<boolean>(true);

  const cfgRef = useRef({ paused, speed, soundOn });
  cfgRef.current = { paused, speed, soundOn };

  useEffect(() => {
    if (paused) return;
    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const cfg = cfgRef.current;

      stepGeoArcher(simRef.current, dt * cfg.speed, (ev) => {
        playGeoBowSound(cfg.soundOn, ev);
      });
      setTick((t) => (t + 1) % 100000);

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [paused]);

  const sim = simRef.current;
  const { tower } = sim;
  const stats = getTowerStatsAtLevel('archer', level, 'common');
  const range = getGeoTowerRange(level);

  // Convert radians aimAngle into facing (1 | -1) and mirrored local pitch degree
  const cosAim = Math.cos(tower.aimAngle);
  const facing: 1 | -1 = cosAim >= -0.04 ? 1 : -1;
  const aimAngleDeg =
    facing === 1
      ? (Math.atan2(Math.sin(tower.aimAngle), Math.max(0.05, cosAim)) * 180) / Math.PI
      : (Math.atan2(Math.sin(tower.aimAngle), Math.max(0.05, -cosAim)) * 180) / Math.PI;

  const handleSelectLevel = (next: 1 | 2 | 3) => {
    setLevel(next);
    setGeoLevel(simRef.current, next);
    playGeoBowSound(soundOn, 'upgrade');
    setTick((t) => t + 1);
  };

  const handleSpawnWave = () => {
    triggerGeoWave(simRef.current);
    playHudClickSound(soundOn, 'shield');
    setTick((t) => t + 1);
  };

  const handleRebuild = () => {
    triggerGeoBuildAnim(simRef.current);
    playGeoBowSound(soundOn, 'build');
    setTick((t) => t + 1);
  };

  const startPt = GEO_TRACK_POINTS[0];
  const endPt = GEO_TRACK_POINTS[GEO_TRACK_POINTS.length - 1];

  return (
    <main className="fixed inset-0 flex h-[100dvh] w-full flex-col overflow-hidden bg-[#79bc58] text-[#2b221e] select-none">
      {/* Cheerful sunlit flat-vector SVG battlefield filling screen cleanly */}
      <div
        onClick={() => {
          spawnEnemyAtProgress(simRef.current, 0);
          playHudClickSound(soundOn, 'soft');
          setTick((t) => t + 1);
        }}
        className="relative flex flex-1 cursor-pointer items-center justify-center overflow-hidden pt-[42px] pb-[58px] sm:pt-[48px] sm:pb-[68px]"
      >
        <svg
          viewBox={`0 0 ${GEO_ARENA_W} ${GEO_ARENA_H}`}
          preserveAspectRatio="xMidYMid meet"
          className="h-full w-full"
          role="img"
          aria-label="Tháp Cung Phổ biến phong cách SVG đơn giản dễ nhìn"
        >
          {/* Soft sunlit meadow patches (clean layered flat shapes, zero texture noise) */}
          <ellipse cx="180" cy="480" rx="220" ry="110" fill="#6fb04f" opacity="0.55" />
          <ellipse cx="830" cy="110" rx="210" ry="95" fill="#88c965" opacity="0.55" />
          <ellipse cx="505" cy="300" rx="190" ry="125" fill="#84c561" opacity="0.4" />

          {/* Winding sandy dirt path (clean storybook curves) */}
          <path
            d={TRACK_PATH_D}
            fill="none"
            stroke="#5a943d"
            strokeWidth="58"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.45"
          />
          <path
            d={TRACK_PATH_D}
            fill="none"
            stroke="#a9804e"
            strokeWidth="48"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={TRACK_PATH_D}
            fill="none"
            stroke="#e8cfa0"
            strokeWidth="38"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={TRACK_PATH_D}
            fill="none"
            stroke="#f5e6c8"
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.5"
          />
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

          {/* Clean low-detail meadow trees, bushes & stones */}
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
                  <path
                    d="M-13,6 L-8,-6 L4,-7 L13,6 Z"
                    fill="#9faab5"
                    stroke={INK}
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                  />
                  <path d="M-5,-4 L3,-4.5 L6,0 L-6,0 Z" fill="#c7d0d9" />
                </>
              )}
            </g>
          ))}

          {/* Range circle (toggled cleanly) */}
          {showRange ? (
            <circle
              cx={GEO_TOWER_POS.x}
              cy={GEO_TOWER_POS.y}
              r={range}
              fill="rgba(255, 255, 255, 0.09)"
              stroke="rgba(255, 255, 255, 0.62)"
              strokeWidth="2.2"
              strokeDasharray="9 8"
            />
          ) : null}

          {/* Simple clean wooden Spawn Gate (left) */}
          <g transform={`translate(${startPt.x}, ${startPt.y})`}>
            <ellipse cx="0" cy="14" rx="22" ry="7" fill="rgba(42, 68, 28, 0.25)" />
            <rect x="-18" y="-22" width="36" height="36" rx="7" fill="#7c5231" stroke={INK} strokeWidth="2.8" />
            <path d="M-11,14 L-11,-5 A11,11 0 0,1 11,-5 L11,14 Z" fill="#3a2923" stroke={INK} strokeWidth="2.2" />
            <line x1="0" y1="-22" x2="0" y2="-36" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
            <path d="M1,-35 L14,-31 L1,-26 Z" fill="#dc4c46" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          </g>

          {/* Simple clean stone Defender Castle (right) */}
          <g transform={`translate(${endPt.x}, ${endPt.y})`}>
            <ellipse cx="0" cy="16" rx="28" ry="8" fill="rgba(42, 68, 28, 0.25)" />
            <rect x="-22" y="-14" width="44" height="30" rx="4" fill="#d3dbe3" stroke={INK} strokeWidth="2.8" />
            <rect x="-25" y="-22" width="14" height="10" rx="2" fill="#e6ecf2" stroke={INK} strokeWidth="2.4" />
            <rect x="11" y="-22" width="14" height="10" rx="2" fill="#e6ecf2" stroke={INK} strokeWidth="2.4" />
            <polygon points="-13,-14 0,-32 13,-14" fill="#3b6ea5" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
            <path d="M-7,16 L-7,5 A7,7 0 0,1 7,5 L7,16 Z" fill="#5e3a1f" stroke={INK} strokeWidth="2.2" />
          </g>

          {/* Subtle clean expanding impact / upgrade rings */}
          {sim.rings.map((r, i) => {
            const t = Math.min(1, r.life / r.maxLife);
            const radius = r.startR + (r.endR - r.startR) * (1 - Math.pow(1 - t, 3));
            return (
              <circle
                key={`ring-${i}`}
                cx={r.x}
                cy={r.y}
                r={radius}
                fill="none"
                stroke="#fffdf5"
                strokeWidth={Math.max(0.8, r.lineWidth * (1 - t * 0.55))}
                opacity={Math.max(0, (1 - t) * 0.8)}
              />
            );
          })}

          {/* Cute simple low-detail chibi blob enemies marching on the road */}
          {sim.enemies.map((e) => {
            const hopY = Math.abs(Math.sin(sim.elapsed * 7.2 + e.wobblePhase)) * 5.2;
            const squish = 1 + e.scalePunch * 0.2;
            const isLocked = tower.lockedEnemyId === e.id;
            const hpPct = Math.max(0, Math.min(1, e.hp / e.maxHp));
            const dir = Math.cos(e.angle) >= 0 ? 1 : -1;

            return (
              <g key={e.id} transform={`translate(${e.x}, ${e.y})`}>
                {/* Contact shadow */}
                <ellipse cx="0" cy="7" rx="13" ry="5" fill="rgba(42, 68, 28, 0.28)" />

                {/* Clean subtle target ring under locked enemy */}
                {isLocked ? (
                  <ellipse
                    cx="0"
                    cy="6"
                    rx="18"
                    ry="7.5"
                    fill="none"
                    stroke="#fef08a"
                    strokeWidth="2.2"
                    strokeDasharray="6 4"
                  />
                ) : null}

                {/* Cute round bouncy blob */}
                <g transform={`translate(0, ${-hopY.toFixed(1)}) scale(${(dir * squish).toFixed(2)}, ${(1 / Math.sqrt(squish)).toFixed(2)})`}>
                  <path
                    d="M-13,5 Q-14,-15 0,-16 Q14,-15 13,5 Q0,10 -13,5 Z"
                    fill={e.hitFlash > 0.25 ? '#ffffff' : ENEMY_FILL[e.colorKey]}
                    stroke={INK}
                    strokeWidth="2.6"
                    strokeLinejoin="round"
                  />
                  {/* Simple cel highlight */}
                  {e.hitFlash <= 0.25 ? (
                    <ellipse cx="-4" cy="-9" rx="4.5" ry="2.6" fill={ENEMY_HIGHLIGHT[e.colorKey]} opacity="0.85" />
                  ) : null}
                  {/* Cute tiny simple eyes */}
                  <circle cx="2" cy="-3" r="2" fill={INK} />
                  <circle cx="7.5" cy="-3" r="2" fill={INK} />
                </g>

                {/* Crisp HP bar only when damaged */}
                {e.hp < e.maxHp ? (
                  <g transform="translate(0, -27)">
                    <rect x="-15" y="0" width="30" height="5" rx="2.5" fill="rgba(32, 26, 22, 0.72)" />
                    <rect
                      x="-14"
                      y="1"
                      width={Math.max(2, 28 * hpPct)}
                      height="3"
                      rx="1.5"
                      fill={hpPct > 0.42 ? '#6ee77b' : '#f87171'}
                    />
                  </g>
                ) : null}
              </g>
            );
          })}

          {/* The Star: Simple Clean SVG Archer Tower ("Tháp Cung · Phổ biến") */}
          <g
            transform={`translate(${GEO_TOWER_POS.x}, ${GEO_TOWER_POS.y})`}
            onClick={(e) => {
              e.stopPropagation();
              handleRebuild();
            }}
          >
            <SimpleSvgArcherTower
              level={tower.level}
              facing={facing}
              aimAngleDeg={aimAngleDeg}
              drawProgress={tower.drawProgress}
              stringVibTime={tower.stringVibTime}
              recoilOffset={tower.recoilOffset}
              elapsed={sim.elapsed}
              buildAnim={tower.buildAnim}
              upgradePulse={tower.upgradePulse}
            />
          </g>

          {/* Crisp flying feathered arrows with soft motion streaks */}
          {sim.arrows.map((arrow) => {
            const deg = (arrow.angle * 180) / Math.PI;
            return (
              <g key={arrow.id} transform={`translate(${arrow.x}, ${arrow.y}) rotate(${deg.toFixed(1)})`}>
                <line x1="-22" y1="0" x2="-4" y2="0" stroke="rgba(255,255,255,0.58)" strokeWidth="2.8" strokeLinecap="round" />
                <line x1="-11" y1="0" x2="8" y2="0" stroke="#5e3a1f" strokeWidth="2.8" strokeLinecap="round" />
                <polygon points="15,0 6,-4.2 6,4.2" fill="#f8fafc" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
                <polygon points="-9,0 -15,-3.6 -12,0 -15,3.6" fill="#dc4c46" />
              </g>
            );
          })}

          {/* Crisp soft puff sparks on hit/kill */}
          {sim.particles.map((p, i) => {
            const t = Math.min(1, p.life / p.maxLife);
            return (
              <circle
                key={`pt-${i}`}
                cx={p.x}
                cy={p.y}
                r={Math.max(1, p.size * (1 - t * 0.5))}
                fill={p.shape === 'poly' ? p.color : '#fef9c3'}
                opacity={Math.max(0, 1 - t)}
              />
            );
          })}

          {/* Clean floating damage pops */}
          {sim.pops.map((pop) => {
            const t = Math.min(1, pop.life / pop.maxLife);
            return (
              <text
                key={pop.id}
                x={pop.x}
                y={pop.y}
                textAnchor="middle"
                fontSize="15"
                fontWeight="800"
                fill="#ffffff"
                stroke={INK}
                strokeWidth="3.5"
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
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-3 py-2.5 sm:px-5 sm:py-3.5">
        <div className="pointer-events-auto flex flex-col leading-tight">
          <div className="flex items-baseline gap-2">
            <h1 className="whitespace-nowrap font-display text-base font-extrabold tracking-tight text-white drop-shadow-[0_1.5px_0_#2b221e] sm:text-xl">
              Tháp Cung
            </h1>
            <span className="whitespace-nowrap text-xs font-semibold text-white/90 drop-shadow-[0_1px_0_#2b221e] sm:text-sm">
              Phổ biến · SVG đơn giản
            </span>
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold tabular-nums text-white/95 drop-shadow-[0_1px_0_#2b221e] sm:text-xs">
            <span>ST {stats.damage}</span>
            <span aria-hidden="true">·</span>
            <span>{stats.arrowsPerShot} mũi</span>
            <span aria-hidden="true">·</span>
            <span>{stats.fireRate}/s</span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-200">{PHASE_LABEL[tower.phase]}</span>
          </div>
        </div>

        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSoundOn((v) => !v)}
            aria-label={soundOn ? 'Tắt âm thanh' : 'Bật âm thanh'}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border-2 border-[#2b221e] bg-[#fffaf0] text-[#2b221e] shadow-[0_2px_0_#2b221e] transition-transform active:translate-y-0.5"
          >
            {soundOn ? <Volume2 className="h-4 w-4" aria-hidden="true" /> : <VolumeX className="h-4 w-4" aria-hidden="true" />}
          </button>

          <button
            type="button"
            onClick={() => {
              playHudClickSound(soundOn, 'soft');
              onOpenLegacyMap();
            }}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#2b221e] bg-[#fffaf0] px-3 text-xs font-bold text-[#2b221e] shadow-[0_2px_0_#2b221e] transition-transform active:translate-y-0.5 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Bản đồ cũ</span>
          </button>
        </div>
      </header>

      {/* Compact Single-Row Bottom Control Dock */}
      <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-center justify-center px-2.5 pb-2.5 sm:pb-4">
        <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-2xl border-2 border-[#2b221e] bg-[#fffaf0] p-1.5 shadow-[0_3px_0_#2b221e] sm:flex-nowrap sm:gap-2">
          <div role="group" aria-label="Cấp độ tháp cung" className="flex items-center gap-1 rounded-xl bg-[#ede4d3] p-0.5">
            {([1, 2, 3] as const).map((lv) => {
              const active = level === lv;
              return (
                <button
                  key={lv}
                  type="button"
                  onClick={() => handleSelectLevel(lv)}
                  className={`cursor-pointer whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition-colors sm:px-3 ${
                    active ? 'bg-[#479662] text-white' : 'text-[#5b4c42] hover:text-[#2b221e]'
                  }`}
                >
                  Cấp {lv} · {lv} mũi
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setPaused((p) => !p);
                playHudClickSound(soundOn, 'soft');
              }}
              aria-label={paused ? 'Tiếp tục' : 'Tạm dừng'}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border border-[#cbbda7] bg-[#f4ecde] px-2.5 text-xs font-bold text-[#2b221e] whitespace-nowrap shrink-0"
            >
              {paused ? <Play className="h-3.5 w-3.5" aria-hidden="true" /> : <Pause className="h-3.5 w-3.5" aria-hidden="true" />}
              <span className="hidden md:inline">{paused ? 'Chạy' : 'Dừng'}</span>
            </button>

            <div role="group" aria-label="Tốc độ hoạt ảnh" className="flex items-center gap-0.5 rounded-xl bg-[#ede4d3] p-0.5">
              {([0.35, 1, 2] as const).map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => {
                    setSpeed(sp);
                    playHudClickSound(soundOn, 'soft');
                  }}
                  className={`cursor-pointer whitespace-nowrap rounded-lg px-2 py-1 font-mono text-[11px] font-bold tabular-nums ${
                    speed === sp ? 'bg-white text-[#2b221e] shadow-xs' : 'text-[#6c5b50] hover:text-[#2b221e]'
                  }`}
                >
                  {sp}×
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleSpawnWave}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border border-[#2b221e] bg-[#f2b144] px-2.5 text-xs font-extrabold text-[#2b221e] whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Thả đợt</span>
            </button>

            <button
              type="button"
              onClick={handleRebuild}
              aria-label="Phát lại hoạt ảnh xây tháp"
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border border-[#cbbda7] bg-[#f4ecde] px-2.5 text-xs font-bold text-[#2b221e] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Xây lại</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowRange((r) => !r);
                playHudClickSound(soundOn, 'soft');
              }}
              aria-label={showRange ? 'Ẩn tầm bắn' : 'Hiện tầm bắn'}
              aria-pressed={showRange}
              className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border px-2.5 text-xs font-bold whitespace-nowrap shrink-0 ${
                showRange
                  ? 'border-[#2b221e] bg-[#2b221e] text-white'
                  : 'border-[#cbbda7] bg-[#f4ecde] text-[#6c5b50]'
              }`}
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Tầm bắn</span>
            </button>
          </div>
        </div>
      </footer>
    </main>
  );
}
