/**
 * External WebP asset manifest (zero base64 data inlining).
 * All files live in /public/assets/game/ and are cached offline by /public/sw.js.
 */
export const GAME_ASSETS = {
  bg: {
    lobbyWinter: './assets/game/bg/lobby-winter.webp',
    zone1: './assets/game/bg/zone-1.webp',
    zone2: './assets/game/bg/zone-2.webp',
    zone3: './assets/game/bg/zone-3.webp',
    arenaMeadow: './assets/game/bg/arena-meadow.webp',
    arenaAutumn: './assets/game/bg/arena-autumn.webp',
    arenaValley: './assets/game/bg/arena-valley.webp',
    arenaRuins: './assets/game/bg/arena-ruins.webp',
    arenaHighland: './assets/game/bg/arena-highland.webp',
    arenaSunset: './assets/game/bg/arena-sunset.webp',
    arenaBamboo: './assets/game/bg/arena-bamboo.webp',
    arenaCoast: './assets/game/bg/arena-coast.webp',
    arenaCanyon: './assets/game/bg/arena-canyon.webp',
    arenaBlossom: './assets/game/bg/arena-blossom.webp',
    stageRealVillage: './assets/game/bg/stage-real-village.webp',
    stageRealBlossom: './assets/game/bg/stage-real-blossom.webp',
    stageRealAutumn: './assets/game/bg/stage-real-autumn.webp',
    stageBoss20: './assets/game/bg/stage-boss-20.webp',
    stageBoss35: './assets/game/bg/stage-boss-35.webp',
    stageBoss50: './assets/game/bg/stage-boss-50.webp',
  },
  hud: {
    play: './assets/game/hud/btn-play.webp',
    team: './assets/game/hud/btn-team.webp',
    upgrade: './assets/game/hud/btn-upgrade.webp',
    summon: './assets/game/hud/btn-summon.webp',
    shop: './assets/game/hud/btn-shop.webp',
    quest: './assets/game/hud/btn-quest.webp',
  },
  ui: {
    plateNavy: './assets/game/ui/plate-navy.webp',
    plateGreen: './assets/game/ui/plate-green.webp',
    plateRed: './assets/game/ui/plate-red.webp',
  },
  arena: {
    towerPad: './assets/game/arena/tower-pad.webp',
    spawnGate: './assets/game/arena/spawn-gate.webp',
    castleBase: './assets/game/arena/castle-base.webp',
    roadTexture: './assets/game/arena/road-texture.webp',
  },
  textures: {
    grass: './assets/game/textures/grass.webp',
    autumn: './assets/game/textures/autumn.webp',
    desert: './assets/game/textures/desert.webp',
    snow: './assets/game/textures/snow.webp',
    swamp: './assets/game/textures/swamp.webp',
    volcanic: './assets/game/textures/volcanic.webp',
    water: './assets/game/textures/water.webp',
    lava: './assets/game/textures/lava.webp',
    roadDirt: './assets/game/textures/road-dirt.webp',
    roadStone: './assets/game/textures/road-stone.webp',
  },
  towers: {
    archer: './assets/game/towers/tower-archer.webp',
    cannon: './assets/game/towers/tower-cannon.webp',
    mage: './assets/game/towers/tower-mage.webp',
  },
  defenders: {
    archer: './assets/game/defenders/defender-archer.webp',
    gunner: './assets/game/defenders/defender-gunner.webp',
    cannon: './assets/game/defenders/defender-cannon.webp',
    mage: './assets/game/defenders/defender-mage.webp',
  },
  enemies: {
    coral: './assets/game/enemies/enemy-slime.webp',
    amber: './assets/game/enemies/enemy-goblin.webp',
    teal: './assets/game/enemies/enemy-orc.webp',
    violet: './assets/game/enemies/enemy-golem.webp',
  },
  props: {
    treeOak: './assets/game/props/tree-oak.webp',
    treeBlossom: './assets/game/props/tree-blossom.webp',
    treePine: './assets/game/props/tree-pine.webp',
    autumnTree: './assets/game/props/autumn-tree.webp',
    bushDaisy: './assets/game/props/bush-daisy.webp',
    flowersTuft: './assets/game/props/flowers-tuft.webp',
    shrubStones: './assets/game/props/shrub-stones.webp',
    fernsReeds: './assets/game/props/ferns-reeds.webp',
    mushrooms: './assets/game/props/mushrooms.webp',
    cottageHut: './assets/game/props/cottage-hut.webp',
    windmill: './assets/game/props/windmill.webp',
    wishingWell: './assets/game/props/wishing-well.webp',
    haystack: './assets/game/props/haystack.webp',
    pumpkinPatch: './assets/game/props/pumpkin-patch.webp',
    scoutTent: './assets/game/props/scout-tent.webp',
    campfire: './assets/game/props/campfire.webp',
    lanternPost: './assets/game/props/lantern-post.webp',
    signpostLogs: './assets/game/props/signpost-logs.webp',
    fence: './assets/game/props/prop-fence.webp',
    rock: './assets/game/props/prop-rock.webp',
    ruin: './assets/game/props/prop-ruin.webp',
    obelisk: './assets/game/props/obelisk.webp',
    stoneBench: './assets/game/props/stone-bench.webp',
    lilyPond: './assets/game/props/lily-pond.webp',
    cactusSaguaro: './assets/game/props/cactus-saguaro.webp',
    snowPine: './assets/game/props/snow-pine.webp',
    crystalCluster: './assets/game/props/crystal-cluster.webp',
    lavaRock: './assets/game/props/lava-rock.webp',
    swampWillow: './assets/game/props/swamp-willow.webp',
    logStump: './assets/game/props/log-stump.webp',
  },
} as const;

export type AssetPropId = keyof typeof GAME_ASSETS.props;
export type PropCategory = 'nature' | 'village' | 'stone';

export interface PropCatalogItem {
  id: AssetPropId;
  label: string;
  category: PropCategory;
  w: number;
  h: number;
  isGroundDetail?: boolean;
}

export const PROP_CATALOG: readonly PropCatalogItem[] = [
  // Cây & hoa (13)
  { id: 'treeOak', label: 'Cây sồi', category: 'nature', w: 78, h: 86 },
  { id: 'treeBlossom', label: 'Cây hoa', category: 'nature', w: 74, h: 84 },
  { id: 'treePine', label: 'Cây thông', category: 'nature', w: 64, h: 88 },
  { id: 'snowPine', label: 'Thông tuyết', category: 'nature', w: 72, h: 92 },
  { id: 'autumnTree', label: 'Cây phong vàng', category: 'nature', w: 76, h: 84 },
  { id: 'swampWillow', label: 'Liễu đầm lầy', category: 'nature', w: 86, h: 92 },
  { id: 'cactusSaguaro', label: 'Xương rồng', category: 'nature', w: 58, h: 78 },
  { id: 'logStump', label: 'Gốc cây nấm', category: 'nature', w: 66, h: 54 },
  { id: 'bushDaisy', label: 'Bụi hoa cúc', category: 'nature', w: 72, h: 46, isGroundDetail: true },
  { id: 'flowersTuft', label: 'Khóm hoa dại', category: 'nature', w: 58, h: 38, isGroundDetail: true },
  { id: 'shrubStones', label: 'Bụi rêu đá', category: 'nature', w: 60, h: 40, isGroundDetail: true },
  { id: 'fernsReeds', label: 'Dương xỉ', category: 'nature', w: 62, h: 48, isGroundDetail: true },
  { id: 'mushrooms', label: 'Cụm nấm đỏ', category: 'nature', w: 62, h: 48, isGroundDetail: true },

  // Làng & trại (10)
  { id: 'cottageHut', label: 'Nhà tranh', category: 'village', w: 82, h: 82 },
  { id: 'windmill', label: 'Cối xay gió', category: 'village', w: 76, h: 102 },
  { id: 'wishingWell', label: 'Giếng đá', category: 'village', w: 62, h: 82 },
  { id: 'haystack', label: 'Đống rơm', category: 'village', w: 66, h: 60 },
  { id: 'pumpkinPatch', label: 'Ruộng bí ngô', category: 'village', w: 78, h: 52, isGroundDetail: true },
  { id: 'scoutTent', label: 'Lều trinh sát', category: 'village', w: 82, h: 62 },
  { id: 'campfire', label: 'Lửa trại', category: 'village', w: 74, h: 40, isGroundDetail: true },
  { id: 'lanternPost', label: 'Cột đèn gỗ', category: 'village', w: 40, h: 86 },
  { id: 'signpostLogs', label: 'Biển chỉ đường', category: 'village', w: 74, h: 68 },
  { id: 'fence', label: 'Hàng rào gỗ', category: 'village', w: 68, h: 56 },

  // Đá, khoáng & nước (7)
  { id: 'lilyPond', label: 'Hồ sen xanh', category: 'stone', w: 96, h: 58, isGroundDetail: true },
  { id: 'rock', label: 'Cụm đá rêu', category: 'stone', w: 60, h: 52 },
  { id: 'lavaRock', label: 'Đá dung nham', category: 'stone', w: 68, h: 62 },
  { id: 'crystalCluster', label: 'Pha lê quặng', category: 'stone', w: 68, h: 72 },
  { id: 'ruin', label: 'Trụ đá cổ', category: 'stone', w: 50, h: 62 },
  { id: 'obelisk', label: 'Bia đá dây leo', category: 'stone', w: 44, h: 82 },
  { id: 'stoneBench', label: 'Ghế đá hoa', category: 'stone', w: 76, h: 50, isGroundDetail: true },
] as const;

export const PROP_META: Record<AssetPropId, PropCatalogItem> = PROP_CATALOG.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<AssetPropId, PropCatalogItem>,
);

export const LOBBY_ASSET_URLS: readonly string[] = [
  GAME_ASSETS.bg.lobbyWinter,
  ...Object.values(GAME_ASSETS.hud),
];

export const MAP_ASSET_URLS: readonly string[] = [
  GAME_ASSETS.bg.zone1,
  GAME_ASSETS.bg.zone2,
  GAME_ASSETS.bg.zone3,
  ...Object.values(GAME_ASSETS.ui),
];

export const ARENA_ASSET_URLS: readonly string[] = [
  GAME_ASSETS.bg.arenaMeadow,
  GAME_ASSETS.bg.arenaAutumn,
  GAME_ASSETS.bg.arenaValley,
  GAME_ASSETS.bg.arenaRuins,
  GAME_ASSETS.bg.arenaHighland,
  GAME_ASSETS.bg.arenaSunset,
  GAME_ASSETS.bg.arenaBamboo,
  GAME_ASSETS.bg.arenaCoast,
  GAME_ASSETS.bg.arenaCanyon,
  GAME_ASSETS.bg.arenaBlossom,
  GAME_ASSETS.bg.stageRealVillage,
  GAME_ASSETS.bg.stageRealBlossom,
  GAME_ASSETS.bg.stageRealAutumn,
  GAME_ASSETS.bg.stageBoss20,
  GAME_ASSETS.bg.stageBoss35,
  GAME_ASSETS.bg.stageBoss50,
  ...Object.values(GAME_ASSETS.arena),
  ...Object.values(GAME_ASSETS.textures),
  ...Object.values(GAME_ASSETS.towers),
  ...Object.values(GAME_ASSETS.defenders),
  ...Object.values(GAME_ASSETS.enemies),
  ...Object.values(GAME_ASSETS.props),
];

export const ALL_GAME_ASSET_URLS: readonly string[] = [
  ...LOBBY_ASSET_URLS,
  ...MAP_ASSET_URLS,
  ...ARENA_ASSET_URLS,
];
