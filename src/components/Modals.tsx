import { useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import { ASSET_MAP, getToolDisplayName, isToolId, type AssetId, type ToolTier } from '../game/catalog';
import { generateStandaloneHtml } from '../game/exportHtml';

interface PauseModalProps {
  blockCount: number;
  selectedAsset: AssetId;
  toolTier: ToolTier;
  onResume: () => void;
  onResetWorld: () => void;
  onDownloadHtml: () => void;
  onReturnTitle: () => void;
}

export function PauseModal({
  blockCount,
  selectedAsset,
  toolTier,
  onResume,
  onResetWorld,
  onDownloadHtml,
  onReturnTitle,
}: PauseModalProps) {
  const displayName = isToolId(selectedAsset)
    ? getToolDisplayName(selectedAsset, toolTier)
    : ASSET_MAP[selectedAsset].name;
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0b1116]/68">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pause-title"
        className="w-full max-w-sm rounded-2xl bg-[#181d1a] border border-[#f2e8d2]/20 shadow-[0_20px_50px_rgba(0,0,0,0.55)] p-6 flex flex-col gap-5"
      >
        <div>
          <h2
            id="pause-title"
            className="font-display text-xl font-bold text-[#faf4e6] tracking-tight"
          >
            Tạm dừng
          </h2>
          <p className="text-xs text-[#bfb7a4] mt-1">
            Đảo thử nghiệm đang tạm giữ nguyên trạng thái.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 border-y border-[#f2e8d2]/12 py-3.5">
          <div>
            <div className="text-[11px] text-[#afa794]">Số khối trên đảo</div>
            <div className="text-xl font-bold text-[#faf4e6] tabular-nums mt-0.5">
              {blockCount}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#afa794]">Đang chọn</div>
            <div className="text-sm font-semibold text-[#e6a83a] mt-1.5 truncate">
              {displayName}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-2.5 rounded-lg bg-[#e6a83a] text-[#171b16] font-semibold text-sm hover:bg-[#f0b951] transition-colors cursor-pointer"
          >
            Tiếp tục
          </button>
          <button
            type="button"
            onClick={onResetWorld}
            className="w-full py-2.5 rounded-lg bg-[#242b26] text-[#f6f0e2] font-medium text-sm border border-[#f2e8d2]/14 hover:bg-[#2d3630] transition-colors cursor-pointer"
          >
            Đặt lại đảo
          </button>
          <button
            type="button"
            onClick={onDownloadHtml}
            className="w-full py-2.5 rounded-lg bg-[#242b26] text-[#f6f0e2] font-medium text-sm border border-[#f2e8d2]/14 hover:bg-[#2d3630] transition-colors cursor-pointer"
          >
            Tải file .html mẫu
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full py-2 rounded-lg text-[#c7bfa9] hover:text-[#faf4e6] text-sm font-medium transition-colors cursor-pointer"
          >
            Màn hình chính
          </button>
        </div>
      </div>
    </div>
  );
}

interface HtmlPreviewModalProps {
  selectedAsset: AssetId;
  toolTier: ToolTier;
  onClose: () => void;
  onDownload: () => void;
}

export function HtmlPreviewModal({
  selectedAsset,
  toolTier,
  onClose,
  onDownload,
}: HtmlPreviewModalProps) {
  const [copied, setCopied] = useState(false);
  const code = generateStandaloneHtml(selectedAsset, toolTier);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback for restricted iframe clipboard permissions
      const area = document.createElement('textarea');
      area.value = code;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      } finally {
        document.body.removeChild(area);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6 bg-[#0b1116]/76">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="html-modal-title"
        className="w-full max-w-3xl max-h-[86vh] rounded-2xl bg-[#161b18] border border-[#f2e8d2]/20 shadow-[0_24px_60px_rgba(0,0,0,0.6)] flex flex-col overflow-hidden"
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#f2e8d2]/14">
          <div className="min-w-0">
            <h2
              id="html-modal-title"
              className="font-display text-lg font-bold text-[#faf4e6] tracking-tight"
            >
              terrablock-demo.html
            </h2>
            <p className="text-xs text-[#bfb7a4] mt-0.5">
              Bản TerraBlock 1.0 tương thích iPhone 6s (iOS 15 Safari) nhờ es-module-shims, gồm 24 khối, 8 nhân vật có hoạt ảnh, 20 công cụ (5 chất liệu) &amp; 5 vật phẩm 3D PBR.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ mã HTML"
            className="w-9 h-9 rounded-lg bg-[#232a25] text-[#dfd7c5] hover:text-[#faf4e6] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <pre className="terra-scroll flex-1 overflow-auto bg-[#0f1311] px-5 py-4 text-[12px] leading-relaxed text-[#e6decb] font-mono select-text">
          <code>{code}</code>
        </pre>

        <div className="flex flex-wrap items-center justify-end gap-2.5 px-5 py-3.5 border-t border-[#f2e8d2]/14 bg-[#161b18]">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="px-4 py-2 rounded-lg bg-[#242b26] border border-[#f2e8d2]/16 text-[#f6f0e2] text-xs sm:text-sm font-medium hover:bg-[#2f3831] transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[#7ec966]" />
                <span>Đã sao chép</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Sao chép mã</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onDownload}
            className="px-4 py-2 rounded-lg bg-[#e6a83a] text-[#171b16] text-xs sm:text-sm font-semibold hover:bg-[#f0b951] transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Tải xuống .html</span>
          </button>
        </div>
      </div>
    </div>
  );
}
