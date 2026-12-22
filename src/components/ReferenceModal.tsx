import { X } from 'lucide-react';
import type { CharacterFramePose, CharacterPalette, StudioConfig } from '../character/types';
import type { HybridSpritePack } from '../character/hybridAssets';
import { SpiritHeroSVG } from './SpiritHeroSVG';
import { TDStageBackdrop } from './TDStageBackdrop';
import { HybridStageCanvas } from './HybridStageCanvas';

interface ReferenceModalProps {
  open: boolean;
  onClose: () => void;
  pack: HybridSpritePack | null;
  config: StudioConfig;
  palette: CharacterPalette;
  pose: CharacterFramePose;
}

const REFERENCE_IMAGE_SRC = '/assets/aistudio/DEC3F25A-B70B-4212-9A7F-3DC733AC74AB_7bc1136d.jpeg';

export function ReferenceModal({
  open,
  onClose,
  pack,
  config,
  palette,
  pose,
}: ReferenceModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ref-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-stone-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-stone-200 px-6 py-4">
          <div>
            <h2 id="ref-modal-title" className="text-base font-bold text-stone-900">
              So sánh ảnh mẫu &amp; bản dựng trong xưởng
            </h2>
            <p className="mt-0.5 text-xs text-stone-500">
              {config.renderMode === 'hybrid'
                ? 'Bên trái là ảnh gốc bạn gửi · Bên phải là bản kết hợp AI vẽ tay tách lớp + Rigging & VFX'
                : 'Bên trái là ảnh gốc bạn gửi · Bên phải là bản dựng bằng mã SVG thuần'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ so sánh"
            className="flex h-10 w-10 items-center justify-center rounded-md border border-stone-200 text-stone-600 hover:bg-stone-100 hover:text-stone-900"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-6 md:grid-cols-2">
          <figure className="flex flex-col gap-2">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-lg border border-stone-200 bg-stone-100">
              <img
                src={REFERENCE_IMAGE_SRC}
                alt="Ảnh mẫu nhân vật game thủ thành phong cách thủy mặc bạn gửi"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <figcaption className="text-xs font-medium text-stone-600">
              Ảnh mẫu gốc — Chụp từ màn hình game
            </figcaption>
          </figure>

          <figure className="flex flex-col gap-2">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-lg border border-stone-200 bg-[#8ca236]">
              {config.renderMode === 'hybrid' && pack ? (
                <HybridStageCanvas
                  pack={pack}
                  config={{ ...config, exploded: false, zoom: 0.96, backdrop: 'td-stage' }}
                  palette={palette}
                  pose={pose}
                  includeBackdrop
                  includeTile={config.showTile}
                />
              ) : (
                <svg
                  viewBox="-325 -235 650 470"
                  className="h-full w-full"
                  role="img"
                  aria-label="Bản dựng nhân vật thủy mặc bằng SVG thuần code"
                >
                  <TDStageBackdrop />
                  <SpiritHeroSVG
                    config={{ ...config, exploded: false }}
                    palette={palette}
                    pose={pose}
                    idPrefix="cmp"
                    includeStageTile={config.showTile}
                  />
                </svg>
              )}
            </div>
            <figcaption className="text-xs font-medium text-stone-600">
              {config.renderMode === 'hybrid'
                ? 'Bản thủy mặc tối giản đồng bộ — 1 vòng 3 đầu rồng + linh hồn chính + VFX nhẹ'
                : 'Bản dựng SVG trực tiếp — 7 lớp vector thuần code'}
            </figcaption>
          </figure>
        </div>
      </div>
    </div>
  );
}
