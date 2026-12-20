import { BLOCK_LIST, type BlockId } from './blocks';
import type { NpcId } from './catalog';

/**
 * Compact 1-byte voxel IDs for fast chunk-streamed generation, collision, and InstancedMesh rendering:
 *   0       = air
 *   1..28   = BLOCK_LIST[id - 1].id
 *   29      = water (non-solid, translucent)
 *   30      = bedrock (indestructible world floor at y = 0)
 *   31      = torch (non-solid glowing 3D safe-zone prop)
 *   32      = bed (cozy low-profile sleep & respawn block)
 *   33      = soul torch (blue eerie dungeon marker torch)
 *   34      = red torch (red eerie dungeon marker torch)
 */
export const CHUNK_SIZE = 16;
export const WORLD_HEIGHT = 64;
export const WATER_LEVEL = 28;
export const REGION_CHUNKS = 8; // 128×128m region grid so structures feel moderately rare and rewarding to discover

export const VOXEL_AIR = 0;
export const VOXEL_WATER = 29;
export const VOXEL_BEDROCK = 30;
export const VOXEL_TORCH = 31;
export const VOXEL_BED = 32;
export const VOXEL_SOUL_TORCH = 33;
export const VOXEL_RED_TORCH = 34;
export const VOXEL_COUNT = 35;

export function isTorchVoxel(v: number): boolean {
  return v === VOXEL_TORCH || v === VOXEL_SOUL_TORCH || v === VOXEL_RED_TORCH;
}

export const BLOCK_TO_VOXEL: Record<BlockId, number> = (() => {
  const map = {} as Record<BlockId, number>;
  BLOCK_LIST.forEach((b, i) => {
    map[b.id] = i + 1;
  });
  return map;
})();

export const VOXEL_TO_BLOCK: ReadonlyArray<BlockId | null> = (() => {
  const arr: Array<BlockId | null> = new Array(VOXEL_COUNT).fill(null);
  BLOCK_LIST.forEach((b, i) => {
    arr[i + 1] = b.id;
  });
  return arr;
})();

const V = {
  AIR: VOXEL_AIR,
  GRASS: BLOCK_TO_VOXEL.grass,
  DIRT: BLOCK_TO_VOXEL.dirt,
  OAK_LOG: BLOCK_TO_VOXEL.oak_log,
  LEAVES: BLOCK_TO_VOXEL.leaves,
  OAK_PLANK: BLOCK_TO_VOXEL.oak_plank,
  STONE: BLOCK_TO_VOXEL.stone,
  STONE_BRICK: BLOCK_TO_VOXEL.stone_brick,
  GOLD_ORE: BLOCK_TO_VOXEL.gold_ore,
  GLASS: BLOCK_TO_VOXEL.glass,
  SAND: BLOCK_TO_VOXEL.sand,
  SNOW: BLOCK_TO_VOXEL.snow,
  DIAMOND_ORE: BLOCK_TO_VOXEL.diamond_ore,
  CRAFTING: BLOCK_TO_VOXEL.crafting_table,
  FURNACE: BLOCK_TO_VOXEL.furnace,
  CHEST: BLOCK_TO_VOXEL.chest,
  COBBLE: BLOCK_TO_VOXEL.cobblestone,
  COAL_ORE: BLOCK_TO_VOXEL.coal_ore,
  IRON_ORE: BLOCK_TO_VOXEL.iron_ore,
  EMERALD_ORE: BLOCK_TO_VOXEL.emerald_ore,
  BIRCH_LOG: BLOCK_TO_VOXEL.birch_log,
  BRICK: BLOCK_TO_VOXEL.brick,
  BOOKSHELF: BLOCK_TO_VOXEL.bookshelf,
  PUMPKIN: BLOCK_TO_VOXEL.pumpkin,
  TNT: BLOCK_TO_VOXEL.tnt,
  BASALT: BLOCK_TO_VOXEL.basalt,
  MOSSY_BRICK: BLOCK_TO_VOXEL.mossy_stone_brick,
  MUD: BLOCK_TO_VOXEL.mud,
  SPRUCE_LOG: BLOCK_TO_VOXEL.spruce_log,
  WATER: VOXEL_WATER,
  BEDROCK: VOXEL_BEDROCK,
  TORCH: VOXEL_TORCH,
  SOUL_TORCH: VOXEL_SOUL_TORCH,
  RED_TORCH: VOXEL_RED_TORCH,
  BED: VOXEL_BED,
} as const;

export type SurvivalMode = 'survival' | 'creative';
export type BiomeId =
  | 'plains'
  | 'forest'
  | 'birch_forest'
  | 'desert'
  | 'mountains'
  | 'tundra'
  | 'highlands'
  | 'swamp'
  | 'jungle'
  | 'basalt_highlands'
  | 'taiga';
export type BiomePreset = 'random' | BiomeId;
export type WorldSize = 'small' | 'medium';

export interface WorldConfig {
  seed: number;
  biome: BiomePreset;
  size: WorldSize;
  caves: boolean;
  structures: boolean;
}

export interface WorldStructureMarker {
  kind:
    | 'village'
    | 'watchtower'
    | 'ruin'
    | 'mine'
    | 'pyramid'
    | 'cabin'
    | 'jungle_temple'
    | 'dungeon'
    | 'witch_hut'
    | 'outpost'
    | 'desert_oasis';
  label: string;
  x: number;
  y: number;
  z: number;
}

export interface WorldMobSpawn {
  id: NpcId;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hostile: boolean;
}

export interface WorldChunk {
  key: string;
  cx: number;
  cz: number;
  data: Uint8Array;
  torches: Array<{ x: number; y: number; z: number }>;
  chests: Array<{ x: number; y: number; z: number }>;
  structures: WorldStructureMarker[];
  mobSpawns: WorldMobSpawn[];
  exposedByVoxel: number[][];
  dirtyExposed: boolean;
  lastTouched: number;
  mobsSpawned: boolean;
}

export interface VoxelWorld {
  sizeX: number;
  sizeY: number;
  sizeZ: number;
  halfSize: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  waterLevel: number;
  climateOffsetX: number;
  climateOffsetZ: number;
  spawn: { x: number; y: number; z: number; yaw: number };
  panoramaCenter: { x: number; y: number; z: number };
  chunks: Map<string, WorldChunk>;
  edits: Map<string, number>;
  /** Aggregated lists across currently active/loaded chunks */
  structures: WorldStructureMarker[];
  torches: Array<{ x: number; y: number; z: number }>;
  chests: Array<{ x: number; y: number; z: number }>;
  mobSpawns: WorldMobSpawn[];
  config: WorldConfig;
  touchSeq: number;
}

export interface VoxelRayHit {
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
  voxel: number;
  distance: number;
}

export function isSolidVoxel(v: number): boolean {
  return v !== VOXEL_AIR && v !== VOXEL_WATER && !isTorchVoxel(v);
}

export function isTransparentVoxel(v: number): boolean {
  return (
    v === VOXEL_AIR ||
    v === VOXEL_WATER ||
    isTorchVoxel(v) ||
    v === VOXEL_BED ||
    v === V.GLASS
  );
}

export function isBreakableVoxel(v: number): boolean {
  return v !== VOXEL_AIR && v !== VOXEL_WATER && v !== VOXEL_BEDROCK;
}

export function isNaturalGroundVoxel(v: number): boolean {
  return v === V.GRASS || v === V.SAND || v === V.SNOW || v === V.DIRT || v === V.MUD || v === V.BASALT;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function chunkKey(cx: number, cz: number): string {
  return `${cx},${cz}`;
}

export function worldToChunk(n: number): number {
  return Math.floor(n / CHUNK_SIZE);
}

export function localCoord(n: number): number {
  return ((n % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
}

export function localIndex(lx: number, y: number, lz: number): number {
  return (y * CHUNK_SIZE + lz) * CHUNK_SIZE + lx;
}

export function editKey(x: number, y: number, z: number): string {
  return `${x},${y},${z}`;
}

// =============================================================================
// High-Entropy Deterministic Hashing & Value Noise
// =============================================================================
function avalanche32(n: number): number {
  let x = n | 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d);
  x ^= x >>> 15;
  x = Math.imul(x, 0x846ca68b);
  x ^= x >>> 16;
  return x >>> 0;
}

export function hashSeedString(input: string): number {
  const trimmed = input.trim();
  if (!trimmed) return 42071;
  let h = 2166136261 >>> 0;
  for (let i = 0; i < trimmed.length; i++) {
    h ^= trimmed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (avalanche32(h) & 0x7fffffff) || 1;
}

export function mulberry32(seed: number): () => number {
  let a = avalanche32(seed);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2Int(ix: number, iz: number, seed: number): number {
  const n =
    Math.imul(ix | 0, 374761393) +
    Math.imul(iz | 0, 668265263) +
    Math.imul(seed | 0, 1442695041);
  return avalanche32(n);
}

function hash2(ix: number, iz: number, seed: number): number {
  return hash2Int(ix, iz, seed) / 4294967295;
}

function hash3(ix: number, iy: number, iz: number, seed: number): number {
  const n =
    Math.imul(ix | 0, 374761393) +
    Math.imul(iy | 0, 1274126177) +
    Math.imul(iz | 0, 668265263) +
    Math.imul(seed | 0, 1442695041);
  return avalanche32(n) / 4294967295;
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

function noise2(x: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = smooth(x - ix);
  const fz = smooth(z - iz);
  const a = hash2(ix, iz, seed);
  const b = hash2(ix + 1, iz, seed);
  const c = hash2(ix, iz + 1, seed);
  const d = hash2(ix + 1, iz + 1, seed);
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}

function fbm2(x: number, z: number, seed: number, octaves = 3): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += noise2(x * freq, z * freq, seed + i * 1013) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.02;
  }
  return sum / norm;
}

function noise3(x: number, y: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = smooth(x - ix);
  const fy = smooth(y - iy);
  const fz = smooth(z - iz);
  const n000 = hash3(ix, iy, iz, seed);
  const n100 = hash3(ix + 1, iy, iz, seed);
  const n010 = hash3(ix, iy + 1, iz, seed);
  const n110 = hash3(ix + 1, iy + 1, iz, seed);
  const n001 = hash3(ix, iy, iz + 1, seed);
  const n101 = hash3(ix + 1, iy, iz + 1, seed);
  const n011 = hash3(ix, iy + 1, iz + 1, seed);
  const n111 = hash3(ix + 1, iy + 1, iz + 1, seed);
  const nx00 = n000 + (n100 - n000) * fx;
  const nx10 = n010 + (n110 - n010) * fx;
  const nx01 = n001 + (n101 - n001) * fx;
  const nx11 = n011 + (n111 - n011) * fx;
  const nxy0 = nx00 + (nx10 - nx00) * fy;
  const nxy1 = nx01 + (nx11 - nx01) * fy;
  return nxy0 + (nxy1 - nxy0) * fz;
}

// =============================================================================
// Continuous Multi-Biome Climate & Terrain Field (7 Distinct Biomes)
// =============================================================================
export interface TerrainSample {
  biome: BiomeId;
  height: number;
  isRiver: boolean;
  isFrozen: boolean;
  temp: number;
  hum: number;
  cont: number;
}

function classifyBiome(temp: number, hum: number, cont: number): BiomeId {
  if (cont > 0.64) {
    if (temp > 0.58) return 'basalt_highlands';
    return temp > 0.43 ? 'highlands' : 'mountains';
  }
  if (temp < 0.28) return 'tundra';
  if (temp >= 0.28 && temp < 0.43 && hum >= 0.40) return 'taiga';
  if (temp > 0.62 && hum < 0.46) return 'desert';
  if (hum > 0.64 && temp >= 0.56) return 'jungle';
  if (hum > 0.57 && temp >= 0.43 && temp < 0.56) return 'swamp';
  if (hum > 0.49) {
    return temp >= 0.47 ? 'forest' : 'birch_forest';
  }
  return 'plains';
}

export function getBiomeAt(
  seed: number,
  wx: number,
  wz: number,
  offsetX = 0,
  offsetZ = 0,
): BiomeId {
  const sx = wx + offsetX;
  const sz = wz + offsetZ;
  const warpX = sx + (fbm2(sx * 0.0045, sz * 0.0045, seed + 17, 2) - 0.5) * 62;
  const warpZ = sz + (fbm2(sx * 0.0045, sz * 0.0045, seed + 89, 2) - 0.5) * 62;
  const rawT = fbm2(warpX * 0.0038, warpZ * 0.0038, seed + 311, 3);
  const rawH = fbm2(warpX * 0.0041, warpZ * 0.0041, seed + 617, 3);
  const rawC = fbm2(warpX * 0.0034, warpZ * 0.0034, seed + 947, 3);
  const temp = clamp((rawT - 0.5) * 2.15 + 0.5, 0, 1);
  const hum = clamp((rawH - 0.5) * 2.15 + 0.5, 0, 1);
  const cont = clamp((rawC - 0.5) * 2.15 + 0.5, 0, 1);
  return classifyBiome(temp, hum, cont);
}

export function getBiomeAtWorld(world: VoxelWorld, wx: number, wz: number): BiomeId {
  return getBiomeAt(world.config.seed, wx, wz, world.climateOffsetX, world.climateOffsetZ);
}

export function sampleTerrainColumn(
  seed: number,
  wx: number,
  wz: number,
  offsetX = 0,
  offsetZ = 0,
): TerrainSample {
  const sx = wx + offsetX;
  const sz = wz + offsetZ;
  const warpX = sx + (fbm2(sx * 0.0045, sz * 0.0045, seed + 17, 2) - 0.5) * 62;
  const warpZ = sz + (fbm2(sx * 0.0045, sz * 0.0045, seed + 89, 2) - 0.5) * 62;

  const rawT = fbm2(warpX * 0.0038, warpZ * 0.0038, seed + 311, 3);
  const rawH = fbm2(warpX * 0.0041, warpZ * 0.0041, seed + 617, 3);
  const rawC = fbm2(warpX * 0.0034, warpZ * 0.0034, seed + 947, 3);
  const temp = clamp((rawT - 0.5) * 2.15 + 0.5, 0, 1);
  const hum = clamp((rawH - 0.5) * 2.15 + 0.5, 0, 1);
  const cont = clamp((rawC - 0.5) * 2.15 + 0.5, 0, 1);
  const biome = classifyBiome(temp, hum, cont);

  // Smooth local domain-warped relief (continuous across every biome border!)
  const rx = sx + (noise2(sx * 0.024, sz * 0.024, seed + 1237) - 0.5) * 6.5;
  const rz = sz + (noise2(sx * 0.024, sz * 0.024, seed + 1789) - 0.5) * 6.5;
  const baseNoise = fbm2(rx * 0.026, rz * 0.026, seed + 2311, 4);
  const ridgeRaw = 1 - Math.abs(fbm2(rx * 0.036, rz * 0.036, seed + 3109, 2) * 2 - 1);
  const ridge = ridgeRaw * ridgeRaw;

  // Smooth mountain / plateau lift from continentalness (no harsh vertical cliff seams!)
  const mtnFactor = smooth(clamp((cont - 0.52) / 0.34, 0, 1));
  const desertFactor = smooth(clamp((temp - 0.58) / 0.16, 0, 1)) * smooth(clamp((0.54 - hum) / 0.16, 0, 1));
  const highlandFactor = mtnFactor * smooth(clamp((temp - 0.45) / 0.18, 0, 1));
  const swampFactor = smooth(clamp((hum - 0.54) / 0.12, 0, 1)) * smooth(clamp((0.59 - temp) / 0.12, 0, 1)) * smooth(clamp((temp - 0.40) / 0.12, 0, 1));

  // Gentle rolling base centered at y=30 (~29 blocks above bedrock for deep multi-tier caves!)
  const dunes = Math.sin(rx * 0.11 + rz * 0.07 + seed * 0.01) * 1.15 + (baseNoise - 0.5) * 3.8;
  let h = 30.2 + (baseNoise - 0.48) * 6.8;
  h += (dunes - (baseNoise - 0.48) * 4.2) * desertFactor * 0.65;
  h += mtnFactor * (4.8 + ridge * 10.6);

  // Low flat marshlands in swamp biome so shallow pools & willow trees form naturally
  if (swampFactor > 0.1 && mtnFactor < 0.35) {
    const swampTarget = WATER_LEVEL + 0.6 + (baseNoise - 0.5) * 2.2;
    h = h * (1 - swampFactor * 0.65) + swampTarget * (swampFactor * 0.65);
  }

  // Terraced plateau effect in hot highlands / rugged basalt highlands
  if (highlandFactor > 0.15) {
    const stepped = Math.round(h / 2) * 2;
    h = h * (1 - highlandFactor * 0.52) + stepped * (highlandFactor * 0.52);
  }

  // Occasional inland basins / lakes
  const basin = fbm2(sx * 0.014, sz * 0.014, seed + 4099, 2);
  if (basin < 0.33 && mtnFactor < 0.35 && desertFactor < 0.6) {
    const bt = smooth((0.33 - basin) / 0.14);
    h = h * (1 - bt) + (WATER_LEVEL - 2.6) * bt;
  }

  // Continuous winding rivers (carved cleanly across chunk boundaries)
  const riverNoise = fbm2(sx * 0.0075, sz * 0.0075, seed + 5113, 3);
  const riverDist = Math.abs(riverNoise - 0.5);
  let isRiver = false;
  if (riverDist < 0.032 && mtnFactor < 0.55) {
    const rt = smooth(1 - riverDist / 0.032);
    const riverBed = WATER_LEVEL - 2.4;
    h = h * (1 - rt * 0.92) + riverBed * (rt * 0.92);
    if (riverDist < 0.021) isRiver = true;
  }

  const height = clamp(Math.round(h), 18, WORLD_HEIGHT - 8);
  const isFrozen = biome === 'tundra' || (biome === 'mountains' && temp < 0.36);
  return { biome, height, isRiver, isFrozen, temp, hum, cont };
}

// =============================================================================
// World Voxel Accessors & Bounds
// =============================================================================
export function inWorldBounds(
  world: Pick<VoxelWorld, 'minX' | 'maxX' | 'minZ' | 'maxZ' | 'sizeY'>,
  x: number,
  y: number,
  z: number,
): boolean {
  return (
    x >= world.minX &&
    x <= world.maxX &&
    y >= 0 &&
    y < world.sizeY &&
    z >= world.minZ &&
    z <= world.maxZ
  );
}

export function getVoxel(world: VoxelWorld, x: number, y: number, z: number): number {
  if (y < 0) return VOXEL_BEDROCK;
  if (!inWorldBounds(world, x, y, z)) return VOXEL_AIR;
  const cx = worldToChunk(x);
  const cz = worldToChunk(z);
  const chunk = world.chunks.get(chunkKey(cx, cz));
  if (!chunk) return VOXEL_AIR;
  return chunk.data[localIndex(localCoord(x), y, localCoord(z))];
}

export function setVoxel(
  world: VoxelWorld,
  x: number,
  y: number,
  z: number,
  value: number,
): boolean {
  if (!inWorldBounds(world, x, y, z)) return false;
  const cx = worldToChunk(x);
  const cz = worldToChunk(z);
  const chunk = ensureChunk(world, cx, cz);
  const lx = localCoord(x);
  const lz = localCoord(z);
  const idx = localIndex(lx, y, lz);
  const prev = chunk.data[idx];
  if (prev === value) return true;
  chunk.data[idx] = value;
  chunk.dirtyExposed = true;

  if (isTorchVoxel(prev)) {
    chunk.torches = chunk.torches.filter((t) => t.x !== x || t.y !== y || t.z !== z);
  }
  if (isTorchVoxel(value)) {
    chunk.torches.push({ x, y, z });
  }
  if (prev === V.CHEST) {
    chunk.chests = chunk.chests.filter((c) => c.x !== x || c.y !== y || c.z !== z);
  }
  if (value === V.CHEST) {
    chunk.chests.push({ x, y, z });
  }

  // Mark neighbor chunk dirty if on a chunk edge so exposed faces update cleanly
  if (lx === 0) {
    const n = world.chunks.get(chunkKey(cx - 1, cz));
    if (n) n.dirtyExposed = true;
  } else if (lx === CHUNK_SIZE - 1) {
    const n = world.chunks.get(chunkKey(cx + 1, cz));
    if (n) n.dirtyExposed = true;
  }
  if (lz === 0) {
    const n = world.chunks.get(chunkKey(cx, cz - 1));
    if (n) n.dirtyExposed = true;
  } else if (lz === CHUNK_SIZE - 1) {
    const n = world.chunks.get(chunkKey(cx, cz + 1));
    if (n) n.dirtyExposed = true;
  }
  return true;
}

export function isVoxelExposed(world: VoxelWorld, x: number, y: number, z: number): boolean {
  const v = getVoxel(world, x, y, z);
  if (v === VOXEL_AIR) return false;
  if (isTorchVoxel(v) || v === VOXEL_BED) return true;
  if (v === VOXEL_WATER) {
    const up = getVoxel(world, x, y + 1, z);
    if (up === VOXEL_AIR) return true;
    return (
      getVoxel(world, x + 1, y, z) === VOXEL_AIR ||
      getVoxel(world, x - 1, y, z) === VOXEL_AIR ||
      getVoxel(world, x, y, z + 1) === VOXEL_AIR ||
      getVoxel(world, x, y, z - 1) === VOXEL_AIR
    );
  }
  // Treat missing neighbor chunks at the edge of the render window as solid below sea level to avoid fake underground walls
  const check = (nx: number, ny: number, nz: number): boolean => {
    if (ny < 0) return false;
    if (ny >= world.sizeY) return true;
    if (!inWorldBounds(world, nx, ny, nz)) return true;
    const nChunk = world.chunks.get(chunkKey(worldToChunk(nx), worldToChunk(nz)));
    if (!nChunk) return false;
    return isTransparentVoxel(nChunk.data[localIndex(localCoord(nx), ny, localCoord(nz))]);
  };
  return (
    check(x + 1, y, z) ||
    check(x - 1, y, z) ||
    check(x, y + 1, z) ||
    check(x, y - 1, z) ||
    check(x, y, z + 1) ||
    check(x, y, z - 1)
  );
}

export function findSurfaceY(world: VoxelWorld, x: number, z: number): number {
  const ix = clamp(Math.floor(x), world.minX, world.maxX);
  const iz = clamp(Math.floor(z), world.minZ, world.maxZ);
  const chunk = world.chunks.get(chunkKey(worldToChunk(ix), worldToChunk(iz)));
  if (!chunk) {
    return sampleTerrainColumn(world.config.seed, ix, iz, world.climateOffsetX, world.climateOffsetZ).height;
  }
  const lx = localCoord(ix);
  const lz = localCoord(iz);
  for (let y = world.sizeY - 1; y >= 0; y--) {
    const v = chunk.data[localIndex(lx, y, lz)];
    if (isSolidVoxel(v) && v !== V.LEAVES) return y;
  }
  return 1;
}

/**
 * Computes effective light level (0..15) at a voxel position using sky occlusion & nearby torches.
 * Hostile monsters MUST only spawn where effective light level === 0.
 */
export function computeLightLevel(
  world: VoxelWorld,
  x: number,
  y: number,
  z: number,
  isNight: boolean,
): number {
  const ix = clamp(Math.floor(x), world.minX, world.maxX);
  const iy = clamp(Math.floor(y), 0, world.sizeY - 1);
  const iz = clamp(Math.floor(z), world.minZ, world.maxZ);

  let skyLight = isNight ? 0 : 15;
  if (!isNight) {
    const chunk = world.chunks.get(chunkKey(worldToChunk(ix), worldToChunk(iz)));
    if (chunk) {
      const lx = localCoord(ix);
      const lz = localCoord(iz);
      let seenLeaves = false;
      for (let cy = iy + 1; cy < world.sizeY; cy++) {
        const v = chunk.data[localIndex(lx, cy, lz)];
        if (v === VOXEL_AIR || v === VOXEL_WATER || isTorchVoxel(v) || v === VOXEL_BED || v === V.GLASS) {
          continue;
        }
        if (v === V.LEAVES) {
          seenLeaves = true;
          continue;
        }
        skyLight = 0;
        break;
      }
      if (skyLight > 0 && seenLeaves) skyLight = 11;
    }
  }

  // Only warm player torches (VOXEL_TORCH) emit spawn-blocking light radius 7.0.
  // Cursed dungeon blue/red torches glow visually without suppressing dungeon mobs.
  let torchLight = 0;
  const torches = world.torches;
  for (let i = 0; i < torches.length; i++) {
    const t = torches[i];
    const dx = t.x - ix;
    if (dx > 7 || dx < -7) continue;
    const dz = t.z - iz;
    if (dz > 7 || dz < -7) continue;
    const tv = getVoxel(world, t.x, t.y, t.z);
    if (tv !== VOXEL_TORCH) continue;
    const d = Math.hypot(dx, t.y - iy, dz);
    if (d < 7.0) {
      const lv = Math.round((7.0 - d) * 2.4);
      if (lv > torchLight) {
        torchLight = lv;
        if (torchLight >= 15) break;
      }
    }
  }

  return Math.min(15, Math.max(skyLight, torchLight));
}

// =============================================================================
// Region-Based Deterministic Structure Blueprints (100% Inside Single 16×16 Chunk)
// =============================================================================
interface PlannedStructure {
  cx: number;
  cz: number;
  lx: number;
  lz: number;
  wx: number;
  wz: number;
  kind: WorldStructureMarker['kind'];
  label: string;
  variant: number;
  biome: BiomeId;
}

function getRegionStructure(
  world: Pick<VoxelWorld, 'config' | 'climateOffsetX' | 'climateOffsetZ' | 'minX' | 'maxX' | 'minZ' | 'maxZ'>,
  rx: number,
  rz: number,
): PlannedStructure | null {
  if (!world.config.structures) return null;
  const h = hash2Int(rx, rz, world.config.seed + 9187);
  // ~55% of 128×128m regions hold a landmark so wilderness stays spacious & structures feel rewarding
  if ((h % 100) >= 55) return null;

  const subCx = (h >>> 7) & 7;
  const subCz = (h >>> 10) & 7;
  const cx = rx * REGION_CHUNKS + subCx;
  const cz = rz * REGION_CHUNKS + subCz;
  const lx = 6 + ((h >>> 13) % 5); // 6..10 keeps a radius-4 footprint strictly inside 0..15!
  const lz = 6 + ((h >>> 16) % 5);
  const wx = cx * CHUNK_SIZE + lx;
  const wz = cz * CHUNK_SIZE + lz;
  if (wx < world.minX + 8 || wx > world.maxX - 8 || wz < world.minZ + 8 || wz > world.maxZ - 8) {
    return null;
  }

  const col = sampleTerrainColumn(world.config.seed, wx, wz, world.climateOffsetX, world.climateOffsetZ);
  if (col.biome !== 'swamp' && (col.height <= WATER_LEVEL + 1 || col.height >= WORLD_HEIGHT - 12 || col.isRiver)) {
    return null;
  }
  if (col.biome === 'swamp' && col.height >= WORLD_HEIGHT - 12) return null;

  const roll = (h >>> 17) % 10;
  const variant = (h >>> 21) & 3;
  let kind: WorldStructureMarker['kind'] = 'village';
  let label = 'Nhà Làng';

  if (col.biome === 'desert') {
    if (roll < 3) {
      kind = 'pyramid';
      label = 'Đền Sa Mạc';
    } else if (roll < 6) {
      kind = 'desert_oasis';
      label = 'Ốc Đảo Sa Mạc';
    } else if (roll < 8) {
      kind = 'outpost';
      label = 'Tiền Đồn';
    } else {
      kind = 'ruin';
      label = 'Tàn Tích Cát';
    }
  } else if (col.biome === 'swamp') {
    if (roll < 6) {
      kind = 'witch_hut';
      label = 'Nhà Phù Thủy';
    } else if (roll < 8) {
      kind = 'dungeon';
      label = 'Ngục Tối';
    } else {
      kind = 'ruin';
      label = 'Tàn Tích Rêu';
    }
  } else if (col.biome === 'jungle') {
    if (roll < 6) {
      kind = 'jungle_temple';
      label = 'Đền Rừng Cổ';
    } else if (roll < 8) {
      kind = 'dungeon';
      label = 'Ngục Tối';
    } else {
      kind = 'cabin';
      label = 'Nhà Gỗ Rừng';
    }
  } else if (col.biome === 'basalt_highlands') {
    if (roll < 4) {
      kind = 'outpost';
      label = 'Tiền Đồn Bazan';
    } else if (roll < 7) {
      kind = 'dungeon';
      label = 'Ngục Tối';
    } else {
      kind = 'mine';
      label = 'Mỏ Bazan';
    }
  } else if (col.biome === 'taiga') {
    if (roll < 5) {
      kind = 'cabin';
      label = 'Nhà Thợ Săn';
    } else if (roll < 8) {
      kind = 'dungeon';
      label = 'Ngục Tối';
    } else {
      kind = 'mine';
      label = 'Cửa Hầm Mỏ';
    }
  } else if (col.biome === 'mountains') {
    if (roll < 4) {
      kind = 'mine';
      label = 'Cửa Hầm Mỏ';
    } else if (roll < 6) {
      kind = 'dungeon';
      label = 'Ngục Tối';
    } else if (roll < 8) {
      kind = 'watchtower';
      label = 'Tháp Núi';
    } else {
      kind = 'cabin';
      label = 'Lều Tuyết';
    }
  } else if (col.biome === 'tundra') {
    if (roll < 5) {
      kind = 'cabin';
      label = 'Nhà Tuyết';
    } else if (roll < 7) {
      kind = 'watchtower';
      label = 'Tháp Băng';
    } else {
      kind = 'dungeon';
      label = 'Ngục Tối';
    }
  } else if (col.biome === 'highlands') {
    if (roll < 4) {
      kind = 'outpost';
      label = 'Tiền Đồn';
    } else if (roll < 7) {
      kind = 'mine';
      label = 'Mỏ Vàng';
    } else {
      kind = 'watchtower';
      label = 'Đồn Cao Nguyên';
    }
  } else if (col.biome === 'forest') {
    if (roll < 4) {
      kind = 'cabin';
      label = 'Nhà Gỗ Rừng';
    } else if (roll < 6) {
      kind = 'dungeon';
      label = 'Ngục Tối';
    } else if (roll < 8) {
      kind = 'mine';
      label = 'Cửa Hầm Mỏ';
    } else {
      kind = 'ruin';
      label = 'Tàn Tích Rừng';
    }
  } else {
    // plains & birch_forest
    if (roll < 4) {
      kind = 'village';
      label = 'Làng';
    } else if (roll < 6) {
      kind = 'outpost';
      label = 'Tiền Đồn';
    } else if (roll < 7) {
      kind = 'watchtower';
      label = 'Tháp Canh';
    } else if (roll < 9) {
      kind = 'dungeon';
      label = 'Ngục Tối';
    } else {
      kind = 'mine';
      label = 'Cửa Hầm Mỏ';
    }
  }

  return { cx, cz, lx, lz, wx, wz, kind, label, variant, biome: col.biome };
}

export function findNearestStructure(
  world: VoxelWorld,
  px: number,
  pz: number,
  maxDist = 240,
): WorldStructureMarker | null {
  if (!world.config.structures) return null;
  const rx0 = Math.floor(worldToChunk(px) / REGION_CHUNKS);
  const rz0 = Math.floor(worldToChunk(pz) / REGION_CHUNKS);
  const scan = Math.max(2, Math.ceil(maxDist / (REGION_CHUNKS * CHUNK_SIZE)));
  let best: PlannedStructure | null = null;
  let bestD = maxDist;

  for (let drz = -scan; drz <= scan; drz++) {
    for (let drx = -scan; drx <= scan; drx++) {
      const p = getRegionStructure(world, rx0 + drx, rz0 + drz);
      if (!p) continue;
      const d = Math.hypot(p.wx - px, p.wz - pz);
      if (d > 5 && d < bestD) {
        bestD = d;
        best = p;
      }
    }
  }
  if (!best) return null;
  const yApprox = best.kind === 'dungeon' ? 12 : WATER_LEVEL + 3;
  return { kind: best.kind, label: best.label, x: best.wx, y: yApprox, z: best.wz };
}

export function getChestStructureKind(
  world: VoxelWorld,
  x: number,
  y: number,
  z: number,
): WorldStructureMarker['kind'] | 'default' {
  for (const s of world.structures) {
    if (Math.hypot(s.x - x, s.z - z) <= 8 && Math.abs(s.y - y) <= 10) {
      return s.kind;
    }
  }
  const near = findNearestStructure(world, x, z, 12);
  if (near) {
    if (near.kind === 'dungeon' && y < WATER_LEVEL - 6) return 'dungeon';
    if (near.kind !== 'dungeon' && y >= WATER_LEVEL - 2) return near.kind;
  }
  return 'default';
}

function stampStructure(chunk: WorldChunk, plan: PlannedStructure, baseY: number): void {
  const { lx: cx, lz: cz, kind, variant, biome } = plan;
  const setL = (x: number, y: number, z: number, v: number) => {
    if (x < 0 || x >= CHUNK_SIZE || z < 0 || z >= CHUNK_SIZE || y <= 0 || y >= WORLD_HEIGHT) return;
    chunk.data[localIndex(x, y, z)] = v;
  };
  const fillPad = (rad: number, floorV: number, fillV: number) => {
    for (let dz = -rad; dz <= rad; dz++) {
      for (let dx = -rad; dx <= rad; dx++) {
        for (let y = baseY - 3; y < baseY; y++) setL(cx + dx, y, cz + dz, fillV);
        setL(cx + dx, baseY, cz + dz, floorV);
        for (let y = baseY + 1; y <= baseY + 8; y++) setL(cx + dx, y, cz + dz, V.AIR);
      }
    }
  };

  const logV = biome === 'birch_forest' || variant === 1 ? V.BIRCH_LOG : V.OAK_LOG;
  const roofPool = [V.BRICK, V.OAK_PLANK, V.STONE_BRICK, V.OAK_LOG];
  const roofV = roofPool[variant % roofPool.length];
  const wallV = biome === 'tundra' ? V.OAK_PLANK : variant === 2 ? V.STONE_BRICK : V.COBBLE;
  const foundationV = biome === 'desert' ? V.SAND : biome === 'highlands' ? V.BRICK : V.DIRT;

  if (kind === 'village' || kind === 'cabin') {
    fillPad(3, V.OAK_PLANK, foundationV);
    // 5×5 cozy house with pitched roof, glass windows, crafting table, furnace, chest & BED!
    for (let y = baseY + 1; y <= baseY + 3; y++) {
      for (let d = -2; d <= 2; d++) {
        setL(cx - 2, y, cz + d, wallV);
        setL(cx + 2, y, cz + d, wallV);
        setL(cx + d, y, cz - 2, wallV);
        setL(cx + d, y, cz + 2, wallV);
      }
      // Corner timber posts
      setL(cx - 2, y, cz - 2, logV);
      setL(cx + 2, y, cz - 2, logV);
      setL(cx - 2, y, cz + 2, logV);
      setL(cx + 2, y, cz + 2, logV);
    }
    // Front doorway (+Z)
    setL(cx, baseY + 1, cz + 2, V.AIR);
    setL(cx, baseY + 2, cz + 2, V.AIR);
    // Windows
    setL(cx - 2, baseY + 2, cz, V.GLASS);
    setL(cx + 2, baseY + 2, cz, V.GLASS);
    setL(cx, baseY + 2, cz - 2, V.GLASS);
    // Gabled roof
    for (let dz = -2; dz <= 2; dz++) {
      for (let dx = -2; dx <= 2; dx++) setL(cx + dx, baseY + 4, cz + dz, roofV);
      for (let dx = -1; dx <= 1; dx++) setL(cx + dx, baseY + 5, cz + dz, roofV);
      setL(cx, baseY + 6, cz + dz, roofV);
    }
    // Interior: BED (so players can sleep & set respawn!), chest, crafting table, furnace, torch
    setL(cx - 1, baseY + 1, cz - 1, V.BED);
    setL(cx + 1, baseY + 1, cz - 1, V.CHEST);
    setL(cx - 1, baseY + 1, cz + 1, V.CRAFTING);
    if (kind === 'village') {
      setL(cx + 1, baseY + 1, cz + 1, V.FURNACE);
    } else {
      setL(cx + 1, baseY + 1, cz + 1, V.BOOKSHELF);
    }
    setL(cx, baseY + 2, cz - 1, V.TORCH);
    setL(cx + 1, baseY + 2, cz + 3, V.TORCH);
  } else if (kind === 'watchtower') {
    const h = 6 + (variant % 3);
    const towerWall = biome === 'highlands' ? V.BRICK : V.STONE_BRICK;
    fillPad(2, V.COBBLE, foundationV);
    for (let y = baseY + 1; y <= baseY + h; y++) {
      for (let d = -2; d <= 2; d++) {
        setL(cx - 2, y, cz + d, towerWall);
        setL(cx + 2, y, cz + d, towerWall);
        setL(cx + d, y, cz - 2, towerWall);
        setL(cx + d, y, cz + 2, towerWall);
      }
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) setL(cx + dx, y, cz + dz, V.AIR);
      }
      setL(cx - 2, y, cz - 2, logV);
      setL(cx + 2, y, cz - 2, logV);
      setL(cx - 2, y, cz + 2, logV);
      setL(cx + 2, y, cz + 2, logV);
    }
    // Doorway & battlement crown
    setL(cx, baseY + 1, cz + 2, V.AIR);
    setL(cx, baseY + 2, cz + 2, V.AIR);
    for (let dz = -2; dz <= 2; dz++) {
      for (let dx = -2; dx <= 2; dx++) setL(cx + dx, baseY + h + 1, cz + dz, V.OAK_PLANK);
    }
    for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2], [0, -2], [0, 2], [-2, 0], [2, 0]]) {
      setL(cx + dx, baseY + h + 2, cz + dz, towerWall);
    }
    setL(cx, baseY + h + 2, cz, V.TORCH);
    setL(cx, baseY + 1, cz - 1, V.CHEST);
    setL(cx - 1, baseY + 1, cz - 1, V.TORCH);
    setL(cx + 1, baseY + 1, cz - 1, V.FURNACE);
  } else if (kind === 'pyramid') {
    fillPad(4, V.SAND, V.SAND);
    // Stepped desert pyramid shrine (9×9 base -> 5 blocks tall)
    for (let layer = 0; layer <= 3; layer++) {
      const r = 4 - layer;
      const mat = layer % 2 === 0 ? V.SAND : V.BRICK;
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          const edge = Math.abs(dx) === r || Math.abs(dz) === r || layer === 3;
          if (edge) setL(cx + dx, baseY + 1 + layer, cz + dz, mat);
        }
      }
    }
    setL(cx, baseY + 5, cz, V.GOLD_ORE);
    // Entrance arch (+Z)
    setL(cx, baseY + 1, cz + 4, V.AIR);
    setL(cx, baseY + 2, cz + 4, V.AIR);
    setL(cx, baseY + 1, cz + 3, V.AIR);
    setL(cx, baseY + 2, cz + 3, V.AIR);
    setL(cx, baseY + 1, cz, V.CHEST);
    setL(cx - 1, baseY + 1, cz, V.TORCH);
    setL(cx + 1, baseY + 1, cz, V.TORCH);
  } else if (kind === 'mine') {
    fillPad(2, V.COBBLE, V.STONE);
    // Timber portal frame & stepped descending shaft
    for (let y = baseY + 1; y <= baseY + 3; y++) {
      setL(cx - 1, y, cz + 1, V.OAK_LOG);
      setL(cx + 1, y, cz + 1, V.OAK_LOG);
    }
    setL(cx - 1, baseY + 3, cz + 1, V.OAK_PLANK);
    setL(cx, baseY + 3, cz + 1, V.OAK_PLANK);
    setL(cx + 1, baseY + 3, cz + 1, V.OAK_PLANK);
    setL(cx, baseY + 2, cz + 2, V.TORCH);

    for (let step = 0; step < 5; step++) {
      const sy = Math.max(2, baseY - step);
      const sz = cz - step;
      for (let dx = -1; dx <= 1; dx++) {
        setL(cx + dx, sy - 1, sz, V.COBBLE);
        setL(cx + dx, sy, sz, V.AIR);
        setL(cx + dx, sy + 1, sz, V.AIR);
        setL(cx + dx, sy + 2, sz, V.AIR);
      }
      if (step === 2) {
        setL(cx - 2, sy + 1, sz, V.COAL_ORE);
        setL(cx + 2, sy + 1, sz, V.IRON_ORE);
        setL(cx, sy + 2, sz, V.TORCH);
      }
      if (step === 4) {
        setL(cx - 2, sy, sz, biome === 'highlands' ? V.GOLD_ORE : V.IRON_ORE);
        setL(cx + 2, sy, sz, V.GOLD_ORE);
        setL(cx, sy, sz, V.CHEST);
        setL(cx - 1, sy, sz, V.TORCH);
      }
    }
  } else if (kind === 'jungle_temple') {
    fillPad(4, V.MOSSY_BRICK, V.MOSSY_BRICK);
    // Multi-tier mossy stone temple with secret lower TNT trap & treasure vault
    for (let y = baseY + 1; y <= baseY + 4; y++) {
      for (let d = -3; d <= 3; d++) {
        setL(cx - 3, y, cz + d, V.MOSSY_BRICK);
        setL(cx + 3, y, cz + d, V.MOSSY_BRICK);
        setL(cx + d, y, cz - 3, V.MOSSY_BRICK);
        setL(cx + d, y, cz + 3, V.MOSSY_BRICK);
      }
      setL(cx - 3, y, cz - 3, V.STONE_BRICK);
      setL(cx + 3, y, cz - 3, V.STONE_BRICK);
      setL(cx - 3, y, cz + 3, V.STONE_BRICK);
      setL(cx + 3, y, cz + 3, V.STONE_BRICK);
    }
    // Second stepped tier
    for (let dz = -2; dz <= 2; dz++) {
      for (let dx = -2; dx <= 2; dx++) setL(cx + dx, baseY + 5, cz + dz, V.MOSSY_BRICK);
    }
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) setL(cx + dx, baseY + 6, cz + dz, V.MOSSY_BRICK);
    }
    setL(cx, baseY + 7, cz, V.EMERALD_ORE);
    // Entrance arch (+Z)
    setL(cx, baseY + 1, cz + 3, V.AIR);
    setL(cx, baseY + 2, cz + 3, V.AIR);
    setL(cx - 1, baseY + 2, cz + 4, V.SOUL_TORCH);
    setL(cx + 1, baseY + 2, cz + 4, V.SOUL_TORCH);
    // Trap TNT hidden in doorway flank & secret rear vault chest
    setL(cx - 2, baseY + 1, cz + 1, V.TNT);
    setL(cx + 2, baseY + 1, cz + 1, V.TNT);
    setL(cx, baseY + 1, cz - 1, V.CHEST);
    setL(cx - 1, baseY + 1, cz - 2, V.EMERALD_ORE);
    setL(cx + 1, baseY + 1, cz - 2, V.DIAMOND_ORE);
    setL(cx - 2, baseY + 2, cz - 2, V.RED_TORCH);
    setL(cx + 2, baseY + 2, cz - 2, V.RED_TORCH);
  } else if (kind === 'dungeon') {
    // Deep underground mossy brick dungeon chamber with blue/red cursed torches & treasure chest
    const dy0 = baseY; // caller passes deep Y (8..15)
    for (let dz = -4; dz <= 4; dz++) {
      for (let dx = -4; dx <= 4; dx++) {
        for (let y = dy0 - 1; y <= dy0 + 5; y++) {
          const isShell = Math.abs(dx) === 4 || Math.abs(dz) === 4 || y === dy0 - 1 || y === dy0 + 5;
          setL(cx + dx, y, cz + dz, isShell ? ((dx + dz + y) % 3 === 0 ? V.COBBLE : V.MOSSY_BRICK) : V.AIR);
        }
      }
    }
    // Decorative mossy pillars inside corners
    for (const [px, pz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) {
      setL(cx + px, dy0, cz + pz, V.MOSSY_BRICK);
      setL(cx + px, dy0 + 1, cz + pz, V.MOSSY_BRICK);
      setL(cx + px, dy0 + 2, cz + pz, V.MOSSY_BRICK);
    }
    // Blue/red eerie dungeon torches
    setL(cx - 3, dy0 + 2, cz - 3, V.SOUL_TORCH);
    setL(cx + 3, dy0 + 2, cz - 3, V.RED_TORCH);
    setL(cx - 3, dy0 + 2, cz + 3, V.RED_TORCH);
    setL(cx + 3, dy0 + 2, cz + 3, V.SOUL_TORCH);
    setL(cx, dy0, cz - 2, V.CHEST);
    setL(cx - 1, dy0, cz - 3, V.EMERALD_ORE);
    setL(cx + 1, dy0, cz - 3, V.GOLD_ORE);
  } else if (kind === 'witch_hut') {
    // Wooden stilt house floating over shallow swamp water
    const deckY = Math.max(WATER_LEVEL + 2, baseY + 2);
    for (const [px, pz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) {
      for (let y = WATER_LEVEL - 2; y < deckY; y++) setL(cx + px, y, cz + pz, V.SPRUCE_LOG);
    }
    for (let dz = -2; dz <= 2; dz++) {
      for (let dx = -2; dx <= 2; dx++) setL(cx + dx, deckY, cz + dz, V.OAK_PLANK);
    }
    for (let y = deckY + 1; y <= deckY + 3; y++) {
      for (let d = -2; d <= 2; d++) {
        setL(cx - 2, y, cz + d, V.SPRUCE_LOG);
        setL(cx + 2, y, cz + d, V.SPRUCE_LOG);
        setL(cx + d, y, cz - 2, V.SPRUCE_LOG);
        setL(cx + d, y, cz + 2, V.SPRUCE_LOG);
      }
    }
    for (let dz = -2; dz <= 2; dz++) {
      for (let dx = -2; dx <= 2; dx++) setL(cx + dx, deckY + 4, cz + dz, V.OAK_PLANK);
      for (let dx = -1; dx <= 1; dx++) setL(cx + dx, deckY + 5, cz + dz, V.SPRUCE_LOG);
    }
    setL(cx, deckY + 1, cz + 2, V.AIR);
    setL(cx, deckY + 2, cz + 2, V.AIR);
    setL(cx - 2, deckY + 2, cz, V.GLASS);
    setL(cx + 2, deckY + 2, cz, V.GLASS);
    setL(cx - 1, deckY + 1, cz - 1, V.FURNACE);
    setL(cx + 1, deckY + 1, cz - 1, V.BOOKSHELF);
    setL(cx, deckY + 1, cz - 1, V.CHEST);
    setL(cx, deckY + 2, cz + 3, V.RED_TORCH);
  } else if (kind === 'outpost') {
    fillPad(3, V.DIRT, foundationV);
    const mat = biome === 'basalt_highlands' ? V.BASALT : V.STONE_BRICK;
    // Watchtower on corner + canvas tent beside it
    for (let y = baseY + 1; y <= baseY + 6; y++) {
      for (const [px, pz] of [[-2, -2], [1, -2], [-2, 1], [1, 1]]) {
        setL(cx + px, y, cz + pz, V.SPRUCE_LOG);
      }
    }
    for (let dz = -2; dz <= 1; dz++) {
      for (let dx = -2; dx <= 1; dx++) setL(cx + dx, baseY + 4, cz + dz, V.OAK_PLANK);
    }
    for (let dz = -2; dz <= 1; dz++) {
      for (let dx = -2; dx <= 1; dx++) {
        if (Math.abs(dx + 0.5) >= 1.2 || Math.abs(dz + 0.5) >= 1.2) setL(cx + dx, baseY + 5, cz + dz, mat);
      }
    }
    // Tent side
    for (let dz = -1; dz <= 2; dz++) {
      setL(cx + 2, baseY + 1, cz + dz, V.OAK_PLANK);
      setL(cx + 3, baseY + 1, cz + dz, V.BRICK);
      setL(cx + 3, baseY + 2, cz + dz, V.BRICK);
      setL(cx + 2, baseY + 3, cz + dz, V.OAK_PLANK);
    }
    setL(cx, baseY + 1, cz - 1, V.CHEST);
    setL(cx + 1, baseY + 2, cz + 2, V.TORCH);
    setL(cx - 1, baseY + 6, cz, V.TORCH);
  } else if (kind === 'desert_oasis') {
    // Lush small desert water pool ringed by green grass, palm/oak trees & relief chest
    for (let dz = -3; dz <= 3; dz++) {
      for (let dx = -3; dx <= 3; dx++) {
        const d = Math.hypot(dx, dz);
        if (d <= 2.1) {
          setL(cx + dx, baseY, cz + dz, V.WATER);
          setL(cx + dx, baseY - 1, cz + dz, V.SAND);
          for (let y = baseY + 1; y <= baseY + 5; y++) setL(cx + dx, y, cz + dz, V.AIR);
        } else if (d <= 3.4) {
          setL(cx + dx, baseY, cz + dz, V.GRASS);
          for (let y = baseY + 1; y <= baseY + 5; y++) setL(cx + dx, y, cz + dz, V.AIR);
        }
      }
    }
    // Two shade trees around the oasis
    for (const [tx, tz] of [[-3, -2], [3, 2]]) {
      for (let y = 1; y <= 4; y++) setL(cx + tx, baseY + y, cz + tz, V.OAK_LOG);
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          setL(cx + tx + dx, baseY + 4, cz + tz + dz, V.LEAVES);
          setL(cx + tx + dx, baseY + 5, cz + tz + dz, V.LEAVES);
        }
      }
    }
    setL(cx, baseY + 1, cz + 3, V.CHEST);
    setL(cx + 1, baseY + 1, cz + 3, V.TORCH);
  } else {
    // Ancient ruin
    fillPad(2, V.MOSSY_BRICK, foundationV);
    const pillars: Array<[number, number, number]> = [
      [-2, -2, 3],
      [2, -2, 2],
      [-2, 2, 2],
      [2, 2, 4],
    ];
    for (const [dx, dz, ph] of pillars) {
      for (let y = baseY + 1; y <= baseY + ph; y++) {
        setL(cx + dx, y, cz + dz, V.MOSSY_BRICK);
      }
    }
    setL(cx, baseY + 1, cz, V.CHEST);
    setL(cx + 1, baseY + 1, cz, V.TORCH);
  }
}

// =============================================================================
// Chunk Generation (Deterministic, Seamless, Fast)
// =============================================================================
function generateChunkData(world: VoxelWorld, cx: number, cz: number): WorldChunk {
  const key = chunkKey(cx, cz);
  const data = new Uint8Array(CHUNK_SIZE * WORLD_HEIGHT * CHUNK_SIZE);
  const seed = world.config.seed;
  const offX = world.climateOffsetX;
  const offZ = world.climateOffsetZ;
  const baseWx = cx * CHUNK_SIZE;
  const baseWz = cz * CHUNK_SIZE;
  const samples: TerrainSample[] = new Array(CHUNK_SIZE * CHUNK_SIZE);

  // 1. Base strata + biome surface + water / frozen ice + seamless caves + ores
  for (let lz = 0; lz < CHUNK_SIZE; lz++) {
    const wz = baseWz + lz;
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      const wx = baseWx + lx;
      const col = sampleTerrainColumn(seed, wx, wz, offX, offZ);
      samples[lz * CHUNK_SIZE + lx] = col;
      const h = col.height;
      const nearWater = h <= WATER_LEVEL + 1;

      data[localIndex(lx, 0, lz)] = VOXEL_BEDROCK;

      for (let y = 1; y <= h; y++) {
        let v: number = V.STONE;
        if (y === h) {
          if (col.biome === 'desert') {
            v = V.SAND;
          } else if (col.biome === 'tundra') {
            v = h < WATER_LEVEL ? V.DIRT : V.SNOW;
          } else if (col.biome === 'mountains') {
            v = h >= 42 ? V.SNOW : h >= 37 ? V.STONE : nearWater ? V.SAND : V.GRASS;
          } else if (col.biome === 'highlands') {
            v = h <= WATER_LEVEL + 2 ? V.SAND : h >= 41 ? V.BASALT : y % 3 === 0 ? V.STONE : y % 2 === 0 ? V.COBBLE : V.DIRT;
          } else if (col.biome === 'basalt_highlands') {
            v = h <= WATER_LEVEL + 1 ? V.STONE : V.BASALT;
          } else if (col.biome === 'swamp') {
            v = h <= WATER_LEVEL + 1 || fbm2(wx * 0.11, wz * 0.11, seed + 449, 2) > 0.54 ? V.MUD : V.GRASS;
          } else {
            v = nearWater ? V.SAND : V.GRASS;
          }
        } else if (y >= h - 2) {
          if (col.biome === 'desert') v = V.SAND;
          else if (col.biome === 'highlands') v = y % 2 === 0 ? V.DIRT : V.STONE;
          else if (col.biome === 'basalt_highlands') v = V.BASALT;
          else if (col.biome === 'swamp') v = V.MUD;
          else if (col.biome === 'mountains' && h >= 37) v = V.STONE;
          else v = nearWater && y === h - 1 ? V.SAND : V.DIRT;
        } else {
          // Deep multi-tier deterministic ore clusters (bedrock at y=0, surface ~y=30!)
          if (world.config.caves) {
            const ov = hash3(wx, y, wz, seed + 6131);
            const isBasalt = col.biome === 'basalt_highlands';
            const isHighlands = col.biome === 'highlands';
            const ironBoost = isBasalt ? 1.55 : col.biome === 'mountains' ? 1.25 : 1.0;
            const goldBoost = isBasalt ? 1.65 : isHighlands ? 1.6 : 1.0;
            if (y <= 14 && ov < 0.0095 * (isBasalt ? 1.15 : 1)) v = V.DIAMOND_ORE;
            // Basalt Highlands: only a slight exposed diamond chance so deep cave mining stays core
            else if (isBasalt && y >= h - 6 && y <= 38 && ov < 0.0022) v = V.DIAMOND_ORE;
            else if (
              y <= 34 &&
              ((col.biome === 'mountains' && ov < 0.015) ||
                (col.biome === 'jungle' && ov < 0.007) ||
                (isBasalt && ov < 0.005))
            ) v = V.EMERALD_ORE;
            else if (y <= (isHighlands || isBasalt ? 32 : 24) && ov < 0.014 * goldBoost) v = V.GOLD_ORE;
            else if (y <= 36 && ov < 0.036 * ironBoost) v = V.IRON_ORE;
            else if (y <= 46 && ov < 0.068) v = V.COAL_ORE;
            else if (isBasalt && y >= h - 9) v = V.BASALT;
          }
        }
        data[localIndex(lx, y, lz)] = v;
      }

      // Fill water (or frozen glass-ice crust in tundra/cold peaks)
      if (h < WATER_LEVEL) {
        for (let y = h + 1; y <= WATER_LEVEL; y++) {
          data[localIndex(lx, y, lz)] = y === WATER_LEVEL && col.isFrozen ? V.GLASS : VOXEL_WATER;
        }
      }
    }
  }

  // 2. Deep Seamless 3D Caves (~28 vertical blocks of rich tunnels & caverns above bedrock!)
  if (world.config.caves) {
    const caveSeedA = seed + 7417;
    const caveSeedB = seed + 8293;
    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      const wz = baseWz + lz;
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = baseWx + lx;
        const h = samples[lz * CHUNK_SIZE + lx].height;
        const maxCaveY = Math.min(h - 2, WATER_LEVEL + 10);
        if (maxCaveY < 2) continue;
        for (let y = 2; y <= maxCaveY; y++) {
          const nA = noise3(wx * 0.092, y * 0.125, wz * 0.092, caveSeedA);
          const nB = noise3(wx * 0.072, y * 0.105, wz * 0.072, caveSeedB);
          const tunnel = Math.abs(nA - 0.5) < 0.08 && Math.abs(nB - 0.5) < 0.09;
          const chamber = nA > 0.72 && y <= 20;
          if (tunnel || chamber) {
            data[localIndex(lx, y, lz)] = VOXEL_AIR;
          }
        }
      }
    }
  }

  const chunk: WorldChunk = {
    key,
    cx,
    cz,
    data,
    torches: [],
    chests: [],
    structures: [],
    mobSpawns: [],
    exposedByVoxel: Array.from({ length: VOXEL_COUNT }, () => []),
    dirtyExposed: true,
    lastTouched: ++world.touchSeq,
    mobsSpawned: false,
  };

  // 3. Organic region structure if this chunk owns one
  const rx = Math.floor(cx / REGION_CHUNKS);
  const rz = Math.floor(cz / REGION_CHUNKS);
  const plan = getRegionStructure(world, rx, rz);
  let structLx = -99;
  let structLz = -99;
  let structBaseY = 0;
  if (plan && plan.cx === cx && plan.cz === cz) {
    const surfY = samples[plan.lz * CHUNK_SIZE + plan.lx].height;
    structBaseY = plan.kind === 'dungeon' ? clamp(Math.floor(surfY * 0.4), 7, 15) : surfY;
    stampStructure(chunk, plan, structBaseY);
    structLx = plan.lx;
    structLz = plan.lz;
    chunk.structures.push({
      kind: plan.kind,
      label: plan.label,
      x: plan.wx,
      y: plan.kind === 'dungeon' ? structBaseY : structBaseY + 1,
      z: plan.wz,
    });
  }

  // 4. Biome-appropriate trees (willow, jungle multi-tier, spruce pine, oak/birch) & pumpkins
  const rng = mulberry32(hash2Int(cx, cz, seed + 11927));
  for (let lz = 2; lz <= CHUNK_SIZE - 3; lz++) {
    for (let lx = 2; lx <= CHUNK_SIZE - 3; lx++) {
      if (plan && plan.kind !== 'dungeon' && Math.hypot(lx - structLx, lz - structLz) < 5.8) continue;
      const col = samples[lz * CHUNK_SIZE + lx];
      const h = col.height;
      if (h <= WATER_LEVEL && col.biome !== 'swamp') continue;
      if (h >= WORLD_HEIGHT - 12) continue;
      const topV = data[localIndex(lx, h, lz)];
      if (topV !== V.GRASS && topV !== V.SNOW && topV !== V.MUD) continue;

      let treeChance = 0.01;
      let birchRatio = 0.25;
      if (col.biome === 'forest') {
        treeChance = 0.024;
        birchRatio = 0.14;
      } else if (col.biome === 'birch_forest') {
        treeChance = 0.022;
        birchRatio = 0.88;
      } else if (col.biome === 'desert') {
        treeChance = 0.0006;
        birchRatio = 0;
      } else if (col.biome === 'mountains') {
        treeChance = h >= 39 ? 0.003 : 0.01;
        birchRatio = 0.1;
      } else if (col.biome === 'tundra') {
        treeChance = 0.008;
        birchRatio = 0.35;
      } else if (col.biome === 'highlands' || col.biome === 'basalt_highlands') {
        treeChance = 0.003;
        birchRatio = 0.05;
      } else if (col.biome === 'swamp') {
        treeChance = 0.018;
        birchRatio = 0;
      } else if (col.biome === 'jungle') {
        treeChance = 0.025;
        birchRatio = 0;
      } else if (col.biome === 'taiga') {
        treeChance = 0.022;
        birchRatio = 0;
      }

      const roll = rng();
      if (roll < treeChance) {
        let tooClose = false;
        for (let tz = -2; tz <= 2 && !tooClose; tz++) {
          for (let tx = -2; tx <= 2; tx++) {
            const nx = lx + tx;
            const nz = lz + tz;
            if (nx < 0 || nx >= CHUNK_SIZE || nz < 0 || nz >= CHUNK_SIZE) continue;
            for (let ty = 0; ty <= 3; ty++) {
              if (h + ty >= WORLD_HEIGHT) continue;
              const nv = data[localIndex(nx, h + ty, nz)];
              if (nv === V.OAK_LOG || nv === V.BIRCH_LOG || nv === V.SPRUCE_LOG) {
                tooClose = true;
                break;
              }
            }
            if (tooClose) break;
          }
        }
        if (tooClose) continue;
        if (
          data[localIndex(lx, h + 1, lz)] !== V.AIR ||
          data[localIndex(lx, h + 2, lz)] !== V.AIR
        ) {
          continue;
        }
        const setT = (dx: number, dy: number, dz: number, val: number) => {
          const nx = lx + dx;
          const ny = h + dy;
          const nz = lz + dz;
          if (nx < 0 || nx >= CHUNK_SIZE || nz < 0 || nz >= CHUNK_SIZE || ny >= WORLD_HEIGHT) return;
          if (val === V.LEAVES && data[localIndex(nx, ny, nz)] !== V.AIR) return;
          data[localIndex(nx, ny, nz)] = val;
        };

        if (col.biome === 'taiga' || col.biome === 'tundra' || col.biome === 'mountains') {
          // Dark conifer spruce tree with clean layered skirts and no exposed top log
          const trunkH = 6 + Math.floor(rng() * 3);
          for (let ty = 1; ty <= trunkH - 1; ty++) setT(0, ty, 0, V.SPRUCE_LOG);
          const tiers: Array<[number, number]> = [
            [trunkH + 1, 0],
            [trunkH, 1],
            [trunkH - 1, 1],
            [trunkH - 2, 2],
            [trunkH - 3, 1],
            [trunkH - 4, 2],
          ];
          for (const [dy, r] of tiers) {
            if (dy < 2) continue;
            for (let dz = -r; dz <= r; dz++) {
              for (let dx = -r; dx <= r; dx++) {
                if (r === 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
                if (dy === trunkH && Math.abs(dx) + Math.abs(dz) > 1) continue;
                setT(dx, dy, dz, V.LEAVES);
              }
            }
          }
        } else if (col.biome === 'jungle') {
          // Tall multi-tier jungle canopy with hanging vines
          const trunkH = 7 + Math.floor(rng() * 3);
          for (let ty = 1; ty <= trunkH - 1; ty++) setT(0, ty, 0, V.OAK_LOG);
          for (const tierY of [trunkH - 3, trunkH]) {
            const maxDy = tierY === trunkH ? 1 : 0;
            for (let dy = 0; dy <= maxDy; dy++) {
              const r = dy === 1 ? 1 : 2;
              for (let dz = -r; dz <= r; dz++) {
                for (let dx = -r; dx <= r; dx++) {
                  if (r === 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
                  setT(dx, tierY + dy, dz, V.LEAVES);
                }
              }
            }
          }
          // Hanging jungle vines
          for (const [vx, vz] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) {
            const len = 2 + Math.floor(rng() * 3);
            for (let vy = 1; vy <= len; vy++) setT(vx, trunkH - vy, vz, V.LEAVES);
          }
        } else if (col.biome === 'swamp') {
          // Drooping willow-style swamp tree
          const trunkH = 4 + Math.floor(rng() * 2);
          for (let ty = 1; ty <= trunkH; ty++) setT(0, ty, 0, V.OAK_LOG);
          for (let dy = 0; dy <= 2; dy++) {
            const r = dy === 2 ? 1 : 2;
            for (let dz = -r; dz <= r; dz++) {
              for (let dx = -r; dx <= r; dx++) {
                setT(dx, trunkH + dy - 1, dz, V.LEAVES);
              }
            }
          }
          for (const [vx, vz] of [[-2, -1], [2, 1], [-1, 2], [1, -2]]) {
            setT(vx, trunkH - 2, vz, V.LEAVES);
            setT(vx, trunkH - 3, vz, V.LEAVES);
          }
        } else {
          // Classic oak / birch
          const logV = rng() < birchRatio ? V.BIRCH_LOG : V.OAK_LOG;
          const trunkH = 4 + Math.floor(rng() * 3);
          for (let ty = 1; ty <= trunkH; ty++) setT(0, ty, 0, logV);
          const crownBase = trunkH - 1;
          for (let dy = 0; dy <= 2; dy++) {
            const r = dy === 2 ? 1 : 2;
            for (let dz = -r; dz <= r; dz++) {
              for (let dx = -r; dx <= r; dx++) {
                if (dy === 2 && Math.abs(dx) === 1 && Math.abs(dz) === 1) continue;
                if (dx === 0 && dz === 0 && dy < 2) continue;
                setT(dx, crownBase + dy, dz, V.LEAVES);
              }
            }
          }
        }
      } else if (
        (col.biome === 'plains' || col.biome === 'forest' || col.biome === 'swamp') &&
        (topV === V.GRASS || topV === V.MUD) &&
        roll > (col.biome === 'swamp' ? 0.989 : 0.9965)
      ) {
        data[localIndex(lx, h + 1, lz)] = V.PUMPKIN;
      }
    }
  }

  // 5. Re-apply any saved player edits falling inside this chunk
  if (world.edits.size > 0) {
    for (const [ek, ev] of world.edits) {
      const parts = ek.split(',');
      const ex = Number(parts[0]);
      const ey = Number(parts[1]);
      const ez = Number(parts[2]);
      if (
        ey > 0 &&
        ey < WORLD_HEIGHT &&
        worldToChunk(ex) === cx &&
        worldToChunk(ez) === cz
      ) {
        data[localIndex(localCoord(ex), ey, localCoord(ez))] = ev;
      }
    }
  }

  // 6. Index torches (including blue/red dungeon torches) & chests inside this chunk
  for (let y = 1; y < WORLD_HEIGHT; y++) {
    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const v = data[localIndex(lx, y, lz)];
        if (isTorchVoxel(v)) chunk.torches.push({ x: baseWx + lx, y, z: baseWz + lz });
        else if (v === V.CHEST) chunk.chests.push({ x: baseWx + lx, y, z: baseWz + lz });
      }
    }
  }

  // 7. Biome-appropriate peaceful animals & neutral Wolves (strictly on natural ground, NEVER on roofs!)
  const roofSet = new Set<number>([V.BRICK, V.OAK_PLANK, V.STONE_BRICK, V.COBBLE, V.MOSSY_BRICK]);
  const centerCol = samples[8 * CHUNK_SIZE + 8];
  if (centerCol.biome !== 'desert' && rng() < 0.36) {
    const count = 1 + (rng() < 0.45 ? 1 : 0);
    const pool: NpcId[] =
      centerCol.biome === 'tundra' || centerCol.biome === 'mountains'
        ? ['sheep', 'sheep', 'cow']
        : centerCol.biome === 'taiga'
          ? ['wolf', 'wolf', 'sheep']
          : centerCol.biome === 'forest'
            ? ['cow', 'pig', 'sheep', 'wolf']
            : centerCol.biome === 'basalt_highlands'
              ? ['sheep']
              : ['cow', 'pig', 'sheep'];
    for (let i = 0; i < count; i++) {
      const lx = 2 + Math.floor(rng() * (CHUNK_SIZE - 4));
      const lz = 2 + Math.floor(rng() * (CHUNK_SIZE - 4));
      if (plan && plan.kind !== 'dungeon' && Math.hypot(lx - structLx, lz - structLz) < 5) continue;
      const col = samples[lz * CHUNK_SIZE + lx];
      if (col.height <= WATER_LEVEL + 1) continue;
      const g = data[localIndex(lx, col.height, lz)];
      if (!isNaturalGroundVoxel(g)) continue;
      if (
        data[localIndex(lx, col.height + 1, lz)] !== V.AIR ||
        data[localIndex(lx, col.height + 2, lz)] !== V.AIR
      ) {
        continue;
      }
      let nearRoof = false;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (roofSet.has(data[localIndex(lx + dx, col.height, lz + dz)])) {
          nearRoof = true;
          break;
        }
      }
      if (nearRoof) continue;
      chunk.mobSpawns.push({
        id: pool[Math.floor(rng() * pool.length)],
        x: baseWx + lx + 0.5,
        y: col.height + 1,
        z: baseWz + lz + 0.5,
        yaw: rng() * Math.PI * 2,
        hostile: false,
      });
    }
  }

  // Friendly villager beside village cottage doorway
  if (plan && plan.cx === cx && plan.cz === cz && plan.kind === 'village') {
    const vz = Math.min(CHUNK_SIZE - 2, structLz + 3);
    if (
      isSolidVoxel(data[localIndex(structLx, structBaseY, vz)]) &&
      data[localIndex(structLx, structBaseY + 1, vz)] === V.AIR &&
      data[localIndex(structLx, structBaseY + 2, vz)] === V.AIR
    ) {
      chunk.mobSpawns.push({
        id: 'villager',
        x: baseWx + structLx + 0.5,
        y: structBaseY + 1,
        z: baseWz + vz + 0.5,
        yaw: 0,
        hostile: false,
      });
    }
  }

  // Structure-specific mini-boss / guards (Dungeon & Jungle Temple spawn Golem mini-boss!)
  if (plan && plan.cx === cx && plan.cz === cz) {
    if (plan.kind === 'dungeon') {
      chunk.mobSpawns.push({
        id: 'golem',
        x: baseWx + structLx + 0.5,
        y: structBaseY,
        z: baseWz + structLz + 0.5,
        yaw: 0,
        hostile: true,
      });
      chunk.mobSpawns.push({
        id: 'spider',
        x: baseWx + structLx - 2 + 0.5,
        y: structBaseY,
        z: baseWz + structLz + 1 + 0.5,
        yaw: 0.5,
        hostile: true,
      });
      chunk.mobSpawns.push({
        id: 'skeleton',
        x: baseWx + structLx + 2 + 0.5,
        y: structBaseY,
        z: baseWz + structLz + 1 + 0.5,
        yaw: -0.5,
        hostile: true,
      });
    } else if (plan.kind === 'jungle_temple') {
      // Spawn inside the dark temple interior (lightLevel === 0 under solid mossy roof!)
      chunk.mobSpawns.push({
        id: 'golem',
        x: baseWx + structLx + 0.5,
        y: structBaseY + 1,
        z: baseWz + structLz + 0.5,
        yaw: 0,
        hostile: true,
      });
      chunk.mobSpawns.push({
        id: 'spider',
        x: baseWx + structLx - 1 + 0.5,
        y: structBaseY + 1,
        z: baseWz + structLz + 1 + 0.5,
        yaw: 0,
        hostile: true,
      });
    }
  }

  // 8. Underground-only hostiles (STRICTLY where sky is blocked & far from warm torches -> lightLevel === 0)
  if (world.config.caves && rng() < 0.28) {
    for (let attempt = 0; attempt < 12; attempt++) {
      const lx = 2 + Math.floor(rng() * (CHUNK_SIZE - 4));
      const lz = 2 + Math.floor(rng() * (CHUNK_SIZE - 4));
      const h = samples[lz * CHUNK_SIZE + lx].height;
      if (h < 12) continue;
      const y = 2 + Math.floor(rng() * Math.max(1, h - 6));
      if (
        !isSolidVoxel(data[localIndex(lx, y - 1, lz)]) ||
        data[localIndex(lx, y, lz)] !== V.AIR ||
        data[localIndex(lx, y + 1, lz)] !== V.AIR
      ) {
        continue;
      }
      let hasRoof = false;
      for (let cy = y + 2; cy < WORLD_HEIGHT; cy++) {
        const cv = data[localIndex(lx, cy, lz)];
        if (isSolidVoxel(cv) && cv !== V.LEAVES && cv !== V.GLASS && cv !== V.BED) {
          hasRoof = true;
          break;
        }
      }
      if (!hasRoof) continue;
      const wx = baseWx + lx;
      const wz = baseWz + lz;
      const lit = chunk.torches.some(
        (t) =>
          data[localIndex(t.x - baseWx, t.y, t.z - baseWz)] === VOXEL_TORCH &&
          Math.hypot(t.x - wx, t.y - y, t.z - wz) < 7.5,
      );
      if (lit) continue;
      const hostiles: NpcId[] = ['zombie', 'skeleton', 'slime', 'spider', 'creeper'];
      chunk.mobSpawns.push({
        id: hostiles[Math.floor(rng() * hostiles.length)],
        x: wx + 0.5,
        y,
        z: wz + 0.5,
        yaw: rng() * Math.PI * 2,
        hostile: true,
      });
      break;
    }
  }

  return chunk;
}

export function ensureChunk(world: VoxelWorld, cx: number, cz: number): WorldChunk {
  const key = chunkKey(cx, cz);
  const existing = world.chunks.get(key);
  if (existing) {
    existing.lastTouched = ++world.touchSeq;
    return existing;
  }
  const created = generateChunkData(world, cx, cz);
  world.chunks.set(key, created);
  // Neighboring chunks now need their shared seam faces refreshed
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const n = world.chunks.get(chunkKey(cx + dx, cz + dz));
    if (n) n.dirtyExposed = true;
  }
  return created;
}

export function rebuildTorchAndChestLists(world: VoxelWorld): void {
  const torches: Array<{ x: number; y: number; z: number }> = [];
  const chests: Array<{ x: number; y: number; z: number }> = [];
  const structures: WorldStructureMarker[] = [];
  const mobSpawns: WorldMobSpawn[] = [];
  for (const chunk of world.chunks.values()) {
    for (const t of chunk.torches) torches.push(t);
    for (const c of chunk.chests) chests.push(c);
    for (const s of chunk.structures) structures.push(s);
    for (const m of chunk.mobSpawns) mobSpawns.push(m);
  }
  world.torches = torches;
  world.chests = chests;
  world.structures = structures;
  world.mobSpawns = mobSpawns;
}

export function ensureChunksAround(
  world: VoxelWorld,
  wx: number,
  wz: number,
  radius: number,
  maxNewPerCall = Infinity,
): WorldChunk[] {
  const pcx = worldToChunk(wx);
  const pcz = worldToChunk(wz);
  const minCx = worldToChunk(world.minX);
  const maxCx = worldToChunk(world.maxX);
  const minCz = worldToChunk(world.minZ);
  const maxCz = worldToChunk(world.maxZ);

  const coords: Array<{ cx: number; cz: number; d2: number }> = [];
  for (let dz = -radius; dz <= radius; dz++) {
    const cz = pcz + dz;
    if (cz < minCz || cz > maxCz) continue;
    for (let dx = -radius; dx <= radius; dx++) {
      const cx = pcx + dx;
      if (cx < minCx || cx > maxCx) continue;
      coords.push({ cx, cz, d2: dx * dx + dz * dz });
    }
  }
  // Load nearest chunks first so ground under the player is always ready immediately
  coords.sort((a, b) => a.d2 - b.d2);

  const newlyCreated: WorldChunk[] = [];
  for (const { cx, cz } of coords) {
    const key = chunkKey(cx, cz);
    const existing = world.chunks.get(key);
    if (existing) {
      existing.lastTouched = ++world.touchSeq;
      continue;
    }
    if (newlyCreated.length >= maxNewPerCall) break;
    newlyCreated.push(ensureChunk(world, cx, cz));
  }
  if (newlyCreated.length > 0) {
    rebuildTorchAndChestLists(world);
  }
  return newlyCreated;
}

export function evictFarChunks(
  world: VoxelWorld,
  wx: number,
  wz: number,
  keepRadius: number,
): boolean {
  const pcx = worldToChunk(wx);
  const pcz = worldToChunk(wz);
  let removed = false;
  for (const [key, chunk] of world.chunks) {
    if (Math.abs(chunk.cx - pcx) > keepRadius || Math.abs(chunk.cz - pcz) > keepRadius) {
      world.chunks.delete(key);
      removed = true;
    }
  }
  if (removed) {
    rebuildTorchAndChestLists(world);
  }
  return removed;
}

export function applyWorldEdits(world: VoxelWorld, edits: Record<string, number>): void {
  for (const [k, v] of Object.entries(edits)) {
    const parts = k.split(',');
    const x = Number(parts[0]);
    const y = Number(parts[1]);
    const z = Number(parts[2]);
    if (
      Number.isInteger(x) &&
      Number.isInteger(y) &&
      Number.isInteger(z) &&
      y > 0 &&
      y < world.sizeY &&
      inWorldBounds(world, x, y, z)
    ) {
      world.edits.set(k, v);
      const chunk = world.chunks.get(chunkKey(worldToChunk(x), worldToChunk(z)));
      if (chunk) {
        setVoxel(world, x, y, z, v);
      }
    }
  }
  rebuildTorchAndChestLists(world);
}

// =============================================================================
// World Initialization (1536m or 3072m Wide, Truly Random Per Seed)
// =============================================================================
export function generateWorld(config: WorldConfig, initialChunkRadius = 2): VoxelWorld {
  const halfSize = config.size === 'medium' ? 1536 : 768; // 3072m or 1536m across!
  const sizeX = halfSize * 2;
  const sizeZ = halfSize * 2;
  const seedRng = mulberry32(config.seed ^ 0x51f15e);

  // Huge deterministic climate offset so even nearby seeds produce totally different starting worlds
  let climateOffsetX = Math.round((seedRng() - 0.5) * 60000);
  let climateOffsetZ = Math.round((seedRng() - 0.5) * 60000);

  // If the player requested a specific starting biome, spiral-search the seed's climate field for it
  // (while keeping the rest of the 1500-3000m world packed with all 7 biomes!)
  if (config.biome !== 'random') {
    const minH = config.biome === 'swamp' ? WATER_LEVEL + 1 : WATER_LEVEL + 2;
    let found = false;
    for (let r = 0; r <= 2400 && !found; r += 36) {
      const steps = Math.max(1, Math.round((2 * Math.PI * r) / 48));
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2 + seedRng() * 0.2;
        const tx = climateOffsetX + Math.round(Math.cos(a) * r);
        const tz = climateOffsetZ + Math.round(Math.sin(a) * r);
        const sample = sampleTerrainColumn(config.seed, 0, 0, tx, tz);
        if (sample.biome === config.biome && sample.height >= minH && !sample.isRiver) {
          climateOffsetX = tx;
          climateOffsetZ = tz;
          found = true;
          break;
        }
      }
    }
  }

  // Pick a scenic dry spawn spot near (0, 0)
  let spawnX = 0;
  let spawnZ = 0;
  let foundDry = false;
  for (let r = 0; r <= 96 && !foundDry; r += 4) {
    const steps = Math.max(1, Math.round((2 * Math.PI * r) / 8));
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const sx = Math.round(Math.cos(a) * r);
      const sz = Math.round(Math.sin(a) * r);
      const sample = sampleTerrainColumn(config.seed, sx, sz, climateOffsetX, climateOffsetZ);
      if (sample.height >= WATER_LEVEL + 2 && sample.height <= WORLD_HEIGHT - 8 && !sample.isRiver) {
        if (config.biome === 'random' || sample.biome === config.biome) {
          spawnX = sx;
          spawnZ = sz;
          foundDry = true;
          break;
        }
      }
    }
  }

  const world: VoxelWorld = {
    sizeX,
    sizeY: WORLD_HEIGHT,
    sizeZ,
    halfSize,
    minX: -halfSize,
    maxX: halfSize - 1,
    minZ: -halfSize,
    maxZ: halfSize - 1,
    waterLevel: WATER_LEVEL,
    climateOffsetX,
    climateOffsetZ,
    spawn: { x: spawnX + 0.5, y: WATER_LEVEL + 3, z: spawnZ + 0.5, yaw: seedRng() * Math.PI * 2 },
    panoramaCenter: { x: spawnX + 0.5, y: WATER_LEVEL + 2.5, z: spawnZ + 0.5 },
    chunks: new Map(),
    edits: new Map(),
    structures: [],
    torches: [],
    chests: [],
    mobSpawns: [],
    config: { ...config },
    touchSeq: 0,
  };

  // Pre-generate initial active chunks around spawn
  ensureChunksAround(world, spawnX, spawnZ, initialChunkRadius);

  // Ensure exact spawn column is clear of tree trunks / leaves / water
  let bestY = findSurfaceY(world, spawnX, spawnZ);
  for (let attempt = 0; attempt < 24; attempt++) {
    const sy = findSurfaceY(world, spawnX, spawnZ);
    const ground = getVoxel(world, spawnX, sy, spawnZ);
    if (
      sy >= WATER_LEVEL + 1 &&
      isNaturalGroundVoxel(ground) &&
      getVoxel(world, spawnX, sy + 1, spawnZ) === VOXEL_AIR &&
      getVoxel(world, spawnX, sy + 2, spawnZ) === VOXEL_AIR
    ) {
      bestY = sy;
      break;
    }
    spawnX += attempt % 2 === 0 ? 1 : -1;
    spawnZ += attempt % 4 < 2 ? 1 : -1;
  }

  // Clear any stray leaves directly overhead at spawn
  for (let cy = bestY + 1; cy <= bestY + 3 && cy < WORLD_HEIGHT; cy++) {
    if (getVoxel(world, spawnX, cy, spawnZ) === V.LEAVES) {
      setVoxel(world, spawnX, cy, spawnZ, VOXEL_AIR);
    }
  }

  world.spawn = {
    x: spawnX + 0.5,
    y: bestY + 1.005,
    z: spawnZ + 0.5,
    yaw: seedRng() * Math.PI * 2,
  };
  world.panoramaCenter = {
    x: spawnX + 0.5,
    y: Math.max(WATER_LEVEL + 1, bestY + 1.5),
    z: spawnZ + 0.5,
  };

  return world;
}

// =============================================================================
// DDA Voxel Raycast (Fast, Negative-Coordinate Safe)
// =============================================================================
export function raycastVoxel(
  world: VoxelWorld,
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  maxDist = 6.0,
): VoxelRayHit | null {
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-6) return null;
  const rx = dx / len;
  const ry = dy / len;
  const rz = dz / len;

  let ix = Math.floor(ox);
  let iy = Math.floor(oy);
  let iz = Math.floor(oz);

  const stepX = rx >= 0 ? 1 : -1;
  const stepY = ry >= 0 ? 1 : -1;
  const stepZ = rz >= 0 ? 1 : -1;

  const tDeltaX = Math.abs(rx) < 1e-7 ? Infinity : Math.abs(1 / rx);
  const tDeltaY = Math.abs(ry) < 1e-7 ? Infinity : Math.abs(1 / ry);
  const tDeltaZ = Math.abs(rz) < 1e-7 ? Infinity : Math.abs(1 / rz);

  let tMaxX =
    Math.abs(rx) < 1e-7 ? Infinity : (rx >= 0 ? ix + 1 - ox : ox - ix) / Math.abs(rx);
  let tMaxY =
    Math.abs(ry) < 1e-7 ? Infinity : (ry >= 0 ? iy + 1 - oy : oy - iy) / Math.abs(ry);
  let tMaxZ =
    Math.abs(rz) < 1e-7 ? Infinity : (rz >= 0 ? iz + 1 - oz : oz - iz) / Math.abs(rz);

  let nx = 0;
  let ny = 0;
  let nz = 0;
  let dist = 0;

  for (let i = 0; i < 64 && dist <= maxDist; i++) {
    if (inWorldBounds(world, ix, iy, iz)) {
      const v = getVoxel(world, ix, iy, iz);
      if (v !== VOXEL_AIR && v !== VOXEL_WATER) {
        return { x: ix, y: iy, z: iz, nx, ny, nz, voxel: v, distance: dist };
      }
    }
    if (tMaxX < tMaxY && tMaxX < tMaxZ) {
      dist = tMaxX;
      tMaxX += tDeltaX;
      ix += stepX;
      nx = -stepX;
      ny = 0;
      nz = 0;
    } else if (tMaxY < tMaxZ) {
      dist = tMaxY;
      tMaxY += tDeltaY;
      iy += stepY;
      nx = 0;
      ny = -stepY;
      nz = 0;
    } else {
      dist = tMaxZ;
      tMaxZ += tDeltaZ;
      iz += stepZ;
      nx = 0;
      ny = 0;
      nz = -stepZ;
    }
  }
  return null;
}

// =============================================================================
// AABB Voxel Collision Resolver (used by player & mobs)
// =============================================================================
export function collidesAt(
  world: VoxelWorld,
  x: number,
  y: number,
  z: number,
  halfW: number,
  height: number,
): boolean {
  const minX = Math.floor(x - halfW);
  const maxX = Math.floor(x + halfW - 1e-4);
  const minY = Math.floor(y);
  const maxY = Math.floor(y + height - 1e-4);
  const minZ = Math.floor(z - halfW);
  const maxZ = Math.floor(z + halfW - 1e-4);

  if (minX < world.minX || maxX > world.maxX || minZ < world.minZ || maxZ > world.maxZ) {
    return true;
  }
  for (let by = minY; by <= maxY; by++) {
    for (let bz = minZ; bz <= maxZ; bz++) {
      for (let bx = minX; bx <= maxX; bx++) {
        if (isSolidVoxel(getVoxel(world, bx, by, bz))) return true;
      }
    }
  }
  return false;
}

export interface MoveResult {
  x: number;
  y: number;
  z: number;
  vy: number;
  grounded: boolean;
  hitWall: boolean;
  steppedUp: boolean;
  inWater: boolean;
}

export function moveWithCollisions(
  world: VoxelWorld,
  x: number,
  y: number,
  z: number,
  dx: number,
  dy: number,
  dz: number,
  vy: number,
  halfW: number,
  height: number,
  allowStepUp: boolean,
): MoveResult {
  let nx = x;
  let ny = y;
  let nz = z;
  let nvy = vy;
  let grounded = false;
  let hitWall = false;
  let steppedUp = false;

  // Move X (check overhead headroom before stepping up 1 block)
  if (Math.abs(dx) > 1e-6) {
    if (!collidesAt(world, nx + dx, ny, nz, halfW, height)) {
      nx += dx;
    } else if (
      allowStepUp &&
      !collidesAt(world, nx, ny + 1.02, nz, halfW, height) &&
      !collidesAt(world, nx + dx, ny + 1.02, nz, halfW, height)
    ) {
      nx += dx;
      ny = Math.floor(ny) + 1.001;
      nvy = Math.max(0, nvy);
      steppedUp = true;
    } else {
      hitWall = true;
    }
  }

  // Move Z (check overhead headroom before stepping up 1 block)
  if (Math.abs(dz) > 1e-6) {
    if (!collidesAt(world, nx, ny, nz + dz, halfW, height)) {
      nz += dz;
    } else if (
      allowStepUp &&
      !collidesAt(world, nx, ny + 1.02, nz, halfW, height) &&
      !collidesAt(world, nx, ny + 1.02, nz + dz, halfW, height)
    ) {
      nz += dz;
      ny = Math.floor(ny) + 1.001;
      nvy = Math.max(0, nvy);
      steppedUp = true;
    } else {
      hitWall = true;
    }
  }

  // Move Y (sub-stepped so fast falls never tunnel through 1-block-thick floors or ceilings)
  if (Math.abs(dy) > 1e-6) {
    const steps = Math.max(1, Math.ceil(Math.abs(dy) / 0.35));
    const stepDy = dy / steps;
    for (let s = 0; s < steps; s++) {
      if (!collidesAt(world, nx, ny + stepDy, nz, halfW, height)) {
        ny += stepDy;
      } else {
        if (stepDy < 0) {
          ny = Math.floor(ny + stepDy) + 1.001;
          grounded = true;
        } else {
          ny = Math.floor(ny + stepDy + height) - height - 0.001;
        }
        nvy = 0;
        break;
      }
    }
  } else if (collidesAt(world, nx, ny - 0.06, nz, halfW, height)) {
    grounded = true;
  }

  const feetVoxel = getVoxel(world, Math.floor(nx), Math.floor(ny + 0.3), Math.floor(nz));
  const inWater = feetVoxel === VOXEL_WATER;

  return { x: nx, y: ny, z: nz, vy: nvy, grounded, hitWall, steppedUp, inWater };
}
