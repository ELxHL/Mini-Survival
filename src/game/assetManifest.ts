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
  props: {
    treeOak: './assets/game/props/tree-oak.webp',
    treeBlossom: './assets/game/props/tree-blossom.webp',
    treePine: './assets/game/props/tree-pine.webp',
    rock: './assets/game/props/prop-rock.webp',
    fence: './assets/game/props/prop-fence.webp',
    ruin: './assets/game/props/prop-ruin.webp',
    bushDaisy: './assets/game/props/bush-daisy.webp',
    flowersTuft: './assets/game/props/flowers-tuft.webp',
    shrubStones: './assets/game/props/shrub-stones.webp',
    cottageHut: './assets/game/props/cottage-hut.webp',
    signpostLogs: './assets/game/props/signpost-logs.webp',
    fernsReeds: './assets/game/props/ferns-reeds.webp',
  },
} as const;

export type AssetPropId = keyof typeof GAME_ASSETS.props;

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
  ...Object.values(GAME_ASSETS.arena),
  ...Object.values(GAME_ASSETS.props),
];

export const ALL_GAME_ASSET_URLS: readonly string[] = [
  ...LOBBY_ASSET_URLS,
  ...MAP_ASSET_URLS,
  ...ARENA_ASSET_URLS,
];
