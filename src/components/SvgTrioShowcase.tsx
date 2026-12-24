import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Compass,
  Crown,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { GAME_ASSETS } from '../game/assetManifest';
import {
  BOSS_STAGES,
  REAL_STAGES,
  REAL_TOTAL_STAGES,
  getResolvedMapLayout,
} from '../game/realCampaignData';
import {
  TRIO_ARENA_H,
  TRIO_ARENA_W,
  createTrioSimState,
  evalEnemyPose,
  getTrioTowerRange,
  setTrioTowerLevel,
  setTrioTowerRarity,
  spawnTrioEnemy,
  stepTrioSim,
  switchTrioStage,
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
import { ModularMapBase, ModularPropSprite } from './ModularMapLayer';
import { SimpleSvgTower } from './SimpleSvgTowers';

interface SvgTrioShowcaseProps {
  onOpenLegacyMap: () => void;
}

const INK = '#2a221d';
const SHORT_NAMES = ['Cung', 'Bom', 'Phép'] as const;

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
  const [paused, setPaused] = useState<boolean>(false);
  const [speed, setSpeed] = useState<0.35 | 1 | 2>(1);
  const [showRange, setShowRange] = useState<boolean>(true);
  const [soundOn, setSoundOn] = useState<boolean>(true);
  const [stageMenuOpen, setStageMenuOpen] = useState<boolean>(false);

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

  useEffect(() => {
    if (!stageMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setStageMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stageMenuOpen]);

  const sim = simRef.current;
  const layout = getResolvedMapLayout(sim.stage);
  const activeTower = sim.towers[selectedIdx];
  const activeSlot = sim.activeSlots[selectedIdx];
  const activeDef = TOWER_DEFS[activeTower.typeId];
  const activeRar = TOWER_RARITIES[activeTower.rarity];
  const activeStats = getTowerStatsAtLevel(activeTower.typeId, activeTower.level, activeTower.rarity);
  const activeRange = getTrioTowerRange(activeTower.typeId, activeTower.level, activeTower.rarity);
  const isBossStage = layout.stageCfg.isBoss;

  const handleSwitchStage = (targetStage: number) => {
    const next = Math.max(1, Math.min(REAL_TOTAL_STAGES, targetStage));
    switchTrioStage(simRef.current, next);
    playHudClickSound(soundOn, getResolvedMapLayout(next).stageCfg.isBoss ? 'shield' : 'soft');
    setStageMenuOpen(false);
    setTick((t) => t + 1);
  };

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

  const startPt = layout.spawnPt;
  const endPt = layout.exitPt;

  return (
    <main
      className="fixed inset-0 flex h-[100dvh] w-full flex-col overflow-hidden text-[#2a221d] select-none transition-colors duration-300"
      style={{ backgroundColor: layout.map.backdropHex }}
    >
      {/* Full-bleed Unified Playable Stage: Real cohesive AI-painted stage/boss map */}
      <div
        onClick={() => {
          spawnTrioEnemy(simRef.current);
          playHudClickSound(soundOn, 'soft');
          setTick((t) => t + 1);
        }}
        className="relative flex flex-1 cursor-pointer items-center justify-center overflow-hidden [@media(max-height:460px)]:pt-[4px] [@media(max-height:460px)]:pb-[68px]"
      >
        <svg
          viewBox={`0 0 ${TRIO_ARENA_W} ${TRIO_ARENA_H}`}
          preserveAspectRatio="xMidYMid meet"
          className="h-full w-full"
          role="img"
          aria-label={`Màn ${sim.stage}/${REAL_TOTAL_STAGES}: ${layout.stageCfg.name}`}
        >
          {/* Modular unique AI-textured map for regular stages, dedicated painted AI Boss arena for 20/35/50 */}
          {layout.modular ? (
            <ModularMapBase map={layout.modular} elapsed={sim.elapsed} />
          ) : (
            <image
              href={layout.map.bgSrc}
              x="0"
              y="0"
              width={TRIO_ARENA_W}
              height={TRIO_ARENA_H}
              preserveAspectRatio="none"
            />
          )}

          {/* Subtle range circle around currently selected tower */}
          {showRange ? (
            <circle
              cx={activeSlot.x}
              cy={activeSlot.y + 18}
              r={activeRange}
              fill="rgba(255, 255, 255, 0.08)"
              stroke={activeTower.rarity === 'common' ? 'rgba(255, 255, 255, 0.85)' : activeRar.borderColor}
              strokeWidth="2.6"
              strokeDasharray="9 8"
            />
          ) : null}

          {/* Spawn Gate & Defender Castle (hidden on citadel maps with built-in painted arches) */}
          {!layout.map.hideLandmarks ? (
            <>
              <g transform={`translate(${startPt.x - 2}, ${startPt.y - 2})`}>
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

              <g
                transform={`translate(${(endPt.x - 6 + (sim.castleFlash > 0.05 ? Math.sin(sim.elapsed * 65) * sim.castleFlash * 4 : 0)).toFixed(1)}, ${endPt.y - 6})`}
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
            </>
          ) : null}

          {/* Clean stone tower pads seated inside clearings (skipped on maps with built-in mounds) */}
          {!layout.map.hidePads
            ? sim.activeSlots.map((slot) => (
                <image
                  key={`pad-${slot.typeId}`}
                  href={GAME_ASSETS.arena.towerPad}
                  x={slot.x - 52}
                  y={slot.y + 16}
                  width="104"
                  height="54"
                  preserveAspectRatio="xMidYMid meet"
                  opacity="0.96"
                />
              ))
            : null}

          {/* Crisp selection ring framing selected tower pad */}
          <ellipse
            cx={activeSlot.x}
            cy={activeSlot.y + 43}
            rx="57"
            ry="22"
            fill="none"
            stroke={activeTower.rarity === 'common' ? '#fffdf5' : activeRar.color}
            strokeWidth="3"
            strokeDasharray="10 6"
            opacity="0.94"
          />

          {/* True depth sorting: enemies north of tower bases render BEHIND towers */}
          {(() => {
            const splitY = Math.min(...sim.activeSlots.map((s) => s.y)) + 8;
            const sorted = [...sim.enemies].sort((a, b) => a.y - b.y);
            const renderEnemy = (e: TrioEnemy) => {
              const baseSz = ENEMY_SIZE[e.colorKey];
              const mult = e.isBoss ? 1.38 : 1;
              const sz = {
                w: baseSz.w * mult,
                h: baseSz.h * mult,
                hpY: e.isBoss ? -98 : baseSz.hpY,
              };
              const pose = evalEnemyPose(e, sim.elapsed);
              const hpPct = Math.max(0, Math.min(1, e.hp / e.maxHp));
              const dir = Math.cos(e.angle) >= -0.05 ? 1 : -1;
              const href = GAME_ASSETS.enemies[e.colorKey];
              const isFlashing = e.hitFlash > 0.22;

              return (
                <g key={e.id} transform={`translate(${(e.x + pose.offsetX).toFixed(1)}, ${e.y.toFixed(1)})`} opacity={pose.opacity.toFixed(2)}>
                  {e.isBoss ? (
                    <ellipse
                      cx="0"
                      cy="8"
                      rx={(42 + Math.sin(sim.elapsed * 5) * 4).toFixed(1)}
                      ry="14"
                      fill="none"
                      stroke="#fbbf24"
                      strokeWidth="3"
                      opacity="0.72"
                    />
                  ) : null}
                  <ellipse
                    cx="0"
                    cy="8"
                    rx={(sz.w * 0.35 * pose.shadowScale).toFixed(1)}
                    ry={(6.8 * mult * pose.shadowScale).toFixed(1)}
                    fill="rgba(22, 26, 16, 0.42)"
                  />
                  <g
                    transform={`translate(0, ${(8 + pose.offsetY).toFixed(1)}) rotate(${(dir * pose.tiltDeg).toFixed(1)}) scale(${(dir * pose.scaleX).toFixed(3)}, ${pose.scaleY.toFixed(3)})`}
                  >
                    {e.colorKey === 'violet' ? (
                      <circle
                        cx={-sz.w * 0.22}
                        cy={-sz.h * 0.62}
                        r={(e.isBoss ? 18 : 10) + pose.crystalPulse * (e.isBoss ? 6 : 4)}
                        fill={e.isBoss ? '#f59e0b' : '#c084fc'}
                        opacity={(0.2 + pose.crystalPulse * 0.18).toFixed(2)}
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
                    {e.isBoss ? (
                      <g transform={`translate(0, ${(-sz.h + 6).toFixed(1)})`}>
                        <polygon
                          points="-13,4 -16,-10 -6,-2 0,-13 6,-2 16,-10 13,4"
                          fill="#facc15"
                          stroke={INK}
                          strokeWidth="2.4"
                          strokeLinejoin="round"
                        />
                        <circle cx="0" cy="-1" r="2.6" fill="#ef4444" stroke={INK} strokeWidth="1.2" />
                      </g>
                    ) : null}
                  </g>
                  {e.isBoss || e.hp < e.maxHp ? (
                    <g transform={`translate(0, ${sz.hpY})`}>
                      {e.isBoss ? (
                        <>
                          <text
                            x="0"
                            y="-5"
                            textAnchor="middle"
                            fontSize="10.5"
                            fontWeight="900"
                            fill="#fde047"
                            stroke={INK}
                            strokeWidth="3"
                            paintOrder="stroke"
                          >
                            BOSS
                          </text>
                          <rect x="-32" y="0" width="64" height="8" rx="4" fill="rgba(26, 16, 14, 0.88)" stroke="#f59e0b" strokeWidth="1.4" />
                          <rect
                            x="-30"
                            y="1.6"
                            width={Math.max(2, 60 * hpPct)}
                            height="4.8"
                            rx="2.4"
                            fill={hpPct > 0.35 ? '#ef4444' : '#f59e0b'}
                          />
                        </>
                      ) : (
                        <>
                          <rect x="-17" y="0" width="34" height="5.5" rx="2.7" fill="rgba(26, 20, 16, 0.78)" />
                          <rect
                            x="-15.5"
                            y="1.2"
                            width={Math.max(2, 31 * hpPct)}
                            height="3.1"
                            rx="1.6"
                            fill={hpPct > 0.42 ? '#6ee77b' : '#f87171'}
                          />
                        </>
                      )}
                    </g>
                  ) : null}
                </g>
              );
            };

            const uprightProps = layout.modular
              ? layout.modular.props.filter((p) => !p.isGroundDetail)
              : [];
            const propShadow = layout.modular?.biome.shadowRgba ?? 'rgba(22, 26, 16, 0.34)';

            return (
              <>
                {uprightProps
                  .filter((p) => p.y < splitY)
                  .map((p, i) => (
                    <ModularPropSprite
                      key={`bp-${i}`}
                      prop={p}
                      shadowRgba={propShadow}
                      elapsed={sim.elapsed}
                    />
                  ))}

                {sorted.filter((e) => e.y < splitY).map(renderEnemy)}

                {/* The 3 Hand-Drawn Simple Flat-Vector SVG Towers (Archer, Bomb, Mage) */}
                {sim.towers.map((tower, idx) => {
                  const slot = sim.activeSlots[idx];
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

                {sorted.filter((e) => e.y >= splitY).map(renderEnemy)}

                {uprightProps
                  .filter((p) => p.y >= splitY)
                  .map((p, i) => (
                    <ModularPropSprite
                      key={`fp-${i}`}
                      prop={p}
                      shadowRgba={propShadow}
                      elapsed={sim.elapsed}
                    />
                  ))}
              </>
            );
          })()}

          {/* Defeated Enemies tumbling upward & fading out dramatically */}
          {sim.dyingEnemies.map((d) => {
            const baseSz = ENEMY_SIZE[d.colorKey];
            const mult = d.isBoss ? 1.38 : 1;
            const sz = { w: baseSz.w * mult, h: baseSz.h * mult };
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

          {/* Crisp impact & footstep dust particles */}
          {sim.particles.map((pt, i) => {
            const t = Math.min(1, pt.life / pt.maxLife);
            return <circle key={`pt-${i}`} cx={pt.x} cy={pt.y} r={Math.max(1, pt.size * (1 - t * 0.45))} fill={pt.color} opacity={Math.max(0, 1 - t)} />;
          })}

          {/* Floating damage & +gold pops */}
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

        {/* Soft top edge readability gradient */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/38 to-transparent"
        />
      </div>

      {/* Minimal Top Bar with 50-Stage Campaign Switcher */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-3 py-2 sm:px-5 sm:py-2.5">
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
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold tabular-nums text-white/95 drop-shadow-[0_1px_0_#2a221d] sm:text-xs">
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
            {isBossStage ? (
              <span className="ml-1 inline-flex items-center gap-1 rounded-md border border-[#2a221d] bg-[#facc15] px-1.5 py-0 text-[10px] font-black text-[#2a221d]">
                <Crown className="h-3 w-3 text-[#b91c1c]" aria-hidden="true" />
                <span>{layout.stageCfg.bossTitle ?? 'BOSS'}</span>
              </span>
            ) : (
              <span className="hidden text-white/85 sm:inline">· {layout.map.label}</span>
            )}
          </div>
        </div>

        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
          {/* Compact Stage Selector: ‹ Màn X/50 › */}
          <div className="flex h-9 items-center overflow-hidden rounded-xl border-2 border-[#2a221d] bg-[#fffaf0] text-[#2a221d] shadow-[0_2px_0_#2a221d]">
            <button
              type="button"
              onClick={() => handleSwitchStage(sim.stage - 1)}
              disabled={sim.stage <= 1}
              aria-label="Màn trước"
              className="inline-flex h-full w-7 cursor-pointer items-center justify-center hover:bg-[#ede4d3] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setStageMenuOpen((v) => !v);
                playHudClickSound(soundOn, 'soft');
              }}
              aria-label="Chọn màn chơi 1 đến 50"
              aria-expanded={stageMenuOpen}
              className={`inline-flex h-full cursor-pointer items-center gap-1 px-2 text-xs font-extrabold tabular-nums whitespace-nowrap ${
                isBossStage ? 'bg-[#fef08a] text-[#991b1b]' : 'hover:bg-[#ede4d3]'
              }`}
            >
              {isBossStage ? <Crown className="h-3.5 w-3.5 text-[#b91c1c]" aria-hidden="true" /> : null}
              <span>Màn {sim.stage}/{REAL_TOTAL_STAGES}</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchStage(sim.stage + 1)}
              disabled={sim.stage >= REAL_TOTAL_STAGES}
              aria-label="Màn tiếp theo"
              className="inline-flex h-full w-7 cursor-pointer items-center justify-center hover:bg-[#ede4d3] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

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
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#2a221d] bg-[#fffaf0] px-2.5 text-xs font-bold text-[#2a221d] shadow-[0_2px_0_#2a221d] whitespace-nowrap shrink-0 sm:px-3"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Bản đồ cũ</span>
          </button>
        </div>
      </header>

      {/* 50-Stage Campaign Grid Picker Modal (highlighting BOSS 20, 35, 50) */}
      {stageMenuOpen ? (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-3 backdrop-blur-[1px]"
          onClick={() => setStageMenuOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Chọn màn chơi 1 đến 50"
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88dvh] w-full max-w-lg flex-col rounded-2xl border-2 border-[#2a221d] bg-[#fffaf0] p-3 text-[#2a221d] shadow-[0_6px_0_#2a221d] sm:p-4"
          >
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-extrabold leading-tight sm:text-lg">
                  Chọn Màn (1–{REAL_TOTAL_STAGES})
                </h2>
                <p className="mt-0.5 text-[11px] font-semibold text-[#6c5b50]">
                  Màn Boss: <span className="font-extrabold text-[#b91c1c]">{BOSS_STAGES.join(' · ')}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStageMenuOpen(false)}
                aria-label="Đóng bảng chọn màn"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border-2 border-[#2a221d] bg-[#ede4d3] text-[#2a221d]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mb-2 flex flex-wrap gap-1.5">
              {BOSS_STAGES.map((bs) => {
                const cfg = REAL_STAGES[bs - 1];
                return (
                  <button
                    key={`jump-boss-${bs}`}
                    type="button"
                    onClick={() => handleSwitchStage(bs)}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border-2 border-[#2a221d] px-2.5 py-1 text-[11px] font-extrabold transition-transform active:scale-95 ${
                      sim.stage === bs
                        ? 'bg-[#b91c1c] text-white'
                        : 'bg-[#facc15] text-[#2a221d] hover:brightness-105'
                    }`}
                  >
                    <Crown className="h-3 w-3" aria-hidden="true" />
                    <span>BOSS {bs}</span>
                    <span className="hidden opacity-85 sm:inline">· {cfg.bossTitle}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-5 gap-1.5 overflow-y-auto pr-0.5 sm:grid-cols-10">
              {REAL_STAGES.map((st) => {
                const selected = st.stage === sim.stage;
                return (
                  <button
                    key={st.stage}
                    type="button"
                    onClick={() => handleSwitchStage(st.stage)}
                    aria-label={`Vào màn ${st.stage}: ${st.name}`}
                    className={`relative flex h-9 cursor-pointer flex-col items-center justify-center rounded-lg border font-mono text-xs font-extrabold tabular-nums transition-colors ${
                      selected
                        ? 'border-[#2a221d] bg-[#2a221d] text-[#fef08a] shadow-xs'
                        : st.isBoss
                          ? 'border-[#b91c1c] bg-[#fef08a] text-[#991b1b] hover:bg-[#fde047]'
                          : 'border-[#d4c7b0] bg-[#f4ecde] text-[#2a221d] hover:border-[#2a221d] hover:bg-[#ede4d3]'
                    }`}
                  >
                    {st.isBoss ? (
                      <Crown className="h-2.5 w-2.5 leading-none text-[#b91c1c]" aria-hidden="true" />
                    ) : null}
                    <span className={st.isBoss ? 'text-[10px] leading-none' : ''}>{st.stage}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {/* Compact Two-Row Control Dock anchored along the bottom meadow fringe */}
      <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-center justify-center px-2 pb-1.5 sm:pb-2.5">
        <div className="pointer-events-auto flex max-w-[98vw] flex-col items-center gap-1 rounded-2xl border-2 border-[#2a221d] bg-[#fffaf0]/95 p-1 shadow-[0_3px_0_#2a221d] sm:p-1.5">
          <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5">
            <div role="group" aria-label="Chọn tháp" className="flex items-center gap-0.5 rounded-xl bg-[#ede4d3] p-0.5">
              {SHORT_NAMES.map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    setSelectedIdx(idx);
                    playHudClickSound(soundOn, 'soft');
                  }}
                  className={`cursor-pointer whitespace-nowrap rounded-lg px-2 py-0.5 text-[11px] font-extrabold transition-colors sm:px-2.5 sm:py-1 sm:text-xs ${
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
                    className={`cursor-pointer whitespace-nowrap rounded-lg px-2 py-0.5 text-[10.5px] font-extrabold transition-colors sm:px-2.5 sm:py-1 sm:text-[11px] ${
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
                  className={`cursor-pointer whitespace-nowrap rounded-lg px-2 py-0.5 text-[10.5px] font-extrabold transition-colors sm:px-2.5 sm:py-1 sm:text-[11px] ${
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
              className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-lg border border-[#cbbda7] bg-[#f4ecde] px-2 text-[10.5px] font-bold text-[#2a221d] whitespace-nowrap shrink-0 sm:h-7 sm:text-[11px]"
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
                  className={`cursor-pointer whitespace-nowrap rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums sm:text-[10.5px] ${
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
              className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-lg border border-[#2a221d] bg-[#f2b144] px-2 text-[10.5px] font-extrabold text-[#2a221d] whitespace-nowrap shrink-0 sm:h-7 sm:text-[11px]"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              <span>Thả đợt</span>
            </button>

            <button
              type="button"
              onClick={handleRebuild}
              aria-label="Phát lại hoạt ảnh xây tháp"
              className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-lg border border-[#cbbda7] bg-[#f4ecde] px-2 text-[10.5px] font-bold text-[#2a221d] whitespace-nowrap shrink-0 sm:h-7 sm:text-[11px]"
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
              className={`inline-flex h-6 cursor-pointer items-center gap-1 rounded-lg border px-2 text-[10.5px] font-bold whitespace-nowrap shrink-0 sm:h-7 sm:text-[11px] ${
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
