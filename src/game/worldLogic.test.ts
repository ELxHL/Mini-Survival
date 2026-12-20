import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCK_LIST, BLOCK_MAP, CORE_FOUR_BLOCKS } from './blocks';
import {
  ALL_ASSETS,
  ASSET_MAP,
  FEATURED_FOUR,
  FEATURED_NPC_ALT,
  getToolDisplayName,
  ITEM_LIST,
  NPC_LIST,
  TOOL_LIST,
  TOOL_TIERS,
} from './catalog';
import {
  clampExplode,
  coordKey,
  createInitialIsland,
  createInitialNpcs,
  getPlacementCoord,
  isWithinBuildBounds,
  MIN_WORLD_BLOCKS,
  parseCoordKey,
  placeBlock,
  removeBlock,
  WORLD_BOUNDS,
} from './worldLogic';
import { generateStandaloneHtml } from './exportHtml';

test('block & unified catalog contain 28 blocks, 13 NPCs, 4 tools (5 tiers), 8 items (53 total)', () => {
  assert.equal(BLOCK_LIST.length, 28);
  assert.deepEqual(
    BLOCK_LIST.slice(0, 4).map((b) => b.id),
    ['grass', 'dirt', 'oak_log', 'leaves'],
  );
  assert.deepEqual([...CORE_FOUR_BLOCKS], ['grass', 'dirt', 'oak_log', 'leaves']);
  const ids = new Set(BLOCK_LIST.map((b) => b.id));
  const keys = new Set(BLOCK_LIST.map((b) => b.key));
  assert.equal(ids.size, 28);
  assert.deepEqual(
    [...keys].sort((a, b) => a - b),
    Array.from({ length: 28 }, (_, i) => i + 1),
  );
  for (const b of BLOCK_LIST) {
    assert.equal(BLOCK_MAP[b.id].name, b.name);
    assert.ok(b.shortName.length > 0);
  }

  assert.equal(NPC_LIST.length, 13);
  assert.equal(TOOL_LIST.length, 4);
  assert.equal(TOOL_TIERS.length, 5);
  assert.equal(ITEM_LIST.length, 8);
  assert.equal(ALL_ASSETS.length, 53);
  assert.equal(new Set(ALL_ASSETS.map((a) => a.id)).size, 53);
  assert.equal(getToolDisplayName('pickaxe', 'stone'), 'Cúp Đá');
  assert.equal(getToolDisplayName('axe', 'wood'), 'Rìu Gỗ');
  assert.equal(getToolDisplayName('sword', 'gold'), 'Kiếm Vàng');
  assert.equal(getToolDisplayName('shovel', 'diamond'), 'Xẻng Kim Cương');
  for (const list of Object.values(FEATURED_FOUR)) {
    assert.equal(list.length, 4);
    for (const id of list) assert.ok(ASSET_MAP[id], `Unknown featured id ${id}`);
  }
  assert.equal(FEATURED_NPC_ALT.length, 4);
  for (const id of FEATURED_NPC_ALT) assert.ok(ASSET_MAP[id], `Unknown alt NPC id ${id}`);
});

test('coordKey and parseCoordKey round-trip integer coordinates', () => {
  const coords = [
    { x: 0, y: 0, z: 0 },
    { x: -3, y: 4, z: 2 },
    { x: 5, y: 6, z: -5 },
  ];
  for (const c of coords) {
    assert.deepEqual(parseCoordKey(coordKey(c.x, c.y, c.z)), c);
  }
});

test('getPlacementCoord snaps slanted normals to dominant cardinal axis', () => {
  assert.deepEqual(
    getPlacementCoord({ x: 1, y: 2, z: 3 }, { x: 0.1, y: 0.98, z: -0.05 }),
    { x: 1, y: 3, z: 3 },
  );
  assert.deepEqual(
    getPlacementCoord({ x: 0, y: 1, z: 0 }, { x: -0.92, y: 0.2, z: 0.1 }),
    { x: -1, y: 1, z: 0 },
  );
  assert.deepEqual(
    getPlacementCoord({ x: -2, y: 0, z: 2 }, { x: 0, y: -0.1, z: 0.95 }),
    { x: -2, y: 0, z: 3 },
  );
});

test('createInitialIsland is deterministic, stays in bounds, and includes all 28 block types', () => {
  const a = createInitialIsland();
  const b = createInitialIsland();
  assert.equal(a.size, b.size);
  assert.ok(a.size >= 50, `Expected rich island diorama, got ${a.size}`);

  const present = new Set<string>();
  for (const [k, id] of a.entries()) {
    assert.equal(b.get(k), id);
    const coord = parseCoordKey(k);
    assert.equal(isWithinBuildBounds(coord, WORLD_BOUNDS), true, `Out of bounds: ${k}`);
    present.add(id);
  }
  for (const def of BLOCK_LIST) {
    assert.ok(present.has(def.id), `Missing showcase block: ${def.id}`);
  }
});

test('createInitialNpcs places 6 valid NPCs atop solid island blocks with headroom', () => {
  const island = createInitialIsland();
  const npcs = createInitialNpcs();
  assert.equal(npcs.length, 6);
  for (const npc of npcs) {
    const bx = Math.round(npc.x);
    const by = Math.round(npc.y - 0.5);
    const bz = Math.round(npc.z);
    const support = island.get(coordKey(bx, by, bz));
    assert.ok(support, `NPC ${npc.id} at (${npc.x},${npc.y},${npc.z}) lacks supporting block`);
    assert.equal(
      island.has(coordKey(bx, by + 1, bz)),
      false,
      `NPC ${npc.id} intersects block above at (${bx},${by + 1},${bz})`,
    );
  }
});

test('placeBlock validates bounds and occupancy', () => {
  const grid = createInitialIsland();
  const initialSize = grid.size;

  const ok = placeBlock(grid, { x: 0, y: 5, z: 0 }, 'dirt');
  assert.equal(ok.ok, true);
  assert.equal(grid.size, initialSize + 1);
  assert.equal(grid.get(coordKey(0, 5, 0)), 'dirt');

  const dup = placeBlock(grid, { x: 0, y: 5, z: 0 }, 'stone');
  assert.equal(dup.ok, false);
  assert.equal(dup.reason, 'occupied');

  const oob = placeBlock(grid, { x: 99, y: 0, z: 0 }, 'grass');
  assert.equal(oob.ok, false);
  assert.equal(oob.reason, 'out_of_bounds');
});

test('removeBlock deletes existing blocks and protects the last remaining block', () => {
  const grid = new Map([[coordKey(0, 0, 0), 'grass' as const]]);
  const blocked = removeBlock(grid, { x: 0, y: 0, z: 0 }, MIN_WORLD_BLOCKS);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, 'min_blocks');
  assert.equal(grid.size, 1);

  placeBlock(grid, { x: 0, y: 1, z: 0 }, 'gold_ore');
  const removed = removeBlock(grid, { x: 0, y: 1, z: 0 }, MIN_WORLD_BLOCKS);
  assert.equal(removed.ok, true);
  assert.equal(removed.removedId, 'gold_ore');
  assert.equal(grid.size, 1);

  const missing = removeBlock(grid, { x: 4, y: 4, z: 4 }, MIN_WORLD_BLOCKS);
  assert.equal(missing.ok, false);
  assert.equal(missing.reason, 'not_found');
});

test('clampExplode clamps safely to [0, 1]', () => {
  assert.equal(clampExplode(-0.4), 0);
  assert.equal(clampExplode(0.55), 0.55);
  assert.equal(clampExplode(4.2), 1);
  assert.equal(clampExplode(Number.NaN), 0);
});

test('generateStandaloneHtml outputs an iOS 15 compatible TerraBlock 1.0 HTML', () => {
  const html = generateStandaloneHtml('player', 'stone');
  assert.ok(html.startsWith('<!doctype html>'));
  assert.ok(html.includes('es-module-shims'));
  assert.ok(html.includes('<script type="importmap">'));
  assert.ok(html.includes('three@0.160.0'));
  assert.ok(html.includes('RoundedBoxGeometry'));
  assert.ok(html.includes('RoomEnvironment'));
  assert.ok(html.includes("let currentTier = 'stone';"));
  assert.ok(html.includes("renderCategory('npc', 'player')"));
  assert.ok(html.includes('Người Chơi'));
  assert.ok(html.includes('Thây Ma'));
  assert.ok(html.includes('Xương Khô'));
  assert.ok(html.includes('Heo Hồng'));
  assert.ok(html.includes('Bò Sữa'));
  assert.ok(html.includes('Thuốc Nổ TNT'));
  assert.ok(html.includes('Kệ Sách'));
  assert.ok(html.includes('Bí Ngô Đèn'));
  assert.ok(html.includes('Hành động'));
  assert.ok(html.includes('Kim Cương'));
  assert.ok(html.includes('Đuốc Sáng'));
  assert.ok(html.includes('</html>'));
});
