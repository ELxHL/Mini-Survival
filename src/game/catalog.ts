import { BLOCK_LIST, type BlockId } from './blocks';

export type CatalogCategory = 'block' | 'npc' | 'tool' | 'item';

export type NpcId =
  | 'player'
  | 'villager'
  | 'sheep'
  | 'pig'
  | 'cow'
  | 'zombie'
  | 'skeleton'
  | 'slime'
  | 'spider'
  | 'creeper'
  | 'wraith'
  | 'golem'
  | 'wolf';
export type NpcGroup = 'hero' | 'villager' | 'animal' | 'monster';
export type AnimState = 'idle' | 'walk' | 'action';

export type ToolId = 'pickaxe' | 'axe' | 'sword' | 'shovel';
export type ToolTier = 'wood' | 'stone' | 'iron' | 'gold' | 'diamond';

export type ItemId = 'torch' | 'apple' | 'potion' | 'compass' | 'bread' | 'bed' | 'bow' | 'shield';
export type EntityId = NpcId | ToolId | ItemId;
export type AssetId = BlockId | EntityId;

export interface AssetDef {
  id: AssetId;
  category: CatalogCategory;
  group?: NpcGroup;
  key?: number;
  name: string;
  shortName: string;
  materialNote: string;
  layersNote: string;
  accentHex: string;
}

export interface ToolTierDef {
  id: ToolTier;
  label: string;
  shortLabel: string;
  swatchClass: string;
  bladeHex: string;
  edgeHex: string;
  hiltHex: string;
  desc: string;
}

export const TOOL_TIERS: readonly ToolTierDef[] = [
  {
    id: 'wood',
    label: 'Gỗ',
    shortLabel: 'Gỗ',
    swatchClass: 'bg-[#b8824c]',
    bladeHex: '#b8824c',
    edgeHex: '#d4a36e',
    hiltHex: '#634024',
    desc: 'gỗ sồi ấm buộc dây da',
  },
  {
    id: 'stone',
    label: 'Đá',
    shortLabel: 'Đá',
    swatchClass: 'bg-[#8d9399]',
    bladeHex: '#8d9399',
    edgeHex: '#b5bcc2',
    hiltHex: '#595f66',
    desc: 'đá mài vát cạnh buộc thừng',
  },
  {
    id: 'iron',
    label: 'Sắt',
    shortLabel: 'Sắt',
    swatchClass: 'bg-[#d2d9e0]',
    bladeHex: '#cfd6de',
    edgeHex: '#f0f4f8',
    hiltHex: '#525a63',
    desc: 'thép rèn đánh bóng ánh kim',
  },
  {
    id: 'gold',
    label: 'Vàng',
    shortLabel: 'Vàng',
    swatchClass: 'bg-[#f5c443]',
    bladeHex: '#f4be37',
    edgeHex: '#ffe58f',
    hiltHex: '#8f6218',
    desc: 'vàng ròng ánh kim PBR sáng bóng',
  },
  {
    id: 'diamond',
    label: 'Kim cương',
    shortLabel: 'K.Cương',
    swatchClass: 'bg-[#3de0f2]',
    bladeHex: '#3de0f2',
    edgeHex: '#aef8ff',
    hiltHex: '#1c6d7d',
    desc: 'tinh thể kim cương xanh phát sáng',
  },
];

export const TOOL_TIER_MAP: Record<ToolTier, ToolTierDef> = TOOL_TIERS.reduce(
  (acc, t) => {
    acc[t.id] = t;
    return acc;
  },
  {} as Record<ToolTier, ToolTierDef>,
);

const TOOL_BASE_NAMES: Record<ToolId, string> = {
  pickaxe: 'Cúp',
  axe: 'Rìu',
  sword: 'Kiếm',
  shovel: 'Xẻng',
};

const TOOL_TIER_TITLE: Record<ToolTier, string> = {
  wood: 'Gỗ',
  stone: 'Đá',
  iron: 'Sắt',
  gold: 'Vàng',
  diamond: 'Kim Cương',
};

export function getToolDisplayName(toolId: ToolId, tier: ToolTier): string {
  return `${TOOL_BASE_NAMES[toolId]} ${TOOL_TIER_TITLE[tier]}`;
}

export function getToolMaterialNote(toolId: ToolId, tier: ToolTier): string {
  const tierDesc = TOOL_TIER_MAP[tier].desc;
  switch (toolId) {
    case 'pickaxe':
      return `Cán gỗ bọc da & lưỡi cúp cong hai đầu bằng ${tierDesc}`;
    case 'axe':
      return `Cán gỗ chắc tay, cổ siết & lưỡi rìu bản rộng bằng ${tierDesc}`;
    case 'sword':
      return `Chuôi bọc da, chắn tay cánh chim & lưỡi kiếm vát bằng ${tierDesc}`;
    case 'shovel':
      return `Cán gỗ có quai chữ T & lưỡi xẻng bo tròn bằng ${tierDesc}`;
  }
}

export const ANIM_OPTIONS: ReadonlyArray<{ id: AnimState; label: string }> = [
  { id: 'idle', label: 'Đứng' },
  { id: 'walk', label: 'Đi' },
  { id: 'action', label: 'Hành động' },
];

export const NPC_GROUP_LABELS: Record<NpcGroup, string> = {
  hero: 'Người chơi',
  villager: 'Dân làng',
  animal: 'Động vật',
  monster: 'Quái vật',
};

export const CATEGORY_TABS: ReadonlyArray<{
  id: CatalogCategory;
  label: string;
  shortLabel: string;
}> = [
  { id: 'block', label: 'Khối', shortLabel: 'Khối' },
  { id: 'npc', label: 'Nhân vật', shortLabel: 'Nhân vật' },
  { id: 'tool', label: 'Công cụ', shortLabel: 'Công cụ' },
  { id: 'item', label: 'Vật phẩm', shortLabel: 'Đồ' },
];

export const NPC_LIST: readonly AssetDef[] = [
  {
    id: 'player',
    category: 'npc',
    group: 'hero',
    key: 1,
    name: 'Người Chơi',
    shortName: 'Player',
    materialNote: 'Áo cổ bẻ xanh ngọc, balo da cuộn chăn, thắt lưng vàng & khớp chuyển động',
    layersNote: 'Tóc & đầu biểu cảm · Áo & balo da · Tay khớp vai · Chân & ủng',
    accentHex: '#3c96b0',
  },
  {
    id: 'villager',
    category: 'npc',
    group: 'villager',
    key: 2,
    name: 'Dân Làng',
    shortName: 'Dân làng',
    materialNote: 'Nông dân thân thiện đội mũ rơm nơ đỏ, áo gile nâu & tạp dề kem',
    layersNote: 'Mũ rơm rộng vành · Đầu có mắt sáng · Áo & tạp dề · Tay chân khớp',
    accentHex: '#c88c4b',
  },
  {
    id: 'sheep',
    category: 'npc',
    group: 'animal',
    key: 3,
    name: 'Cừu Trắng',
    shortName: 'Cừu',
    materialNote: 'Bộ lông xốp nhiều múi, tai rủ lòng hồng, đuôi bông & 4 chân có khớp',
    layersNote: 'Thân lông xốp · Đầu & đôi tai rủ · Đuôi bông · Bốn chân móng',
    accentHex: '#ece5d6',
  },
  {
    id: 'pig',
    category: 'npc',
    group: 'animal',
    key: 4,
    name: 'Heo Hồng',
    shortName: 'Heo',
    materialNote: 'Thân hồng đào bầu bĩnh, mõm vát cạnh, tai cụp & đuôi xoăn nhỏ',
    layersNote: 'Thân hồng bo tròn · Đầu & mõm · Đôi tai cụp · Bốn chân khớp',
    accentHex: '#f09ba8',
  },
  {
    id: 'cow',
    category: 'npc',
    group: 'animal',
    key: 5,
    name: 'Bò Sữa',
    shortName: 'Bò',
    materialNote: 'Bộ lông kem đốm nâu đậm, cặp sừng cong nhạt, mõm hồng & đuôi ve vẩy',
    layersNote: 'Thân đốm nâu kem · Đầu có sừng · Mõm hồng & tai · Bốn chân khớp',
    accentHex: '#7d563c',
  },
  {
    id: 'zombie',
    category: 'npc',
    group: 'monster',
    key: 6,
    name: 'Thây Ma',
    shortName: 'Thây ma',
    materialNote: 'Da xanh rêu, áo xanh rách, mắt hổ phách phát sáng & dáng đi lảo đảo',
    layersNote: 'Đầu mắt sáng · Thân áo rách · Tay giơ trước khớp · Chân quần xanh',
    accentHex: '#5e964a',
  },
  {
    id: 'skeleton',
    category: 'npc',
    group: 'monster',
    key: 7,
    name: 'Xương Khô',
    shortName: 'Xương',
    materialNote: 'Khung xương ngà thanh mảnh, lồng ngực sườn, ống tên da & cung gỗ cong',
    layersNote: 'Hộp sọ hốc mắt · Lồng xương sườn · Tay cầm cung · Ống tên & chân',
    accentHex: '#dcd6c8',
  },
  {
    id: 'slime',
    category: 'npc',
    group: 'monster',
    key: 8,
    name: 'Slime Xanh',
    shortName: 'Slime',
    materialNote: 'Vỏ thạch ngọc lục bảo trong bóng, bọt khí nổi & lõi sáng nảy đàn hồi',
    layersNote: 'Vỏ thạch trong suốt · Lõi nhân & bọt khí · Đôi mắt bóng sáng',
    accentHex: '#5fd45b',
  },
  {
    id: 'spider',
    category: 'npc',
    group: 'monster',
    key: 9,
    name: 'Nhện Hang',
    shortName: 'Nhện',
    materialNote: 'Thân thấp đen ánh tím, 8 chân khớp nhanh nhẹn & mắt đỏ rực trong bóng tối',
    layersNote: 'Đầu bụng bóng · Bốn cặp chân khớp · Cụm mắt đỏ phát sáng',
    accentHex: '#b33b42',
  },
  {
    id: 'creeper',
    category: 'npc',
    group: 'monster',
    name: 'Creeper',
    shortName: 'Creeper',
    materialNote: 'Thân xanh rêu lốm đốm, áp sát sẽ nhấp nháy phình to rồi phát nổ',
    layersNote: 'Đầu nét buồn · Thân cao 4 chân · Hiệu ứng chớp trắng khi kích nổ',
    accentHex: '#50b848',
  },
  {
    id: 'wraith',
    category: 'npc',
    group: 'monster',
    name: 'Bóng Ma',
    shortName: 'Bóng ma',
    materialNote: 'Lơ lửng chậm rãi trong đêm tối, áo choàng rách sẫm & đôi mắt xanh ma mị',
    layersNote: 'Mũ trùm rách · Đuôi khói bay · Đôi mắt phát sáng xanh lam',
    accentHex: '#5bc7f2',
  },
  {
    id: 'golem',
    category: 'npc',
    group: 'monster',
    key: 10,
    name: 'Golem Đá',
    shortName: 'Golem',
    materialNote: 'Mini-Boss trấn giữ Ngục Tối & Đền Rừng Cổ, thân đá rêu khổng lồ & lõi ngọc phát sáng',
    layersNote: 'Vai đá rêu rộng · Lõi tinh thể ngọc · Hai tay nặng nện đất',
    accentHex: '#35db99',
  },
  {
    id: 'wolf',
    category: 'npc',
    group: 'animal',
    key: 11,
    name: 'Sói Hoang',
    shortName: 'Sói',
    materialNote: 'Sinh vật trung lập ở Rừng Thông & Rừng Sồi — cho ăn táo/bánh mì để đi theo hỗ trợ',
    layersNote: 'Bộ lông xám bạc · Tai nhọn & mõm · Đuôi xù chuyển động',
    accentHex: '#a9b4bd',
  },
];

export const TOOL_LIST: readonly AssetDef[] = [
  {
    id: 'pickaxe',
    category: 'tool',
    key: 1,
    name: 'Cúp Kim Cương',
    shortName: 'Cúp',
    materialNote: getToolMaterialNote('pickaxe', 'diamond'),
    layersNote: 'Lưỡi cúp cong 5 đốt · Cổ siết · Cán gỗ sồi & tay cầm bọc da',
    accentHex: '#46dff0',
  },
  {
    id: 'axe',
    category: 'tool',
    key: 2,
    name: 'Rìu Kim Cương',
    shortName: 'Rìu',
    materialNote: getToolMaterialNote('axe', 'diamond'),
    layersNote: 'Lưỡi rìu bản rộng vát mép · Đai siết · Cán gỗ sồi & bọc da',
    accentHex: '#b8c0c8',
  },
  {
    id: 'sword',
    category: 'tool',
    key: 3,
    name: 'Kiếm Kim Cương',
    shortName: 'Kiếm',
    materialNote: getToolMaterialNote('sword', 'diamond'),
    layersNote: 'Lưỡi kiếm gân nổi · Chắn tay cánh chim · Chuôi da & chóp tròn',
    accentHex: '#f5c443',
  },
  {
    id: 'shovel',
    category: 'tool',
    key: 4,
    name: 'Xẻng Kim Cương',
    shortName: 'Xẻng',
    materialNote: getToolMaterialNote('shovel', 'diamond'),
    layersNote: 'Lưỡi xẻng bo tròn · Cổ nối · Cán gỗ dài & quai cầm chữ T',
    accentHex: '#9da6ae',
  },
];

export const ITEM_LIST: readonly AssetDef[] = [
  {
    id: 'torch',
    category: 'item',
    key: 1,
    name: 'Đuốc Sáng',
    shortName: 'Đuốc',
    materialNote: 'Thân gỗ sồi cháy đầu, đai sắt & ngọn lửa 3D ấm áp',
    layersNote: 'Ngọn lửa hai lớp · Đầu than phát sáng · Đai sắt & cán gỗ',
    accentHex: '#ff9d3b',
  },
  {
    id: 'apple',
    category: 'item',
    key: 2,
    name: 'Táo Đỏ',
    shortName: 'Táo',
    materialNote: 'Vỏ táo đỏ mọng phủ bóng, cuống gỗ cong & lá xanh non',
    layersNote: 'Quả táo đỏ bóng · Cuống gỗ · Chiếc lá xanh',
    accentHex: '#e04238',
  },
  {
    id: 'potion',
    category: 'item',
    key: 3,
    name: 'Bình Máu',
    shortName: 'Bình máu',
    materialNote: 'Bình thủy tinh trong suốt, dung dịch ruby & nút bần gỗ',
    layersNote: 'Nút bần & cổ đồng · Vỏ bình kính · Dung dịch ruby sáng',
    accentHex: '#e83b66',
  },
  {
    id: 'compass',
    category: 'item',
    key: 4,
    name: 'La Bàn',
    shortName: 'La bàn',
    materialNote: 'Vỏ đồng thau vát tròn, mặt ngà & kim từ tính đỏ xoay nhẹ',
    layersNote: 'Mặt kính · Kim đỏ · Đĩa số · Vỏ đồng & móc treo',
    accentHex: '#d9a441',
  },
  {
    id: 'bread',
    category: 'item',
    key: 5,
    name: 'Bánh Mì',
    shortName: 'Bánh mì',
    materialNote: 'Ổ bánh nướng vàng ươm với 3 đường khía rắc bột trắng',
    layersNote: 'Thân bánh nướng · Ba đường khía rắc bột · Đế bánh',
    accentHex: '#d99a4a',
  },
  {
    id: 'bed',
    category: 'item',
    key: 6,
    name: 'Giường Ngủ',
    shortName: 'Giường',
    materialNote: 'Khung gỗ sồi ấm, chăn len đỏ êm & gối bông trắng — nhấn ban đêm để ngủ sang sáng',
    layersNote: 'Khung gỗ sồi · Nệm & chăn len đỏ · Gối bông trắng',
    accentHex: '#d9423a',
  },
  {
    id: 'bow',
    category: 'item',
    key: 7,
    name: 'Cung Tên',
    shortName: 'Cung',
    materialNote: 'Cung gỗ sồi uốn cong & dây căng bắn tên tầm xa chống Creeper và quái nhanh',
    layersNote: 'Thân cung cong gỗ sồi · Bọc da cầm tay · Dây cung & mũi tên',
    accentHex: '#c48f50',
  },
  {
    id: 'shield',
    category: 'item',
    key: 8,
    name: 'Khiên Cơ Bản',
    shortName: 'Khiên',
    materialNote: 'Khiên gỗ viền sắt giảm sát thương cận chiến & chống sốc vụ nổ Creeper',
    layersNote: 'Tấm gỗ sồi dày · Viền thép rèn · Chốt tròn đồng tâm',
    accentHex: '#8d99a6',
  },
];

export const ALL_ASSETS: readonly AssetDef[] = [
  ...BLOCK_LIST.map<AssetDef>((b) => ({
    id: b.id,
    category: 'block',
    key: b.key <= 9 ? b.key : undefined,
    name: b.name,
    shortName: b.shortName,
    materialNote: b.materialNote,
    layersNote: b.layersNote,
    accentHex: b.accentHex,
  })),
  ...NPC_LIST,
  ...TOOL_LIST,
  ...ITEM_LIST,
];

export const ASSET_MAP: Record<AssetId, AssetDef> = ALL_ASSETS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<AssetId, AssetDef>,
);

export const ASSETS_BY_CATEGORY: Record<CatalogCategory, readonly AssetDef[]> = {
  block: ALL_ASSETS.filter((a) => a.category === 'block'),
  npc: NPC_LIST,
  tool: TOOL_LIST,
  item: ITEM_LIST,
};

export const FEATURED_FOUR: Record<CatalogCategory, readonly AssetId[]> = {
  block: ['grass', 'dirt', 'oak_log', 'leaves'],
  npc: ['player', 'villager', 'sheep', 'zombie'],
  tool: ['pickaxe', 'axe', 'sword', 'shovel'],
  item: ['torch', 'apple', 'potion', 'compass'],
};

export const FEATURED_NPC_ALT: readonly NpcId[] = [
  'pig',
  'cow',
  'skeleton',
  'slime',
];

export function isNpcId(id: string): id is NpcId {
  return (
    id === 'player' ||
    id === 'villager' ||
    id === 'sheep' ||
    id === 'pig' ||
    id === 'cow' ||
    id === 'zombie' ||
    id === 'skeleton' ||
    id === 'slime' ||
    id === 'spider' ||
    id === 'creeper' ||
    id === 'wraith' ||
    id === 'golem' ||
    id === 'wolf'
  );
}

export function isToolId(id: string): id is ToolId {
  return id === 'pickaxe' || id === 'axe' || id === 'sword' || id === 'shovel';
}

export function isEntityId(id: string): id is EntityId {
  return (
    isNpcId(id) ||
    isToolId(id) ||
    id === 'torch' ||
    id === 'apple' ||
    id === 'potion' ||
    id === 'compass' ||
    id === 'bread' ||
    id === 'bed' ||
    id === 'bow' ||
    id === 'shield'
  );
}
