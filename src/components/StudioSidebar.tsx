import { useState } from 'react';
import {
  Check,
  Download,
  Eye,
  EyeOff,
  FileCode2,
  Film,
  Layers,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  BackdropMode,
  LayerKey,
  PaletteId,
  SidebarTab,
  StudioConfig,
} from '../character/types';
import { ART_SECRETS, LAYER_DEFINITIONS, PALETTE_LIST } from '../character/palettes';

interface StudioSidebarProps {
  config: StudioConfig;
  activeTab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  onUpdateConfig: (patch: Partial<StudioConfig>) => void;
  onToggleLayer: (key: LayerKey) => void;
  onReset: () => void;
  onExportSvg: () => void;
  onExportPng: () => Promise<void>;
  onExportSpriteSheet: () => Promise<void>;
  exporting: string | null;
  exportMessage: string | null;
}

const BACKDROP_OPTIONS: { id: BackdropMode; label: string }[] = [
  { id: 'td-stage', label: 'Sân TD' },
  { id: 'parchment', label: 'Giấy sáng' },
  { id: 'checker', label: 'Trong suốt' },
  { id: 'night', label: 'Đêm mực' },
];

export function StudioSidebar({
  config,
  activeTab,
  onTabChange,
  onUpdateConfig,
  onToggleLayer,
  onReset,
  onExportSvg,
  onExportPng,
  onExportSpriteSheet,
  exporting,
  exportMessage,
}: StudioSidebarProps) {
  const [selectedLayerKey, setSelectedLayerKey] = useState<LayerKey>('highlights');

  const activeLayerInfo =
    LAYER_DEFINITIONS.find((item) => item.step === config.buildStep) ??
    LAYER_DEFINITIONS[LAYER_DEFINITIONS.length - 1];
  const inspectedLayer =
    LAYER_DEFINITIONS.find((item) => item.key === selectedLayerKey) ?? activeLayerInfo;

  return (
    <aside className="flex h-full w-full flex-col border-t border-stone-200 bg-white lg:w-[390px] lg:shrink-0 lg:border-t-0 lg:border-l">
      {/* Segmented Inspector Tabs */}
      <div
        role="tablist"
        aria-label="Bảng điều khiển xưởng nhân vật"
        className="flex shrink-0 items-center gap-1 border-b border-stone-200 bg-stone-50/70 p-2"
      >
        {(
          [
            { id: 'layers', label: 'Cấu tạo' },
            { id: 'customize', label: 'Tùy biến' },
            { id: 'guide', label: 'Giải thích' },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onTabChange(tab.id)}
              className={`flex min-h-[40px] flex-1 items-center justify-center rounded-md px-3 text-sm font-semibold whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-white text-stone-900 shadow-xs ring-1 ring-stone-200'
                  : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Scrollable Inspector Body */}
      <div className="studio-scroll flex-1 overflow-y-auto px-5 py-5">
        {activeTab === 'layers' && (
          <div className="flex flex-col gap-6">
            {/* Step-by-step Build Progression Slider */}
            <section aria-labelledby="build-step-heading" className="flex flex-col gap-3">
              <div className="flex items-baseline justify-between gap-2">
                <h2 id="build-step-heading" className="text-sm font-semibold text-stone-900">
                  Tiến trình vẽ từng bước
                </h2>
                <span className="font-mono text-xs font-medium text-red-700 tabular-nums">
                  Bước {config.buildStep}/7
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={7}
                step={1}
                aria-label="Chọn bước hoàn thiện nhân vật từ 1 đến 7"
                value={config.buildStep}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  onUpdateConfig({ buildStep: next });
                  const def = LAYER_DEFINITIONS.find((d) => d.step === next);
                  if (def) setSelectedLayerKey(def.key);
                }}
                className="studio-slider w-full"
              />
              <div className="flex justify-between font-mono text-[11px] text-stone-500 tabular-nums">
                <span>1</span>
                <span>2</span>
                <span>3</span>
                <span>4</span>
                <span>5</span>
                <span>6</span>
                <span>7</span>
              </div>
              <div className="rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-3">
                <p className="text-xs font-semibold text-stone-900">
                  {inspectedLayer.step}. {inspectedLayer.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-stone-600">{inspectedLayer.tip}</p>
              </div>
            </section>

            {/* Layer Toggle List */}
            <section aria-labelledby="layer-list-heading" className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <h2 id="layer-list-heading" className="text-sm font-semibold text-stone-900">
                  Bật tắt từng lớp hình
                </h2>
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ exploded: !config.exploded })}
                  className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    config.exploded
                      ? 'border-red-700 bg-red-700 text-white'
                      : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  {config.exploded ? 'Gộp lớp lại' : 'Tách lớp ngang'}
                </button>
              </div>

              <div className="divide-y divide-stone-100 rounded-lg border border-stone-200">
                {LAYER_DEFINITIONS.map((layer) => {
                  const enabled = config.layers[layer.key] && layer.step <= config.buildStep;
                  const lockedByStep = layer.step > config.buildStep;
                  const isSelected = selectedLayerKey === layer.key;
                  return (
                    <div
                      key={layer.key}
                      className={`flex items-center justify-between gap-2 px-3 py-2.5 transition-colors ${
                        isSelected ? 'bg-stone-50' : 'bg-white'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedLayerKey(layer.key)}
                        className="flex min-w-0 flex-1 flex-col text-left"
                      >
                        <span
                          className={`truncate text-sm font-medium ${
                            enabled ? 'text-stone-900' : 'text-stone-400'
                          }`}
                        >
                          {layer.step}. {layer.title}
                        </span>
                        <span className="truncate text-xs text-stone-500">
                          {lockedByStep ? `Chưa tới bước ${layer.step}` : layer.role}
                        </span>
                      </button>
                      <button
                        type="button"
                        aria-label={`${config.layers[layer.key] ? 'Ẩn' : 'Hiện'} lớp ${layer.title}`}
                        aria-pressed={config.layers[layer.key]}
                        onClick={() => {
                          setSelectedLayerKey(layer.key);
                          if (lockedByStep && !config.layers[layer.key]) {
                            onUpdateConfig({ buildStep: layer.step });
                          }
                          onToggleLayer(layer.key);
                        }}
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md border transition-colors ${
                          enabled
                            ? 'border-stone-200 bg-white text-stone-800 hover:bg-stone-100'
                            : 'border-stone-200 bg-stone-50 text-stone-400 hover:text-stone-700'
                        }`}
                      >
                        {enabled ? (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'customize' && (
          <div className="flex flex-col gap-6">
            {/* Render Mode Switch */}
            <section className="flex flex-col gap-2">
              <span className="text-sm font-semibold text-stone-900">Chế độ dựng hình</span>
              <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-stone-100 p-1">
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ renderMode: 'hybrid', rimWidth: 5.5 })}
                  className={`min-h-[38px] rounded-md px-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                    config.renderMode === 'hybrid'
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  AI vẽ tay + Rig
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ renderMode: 'vector', rimWidth: 3.8 })}
                  className={`min-h-[38px] rounded-md px-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                    config.renderMode === 'vector'
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  Vector thuần
                </button>
              </div>
            </section>

            {/* Palette Selection */}
            <section aria-labelledby="palette-heading" className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <h2 id="palette-heading" className="text-sm font-semibold text-stone-900">
                  Bảng màu thủy mặc
                </h2>
                <button
                  type="button"
                  onClick={onReset}
                  className="inline-flex min-h-[32px] items-center gap-1 rounded px-2 text-xs font-medium text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Đặt lại
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2">
                {PALETTE_LIST.map((pal) => {
                  const selected = config.paletteId === pal.id;
                  return (
                    <button
                      key={pal.id}
                      type="button"
                      onClick={() => onUpdateConfig({ paletteId: pal.id as PaletteId })}
                      className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                        selected
                          ? 'border-red-700 bg-red-50/40'
                          : 'border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-sm font-semibold text-stone-900">
                          <span className="truncate">{pal.name}</span>
                          {selected && <Check className="h-3.5 w-3.5 shrink-0 text-red-700" aria-hidden="true" />}
                        </div>
                        <p className="truncate text-xs text-stone-500">{pal.subtitle}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1" aria-hidden="true">
                        <span
                          className="h-5 w-5 rounded-full border border-stone-300"
                          style={{ backgroundColor: pal.robeBase }}
                        />
                        <span
                          className="h-5 w-5 rounded-full border border-stone-300"
                          style={{ backgroundColor: pal.ink }}
                        />
                        <span
                          className="h-5 w-5 rounded-full border border-stone-300"
                          style={{ backgroundColor: pal.hornTip }}
                        />
                        <span
                          className="h-5 w-5 rounded-full border border-stone-300"
                          style={{ backgroundColor: pal.goldBright }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Dragon Count */}
            <section className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-semibold text-stone-900">Số đầu rồng linh hồn</span>
                <span className="font-mono text-xs font-medium text-stone-600 tabular-nums">
                  {config.dragonCount} đầu
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5 rounded-lg bg-stone-100 p-1">
                {([0, 1, 2, 3] as const).map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => onUpdateConfig({ dragonCount: count })}
                    className={`min-h-[38px] rounded-md text-sm font-semibold tabular-nums transition-colors ${
                      config.dragonCount === count
                        ? 'bg-white text-stone-900 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    {count}
                  </button>
                ))}
              </div>
            </section>

            {/* Line Weight, Rim Width & Speed Sliders */}
            <section className="flex flex-col gap-4 border-t border-stone-100 pt-4">
              {config.renderMode === 'vector' && (
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="ink-weight-slider"
                    className="flex items-baseline justify-between text-sm font-medium text-stone-800"
                  >
                    <span>Độ dày nét mực đen</span>
                    <span className="font-mono text-xs text-stone-600 tabular-nums">
                      {config.inkWeight.toFixed(1)} px
                    </span>
                  </label>
                  <input
                    id="ink-weight-slider"
                    type="range"
                    min={1.4}
                    max={5.6}
                    step={0.2}
                    value={config.inkWeight}
                    onChange={(e) => onUpdateConfig({ inkWeight: Number(e.target.value) })}
                    className="studio-slider w-full"
                  />
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="rim-width-slider"
                  className="flex items-baseline justify-between text-sm font-medium text-stone-800"
                >
                  <span>Viền trắng tách nền (Rim)</span>
                  <span className="font-mono text-xs text-stone-600 tabular-nums">
                    {config.rimWidth.toFixed(1)} px
                  </span>
                </label>
                <input
                  id="rim-width-slider"
                  type="range"
                  min={0}
                  max={9}
                  step={0.5}
                  value={config.rimWidth}
                  onChange={(e) => onUpdateConfig({ rimWidth: Number(e.target.value) })}
                  className="studio-slider w-full"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="anim-speed-slider"
                  className="flex items-baseline justify-between text-sm font-medium text-stone-800"
                >
                  <span>Tốc độ chuyển động</span>
                  <span className="font-mono text-xs text-stone-600 tabular-nums">
                    {config.speed.toFixed(1)}x
                  </span>
                </label>
                <input
                  id="anim-speed-slider"
                  type="range"
                  min={0.2}
                  max={2.4}
                  step={0.1}
                  value={config.speed}
                  onChange={(e) => onUpdateConfig({ speed: Number(e.target.value) })}
                  className="studio-slider w-full"
                />
              </div>
            </section>

            {/* Stage Backdrop & Tile */}
            <section className="flex flex-col gap-2.5 border-t border-stone-100 pt-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-stone-900">Nền sân khấu</span>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-stone-700">
                  <input
                    type="checkbox"
                    checked={config.showTile}
                    onChange={(e) => onUpdateConfig({ showTile: e.target.checked })}
                    className="h-4 w-4 accent-red-700"
                  />
                  Ô đặt xanh
                </label>
              </div>
              <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-stone-100 p-1">
                {BACKDROP_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateConfig({ backdrop: opt.id })}
                    className={`min-h-[38px] rounded-md px-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                      config.backdrop === opt.id
                        ? 'bg-white text-stone-900 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'guide' && (
          <div className="flex flex-col gap-5">
            <div>
              <h2 className="text-base font-bold text-stone-900">
                Làm sao để dùng AI mà vẫn nhìn chuyên nghiệp như vẽ tay?
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-stone-600">
                Bí quyết là không sinh một tấm ảnh “nhồi hết vào chung” rồi để bóng loáng kiểu AI.
                Mỗi bộ phận được tạo tách rời trên nền phẳng theo phong cách mực cel-shading, rồi ghép
                xương, viền trắng và hiệu ứng trực tiếp bằng code.
              </p>
            </div>

            <ol className="divide-y divide-stone-100 border-t border-b border-stone-200">
              {ART_SECRETS.map((item) => (
                <li key={item.number} className="py-3.5">
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-xs font-semibold text-red-700 tabular-nums">
                      {item.number}.
                    </span>
                    <h3 className="text-sm font-semibold text-stone-900">{item.title}</h3>
                  </div>
                  <p className="mt-1 pl-6 text-xs leading-relaxed text-stone-600">{item.detail}</p>
                </li>
              ))}
            </ol>

            <div className="rounded-lg border border-stone-200 bg-stone-50 p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-stone-900">
                <SlidersHorizontal className="h-3.5 w-3.5 text-red-700" aria-hidden="true" />
                Gợi ý công cụ miễn phí để bắt đầu
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
                Vẽ nhân vật theo từng lớp rời bằng Inkscape, Krita hoặc Figma. Sau đó ghép khớp chuyển
                động bằng DragonBones, Godot Skeleton2D, hoặc xuất trực tiếp file SVG / Sprite Sheet ở
                ngay bên dưới.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Persistent Export Footer */}
      <div className="shrink-0 border-t border-stone-200 bg-stone-50/80 px-5 py-4">
        <div className="mb-2 flex items-center justify-between text-xs text-stone-500">
          <span>Xuất tài nguyên đưa vào game</span>
          {exportMessage && <span className="font-medium text-emerald-700">{exportMessage}</span>}
        </div>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onExportSvg}
            disabled={exporting !== null}
            className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-md border border-stone-300 bg-white px-2 text-xs font-semibold text-stone-900 whitespace-nowrap transition-colors hover:bg-stone-100 disabled:opacity-50"
          >
            <FileCode2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            SVG
          </button>
          <button
            type="button"
            onClick={() => void onExportPng()}
            disabled={exporting !== null}
            className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-md border border-stone-300 bg-white px-2 text-xs font-semibold text-stone-900 whitespace-nowrap transition-colors hover:bg-stone-100 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {exporting === 'png' ? 'Đang xuất…' : 'PNG 2x'}
          </button>
          <button
            type="button"
            onClick={() => void onExportSpriteSheet()}
            disabled={exporting !== null}
            className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-md bg-stone-900 px-2 text-xs font-semibold text-white whitespace-nowrap transition-colors hover:bg-stone-800 disabled:opacity-50"
          >
            <Film className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {exporting === 'sheet' ? 'Đang ghép…' : 'Sprite 8f'}
          </button>
        </div>
      </div>
    </aside>
  );
}
