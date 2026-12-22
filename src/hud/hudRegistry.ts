import type {
  DroppedControlNote,
  HudButtonId,
  HudButtonMeta,
  HudButtonZone,
  HudStageOption,
  PlayerResources,
} from './types';

export const INITIAL_PLAYER_RESOURCES: PlayerResources = {
  playerName: 'Cao Sơn',
  level: 12,
  expPct: 48,
  gold: 12450,
  gems: 320,
  energy: 28,
  maxEnergy: 30,
};

/**
 * Curated modular HUD button registry derived from the user's reference screenshot.
 * Core buttons are enabled on the live winter lobby by default; optional buttons
 * stay cleanly separated inside the Button Kit drawer until needed later.
 */
export const HUD_BUTTON_REGISTRY: HudButtonMeta[] = [
  {
    id: 'start',
    label: 'Bắt đầu',
    zone: 'center',
    tier: 'core',
    variant: 'shield',
    accent: 'gold',
    defaultVisible: true,
    hasSnowCap: true,
    purpose: 'Nút hành động chính mở màn chọn ải thủ thành mùa đông.',
    exportFilename: 'nut-bat-dau-khien-vang.png',
  },
  {
    id: 'team',
    label: 'Đội hình',
    zone: 'bottom',
    tier: 'core',
    variant: 'dock',
    accent: 'ice',
    defaultVisible: true,
    hasSnowCap: true,
    purpose: 'Chọn tướng và tháp phòng thủ trước khi ra trận.',
    exportFilename: 'nut-doi-hinh.png',
  },
  {
    id: 'upgrade',
    label: 'Nâng cấp',
    zone: 'bottom',
    tier: 'core',
    variant: 'dock',
    accent: 'amber',
    defaultVisible: true,
    hasSnowCap: true,
    purpose: 'Tăng cấp tháp, tướng và kỹ năng tường thành.',
    exportFilename: 'nut-nang-cap.png',
  },
  {
    id: 'summon',
    label: 'Triệu hồi',
    zone: 'bottom',
    tier: 'core',
    variant: 'dock',
    accent: 'crimson',
    defaultVisible: true,
    hasSnowCap: true,
    purpose: 'Quay mở khóa tướng và tháp hiếm.',
    exportFilename: 'nut-trieu-hoi.png',
  },
  {
    id: 'shop',
    label: 'Cửa hàng',
    zone: 'bottom',
    tier: 'core',
    variant: 'dock',
    accent: 'emerald',
    defaultVisible: true,
    hasSnowCap: true,
    badgeCount: 1,
    purpose: 'Mua vàng, đá năng lượng và gói vật phẩm.',
    exportFilename: 'nut-cua-hang.png',
  },
  {
    id: 'quest',
    label: 'Nhiệm vụ',
    zone: 'bottom',
    tier: 'core',
    variant: 'dock',
    accent: 'gold',
    defaultVisible: true,
    hasSnowCap: true,
    badgeCount: 2,
    purpose: 'Gộp nhiệm vụ ngày và thành tựu mùa đông vào một chỗ gọn.',
    exportFilename: 'nut-nhiem-vu.png',
  },
  {
    id: 'mail',
    label: 'Hòm thư',
    zone: 'top-right',
    tier: 'core',
    variant: 'utility',
    accent: 'ice',
    defaultVisible: true,
    hasSnowCap: false,
    badgeCount: 1,
    purpose: 'Nhận quà đăng nhập, đền bù và thông báo hệ thống.',
    exportFilename: 'nut-hom-thu.png',
  },
  {
    id: 'settings',
    label: 'Cài đặt',
    zone: 'top-right',
    tier: 'core',
    variant: 'utility',
    accent: 'slate',
    defaultVisible: true,
    hasSnowCap: false,
    purpose: 'Chỉnh âm thanh, hiệu ứng tuyết rơi và ẩn/hiện từng nút.',
    exportFilename: 'nut-cai-dat.png',
  },
  {
    id: 'event',
    label: 'Sự kiện',
    zone: 'left',
    tier: 'optional',
    variant: 'dock',
    accent: 'crimson',
    defaultVisible: false,
    hasSnowCap: true,
    badgeCount: 1,
    purpose: 'Nút sự kiện mùa đông dự phòng, bật lên khi có lễ hội.',
    exportFilename: 'nut-su-kien.png',
  },
  {
    id: 'pvp',
    label: 'PVP',
    zone: 'bottom',
    tier: 'optional',
    variant: 'dock',
    accent: 'violet',
    defaultVisible: false,
    hasSnowCap: true,
    purpose: 'Nút đấu trường người chơi dự phòng cho giai đoạn sau.',
    exportFilename: 'nut-pvp.png',
  },
  {
    id: 'guild',
    label: 'Bang hội',
    zone: 'bottom',
    tier: 'optional',
    variant: 'dock',
    accent: 'ice',
    defaultVisible: false,
    hasSnowCap: true,
    purpose: 'Nút cộng đồng / hội nhóm dự phòng cho bản mở rộng.',
    exportFilename: 'nut-bang-hoi.png',
  },
  {
    id: 'codex',
    label: 'Bách khoa',
    zone: 'bottom',
    tier: 'optional',
    variant: 'dock',
    accent: 'amber',
    defaultVisible: false,
    hasSnowCap: true,
    purpose: 'Tra cứu chỉ số tháp và quái khi hoàn thiện xong nhân vật.',
    exportFilename: 'nut-bach-khoa.png',
  },
];

export const DROPPED_CONTROLS: DroppedControlNote[] = [
  {
    name: 'Mã QR Android / iOS',
    reason: 'Chiếm góc trái sảnh game, không cần thiết khi chơi trực tiếp trên web hoặc app.',
  },
  {
    name: 'Thêm Game (quảng cáo chéo)',
    reason: 'Làm loãng màn hình chính và giảm cảm giác chuyên nghiệp.',
  },
  {
    name: 'Gói Một Cơ Hội / Đổi / Nhập Vé',
    reason: 'Nút nạp & mã quà rải hai bên gây rối; khi cần nên gom vào trong Cửa hàng.',
  },
  {
    name: 'Nhiệm vụ Đặc biệt tách riêng',
    reason: 'Trùng vai trò với Nhiệm vụ, nên gộp chung thành một nút duy nhất ở thanh đáy.',
  },
  {
    name: 'Trạng thái "Đang kết nối ĐT"',
    reason: 'Thông báo phụ không phục vụ thao tác người chơi.',
  },
];

export const WINTER_STAGES: HudStageOption[] = [
  {
    id: 'stage-1',
    chapter: 1,
    name: 'Cổng Bắc Tuyết Phủ',
    energyCost: 5,
    difficulty: 'Dễ',
    unlocked: true,
  },
  {
    id: 'stage-2',
    chapter: 2,
    name: 'Rừng Thông Đóng Băng',
    energyCost: 6,
    difficulty: 'Thường',
    unlocked: true,
  },
  {
    id: 'stage-3',
    chapter: 3,
    name: 'Thành Cổ Bão Tuyết',
    energyCost: 8,
    difficulty: 'Khó',
    unlocked: false,
  },
];

export function createDefaultVisibility(): Record<HudButtonId, boolean> {
  return HUD_BUTTON_REGISTRY.reduce(
    (acc, item) => {
      acc[item.id] = item.defaultVisible;
      return acc;
    },
    {} as Record<HudButtonId, boolean>,
  );
}

export function toggleHudButtonVisibility(
  current: Record<HudButtonId, boolean>,
  id: HudButtonId,
): Record<HudButtonId, boolean> {
  return {
    ...current,
    [id]: !current[id],
  };
}

export function getButtonsByZone(
  visibility: Record<HudButtonId, boolean>,
  zone: HudButtonZone,
): HudButtonMeta[] {
  return HUD_BUTTON_REGISTRY.filter((item) => item.zone === zone && visibility[item.id]);
}

export function countVisibleButtons(visibility: Record<HudButtonId, boolean>): number {
  return HUD_BUTTON_REGISTRY.filter((item) => visibility[item.id]).length;
}
