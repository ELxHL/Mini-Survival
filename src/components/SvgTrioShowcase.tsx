import { useEffect, useMemo, useRef, useState } from 'react';
import { GAME_ASSETS } from '../game/assetManifest';
import { CAMPAIGN_CHAPTERS } from '../game/campaignEnhancer';
import { PIXEL_TOWER_PAD_URI } from '../game/pixelProps';
import {
  PixelArrowLeft,
  PixelChevronLeft,
  PixelChevronRight,
  PixelClose,
  PixelCrown,
  PixelHeart,
  PixelPause,
  PixelPlay,
  PixelPlus,
  PixelRefresh,
  PixelTarget,
  PixelVolumeOff,
  PixelVolumeOn,
} from './PixelIcons';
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
  resetTrioHp,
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
import { GoalFlagMarker, StartMarkerDot } from './GoalFlagMarker';
import { ModularMapBase, ModularPropSprite } from './ModularMapLayer';
import { SimpleSvgTower } from './SimpleSvgTowers';
import {
  getActiveGameSpriteMap,
  resolveAnimatedFrameIndex,
} from '../game/spriteStudioStore';

interface SvgTrioShowcaseProps {
  onOpenLegacyMap: () => void;
}

const INK = '#251b18';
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
  const svgRef = useRef<SVGSVGElement | null>(null);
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
      if (e.key === 'Escape') {
        setStageMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stageMenuOpen]);

  const sim = simRef.current;
  const layout = useMemo(() => getResolvedMapLayout(sim.stage), [sim.stage]);
  const activeTower = sim.towers[selectedIdx];
  const activeSlot = sim.activeSlots[selectedIdx];
  const activeDef = TOWER_DEFS[activeTower.typeId];
  const activeRar = TOWER_RARITIES[activeTower.rarity];
  const activeStats = getTowerStatsAtLevel(activeTower.typeId, activeTower.level, activeTower.rarity);
  const activeRange = getTrioTowerRange(activeTower.typeId, activeTower.level, activeTower.rarity);
  const isBossStage = layout.stageCfg.isBoss;
  const activeGameSprites = useMemo(() => getActiveGameSpriteMap(), []);

  const activeModular = layout.modular ?? null;
  const activeBackdrop = activeModular ? activeModular.biome.backdropHex : layout.map.backdropHex;
  const activeBakeKey = layout.isCustom ? 'pixel-saved' : 'pixel-v1';

  const handleSwitchStage = (targetStage: number) => {
    const next = Math.max(1, Math.min(REAL_TOTAL_STAGES, targetStage));
    switchTrioStage(simRef.current, next);
    playHudClickSound(soundOn, getResolvedMapLayout(next).stageCfg.isBoss ? 'shield' : 'soft');
    setStageMenuOpen(false);
    setTick((t) => t + 1);
  };

  const handleCanvasClick = () => {
    spawnTrioEnemy(simRef.current);
    playHudClickSound(soundOn, 'soft');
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

  const startPt = activeModular ? activeModular.spawnPt : layout.spawnPt;
  const endPt = activeModular ? activeModular.exitPt : layout.exitPt;
  const laneForAngle = activeModular ? activeModular.lowerLane : layout.lowerLane;
  const hasVisiblePath = laneForAngle.length >= 2;
  const startAngleDeg =
    laneForAngle.length >= 2
      ? (Math.atan2(laneForAngle[1].y - laneForAngle[0].y, laneForAngle[1].x - laneForAngle[0].x) * 180) / Math.PI
      : 0;

  return (
    <main
      className="fixed inset-0 flex h-[100dvh] w-full flex-col overflow-hidden text-[#2a221d] select-none transition-colors duration-300"
      style={{ backgroundColor: activeBackdrop }}
    >
      {/* Full-bleed Unified Playable Stage Canvas */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden [@media(max-height:460px)]:pt-[4px] [@media(max-height:460px)]:pb-[68px]">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${TRIO_ARENA_W} ${TRIO_ARENA_H}`}
          preserveAspectRatio="xMidYMid meet"
          onClick={handleCanvasClick}
          data-testid="stage-canvas"
          className="h-full w-full cursor-pointer"
          role="img"
          aria-label={`Màn ${sim.stage}/${REAL_TOTAL_STAGES}: ${activeModular ? activeModular.biome.label : layout.stageCfg.name}`}
        >
          {/* Modular unique AI-textured map for regular/custom stages, dedicated painted AI Boss arena for 20/35/50 */}
          {activeModular ? (
            <ModularMapBase map={activeModular} elapsed={sim.elapsed} bakeKey={activeBakeKey} />
          ) : (
            <image
              href={layout.map.bgSrc}
              x="0"
              y="0"
              width={TRIO_ARENA_W}
              height={TRIO_ARENA_H}
              preserveAspectRatio="none"
              style={{ imageRendering: 'pixelated' }}
            />
          )}

          {/* Crisp pixel-stepped tower range ring with dark outlines for biome clarity */}
          {showRange ? (
            <g shapeRendering="crispEdges" pointerEvents="none">
              {Array.from({ length: 36 }).map((_, i) => {
                const ang = (i / 36) * Math.PI * 2;
                const px = Math.round((activeSlot.x + Math.cos(ang) * activeRange) / 4) * 4;
                const py = Math.round((activeSlot.y + 18 + Math.sin(ang) * activeRange) / 4) * 4;
                const col = activeTower.rarity === 'common' ? '#fff7e2' : activeRar.color;
                return (
                  <g key={`rng-${i}`} opacity={i % 2 === 0 ? '0.92' : '0.58'}>
                    <rect x={px - 4} y={py - 4} width="8" height="8" fill={INK} />
                    <rect x={px - 2} y={py - 2} width="4" height="4" fill={col} />
                  </g>
                );
              })}
            </g>
          ) : null}

          {/* Clean Start Marker & Waving Goal Flag */}
          {hasVisiblePath ? (
            <>
              <StartMarkerDot x={startPt.x} y={startPt.y} angleDeg={startAngleDeg} />
              <GoalFlagMarker
                x={endPt.x}
                y={endPt.y}
                elapsed={sim.elapsed}
                hitFlash={sim.castleFlash}
              />
            </>
          ) : null}

          {/* Crisp cobblestone pixel-art tower pads seated inside clearings */}
          {!layout.map.hidePads
            ? sim.activeSlots.map((slot) => (
                <image
                  key={`pad-${slot.typeId}`}
                  href={PIXEL_TOWER_PAD_URI}
                  x={slot.x - 52}
                  y={slot.y + 16}
                  width="104"
                  height="52"
                  preserveAspectRatio="xMidYMid meet"
                  style={{ imageRendering: 'pixelated' }}
                />
              ))
            : null}

          {/* Crisp pixel corner selection brackets around active tower pad */}
          <g transform={`translate(${activeSlot.x}, ${activeSlot.y + 42})`} shapeRendering="crispEdges" pointerEvents="none">
            {(() => {
              const selCol = activeTower.rarity === 'common' ? '#fff7e2' : activeRar.color;
              return (
                <>
                  <rect x="-56" y="-22" width="14" height="4" fill={selCol} />
                  <rect x="-56" y="-22" width="4" height="12" fill={selCol} />
                  <rect x="42" y="-22" width="14" height="4" fill={selCol} />
                  <rect x="52" y="-22" width="4" height="12" fill={selCol} />
                  <rect x="-56" y="18" width="14" height="4" fill={selCol} />
                  <rect x="-56" y="10" width="4" height="12" fill={selCol} />
                  <rect x="42" y="18" width="14" height="4" fill={selCol} />
                  <rect x="52" y="10" width="4" height="12" fill={selCol} />
                </>
              );
            })()}
          </g>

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
              const customEnemyProj = activeGameSprites[`enemy_${e.colorKey}`];
              const customEnemyHref = customEnemyProj
                ? customEnemyProj.frames[
                    resolveAnimatedFrameIndex(
                      sim.elapsed + (e.id % 5) * 0.13,
                      customEnemyProj.frames.length,
                      customEnemyProj.fps,
                    )
                  ]
                : undefined;
              const href = customEnemyHref || GAME_ASSETS.enemies[e.colorKey];
              const isFlashing = e.hitFlash > 0.22;
              const shW = Math.round((sz.w * 0.65 * pose.shadowScale) / 4) * 4;

              return (
                <g key={e.id} transform={`translate(${(e.x + pose.offsetX).toFixed(1)}, ${e.y.toFixed(1)})`} opacity={pose.opacity.toFixed(2)}>
                  {e.isBoss ? (
                    <g shapeRendering="crispEdges">
                      {Array.from({ length: 12 }).map((_, bi) => {
                        const ba = (bi / 12) * Math.PI * 2 + sim.elapsed * 1.4;
                        const bx = Math.round((Math.cos(ba) * 42) / 4) * 4;
                        const by = Math.round((8 + Math.sin(ba) * 14) / 4) * 4;
                        return <rect key={`ba-${bi}`} x={bx - 2} y={by - 2} width="4" height="4" fill="#f0b848" />;
                      })}
                    </g>
                  ) : null}
                  {/* Crisp stepped pixel contact shadow */}
                  <g shapeRendering="crispEdges">
                    <rect x={-shW / 2 + 4} y={4} width={Math.max(8, shW - 8)} height={8} fill="rgba(22, 26, 16, 0.36)" />
                    <rect x={-shW / 2} y={6} width={Math.max(12, shW)} height={4} fill="rgba(22, 26, 16, 0.28)" />
                  </g>
                  <g
                    transform={`translate(0, ${(8 + pose.offsetY).toFixed(1)}) rotate(${(dir * pose.tiltDeg).toFixed(1)}) scale(${(dir * pose.scaleX).toFixed(3)}, ${pose.scaleY.toFixed(3)})`}
                  >
                    {e.colorKey === 'violet' ? (
                      <g shapeRendering="crispEdges" opacity={(0.26 + pose.crystalPulse * 0.2).toFixed(2)}>
                        <rect
                          x={-sz.w * 0.22 - (e.isBoss ? 14 : 8)}
                          y={-sz.h * 0.62 - (e.isBoss ? 14 : 8)}
                          width={e.isBoss ? 28 : 16}
                          height={e.isBoss ? 28 : 16}
                          fill={e.isBoss ? '#f0b848' : '#a68fd0'}
                        />
                      </g>
                    ) : null}
                    <image
                      href={href}
                      x={-sz.w / 2}
                      y={-sz.h + 2}
                      width={sz.w}
                      height={sz.h}
                      preserveAspectRatio="xMidYMax meet"
                      style={
                        isFlashing
                          ? { imageRendering: 'pixelated', filter: 'brightness(2.5) saturate(0.2)' }
                          : { imageRendering: 'pixelated' }
                      }
                    />
                    {e.isBoss ? (
                      <g transform={`translate(0, ${(-sz.h + 4).toFixed(1)})`} shapeRendering="crispEdges">
                        <rect x="-14" y="-8" width="4" height="12" fill="#f0b848" stroke={INK} strokeWidth="2" />
                        <rect x="-10" y="-4" width="20" height="8" fill="#e6a83a" stroke={INK} strokeWidth="2" />
                        <rect x="-4" y="-12" width="8" height="10" fill="#f0b848" stroke={INK} strokeWidth="2" />
                        <rect x="10" y="-8" width="4" height="12" fill="#f0b848" stroke={INK} strokeWidth="2" />
                        <rect x="-2" y="-14" width="4" height="4" fill="#fff3b0" />
                        <rect x="-2" y="-2" width="4" height="4" fill="#c23b3b" />
                      </g>
                    ) : null}
                  </g>
                  {e.isBoss || e.hp < e.maxHp ? (
                    <g transform={`translate(0, ${sz.hpY})`} shapeRendering="crispEdges">
                      {e.isBoss ? (
                        <>
                          <text
                            x="0"
                            y="-6"
                            textAnchor="middle"
                            fontSize="13"
                            fill="#fff3b0"
                            stroke={INK}
                            strokeWidth="3.5"
                            paintOrder="stroke"
                            style={{ fontFamily: 'Tiny5, monospace' }}
                          >
                            BOSS
                          </text>
                          <rect x="-34" y="-2" width="68" height="12" fill={INK} />
                          <rect x="-32" y="0" width="64" height="8" fill="#4a3832" />
                          <rect
                            x="-30"
                            y="2"
                            width={Math.max(4, Math.round((60 * hpPct) / 2) * 2)}
                            height="4"
                            fill={hpPct > 0.35 ? '#c23b3b' : '#e6a83a'}
                          />
                        </>
                      ) : (
                        <>
                          <rect x="-18" y="-1" width="36" height="8" fill={INK} />
                          <rect x="-16" y="1" width="32" height="4" fill="#4a3832" />
                          <rect
                            x="-16"
                            y="1"
                            width={Math.max(2, Math.round((32 * hpPct) / 2) * 2)}
                            height="4"
                            fill={hpPct > 0.42 ? '#6ca651' : '#d15654'}
                          />
                        </>
                      )}
                    </g>
                  ) : null}
                </g>
              );
            };

            const uprightProps = activeModular
              ? activeModular.props.filter((p) => !p.isGroundDetail)
              : [];
            const propShadow = activeModular?.biome.shadowRgba ?? 'rgba(22, 26, 16, 0.34)';
            const liveTowers = sim.activeSlots;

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

                {/* The 3 Pixel-Art Towers & Heroes (Archer, Bomb, Mage) */}
                {sim.towers.map((tower, idx) => {
                  const slot = liveTowers[idx];
                  const cosAim = Math.cos(tower.aimAngle);
                  const facing: 1 | -1 = cosAim >= -0.04 ? 1 : -1;
                  const aimAngleDeg =
                    facing === 1
                      ? (Math.atan2(Math.sin(tower.aimAngle), Math.max(0.05, cosAim)) * 180) / Math.PI
                      : (Math.atan2(Math.sin(tower.aimAngle), Math.max(0.05, -cosAim)) * 180) / Math.PI;
                  const customTowerProj = activeGameSprites[`tower_${tower.typeId}`];
                  const customTowerHref = customTowerProj
                    ? customTowerProj.frames[
                        resolveAnimatedFrameIndex(
                          sim.elapsed,
                          customTowerProj.frames.length,
                          customTowerProj.fps,
                        )
                      ]
                    : undefined;
                  const customHeroProj = activeGameSprites[`hero_${tower.typeId}`];
                  const customHeroHref = customHeroProj
                    ? customHeroProj.frames[
                        resolveAnimatedFrameIndex(
                          sim.elapsed,
                          customHeroProj.frames.length,
                          customHeroProj.fps,
                        )
                      ]
                    : undefined;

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
                        customTowerHref={customTowerHref}
                        customHeroHref={customHeroHref}
                      />
                      <text
                        x="0"
                        y="60"
                        textAnchor="middle"
                        fontSize="14"
                        fill={selectedIdx === idx ? '#fff3b0' : '#f5efe6'}
                        stroke={INK}
                        strokeWidth="3.5"
                        paintOrder="stroke"
                        style={{ fontFamily: 'Tiny5, monospace' }}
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

          {/* Combat VFX */}
              {/* Defeated Enemies tumbling upward & fading out dramatically */}
              {sim.dyingEnemies.map((d) => {
                const baseSz = ENEMY_SIZE[d.colorKey];
                const mult = d.isBoss ? 1.38 : 1;
                const sz = { w: baseSz.w * mult, h: baseSz.h * mult };
                const t = Math.min(1, d.age / d.duration);
                const rot = d.spinDir * t * 145;
                const sc = Math.max(0.25, 1 + Math.sin(t * Math.PI) * 0.18 - t * 0.52);
                const op = Math.max(0, 1 - t * t);
                const dieCustomProj = activeGameSprites[`enemy_${d.colorKey}`];
                const dieHref = dieCustomProj ? dieCustomProj.frames[0] : GAME_ASSETS.enemies[d.colorKey];
                return (
                  <g
                    key={`die-${d.id}`}
                    transform={`translate(${d.x.toFixed(1)}, ${d.y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${(d.dir * sc).toFixed(2)}, ${sc.toFixed(2)})`}
                    opacity={op.toFixed(2)}
                  >
                    <image
                      href={dieHref}
                      x={-sz.w / 2}
                      y={-sz.h + 10}
                      width={sz.w}
                      height={sz.h}
                      preserveAspectRatio="xMidYMax meet"
                      style={
                        t < 0.25
                          ? { imageRendering: 'pixelated', filter: 'brightness(2.8) saturate(0.15)' }
                          : { imageRendering: 'pixelated' }
                      }
                    />
                  </g>
                );
              })}

              {/* Projectiles: Crisp Pixel-Art Arrows, Bombs & Magic Bolts */}
              {sim.projectiles.map((p) => {
                if (p.kind === 'arrow') {
                  const deg = (p.angle * 180) / Math.PI;
                  const isLeg = p.rarity === 'legendary';
                  return (
                    <g key={p.id} transform={`translate(${p.x}, ${p.y}) rotate(${deg.toFixed(1)})`} shapeRendering="crispEdges">
                      <rect x="-16" y="-1.5" width="12" height="3" fill={isLeg ? 'rgba(254, 240, 138, 0.7)' : 'rgba(245, 239, 228, 0.55)'} />
                      <rect x="-10" y="-2" width="18" height="4" fill={isLeg ? '#c9973e' : '#5c3c24'} stroke={INK} strokeWidth="1" />
                      <rect x="6" y="-4" width="4" height="8" fill={isLeg ? '#fff3b0' : '#d9ccb2'} />
                      <rect x="10" y="-2" width="4" height="4" fill={isLeg ? '#fff3b0' : '#f5efe6'} />
                      <rect x="-12" y="-4" width="4" height="8" fill={isLeg ? '#e8c448' : '#769a50'} />
                    </g>
                  );
                }

                if (p.kind === 'bomb') {
                  const isLeg = p.rarity === 'legendary';
                  return (
                    <g key={p.id} transform={`translate(${p.x}, ${p.y})`} shapeRendering="crispEdges">
                      <rect x="-9" y="-7" width="18" height="14" fill={INK} />
                      <rect x="-7" y="-9" width="14" height="18" fill={INK} />
                      <rect x="-7" y="-7" width="14" height="14" fill={isLeg ? '#c9973e' : '#434c54'} />
                      <rect x="-5" y="-5" width="4" height="4" fill={isLeg ? '#fff3b0' : '#9daab3'} />
                      <rect x="2" y="-13" width="3" height="5" fill="#d9ccb2" />
                      <rect x="3" y="-16" width="5" height="5" fill="#f0b848" />
                      <rect x="4" y="-15" width="3" height="3" fill="#fff3b0" />
                    </g>
                  );
                }

                const orbOuter = p.rarity === 'legendary' ? '#e8c448' : p.rarity === 'epic' ? '#86789e' : '#5cc4d8';
                const orbCore = p.rarity === 'legendary' ? '#fff3b0' : '#d9f9ff';
                return (
                  <g key={p.id} transform={`translate(${p.x}, ${p.y})`} shapeRendering="crispEdges">
                    <rect x="-9" y="-9" width="18" height="18" fill={orbOuter} opacity="0.35" />
                    <rect x="-6" y="-6" width="12" height="12" fill={orbOuter} stroke={INK} strokeWidth="2" />
                    <rect x="-3" y="-3" width="4" height="4" fill={orbCore} />
                  </g>
                );
              })}

              {/* Crisp Pixel-Art Bomb Explosions, Magic Rune Bursts, Golem Stomps & Spawn Puffs */}
              {sim.blasts.map((b) => {
                const t = Math.min(1, b.age / b.duration);
                const r = Math.max(4, Math.round((b.radius * (0.35 + t * 0.8)) / 4) * 4);
                const op = Math.max(0, 1 - t);
                if (b.kind === 'explosion') {
                  const outer = b.rarity === 'legendary' ? '#e6a83a' : '#d45c34';
                  return (
                    <g key={b.id} transform={`translate(${b.x}, ${b.y})`} opacity={op} shapeRendering="crispEdges">
                      <rect x={-r} y={-r + 4} width={r * 2} height={r * 2 - 8} fill={outer} opacity="0.52" />
                      <rect x={-r + 4} y={-r} width={r * 2 - 8} height={r * 2} fill={outer} opacity="0.52" />
                      <rect x={-r * 0.65} y={-r * 0.65} width={r * 1.3} height={r * 1.3} fill="none" stroke="#fff3b0" strokeWidth="4" />
                      <rect x={-r * 0.35} y={-r * 0.35} width={r * 0.7} height={r * 0.7} fill="#fff7e2" />
                    </g>
                  );
                }
                if (b.kind === 'magic') {
                  const stroke = b.rarity === 'legendary' ? '#fff3b0' : b.rarity === 'epic' ? '#c9b3eb' : '#5cc4d8';
                  return (
                    <g key={b.id} transform={`translate(${b.x}, ${b.y})`} opacity={op} shapeRendering="crispEdges">
                      <rect x={-r} y={-r} width={r * 2} height={r * 2} fill="none" stroke={stroke} strokeWidth="4" />
                      <rect x={-r * 0.4} y={-r * 0.4} width={r * 0.8} height={r * 0.8} fill="#e6fcff" opacity="0.82" />
                    </g>
                  );
                }
                if (b.kind === 'stomp') {
                  const rw = Math.round((r * 1.1) / 4) * 4;
                  const rh = Math.max(8, Math.round((r * 0.36) / 4) * 4);
                  return (
                    <rect
                      key={b.id}
                      x={b.x - rw}
                      y={b.y - rh}
                      width={rw * 2}
                      height={rh * 2}
                      fill="none"
                      stroke={b.color ?? '#bdb5a6'}
                      strokeWidth="4"
                      opacity={op * 0.78}
                      shapeRendering="crispEdges"
                    />
                  );
                }
                if (b.kind === 'death') {
                  const col = b.color ?? '#fff3b0';
                  return (
                    <g key={b.id} transform={`translate(${b.x}, ${b.y})`} opacity={op} shapeRendering="crispEdges">
                      <rect x={-r} y={-r} width={r * 2} height={r * 2} fill={col} opacity="0.24" />
                      <rect x={-r * 0.8} y={-r * 0.8} width={r * 1.6} height={r * 1.6} fill="none" stroke={col} strokeWidth="4" />
                    </g>
                  );
                }
                if (b.kind === 'spawn') {
                  return (
                    <rect
                      key={b.id}
                      x={b.x - r * 0.7}
                      y={b.y - r * 0.7}
                      width={r * 1.4}
                      height={r * 1.4}
                      fill={b.color ?? '#efe3c8'}
                      opacity={op * 0.56}
                      shapeRendering="crispEdges"
                    />
                  );
                }
                return (
                  <rect
                    key={b.id}
                    x={b.x - r * 0.5}
                    y={b.y - r * 0.5}
                    width={r}
                    height={r}
                    fill="none"
                    stroke="#fff7e2"
                    strokeWidth="3"
                    opacity={op}
                    shapeRendering="crispEdges"
                  />
                );
              })}

              {/* Crisp square pixel impact & dust particles */}
              {sim.particles.map((pt, i) => {
                const t = Math.min(1, pt.life / pt.maxLife);
                const sz = Math.max(3, Math.round(pt.size * 1.6 * (1 - t * 0.35)));
                return (
                  <rect
                    key={`pt-${i}`}
                    x={Math.round(pt.x - sz / 2)}
                    y={Math.round(pt.y - sz / 2)}
                    width={sz}
                    height={sz}
                    fill={pt.color}
                    opacity={Math.max(0, 1 - t)}
                    shapeRendering="crispEdges"
                  />
                );
              })}

              {/* Crisp pixel floating damage & +gold pops */}
              {sim.pops.map((pop) => {
                const t = Math.min(1, pop.life / pop.maxLife);
                return (
                  <text
                    key={pop.id}
                    x={Math.round(pop.x)}
                    y={Math.round(pop.y)}
                    textAnchor="middle"
                    fontSize="17"
                    fill={pop.color}
                    stroke={INK}
                    strokeWidth="3.5"
                    paintOrder="stroke"
                    opacity={Math.max(0, 1 - t * t)}
                    style={{ fontFamily: 'Tiny5, monospace' }}
                  >
                    {pop.text}
                  </text>
                );
              })}
        </svg>

        {!sim.hasPath ? (
          <div className="pixel-panel pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 px-3 py-1.5 text-center text-xs text-[#251b18]">
            Màn chưa có lối đi
          </div>
        ) : null}

        {/* Subtle dark top bar backing strip for pixel label contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-[#251b18]/28"
        />
      </div>

      {/* Top Medieval Pixel-Art HUD */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-wrap items-start justify-between gap-1.5 px-2 py-1.5 sm:items-center sm:gap-2 sm:px-4 sm:py-2">
        <div className="pixel-panel pointer-events-auto flex flex-col px-2.5 py-1 leading-none">
          <div className="flex items-center gap-2">
            <h1 className="whitespace-nowrap text-base tracking-wide text-[#251b18] sm:text-xl">
              {activeDef.name}
            </h1>
            <span
              className="pixel-chip whitespace-nowrap px-1.5 py-0.5 text-[11px] text-[#251b18] sm:text-xs"
              style={{
                backgroundColor: activeTower.rarity === 'common' ? '#d9cbb0' : activeRar.color,
              }}
            >
              {activeRar.label} · Cấp {activeTower.level}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums text-[#4a3832] sm:text-xs">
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
              <span className="pixel-chip ml-1 inline-flex items-center gap-1 bg-[#e6a83a] px-1.5 py-0.5 text-[10px] text-[#251b18]">
                <PixelCrown className="h-3 w-3" color="#c23b3b" />
                <span>{layout.stageCfg.bossTitle ?? 'BOSS'}</span>
              </span>
            ) : (
              <span className="hidden text-[#6e5648] sm:inline">· {layout.map.label}</span>
            )}
          </div>
        </div>

        <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-end gap-1.5">
          {/* Crisp Pixel HP Badge */}
          <button
            type="button"
            onClick={() => {
              resetTrioHp(simRef.current);
              playHudClickSound(soundOn, 'soft');
              setTick((t) => t + 1);
            }}
            aria-label={`Máu cờ bảo vệ ${sim.playerHp} trên ${sim.maxPlayerHp}`}
            title={sim.playerHp < sim.maxPlayerHp ? 'Bấm để hồi đầy máu' : 'Máu cờ bảo vệ'}
            className={`inline-flex h-9 cursor-pointer items-center gap-1.5 px-2.5 text-sm tabular-nums whitespace-nowrap ${
              sim.castleFlash > 0.25
                ? 'pixel-btn-danger'
                : sim.playerHp <= 5
                  ? 'pixel-btn bg-[#f5c4bc] text-[#731d1d]'
                  : 'pixel-btn'
            }`}
          >
            <PixelHeart className="h-4 w-4" color={sim.castleFlash > 0.25 ? '#fff5e6' : '#c23b3b'} />
            <span>{sim.playerHp}</span>
          </button>

          {/* Compact Pixel Stage Selector: ‹ Màn X/50 › */}
          <div className="pixel-btn flex h-9 items-center overflow-hidden p-0">
            <button
              type="button"
              onClick={() => handleSwitchStage(sim.stage - 1)}
              disabled={sim.stage <= 1}
              aria-label="Màn trước"
              className="inline-flex h-full w-7 cursor-pointer items-center justify-center border-r-2 border-[#251b18] hover:bg-[#decfa9] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <PixelChevronLeft className="h-3.5 w-3" />
            </button>
            <button
              type="button"
              onClick={() => {
                setStageMenuOpen((v) => !v);
                playHudClickSound(soundOn, 'soft');
              }}
              aria-label="Chọn màn chơi 1 đến 50"
              aria-expanded={stageMenuOpen}
              className={`inline-flex h-full cursor-pointer items-center gap-1 px-2.5 text-sm tabular-nums whitespace-nowrap ${
                isBossStage ? 'bg-[#e6a83a] text-[#251b18]' : 'hover:bg-[#decfa9]'
              }`}
            >
              {isBossStage ? <PixelCrown className="h-3.5 w-3.5" color="#c23b3b" /> : null}
              <span>Màn {sim.stage}/{REAL_TOTAL_STAGES}</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchStage(sim.stage + 1)}
              disabled={sim.stage >= REAL_TOTAL_STAGES}
              aria-label="Màn tiếp theo"
              className="inline-flex h-full w-7 cursor-pointer items-center justify-center border-l-2 border-[#251b18] hover:bg-[#decfa9] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <PixelChevronRight className="h-3.5 w-3" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSoundOn((v) => !v)}
            aria-label={soundOn ? 'Tắt âm thanh' : 'Bật âm thanh'}
            className="pixel-btn inline-flex h-9 w-9 cursor-pointer items-center justify-center"
          >
            {soundOn ? <PixelVolumeOn className="h-4 w-4" /> : <PixelVolumeOff className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              playHudClickSound(soundOn, 'soft');
              onOpenLegacyMap();
            }}
            className="pixel-btn inline-flex h-9 cursor-pointer items-center gap-1.5 px-2.5 text-xs whitespace-nowrap shrink-0 sm:px-3 sm:text-sm"
          >
            <PixelArrowLeft className="h-3.5 w-4" />
            <span className="hidden sm:inline">Bản đồ cũ</span>
          </button>
        </div>
      </header>

      {/* 50-Stage Campaign Pixel Grid Picker Modal */}
      {stageMenuOpen ? (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#17100e]/70 p-3"
          onClick={() => setStageMenuOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Chọn màn chơi 1 đến 50"
            onClick={(e) => e.stopPropagation()}
            className="pixel-panel flex max-h-[88dvh] w-full max-w-lg flex-col p-3 text-[#251b18] sm:p-4"
          >
            <div className="mb-2.5 flex items-center justify-between gap-2 border-b-2 border-[#251b18] pb-2">
              <div>
                <h2 className="text-lg leading-tight sm:text-xl">
                  Chọn Màn (1–{REAL_TOTAL_STAGES})
                </h2>
                <p className="mt-0.5 text-xs text-[#6e5648]">
                  Màn Boss: <span className="text-[#c23b3b]">{BOSS_STAGES.join(' · ')}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStageMenuOpen(false)}
                aria-label="Đóng bảng chọn màn"
                className="pixel-btn inline-flex h-8 w-8 cursor-pointer items-center justify-center"
              >
                <PixelClose className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mb-2.5 flex flex-wrap gap-1.5">
              {BOSS_STAGES.map((bs) => {
                const cfg = REAL_STAGES[bs - 1];
                return (
                  <button
                    key={`jump-boss-${bs}`}
                    type="button"
                    onClick={() => handleSwitchStage(bs)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-1 text-xs ${
                      sim.stage === bs ? 'pixel-btn-danger' : 'pixel-btn-gold'
                    }`}
                  >
                    <PixelCrown className="h-3.5 w-3.5" color={sim.stage === bs ? '#fff3b0' : '#c23b3b'} />
                    <span>BOSS {bs}</span>
                    <span className="hidden opacity-85 sm:inline">· {cfg.bossTitle}</span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-2.5 overflow-y-auto pr-1">
              {CAMPAIGN_CHAPTERS.map((chap) => {
                const chapterStages = REAL_STAGES.slice(chap.startStage - 1, chap.endStage);
                return (
                  <section key={chap.id}>
                    <div className="mb-1 flex items-baseline justify-between gap-2 text-xs text-[#3f312b]">
                      <span>{chap.index}. {chap.label}</span>
                      <span className="text-[11px] text-[#6e5648] tabular-nums">
                        Màn {chap.startStage}–{chap.endStage}
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-8">
                      {chapterStages.map((st) => {
                        const selected = st.stage === sim.stage;
                        return (
                          <button
                            key={st.stage}
                            type="button"
                            onClick={() => handleSwitchStage(st.stage)}
                            aria-label={`Vào màn ${st.stage}: ${st.name}`}
                            className={`relative flex h-9 cursor-pointer flex-col items-center justify-center text-xs tabular-nums ${
                              selected
                                ? 'pixel-btn-dark'
                                : st.isBoss
                                  ? 'pixel-btn-gold'
                                  : 'pixel-btn'
                            }`}
                          >
                            {st.isBoss ? (
                              <PixelCrown className="h-2.5 w-3" color={selected ? '#fff3b0' : '#c23b3b'} />
                            ) : null}
                            <span className={st.isBoss ? 'text-[10px] leading-none' : ''}>{st.stage}</span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {/* Bottom Medieval Pixel-Art Control Dock */}
      <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-center justify-center px-2 pb-1.5 sm:pb-2.5">
        <div className="pixel-panel pointer-events-auto flex max-w-[98vw] flex-col items-center gap-1.5 p-1.5 sm:p-2">
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <div role="group" aria-label="Chọn tháp" className="pixel-inset flex items-center gap-1 p-0.5">
              {SHORT_NAMES.map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    setSelectedIdx(idx);
                    playHudClickSound(soundOn, 'soft');
                  }}
                  className={`pixel-chip cursor-pointer whitespace-nowrap px-2.5 py-0.5 text-xs sm:px-3 sm:py-1 sm:text-sm ${
                    selectedIdx === idx
                      ? 'bg-[#3f312b] text-[#fff3b0]'
                      : 'border-transparent bg-transparent text-[#3f312b] hover:bg-[#e3d3b4]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div role="group" aria-label="Độ hiếm tháp" className="pixel-inset flex items-center gap-0.5 p-0.5">
              {RARITY_ORDER.map((rid) => {
                const r = TOWER_RARITIES[rid];
                const active = activeTower.rarity === rid;
                return (
                  <button
                    key={rid}
                    type="button"
                    onClick={() => handleSetRarity(rid)}
                    className={`pixel-chip cursor-pointer whitespace-nowrap px-2 py-0.5 text-[11px] sm:px-2.5 sm:py-1 sm:text-xs ${
                      active
                        ? 'text-[#251b18]'
                        : 'border-transparent bg-transparent text-[#4a3832] hover:bg-[#e3d3b4]'
                    }`}
                    style={
                      active
                        ? { backgroundColor: r.color, borderColor: '#251b18' }
                        : undefined
                    }
                  >
                    {r.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <div role="group" aria-label="Cấp độ tháp" className="pixel-inset flex items-center gap-0.5 p-0.5">
              {([1, 2, 3] as const).map((lv) => (
                <button
                  key={lv}
                  type="button"
                  onClick={() => handleSetLevel(lv)}
                  className={`pixel-chip cursor-pointer whitespace-nowrap px-2 py-0.5 text-[11px] sm:px-2.5 sm:py-1 sm:text-xs ${
                    activeTower.level === lv
                      ? 'bg-[#4d8a4b] text-[#fff7e2]'
                      : 'border-transparent bg-transparent text-[#3f312b] hover:bg-[#e3d3b4]'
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
              className="pixel-btn inline-flex h-7 cursor-pointer items-center gap-1.5 px-2 text-xs whitespace-nowrap shrink-0 sm:h-8"
            >
              {paused ? <PixelPlay className="h-3 w-2.5" /> : <PixelPause className="h-3 w-2.5" />}
              <span className="hidden sm:inline">{paused ? 'Chạy' : 'Dừng'}</span>
            </button>

            <div role="group" aria-label="Tốc độ" className="pixel-inset flex items-center gap-0.5 p-0.5">
              {([0.35, 1, 2] as const).map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => {
                    setSpeed(sp);
                    playHudClickSound(soundOn, 'soft');
                  }}
                  className={`pixel-chip cursor-pointer whitespace-nowrap px-1.5 py-0.5 text-[11px] tabular-nums sm:text-xs ${
                    speed === sp
                      ? 'bg-[#fff7e2] text-[#251b18]'
                      : 'border-transparent bg-transparent text-[#5a463a]'
                  }`}
                >
                  {sp}×
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleSpawnWave}
              className="pixel-btn-gold inline-flex h-7 cursor-pointer items-center gap-1.5 px-2.5 text-xs whitespace-nowrap shrink-0 sm:h-8"
            >
              <PixelPlus className="h-3 w-3" />
              <span>Thả đợt</span>
            </button>

            <button
              type="button"
              onClick={handleRebuild}
              aria-label="Phát lại hoạt ảnh xây tháp"
              className="pixel-btn inline-flex h-7 cursor-pointer items-center gap-1.5 px-2 text-xs whitespace-nowrap shrink-0 sm:h-8"
            >
              <PixelRefresh className="h-3 w-3" />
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
              className={`inline-flex h-7 cursor-pointer items-center gap-1.5 px-2 text-xs whitespace-nowrap shrink-0 sm:h-8 ${
                showRange ? 'pixel-btn-dark' : 'pixel-btn'
              }`}
            >
              <PixelTarget className="h-3 w-3" />
              <span className="hidden md:inline">Tầm bắn</span>
            </button>
          </div>
        </div>
      </footer>
    </main>
  );
}
