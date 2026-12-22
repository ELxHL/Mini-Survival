import { Check, Lock, Snowflake, Volume2, VolumeX, X } from 'lucide-react';
import { WINTER_STAGES } from '../hudRegistry';
import type { HudButtonId, PlayerResources } from '../types';
import { EnergyBoltIcon, FrostGemIcon, GoldCoinIcon } from '../icons/WinterIcons';

export type ActivePanelId = HudButtonId | 'profile' | 'shop-gold' | 'shop-gems' | 'shop-energy' | null;

interface HudPanelModalProps {
  panel: ActivePanelId;
  resources: PlayerResources;
  snowEnabled: boolean;
  soundEnabled: boolean;
  mailClaimed: boolean;
  onToggleSnow: () => void;
  onToggleSound: () => void;
  onClaimMail: () => void;
  onOpenKit: () => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

const PANEL_TITLES: Record<Exclude<ActivePanelId, null>, string> = {
  start: 'Chọn ải mùa đông',
  team: 'Đội hình & Tháp phòng thủ',
  upgrade: 'Nâng cấp',
  summon: 'Triệu hồi',
  shop: 'Cửa hàng',
  quest: 'Nhiệm vụ ngày',
  mail: 'Hòm thư',
  settings: 'Cài đặt',
  event: 'Sự kiện mùa đông',
  pvp: 'Đấu trường PVP',
  guild: 'Bang hội',
  codex: 'Bách khoa toàn thư',
  profile: 'Hồ sơ người chơi',
  'shop-gold': 'Nạp Vàng',
  'shop-gems': 'Nạp Kim cương',
  'shop-energy': 'Hồi Năng lượng',
};

export function HudPanelModal({
  panel,
  resources,
  snowEnabled,
  soundEnabled,
  mailClaimed,
  onToggleSnow,
  onToggleSound,
  onClaimMail,
  onOpenKit,
  onClose,
  onNotify,
}: HudPanelModalProps) {
  if (!panel) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hud-panel-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/55 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border-[3px] border-[#152236] bg-[#f4f8fc] shadow-[0_8px_0_#0f1b2d,0_20px_40px_rgba(15,27,45,0.45)]">
        {/* Frost Slate Header Bar */}
        <div className="flex items-center justify-between gap-4 border-b-[2.5px] border-[#152236] bg-gradient-to-b from-[#274b78] to-[#172e4c] px-5 py-3.5 text-white">
          <h2 id="hud-panel-title" className="text-base font-extrabold tracking-tight">
            {PANEL_TITLES[panel]}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="flex h-9 w-9 items-center justify-center rounded-lg border-2 border-[#152236] bg-[#335f96] text-white transition-colors hover:bg-[#3f72ab]"
          >
            <X className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>

        {/* Panel Content */}
        <div className="p-5">
          {panel === 'start' && (
            <div className="flex flex-col gap-3">
              <p className="text-xs leading-relaxed text-slate-600">
                Khung chọn ải đã sẵn sàng — khi nào bạn thêm tháp và nhân vật, từng ải sẽ nối thẳng vào bản đồ chiến đấu.
              </p>
              {WINTER_STAGES.map((stage) => (
                <div
                  key={stage.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-bold text-slate-900">
                      Ải {stage.chapter}: {stage.name}
                    </span>
                    <span className="text-xs text-slate-500">
                      Độ khó {stage.difficulty} · Tiêu hao {stage.energyCost} năng lượng
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={!stage.unlocked}
                    onClick={() => {
                      onNotify(`Đã chọn Ải ${stage.chapter}: ${stage.name}`);
                      onClose();
                    }}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border-2 px-4 text-xs font-bold whitespace-nowrap transition-colors ${
                      stage.unlocked
                        ? 'border-[#152236] bg-amber-400 text-[#152236] hover:bg-amber-300'
                        : 'border-slate-200 bg-slate-100 text-slate-400'
                    }`}
                  >
                    {stage.unlocked ? 'Vào ải' : <Lock className="h-3.5 w-3.5" aria-hidden="true" />}
                  </button>
                </div>
              ))}
            </div>
          )}

          {panel === 'team' && (
            <div className="flex flex-col gap-4">
              <p className="text-xs leading-relaxed text-slate-600">
                5 ô chờ sẵn cho tháp và tướng thủ thành. Bước tiếp theo bạn thêm nhân vật vào sẽ lắp thẳng vào đây.
              </p>
              <div className="grid grid-cols-5 gap-2.5">
                {[1, 2, 3, 4, 5].map((slot) => (
                  <div
                    key={slot}
                    className="flex aspect-square flex-col items-center justify-center rounded-xl border-2 border-dashed border-sky-300 bg-sky-50/70 text-xs font-bold text-sky-700"
                  >
                    Ô {slot}
                  </div>
                ))}
              </div>
            </div>
          )}

          {panel === 'mail' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-col gap-1">
                  <span className="text-sm font-bold text-slate-900">Quà mở sảnh mùa đông</span>
                  <span className="text-xs text-slate-500">500 Vàng · 20 Kim cương</span>
                </div>
                <button
                  type="button"
                  disabled={mailClaimed}
                  onClick={onClaimMail}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border-2 px-4 text-xs font-bold whitespace-nowrap ${
                    mailClaimed
                      ? 'border-slate-200 bg-slate-100 text-slate-500'
                      : 'border-[#152236] bg-emerald-500 text-white hover:bg-emerald-400'
                  }`}
                >
                  {mailClaimed ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Đã nhận
                    </>
                  ) : (
                    'Nhận quà'
                  )}
                </button>
              </div>
            </div>
          )}

          {panel === 'settings' && (
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={onToggleSnow}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Snowflake className="h-4.5 w-4.5 text-sky-600" aria-hidden="true" />
                  Hiệu ứng tuyết rơi
                </span>
                <span className="text-xs font-bold text-sky-700">
                  {snowEnabled ? 'Đang bật' : 'Đã tắt'}
                </span>
              </button>

              <button
                type="button"
                onClick={onToggleSound}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                <span className="inline-flex items-center gap-2.5">
                  {soundEnabled ? (
                    <Volume2 className="h-4.5 w-4.5 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <VolumeX className="h-4.5 w-4.5 text-slate-400" aria-hidden="true" />
                  )}
                  Âm thanh bấm nút
                </span>
                <span className="text-xs font-bold text-slate-700">
                  {soundEnabled ? 'Đang bật' : 'Đã tắt'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenKit();
                }}
                className="min-h-[42px] w-full rounded-xl border-2 border-[#152236] bg-[#1e3a5f] px-4 text-xs font-bold text-white hover:bg-[#274b78]"
              >
                Mở Kho nút tách lẻ (ẩn/hiện & tải PNG)
              </button>
            </div>
          )}

          {panel === 'profile' && (
            <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-baseline justify-between">
                <span className="text-base font-extrabold text-slate-900">{resources.playerName}</span>
                <span className="font-mono text-xs font-bold text-amber-700 tabular-nums">
                  Cấp {resources.level} · EXP {resources.expPct}%
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2">
                <div className="flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-2">
                  <GoldCoinIcon className="h-5 w-5" />
                  <span className="font-mono text-xs font-bold text-slate-800 tabular-nums">
                    {resources.gold.toLocaleString('vi-VN')}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-2">
                  <FrostGemIcon className="h-5 w-5" />
                  <span className="font-mono text-xs font-bold text-slate-800 tabular-nums">
                    {resources.gems.toLocaleString('vi-VN')}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-2">
                  <EnergyBoltIcon className="h-5 w-5" />
                  <span className="font-mono text-xs font-bold text-slate-800 tabular-nums">
                    {resources.energy}/{resources.maxEnergy}
                  </span>
                </div>
              </div>
            </div>
          )}

          {panel !== 'start' &&
            panel !== 'team' &&
            panel !== 'mail' &&
            panel !== 'settings' &&
            panel !== 'profile' && (
              <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-sm font-semibold text-slate-900">
                  Khung giao diện đã sẵn sàng
                </p>
                <p className="text-xs leading-relaxed text-slate-600">
                  Nút này đã được tách thành component riêng biệt trong bộ UI mùa đông. Khi nào bạn chốt thiết kế tháp, tướng và dữ liệu gameplay, nội dung chi tiết sẽ được lắp thẳng vào cửa sổ này.
                </p>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[38px] rounded-lg border-2 border-[#152236] bg-sky-600 px-4 text-xs font-bold text-white hover:bg-sky-700"
                  >
                    Đóng
                  </button>
                </div>
              </div>
            )}
        </div>
      </div>
    </div>
  );
}
