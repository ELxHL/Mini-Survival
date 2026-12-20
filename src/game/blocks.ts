export type BlockId =
  | 'grass'
  | 'dirt'
  | 'oak_log'
  | 'leaves'
  | 'oak_plank'
  | 'stone'
  | 'stone_brick'
  | 'gold_ore'
  | 'glass'
  | 'sand'
  | 'snow'
  | 'diamond_ore'
  | 'crafting_table'
  | 'furnace'
  | 'chest'
  | 'cobblestone'
  | 'coal_ore'
  | 'iron_ore'
  | 'emerald_ore'
  | 'birch_log'
  | 'brick'
  | 'bookshelf'
  | 'pumpkin'
  | 'tnt'
  | 'basalt'
  | 'mossy_stone_brick'
  | 'mud'
  | 'spruce_log';

export type SoundFamily = 'earth' | 'stone' | 'wood' | 'foliage' | 'glass';

export interface BlockDef {
  id: BlockId;
  key: number;
  name: string;
  shortName: string;
  materialNote: string;
  layersNote: string;
  particleHex: number;
  accentHex: string;
  sound: SoundFamily;
}

export const BLOCK_LIST: readonly BlockDef[] = [
  {
    id: 'grass',
    key: 1,
    name: 'Khối Cỏ',
    shortName: 'Cỏ',
    materialNote: 'Mặt cỏ xanh ngọn mịn & viền rủ trên nền đất',
    layersNote: 'Khối đất vát cạnh · Viền cỏ phủ trên · Sỏi & ngọn cỏ 3D',
    particleHex: 0x4ea33e,
    accentHex: '#59ad45',
    sound: 'earth',
  },
  {
    id: 'dirt',
    key: 2,
    name: 'Khối Đất',
    shortName: 'Đất',
    materialNote: 'Đất mùn nâu ẩm có thớ đất, rễ mảnh & sỏi nhỏ',
    layersNote: 'Khối đất vuông vát cạnh · Hạt sỏi nổi 3D · Viền rễ mảnh',
    particleHex: 0x7b5033,
    accentHex: '#8c5c3b',
    sound: 'earth',
  },
  {
    id: 'oak_log',
    key: 3,
    name: 'Khối Gỗ',
    shortName: 'Gỗ',
    materialNote: 'Vỏ sồi rãnh dọc & mặt cắt vân vòng đồng tâm',
    layersNote: 'Khối gỗ vuông vát cạnh · Lõi gỗ vân vòng đồng tâm',
    particleHex: 0x754d30,
    accentHex: '#9c6e46',
    sound: 'wood',
  },
  {
    id: 'leaves',
    key: 4,
    name: 'Khối Lá Cây',
    shortName: 'Lá',
    materialNote: 'Hàng trăm chiếc lá xếp lớp có gân lá & bóng sâu',
    layersNote: 'Khối tán vuông vát cạnh · Chồi lá 3D ôm mặt',
    particleHex: 0x3b8a36,
    accentHex: '#469c3f',
    sound: 'foliage',
  },
  {
    id: 'oak_plank',
    key: 5,
    name: 'Ván Gỗ',
    shortName: 'Ván',
    materialNote: 'Thanh gỗ phủ dầu ghép ngang & đinh sắt rèn',
    layersNote: 'Khung lõi · Thanh ván ghép · Đinh tán sắt',
    particleHex: 0xb98552,
    accentHex: '#c9935c',
    sound: 'wood',
  },
  {
    id: 'stone',
    key: 6,
    name: 'Khối Đá',
    shortName: 'Đá',
    materialNote: 'Đá vôi vân mịn nhiều lớp & khe nứt nhẹ',
    layersNote: 'Khối đá vuông vát cạnh · Phiến đá nổi đồng vân',
    particleHex: 0x868c90,
    accentHex: '#92999e',
    sound: 'stone',
  },
  {
    id: 'stone_brick',
    key: 7,
    name: 'Gạch Đá',
    shortName: 'Gạch',
    materialNote: 'Gạch xẻ so le vát cạnh trên mạch vữa chìm',
    layersNote: 'Lõi vữa · Hàng gạch vát cạnh · Nắp đá trên',
    particleHex: 0xa29c91,
    accentHex: '#b2aba0',
    sound: 'stone',
  },
  {
    id: 'gold_ore',
    key: 8,
    name: 'Quặng Vàng',
    shortName: 'Vàng',
    materialNote: 'Đá bazan sẫm & tinh thể vàng ánh kim PBR',
    layersNote: 'Lõi bazan · Mạch thạch anh · Quặng vàng ánh kim',
    particleHex: 0xe6b53c,
    accentHex: '#e8b93f',
    sound: 'stone',
  },
  {
    id: 'glass',
    key: 9,
    name: 'Kính Khung',
    shortName: 'Kính',
    materialNote: 'Pha lê trong suốt & khung đồng rèn',
    layersNote: 'Khối kính phản chiếu · Khung viền kim loại · Lõi sáng ấm',
    particleHex: 0x7bc6e0,
    accentHex: '#7ccae6',
    sound: 'glass',
  },
  {
    id: 'sand',
    key: 10,
    name: 'Khối Cát',
    shortName: 'Cát',
    materialNote: 'Cát vàng gợn sóng mịn & hạt thạch anh li ti',
    layersNote: 'Khối cát vuông vát cạnh · Hạt sỏi biển & gợn sóng',
    particleHex: 0xdcc58c,
    accentHex: '#e2cb91',
    sound: 'earth',
  },
  {
    id: 'snow',
    key: 11,
    name: 'Khối Tuyết',
    shortName: 'Tuyết',
    materialNote: 'Lớp tuyết trắng xốp rủ mềm trên nền đất lạnh',
    layersNote: 'Khối đất đá lạnh · Mũ tuyết vát cạnh · Tinh thể sương',
    particleHex: 0xe4eef7,
    accentHex: '#dce8f5',
    sound: 'earth',
  },
  {
    id: 'diamond_ore',
    key: 12,
    name: 'Kim Cương',
    shortName: 'K.Cương',
    materialNote: 'Đá bazan sẫm & tinh thể kim cương xanh phát sáng',
    layersNote: 'Lõi bazan · Viền đá sâu · Tinh thể kim cương PBR',
    particleHex: 0x45e0f0,
    accentHex: '#46dff0',
    sound: 'stone',
  },
  {
    id: 'crafting_table',
    key: 13,
    name: 'Bàn Chế Tạo',
    shortName: 'Bàn chế',
    materialNote: 'Mặt lưới 3×3 gỗ sồi & dụng cụ thợ treo bên hông',
    layersNote: 'Khối gỗ sồi · Mặt bàn chia 9 ô · Viền khung gỗ',
    particleHex: 0x9c673a,
    accentHex: '#b87d48',
    sound: 'wood',
  },
  {
    id: 'furnace',
    key: 14,
    name: 'Lò Nung',
    shortName: 'Lò nung',
    materialNote: 'Khối đá xẻ có cửa lò vòm rực than hồng & ống khói',
    layersNote: 'Thân đá vát cạnh · Khoang than phát sáng · Nắp khói',
    particleHex: 0x73787d,
    accentHex: '#f08a36',
    sound: 'stone',
  },
  {
    id: 'chest',
    key: 15,
    name: 'Rương Đồ',
    shortName: 'Rương',
    materialNote: 'Gỗ sồi ghép nẹp đai sắt rèn & khóa vàng nổi 3D',
    layersNote: 'Thân rương gỗ · Đai sắt viền · Nắp & chốt khóa vàng',
    particleHex: 0x9a6532,
    accentHex: '#d99e3b',
    sound: 'wood',
  },
  {
    id: 'cobblestone',
    key: 16,
    name: 'Đá Cuội',
    shortName: 'Cuội',
    materialNote: 'Viên cuội bo tròn xếp khít, khe vữa sâu & ánh rêu nhẹ',
    layersNote: 'Khối đá cuội vát cạnh · Viên cuội nổi · Mạch khe sâu',
    particleHex: 0x767c82,
    accentHex: '#8a9198',
    sound: 'stone',
  },
  {
    id: 'coal_ore',
    key: 17,
    name: 'Quặng Than',
    shortName: 'Than',
    materialNote: 'Đá vôi xám & tinh thể than đá đen bóng góc cạnh',
    layersNote: 'Lõi đá vôi · Khe nứt mịn · Mảnh than đá nổi 3D',
    particleHex: 0x26292e,
    accentHex: '#434952',
    sound: 'stone',
  },
  {
    id: 'iron_ore',
    key: 18,
    name: 'Quặng Sắt',
    shortName: 'Sắt',
    materialNote: 'Đá xám tự nhiên & mạch quặng sắt ánh đồng bạc ấm',
    layersNote: 'Lõi đá xám · Viền quặng · Tinh thể sắt thô ánh kim',
    particleHex: 0xc29c7e,
    accentHex: '#d4ae8e',
    sound: 'stone',
  },
  {
    id: 'emerald_ore',
    key: 19,
    name: 'Ngọc Lục Bảo',
    shortName: 'Ngọc',
    materialNote: 'Đá bazan sẫm & tinh thể ngọc lục bảo xanh phát sáng',
    layersNote: 'Lõi bazan · Mạch đá sâu · Tinh thể ngọc lục bảo PBR',
    particleHex: 0x24d16c,
    accentHex: '#2ee078',
    sound: 'stone',
  },
  {
    id: 'birch_log',
    key: 20,
    name: 'Gỗ Bạch Dương',
    shortName: 'B.Dương',
    materialNote: 'Vỏ trắng kem mượt với vệt ngang than & vân gỗ sáng',
    layersNote: 'Khối vỏ bạch dương vát cạnh · Lõi gỗ kem vân vòng',
    particleHex: 0xe6e1d5,
    accentHex: '#ece8dc',
    sound: 'wood',
  },
  {
    id: 'brick',
    key: 21,
    name: 'Gạch Đỏ',
    shortName: 'Gạch đỏ',
    materialNote: 'Gạch đất nung đỏ ấm xếp so le trên mạch vữa sáng',
    layersNote: 'Lõi vữa sáng · Hàng gạch đất nung 3D · Nắp gạch trên',
    particleHex: 0xb34c3b,
    accentHex: '#c95a46',
    sound: 'stone',
  },
  {
    id: 'bookshelf',
    key: 22,
    name: 'Kệ Sách',
    shortName: 'Kệ sách',
    materialNote: 'Tủ gỗ sồi hai tầng chứa sách bìa da màu & gáy mạ vàng',
    layersNote: 'Khung tủ gỗ sồi · Hai ngăn sâu · Hàng sách bìa màu',
    particleHex: 0x9c6538,
    accentHex: '#c98842',
    sound: 'wood',
  },
  {
    id: 'pumpkin',
    key: 23,
    name: 'Bí Ngô Đèn',
    shortName: 'Bí ngô',
    materialNote: 'Vỏ bí cam chia múi dọc, cuống xanh & mặt khắc phát sáng',
    layersNote: 'Thân bí chia múi · Cuống dây xanh · Mắt miệng rực sáng',
    particleHex: 0xe37820,
    accentHex: '#f0862b',
    sound: 'wood',
  },
  {
    id: 'tnt',
    key: 24,
    name: 'Thuốc Nổ TNT',
    shortName: 'TNT',
    materialNote: 'Bó ống nổ đỏ rực, dải đai trắng in TNT & dây cháy chậm',
    layersNote: 'Bó ống thuốc nổ · Dải nhãn trắng TNT · Ngòi cháy trên đỉnh',
    particleHex: 0xd9362b,
    accentHex: '#e64236',
    sound: 'earth',
  },
  {
    id: 'basalt',
    key: 25,
    name: 'Đá Bazan',
    shortName: 'Bazan',
    materialNote: 'Đá núi lửa đen sẫm rắn chắc vùng Cao Nguyên Bazan',
    layersNote: 'Khối bazan sẫm vát cạnh · Khe rạn mảnh ánh khoáng',
    particleHex: 0x3b4048,
    accentHex: '#4f5661',
    sound: 'stone',
  },
  {
    id: 'mossy_stone_brick',
    key: 26,
    name: 'Gạch Đá Rêu',
    shortName: 'Đá rêu',
    materialNote: 'Gạch đá cổ phủ rêu xanh ẩm dùng trong Đền Rừng & Ngục Tối',
    layersNote: 'Hàng gạch cổ xẻ so le · Rêu xanh bám khe mạch vữa',
    particleHex: 0x5c7356,
    accentHex: '#6c8a62',
    sound: 'stone',
  },
  {
    id: 'mud',
    key: 27,
    name: 'Đất Bùn',
    shortName: 'Bùn',
    materialNote: 'Đất bùn ẩm sẫm màu rải rêu xanh đặc trưng Đầm Lầy Rêu',
    layersNote: 'Đất bùn mịn sẫm · Sỏi nhỏ & lớp rêu ẩm bề mặt',
    particleHex: 0x4d3f35,
    accentHex: '#635043',
    sound: 'earth',
  },
  {
    id: 'spruce_log',
    key: 28,
    name: 'Gỗ Thông',
    shortName: 'Thông',
    materialNote: 'Vỏ gỗ thông sẫm màu xù xì & lõi gỗ nâu đỏ ấm',
    layersNote: 'Vỏ thông rãnh sâu · Lõi gỗ vân vòng sẫm',
    particleHex: 0x4a3121,
    accentHex: '#66432d',
    sound: 'wood',
  },
] as const;

export const CORE_FOUR_BLOCKS: readonly BlockId[] = [
  'grass',
  'dirt',
  'oak_log',
  'leaves',
] as const;

export const BLOCK_MAP: Record<BlockId, BlockDef> = BLOCK_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<BlockId, BlockDef>,
);

export function isBlockId(id: string): id is BlockId {
  return id in BLOCK_MAP;
}
