import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Eraser,
  FlipHorizontal2,
  MapPin,
  Paintbrush,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Trees,
  Undo2,
  Waves,
  X,
} from 'lucide-react';
import { GAME_ASSETS, PROP_CATALOG, type AssetPropId } from '../game/assetManifest';
import type { Point2D } from '../game/chapterMapData';
import type { CustomStageData } from '../game/customStageStore';
import { BIOME_PALETTES, type ModularBiomeId } from '../game/modularMapGen';
import { REAL_TOTAL_STAGES } from '../game/realCampaignData';

export type EditorToolId = 'ground' | 'road' | 'stream' | 'tower' | 'prop' | 'erase';
export type EditorRoadLane = 'lower' | 'upper';

export interface StageEditorState {
  tool: EditorToolId;
  lane: EditorRoadLane;
  towerIdx: 0 | 1 | 2;
  propId: AssetPropId;
  propScale: number;
  propFlip: boolean;
}

const INK = '#2a221d';
const TOWER_LABELS = ['1. Cung', '2. Bom', '3. Phép'] as const;

const BIOME_ORDER: readonly ModularBiomeId[] = [
  'meadow',
  'blossom',
  'autumn',
  'desert',
  'snow',
  'swamp',
  'volcanic',
];

const BIOME_SHORT: Record<ModularBiomeId, string> = {
  meadow: 'Cỏ xanh',
  blossom: 'Anh đào',
  autumn: 'Mùa thu',
  desert: 'Sa mạc',
  snow: 'Tuyết',
  swamp: 'Đầm lầy',
  volcanic: 'Núi lửa',
};

const SCALE_PRESETS: ReadonlyArray<{ label: string; value: number }> = [
  { label: 'Nhỏ', value: 0.78 },
  { label: 'Vừa', value: 1 },
  { label: 'Lớn', value: 1.28 },
];

const TABS: ReadonlyArray<{ id: EditorToolId; label: string; icon: typeof Paintbrush }> = [
  { id: 'ground', label: 'Nền', icon: Paintbrush },
  { id: 'road', label: 'Lối đi', icon: MapPin },
  { id: 'stream', label: 'Sông', icon: Waves },
  { id: 'tower', label: 'Tháp', icon: Sparkles },
  { id: 'prop', label: 'Cây/Đồ', icon: Trees },
  { id: 'erase', label: 'Xoá', icon: Eraser },
];

interface StageEditorTopBarProps {
  stage: number;
  savedCount: number;
  savedNotice: string | null;
  dirty: boolean;
  onExit: () => void;
  onSwitchStage: (nextStage: number) => void;
  onClearBlank: () => void;
  onSeedExisting: () => void;
  onSave: () => void;
  onExportDone: () => void;
}

export function StageEditorTopBar({
  stage,
  savedCount,
  savedNotice,
  dirty,
  onExit,
  onSwitchStage,
  onClearBlank,
  onSeedExisting,
  onSave,
  onExportDone,
}: StageEditorTopBarProps) {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-wrap items-center justify-between gap-1.5 px-2 py-2 sm:px-4">
      <div className="pointer-events-auto flex items-center gap-1.5">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border-2 border-[#2a221d] bg-[#fffaf0] px-2.5 text-xs font-extrabold text-[#2a221d] shadow-[0_2px_0_#2a221d] hover:bg-[#f4ecde] whitespace-nowrap"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Chơi thử</span>
        </button>

        <div className="flex h-9 items-center overflow-hidden rounded-xl border-2 border-[#2a221d] bg-[#fffaf0] text-[#2a221d] shadow-[0_2px_0_#2a221d]">
          <button
            type="button"
            onClick={() => onSwitchStage(stage - 1)}
            disabled={stage <= 1}
            aria-label="Sửa màn trước"
            className="inline-flex h-full w-7 cursor-pointer items-center justify-center hover:bg-[#ede4d3] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="px-2 text-xs font-extrabold tabular-nums whitespace-nowrap">
            Sửa màn {stage}/{REAL_TOTAL_STAGES}
          </span>
          <button
            type="button"
            onClick={() => onSwitchStage(stage + 1)}
            disabled={stage >= REAL_TOTAL_STAGES}
            aria-label="Sửa màn tiếp"
            className="inline-flex h-full w-7 cursor-pointer items-center justify-center hover:bg-[#ede4d3] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
        {savedNotice ? (
          <span className="inline-flex h-9 items-center gap-1 rounded-xl border-2 border-[#2a221d] bg-[#dcfce7] px-2.5 text-xs font-extrabold text-[#166534] shadow-[0_2px_0_#2a221d]">
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{savedNotice}</span>
          </span>
        ) : null}

        <button
          type="button"
          onClick={onClearBlank}
          className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border-2 border-[#2a221d] bg-[#fffaf0] px-2.5 text-xs font-bold text-[#2a221d] shadow-[0_2px_0_#2a221d] hover:bg-[#fee2e2] whitespace-nowrap"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Làm trống</span>
        </button>

        <button
          type="button"
          onClick={onSeedExisting}
          className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border-2 border-[#2a221d] bg-[#fffaf0] px-2.5 text-xs font-bold text-[#2a221d] shadow-[0_2px_0_#2a221d] hover:bg-[#fef3c7] whitespace-nowrap"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Lấy mẫu cũ</span>
        </button>

        <button
          type="button"
          onClick={onSave}
          className={`inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border-2 border-[#2a221d] px-3 text-xs font-extrabold shadow-[0_2px_0_#2a221d] whitespace-nowrap ${
            dirty
              ? 'bg-[#facc15] text-[#2a221d] hover:brightness-105'
              : 'bg-[#fef9c3] text-[#2a221d] hover:bg-[#fef08a]'
          }`}
        >
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Lưu màn</span>
        </button>

        <button
          type="button"
          onClick={onExportDone}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#2a221d] bg-[#22c55e] px-3 text-xs font-extrabold text-[#142a1a] shadow-[0_2px_0_#2a221d] hover:brightness-105 whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Hoàn thành ({savedCount} màn)</span>
        </button>
      </div>
    </header>
  );
}

interface StageEditorToolDockProps {
  draft: CustomStageData;
  editor: StageEditorState;
  onChangeEditor: (patch: Partial<StageEditorState>) => void;
  onChangeDraft: (updater: (prev: CustomStageData) => CustomStageData) => void;
}

export function StageEditorToolDock({
  draft,
  editor,
  onChangeEditor,
  onChangeDraft,
}: StageEditorToolDockProps) {
  const activeLanePts = editor.lane === 'lower' ? draft.lowerCtrl : draft.upperCtrl;

  const undoRoad = () => {
    onChangeDraft((prev) => ({
      ...prev,
      lowerCtrl: editor.lane === 'lower' ? prev.lowerCtrl.slice(0, -1) : prev.lowerCtrl,
      upperCtrl: editor.lane === 'upper' ? prev.upperCtrl.slice(0, -1) : prev.upperCtrl,
    }));
  };

  const clearRoad = () => {
    onChangeDraft((prev) => ({
      ...prev,
      lowerCtrl: editor.lane === 'lower' ? [] : prev.lowerCtrl,
      upperCtrl: editor.lane === 'upper' ? [] : prev.upperCtrl,
    }));
  };

  const undoStream = () => {
    onChangeDraft((prev) => ({ ...prev, streamCtrl: prev.streamCtrl.slice(0, -1) }));
  };

  const clearStream = () => {
    onChangeDraft((prev) => ({ ...prev, streamCtrl: [] }));
  };

  return (
    <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-2 pb-2">
      <div className="pointer-events-auto flex w-full max-w-[920px] flex-col gap-1.5 rounded-2xl border-2 border-[#2a221d] bg-[#fffaf0]/95 p-1.5 shadow-[0_3px_0_#2a221d] sm:p-2">
        {/* Contextual sub-controls row */}
        <div className="flex min-h-[40px] items-center justify-center gap-1.5 overflow-x-auto px-0.5 pb-0.5">
          {editor.tool === 'ground' ? (
            <div className="flex items-center gap-1.5">
              <div className="flex items-center gap-1">
                {BIOME_ORDER.map((id) => {
                  const p = BIOME_PALETTES[id];
                  const active = draft.biomeId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChangeDraft((prev) => ({ ...prev, biomeId: id }))}
                      className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border-2 px-2 text-[11px] font-extrabold whitespace-nowrap ${
                        active
                          ? 'border-[#2a221d] bg-[#2a221d] text-[#fef08a]'
                          : 'border-[#cbbda7] bg-[#f4ecde] text-[#2a221d] hover:border-[#2a221d]'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-[#2a221d]"
                        style={{ backgroundColor: p.backdropHex }}
                        aria-hidden="true"
                      />
                      <span>{BIOME_SHORT[id]}</span>
                    </button>
                  );
                })}
              </div>
              <span className="h-5 w-px bg-[#d4c7b0]" aria-hidden="true" />
              <div className="flex items-center gap-1 rounded-lg bg-[#ede4d3] p-0.5">
                {(['dirt', 'stone'] as const).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => onChangeDraft((prev) => ({ ...prev, roadKind: kind }))}
                    className={`cursor-pointer rounded-md px-2 py-1 text-[11px] font-extrabold whitespace-nowrap ${
                      draft.roadKind === kind ? 'bg-[#2a221d] text-white' : 'text-[#5b4c42]'
                    }`}
                  >
                    {kind === 'dirt' ? 'Đường đất' : 'Đường đá'}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1 rounded-lg bg-[#ede4d3] p-0.5">
                {(['water', 'lava'] as const).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => onChangeDraft((prev) => ({ ...prev, streamKind: kind }))}
                    className={`cursor-pointer rounded-md px-2 py-1 text-[11px] font-extrabold whitespace-nowrap ${
                      draft.streamKind === kind ? 'bg-[#2a221d] text-white' : 'text-[#5b4c42]'
                    }`}
                  >
                    {kind === 'water' ? 'Nước' : 'Dung nham'}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {editor.tool === 'road' ? (
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <div className="flex items-center gap-1 rounded-lg bg-[#ede4d3] p-0.5">
                {(['lower', 'upper'] as const).map((lane) => (
                  <button
                    key={lane}
                    type="button"
                    onClick={() => onChangeEditor({ lane })}
                    className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-extrabold whitespace-nowrap ${
                      editor.lane === lane ? 'bg-[#2a221d] text-white' : 'text-[#5b4c42]'
                    }`}
                  >
                    {lane === 'lower' ? 'Đường chính' : 'Đường phụ'}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={undoRoad}
                disabled={activeLanePts.length === 0}
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#2a221d] bg-[#f4ecde] px-2.5 text-[11px] font-bold disabled:opacity-35 whitespace-nowrap"
              >
                <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hoàn tác</span>
              </button>
              <button
                type="button"
                onClick={clearRoad}
                disabled={activeLanePts.length === 0}
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#2a221d] bg-[#fee2e2] px-2.5 text-[11px] font-bold text-[#991b1b] disabled:opacity-35 whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Xoá đường</span>
              </button>
              <span className="text-[11px] font-semibold text-[#6c5b50] whitespace-nowrap">
                Chạm bản đồ để chấm điểm ({activeLanePts.length} điểm) — Cờ tự đặt ở cuối đường
              </span>
            </div>
          ) : null}

          {editor.tool === 'stream' ? (
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <div className="flex items-center gap-1 rounded-lg bg-[#ede4d3] p-0.5">
                {(['water', 'lava'] as const).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => onChangeDraft((prev) => ({ ...prev, streamKind: kind }))}
                    className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-extrabold whitespace-nowrap ${
                      draft.streamKind === kind ? 'bg-[#2a221d] text-white' : 'text-[#5b4c42]'
                    }`}
                  >
                    {kind === 'water' ? 'Sông nước' : 'Dung nham'}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={undoStream}
                disabled={draft.streamCtrl.length === 0}
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#2a221d] bg-[#f4ecde] px-2.5 text-[11px] font-bold disabled:opacity-35 whitespace-nowrap"
              >
                <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hoàn tác</span>
              </button>
              <button
                type="button"
                onClick={clearStream}
                disabled={draft.streamCtrl.length === 0}
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#2a221d] bg-[#fee2e2] px-2.5 text-[11px] font-bold text-[#991b1b] disabled:opacity-35 whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Xoá sông</span>
              </button>
              <span className="text-[11px] font-semibold text-[#6c5b50] whitespace-nowrap">
                Chạm để vẽ sông ({draft.streamCtrl.length} điểm) — Cầu tự bắc qua đường
              </span>
            </div>
          ) : null}

          {editor.tool === 'tower' ? (
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {([0, 1, 2] as const).map((idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onChangeEditor({ towerIdx: idx })}
                  className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border-2 px-3 text-xs font-extrabold whitespace-nowrap ${
                    editor.towerIdx === idx
                      ? 'border-[#2a221d] bg-[#2a221d] text-[#fef08a]'
                      : 'border-[#cbbda7] bg-[#f4ecde] text-[#2a221d]'
                  }`}
                >
                  {TOWER_LABELS[idx]}
                </button>
              ))}
              <span className="text-[11px] font-semibold text-[#6c5b50] whitespace-nowrap">
                Chọn tháp rồi chạm lên bản đồ để dời vị trí
              </span>
            </div>
          ) : null}

          {editor.tool === 'prop' ? (
            <div className="flex w-full items-center gap-1.5">
              <div className="flex flex-1 items-center gap-1 overflow-x-auto pb-0.5">
                {PROP_CATALOG.map((item) => {
                  const active = editor.propId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onChangeEditor({ propId: item.id })}
                      title={item.label}
                      aria-label={item.label}
                      className={`flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border-2 p-1 transition-transform active:scale-95 ${
                        active
                          ? 'border-[#2a221d] bg-[#fef08a] shadow-[0_2px_0_#2a221d]'
                          : 'border-[#d4c7b0] bg-[#f4ecde] hover:border-[#2a221d]'
                      }`}
                    >
                      <img
                        src={GAME_ASSETS.props[item.id]}
                        alt={item.label}
                        className="h-full w-full object-contain pointer-events-none"
                      />
                    </button>
                  );
                })}
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <div className="flex items-center gap-0.5 rounded-lg bg-[#ede4d3] p-0.5">
                  {SCALE_PRESETS.map((sc) => (
                    <button
                      key={sc.label}
                      type="button"
                      onClick={() => onChangeEditor({ propScale: sc.value })}
                      className={`cursor-pointer rounded-md px-2 py-1 text-[10.5px] font-extrabold whitespace-nowrap ${
                        Math.abs(editor.propScale - sc.value) < 0.05
                          ? 'bg-[#2a221d] text-white'
                          : 'text-[#5b4c42]'
                      }`}
                    >
                      {sc.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => onChangeEditor({ propFlip: !editor.propFlip })}
                  aria-label="Lật ngang"
                  aria-pressed={editor.propFlip}
                  className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#2a221d] ${
                    editor.propFlip ? 'bg-[#2a221d] text-[#fef08a]' : 'bg-[#f4ecde] text-[#2a221d]'
                  }`}
                >
                  <FlipHorizontal2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : null}

          {editor.tool === 'erase' ? (
            <div className="flex items-center gap-2 text-xs font-bold text-[#991b1b]">
              <Eraser className="h-4 w-4" aria-hidden="true" />
              <span>Chạm vào vòng đỏ quanh cây / đồ vật trên bản đồ để xoá ({draft.props.length} món)</span>
            </div>
          ) : null}
        </div>

        {/* 6 Main Tool Tabs */}
        <div role="tablist" aria-label="Công cụ sửa màn" className="grid grid-cols-6 gap-1">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = editor.tool === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeEditor({ tool: id })}
                className={`flex h-9 cursor-pointer items-center justify-center gap-1 rounded-xl border-2 text-[11px] font-extrabold transition-colors whitespace-nowrap sm:text-xs ${
                  active
                    ? 'border-[#2a221d] bg-[#2a221d] text-[#fef08a]'
                    : 'border-[#d4c7b0] bg-[#ede4d3] text-[#2a221d] hover:border-[#2a221d]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </footer>
  );
}

interface StageEditorSvgGuidesProps {
  draft: CustomStageData;
  editor: StageEditorState;
  onRemoveProp: (uid: string) => void;
}

export function StageEditorSvgGuides({
  draft,
  editor,
  onRemoveProp,
}: StageEditorSvgGuidesProps) {
  const showLaneGuides = editor.tool === 'road';
  const showStreamGuides = editor.tool === 'stream';
  const showEraseRings = editor.tool === 'erase';

  const renderControlDots = (pts: readonly Point2D[], fill: string, prefix: string) => (
    <g pointerEvents="none">
      {pts.length > 1 ? (
        <polyline
          points={pts.map((p) => `${p.x},${p.y}`).join(' ')}
          fill="none"
          stroke={fill}
          strokeWidth="2.4"
          strokeDasharray="6 6"
          opacity="0.85"
        />
      ) : null}
      {pts.map((p, idx) => (
        <g key={`${prefix}-${idx}`} transform={`translate(${p.x}, ${p.y})`}>
          <circle cx="0" cy="0" r="10" fill={fill} stroke={INK} strokeWidth="2.2" />
          <text
            x="0"
            y="4"
            textAnchor="middle"
            fontSize="10"
            fontWeight="900"
            fill={INK}
          >
            {idx + 1}
          </text>
        </g>
      ))}
    </g>
  );

  return (
    <g>
      {showLaneGuides ? (
        <>
          {renderControlDots(draft.lowerCtrl, '#fef08a', 'low')}
          {renderControlDots(draft.upperCtrl, '#fde68a', 'up')}
        </>
      ) : null}

      {showStreamGuides
        ? renderControlDots(
            draft.streamCtrl,
            draft.streamKind === 'lava' ? '#fb923c' : '#7dd3fc',
            'str',
          )
        : null}

      {/* Clear numbered tower slot guides in editor mode */}
      {draft.towerSlots.map((slot, idx) => {
        const selected = editor.tool === 'tower' && editor.towerIdx === idx;
        return (
          <g
            key={`ed-tower-${idx}`}
            transform={`translate(${slot.x}, ${slot.y})`}
            pointerEvents="none"
          >
            <ellipse
              cx="0"
              cy="40"
              rx="48"
              ry="19"
              fill={selected ? 'rgba(254, 240, 138, 0.32)' : 'rgba(255, 250, 240, 0.14)'}
              stroke={selected ? '#fef08a' : '#fffdf5'}
              strokeWidth={selected ? '3.5' : '2.2'}
              strokeDasharray="7 5"
            />
            <circle cx="0" cy="-76" r="12" fill={selected ? '#facc15' : '#fffaf0'} stroke={INK} strokeWidth="2.2" />
            <text x="0" y="-72" textAnchor="middle" fontSize="12" fontWeight="900" fill={INK}>
              {idx + 1}
            </text>
          </g>
        );
      })}

      {/* Clickable red erase rings over every placed prop when Erase tool is active */}
      {showEraseRings
        ? draft.props.map((p) => (
            <g
              key={`del-${p.uid}`}
              transform={`translate(${p.x}, ${p.y - 16})`}
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onRemoveProp(p.uid);
              }}
            >
              <circle
                cx="0"
                cy="0"
                r="24"
                fill="rgba(239, 68, 68, 0.24)"
                stroke="#ef4444"
                strokeWidth="3"
                strokeDasharray="5 4"
              />
              <circle cx="16" cy="-16" r="10" fill="#ef4444" stroke={INK} strokeWidth="2" />
              <text x="16" y="-12" textAnchor="middle" fontSize="12" fontWeight="900" fill="#fff">
                ×
              </text>
            </g>
          ))
        : null}
    </g>
  );
}

interface ExportDoneModalProps {
  stageNumbers: readonly number[];
  fileName: string;
  onDownloadAgain: () => void;
  onClose: () => void;
}

export function ExportDoneModal({
  stageNumbers,
  fileName,
  onDownloadAgain,
  onClose,
}: ExportDoneModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Đã xuất file thiết kế màn chơi"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border-2 border-[#2a221d] bg-[#fffaf0] p-5 text-[#2a221d] shadow-[0_6px_0_#2a221d]"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-extrabold leading-tight">
              Đã hoàn thành {stageNumbers.length} màn!
            </h2>
            <p className="mt-1 text-xs font-semibold text-[#6c5b50]">
              File HTML đã sẵn sàng để bạn gửi lại.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng thông báo xuất file"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border-2 border-[#2a221d] bg-[#ede4d3]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-3 rounded-xl border border-[#d4c7b0] bg-[#f4ecde] p-3 text-xs">
          <div className="font-bold text-[#2a221d]">Tên file: {fileName}</div>
          <div className="mt-1 font-semibold text-[#5b4c42]">
            {stageNumbers.length > 0
              ? `Các màn đã sửa: ${stageNumbers.join(', ')}`
              : 'Bạn chưa lưu màn nào — hãy bấm "Lưu màn" trước nhé.'}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onDownloadAgain}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#2a221d] bg-[#22c55e] px-3 text-xs font-extrabold text-[#142a1a] shadow-[0_2px_0_#2a221d]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tải lại file HTML</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 cursor-pointer items-center rounded-xl border-2 border-[#2a221d] bg-[#ede4d3] px-3 text-xs font-extrabold text-[#2a221d]"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
