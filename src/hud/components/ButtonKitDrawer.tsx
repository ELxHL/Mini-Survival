import { useState } from 'react';
import { Download, Eye, EyeOff, RotateCcw, X } from 'lucide-react';
import {
  DROPPED_CONTROLS,
  HUD_BUTTON_REGISTRY,
  countVisibleButtons,
} from '../hudRegistry';
import { exportHudButtonAsPng } from '../exportButtonPng';
import type { HudButtonId, HudButtonMeta } from '../types';
import { HudButton } from './HudButton';

interface ButtonKitDrawerProps {
  open: boolean;
  visibility: Record<HudButtonId, boolean>;
  onToggleButton: (id: HudButtonId) => void;
  onResetVisibility: () => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

type KitTab = 'buttons' | 'dropped' | 'compare';

const REFERENCE_LOBBY_SRC =
  '/assets/aistudio/1052AAAC-35B0-4A62-8693-6673C6521688_b5d9de6a.jpeg';

export function ButtonKitDrawer({
  open,
  visibility,
  onToggleButton,
  onResetVisibility,
  onClose,
  onNotify,
}: ButtonKitDrawerProps) {
  const [tab, setTab] = useState<KitTab>('buttons');
  const [exportingId, setExportingId] = useState<HudButtonId | null>(null);

  if (!open) return null;

  const visibleCount = countVisibleButtons(visibility);
  const coreButtons = HUD_BUTTON_REGISTRY.filter((b) => b.tier === 'core');
  const optionalButtons = HUD_BUTTON_REGISTRY.filter((b) => b.tier === 'optional');

  const handleExport = async (meta: HudButtonMeta) => {
    try {
      setExportingId(meta.id);
      await exportHudButtonAsPng(meta);
      onNotify(`Đã tải ${meta.exportFilename}`);
    } catch {
      onNotify('Không thể xuất ảnh PNG.');
    } finally {
      setExportingId(null);
    }
  };

  const renderTile = (meta: HudButtonMeta) => {
    const isVisible = visibility[meta.id];
    const isExporting = exportingId === meta.id;

    return (
      <article
        key={meta.id}
        className={`flex flex-col rounded-xl border bg-white p-3.5 transition-colors ${
          isVisible ? 'border-sky-300' : 'border-slate-200 opacity-90'
        }`}
      >
        {/* Isolated sprite preview on clean transparency checkerboard */}
        <div className="studio-checker flex h-40 w-full items-center justify-center overflow-hidden rounded-lg border border-slate-200/80 pt-3 pb-2">
          <HudButton
            meta={meta}
            size="compact"
            showLabel={meta.variant !== 'shield'}
            onClick={() => onToggleButton(meta.id)}
          />
        </div>

        {/* Unboxed concise metadata */}
        <div className="mt-3 flex flex-1 flex-col gap-1">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">{meta.label}</h3>
            <span className="text-[11px] font-medium text-slate-500">
              {meta.tier === 'core' ? 'Cốt lõi' : 'Dự phòng'}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-slate-600">{meta.purpose}</p>
        </div>

        {/* Toggle visibility & standalone PNG export actions */}
        <div className="mt-3 flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => onToggleButton(meta.id)}
            className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
              isVisible
                ? 'border-sky-600 bg-sky-600 text-white hover:bg-sky-700'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {isVisible ? (
              <>
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                Đang hiện
              </>
            ) : (
              <>
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                Đang ẩn
              </>
            )}
          </button>

          <button
            type="button"
            disabled={isExporting}
            onClick={() => void handleExport(meta)}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 whitespace-nowrap transition-colors hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {isExporting ? 'Đang xuất' : 'PNG'}
          </button>
        </div>
      </article>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="kit-drawer-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/55 p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-[#f6f9fc] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 py-4 sm:px-6">
          <div>
            <h2 id="kit-drawer-title" className="text-base font-extrabold text-slate-900 sm:text-lg">
              Kho nút tách lẻ — Giao diện Thủ thành Mùa đông
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Đang bật {visibleCount}/{HUD_BUTTON_REGISTRY.length} nút trên sảnh · Bấm để bật/tắt trực tiếp hoặc tải từng nút PNG nền trong suốt
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng kho nút"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Clean segmented tabs + reset action */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-2.5 sm:px-6">
          <div role="tablist" aria-label="Phân mục kho nút" className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(
              [
                { id: 'buttons', label: `Từng nút (${HUD_BUTTON_REGISTRY.length})` },
                { id: 'dropped', label: `Đã lọc bỏ (${DROPPED_CONTROLS.length})` },
                { id: 'compare', label: 'Ảnh mẫu gốc' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                onClick={() => setTab(item.id)}
                className={`min-h-[34px] rounded-md px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
                  tab === item.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {tab === 'buttons' && (
            <button
              type="button"
              onClick={onResetVisibility}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 whitespace-nowrap hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Mặc định 8 nút gọn
            </button>
          )}
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {tab === 'buttons' && (
            <div className="flex flex-col gap-7">
              <section aria-labelledby="core-buttons-heading" className="flex flex-col gap-3">
                <div className="flex items-baseline justify-between">
                  <h3 id="core-buttons-heading" className="text-sm font-bold text-slate-900">
                    Nút cốt lõi (8 nút chọn lọc)
                  </h3>
                  <span className="text-xs text-slate-500">Nên giữ trên màn hình chính</span>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {coreButtons.map(renderTile)}
                </div>
              </section>

              <section aria-labelledby="opt-buttons-heading" className="flex flex-col gap-3">
                <div className="flex items-baseline justify-between">
                  <h3 id="opt-buttons-heading" className="text-sm font-bold text-slate-900">
                    Nút dự phòng (4 nút mở rộng)
                  </h3>
                  <span className="text-xs text-slate-500">Tạm ẩn — bật lên khi làm giai đoạn sau</span>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {optionalButtons.map(renderTile)}
                </div>
              </section>
            </div>
          )}

          {tab === 'dropped' && (
            <div className="flex flex-col gap-3">
              <p className="max-w-2xl text-sm leading-relaxed text-slate-600">
                Từ ảnh giao diện game bạn gửi, các nút gây chật và trùng vai trò đã được lược bỏ để sảnh chính mùa đông thoáng, rõ và dễ bấm hơn trên cả máy tính lẫn điện thoại:
              </p>
              <div className="mt-2 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
                {DROPPED_CONTROLS.map((item) => (
                  <div key={item.name} className="flex flex-col gap-1 px-5 py-3.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                    <span className="text-sm font-bold text-slate-900 whitespace-nowrap">
                      {item.name}
                    </span>
                    <span className="text-xs leading-relaxed text-slate-600 sm:text-right">
                      {item.reason}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'compare' && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <figure className="flex flex-col gap-2">
                <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                  <img
                    src={REFERENCE_LOBBY_SRC}
                    alt="Ảnh giao diện game thủ thành mẫu bạn gửi"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <figcaption className="text-xs font-medium text-slate-600">
                  Ảnh mẫu gốc — Rất nhiều nút phủ kín màn hình, QR, quảng cáo chéo và 3 thanh nhiệm vụ rời
                </figcaption>
              </figure>

              <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex flex-col gap-2.5">
                  <h3 className="text-sm font-bold text-slate-900">
                    Cách giao diện mới đã tinh gọn
                  </h3>
                  <ul className="space-y-2 text-xs leading-relaxed text-slate-600">
                    <li>
                      <strong className="text-slate-900">Góc trên trái:</strong> Chỉ giữ Hồ sơ (Cấp, Tên, thanh EXP) và nút mở Kho nút tách lẻ.
                    </li>
                    <li>
                      <strong className="text-slate-900">Góc trên phải:</strong> Rút gọn còn đúng 3 tài nguyên chính (Vàng, Kim cương, Năng lượng) + 2 nút nhỏ (Hòm thư, Cài đặt).
                    </li>
                    <li>
                      <strong className="text-slate-900">Giữa sân tuyết:</strong> Nút khiên vàng <strong className="text-slate-900">Bắt đầu</strong> đặt gọn trên lối tuyết, chừa nguyên lâu đài mùa đông phía sau.
                    </li>
                    <li>
                      <strong className="text-slate-900">Thanh đáy:</strong> Chỉ giữ 5 nút cốt lõi tách rời rõ ràng (Đội hình, Nâng cấp, Triệu hồi, Cửa hàng, Nhiệm vụ).
                    </li>
                    <li>
                      <strong className="text-slate-900">Nền tuyết sạch:</strong> Chưa gắn nhân vật hay tháp — sẵn sàng để bạn ghép sprite vào ở bước tiếp theo.
                    </li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[40px] w-full rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
                >
                  Quay lại xem sảnh mùa đông
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
