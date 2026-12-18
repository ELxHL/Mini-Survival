import { TerraEmblem } from './BlockIcons';

interface TitleOverlayProps {
  onStartWorld: () => void;
  onStartLineup: () => void;
}

export function TitleOverlay({
  onStartWorld,
  onStartLineup,
}: TitleOverlayProps) {
  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-6 sm:p-10 lg:p-14">
      {/* Subtle directional scrim strictly behind the left title zone for crisp daylight contrast */}
      <div
        className="pointer-events-none fixed inset-y-0 left-0 w-full sm:w-[58%] lg:w-[46%] bg-[linear-gradient(90deg,rgba(13,24,34,0.56)_0%,rgba(13,24,34,0.28)_58%,rgba(13,24,34,0)_100%)]"
        aria-hidden="true"
      />

      <div className="relative z-10 flex-1 flex items-center">
        <div className="pointer-events-auto max-w-md flex flex-col items-start gap-5">
          <div className="flex items-center gap-3.5">
            <TerraEmblem className="w-12 h-12 sm:w-14 sm:h-14 shrink-0" />
            <div className="flex items-baseline gap-2.5">
              <h1 className="title-text-shadow font-display font-bold tracking-tight text-[#faf4e6] leading-none text-[clamp(2.45rem,4.4vw,3.6rem)]">
                TerraBlock
              </h1>
              <span className="hud-text-shadow font-mono text-sm sm:text-base font-semibold text-[#e6a83a]">
                1.0
              </span>
            </div>
          </div>

          <p className="title-text-shadow text-[15px] sm:text-base leading-relaxed text-[#f1ead9]/95 max-w-[38ch] text-balance">
            24 khối, 8 nhân vật có hoạt ảnh, 20 công cụ (5 chất liệu) &amp; 5 vật
            phẩm 3D PBR — tối ưu cho iOS &amp; web.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              data-start="true"
              onClick={onStartWorld}
              className="px-6 py-3 rounded-lg bg-[#e6a83a] text-[#171b16] font-semibold text-sm sm:text-[15px] tracking-tight shadow-[0_6px_20px_rgba(10,14,12,0.35)] hover:bg-[#f0b951] active:scale-[0.98] transition-[background-color,transform] duration-150 cursor-pointer whitespace-nowrap shrink-0"
            >
              Khám phá ngay
            </button>
            <button
              type="button"
              onClick={onStartLineup}
              className="px-5 py-3 rounded-lg bg-[#161c19]/85 text-[#f6f0e2] font-medium text-sm sm:text-[15px] border border-[#f5ebd2]/28 hover:bg-[#1f2723]/92 active:scale-[0.98] transition-[background-color,transform] duration-150 cursor-pointer whitespace-nowrap shrink-0"
            >
              Xem 4 mẫu
            </button>
          </div>
        </div>
      </div>

      {/* Single flat borderless inline control hint */}
      <p className="relative z-10 hud-text-shadow text-xs sm:text-[13px] text-[#f4ede0]/85 tracking-wide text-center sm:text-left">
        Kéo Xoay · Chạm Đặt/Thả NPC · 1–9 Chọn nhanh
      </p>
    </div>
  );
}
