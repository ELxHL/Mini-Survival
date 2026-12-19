import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyWorldEdits,
  BLOCK_TO_VOXEL,
  computeLightLevel,
  generateWorld,
  getVoxel,
  hashSeedString,
  isNaturalGroundVoxel,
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
  createToolSlot,
  createWorldRecord,
  countItem,
  damageToolSlot,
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

test('computeLightLevel enforces day sky, night darkness, and torch glow', () => {
  const w = generateWorld({ seed: 55123, biome: 'plains', size: 'small', caves: true, structures: true });
  const sx = Math.floor(w.spawn.x);
  const sy = Math.floor(w.spawn.y);
  const sz = Math.floor(w.spawn.z);
  assert.equal(computeLightLevel(w, sx, sy, sz, false), 15);
  assert.equal(computeLightLevel(w, sx, sy, sz, true), 0);

  if (w.torches.length > 0) {
    const t = w.torches[0];
    assert.ok(computeLightLevel(w, t.x, t.y, t.z, true) >= 12);
  }
});

test('generateWorld never spawns hostiles in daylight or animals on roofs', () => {
  const roofVoxels = new Set([
    BLOCK_TO_VOXEL.brick,
    BLOCK_TO_VOXEL.oak_plank,
    BLOCK_TO_VOXEL.stone_brick,
  ]);
  for (const seed of [1001, 2002, 3003]) {
    const w = generateWorld({ seed, biome: 'plains', size: 'small', caves: true, structures: true });
    for (const m of w.mobSpawns) {
      const ix = Math.floor(m.x);
      const iy = Math.floor(m.y);
      const iz = Math.floor(m.z);
      if (m.hostile) {
        assert.equal(
          computeLightLevel(w, ix, iy, iz, false),
          0,
          `Hostile ${m.id} spawned in lit tile at (${ix},${iy},${iz}) seed=${seed}`,
        );
      } else if (m.id === 'pig' || m.id === 'cow' || m.id === 'sheep') {
        const ground = getVoxel(w, ix, iy - 1, iz);
        assert.equal(
          isNaturalGroundVoxel(ground),
          true,
          `Animal ${m.id} spawned on non-natural voxel ${ground} seed=${seed}`,
        );
        assert.equal(
          roofVoxels.has(ground),
          false,
          `Animal ${m.id} spawned on roof voxel ${ground} seed=${seed}`,
        );
      }
    }
  }
});

test('different seeds generate meaningfully distinct terrain heightmaps', () => {
  const a = generateWorld({ seed: 4242, biome: 'plains', size: 'small', caves: true, structures: true });
  const b = generateWorld({ seed: 987654, biome: 'plains', size: 'small', caves: true, structures: true });
  let diffCells = 0;
  for (let i = 0; i < a.data.length; i++) {
    if (a.data[i] !== b.data[i]) diffCells++;
  }
  assert.ok(diffCells > 2000, `Expected genuinely distinct maps across seeds, got ${diffCells} differing voxels`);
});

test('tool durability decreases and breaks at zero, and preferred tool speeds up mining', () => {
  const pick = createToolSlot('pickaxe', 'wood');
  assert.equal(pick.durability, 60);
  const hit1 = damageToolSlot(pick, 10);
  assert.equal(hit1.broken, false);
  assert.equal(hit1.remaining, 50);
  const hit2 = damageToolSlot(pick, 50);
  assert.equal(hit2.broken, true);
  assert.equal(hit2.remaining, 0);

  const stone = BLOCK_TO_VOXEL.stone;
  const withPick = getBlockBreakTime(stone, createToolSlot('pickaxe', 'stone'), 'survival');
  const withShovel = getBlockBreakTime(stone, createToolSlot('shovel', 'stone'), 'survival');
  assert.ok(withPick < withShovel * 0.4, `Expected pickaxe (${withPick}) far faster than shovel (${withShovel}) on stone`);
});

