import {
  ChevronDown,
  ChevronUp,
  Code2,
  Download,
  Grid3x3,
  Hammer,
  Moon,
  Pause,
  Pickaxe,
  RotateCcw,
  Sun,
  Sunrise,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ANIM_OPTIONS,
  ASSET_MAP,
  ASSETS_BY_CATEGORY,
  CATEGORY_TABS,
  FEATURED_FOUR,
  FEATURED_NPC_ALT,
  getToolDisplayName,
  getToolMaterialNote,
  isNpcId,
  isToolId,
  NPC_GROUP_LABELS,
  TOOL_TIERS,
  type AnimState,
  type AssetId,
  type CatalogCategory,
  type ToolTier,
} from '../game/catalog';
import type { BuildTool, LightingPreset, ViewMode } from '../game/worldLogic';
import { AssetIcon } from './AssetIcons';
import { TerraEmblem } from './BlockIcons';

interface HudOverlayProps {
  mode: ViewMode;
  tool: BuildTool;
  category: CatalogCategory;
  selectedAsset: AssetId;
  toolTier: ToolTier;
  animState: AnimState;
  npcLineupPage: 0 | 1;
  lighting: LightingPreset;
  explode: number;
  wireframe: boolean;
  blockCount: number;
  muted: boolean;
  dockOpen: boolean;
  onModeChange: (mode: ViewMode) => void;
  onToolChange: (tool: BuildTool) => void;
  onCategoryChange: (cat: CatalogCategory) => void;
  onSelectAsset: (id: AssetId) => void;
  onPickLineupAsset: (id: AssetId) => void;
  onToolTierChange: (tier: ToolTier) => void;
  onAnimStateChange: (state: AnimState) => void;
  onNpcLineupPageChange: (page: 0 | 1) => void;
  onLightingChange: (preset: LightingPreset) => void;
  onExplodeChange: (value: number) => void;
  onWireframeToggle: () => void;
  onResetCamera: () => void;
  onToggleDock: () => void;
  onToggleMute: () => void;
  onOpenHtml: () => void;
  onDownloadHtml: () => void;
  onPause: () => void;
}

const LIGHTING_OPTIONS: ReadonlyArray<{
  id: LightingPreset;
  label: string;
  Icon: typeof Sun;
}> = [
  { id: 'day', label: 'Sáng', Icon: Sun },
  { id: 'sunset', label: 'Chiều', Icon: Sunrise },
  { id: 'night', label: 'Đêm', Icon: Moon },
];

export function HudOverlay({
  mode,
  tool,
  category,
  selectedAsset,
  toolTier,
  animState,
  npcLineupPage,
  lighting,
  explode,
  wireframe,
  blockCount,
  muted,
  dockOpen,
  onModeChange,
  onToolChange,
  onCategoryChange,
  onSelectAsset,
  onPickLineupAsset,
  onToolTierChange,
  onAnimStateChange,
  onNpcLineupPageChange,
  onLightingChange,
  onExplodeChange,
  onWireframeToggle,
  onResetCamera,
  onToggleDock,
  onToggleMute,
  onOpenHtml,
  onDownloadHtml,
  onPause,
}: HudOverlayProps) {
  const activeAsset = ASSET_MAP[selectedAsset];
  const categoryLabel =
    CATEGORY_TABS.find((c) => c.id === category)?.label ?? 'Mẫu';
  const featuredList =
    category === 'npc' && npcLineupPage === 1
      ? FEATURED_NPC_ALT
      : FEATURED_FOUR[category];
  const hotbarAssets = ASSETS_BY_CATEGORY[category];
  const getAssetLabel = (id: AssetId) =>
    isToolId(id) ? getToolDisplayName(id, toolTier) : ASSET_MAP[id].name;
  const activeTitle = getAssetLabel(selectedAsset);
  const activeMaterialNote = isToolId(selectedAsset)
    ? getToolMaterialNote(selectedAsset, toolTier)
    : activeAsset.materialNote;
  const featuredSummary = featuredList
    .map((id) => (isToolId(id) ? getToolDisplayName(id, toolTier) : ASSET_MAP[id].shortName))
    .join(' · ');
  const inspectingNpc = mode === 'inspect' && isNpcId(selectedAsset);

  return (
    <div className="fixed inset-0 z-10 pointer-events-none">
      {/* Top-left compact identity & live readout with matching warm-timber backing */}
      <div className="fixed top-[max(0.75rem,env(safe-area-inset-top))] left-3 sm:top-5 sm:left-6 flex items-center gap-2 sm:gap-2.5 max-w-[49vw] sm:max-w-[56vw] rounded-xl bg-[#161b18]/88 border border-[#f2e8d2]/18 shadow-[0_8px_22px_rgba(0,0,0,0.28)] px-2.5 py-1.5 sm:px-3.5 sm:py-2">
        <TerraEmblem className="w-6 h-6 sm:w-8 sm:h-8 shrink-0" />
        <div className="min-w-0">
          <div className="flex items-baseline gap-1.5 sm:gap-2">
            <span className="font-display font-bold text-xs sm:text-base tracking-tight text-[#faf4e6] whitespace-nowrap truncate">
              {mode === 'world'
                ? 'TerraBlock 1.0'
                : mode === 'lineup'
                  ? `${categoryLabel} mẫu`
                  : activeTitle}
            </span>
            {mode === 'world' ? (
              <span
                data-testid="block-count"
                className="text-[11px] sm:text-xs font-medium text-[#e6a83a] tabular-nums whitespace-nowrap"
              >
                {blockCount} khối
              </span>
            ) : mode === 'lineup' ? (
              <span className="hidden sm:inline text-xs font-medium text-[#e6a83a] whitespace-nowrap truncate">
                {featuredSummary}
              </span>
            ) : activeAsset.group ? (
              <span className="hidden sm:inline text-xs font-medium text-[#e6a83a] whitespace-nowrap">
                {NPC_GROUP_LABELS[activeAsset.group]}
              </span>
            ) : activeAsset.key ? (
              <span className="hidden sm:inline text-xs text-[#c7bfa9] whitespace-nowrap">
                Phím {activeAsset.key}
              </span>
            ) : null}
          </div>
          <p className="hidden sm:block text-[11px] text-[#cfc7b4] truncate leading-tight mt-0.5">
            {mode === 'world'
              ? `${activeTitle} · ${activeMaterialNote}`
              : mode === 'lineup'
                ? 'Mô hình 3D vát cạnh PBR mượt mà — nhấn từng mẫu để soi cận cảnh'
                : `${activeMaterialNote}`}
          </p>
        </div>
      </div>

      {/* Top-right compact utility square icon buttons */}
      <div className="fixed top-[max(0.75rem,env(safe-area-inset-top))] right-3 sm:top-5 sm:right-6 flex items-center gap-1 sm:gap-2 pointer-events-auto">
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenHtml();
          }}
          aria-label="Xem mã HTML"
          title="Xem mã HTML độc lập"
          className="h-9 sm:h-10 px-2 sm:px-3 rounded-lg bg-[#161b18]/90 border border-[#f2e8d2]/18 text-[#f6f0e2] hover:bg-[#222924] transition-colors flex items-center gap-1.5 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
        >
          <Code2 className="w-4 h-4 text-[#e6a83a]" />
          <span className="hidden sm:inline">File .html</span>
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onDownloadHtml();
          }}
          aria-label="Tải xuống file HTML"
          title="Tải xuống terrablock-demo.html"
          className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-[#161b18]/90 border border-[#f2e8d2]/18 text-[#f6f0e2] hover:bg-[#222924] transition-colors flex items-center justify-center cursor-pointer shrink-0"
        >
          <Download className="w-4 h-4" />
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onResetCamera();
          }}
          aria-label="Đặt lại góc nhìn"
          title="Đặt lại góc nhìn"
          className="hidden sm:flex w-10 h-10 rounded-lg bg-[#161b18]/90 border border-[#f2e8d2]/18 text-[#f6f0e2] hover:bg-[#222924] transition-colors items-center justify-center cursor-pointer shrink-0"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          title={muted ? 'Bật âm thanh (M)' : 'Tắt âm thanh (M)'}
          className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-[#161b18]/90 border border-[#f2e8d2]/18 text-[#f6f0e2] hover:bg-[#222924] transition-colors flex items-center justify-center cursor-pointer shrink-0"
        >
          {muted ? (
            <VolumeX className="w-4 h-4 text-[#b8b09c]" />
          ) : (
            <Volume2 className="w-4 h-4" />
          )}
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onPause();
          }}
          aria-label="Tạm dừng"
          title="Tạm dừng (P)"
          className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-[#161b18]/90 border border-[#f2e8d2]/18 text-[#f6f0e2] hover:bg-[#222924] transition-colors flex items-center justify-center cursor-pointer shrink-0"
        >
          <Pause className="w-4 h-4" />
        </button>
      </div>

      {/* Unified Collapsible Bottom Control Dock (Zero Side-Panel Clutter) */}
      <div
        data-testid="bottom-dock"
        className={`fixed bottom-[max(0.5rem,env(safe-area-inset-bottom))] sm:bottom-5 left-1/2 -translate-x-1/2 w-max max-w-[96vw] flex flex-col items-center pointer-events-none transition-transform duration-200 ease-out ${
          dockOpen ? 'translate-y-0' : 'translate-y-[calc(100%-30px)]'
        }`}
      >
        {mode === 'lineup' && dockOpen && (
          <div className="pointer-events-auto mb-1.5 sm:mb-2 flex flex-col sm:flex-row items-center gap-1.5 max-w-[94vw]">
            <div
              role="group"
              aria-label="So sánh 4 mẫu nổi bật"
              className="grid grid-cols-4 gap-1 sm:gap-2 w-full sm:w-[660px]"
            >
              {featuredList.map((id, idx) => {
                const item = ASSET_MAP[id];
                const fullName = getAssetLabel(id);
                const active = selectedAsset === id;
                return (
                  <button
                    key={id}
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onPickLineupAsset(id);
                    }}
                    className={`px-1.5 py-1.5 sm:px-3 sm:py-2 rounded-lg border text-center transition-colors cursor-pointer flex items-center justify-center gap-1 min-w-0 ${
                      active
                        ? 'bg-[#263026]/95 border-[#e6a83a] text-[#faf4e6]'
                        : 'bg-[#161b18]/90 border-[#f2e8d2]/18 text-[#e7dfc9] hover:bg-[#222924]'
                    }`}
                  >
                    <span className="hidden sm:inline text-[11px] font-mono text-[#e6a83a] tabular-nums">
                      {idx + 1}.
                    </span>
                    <span className="text-[11px] sm:text-[13px] font-semibold whitespace-nowrap truncate">
                      <span className="sm:hidden">{item.shortName}</span>
                      <span className="hidden sm:inline">{fullName}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            {category === 'npc' && (
              <div
                role="group"
                aria-label="Chuyển đội hình nhân vật"
                className="flex items-center p-0.5 rounded-lg bg-[#161b18]/92 border border-[#f2e8d2]/18 shrink-0"
              >
                {([0, 1] as const).map((pg) => (
                  <button
                    key={pg}
                    type="button"
                    tabIndex={-1}
                    aria-pressed={npcLineupPage === pg}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onNpcLineupPageChange(pg);
                    }}
                    className={`px-2 py-1 sm:py-1.5 rounded-md text-[10px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      npcLineupPage === pg
                        ? 'bg-[#e6a83a] text-[#171b16]'
                        : 'text-[#d8d0be] hover:text-[#faf4e6]'
                    }`}
                  >
                    {pg === 0 ? 'Đội 1' : 'Đội 2'}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleDock();
          }}
          aria-label={dockOpen ? 'Ẩn thanh công cụ' : 'Hiện thanh công cụ'}
          aria-expanded={dockOpen}
          className="pointer-events-auto h-7 px-3 rounded-t-lg bg-[#161b18]/92 border border-b-0 border-[#f2e8d2]/18 text-[#d8d0be] hover:text-[#faf4e6] text-[11px] font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap"
        >
          {dockOpen ? (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>Ẩn thanh</span>
            </>
          ) : (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>Hiện thanh</span>
            </>
          )}
        </button>

        <div className="pointer-events-auto rounded-xl bg-[#161b18]/92 border border-[#f2e8d2]/18 shadow-[0_12px_32px_rgba(0,0,0,0.42)] px-2 py-1.5 sm:px-3.5 sm:py-2.5 flex flex-col gap-1 sm:gap-2 max-w-[96vw] overflow-hidden">
          {/* Row 1: Mode, contextual tools, and lighting presets */}
          <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-3 text-[11px] sm:text-xs">
            {/* Mode segmented switch */}
            <div
              role="group"
              aria-label="Chế độ xem"
              className="order-1 flex items-center p-0.5 rounded-lg bg-[#0e1210]/85 border border-[#f2e8d2]/12"
            >
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onModeChange('world');
                }}
                aria-pressed={mode === 'world'}
                className={`px-2 sm:px-3 py-1 sm:py-1.5 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  mode === 'world'
                    ? 'bg-[#e6a83a] text-[#171b16] font-semibold'
                    : 'text-[#d8d0be] hover:text-[#faf4e6]'
                }`}
              >
                Thế giới
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onModeChange('lineup');
                }}
                aria-pressed={mode === 'lineup'}
                className={`px-2 sm:px-3 py-1 sm:py-1.5 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  mode === 'lineup'
                    ? 'bg-[#e6a83a] text-[#171b16] font-semibold'
                    : 'text-[#d8d0be] hover:text-[#faf4e6]'
                }`}
              >
                4 mẫu
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onModeChange('inspect');
                }}
                aria-pressed={mode === 'inspect'}
                className={`px-2 sm:px-3 py-1 sm:py-1.5 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  mode === 'inspect'
                    ? 'bg-[#e6a83a] text-[#171b16] font-semibold'
                    : 'text-[#d8d0be] hover:text-[#faf4e6]'
                }`}
              >
                Soi 3D
              </button>
            </div>

            <span className="hidden sm:block sm:order-2 w-px h-5 bg-[#f2e8d2]/14" aria-hidden="true" />

            {/* Contextual controls */}
            {mode === 'world' ? (
              <div className="order-3 flex items-center gap-2">
                <div
                  role="group"
                  aria-label="Công cụ xây dựng"
                  className="flex items-center p-0.5 rounded-lg bg-[#0e1210]/85 border border-[#f2e8d2]/12"
                >
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onToolChange('place');
                    }}
                    aria-pressed={tool === 'place'}
                    className={`px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-md font-medium transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                      tool === 'place'
                        ? 'bg-[#3e6b35] text-[#f6f2e8]'
                        : 'text-[#d8d0be] hover:text-[#faf4e6]'
                    }`}
                  >
                    <Hammer className="w-3.5 h-3.5" />
                    <span>{category === 'npc' ? 'Thả' : 'Đặt'}</span>
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onToolChange('break');
                    }}
                    aria-pressed={tool === 'break'}
                    className={`px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-md font-medium transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                      tool === 'break'
                        ? 'bg-[#943e31] text-[#f6f2e8]'
                        : 'text-[#d8d0be] hover:text-[#faf4e6]'
                    }`}
                  >
                    <Pickaxe className="w-3.5 h-3.5" />
                    <span>{category === 'npc' ? 'Gỡ' : 'Phá'}</span>
                  </button>
                </div>
                {category === 'npc' && (
                  <span className="hidden md:inline text-[11px] text-[#cfc7b4] whitespace-nowrap">
                    Chạm mặt khối để thả nhân vật
                  </span>
                )}
              </div>
            ) : mode === 'lineup' ? (
              <span className="hidden sm:inline sm:order-3 text-xs text-[#cfc7b4] whitespace-nowrap px-1">
                Nhấn mẫu trên kệ để soi gần
              </span>
            ) : (
              <div className="order-3 flex flex-wrap items-center justify-center gap-1 sm:gap-2.5">
                {inspectingNpc && (
                  <div
                    role="group"
                    aria-label="Hoạt ảnh nhân vật"
                    className="flex items-center p-0.5 rounded-lg bg-[#0e1210]/85 border border-[#f2e8d2]/12"
                  >
                    {ANIM_OPTIONS.map((opt) => {
                      const active = animState === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          tabIndex={-1}
                          aria-pressed={active}
                          onClick={(e) => {
                            e.currentTarget.blur();
                            onAnimStateChange(opt.id);
                          }}
                          className={`px-1.5 sm:px-2.5 py-1 sm:py-1.5 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-[#3e6b35] text-[#f6f2e8] font-semibold'
                              : 'text-[#d8d0be] hover:text-[#faf4e6]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                <label className="flex items-center gap-1 sm:gap-2 text-[#dfd7c5] font-medium whitespace-nowrap">
                  <span>Tách lớp</span>
                  <input
                    type="range"
                    aria-label="Tách lớp khối"
                    min={0}
                    max={100}
                    value={Math.round(explode * 100)}
                    onChange={(e) => onExplodeChange(Number(e.target.value) / 100)}
                    className="terra-slider w-12 sm:w-24"
                  />
                  <span className="hidden sm:inline w-7 text-right tabular-nums text-[10px] sm:text-[11px] text-[#c7bfa9]">
                    {Math.round(explode * 100)}%
                  </span>
                </label>

                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onWireframeToggle();
                  }}
                  aria-pressed={wireframe}
                  className={`px-1.5 sm:px-2.5 py-1 sm:py-1.5 rounded-md border font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    wireframe
                      ? 'bg-[#2e3a32] border-[#e6a83a]/70 text-[#f8e7be]'
                      : 'bg-[#0e1210]/85 border-[#f2e8d2]/12 text-[#d8d0be] hover:text-[#faf4e6]'
                  }`}
                >
                  <Grid3x3 className="w-3.5 h-3.5" />
                  <span>Lưới</span>
                </button>
              </div>
            )}

            <span className="hidden sm:block sm:order-4 w-px h-5 bg-[#f2e8d2]/14" aria-hidden="true" />

            {/* Lighting preset switch */}
            <div
              role="group"
              aria-label="Ánh sáng"
              className="order-2 sm:order-5 flex items-center p-0.5 rounded-lg bg-[#0e1210]/85 border border-[#f2e8d2]/12"
            >
              {LIGHTING_OPTIONS.map(({ id, label, Icon }) => {
                const active = lighting === id;
                return (
                  <button
                    key={id}
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onLightingChange(id);
                    }}
                    aria-pressed={active}
                    className={`px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-md font-medium transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#2b332d] text-[#f8e7be]'
                        : 'text-[#c2baa7] hover:text-[#faf4e6]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="hidden md:inline">{label}</span>
                    <span className="sr-only md:hidden">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 2: Compact 4-category tab bar */}
          <div className="flex items-center justify-center">
            <div
              role="tablist"
              aria-label="Danh mục 3D"
              className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[#0e1210]/85 border border-[#f2e8d2]/12"
            >
              {CATEGORY_TABS.map((tab) => {
                const active = category === tab.id;
                const count =
                  tab.id === 'tool' ? TOOL_TIERS.length * 4 : ASSETS_BY_CATEGORY[tab.id].length;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    tabIndex={-1}
                    aria-selected={active}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onCategoryChange(tab.id);
                    }}
                    className={`px-2 sm:px-3.5 py-1 rounded-md text-[11px] sm:text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1 ${
                      active
                        ? 'bg-[#2b352c] text-[#f8e7be] border border-[#e6a83a]/60'
                        : 'text-[#c9c1ae] hover:text-[#faf4e6] border border-transparent'
                    }`}
                  >
                    <span className="sm:hidden">{tab.shortLabel}</span>
                    <span className="hidden sm:inline">{tab.label}</span>
                    <span className="text-[10px] opacity-70 tabular-nums">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional 5-tier material selector when browsing Tools */}
          {category === 'tool' && (
            <div className="flex items-center justify-center">
              <div
                role="group"
                aria-label="Chất liệu công cụ"
                className="flex items-center gap-0.5 sm:gap-1 p-0.5 rounded-lg bg-[#0e1210]/85 border border-[#f2e8d2]/12 max-w-[90vw] overflow-x-auto terra-scroll-x"
              >
                {TOOL_TIERS.map((tier) => {
                  const active = toolTier === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      tabIndex={-1}
                      aria-pressed={active}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onToolTierChange(tier.id);
                      }}
                      className={`px-2 sm:px-2.5 py-1 rounded-md text-[10px] sm:text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                        active
                          ? 'bg-[#2c3329] text-[#faf4e6] border border-[#e6a83a]'
                          : 'text-[#cfc7b4] hover:text-[#faf4e6] border border-transparent'
                      }`}
                    >
                      <span
                        className={`w-2.5 h-2.5 rounded-full border border-black/40 shrink-0 ${tier.swatchClass}`}
                        aria-hidden="true"
                      />
                      <span className="sm:hidden">{tier.shortLabel}</span>
                      <span className="hidden sm:inline">{tier.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Row 3: Touch-swipeable tactile survival hotbar */}
          <div
            role="group"
            aria-label={`Thanh chọn ${categoryLabel.toLowerCase()}`}
            className="terra-scroll-x flex items-center gap-1.5 overflow-x-auto max-w-[90vw] sm:max-w-[88vw] xl:max-w-[980px] py-0.5 px-0.5 mx-auto"
          >
            {hotbarAssets.map((asset) => {
              const active = asset.id === selectedAsset;
              const label = getAssetLabel(asset.id);
              return (
                <button
                  key={asset.id}
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectAsset(asset.id);
                  }}
                  aria-label={
                    asset.key
                      ? `Chọn ${label} (phím ${asset.key})`
                      : `Chọn ${label}`
                  }
                  aria-pressed={active}
                  title={asset.key ? `${label} [${asset.key}]` : label}
                  className={`relative shrink-0 w-[48px] h-[54px] sm:w-[58px] sm:h-[62px] rounded-lg flex flex-col items-center justify-center transition-[transform,background-color,border-color] duration-150 cursor-pointer ${
                    active
                      ? 'bg-[#2c3329] border-2 border-[#e6a83a] -translate-y-0.5 shadow-[0_4px_12px_rgba(230,168,58,0.28)]'
                      : 'bg-[#0e1210]/80 border border-[#f2e8d2]/14 hover:bg-[#1e2420] hover:border-[#f2e8d2]/28'
                  }`}
                >
                  {asset.key && (
                    <span className="hidden sm:block absolute top-0.5 left-1 text-[9px] font-mono tabular-nums text-[#c4bca8]/85 leading-none">
                      {asset.key}
                    </span>
                  )}
                  <AssetIcon
                    id={asset.id}
                    toolTier={toolTier}
                    className="w-6 h-6 sm:w-8 sm:h-8 pointer-events-none"
                  />
                  <span
                    className={`block text-[9px] sm:text-[10px] leading-none font-medium mt-1 truncate max-w-[44px] sm:max-w-[52px] ${
                      active ? 'text-[#faf4e6]' : 'text-[#cfc7b4]'
                    }`}
                  >
                    {asset.shortName}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
