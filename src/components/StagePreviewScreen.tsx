import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  CopyPlus,
  FileCode2,
  FlipHorizontal2,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {
  GAME_ASSETS,
  PROP_CATALOG,
  PROP_META,
  type AssetPropId,
  type PropCategory,
} from '../game/assetManifest';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  TOTAL_STAGES,
  buildSmoothSvgPath,
  getStageByNumber,
} from '../game/chapterMapData';
import {
  getDefaultLayoutForStage,
  loadAllStageEdits,
  persistAllStageEdits,
  type EditableStageLayout,
  type StageEditsMap,
  type StageReportEntry,
} from '../game/stageEditsStore';
import { playHudClickSound } from '../hud/soundFx';
import { AiPlate, AiPlateButton } from './AiPlate';
import { ExportHtmlModal } from './ExportHtmlModal';

interface StagePreviewScreenProps {
  stage: number;
  onChangeStage: (nextStage: number) => void;
  onBackToMap: () => void;
}

type SelectedItem =
  | { kind: 'prop'; index: number }
  | { kind: 'slot'; index: number }
  | { kind: 'waypoint'; index: number }
  | null;

type DragTarget =
  | { kind: 'prop'; index: number }
  | { kind: 'slot'; index: number }
  | { kind: 'waypoint'; index: number }
  | null;

type PaletteTool = { kind: 'prop'; id: AssetPropId } | { kind: 'slot' } | null;

/**
 * Handcrafted non-snowy TD battlefield preview + interactive Stage Map Editor.
 * - Clean, readable cedar-timber spawn gate & velvety hand-painted dirt road.
 * - 24 external WebP decoration props ready to place, drag, flip, scale, and delete.
 * - Auto-saves per stage to localStorage so editing Stage 1 -> Stage 2 keeps every change.
 * - Exports clean standalone HTML + readable Vietnamese coordinate list of every edit.
 */
export function StagePreviewScreen({
  stage,
  onChangeStage,
  onBackToMap,
}: StagePreviewScreenProps) {
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const info = useMemo(() => getStageByNumber(stage), [stage]);

  // Persistent map of user-edited stages (Stage 1..50)
  const [editsMap, setEditsMap] = useState<StageEditsMap>(() => loadAllStageEdits());
  const [history, setHistory] = useState<EditableStageLayout[]>([]);
  const [editMode, setEditMode] = useState(false);
  const [paletteCat, setPaletteCat] = useState<'all' | PropCategory>('all');
  const [activeTool, setActiveTool] = useState<PaletteTool>(null);
  const [selected, setSelected] = useState<SelectedItem>(null);
  const [showExport, setShowExport] = useState(false);
  const draggingRef = useRef<DragTarget>(null);
  const dragSnapshotRef = useRef<EditableStageLayout | null>(null);

  // Resolve current stage layout (custom saved edit OR default procedural layout)
  const layout: EditableStageLayout = useMemo(() => {
    return editsMap[stage] ?? getDefaultLayoutForStage(info);
  }, [editsMap, stage, info]);

  const isStageModified = Boolean(editsMap[stage]);
  const modifiedCount = Object.keys(editsMap).length;

  const pathD = useMemo(() => buildSmoothSvgPath(layout.pathPoints), [layout.pathPoints]);
  const spawn = layout.pathPoints[0];
  const base = layout.pathPoints[layout.pathPoints.length - 1];

  // Clear local undo/selection when jumping to another stage (saved edits persist in editsMap!)
  useEffect(() => {
    setHistory([]);
    setSelected(null);
    setActiveTool(null);
  }, [stage]);

  const saveLayout = useCallback(
    (nextLayout: EditableStageLayout, pushUndo = true) => {
      if (pushUndo) {
        setHistory((h) => [...h.slice(-19), layout]);
      }
      const stamped: EditableStageLayout = {
        ...nextLayout,
        updatedAt: new Date().toISOString(),
      };
      setEditsMap((prev) => {
        const updated = { ...prev, [stage]: stamped };
        persistAllStageEdits(updated);
        return updated;
      });
    },
    [layout, stage],
  );

  const clientToArena = useCallback((clientX: number, clientY: number) => {
    const rect = arenaRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return null;
    const x = Math.round(Math.max(24, Math.min(ARENA_WIDTH - 24, ((clientX - rect.left) / rect.width) * ARENA_WIDTH)));
    const y = Math.round(Math.max(40, Math.min(ARENA_HEIGHT - 24, ((clientY - rect.top) / rect.height) * ARENA_HEIGHT)));
    return { x, y };
  }, []);

  const handleShiftStage = (delta: number) => {
    const next = Math.max(1, Math.min(TOTAL_STAGES, stage + delta));
    if (next === stage) return;
    playHudClickSound(true, 'soft');
    onChangeStage(next);
  };

  // Click empty ground to place currently selected palette prop or new tower pad
  const handleArenaClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!editMode || !activeTool) return;
    if ((e.target as HTMLElement).closest('button[data-editor-item="true"]')) return;
    const pt = clientToArena(e.clientX, e.clientY);
    if (!pt) return;

    playHudClickSound(true, 'soft');
    if (activeTool.kind === 'prop') {
      const nextProps = [...layout.props, { id: activeTool.id, x: pt.x, y: pt.y, scale: 1.0, flip: false }];
      saveLayout({ ...layout, props: nextProps });
      setSelected({ kind: 'prop', index: nextProps.length - 1 });
    } else if (activeTool.kind === 'slot') {
      const nextSlots = [...layout.towerSlots, pt];
      saveLayout({ ...layout, towerSlots: nextSlots });
      setSelected({ kind: 'slot', index: nextSlots.length - 1 });
    }
  };

  const startDrag = (e: React.PointerEvent, target: DragTarget) => {
    if (!editMode || !target) return;
    e.stopPropagation();
    setActiveTool(null);
    setSelected(target);
    draggingRef.current = target;
    dragSnapshotRef.current = layout;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleDragMove = (e: React.PointerEvent) => {
    const target = draggingRef.current;
    if (!target || !editMode) return;
    const pt = clientToArena(e.clientX, e.clientY);
    if (!pt) return;

    setEditsMap((prev) => {
      const curr = prev[stage] ?? getDefaultLayoutForStage(info);
      let updated: EditableStageLayout = curr;
      if (target.kind === 'prop') {
        const props = curr.props.map((p, i) => (i === target.index ? { ...p, x: pt.x, y: pt.y } : p));
        updated = { ...curr, props, updatedAt: new Date().toISOString() };
      } else if (target.kind === 'slot') {
        const towerSlots = curr.towerSlots.map((s, i) => (i === target.index ? pt : s));
        updated = { ...curr, towerSlots, updatedAt: new Date().toISOString() };
      } else if (target.kind === 'waypoint') {
        const pathPoints = curr.pathPoints.map((w, i) => (i === target.index ? pt : w));
        updated = { ...curr, pathPoints, updatedAt: new Date().toISOString() };
      }
      return { ...prev, [stage]: updated };
    });
  };

  const endDrag = (e: React.PointerEvent) => {
    if (!draggingRef.current) return;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if capture already released
    }
    if (dragSnapshotRef.current) {
      setHistory((h) => [...h.slice(-19), dragSnapshotRef.current!]);
      dragSnapshotRef.current = null;
    }
    draggingRef.current = null;
    setEditsMap((latest) => {
      persistAllStageEdits(latest);
      return latest;
    });
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    playHudClickSound(true, 'soft');
    const prevLayout = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setSelected(null);
    setEditsMap((prev) => {
      const updated = { ...prev, [stage]: prevLayout };
      persistAllStageEdits(updated);
      return updated;
    });
  };

  const handleResetStage = () => {
    playHudClickSound(true, 'soft');
    setHistory([]);
    setSelected(null);
    setEditsMap((prev) => {
      const updated = { ...prev };
      delete updated[stage];
      persistAllStageEdits(updated);
      return updated;
    });
  };

  // Selected item manipulation actions
  const mutateSelectedProp = (fn: (prop: EditableStageLayout['props'][number]) => EditableStageLayout['props'][number]) => {
    if (selected?.kind !== 'prop') return;
    const nextProps = layout.props.map((p, i) => (i === selected.index ? fn(p) : p));
    saveLayout({ ...layout, props: nextProps });
  };

  const duplicateSelectedProp = () => {
    if (selected?.kind !== 'prop') return;
    const orig = layout.props[selected.index];
    if (!orig) return;
    const copy = {
      ...orig,
      x: Math.min(ARENA_WIDTH - 48, orig.x + 42),
      y: Math.min(ARENA_HEIGHT - 36, orig.y + 18),
    };
    const nextProps = [...layout.props, copy];
    saveLayout({ ...layout, props: nextProps });
    setSelected({ kind: 'prop', index: nextProps.length - 1 });
  };

  const deleteSelected = () => {
    if (!selected) return;
    playHudClickSound(true, 'soft');
    if (selected.kind === 'prop') {
      saveLayout({ ...layout, props: layout.props.filter((_, i) => i !== selected.index) });
      setSelected(null);
    } else if (selected.kind === 'slot' && layout.towerSlots.length > 1) {
      saveLayout({ ...layout, towerSlots: layout.towerSlots.filter((_, i) => i !== selected.index) });
      setSelected(null);
    }
  };

  const filteredCatalog = useMemo(() => {
    if (paletteCat === 'all') return PROP_CATALOG;
    return PROP_CATALOG.filter((item) => item.category === paletteCat);
  }, [paletteCat]);

  const currentReportEntry: StageReportEntry = useMemo(
    () => ({ stage, zoneName: info.zoneName, layout, isModified: isStageModified }),
    [stage, info.zoneName, layout, isStageModified],
  );

  const allModifiedEntries: StageReportEntry[] = useMemo(() => {
    return Object.entries(editsMap)
      .map(([k, val]) => {
        const sNum = Number(k);
        const sInfo = getStageByNumber(sNum);
        return { stage: sNum, zoneName: sInfo.zoneName, layout: val, isModified: true };
      })
      .sort((a, b) => a.stage - b.stage);
  }, [editsMap]);

  const selectedProp = selected?.kind === 'prop' ? layout.props[selected.index] : null;

  return (
    <main
      className="fixed inset-0 flex h-[100dvh] max-h-[100dvh] w-full flex-col overflow-hidden bg-[#4e9946] select-none"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {/* Meadow clearing base */}
      <img
        src={GAME_ASSETS.bg.arenaMeadow}
        alt="Sân đấu đồng cỏ không tuyết"
        draggable={false}
        decoding="async"
        referrerPolicy="no-referrer"
        style={{ filter: info.arenaToneFilter }}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-[filter] duration-300"
      />

      {/* Compact Top Bar with Editor & HTML Export Triggers */}
      <header
        className="relative z-30 flex h-[40px] shrink-0 items-center justify-between gap-1.5 px-2 sm:h-[46px] sm:px-4"
        style={{
          background:
            'linear-gradient(to bottom, rgba(16, 36, 58, 0.78) 0%, rgba(16, 36, 58, 0.16) 85%, rgba(16, 36, 58, 0) 100%)',
        }}
      >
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
          className="min-h-[28px] gap-1 px-2 sm:min-h-[34px] sm:gap-2 sm:px-3.5"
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

          <div className="flex items-center gap-1 text-[10.5px] sm:text-xs">
            <span className="font-extrabold text-amber-300 whitespace-nowrap">
              Màn {info.stage}/{TOTAL_STAGES}
            </span>
            {isStageModified ? (
              <span
                className="rounded px-1 text-[9px] font-bold text-emerald-950"
                style={{ backgroundColor: '#86efac' }}
              >
                Đã sửa
              </span>
            ) : null}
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

        <div className="flex shrink-0 items-center gap-1.5">
          <AiPlateButton
            variant={editMode ? 'green' : 'navy'}
            onClick={() => {
              playHudClickSound(true, 'soft');
              setEditMode((v) => !v);
              setActiveTool(null);
              setSelected(null);
            }}
            className="min-h-[28px] px-2.5 text-[10.5px] sm:min-h-[34px] sm:px-3.5 sm:text-xs"
          >
            <Pencil className="h-3 w-3" aria-hidden="true" />
            <span>{editMode ? 'Xong' : 'Sửa màn'}</span>
          </AiPlateButton>

          <AiPlateButton
            variant="red"
            onClick={() => {
              playHudClickSound(true, 'soft');
              setShowExport(true);
            }}
            className="min-h-[28px] px-2.5 text-[10.5px] sm:min-h-[34px] sm:px-3.5 sm:text-xs"
          >
            <FileCode2 className="h-3 w-3" aria-hidden="true" />
            <span className="hidden sm:inline">Xuất HTML</span>
            <span className="sm:hidden">HTML</span>
            {modifiedCount > 0 ? <span className="font-mono">({modifiedCount})</span> : null}
          </AiPlateButton>
        </div>
      </header>

      {/* Main Battlefield Stage — strictly fits BOTH height & width inside 100dvh */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-1 py-0.5">
        {/* Compact Floating Selection Controls in Editor Mode */}
        {editMode && selected ? (
          <div
            className="absolute top-1.5 left-1/2 z-[1050] flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/40 px-2.5 py-1 text-[10.5px] font-bold text-white shadow-lg"
            style={{ backgroundColor: 'rgba(15, 32, 48, 0.94)' }}
          >
            {selected.kind === 'prop' && selectedProp ? (
              <>
                <span className="max-w-[92px] truncate text-amber-300">
                  {PROP_META[selectedProp.id]?.label}
                </span>
                <span className="hidden font-mono text-[10px] text-white/70 sm:inline">
                  ({Math.round(selectedProp.x)},{Math.round(selectedProp.y)})
                </span>
                <button
                  type="button"
                  onClick={() => mutateSelectedProp((p) => ({ ...p, flip: !p.flip }))}
                  title="Lật ngang"
                  className="cursor-pointer rounded bg-white/15 p-1 hover:bg-white/25"
                >
                  <FlipHorizontal2 className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    mutateSelectedProp((p) => ({ ...p, scale: Math.max(0.55, Number((p.scale - 0.1).toFixed(2))) }))
                  }
                  title="Thu nhỏ"
                  className="cursor-pointer rounded bg-white/15 p-1 hover:bg-white/25"
                >
                  <Minus className="h-3 w-3" />
                </button>
                <span className="font-mono text-[10px]">{selectedProp.scale.toFixed(1)}×</span>
                <button
                  type="button"
                  onClick={() =>
                    mutateSelectedProp((p) => ({ ...p, scale: Math.min(1.8, Number((p.scale + 0.1).toFixed(2))) }))
                  }
                  title="Phóng to"
                  className="cursor-pointer rounded bg-white/15 p-1 hover:bg-white/25"
                >
                  <Plus className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={duplicateSelectedProp}
                  title="Nhân bản"
                  className="cursor-pointer rounded bg-white/15 p-1 hover:bg-white/25"
                >
                  <CopyPlus className="h-3 w-3" />
                </button>
              </>
            ) : (
              <span className="text-amber-300">
                {selected.kind === 'slot' ? `Ô tháp #${selected.index + 1}` : `Điểm đường #${selected.index + 1}`}
              </span>
            )}
            {selected.kind !== 'waypoint' ? (
              <button
                type="button"
                onClick={deleteSelected}
                title="Xóa"
                className="cursor-pointer rounded bg-red-600 p-1 hover:bg-red-500"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setSelected(null)}
              title="Bỏ chọn"
              className="cursor-pointer rounded bg-white/10 p-1 hover:bg-white/20"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ) : null}

        <div
          ref={arenaRef}
          onClick={handleArenaClick}
          className={`relative ${editMode && activeTool ? 'cursor-crosshair' : ''}`}
          style={{
            aspectRatio: `${ARENA_WIDTH} / ${ARENA_HEIGHT}`,
            maxHeight: '100%',
            maxWidth: '100%',
            height: '100%',
            width: 'auto',
          }}
        >
          {/* SVG Layer: Velvety smooth hand-painted country dirt road (zero polka dots, zero harsh stripes!) */}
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

            {/* Wide soft mossy turf shoulder blending path naturally into the meadow */}
            <path
              d={pathD}
              fill="none"
              stroke="#4f7e2d"
              strokeWidth="78"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.34"
            />

            {/* Soft earth berm shadow */}
            <path
              d={pathD}
              fill="none"
              stroke="#4b5a22"
              strokeWidth="67"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.35"
              transform="translate(0 2)"
            />

            {/* Warm muted sepia hand-inked border */}
            <path
              d={pathD}
              fill="none"
              stroke="#8c6d42"
              strokeWidth="60"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Silky smooth warm golden-tan dirt texture fill */}
            <path
              d={pathD}
              fill="none"
              stroke="url(#smoothDirtRoad)"
              strokeWidth="55"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Gentle sunlit cream bevel along inner center lane */}
            <path
              d={pathD}
              fill="none"
              stroke="#f9ecc8"
              strokeWidth="30"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.24"
            />

            {/* Subtle worn inner wheel-track warmth */}
            <path
              d={pathD}
              fill="none"
              stroke="#b78e52"
              strokeWidth="6"
              strokeDasharray="24 22"
              strokeLinecap="round"
              opacity="0.22"
            />
          </svg>

          {/* Depth-sorted decoration props (interactive drag in Edit Mode) */}
          <div className="absolute inset-0">
            {layout.props.map((prop, idx) => {
              const meta = PROP_META[prop.id] ?? PROP_CATALOG[0];
              const widthPct = ((meta.w * prop.scale) / ARENA_WIDTH) * 100;
              const leftPct = (prop.x / ARENA_WIDTH) * 100;
              const bottomPct = ((ARENA_HEIGHT - prop.y) / ARENA_HEIGHT) * 100;
              const isSelected = editMode && selected?.kind === 'prop' && selected.index === idx;

              return (
                <button
                  key={`${stage}-prop-${idx}-${prop.id}`}
                  type="button"
                  data-editor-item="true"
                  disabled={!editMode}
                  onPointerDown={(e) => startDrag(e, { kind: 'prop', index: idx })}
                  onPointerMove={handleDragMove}
                  onPointerUp={endDrag}
                  onPointerCancel={endDrag}
                  onClick={(e) => {
                    if (!editMode) return;
                    e.stopPropagation();
                    setSelected({ kind: 'prop', index: idx });
                  }}
                  aria-label={`${meta.label} tại (${Math.round(prop.x)}, ${Math.round(prop.y)})`}
                  className={`absolute flex -translate-x-1/2 flex-col items-center p-0 ${
                    editMode ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none'
                  } ${isSelected ? 'rounded-lg ring-2 ring-amber-300' : ''}`}
                  style={{
                    left: `${leftPct}%`,
                    bottom: `${bottomPct}%`,
                    width: `${widthPct}%`,
                    zIndex: isSelected ? 980 : Math.round(prop.y),
                    touchAction: 'none',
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
                </button>
              );
            })}
          </div>

          {/* Interactive '+' Tower Foundation Plots */}
          {layout.towerSlots.map((slot, idx) => {
            const leftPct = (slot.x / ARENA_WIDTH) * 100;
            const topPct = (slot.y / ARENA_HEIGHT) * 100;
            const isSelected = selected?.kind === 'slot' && selected.index === idx;

            return (
              <button
                key={`${stage}-slot-${idx}`}
                type="button"
                data-editor-item="true"
                onPointerDown={(e) => editMode && startDrag(e, { kind: 'slot', index: idx })}
                onPointerMove={handleDragMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                onClick={(e) => {
                  e.stopPropagation();
                  playHudClickSound(true, isSelected ? 'soft' : 'shield');
                  setSelected(isSelected ? null : { kind: 'slot', index: idx });
                }}
                aria-label={`Ô đặt tháp số ${idx + 1}`}
                className={`group absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center transition-transform duration-150 ${
                  editMode ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer hover:scale-108 active:scale-95'
                } ${isSelected ? 'scale-110' : ''}`}
                style={{
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                  width: '7.2%',
                  minWidth: '28px',
                  maxWidth: '72px',
                  zIndex: Math.round(slot.y) + 8,
                  touchAction: 'none',
                }}
              >
                {isSelected ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-1 rounded-full border-2 border-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.85)]"
                  />
                ) : null}
                <img
                  src={GAME_ASSETS.arena.towerPad}
                  alt={`Ô đặt tháp #${idx + 1}`}
                  draggable={false}
                  decoding="async"
                  className="h-auto w-full select-none drop-shadow-[0_2px_3px_rgba(20,42,14,0.28)]"
                />
              </button>
            );
          })}

          {/* Editable Road Waypoints (visible strictly while in Edit Mode) */}
          {editMode
            ? layout.pathPoints.map((pt, idx) => {
                const isEnd = idx === 0 || idx === layout.pathPoints.length - 1;
                const isSel = selected?.kind === 'waypoint' && selected.index === idx;
                return (
                  <button
                    key={`${stage}-wp-${idx}`}
                    type="button"
                    data-editor-item="true"
                    onPointerDown={(e) => startDrag(e, { kind: 'waypoint', index: idx })}
                    onPointerMove={handleDragMove}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    aria-label={`Điểm đường #${idx + 1}`}
                    className={`absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-2 border-white shadow-md active:cursor-grabbing ${
                      isSel ? 'scale-125 bg-amber-400' : isEnd ? 'bg-red-600' : 'bg-sky-500'
                    }`}
                    style={{
                      left: `${(pt.x / ARENA_WIDTH) * 100}%`,
                      top: `${(pt.y / ARENA_HEIGHT) * 100}%`,
                      zIndex: 1005,
                      touchAction: 'none',
                    }}
                  />
                );
              })
            : null}

          {/* Clean, Iconic, Super-Readable Timber Spawn Gate */}
          <div
            className="pointer-events-none absolute flex -translate-x-[50%] -translate-y-[74%] flex-col items-center"
            style={{
              left: `${(spawn.x / ARENA_WIDTH) * 100}%`,
              top: `${(spawn.y / ARENA_HEIGHT) * 100}%`,
              width: '8.6%',
              minWidth: '40px',
              maxWidth: '86px',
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
              className={`rounded-full border border-white/75 px-1.5 py-[1px] text-[8px] font-bold text-white whitespace-nowrap shadow sm:px-2 sm:text-[10px] ${
                editMode ? 'mt-2.5' : 'mt-0.5'
              }`}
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
              width: '10.6%',
              minWidth: '48px',
              maxWidth: '108px',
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
              className={`rounded-full border border-white/75 px-1.5 py-[1px] text-[8px] font-bold text-white whitespace-nowrap shadow sm:px-2 sm:text-[10px] ${
                editMode ? 'mt-2.5' : 'mt-0.5'
              }`}
              style={{ backgroundColor: 'rgba(28, 56, 102, 0.96)' }}
            >
              Thành
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Dock: Slim Caption in Play Preview OR Full 24-Prop Editor Palette in Edit Mode */}
      {editMode ? (
        <footer
          className="relative z-30 flex h-[78px] shrink-0 flex-col gap-1 border-t border-white/25 px-2 py-1 sm:h-[88px] sm:px-3"
          style={{ backgroundColor: 'rgba(15, 31, 46, 0.96)' }}
        >
          {/* Category Tabs + Undo/Reset */}
          <div className="flex shrink-0 items-center justify-between gap-2 text-[10px] sm:text-[11px]">
            <div className="flex items-center gap-1 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
              {(
                [
                  ['all', 'Tất cả (24)'],
                  ['nature', 'Cây & hoa'],
                  ['village', 'Làng & trại'],
                  ['stone', 'Đá & nước'],
                ] as const
              ).map(([cat, label]) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setPaletteCat(cat)}
                  className={`shrink-0 cursor-pointer rounded px-2 py-0.5 font-bold ${
                    paletteCat === cat ? 'bg-amber-400 text-slate-950' : 'text-white hover:brightness-125'
                  }`}
                  style={paletteCat === cat ? undefined : { backgroundColor: 'rgba(255, 255, 255, 0.14)' }}
                >
                  {label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setActiveTool(activeTool?.kind === 'slot' ? null : { kind: 'slot' })}
                className={`shrink-0 cursor-pointer rounded px-2 py-0.5 font-bold ${
                  activeTool?.kind === 'slot'
                    ? 'bg-emerald-400 text-slate-950'
                    : 'text-emerald-200 hover:brightness-125'
                }`}
                style={activeTool?.kind === 'slot' ? undefined : { backgroundColor: 'rgba(255, 255, 255, 0.14)' }}
              >
                + Ô đặt tháp
              </button>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                disabled={history.length === 0}
                onClick={handleUndo}
                className="inline-flex cursor-pointer items-center gap-1 rounded px-2 py-0.5 font-bold text-white hover:brightness-125 disabled:opacity-35"
                style={{ backgroundColor: 'rgba(255, 255, 255, 0.16)' }}
              >
                <Undo2 className="h-3 w-3" />
                <span className="hidden sm:inline">Hoàn tác</span>
              </button>
              <button
                type="button"
                onClick={handleResetStage}
                className="inline-flex cursor-pointer items-center gap-1 rounded bg-red-600 px-2 py-0.5 font-bold text-white hover:bg-red-500"
              >
                <RotateCcw className="h-3 w-3" />
                <span className="hidden sm:inline">Đặt lại</span>
              </button>
            </div>
          </div>

          {/* Horizontal Scrollable 24-Prop Asset Strip */}
          <div
            className="flex min-h-0 flex-1 items-center gap-1.5 overflow-x-auto pb-0.5"
            style={{ scrollbarWidth: 'none' }}
          >
            {filteredCatalog.map((item) => {
              const isArmed = activeTool?.kind === 'prop' && activeTool.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    playHudClickSound(true, 'soft');
                    setSelected(null);
                    setActiveTool(isArmed ? null : { kind: 'prop', id: item.id });
                  }}
                  title={item.label}
                  className={`flex h-11 min-w-[64px] shrink-0 cursor-pointer flex-col items-center justify-center rounded-lg border px-1.5 transition-transform active:scale-95 sm:h-12 sm:min-w-[74px] sm:px-2 ${
                    isArmed
                      ? 'border-amber-300 ring-1 ring-amber-300'
                      : 'border-white/20 hover:brightness-125'
                  }`}
                  style={{
                    backgroundColor: isArmed
                      ? 'rgba(251, 191, 36, 0.28)'
                      : 'rgba(255, 255, 255, 0.10)',
                  }}
                >
                  <img
                    src={GAME_ASSETS.props[item.id]}
                    alt={item.label}
                    draggable={false}
                    className="h-6 w-6 object-contain sm:h-7 sm:w-7"
                  />
                  <span className="whitespace-nowrap text-[8.5px] font-semibold text-white/95 sm:text-[9.5px]">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </footer>
      ) : (
        <footer className="relative z-30 flex h-[30px] shrink-0 items-center justify-center px-3 sm:h-[34px]">
          <AiPlate
            variant="navy"
            className="max-w-[94vw] px-4 py-0.5 text-[10px] font-bold sm:px-5 sm:py-1 sm:text-xs"
          >
            <span className="truncate text-center">
              {selected?.kind === 'slot'
                ? `Đã chọn ô #${selected.index + 1} · Bấm "Sửa màn" để di chuyển hoặc thêm vật trang trí`
                : `${layout.towerSlots.length} ô đặt tháp · ${layout.props.length} vật trang trí · Màn ${info.stage}`}
            </span>
          </AiPlate>
        </footer>
      )}

      {/* HTML Report Exporter Modal */}
      {showExport ? (
        <ExportHtmlModal
          currentEntry={currentReportEntry}
          allModifiedEntries={allModifiedEntries}
          onClose={() => setShowExport(false)}
        />
      ) : null}
    </main>
  );
}
