import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyWorldEdits,
  BLOCK_TO_VOXEL,
  generateWorld,
  getVoxel,
  hashSeedString,
  moveWithCollisions,
  raycastVoxel,
  setVoxel,
  VOXEL_AIR,
  VOXEL_BEDROCK,
  VOXEL_TORCH,
} from './worldGen';
import {
  CRAFT_RECIPES,
  craftRecipe,
  createStarterInventory,
  createWorldRecord,
  countItem,
  getBlockBreakTime,
} from './survivalState';

test('hashSeedString is deterministic for text and numbers', () => {
  assert.equal(hashSeedString('Mini-Survival'), hashSeedString('Mini-Survival'));
  assert.equal(hashSeedString('12345'), 12346);
  assert.notEqual(hashSeedString('alpha'), hashSeedString('beta'));
});

test('generateWorld is deterministic, has solid bedrock floor, and safe spawn', () => {
  const cfg = { seed: 42071, biome: 'plains' as const, size: 'small' as const, caves: true, structures: true };
  const w1 = generateWorld(cfg);
  const w2 = generateWorld(cfg);
  assert.equal(w1.sizeX, 44);
  assert.equal(w1.sizeZ, 44);
  assert.deepEqual(w1.data, w2.data);

  for (let z = 0; z < w1.sizeZ; z++) {
    for (let x = 0; x < w1.sizeX; x++) {
      assert.equal(getVoxel(w1, x, 0, z), VOXEL_BEDROCK);
    }
  }
  const sx = Math.floor(w1.spawn.x);
  const sy = Math.floor(w1.spawn.y);
  const sz = Math.floor(w1.spawn.z);
  assert.equal(getVoxel(w1, sx, sy, sz), VOXEL_AIR);
  assert.equal(getVoxel(w1, sx, sy + 1, sz), VOXEL_AIR);
  assert.notEqual(getVoxel(w1, sx, sy - 1, sz), VOXEL_AIR);
});

test('generateWorld includes caves, all 5 ores, all 4 structures, chests, and torches', () => {
  const w = generateWorld({ seed: 777, biome: 'forest', size: 'small', caves: true, structures: true });
  const counts = new Map<number, number>();
  let undergroundAir = 0;
  for (let y = 1; y < w.sizeY; y++) {
    for (let z = 0; z < w.sizeZ; z++) {
      for (let x = 0; x < w.sizeX; x++) {
        const v = getVoxel(w, x, y, z);
        counts.set(v, (counts.get(v) ?? 0) + 1);
        if (v === VOXEL_AIR && y >= 2 && y <= 8 && x > 6 && x < w.sizeX - 6 && z > 6 && z < w.sizeZ - 6) {
          undergroundAir++;
        }
      }
    }
  }
  assert.ok(undergroundAir > 80, `Expected real caves underground, got ${undergroundAir} air cells`);
  for (const ore of ['coal_ore', 'iron_ore', 'gold_ore', 'diamond_ore', 'emerald_ore'] as const) {
    assert.ok((counts.get(BLOCK_TO_VOXEL[ore]) ?? 0) >= 6, `Missing ore ${ore}`);
  }
  const kinds = new Set(w.structures.map((s) => s.kind));
  assert.deepEqual([...kinds].sort(), ['mine', 'ruin', 'village', 'watchtower']);
  assert.ok(w.chests.length >= 4);
  assert.ok(w.torches.length >= 8);
});

test('raycastVoxel hits ground directly beneath spawn with +Y normal', () => {
  const w = generateWorld({ seed: 101, biome: 'plains', size: 'small', caves: true, structures: true });
  const hit = raycastVoxel(w, w.spawn.x, w.spawn.y + 1.5, w.spawn.z, 0, -1, 0, 5);
  assert.ok(hit);
  assert.equal(hit.ny, 1);
  assert.equal(hit.y, Math.floor(w.spawn.y) - 1);
});

test('moveWithCollisions stops player falling through solid ground and keeps bedrock on edits', () => {
  const w = generateWorld({ seed: 202, biome: 'mountains', size: 'small', caves: false, structures: false });
  const res = moveWithCollisions(w, w.spawn.x, w.spawn.y, w.spawn.z, 0, -1.2, 0, -8, 0.3, 1.75, true);
  assert.equal(res.grounded, true);
  assert.equal(res.vy, 0);
  assert.ok(res.y >= Math.floor(w.spawn.y) - 0.01);

  setVoxel(w, 10, 10, 10, VOXEL_AIR);
  applyWorldEdits(w, { '10,10,10': VOXEL_TORCH, '10,0,10': VOXEL_AIR });
  assert.equal(getVoxel(w, 10, 10, 10), VOXEL_TORCH);
  assert.equal(getVoxel(w, 10, 0, 10), VOXEL_BEDROCK);
});

test('crafting consumes ingredients in survival and tool tiers speed up mining', () => {
  const inv = createStarterInventory('survival');
  const plankRecipe = CRAFT_RECIPES.find((r) => r.key === 'plank_oak')!;
  assert.equal(craftRecipe(plankRecipe, inv.hotbar, inv.bag, 'survival'), false);
  inv.bag.push({ id: 'oak_log', count: 2 });
  const before = countItem(inv.hotbar, inv.bag, 'oak_plank');
  assert.equal(craftRecipe(plankRecipe, inv.hotbar, inv.bag, 'survival'), true);
  assert.equal(countItem(inv.hotbar, inv.bag, 'oak_plank'), before + 4);
  assert.equal(countItem(inv.hotbar, inv.bag, 'oak_log'), 1);

  const handTime = getBlockBreakTime(BLOCK_TO_VOXEL.stone, null, 'survival');
  const diamondTime = getBlockBreakTime(BLOCK_TO_VOXEL.stone, { id: 'pickaxe', tier: 'diamond', count: 1 }, 'survival');
  assert.ok(diamondTime < handTime * 0.3);

  const rec = createWorldRecord({
    name: 'Hang Rồng',
    seedText: 'rong-99',
    mode: 'survival',
    biome: 'forest',
    size: 'small',
    caves: true,
    structures: true,
  });
  assert.equal(rec.name, 'Hang Rồng');
  assert.equal(rec.hotbar.length, 9);
});

test('different seeds produce different spawn and landmark coordinates', () => {
  const a = generateWorld({ seed: 11111, biome: 'plains', size: 'small', caves: true, structures: true });
  const b = generateWorld({ seed: 98765, biome: 'plains', size: 'small', caves: true, structures: true });
  const spawnDist = Math.hypot(a.spawn.x - b.spawn.x, a.spawn.z - b.spawn.z);
  const vilA = a.structures.find((s) => s.kind === 'village')!;
  const vilB = b.structures.find((s) => s.kind === 'village')!;
  const vilDist = Math.hypot(vilA.x - vilB.x, vilA.z - vilB.z);
  assert.ok(spawnDist > 2 || vilDist > 2, `Expected different layouts across seeds, got spawn=${spawnDist}, vil=${vilDist}`);
});

test('furnace smelting progresses with fuel and outputs smelted items', async () => {
  const { createInitialFurnaceState, stepFurnace } = await import('./survivalState');
  const st = createInitialFurnaceState();
  st.recipeKey = 'cobble_stone';
  st.queuedCount = 2;
  st.fuelUnits = 1;

  const r1 = stepFurnace(st, 1.5);
  assert.equal(r1.completed, false);
  assert.ok(st.progress > 0.5 && st.progress < 1);

  const r2 = stepFurnace(st, 1.2);
  assert.equal(r2.completed, true);
  assert.equal(r2.outputId, 'stone');
  assert.equal(r2.outputCount, 1);
  assert.equal(st.queuedCount, 1);
  assert.equal(st.fuelUnits, 0);

  // Without remaining fuel, smelting pauses safely
  const r3 = stepFurnace(st, 5);
  assert.equal(r3.completed, false);
  assert.equal(st.outputCount, 1);
});
