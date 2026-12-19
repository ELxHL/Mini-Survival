import { BLOCK_LIST, type BlockId } from './blocks';
import type { NpcId } from './catalog';

/**
 * Compact 1-byte voxel IDs for fast generation, collision, and InstancedMesh rendering:
 *   0       = air
 *   1..24   = BLOCK_LIST[id - 1].id
 *   25      = water (non-solid, translucent)
 *   26      = bedrock (indestructible world floor at y = 0)
 *   27      = torch (non-solid glowing 3D prop)
 */
export const VOXEL_AIR = 0;
export const VOXEL_WATER = 25;
export const VOXEL_BEDROCK = 26;
export const VOXEL_TORCH = 27;
export const VOXEL_COUNT = 28;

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
  WATER: VOXEL_WATER,
  BEDROCK: VOXEL_BEDROCK,
  TORCH: VOXEL_TORCH,
} as const;

export type SurvivalMode = 'survival' | 'creative';
export type BiomePreset = 'plains' | 'forest' | 'mountains';
export type WorldSize = 'small' | 'medium';

export interface WorldConfig {
  seed: number;
  biome: BiomePreset;
  size: WorldSize;
  caves: boolean;
  structures: boolean;
}

export interface WorldStructureMarker {
  kind: 'village' | 'watchtower' | 'ruin' | 'mine';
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

export interface VoxelWorld {
  sizeX: number;
  sizeY: number;
  sizeZ: number;
  waterLevel: number;
  data: Uint8Array;
  spawn: { x: number; y: number; z: number; yaw: number };
  panoramaCenter: { x: number; y: number; z: number };
  structures: WorldStructureMarker[];
  torches: Array<{ x: number; y: number; z: number }>;
  chests: Array<{ x: number; y: number; z: number }>;
  mobSpawns: WorldMobSpawn[];
  config: WorldConfig;
}

export function isSolidVoxel(v: number): boolean {
  return v !== VOXEL_AIR && v !== VOXEL_WATER && v !== VOXEL_TORCH;
}

export function isTransparentVoxel(v: number): boolean {
  return v === VOXEL_AIR || v === VOXEL_WATER || v === VOXEL_TORCH || v === V.GLASS;
}

export function isBreakableVoxel(v: number): boolean {
  return v !== VOXEL_AIR && v !== VOXEL_WATER && v !== VOXEL_BEDROCK;
}

export function isNaturalGroundVoxel(v: number): boolean {
  return v === V.GRASS || v === V.SAND || v === V.SNOW || v === V.DIRT;
}

/**
 * Computes effective light level (0..15) at a voxel position using:
 * - Sky occlusion (solid blocks above block sunlight; caves = 0, sunlit day = 15, under leaves = 11, night = 0)
 * - Nearby placed/generated torches (radius ~7 blocks)
 * Hostile monsters MUST only spawn where light level === 0.
 */
export function computeLightLevel(
  world: VoxelWorld,
  x: number,
  y: number,
  z: number,
  isNight: boolean,
): number {
  const ix = Math.max(0, Math.min(world.sizeX - 1, Math.floor(x)));
  const iy = Math.max(0, Math.min(world.sizeY - 1, Math.floor(y)));
  const iz = Math.max(0, Math.min(world.sizeZ - 1, Math.floor(z)));

  let skyLight = isNight ? 0 : 15;
  if (!isNight) {
    let seenLeaves = false;
    for (let cy = iy + 1; cy < world.sizeY; cy++) {
      const v = world.data[voxelIndex(world, ix, cy, iz)];
      if (v === VOXEL_AIR || v === VOXEL_WATER || v === VOXEL_TORCH || v === V.GLASS) {
        continue;
      }
      if (v === V.LEAVES) {
        seenLeaves = true;
        continue;
      }
      skyLight = 0;
      break;
    }
    if (skyLight > 0 && seenLeaves) {
      skyLight = 11;
    }
  }

  let torchLight = 0;
  for (let i = 0; i < world.torches.length; i++) {
    const t = world.torches[i];
    const d = Math.hypot(t.x - ix, t.y - iy, t.z - iz);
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

export function hashSeedString(input: string): number {
  const trimmed = input.trim();
  if (!trimmed) return 42071;
  const asNum = Number(trimmed);
  if (Number.isFinite(asNum) && /^-?\d+$/.test(trimmed)) {
    return (Math.abs(Math.trunc(asNum)) % 999999) + 1;
  }
  let h = 2166136261 >>> 0;
  for (let i = 0; i < trimmed.length; i++) {
    h ^= trimmed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h % 999999) + 1;
}

export function mulberry32(seed: number): () => number {
  let a = (seed | 0) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(ix: number, iz: number, seed: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function hash3(ix: number, iy: number, iz: number, seed: number): number {
  let n =
    Math.imul(ix, 374761393) +
    Math.imul(iy, 1274126177) +
    Math.imul(iz, 668265263) +
    Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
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
    sum += noise2(x * freq, z * freq, seed + i * 101) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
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

export function voxelIndex(
  world: Pick<VoxelWorld, 'sizeX' | 'sizeY' | 'sizeZ'>,
  x: number,
  y: number,
  z: number,
): number {
  return (y * world.sizeZ + z) * world.sizeX + x;
}

export function inWorldBounds(
  world: Pick<VoxelWorld, 'sizeX' | 'sizeY' | 'sizeZ'>,
  x: number,
  y: number,
  z: number,
): boolean {
  return x >= 0 && x < world.sizeX && y >= 0 && y < world.sizeY && z >= 0 && z < world.sizeZ;
}

export function getVoxel(world: VoxelWorld, x: number, y: number, z: number): number {
  if (y < 0) return VOXEL_BEDROCK;
  if (!inWorldBounds(world, x, y, z)) return VOXEL_AIR;
  return world.data[voxelIndex(world, x, y, z)];
}

export function setVoxel(
  world: VoxelWorld,
  x: number,
  y: number,
  z: number,
  value: number,
): boolean {
  if (!inWorldBounds(world, x, y, z)) return false;
  world.data[voxelIndex(world, x, y, z)] = value;
  return true;
}

export function isVoxelExposed(world: VoxelWorld, x: number, y: number, z: number): boolean {
  const v = getVoxel(world, x, y, z);
  if (v === VOXEL_AIR) return false;
  if (v === VOXEL_WATER) {
    // Only render water blocks touching air or transparent non-water
    const up = getVoxel(world, x, y + 1, z);
    if (up === VOXEL_AIR) return true;
    return (
      getVoxel(world, x + 1, y, z) === VOXEL_AIR ||
      getVoxel(world, x - 1, y, z) === VOXEL_AIR ||
      getVoxel(world, x, y, z + 1) === VOXEL_AIR ||
      getVoxel(world, x, y, z - 1) === VOXEL_AIR
    );
  }
  if (v === VOXEL_TORCH) return true;
  if (
    isTransparentVoxel(getVoxel(world, x + 1, y, z)) ||
    isTransparentVoxel(getVoxel(world, x - 1, y, z)) ||
    isTransparentVoxel(getVoxel(world, x, y + 1, z)) ||
    isTransparentVoxel(getVoxel(world, x, y - 1, z)) ||
    isTransparentVoxel(getVoxel(world, x, y, z + 1)) ||
    isTransparentVoxel(getVoxel(world, x, y, z - 1))
  ) {
    return true;
  }
  return false;
}

export function findSurfaceY(world: VoxelWorld, x: number, z: number): number {
  const cx = Math.max(0, Math.min(world.sizeX - 1, Math.floor(x)));
  const cz = Math.max(0, Math.min(world.sizeZ - 1, Math.floor(z)));
  for (let y = world.sizeY - 1; y >= 0; y--) {
    const v = getVoxel(world, cx, y, cz);
    if (isSolidVoxel(v) && v !== V.LEAVES) return y;
  }
  return 1;
}

export function editKey(x: number, y: number, z: number): string {
  return `${x},${y},${z}`;
}

export function applyWorldEdits(world: VoxelWorld, edits: Record<string, number>): void {
  for (const [k, v] of Object.entries(edits)) {
    const parts = k.split(',');
    const x = Number(parts[0]);
    const y = Number(parts[1]);
    const z = Number(parts[2]);
    if (Number.isInteger(x) && Number.isInteger(y) && Number.isInteger(z) && y > 0) {
      setVoxel(world, x, y, z, v);
    }
  }
  rebuildTorchAndChestLists(world);
}

export function rebuildTorchAndChestLists(world: VoxelWorld): void {
  const torches: Array<{ x: number; y: number; z: number }> = [];
  const chests: Array<{ x: number; y: number; z: number }> = [];
  for (let y = 1; y < world.sizeY; y++) {
    for (let z = 0; z < world.sizeZ; z++) {
      for (let x = 0; x < world.sizeX; x++) {
        const v = world.data[voxelIndex(world, x, y, z)];
        if (v === VOXEL_TORCH) torches.push({ x, y, z });
        else if (v === V.CHEST) chests.push({ x, y, z });
      }
    }
  }
  world.torches = torches;
  world.chests = chests;
}

/**
 * Generates a curated, lush, deterministic 3D survival world with:
 * - Rolling biome terrain + gentle sandy lake
 * - Dramatic guaranteed cave entrance + winding 3D underground caverns
 * - Depth-tiered clustered ore veins (coal, iron, gold, diamond, emerald)
 * - 4 explorable structures (village cabin, stone watchtower, ancient ruin, mine entrance)
 * - Trees (oak & birch) + pumpkins + safe scenic spawn facing landmarks
 */
export function generateWorld(config: WorldConfig): VoxelWorld {
  const sizeX = config.size === 'medium' ? 56 : 44;
  const sizeY = config.size === 'medium' ? 30 : 28;
  const sizeZ = config.size === 'medium' ? 56 : 44;
  const waterLevel = 9;
  const rng = mulberry32(config.seed * 7919 + 1337);
  const data = new Uint8Array(sizeX * sizeY * sizeZ);

  const world: VoxelWorld = {
    sizeX,
    sizeY,
    sizeZ,
    waterLevel,
    data,
    spawn: { x: Math.floor(sizeX / 2) + 0.5, y: 14, z: Math.floor(sizeZ * 0.72) + 0.5, yaw: 0 },
    panoramaCenter: { x: sizeX * 0.5, y: 13.5, z: sizeZ * 0.44 },
    structures: [],
    torches: [],
    chests: [],
    mobSpawns: [],
    config,
  };

  const cx = Math.floor(sizeX / 2);
  const cz = Math.floor(sizeZ / 2);
  const heightMap = new Int16Array(sizeX * sizeZ);

  // Seed-rotated landmark placement so every seed produces a genuinely different map layout & spawn!
  const rot = rng() * Math.PI * 2;
  const pickPolar = (
    offsetAngle: number,
    minR: number,
    maxR: number,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
  ): [number, number] => {
    const a = rot + offsetAngle + (rng() - 0.5) * 0.42;
    const r = minR + rng() * (maxR - minR);
    return [
      Math.max(minX, Math.min(maxX, Math.round(cx + Math.cos(a) * r))),
      Math.max(minZ, Math.min(maxZ, Math.round(cz + Math.sin(a) * r))),
    ];
  };

  const scaleR = sizeX / 44;
  const [spawnX, spawnZ] = pickPolar(Math.PI * 0.5, 9 * scaleR, 12.5 * scaleR, 8, sizeX - 9, 8, sizeZ - 9);
  const [villageX, villageZ] = pickPolar(-Math.PI * 0.72, 6 * scaleR, 10 * scaleR, 8, sizeX - 9, 8, sizeZ - 9);
  const [caveHillX, caveHillZ] = pickPolar(-Math.PI * 0.25, 6 * scaleR, 10 * scaleR, 8, sizeX - 9, 17, sizeZ - 11);
  const [towerX, towerZ] = pickPolar(-Math.PI * 0.98, 10 * scaleR, 14 * scaleR, 7, sizeX - 8, 7, sizeZ - 8);
  const [ruinX, ruinZ] = pickPolar(Math.PI * 0.12, 9 * scaleR, 13 * scaleR, 7, sizeX - 8, 7, sizeZ - 8);
  const [lakeX, lakeZ] = [
    Math.max(9, Math.min(sizeX - 10, Math.round(cx + (rng() - 0.5) * 5))),
    Math.max(9, Math.min(sizeZ - 10, Math.round(cz + (rng() - 0.5) * 5))),
  ];

  // Blacksmith / smelter shed offset cleanly beside main village cottage
  const forgeSideX = villageX <= cx ? 7 : -7;
  const forgeX = Math.max(7, Math.min(sizeX - 8, villageX + forgeSideX));
  const forgeZ = Math.max(7, Math.min(sizeZ - 8, villageZ + (rng() < 0.5 ? 2 : -1)));

  const baseH = config.biome === 'mountains' ? 12.6 + (rng() - 0.5) * 1.4 : config.biome === 'forest' ? 11.4 + (rng() - 0.5) * 1.2 : 11.0 + (rng() - 0.5) * 1.1;
  const ampH = config.biome === 'mountains' ? 10.5 + rng() * 3.0 : config.biome === 'forest' ? 5.2 + rng() * 2.4 : 4.2 + rng() * 2.2;
  const freqA = 0.044 + rng() * 0.032;
  const freqWarp = 0.032 + rng() * 0.025;
  const warpStrength = 2.6 + rng() * 3.8;
  const lakeShapeMode = Math.floor(rng() * 3); // 0 = oval lake, 1 = winding river, 2 = twin ponds
  const lakeRot = rng() * Math.PI;
  const lakeCos = Math.cos(lakeRot);
  const lakeSin = Math.sin(lakeRot);
  const lakeScaleX = 0.72 + rng() * 0.45;
  const lakeScaleZ = 0.85 + rng() * 0.55;
  const pond2X = Math.max(9, Math.min(sizeX - 10, lakeX + (rng() < 0.5 ? -8 : 8)));
  const pond2Z = Math.max(9, Math.min(sizeZ - 10, lakeZ + (rng() < 0.5 ? -6 : 6)));

  // 1. Heightmap + base strata (bedrock, stone, dirt, grass/sand/snow, water)
  for (let z = 0; z < sizeZ; z++) {
    for (let x = 0; x < sizeX; x++) {
      const wx = x + (noise2(x * freqWarp, z * freqWarp, config.seed + 19) - 0.5) * warpStrength;
      const wz = z + (noise2(x * freqWarp, z * freqWarp, config.seed + 97) - 0.5) * warpStrength;
      const n = fbm2(wx * freqA, wz * freqA, config.seed, 4);
      const ridge =
        config.biome === 'mountains'
          ? Math.pow(Math.max(0, 1 - Math.abs(fbm2(wx * 0.06, wz * 0.06, config.seed + 55, 2) * 2 - 1)), 2) * 5.8
          : Math.max(0, fbm2(wx * 0.08, wz * 0.08, config.seed + 211, 2) - 0.58) * 3.8;
      let h = baseH + (n - 0.46) * ampH + ridge;

      // Gently shape an elevated scenic meadow at spawn facing out across the world
      const dSpawn = Math.hypot(x - spawnX, z - spawnZ);
      const spawnBaseY = config.biome === 'mountains' ? 13.6 : 12.2;
      if (dSpawn < 7.5) {
        const t = smooth(1 - dSpawn / 7.5);
        h = h * (1 - t) + spawnBaseY * t;
      }

      // Gently lower any tall ridge directly between spawn and the vista center so spawn never stares at a dirt wall
      const vx0 = (villageX + lakeX) * 0.5;
      const vz0 = (villageZ + lakeZ) * 0.5;
      const segDx = vx0 - spawnX;
      const segDz = vz0 - spawnZ;
      const segLen2 = Math.max(1, segDx * segDx + segDz * segDz);
      const proj = Math.max(0, Math.min(1, ((x - spawnX) * segDx + (z - spawnZ) * segDz) / segLen2));
      const perp = Math.hypot(x - (spawnX + segDx * proj), z - (spawnZ + segDz * proj));
      if (perp < 4.5 && proj > 0.05 && proj < 0.95) {
        const ct = smooth(1 - perp / 4.5) * 0.82;
        const maxCorridorH = spawnBaseY - 0.6;
        if (h > maxCorridorH) h = h * (1 - ct) + maxCorridorH * ct;
      }

      // Seed-varied water feature: oval lake, winding river, or twin ponds
      const lx = x - lakeX;
      const lz = z - lakeZ;
      const rlx = lx * lakeCos - lz * lakeSin;
      const rlz = lx * lakeSin + lz * lakeCos;
      let dLake = Math.hypot(rlx * lakeScaleX, rlz * lakeScaleZ);
      if (lakeShapeMode === 1) {
        const riverCurve = Math.sin(rlx * 0.22 + config.seed * 0.1) * 3.4;
        dLake = Math.abs(rlz - riverCurve) * 1.45;
        if (Math.abs(rlx) > sizeX * 0.42) dLake += (Math.abs(rlx) - sizeX * 0.42) * 0.8;
      } else if (lakeShapeMode === 2) {
        const dPond2 = Math.hypot((x - pond2X) * 1.15, (z - pond2Z) * 0.95);
        dLake = Math.min(dLake * 1.18, dPond2 * 1.25);
      }
      if (dLake < 5.6 && dSpawn > 6.2) {
        const t = smooth(1 - dLake / 5.6);
        h = h * (1 - t) + (waterLevel - 2.3) * t;
      }

      // Level pad for village cluster (main cottage + blacksmith shed)
      if (config.structures) {
        const dVil = Math.hypot(x - villageX, z - villageZ);
        if (dVil < 6.8) {
          const t = smooth(1 - dVil / 6.8);
          h = h * (1 - t) + 12.0 * t;
        }
        const dForge = Math.hypot(x - forgeX, z - forgeZ);
        if (dForge < 5.2) {
          const t = smooth(1 - dForge / 5.2);
          h = h * (1 - t) + 12.0 * t;
        }
        const dTow = Math.hypot(x - towerX, z - towerZ);
        if (dTow < 5.5) {
          const t = smooth(1 - dTow / 5.5);
          h = h * (1 - t) + 14.0 * t;
        }
        const dRuin = Math.hypot(x - ruinX, z - ruinZ);
        if (dRuin < 5.2) {
          const t = smooth(1 - dRuin / 5.2);
          h = h * (1 - t) + 12.0 * t;
        }
      }

      // Raise a dramatic rocky cave hill north-east of spawn so the cave mouth opens cleanly!
      if (config.caves) {
        const dHill = Math.hypot((x - caveHillX) * 0.85, (z - caveHillZ) * 0.9);
        if (dHill < 9.5) {
          const t = smooth(1 - dHill / 9.5);
          h = Math.max(h, 11.5 + t * 8.2);
        }
      }

      // Subtle natural coast dip at outer perimeter so horizon ocean feels seamless
      const edgeDist = Math.min(x, z, sizeX - 1 - x, sizeZ - 1 - z);
      if (edgeDist < 5) {
        const t = smooth(1 - edgeDist / 5);
        h = h * (1 - t) + (waterLevel - 0.6) * t;
      }

      const iy = Math.max(3, Math.min(sizeY - 7, Math.round(h)));
      heightMap[z * sizeX + x] = iy;

      setVoxel(world, x, 0, z, V.BEDROCK);
      const isSnowPeak = config.biome === 'mountains' && iy >= 17;
      const isBeach = iy <= waterLevel + 1 && dLake < 7.2 || (edgeDist < 5 && iy <= waterLevel + 1);

      for (let y = 1; y <= iy; y++) {
        if (y === iy) {
          if (isSnowPeak) setVoxel(world, x, y, z, V.SNOW);
          else if (isBeach || iy < waterLevel) setVoxel(world, x, y, z, V.SAND);
          else setVoxel(world, x, y, z, V.GRASS);
        } else if (y >= iy - 2) {
          setVoxel(world, x, y, z, isBeach || iy < waterLevel ? V.SAND : V.DIRT);
        } else {
          setVoxel(world, x, y, z, V.STONE);
        }
      }
      if (iy < waterLevel) {
        for (let y = iy + 1; y <= waterLevel; y++) {
          setVoxel(world, x, y, z, V.WATER);
        }
      }
    }
  }

  // 2. Clustered depth-tiered ore veins embedded in stone
  const placeOreVeins = (
    voxelId: number,
    attempts: number,
    minY: number,
    maxY: number,
    veinSize: number,
  ) => {
    for (let i = 0; i < attempts; i++) {
      let ox = 2 + Math.floor(rng() * (sizeX - 4));
      let oy = minY + Math.floor(rng() * Math.max(1, maxY - minY));
      let oz = 2 + Math.floor(rng() * (sizeZ - 4));
      for (let s = 0; s < veinSize; s++) {
        if (getVoxel(world, ox, oy, oz) === V.STONE) {
          setVoxel(world, ox, oy, oz, voxelId);
        }
        ox += Math.floor(rng() * 3) - 1;
        oy += Math.floor(rng() * 3) - 1;
        oz += Math.floor(rng() * 3) - 1;
        ox = Math.max(1, Math.min(sizeX - 2, ox));
        oy = Math.max(1, Math.min(sizeY - 3, oy));
        oz = Math.max(1, Math.min(sizeZ - 2, oz));
      }
    }
  };

  const scale = (sizeX * sizeZ) / (44 * 44);
  placeOreVeins(V.COAL_ORE, Math.round(52 * scale), 2, 16, 6);
  placeOreVeins(V.IRON_ORE, Math.round(42 * scale), 2, 13, 5);
  placeOreVeins(V.GOLD_ORE, Math.round(24 * scale), 2, 9, 4);
  placeOreVeins(V.DIAMOND_ORE, Math.round(16 * scale), 1, 6, 4);
  placeOreVeins(V.EMERALD_ORE, Math.round(14 * scale), 2, 12, 3);

  // 3. Caves — 3D underground cheese/worm caverns + guaranteed open dramatic cave tunnel
  if (config.caves) {
    for (let y = 2; y <= 14; y++) {
      for (let z = 3; z < sizeZ - 3; z++) {
        for (let x = 3; x < sizeX - 3; x++) {
          const surf = heightMap[z * sizeX + x];
          if (y > surf - 3) continue;
          // Don't drain the lake or undercut spawn directly
          if (Math.hypot(x - lakeX, z - lakeZ) < 6.2 && y > 4) continue;
          if (Math.hypot(x - spawnX, z - spawnZ) < 4.5 && y > 7) continue;
          const nA = noise3(x * 0.11, y * 0.15, z * 0.11, config.seed + 303);
          const nB = noise3(x * 0.19, y * 0.19, z * 0.19, config.seed + 709);
          const threshold = config.biome === 'forest' ? 0.625 : 0.655;
          if (nA > threshold && nB > 0.36) {
            setVoxel(world, x, y, z, V.AIR);
          }
        }
      }
    }

    // Carve an inviting wide stepped mine shaft embedded in a solid lush hillside into a gleaming cavern!
    const mouthX = caveHillX;
    const mouthZ = caveHillZ + 6;
    const mouthY = Math.max(waterLevel + 2, Math.min(15, heightMap[mouthZ * sizeX + mouthX]));

    const carveSphere = (px: number, py: number, pz: number, r: number) => {
      const ir = Math.ceil(r);
      for (let dy = -ir; dy <= ir; dy++) {
        for (let dz = -ir; dz <= ir; dz++) {
          for (let dx = -ir; dx <= ir; dx++) {
            const nx = Math.round(px + dx);
            const ny = Math.round(py + dy);
            const nz = Math.round(pz + dz);
            if (ny < 2 || ny >= sizeY - 2) continue;
            if (!inWorldBounds(world, nx, ny, nz)) continue;
            const d = Math.hypot(dx, dy * 0.92, dz);
            if (d <= r) {
              setVoxel(world, nx, ny, nz, V.AIR);
            } else if (d <= r + 1.1 && getVoxel(world, nx, ny, nz) === V.DIRT && ny <= mouthY + 3) {
              setVoxel(world, nx, ny, nz, rng() < 0.28 ? V.COBBLE : V.STONE);
            }
          }
        }
      }
    };

    // Build a solid rounded earthen hill mound behind & above the mine portal (zero sky leaking through roof!)
    const capVoxel = config.biome === 'mountains' ? V.SNOW : V.GRASS;
    for (let dz = -11; dz <= 0; dz++) {
      for (let dx = -5; dx <= 5; dx++) {
        const hx = mouthX + dx;
        const hz = mouthZ + dz;
        if (!inWorldBounds(world, hx, mouthY, hz)) continue;
        const distX = Math.abs(dx) / 5.2;
        const distZ = dz >= -3 ? 0 : Math.abs(dz + 3) / 8.5;
        const dome = Math.max(0, 1 - distX * distX * 0.9 - distZ * distZ * 0.55);
        if (dome <= 0.08 && dz < -1) continue;
        const topH = Math.min(sizeY - 3, Math.round(mouthY + 4 + dome * 2.6));
        for (let y = Math.max(1, mouthY - 3); y <= topH; y++) {
          if (y === topH) setVoxel(world, hx, y, hz, capVoxel);
          else if (y === topH - 1) setVoxel(world, hx, y, hz, V.DIRT);
          else setVoxel(world, hx, y, hz, V.STONE);
        }
      }
    }

    // Carve clean 3-wide x 3-tall walkable stepped mine shaft going straight north (-Z) and descending into the hill
    let shaftFloorY = mouthY;
    const shaftLen = 13;
    for (let step = 0; step < shaftLen; step++) {
      const sz = mouthZ - step;
      if (sz < 5) break;
      if (step >= 3 && step % 2 === 1 && shaftFloorY > 4) {
        shaftFloorY -= 1;
      }
      // Solid stone/cobble shell around the shaft (floor + walls + ceiling)
      for (let dx = -2; dx <= 2; dx++) {
        const sx = mouthX + dx;
        if (!inWorldBounds(world, sx, shaftFloorY, sz)) continue;
        setVoxel(world, sx, shaftFloorY, sz, (sx + sz) % 3 === 0 ? V.COBBLE : V.STONE);
        if (Math.abs(dx) === 2) {
          for (let cy = shaftFloorY + 1; cy <= shaftFloorY + 3; cy++) {
            setVoxel(world, sx, cy, sz, V.STONE);
          }
        } else {
          // Open 3-wide x 3-tall corridor (extra headroom on step-down rows for smooth walking)
          const headH = step >= 3 && step % 2 === 1 ? 4 : 3;
          for (let cy = shaftFloorY + 1; cy <= shaftFloorY + headH; cy++) {
            setVoxel(world, sx, cy, sz, V.AIR);
          }
          // Stone ceiling cap so hillside never leaks daylight
          if (shaftFloorY + headH + 1 < sizeY - 1) {
            const above = getVoxel(world, sx, shaftFloorY + headH + 1, sz);
            if (above === V.AIR || above === V.WATER) {
              setVoxel(world, sx, shaftFloorY + headH + 1, sz, V.STONE);
            }
          }
        }
      }
      // Warm torches mounted flush inside the shaft wall
      if (step === 2 || step === 6 || step === 10) {
        const tx = step === 6 ? mouthX + 1 : mouthX - 1;
        setVoxel(world, tx, shaftFloorY + 2, sz, V.TORCH);
      }
    }

    // Main treasure cavern connected directly to the bottom of the mine shaft!
    const cavX = Math.max(6, Math.min(sizeX - 7, mouthX));
    const cavY = Math.max(5, shaftFloorY + 1);
    const cavZ = Math.max(6, mouthZ - shaftLen - 2);
    carveSphere(cavX, cavY + 0.5, cavZ, 3.8);
    // Keep cavern floor flat and walkable
    for (let dx = -3; dx <= 3; dx++) {
      for (let dz = -3; dz <= 3; dz++) {
        if (Math.hypot(dx, dz) <= 3.4 && inWorldBounds(world, cavX + dx, Math.max(1, cavY - 2), cavZ + dz)) {
          setVoxel(world, cavX + dx, Math.max(1, cavY - 2), cavZ + dz, V.STONE);
        }
      }
    }

    // Embedded visible ores (flush in side walls of tunnel and cavern, never blocking the doorway!)
    const cavernOres: Array<[number, number, number, number]> = [
      [cavX + 3, cavY, cavZ, V.DIAMOND_ORE],
      [cavX + 3, cavY + 1, cavZ - 1, V.DIAMOND_ORE],
      [cavX - 3, cavY, cavZ, V.EMERALD_ORE],
      [cavX - 3, cavY + 1, cavZ + 1, V.EMERALD_ORE],
      [cavX, cavY + 1, cavZ - 3, V.GOLD_ORE],
      [cavX + 1, cavY, cavZ - 3, V.GOLD_ORE],
      [mouthX + 2, mouthY + 2, mouthZ - 1, V.IRON_ORE],
      [mouthX + 2, mouthY + 1, mouthZ - 2, V.IRON_ORE],
      [mouthX - 2, mouthY + 2, mouthZ - 1, V.COAL_ORE],
      [mouthX - 2, mouthY + 1, mouthZ - 3, V.COAL_ORE],
    ];
    for (const [ox, oy, oz, ov] of cavernOres) {
      if (inWorldBounds(world, ox, oy, oz) && oy >= 1) {
        setVoxel(world, ox, oy, oz, ov);
      }
    }
    const chestFloorY = Math.max(1, cavY - 2);
    if (inWorldBounds(world, cavX, chestFloorY + 1, cavZ)) {
      setVoxel(world, cavX, chestFloorY, cavZ, V.STONE_BRICK);
      setVoxel(world, cavX, chestFloorY + 1, cavZ, V.CHEST);
      setVoxel(world, cavX + 1, chestFloorY + 1, cavZ, V.TORCH);
      setVoxel(world, cavX - 1, chestFloorY + 1, cavZ, V.TORCH);
    }

    // Solid anchored cobblestone entry apron (filled all the way down — zero gap or floating bench!)
    const fillApronColumn = (fx: number, topY: number, fz: number, topMat: number) => {
      if (!inWorldBounds(world, fx, topY, fz)) return;
      for (let y = topY - 1; y >= 1; y--) {
        if (isSolidVoxel(getVoxel(world, fx, y, fz))) break;
        setVoxel(world, fx, y, fz, V.STONE);
      }
      setVoxel(world, fx, topY, fz, topMat);
      for (let cy = topY + 1; cy <= topY + 5; cy++) {
        setVoxel(world, fx, cy, fz, V.AIR);
      }
    };
    for (let dx = -3; dx <= 3; dx++) {
      for (let dz = 1; dz <= 3; dz++) {
        fillApronColumn(
          mouthX + dx,
          mouthY,
          mouthZ + dz,
          Math.abs(dx + dz) % 2 === 0 ? V.COBBLE : V.STONE,
        );
      }
    }
    // Gentle 2-step stair leading up to the mine apron
    for (let dx = -1; dx <= 1; dx++) {
      fillApronColumn(mouthX + dx, Math.max(waterLevel + 1, mouthY - 1), mouthZ + 4, V.COBBLE);
      fillApronColumn(mouthX + dx, Math.max(waterLevel + 1, mouthY - 2), mouthZ + 5, V.COBBLE);
    }

    // Timber mine entrance archway with glowing torches & starter supply props on the solid apron
    if (config.structures) {
      for (let y = mouthY + 1; y <= mouthY + 3; y++) {
        setVoxel(world, mouthX - 2, y, mouthZ + 1, V.OAK_LOG);
        setVoxel(world, mouthX + 2, y, mouthZ + 1, V.OAK_LOG);
      }
      for (let dx = -2; dx <= 2; dx++) {
        setVoxel(world, mouthX + dx, mouthY + 4, mouthZ + 1, V.OAK_PLANK);
      }
      setVoxel(world, mouthX - 1, mouthY + 3, mouthZ + 1, V.TORCH);
      setVoxel(world, mouthX + 1, mouthY + 3, mouthZ + 1, V.TORCH);
      setVoxel(world, mouthX - 3, mouthY + 1, mouthZ + 2, V.CRAFTING);
      setVoxel(world, mouthX + 3, mouthY + 1, mouthZ + 2, V.CHEST);
      setVoxel(world, mouthX + 3, mouthY + 1, mouthZ + 1, V.TNT);
      world.structures.push({
        kind: 'mine',
        label: 'Cửa Hầm Mỏ',
        x: mouthX,
        y: mouthY + 1,
        z: mouthZ + 1,
      });
    }

    // 3b. Two extra randomized surface cave entrances sloping underground with wall torches & ores
    for (let ci = 0; ci < 2; ci++) {
      let ex = 0;
      let ez = 0;
      let found = false;
      for (let attempt = 0; attempt < 24; attempt++) {
        const tx = 7 + Math.floor(rng() * (sizeX - 14));
        const tz = 7 + Math.floor(rng() * (sizeZ - 14));
        if (Math.hypot(tx - spawnX, tz - spawnZ) < 8) continue;
        if (Math.hypot(tx - villageX, tz - villageZ) < 9) continue;
        if (Math.hypot(tx - lakeX, tz - lakeZ) < 6.5) continue;
        if (Math.hypot(tx - caveHillX, tz - caveHillZ) < 10) continue;
        const sy = heightMap[tz * sizeX + tx];
        if (sy >= waterLevel + 2) {
          ex = tx;
          ez = tz;
          found = true;
          break;
        }
      }
      if (!found) continue;
      const dirA = rng() * Math.PI * 2;
      const cdx = Math.cos(dirA);
      const cdz = Math.sin(dirA);
      const startY = Math.max(waterLevel + 2, heightMap[ez * sizeX + ex]);
      for (let s = 0; s < 10; s++) {
        const px = ex + cdx * s * 1.15;
        const pz = ez + cdz * s * 1.15;
        const py = startY - s * 0.72;
        if (py < 3 || px < 4 || px > sizeX - 5 || pz < 4 || pz > sizeZ - 5) break;
        carveSphere(px, py, pz, s < 2 ? 1.8 : 2.15);
        if (s === 2 || s === 7) {
          const tx = Math.round(px);
          const ty = Math.max(2, Math.round(py) - 1);
          const tz = Math.round(pz);
          if (inWorldBounds(world, tx, ty, tz) && getVoxel(world, tx, ty, tz) === V.AIR) {
            setVoxel(world, tx, ty, tz, V.TORCH);
          }
        }
      }
      // Sprinkle visible coal/iron veins near cave wall
      const opx = Math.max(3, Math.min(sizeX - 4, Math.round(ex + cdx * 6 + cdz * 2)));
      const opz = Math.max(3, Math.min(sizeZ - 4, Math.round(ez + cdz * 6 - cdx * 2)));
      const opy = Math.max(3, Math.min(startY - 3, sizeY - 5));
      if (inWorldBounds(world, opx, opy, opz)) {
        setVoxel(world, opx, opy, opz, ci === 0 ? V.IRON_ORE : V.COAL_ORE);
        if (inWorldBounds(world, opx, opy + 1, opz)) {
          setVoxel(world, opx, opy + 1, opz, ci === 0 ? V.COAL_ORE : V.GOLD_ORE);
        }
      }
    }
  }

  // 4. Surface Structures (Village Cabin, Stone Watchtower, Ancient Ruin)
  const fillFoundation = (x0: number, x1: number, z0: number, z1: number, topY: number, mat: number) => {
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        for (let y = topY; y >= 1; y--) {
          if (isSolidVoxel(getVoxel(world, x, y, z))) break;
          setVoxel(world, x, y, z, mat);
        }
        setVoxel(world, x, topY, z, mat);
        for (let y = topY + 1; y <= topY + 7; y++) {
          setVoxel(world, x, y, z, V.AIR);
        }
      }
    }
  };

  if (config.structures) {
    // 4a. Cozy Village Cabin (seed-varied roof/timber materials for distinct village aesthetics!)
    const roofPalette = [V.BRICK, V.OAK_PLANK, V.STONE_BRICK];
    const villageRoof = roofPalette[Math.floor(rng() * roofPalette.length)];
    const cornerPostMat = rng() < 0.42 ? V.BIRCH_LOG : V.OAK_LOG;
    const vy = Math.max(waterLevel + 2, 12);
    fillFoundation(villageX - 3, villageX + 3, villageZ - 2, villageZ + 3, vy, V.STONE_BRICK);
    for (let y = 1; y <= 3; y++) {
      for (let dx = -3; dx <= 3; dx++) {
        for (let dz = -2; dz <= 2; dz++) {
          const isEdgeX = Math.abs(dx) === 3;
          const isEdgeZ = Math.abs(dz) === 2;
          if (!isEdgeX && !isEdgeZ) continue;
          const isCorner = isEdgeX && isEdgeZ;
          const isDoor = dz === 2 && dx === 0 && (y === 1 || y === 2);
          const isWindow =
            y === 2 &&
            ((isEdgeZ && Math.abs(dx) === 2) || (isEdgeX && dz === 0));
          if (isDoor) continue;
          if (isCorner) setVoxel(world, villageX + dx, vy + y, villageZ + dz, cornerPostMat);
          else if (isWindow) setVoxel(world, villageX + dx, vy + y, villageZ + dz, V.GLASS);
          else setVoxel(world, villageX + dx, vy + y, villageZ + dz, y === 1 ? V.COBBLE : V.OAK_PLANK);
        }
      }
    }
    // Warm pitched roof (varied per seed)
    for (let r = 0; r <= 2; r++) {
      for (let dx = -4 + r; dx <= 4 - r; dx++) {
        for (let dz = -3; dz <= 3; dz++) {
          if (r === 2 && Math.abs(dz) === 3) continue;
          setVoxel(world, villageX + dx, vy + 4 + r, villageZ + dz, villageRoof);
        }
      }
    }
    // Cozy interior workbench, furnace, bookshelf, loot chest & glowing torches
    setVoxel(world, villageX - 2, vy + 1, villageZ - 1, V.CRAFTING);
    setVoxel(world, villageX - 1, vy + 1, villageZ - 1, V.FURNACE);
    setVoxel(world, villageX + 2, vy + 1, villageZ - 1, V.CHEST);
    setVoxel(world, villageX + 1, vy + 1, villageZ - 1, V.BOOKSHELF);
    setVoxel(world, villageX + 1, vy + 2, villageZ - 1, V.BOOKSHELF);
    setVoxel(world, villageX, vy + 3, villageZ, V.TORCH);
    setVoxel(world, villageX - 1, vy + 2, villageZ + 3, V.TORCH);
    setVoxel(world, villageX + 1, vy + 1, villageZ + 3, V.PUMPKIN);
    world.structures.push({
      kind: 'village',
      label: 'Làng Dân Làng',
      x: villageX,
      y: vy + 1,
      z: villageZ + 3,
    });

    // 4a-ii. Village Blacksmith / Smelter Shed with forge furnace, chest & glowing torch path
    fillFoundation(forgeX - 2, forgeX + 2, forgeZ - 2, forgeZ + 2, vy, V.COBBLE);
    for (let y = 1; y <= 3; y++) {
      for (let dx = -2; dx <= 2; dx++) {
        for (let dz = -2; dz <= 2; dz++) {
          const isBack = dz === -2;
          const isSide = Math.abs(dx) === 2 && dz <= 0;
          const isPost = Math.abs(dx) === 2 && dz === 2;
          if (!isBack && !isSide && !isPost) continue;
          if (isPost || (isBack && Math.abs(dx) === 2)) {
            setVoxel(world, forgeX + dx, vy + y, forgeZ + dz, V.OAK_LOG);
          } else {
            setVoxel(world, forgeX + dx, vy + y, forgeZ + dz, V.COBBLE);
          }
        }
      }
    }
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        setVoxel(world, forgeX + dx, vy + 4, forgeZ + dz, Math.abs(dx) === 2 || Math.abs(dz) === 2 ? V.OAK_PLANK : V.STONE_BRICK);
      }
    }
    setVoxel(world, forgeX - 1, vy + 1, forgeZ - 1, V.FURNACE);
    setVoxel(world, forgeX, vy + 1, forgeZ - 1, V.FURNACE);
    setVoxel(world, forgeX + 1, vy + 1, forgeZ - 1, V.CRAFTING);
    setVoxel(world, forgeX + 1, vy + 1, forgeZ + 1, V.CHEST);
    setVoxel(world, forgeX - 1, vy + 1, forgeZ, V.IRON_ORE);
    setVoxel(world, forgeX - 2, vy + 2, forgeZ + 2, V.TORCH);
    setVoxel(world, forgeX + 2, vy + 2, forgeZ + 2, V.TORCH);

    // Cobblestone lane & wooden torch lamp posts linking the cottage and blacksmith
    const laneSteps = 8;
    for (let i = 0; i <= laneSteps; i++) {
      const lx = Math.round(villageX + (forgeX - villageX) * (i / laneSteps));
      const lz = Math.round(villageZ + 3 + (forgeZ + 3 - (villageZ + 3)) * (i / laneSteps));
      if (inWorldBounds(world, lx, vy, lz)) {
        setVoxel(world, lx, vy, lz, i % 2 === 0 ? V.COBBLE : V.STONE_BRICK);
        if (i === 4 && inWorldBounds(world, lx, vy + 3, lz + 1)) {
          setVoxel(world, lx, vy, lz + 1, V.COBBLE);
          setVoxel(world, lx, vy + 1, lz + 1, V.OAK_LOG);
          setVoxel(world, lx, vy + 2, lz + 1, V.OAK_LOG);
          setVoxel(world, lx, vy + 3, lz + 1, V.TORCH);
        }
      }
    }
    // Village front yard lamp post
    const lampX = Math.max(4, Math.min(sizeX - 5, villageX - 3));
    const lampZ = Math.max(4, Math.min(sizeZ - 5, villageZ + 4));
    const lampY = findSurfaceY(world, lampX, lampZ);
    if (lampY > waterLevel && lampY + 3 < sizeY - 2) {
      setVoxel(world, lampX, lampY + 1, lampZ, V.OAK_LOG);
      setVoxel(world, lampX, lampY + 2, lampZ, V.OAK_LOG);
      setVoxel(world, lampX, lampY + 3, lampZ, V.TORCH);
    }

    // 4b. Tall Stone Watchtower (5x5, seed-varied height!)
    const towerHeight = 6 + Math.floor(rng() * 3); // 6..8 stories before deck
    const ty = Math.max(waterLevel + 3, 14);
    fillFoundation(towerX - 2, towerX + 2, towerZ - 2, towerZ + 2, ty, V.COBBLE);
    for (let y = 1; y <= towerHeight; y++) {
      for (let dx = -2; dx <= 2; dx++) {
        for (let dz = -2; dz <= 2; dz++) {
          const isEdgeX = Math.abs(dx) === 2;
          const isEdgeZ = Math.abs(dz) === 2;
          if (!isEdgeX && !isEdgeZ) continue;
          const isCorner = isEdgeX && isEdgeZ;
          const isDoor = dz === 2 && dx === 0 && (y === 1 || y === 2);
          const isSlit = (y === 4 || y === 6) && (dx === 0 || dz === 0) && !isCorner;
          if (isDoor) continue;
          if (isCorner) setVoxel(world, towerX + dx, ty + y, towerZ + dz, V.OAK_LOG);
          else if (isSlit) setVoxel(world, towerX + dx, ty + y, towerZ + dz, V.GLASS);
          else {
            setVoxel(
              world,
              towerX + dx,
              ty + y,
              towerZ + dz,
              (dx + y + dz) % 3 === 0 ? V.COBBLE : V.STONE_BRICK,
            );
          }
        }
      }
    }
    // Overhanging wooden lookout deck + battlements + beacon pumpkin & chest
    for (let dx = -3; dx <= 3; dx++) {
      for (let dz = -3; dz <= 3; dz++) {
        setVoxel(world, towerX + dx, ty + towerHeight + 1, towerZ + dz, V.OAK_PLANK);
        if ((Math.abs(dx) === 3 || Math.abs(dz) === 3) && (dx + dz) % 2 === 0) {
          setVoxel(world, towerX + dx, ty + towerHeight + 2, towerZ + dz, V.STONE_BRICK);
        }
      }
    }
    setVoxel(world, towerX, ty + towerHeight + 2, towerZ, V.PUMPKIN);
    setVoxel(world, towerX + 1, ty + 1, towerZ - 1, V.CHEST);
    setVoxel(world, towerX - 2, ty + towerHeight + 2, towerZ + 2, V.TORCH);
    setVoxel(world, towerX + 2, ty + towerHeight + 2, towerZ - 2, V.TORCH);
    world.structures.push({
      kind: 'watchtower',
      label: 'Tháp Canh Đá',
      x: towerX,
      y: ty + 1,
      z: towerZ,
    });
    // Seed-varied cozy pumpkin garden patch next to village
    const gx0 = Math.max(5, Math.min(sizeX - 7, villageX + (forgeSideX > 0 ? -6 : 5)));
    const gz0 = Math.max(5, Math.min(sizeZ - 7, villageZ - 1));
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        const px = gx0 + dx;
        const pz = gz0 + dz;
        if (Math.hypot(px - lakeX, pz - lakeZ) < 4.5) continue;
        const sy = findSurfaceY(world, px, pz);
        if (sy > waterLevel && isNaturalGroundVoxel(getVoxel(world, px, sy, pz))) {
          setVoxel(world, px, sy, pz, dx === 0 && dz === 0 ? V.WATER : V.DIRT);
          if ((Math.abs(dx) === 1 && dz === 0) || (dx === 0 && Math.abs(dz) === 1)) {
            if (getVoxel(world, px, sy + 1, pz) === V.AIR) {
              setVoxel(world, px, sy + 1, pz, V.PUMPKIN);
            }
          }
        }
      }
    }
    // 4c. Ancient Ruin Archway with hidden gold & emerald treasure
    const ry = Math.max(waterLevel + 2, 12);
    fillFoundation(ruinX - 2, ruinX + 2, ruinZ - 2, ruinZ + 2, ry, V.STONE_BRICK);
    for (let y = 1; y <= 4; y++) {
      setVoxel(world, ruinX - 2, ry + y, ruinZ - 1, y % 2 === 0 ? V.COBBLE : V.STONE_BRICK);
      setVoxel(world, ruinX + 2, ry + y, ruinZ - 1, y % 2 === 1 ? V.COBBLE : V.STONE_BRICK);
    }
    for (let dx = -2; dx <= 2; dx++) {
      if (dx !== 1) setVoxel(world, ruinX + dx, ry + 5, ruinZ - 1, V.STONE_BRICK);
    }
    setVoxel(world, ruinX, ry + 1, ruinZ - 1, V.GOLD_ORE);
    setVoxel(world, ruinX, ry + 2, ruinZ - 1, V.CHEST);
    setVoxel(world, ruinX - 1, ry + 1, ruinZ + 1, V.EMERALD_ORE);
    setVoxel(world, ruinX + 2, ry + 2, ruinZ + 1, V.TORCH);
    world.structures.push({
      kind: 'ruin',
      label: 'Tàn Tích Cổ',
      x: ruinX,
      y: ry + 1,
      z: ruinZ,
    });
  }

  // 5. Lush Oak & Birch Trees + scattered glowing pumpkins (keeping spawn sightline & structures clear!)
  const isNearReserved = (x: number, z: number): boolean => {
    if (Math.hypot(x - spawnX, z - spawnZ) < 6.5) return true;
    // Keep narrow scenic sightline corridor from spawn toward village & cave mouth open
    if (Math.abs(x - spawnX) < 3.5 && z < spawnZ && z > spawnZ - 12) return true;
    if (Math.hypot(x - lakeX, z - lakeZ) < 5.6) return true;
    if (config.caves && Math.hypot(x - caveHillX, z - (caveHillZ + 6)) < 5.5) return true;
    for (const s of world.structures) {
      if (Math.hypot(x - s.x, z - s.z) < 6.2) return true;
    }
    return false;
  };

  const treeAttempts = config.biome === 'forest' ? 110 : config.biome === 'mountains' ? 50 : 72;
  const placedTrees: Array<[number, number]> = [];
  for (let i = 0; i < treeAttempts; i++) {
    const tx = 4 + Math.floor(rng() * (sizeX - 8));
    const tz = 4 + Math.floor(rng() * (sizeZ - 8));
    if (isNearReserved(tx, tz)) continue;
    if (placedTrees.some(([px, pz]) => Math.hypot(px - tx, pz - tz) < 4.1)) continue;
    const sy = findSurfaceY(world, tx, tz);
    if (sy >= sizeY - 8 || sy <= waterLevel) continue;
    const ground = getVoxel(world, tx, sy, tz);
    if (ground !== V.GRASS && ground !== V.SNOW) continue;

    const isBirch = rng() < 0.34;
    const logV = isBirch ? V.BIRCH_LOG : V.OAK_LOG;
    const trunkH = 4 + Math.floor(rng() * 2);
    for (let y = 1; y <= trunkH; y++) {
      setVoxel(world, tx, sy + y, tz, logV);
    }
    const crownBase = sy + trunkH - 1;
    for (let dy = 0; dy <= 2; dy++) {
      const rad = dy === 2 ? 1 : 2;
      for (let dx = -rad; dx <= rad; dx++) {
        for (let dz = -rad; dz <= rad; dz++) {
          if (dx === 0 && dz === 0 && dy < 2) continue;
          if (rad === 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2 && (dy === 1 || rng() < 0.5)) {
            continue;
          }
          if (inWorldBounds(world, tx + dx, crownBase + dy, tz + dz)) {
            if (getVoxel(world, tx + dx, crownBase + dy, tz + dz) === V.AIR) {
              setVoxel(world, tx + dx, crownBase + dy, tz + dz, V.LEAVES);
            }
          }
        }
      }
    }
    placedTrees.push([tx, tz]);
  }

  // Scattered pumpkins for cozy visual accents
  for (let i = 0; i < 6; i++) {
    const px = 5 + Math.floor(rng() * (sizeX - 10));
    const pz = 5 + Math.floor(rng() * (sizeZ - 10));
    if (Math.hypot(px - spawnX, pz - spawnZ) < 5) continue;
    const sy = findSurfaceY(world, px, pz);
    if (getVoxel(world, px, sy, pz) === V.GRASS && getVoxel(world, px, sy + 1, pz) === V.AIR) {
      setVoxel(world, px, sy + 1, pz, V.PUMPKIN);
    }
  }

  // 6. Subtle cobblestone footpath stones guiding player from spawn toward village & mine
  for (let t = 0; t <= 12; t++) {
    const fx = Math.round(spawnX + (villageX - spawnX) * (t / 12));
    const fz = Math.round(spawnZ - 2 + (villageZ + 4 - (spawnZ - 2)) * (t / 12));
    if (t % 2 === 0 && inWorldBounds(world, fx, 1, fz)) {
      const sy = findSurfaceY(world, fx, fz);
      if (getVoxel(world, fx, sy, fz) === V.GRASS && sy > waterLevel) {
        setVoxel(world, fx, sy, fz, V.COBBLE);
      }
    }
  }

  // 7. Safe scenic spawn oriented directly toward the village/lake vista for this seed
  const spawnSurf = findSurfaceY(world, spawnX, spawnZ);
  for (let y = spawnSurf + 1; y <= spawnSurf + 4; y++) {
    setVoxel(world, spawnX, y, spawnZ, V.AIR);
  }
  const vistaX = (villageX + lakeX) * 0.5;
  const vistaZ = (villageZ + lakeZ) * 0.5;
  const spawnYaw = Math.atan2(-(vistaX - spawnX), -(vistaZ - spawnZ));
  world.spawn = {
    x: spawnX + 0.5,
    y: spawnSurf + 1.05,
    z: spawnZ + 0.5,
    yaw: spawnYaw,
  };
  world.panoramaCenter = {
    x: Math.round((villageX + caveHillX + lakeX) / 3),
    y: Math.max(13, spawnSurf + 2),
    z: Math.round((villageZ + caveHillZ + lakeZ) / 3),
  };

  rebuildTorchAndChestLists(world);

  // 8. Curated initial living NPCs & mobs
  // Peaceful animals & villagers ONLY on natural ground (never roofs, planks, bricks or leaves!).
  // Hostile mobs NEVER spawn on sunlit surface during generation — ONLY deep inside dark caves (lightLevel === 0)!
  const trySpawnMob = (id: NpcId, mx: number, mz: number) => {
    const baseX = Math.max(4, Math.min(sizeX - 5, Math.round(mx)));
    const baseZ = Math.max(4, Math.min(sizeZ - 5, Math.round(mz)));
    let bestX = baseX;
    let bestZ = baseZ;
    let bestY = -1;
    let bestFlat = -1;
    for (let r = 0; r <= 4; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          const ix = Math.max(4, Math.min(sizeX - 5, baseX + dx));
          const iz = Math.max(4, Math.min(sizeZ - 5, baseZ + dz));
          const sy = findSurfaceY(world, ix, iz);
          if (sy <= waterLevel) continue;
          const groundV = getVoxel(world, ix, sy, iz);
          // Strictly natural terrain (or village cobblestone lane for villagers)
          const validGround =
            id === 'villager'
              ? isNaturalGroundVoxel(groundV) || groundV === V.COBBLE || groundV === V.STONE_BRICK
              : isNaturalGroundVoxel(groundV);
          if (!validGround) continue;
          if (getVoxel(world, ix, sy + 1, iz) !== V.AIR) continue;
          if (getVoxel(world, ix, sy + 2, iz) !== V.AIR) continue;
          // Reject roof tops by ensuring neighbors aren't high brick/plank overhangs
          let hasRoofNeighbor = false;
          if (id !== 'villager') {
            for (const [nx, nz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
              const nv = getVoxel(world, ix + nx, sy, iz + nz);
              if (nv === V.BRICK || nv === V.OAK_PLANK || nv === V.STONE_BRICK) {
                hasRoofNeighbor = true;
                break;
              }
            }
          }
          if (hasRoofNeighbor) continue;
          let flat = 0;
          for (let nz = -1; nz <= 1; nz++) {
            for (let nx = -1; nx <= 1; nx++) {
              if (findSurfaceY(world, ix + nx, iz + nz) === sy) flat++;
            }
          }
          if (flat > bestFlat) {
            bestFlat = flat;
            bestX = ix;
            bestZ = iz;
            bestY = sy;
          }
        }
      }
      if (bestFlat >= 8) break;
    }
    if (bestY < 0) return;
    world.mobSpawns.push({
      id,
      x: bestX + 0.5,
      y: bestY + 1,
      z: bestZ + 0.5,
      yaw: rng() * Math.PI * 2,
      hostile: false,
    });
  };

  if (config.structures) {
    trySpawnMob('villager', villageX + 2, villageZ + 4);
    trySpawnMob('villager', forgeX, forgeZ + 3);
  }
  trySpawnMob('sheep', spawnX - 4, spawnZ - 3);
  trySpawnMob('sheep', cx + 4, cz + 2);
  trySpawnMob('pig', spawnX + 5, spawnZ - 2);
  trySpawnMob('cow', villageX - 5, villageZ + 5);
  trySpawnMob('cow', cx - 2, cz - 8);

  // Only spawn initial hostiles deep underground in pitch-dark cave pockets (lightLevel === 0)
  if (config.caves) {
    const caveCandidates: Array<{ x: number; y: number; z: number }> = [];
    for (let y = 2; y <= 9; y++) {
      for (let z = 5; z < sizeZ - 5; z += 2) {
        for (let x = 5; x < sizeX - 5; x += 2) {
          if (Math.hypot(x - spawnX, z - spawnZ) < 10) continue;
          if (
            isSolidVoxel(getVoxel(world, x, y - 1, z)) &&
            getVoxel(world, x, y, z) === V.AIR &&
            getVoxel(world, x, y + 1, z) === V.AIR &&
            computeLightLevel(world, x, y, z, false) === 0
          ) {
            caveCandidates.push({ x, y, z });
          }
        }
      }
    }
    const hostileIds: NpcId[] = ['zombie', 'skeleton', 'slime'];
    let placedCaveHostiles = 0;
    for (let attempt = 0; attempt < 24 && placedCaveHostiles < 3 && caveCandidates.length > 0; attempt++) {
      const idx = Math.floor(rng() * caveCandidates.length);
      const spot = caveCandidates.splice(idx, 1)[0];
      if (world.mobSpawns.some((m) => m.hostile && Math.hypot(m.x - spot.x, m.z - spot.z) < 6)) {
        continue;
      }
      world.mobSpawns.push({
        id: hostileIds[placedCaveHostiles % hostileIds.length],
        x: spot.x + 0.5,
        y: spot.y,
        z: spot.z + 0.5,
        yaw: rng() * Math.PI * 2,
        hostile: true,
      });
      placedCaveHostiles++;
    }
  }

  return world;
}

// =============================================================================
// DDA Voxel Raycast (zero-allocation, exact block hit + outward face normal)
// =============================================================================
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
    Math.abs(rx) < 1e-7 ? Infinity : ((rx >= 0 ? ix + 1 - ox : ox - ix) / Math.abs(rx));
  let tMaxY =
    Math.abs(ry) < 1e-7 ? Infinity : ((ry >= 0 ? iy + 1 - oy : oy - iy) / Math.abs(ry));
  let tMaxZ =
    Math.abs(rz) < 1e-7 ? Infinity : ((rz >= 0 ? iz + 1 - oz : oz - iz) / Math.abs(rz));

  let nx = 0;
  let ny = 0;
  let nz = 0;
  let dist = 0;

  for (let i = 0; i < 64 && dist <= maxDist; i++) {
    if (inWorldBounds(world, ix, iy, iz)) {
      const v = world.data[voxelIndex(world, ix, iy, iz)];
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

  if (minX < 0 || maxX >= world.sizeX || minZ < 0 || maxZ >= world.sizeZ) {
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

  // Move X
  if (Math.abs(dx) > 1e-6) {
    if (!collidesAt(world, nx + dx, ny, nz, halfW, height)) {
      nx += dx;
    } else if (allowStepUp && !collidesAt(world, nx + dx, ny + 1.02, nz, halfW, height)) {
      nx += dx;
      ny = Math.floor(ny) + 1.001;
      nvy = Math.max(0, nvy);
      steppedUp = true;
    } else {
      hitWall = true;
    }
  }

  // Move Z
  if (Math.abs(dz) > 1e-6) {
    if (!collidesAt(world, nx, ny, nz + dz, halfW, height)) {
      nz += dz;
    } else if (allowStepUp && !collidesAt(world, nx, ny + 1.02, nz + dz, halfW, height)) {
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
