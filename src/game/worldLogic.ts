import type { BlockId } from './blocks';
import type { NpcId } from './catalog';

export type GamePhase = 'title' | 'playing' | 'paused';
export type ViewMode = 'world' | 'lineup' | 'inspect';
export type BuildTool = 'place' | 'break';
export type LightingPreset = 'day' | 'sunset' | 'night';

export interface Vec3i {
  x: number;
  y: number;
  z: number;
}

export interface WorldBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export const WORLD_BOUNDS: WorldBounds = {
  minX: -5,
  maxX: 5,
  minY: 0,
  maxY: 6,
  minZ: -5,
  maxZ: 5,
};

export const MIN_WORLD_BLOCKS = 1;

export type WorldGrid = Map<string, BlockId>;

export function coordKey(x: number, y: number, z: number): string {
  return `${Math.round(x)},${Math.round(y)},${Math.round(z)}`;
}

export function parseCoordKey(key: string): Vec3i {
  const parts = key.split(',');
  return {
    x: Number(parts[0]),
    y: Number(parts[1]),
    z: Number(parts[2]),
  };
}

export function isWithinBuildBounds(
  coord: Vec3i,
  bounds: WorldBounds = WORLD_BOUNDS,
): boolean {
  return (
    coord.x >= bounds.minX &&
    coord.x <= bounds.maxX &&
    coord.y >= bounds.minY &&
    coord.y <= bounds.maxY &&
    coord.z >= bounds.minZ &&
    coord.z <= bounds.maxZ
  );
}

/**
 * Given a hit block coordinate and an outward face normal,
 * snaps the normal to its dominant cardinal axis and returns the adjacent target cell.
 */
export function getPlacementCoord(
  base: Vec3i,
  normal: { x: number; y: number; z: number },
): Vec3i {
  const ax = Math.abs(normal.x);
  const ay = Math.abs(normal.y);
  const az = Math.abs(normal.z);

  if (ay >= ax && ay >= az) {
    return { x: base.x, y: base.y + (normal.y >= 0 ? 1 : -1), z: base.z };
  }
  if (ax >= ay && ax >= az) {
    return { x: base.x + (normal.x >= 0 ? 1 : -1), y: base.y, z: base.z };
  }
  return { x: base.x, y: base.y, z: base.z + (normal.z >= 0 ? 1 : -1) };
}

export interface MutationResult {
  ok: boolean;
  reason?: 'out_of_bounds' | 'occupied' | 'not_found' | 'min_blocks';
  removedId?: BlockId;
}

export function placeBlock(
  grid: WorldGrid,
  coord: Vec3i,
  blockId: BlockId,
  bounds: WorldBounds = WORLD_BOUNDS,
): MutationResult {
  if (!isWithinBuildBounds(coord, bounds)) {
    return { ok: false, reason: 'out_of_bounds' };
  }
  const key = coordKey(coord.x, coord.y, coord.z);
  if (grid.has(key)) {
    return { ok: false, reason: 'occupied' };
  }
  grid.set(key, blockId);
  return { ok: true };
}

export function removeBlock(
  grid: WorldGrid,
  coord: Vec3i,
  minBlocks: number = MIN_WORLD_BLOCKS,
): MutationResult {
  const key = coordKey(coord.x, coord.y, coord.z);
  const existing = grid.get(key);
  if (!existing) {
    return { ok: false, reason: 'not_found' };
  }
  if (grid.size <= minBlocks) {
    return { ok: false, reason: 'min_blocks' };
  }
  grid.delete(key);
  return { ok: true, removedId: existing };
}

/**
 * Builds a curated, organic miniature floating survival island diorama
 * that showcases all 24 non-pixel 3D block types with strong silhouette hierarchy.
 */
export function createInitialIsland(): WorldGrid {
  const grid: WorldGrid = new Map();
  const set = (x: number, y: number, z: number, id: BlockId) => {
    grid.set(coordKey(x, y, z), id);
  };

  // Layer 0: rounded organic base stone terrace (radius ~3.25)
  for (let x = -3; x <= 3; x++) {
    for (let z = -3; z <= 3; z++) {
      const dist = Math.hypot(x * 0.96, z * 1.02);
      if (dist > 3.25) continue;
      set(x, 0, z, 'stone');
    }
  }

  // Expose classic dirt, cobblestone, v0.2 blocks, and rich ore veins along the cliff rim
  set(-2, 0, 2, 'dirt');
  set(-1, 0, 3, 'emerald_ore');
  set(0, 0, 3, 'cobblestone');
  set(1, 0, 3, 'coal_ore');
  set(2, 0, 2, 'gold_ore');
  set(3, 0, 1, 'iron_ore');
  set(3, 0, 0, 'diamond_ore');
  set(3, 0, -1, 'emerald_ore');
  set(-3, 0, 0, 'coal_ore');
  set(-3, 0, 1, 'emerald_ore');
  set(0, 0, 2, 'mud');
  set(1, 0, 2, 'basalt');
  set(2, 0, 1, 'mossy_stone_brick');
  set(-1, 0, -3, 'spruce_log');

  // Layer 1: lush grass meadow (leaving pond basin & stepped ore ledges open)
  for (let x = -3; x <= 3; x++) {
    for (let z = -3; z <= 3; z++) {
      const dist = Math.hypot(x * 0.96, z * 1.02);
      if (dist > 3.25) continue;
      const isPond =
        (x === -1 && z === 1) || (x === 0 && z === 1) || (x === -1 && z === 2);
      if (isPond) continue;
      if (x === 3 && z === 1) continue;
      if (x === 2 && z === 2) continue;
      set(x, 1, z, 'grass');
    }
  }

  // Visible exposed dirt earth, warm sand edge beside the pond & cobblestone accent
  set(0, 1, 2, 'dirt');
  set(1, 1, 2, 'sand');
  set(-2, 1, 2, 'sand');
  set(-3, 1, 1, 'cobblestone');

  // Layer 2: raised knoll on back-left for the oak tree
  const knoll: Array<[number, number]> = [
    [-2, -2],
    [-1, -2],
    [-2, -1],
    [-1, -1],
    [-3, -1],
    [-1, -3],
    [0, -2],
  ];
  for (const [x, z] of knoll) {
    set(x, 1, z, 'dirt');
    set(x, 2, z, 'grass');
  }

  // Tall silhouette landmark: Crisp Cubic Oak Tree on the knoll at (-2, -2)
  set(-2, 3, -2, 'oak_log');
  set(-2, 4, -2, 'oak_log');
  const canopy: Vec3i[] = [
    { x: -1, y: 4, z: -2 },
    { x: -3, y: 4, z: -2 },
    { x: -2, y: 4, z: -1 },
    { x: -2, y: 4, z: -3 },
    { x: -1, y: 4, z: -1 },
    { x: -3, y: 4, z: -1 },
    { x: -1, y: 4, z: -3 },
    { x: -2, y: 5, z: -2 },
    { x: -1, y: 5, z: -2 },
    { x: -3, y: 5, z: -2 },
    { x: -2, y: 5, z: -1 },
    { x: -2, y: 5, z: -3 },
    { x: -2, y: 6, z: -2 },
  ];
  for (const c of canopy) {
    set(c.x, c.y, c.z, 'leaves');
  }

  // Open freshly-cut oak & white birch stumps + glowing carved pumpkin on the knoll
  set(-1, 2, 0, 'oak_log');
  set(-3, 2, 0, 'birch_log');
  set(-1, 3, -1, 'pumpkin');

  // Cozy rustic survival shelter corner combining stone brick, red brick, bookshelf & oak planks
  set(1, 2, -2, 'stone_brick');
  set(2, 2, -2, 'brick');
  set(2, 2, -1, 'brick');
  set(2, 2, 0, 'brick');
  set(1, 3, -2, 'bookshelf');
  set(2, 3, -2, 'oak_log');
  set(2, 3, -1, 'glass');
  set(2, 3, 0, 'bookshelf');
  set(2, 4, -1, 'oak_plank');
  set(2, 4, -2, 'oak_plank');
  set(1, 4, -2, 'oak_plank');

  // Cozy survival workbench trio openly facing the front +Z camera
  set(1, 2, -1, 'crafting_table');
  set(1, 2, 0, 'furnace');
  set(0, 2, 0, 'chest');

  // Stone lantern post & TNT crate on the far right edge (unobstructed from furnace)
  set(3, 1, 0, 'stone_brick');
  set(3, 2, 0, 'glass');
  set(3, 1, -1, 'cobblestone');
  set(3, 2, -1, 'tnt');

  // Snow-capped frost accent beside the knoll
  set(-3, 2, -1, 'snow');

  return grid;
}

export interface NpcSpawn {
  id: NpcId;
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export const MAX_WORLD_NPCS = 10;

/**
 * Curated initial 3D characters populating the floating island diorama.
 * Each y sits atop a solid exposed block top face (yBlock + 0.5).
 */
export function createInitialNpcs(): NpcSpawn[] {
  return [
    { id: 'player', x: 0.0, y: 1.5, z: 2.0, yaw: 0.2 },
    { id: 'villager', x: 1.0, y: 1.5, z: 2.0, yaw: -0.35 },
    { id: 'sheep', x: -2.0, y: 1.5, z: 0.0, yaw: 1.05 },
    { id: 'pig', x: -2.0, y: 1.5, z: 2.0, yaw: 0.65 },
    { id: 'cow', x: 0.0, y: 2.5, z: -2.0, yaw: 0.4 },
    { id: 'zombie', x: 2.0, y: 1.5, z: 1.0, yaw: -0.45 },
  ];
}

export function clampExplode(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}
