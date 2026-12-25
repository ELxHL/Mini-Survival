import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Compass,
  Crown,
  Heart,
  Paintbrush,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { GAME_ASSETS } from '../game/assetManifest';
import {
  buildBlankCustomStage,
  buildModularDataFromCustom,
  generateStagesExportHtml,
  getCustomStage,
  listCustomStageNumbers,
  loadAllCustomStages,
  saveCustomStage,
  seedCustomFromExistingStage,
  type CustomStageData,
} from '../game/customStageStore';
import {
  CAMPAIGN_CHAPTERS,
  getEnhancedCampaignStage,
} from '../game/campaignEnhancer';
import { invalidateBakedStageCache } from '../game/modularMapBaker';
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
  listDrawnSpriteProjects,
  resolveAnimatedFrameIndex,
} from '../game/spriteStudioStore';
import {
  ExportDoneModal,
  StageEditorSvgGuides,
  StageEditorToolDock,
  StageEditorTopBar,
  type StageEditorState,
} from './StageEditorOverlay';
import { SpriteDrawStudio } from './SpriteDrawStudio';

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

const EXPORT_FILE_NAME = 'thiet-ke-man-choi.html';

function cloneDraft(data: CustomStageData): CustomStageData {
  return {
    ...data,
    lowerCtrl: data.lowerCtrl.map((p) => ({ ...p })),
    upperCtrl: data.upperCtrl.map((p) => ({ ...p })),
    streamCtrl: data.streamCtrl.map((p) => ({ ...p })),
    towerSlots: [
      { ...data.towerSlots[0] },
      { ...data.towerSlots[1] },
      { ...data.towerSlots[2] },
    ],
    props: data.props.map((p) => ({ ...p })),
  };
}

function triggerHtmlDownload(html: string, fileName: string): void {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}

function loadDraftForStage(stage: number): CustomStageData {
  const existing = getCustomStage(stage) ?? getEnhancedCampaignStage(stage);
  if (existing) return cloneDraft(existing);
  return buildBlankCustomStage(stage, 'meadow');
}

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

  // Stage Editor state
  const [editing, setEditing] = useState<boolean>(false);
  const [draft, setDraft] = useState<CustomStageData | null>(null);
  const [dirty, setDirty] = useState<boolean>(false);
  const [savedStages, setSavedStages] = useState<number[]>(() => listCustomStageNumbers());
  const [customRev, setCustomRev] = useState<number>(0);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [exportModal, setExportModal] = useState<{ html: string; stageNumbers: number[] } | null>(null);
  const [spriteStudioOpen, setSpriteStudioOpen] = useState<boolean>(false);
  const [spriteRev, setSpriteRev] = useState<number>(0);
  const [editor, setEditor] = useState<StageEditorState>({
    tool: 'ground',
    lane: 'lower',
    towerIdx: 0,
    propId: 'treeOak',
    propScale: 1,
    propFlip: false,
  });

  const cfgRef = useRef({ speed, soundOn });
  cfgRef.current = { speed, soundOn };

  useEffect(() => {
    if (paused || editing || spriteStudioOpen) return;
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
  }, [paused, editing, spriteStudioOpen]);

  useEffect(() => {
    if (!savedNotice) return;
    const id = window.setTimeout(() => setSavedNotice(null), 2200);
    return () => window.clearTimeout(id);
  }, [savedNotice]);

  useEffect(() => {
    if (!stageMenuOpen && !exportModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setStageMenuOpen(false);
        setExportModal(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stageMenuOpen, exportModal]);

  const sim = simRef.current;
  const layout = useMemo(() => getResolvedMapLayout(sim.stage), [sim.stage, customRev]);
  const activeTower = sim.towers[selectedIdx];
  const activeSlot = sim.activeSlots[selectedIdx];
  const activeDef = TOWER_DEFS[activeTower.typeId];
  const activeRar = TOWER_RARITIES[activeTower.rarity];
  const activeStats = getTowerStatsAtLevel(activeTower.typeId, activeTower.level, activeTower.rarity);
  const activeRange = getTrioTowerRange(activeTower.typeId, activeTower.level, activeTower.rarity);
  const isBossStage = layout.stageCfg.isBoss;
  const activeGameSprites = useMemo(() => getActiveGameSpriteMap(), [spriteRev]);
  const drawnSpriteCount = useMemo(() => listDrawnSpriteProjects().length, [spriteRev]);

  const previewModular = useMemo(
    () => (editing && draft ? buildModularDataFromCustom(draft) : null),
    [editing, draft],
  );

  const draftBakeKey = useMemo(() => {
    if (!draft) return undefined;
    return [
      'ed',
      draft.stage,
      draft.biomeId,
      draft.roadKind,
      draft.streamKind,
      draft.lowerCtrl.map((p) => `${p.x},${p.y}`).join(';'),
      draft.upperCtrl.map((p) => `${p.x},${p.y}`).join(';'),
      draft.streamCtrl.map((p) => `${p.x},${p.y}`).join(';'),
      draft.towerSlots.map((t) => `${t.x},${t.y}`).join(';'),
    ].join('|');
  }, [draft]);

  const activeModular = editing ? previewModular : (layout.modular ?? null);
  const activeBackdrop = activeModular ? activeModular.biome.backdropHex : layout.map.backdropHex;
  const activeBakeKey = editing ? draftBakeKey : (layout.isCustom ? `saved-${customRev}` : 'zones-v4');

  const handleSwitchStage = (targetStage: number) => {
    const next = Math.max(1, Math.min(REAL_TOTAL_STAGES, targetStage));
    switchTrioStage(simRef.current, next);
    playHudClickSound(soundOn, getResolvedMapLayout(next).stageCfg.isBoss ? 'shield' : 'soft');
    setStageMenuOpen(false);
    setTick((t) => t + 1);
  };

  const handleOpenEditor = () => {
    const initial = loadDraftForStage(sim.stage);
    setDraft(initial);
    setDirty(false);
    setSavedNotice(null);
    setStageMenuOpen(false);
    setEditing(true);
    playHudClickSound(soundOn, 'soft');
  };

  const handleExitEditor = () => {
    const targetStage = draft?.stage ?? sim.stage;
    invalidateBakedStageCache(targetStage);
    setEditing(false);
    setDraft(null);
    setDirty(false);
    switchTrioStage(simRef.current, targetStage);
    setTick((t) => t + 1);
    playHudClickSound(soundOn, 'soft');
  };

  const handleEditorSwitchStage = (nextStage: number) => {
    const clamped = Math.max(1, Math.min(REAL_TOTAL_STAGES, nextStage));
    setDraft(loadDraftForStage(clamped));
    setDirty(false);
    setSavedNotice(null);
    switchTrioStage(simRef.current, clamped);
    playHudClickSound(soundOn, 'soft');
  };

  const handleChangeDraft = (updater: (prev: CustomStageData) => CustomStageData) => {
    setDraft((prev) => (prev ? updater(prev) : prev));
    setDirty(true);
  };

  const handleSaveDraft = () => {
    if (!draft) return;
    saveCustomStage(draft);
    invalidateBakedStageCache(draft.stage);
    setSavedStages(listCustomStageNumbers());
    setCustomRev((r) => r + 1);
    setDirty(false);
    setSavedNotice(`Đã lưu Màn ${draft.stage}`);
    playGeoBowSound(soundOn, 'upgrade');
  };

  const handleClearBlank = () => {
    if (!draft) return;
    setDraft(buildBlankCustomStage(draft.stage, draft.biomeId));
    setDirty(true);
    playHudClickSound(soundOn, 'soft');
  };

  const handleSeedExisting = () => {
    if (!draft) return;
    setDraft(seedCustomFromExistingStage(draft.stage));
    setDirty(true);
    playHudClickSound(soundOn, 'shield');
  };

  const handleExportDone = () => {
    if (draft && dirty) {
      saveCustomStage(draft);
      invalidateBakedStageCache(draft.stage);
      setCustomRev((r) => r + 1);
      setDirty(false);
    }
    const allMap = loadAllCustomStages();
    const list = Object.values(allMap).sort((a, b) => a.stage - b.stage);
    const nums = list.map((s) => s.stage);
    setSavedStages(nums);
    const html = generateStagesExportHtml(list);
    if (list.length > 0) {
      triggerHtmlDownload(html, EXPORT_FILE_NAME);
    }
    setExportModal({ html, stageNumbers: nums });
    playGeoBowSound(soundOn, 'upgrade');
  };

  const handleRemoveProp = (uid: string) => {
    handleChangeDraft((prev) => ({
      ...prev,
      props: prev.props.filter((p) => p.uid !== uid),
    }));
    playHudClickSound(soundOn, 'soft');
  };

  const handleCanvasClick = (e: MouseEvent<SVGSVGElement>) => {
    if (!editing || !draft) {
      spawnTrioEnemy(simRef.current);
      playHudClickSound(soundOn, 'soft');
      setTick((t) => t + 1);
      return;
    }

    const svg = svgRef.current;
    if (!svg) return;
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const local = pt.matrixTransform(ctm.inverse());
    const rawX = Math.round(local.x);
    const rawY = Math.round(local.y);

    if (editor.tool === 'road') {
      const x = Math.max(24, Math.min(TRIO_ARENA_W - 24, rawX));
      const y = Math.max(36, Math.min(TRIO_ARENA_H - 36, rawY));
      handleChangeDraft((prev) => ({
        ...prev,
        lowerCtrl: editor.lane === 'lower' ? [...prev.lowerCtrl, { x, y }] : prev.lowerCtrl,
        upperCtrl: editor.lane === 'upper' ? [...prev.upperCtrl, { x, y }] : prev.upperCtrl,
      }));
      playHudClickSound(soundOn, 'soft');
    } else if (editor.tool === 'stream') {
      const x = Math.max(0, Math.min(TRIO_ARENA_W, rawX));
      const y = rawY < 52 ? -32 : rawY > TRIO_ARENA_H - 52 ? TRIO_ARENA_H + 32 : rawY;
      handleChangeDraft((prev) => ({
        ...prev,
        streamCtrl: [...prev.streamCtrl, { x, y }],
      }));
      playHudClickSound(soundOn, 'soft');
    } else if (editor.tool === 'tower') {
      const x = Math.max(64, Math.min(TRIO_ARENA_W - 64, rawX));
      const y = Math.max(82, Math.min(TRIO_ARENA_H - 96, rawY));
      handleChangeDraft((prev) => {
        const nextSlots: [typeof prev.towerSlots[0], typeof prev.towerSlots[1], typeof prev.towerSlots[2]] = [
          { ...prev.towerSlots[0] },
          { ...prev.towerSlots[1] },
          { ...prev.towerSlots[2] },
        ];
        nextSlots[editor.towerIdx] = { x, y };
        return { ...prev, towerSlots: nextSlots };
      });
      playGeoBowSound(soundOn, 'build');
    } else if (editor.tool === 'prop') {
      const x = Math.max(24, Math.min(TRIO_ARENA_W - 24, rawX));
      const y = Math.max(40, Math.min(TRIO_ARENA_H - 20, rawY));
      const uid = `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      handleChangeDraft((prev) => ({
        ...prev,
        props: [
          ...prev.props,
          {
            uid,
            id: editor.propId,
            x,
            y,
            scale: editor.propScale,
            flipX: editor.propFlip,
          },
        ],
      }));
      playHudClickSound(soundOn, 'soft');
    }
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
  const savedSet = useMemo(() => new Set(savedStages), [savedStages]);

  return (
    <main
      className="fixed inset-0 flex h-[100dvh] w-full flex-col overflow-hidden text-[#2a221d] select-none transition-colors duration-300"
      style={{ backgroundColor: activeBackdrop }}
    >
      {/* Full-bleed Unified Playable Stage & Live Visual Stage Editor Canvas */}
      <div
        className={`relative flex flex-1 items-center justify-center overflow-hidden ${
          editing ? 'pt-[54px] pb-[106px]' : '[@media(max-height:460px)]:pt-[4px] [@media(max-height:460px)]:pb-[68px]'
        }`}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${TRIO_ARENA_W} ${TRIO_ARENA_H}`}
          preserveAspectRatio="xMidYMid meet"
          onClick={handleCanvasClick}
          data-testid="stage-canvas"
          className={`h-full w-full ${editing && editor.tool !== 'ground' ? 'cursor-crosshair' : 'cursor-pointer'}`}
          role="img"
          aria-label={`Màn ${editing && draft ? draft.stage : sim.stage}/${REAL_TOTAL_STAGES}: ${activeModular ? activeModular.biome.label : layout.stageCfg.name}`}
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
            />
          )}

          {/* Subtle range circle around currently selected tower (hidden while editing) */}
          {!editing && showRange ? (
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

          {/* Clean Start Marker & Waving Goal Flag (replaces heavy monster spawn gate & castle) */}
          {hasVisiblePath ? (
            <>
              <StartMarkerDot x={startPt.x} y={startPt.y} angleDeg={startAngleDeg} />
              <GoalFlagMarker
                x={endPt.x}
                y={endPt.y}
                elapsed={sim.elapsed}
                hitFlash={editing ? 0 : sim.castleFlash}
              />
            </>
          ) : null}

          {/* Clean stone tower pads seated inside clearings (skipped on maps with built-in mounds) */}
          {!editing && !layout.map.hidePads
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

          {/* Crisp selection ring framing selected tower pad (normal play mode) */}
          {!editing ? (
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
          ) : null}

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

            const uprightProps = activeModular
              ? activeModular.props.filter((p) => !p.isGroundDetail)
              : [];
            const propShadow = activeModular?.biome.shadowRgba ?? 'rgba(22, 26, 16, 0.34)';
            const liveTowers = editing && draft
              ? draft.towerSlots
              : sim.activeSlots;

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

                {!editing ? sorted.filter((e) => e.y < splitY).map(renderEnemy) : null}

                {/* The 3 Hand-Drawn Simple Flat-Vector SVG Towers (Archer, Bomb, Mage) */}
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
                      className={editing ? 'pointer-events-none' : 'cursor-pointer'}
                      opacity={editing ? '0.88' : '1'}
                      onClick={(e) => {
                        if (editing) return;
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

                {!editing ? sorted.filter((e) => e.y >= splitY).map(renderEnemy) : null}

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

          {/* Combat VFX hidden in Stage Editor mode so the canvas stays clean */}
          {!editing ? (
            <>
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
            </>
          ) : null}
          {/* Interactive SVG editor guides (control dots, numbered tower slots, red erase rings) */}
          {editing && draft ? (
            <StageEditorSvgGuides
              draft={draft}
              editor={editor}
              onRemoveProp={handleRemoveProp}
            />
          ) : null}
        </svg>

        {/* Friendly blank-stage guidance banner */}
        {editing && draft && draft.lowerCtrl.length === 0 && draft.props.length === 0 ? (
          <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 rounded-xl border-2 border-[#2a221d] bg-[#fffaf0]/92 px-3 py-1.5 text-center text-xs font-extrabold text-[#2a221d] shadow-[0_2px_0_#2a221d]">
            Màn trống — chọn Nền, rồi vẽ Lối đi, Sông và thêm Cây/Đồ bên dưới
          </div>
        ) : null}

        {!editing && !sim.hasPath ? (
          <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 rounded-xl border-2 border-[#2a221d] bg-[#fffaf0]/92 px-3 py-1.5 text-center text-xs font-extrabold text-[#2a221d] shadow-[0_2px_0_#2a221d]">
            Màn chưa có lối đi — bấm &quot;Sửa màn&quot; để tự thiết kế
          </div>
        ) : null}

        {/* Soft top edge readability gradient */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/38 to-transparent"
        />
      </div>

      {/* Top Bar: Stage Editor Toolbar OR Normal Play HUD */}
      {editing && draft ? (
        <StageEditorTopBar
          stage={draft.stage}
          savedCount={savedStages.length}
          savedNotice={savedNotice}
          dirty={dirty}
          onExit={handleExitEditor}
          onSwitchStage={handleEditorSwitchStage}
          onClearBlank={handleClearBlank}
          onSeedExisting={handleSeedExisting}
          onSave={handleSaveDraft}
          onExportDone={handleExportDone}
        />
      ) : (
        <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-wrap items-start justify-between gap-1.5 px-2 py-1.5 sm:items-center sm:gap-2 sm:px-5 sm:py-2.5">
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

        <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-end gap-1 sm:gap-1.5">
          {/* Live Player HP Badge (subtracts when enemies cross the Goal Flag; click to refill) */}
          <button
            type="button"
            onClick={() => {
              resetTrioHp(simRef.current);
              playHudClickSound(soundOn, 'soft');
              setTick((t) => t + 1);
            }}
            aria-label={`Máu cờ bảo vệ ${sim.playerHp} trên ${sim.maxPlayerHp}`}
            title={sim.playerHp < sim.maxPlayerHp ? 'Bấm để hồi đầy máu' : 'Máu cờ bảo vệ'}
            className={`inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border-2 border-[#2a221d] px-2.5 text-xs font-extrabold tabular-nums shadow-[0_2px_0_#2a221d] transition-transform whitespace-nowrap ${
              sim.castleFlash > 0.25
                ? 'scale-105 bg-[#ef4444] text-white'
                : sim.playerHp <= 5
                  ? 'bg-[#fee2e2] text-[#991b1b]'
                  : 'bg-[#fffaf0] text-[#2a221d]'
            }`}
          >
            <Heart
              className={`h-3.5 w-3.5 ${sim.castleFlash > 0.25 ? 'fill-white text-white' : 'fill-[#ef4444] text-[#ef4444]'}`}
              aria-hidden="true"
            />
            <span>{sim.playerHp}</span>
          </button>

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

          {/* Open Full-Color Sprite & Animation Drawing Studio */}
          <button
            type="button"
            onClick={() => {
              setStageMenuOpen(false);
              setSpriteStudioOpen(true);
              playHudClickSound(soundOn, 'soft');
            }}
            className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border-2 border-[#2a221d] bg-[#6ee7b7] px-2.5 text-xs font-extrabold text-[#14532d] shadow-[0_2px_0_#2a221d] hover:brightness-105 whitespace-nowrap shrink-0 sm:px-3"
          >
            <Paintbrush className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Vẽ ảnh</span>
            {drawnSpriteCount > 0 ? (
              <span className="rounded-md bg-[#14532d] px-1 py-0 text-[10px] font-black text-[#ecfdf5] tabular-nums">
                {drawnSpriteCount}
              </span>
            ) : null}
          </button>

          {/* Open Easy Visual Stage Editor */}
          <button
            type="button"
            onClick={handleOpenEditor}
            className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border-2 border-[#2a221d] bg-[#facc15] px-2.5 text-xs font-extrabold text-[#2a221d] shadow-[0_2px_0_#2a221d] hover:brightness-105 whitespace-nowrap shrink-0 sm:px-3"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sửa màn</span>
            {savedStages.length > 0 ? (
              <span className="rounded-md bg-[#2a221d] px-1 py-0 text-[10px] font-black text-[#fef08a] tabular-nums">
                {savedStages.length}
              </span>
            ) : null}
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
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#2a221d] bg-[#fffaf0] px-2.5 text-xs font-bold text-[#2a221d] shadow-[0_2px_0_#2a221d] whitespace-nowrap shrink-0 sm:px-3"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Bản đồ cũ</span>
          </button>
        </div>
      </header>
      )}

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

            <div className="space-y-2.5 overflow-y-auto pr-0.5">
              {CAMPAIGN_CHAPTERS.map((chap) => {
                const chapterStages = REAL_STAGES.slice(chap.startStage - 1, chap.endStage);
                return (
                  <section key={chap.id}>
                    <div className="mb-1 flex items-baseline justify-between gap-2 text-[11px] font-extrabold text-[#4b3d33]">
                      <span>{chap.index}. {chap.label}</span>
                      <span className="font-mono text-[10px] font-bold text-[#7c6a5c] tabular-nums">
                        Màn {chap.startStage}–{chap.endStage}
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-8">
                      {chapterStages.map((st) => {
                        const selected = st.stage === sim.stage;
                        const edited = savedSet.has(st.stage);
                        return (
                          <button
                            key={st.stage}
                            type="button"
                            onClick={() => handleSwitchStage(st.stage)}
                            aria-label={`Vào màn ${st.stage}: ${st.name}${edited ? ' (đã sửa)' : ''}`}
                            className={`relative flex h-9 cursor-pointer flex-col items-center justify-center rounded-lg border font-mono text-xs font-extrabold tabular-nums transition-colors ${
                              selected
                                ? 'border-[#2a221d] bg-[#2a221d] text-[#fef08a] shadow-xs'
                                : st.isBoss
                                  ? 'border-[#b91c1c] bg-[#fef08a] text-[#991b1b] hover:bg-[#fde047]'
                                  : 'border-[#d4c7b0] bg-[#f4ecde] text-[#2a221d] hover:border-[#2a221d] hover:bg-[#ede4d3]'
                            }`}
                          >
                            {edited ? (
                              <span
                                className="absolute top-1 right-1 h-2 w-2 rounded-full border border-[#2a221d] bg-[#22c55e]"
                                aria-hidden="true"
                              />
                            ) : null}
                            {st.isBoss ? (
                              <Crown className="h-2.5 w-2.5 leading-none text-[#b91c1c]" aria-hidden="true" />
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

      {/* Bottom Dock: Stage Editor 6-Tab Palette OR Normal Play Controls */}
      {editing && draft ? (
        <StageEditorToolDock
          draft={draft}
          editor={editor}
          onChangeEditor={(patch) => setEditor((prev) => ({ ...prev, ...patch }))}
          onChangeDraft={handleChangeDraft}
        />
      ) : (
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
      )}

      {/* Confirmation modal after exporting edited stages HTML */}
      {exportModal ? (
        <ExportDoneModal
          stageNumbers={exportModal.stageNumbers}
          fileName={EXPORT_FILE_NAME}
          onDownloadAgain={() => triggerHtmlDownload(exportModal.html, EXPORT_FILE_NAME)}
          onClose={() => setExportModal(null)}
        />
      ) : null}

      {/* Full-Color Character / Tower / Monster Drawing & Animation Studio */}
      {spriteStudioOpen ? (
        <SpriteDrawStudio
          onClose={() => setSpriteStudioOpen(false)}
          onSpritesChanged={() => setSpriteRev((r) => r + 1)}
        />
      ) : null}
    </main>
  );
}
