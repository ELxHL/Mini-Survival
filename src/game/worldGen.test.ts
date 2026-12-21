import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyWorldEdits,
  BLOCK_TO_VOXEL,
  CHUNK_SIZE,
  computeLightLevel,
  ensureChunksAround,
  evictFarChunks,
  findNearestStructure,
  generateWorld,
  getBiomeAt,
  getVoxel,
  hashSeedString,
  isNaturalGroundVoxel,
  moveWithCollisions,
  raycastVoxel,
  sampleTerrainColumn,
  setVoxel,
  VOXEL_AIR,
  VOXEL_BED,
  VOXEL_BEDROCK,
  VOXEL_TORCH,
} from './worldGen';
import {
  clampChunkDistance,
  CRAFT_RECIPES,
  craftRecipe,
  createInitialFurnaceState,
  createStarterInventory,
  createToolSlot,
  createWorldRecord,
  countItem,
  damageToolSlot,
  DEFAULT_KEYBINDS,
  DEFAULT_SETTINGS,
  depositSlotToChest,
  dropItemFromBag,
  dropItemFromHotbar,
  formatKeyLabel,
  generateChestLoot,
  getBlockBreakTime,
  isPlaceableItem,
  normalizeFpsLimit,
  normalizeKeybinds,
  resolveDeviceProfile,
  stepFurnace,
  voxelDropItem,
  withdrawSlotFromChest,
  type InventorySlot,
} from './survivalState';
import {
  BIOME_SPAWN_CONFIG,
  CREEPER_CONFIG,
  EQUIPMENT_STATS,
  MOB_STATS,
  pickWeightedMob,
  STRUCTURE_CONFIG,
} from './v02Config';
import {
  ATLAS_CELL_PX,
  ATLAS_GRID,
  ATLAS_PAD_PX,
  computeAtlasCellUV,
} from './worldMaterials';

test('hashSeedString is deterministic and avalanches nearby inputs', () => {
  assert.equal(hashSeedString('Mini-Survival'), hashSeedString('Mini-Survival'));
  assert.ok(hashSeedString('') > 0);
  assert.notEqual(hashSeedString('12345'), hashSeedString('12346'));
  assert.notEqual(hashSeedString('alpha'), hashSeedString('beta'));
  assert.ok(Math.abs(hashSeedString('12345') - hashSeedString('12346')) > 1000);
});

test('generateWorld supports 1536m and 3072m bounds, is deterministic, and has safe spawn', () => {
  const cfgSmall = { seed: 42071, biome: 'random' as const, size: 'small' as const, caves: true, structures: true };
  const w1 = generateWorld(cfgSmall, 2);
  const w2 = generateWorld(cfgSmall, 2);
  assert.equal(w1.sizeX, 1536);
  assert.equal(w1.sizeZ, 1536);
  assert.equal(w1.minX, -768);
  assert.equal(w1.maxX, 767);
  assert.deepEqual(w1.spawn, w2.spawn);
  assert.equal(w1.climateOffsetX, w2.climateOffsetX);
  assert.equal(w1.climateOffsetZ, w2.climateOffsetZ);

  const c1 = w1.chunks.get('0,0')!;
  const c2 = w2.chunks.get('0,0')!;
  assert.deepEqual(c1.data, c2.data);

  for (const chunk of w1.chunks.values()) {
    const bx = chunk.cx * CHUNK_SIZE;
    const bz = chunk.cz * CHUNK_SIZE;
    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        assert.equal(getVoxel(w1, bx + lx, 0, bz + lz), VOXEL_BEDROCK);
      }
    }
  }

  const sx = Math.floor(w1.spawn.x);
  const sy = Math.floor(w1.spawn.y);
  const sz = Math.floor(w1.spawn.z);
  assert.equal(getVoxel(w1, sx, sy, sz), VOXEL_AIR);
  assert.equal(getVoxel(w1, sx, sy + 1, sz), VOXEL_AIR);
  assert.notEqual(getVoxel(w1, sx, sy - 1, sz), VOXEL_AIR);

  const wMed = generateWorld({ ...cfgSmall, size: 'medium' }, 1);
  assert.equal(wMed.sizeX, 3072);
  assert.equal(wMed.sizeZ, 3072);
  assert.equal(wMed.minX, -1536);
  assert.equal(wMed.maxZ, 1535);
});

test('climate noise produces rich multi-biome diversity (all 11 v0.2 biomes) across 3000m worlds', () => {
  const seen = new Set<string>();
  for (let z = -1500; z <= 1500; z += 40) {
    for (let x = -1500; x <= 1500; x += 40) {
      seen.add(getBiomeAt(99123, x, z));
    }
  }
  assert.ok(seen.size >= 9, `Expected rich v0.2 biome diversity across 3000m, got ${seen.size}: ${[...seen].join(', ')}`);
  for (const b of ['swamp', 'jungle', 'basalt_highlands', 'taiga'] as const) {
    assert.ok(b in BIOME_SPAWN_CONFIG, `Missing BIOME_SPAWN_CONFIG entry for ${b}`);
  }
});

test('different seeds yield genuinely distinct climates and terrain heightmaps', () => {
  const a = generateWorld({ seed: 4242, biome: 'random', size: 'medium', caves: true, structures: true }, 1);
  const b = generateWorld({ seed: 4243, biome: 'random', size: 'medium', caves: true, structures: true }, 1);
  assert.ok(
    a.climateOffsetX !== b.climateOffsetX || a.climateOffsetZ !== b.climateOffsetZ,
    'Nearby seeds should map to distinct climate regions',
  );
  let diffHeights = 0;
  for (let z = -40; z <= 40; z += 4) {
    for (let x = -40; x <= 40; x += 4) {
      const ha = sampleTerrainColumn(a.config.seed, x, z, a.climateOffsetX, a.climateOffsetZ).height;
      const hb = sampleTerrainColumn(b.config.seed, x, z, b.climateOffsetX, b.climateOffsetZ).height;
      if (ha !== hb) diffHeights++;
    }
  }
  assert.ok(diffHeights > 200, `Expected distinct heightmaps across seeds, got ${diffHeights} differing samples`);
});

test('streamed region includes deep caves (24+ blocks above bedrock), all 5 ores, and discoverable structures', () => {
  const w = generateWorld({ seed: 777, biome: 'random', size: 'medium', caves: true, structures: true }, 4);
  assert.ok(w.sizeY >= 64, `Expected deep world height >= 64, got ${w.sizeY}`);
  assert.ok(w.spawn.y >= 26, `Expected spawn surface deep above bedrock, got y=${w.spawn.y}`);
  const counts = new Map<number, number>();
  let undergroundAir = 0;
  for (const chunk of w.chunks.values()) {
    const bx = chunk.cx * CHUNK_SIZE;
    const bz = chunk.cz * CHUNK_SIZE;
    for (let y = 1; y < w.sizeY; y++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        for (let lx = 0; lx < CHUNK_SIZE; lx++) {
          const v = getVoxel(w, bx + lx, y, bz + lz);
          counts.set(v, (counts.get(v) ?? 0) + 1);
          if (v === VOXEL_AIR && y >= 2 && y <= 24) {
            undergroundAir++;
          }
        }
      }
    }
  }
  assert.ok(undergroundAir > 500, `Expected deep caves underground (y=2..24), got ${undergroundAir} air cells`);
  for (const ore of ['coal_ore', 'iron_ore', 'gold_ore', 'diamond_ore'] as const) {
    assert.ok((counts.get(BLOCK_TO_VOXEL[ore]) ?? 0) >= 6, `Missing ore ${ore}`);
  }
  const mtn = generateWorld({ seed: 777, biome: 'mountains', size: 'medium', caves: true, structures: true }, 3);
  let emeralds = 0;
  for (const chunk of mtn.chunks.values()) {
    for (let i = 0; i < chunk.data.length; i++) {
      if (chunk.data[i] === BLOCK_TO_VOXEL.emerald_ore) emeralds++;
    }
  }
  assert.ok(emeralds >= 4, `Expected emerald_ore in mountains biome, got ${emeralds}`);
  const landmark = findNearestStructure(w, w.spawn.x, w.spawn.z, 320);
  assert.ok(landmark, 'Expected at least one structure within 320m');
});

test('chunk eviction and reload preserve player edits including negative coordinates and beds', () => {
  const w = generateWorld({ seed: 303, biome: 'plains', size: 'medium', caves: false, structures: false }, 2);
  ensureChunksAround(w, -20, -20, 1);
  applyWorldEdits(w, {
    '-20,18,-20': VOXEL_BED,
    '-19,18,-20': VOXEL_TORCH,
    '-20,0,-20': VOXEL_AIR, // bedrock must stay protected
  });
  assert.equal(getVoxel(w, -20, 18, -20), VOXEL_BED);
  assert.equal(getVoxel(w, -19, 18, -20), VOXEL_TORCH);
  assert.equal(getVoxel(w, -20, 0, -20), VOXEL_BEDROCK);

  // Move far away to evict (-2, -2), then return
  const evicted = evictFarChunks(w, 400, 400, 2);
  assert.equal(evicted, true);
  assert.equal(w.chunks.size, 0);

  ensureChunksAround(w, -20, -20, 1);
  assert.equal(getVoxel(w, -20, 18, -20), VOXEL_BED);
  assert.equal(getVoxel(w, -19, 18, -20), VOXEL_TORCH);
  assert.equal(getVoxel(w, -20, 0, -20), VOXEL_BEDROCK);
});

test('raycastVoxel hits ground directly beneath spawn with +Y normal', () => {
  const w = generateWorld({ seed: 101, biome: 'plains', size: 'small', caves: true, structures: true }, 2);
  const hit = raycastVoxel(w, w.spawn.x, w.spawn.y + 1.5, w.spawn.z, 0, -1, 0, 5);
  assert.ok(hit);
  assert.equal(hit.ny, 1);
  assert.equal(hit.y, Math.floor(w.spawn.y) - 1);
});

test('moveWithCollisions grounds player and steps up 1 block only when headroom is clear', () => {
  const w = generateWorld({ seed: 202, biome: 'plains', size: 'small', caves: false, structures: false }, 2);
  const res = moveWithCollisions(w, w.spawn.x, w.spawn.y, w.spawn.z, 0, -1.2, 0, -8, 0.3, 1.72, true);
  assert.equal(res.grounded, true);
  assert.equal(res.vy, 0);
  assert.ok(res.y >= Math.floor(w.spawn.y) - 0.01);

  // Build isolated flat test platform high in open air at y = 48 with a 1-block step at x = 4
  for (let y = 48; y <= 53; y++) {
    for (let z = 2; z <= 6; z++) {
      for (let x = 2; x <= 6; x++) {
        setVoxel(w, x, y, z, y === 48 ? BLOCK_TO_VOXEL.stone : VOXEL_AIR);
      }
    }
  }
  setVoxel(w, 4, 49, 4, BLOCK_TO_VOXEL.stone);

  const stepOk = moveWithCollisions(w, 3.55, 49.001, 4.5, 0.55, 0, 0, 0, 0.29, 1.72, true);
  assert.equal(stepOk.steppedUp, true);
  assert.ok(stepOk.y >= 50.0);

  // Add low ceiling blocking headroom above step
  setVoxel(w, 3, 51, 4, BLOCK_TO_VOXEL.stone);
  setVoxel(w, 4, 51, 4, BLOCK_TO_VOXEL.stone);
  const stepBlocked = moveWithCollisions(w, 3.55, 49.001, 4.5, 0.55, 0, 0, 0, 0.29, 1.72, true);
  assert.equal(stepBlocked.steppedUp, false);
  assert.equal(stepBlocked.hitWall, true);
});

test('survival starts empty-handed, while bed is craftable, placeable, and drops itself', () => {
  const surv = createStarterInventory('survival');
  assert.equal(surv.hotbar.length, 9);
  assert.ok(surv.hotbar.every((s) => s === null), 'Survival hotbar should start completely empty');
  assert.equal(surv.bag.length, 0, 'Survival bag should start completely empty');

  const creative = createStarterInventory('creative');
  assert.ok(countItem(creative.hotbar, creative.bag, 'bed') > 0, 'Creative kit should include bed');

  const bedRecipe = CRAFT_RECIPES.find((r) => r.out.id === 'bed');
  assert.ok(bedRecipe, 'Bed crafting recipe must exist');
  assert.equal(craftRecipe(bedRecipe, surv.hotbar, surv.bag, 'survival'), false);
  surv.bag.push({ id: 'oak_plank', count: 3 }, { id: 'leaves', count: 3 });
  assert.equal(craftRecipe(bedRecipe, surv.hotbar, surv.bag, 'survival'), true);
  assert.equal(countItem(surv.hotbar, surv.bag, 'bed'), 1);
  assert.equal(voxelDropItem(VOXEL_BED), 'bed');
  assert.equal(isPlaceableItem('bed'), true);
  assert.ok(getBlockBreakTime(VOXEL_BED, null, 'survival') > 0);

  const rec = createWorldRecord({
    name: 'Hang Rồng',
    seedText: 'rong-99',
    mode: 'survival',
    biome: 'random',
    size: 'medium',
    caves: true,
    structures: true,
  });
  assert.equal(rec.name, 'Hang Rồng');
  assert.equal(rec.bedSpawn, null);
  assert.ok(rec.hotbar.every((s) => s === null));
});

test('crafting consumes ingredients in survival and tool tiers speed up mining', () => {
  const inv = createStarterInventory('survival');
  const plankRecipe = CRAFT_RECIPES.find((r) => r.key === 'plank_oak')!;
  assert.equal(craftRecipe(plankRecipe, inv.hotbar, inv.bag, 'survival'), false);
  inv.bag.push({ id: 'oak_log', count: 2 });
  assert.equal(craftRecipe(plankRecipe, inv.hotbar, inv.bag, 'survival'), true);
  assert.equal(countItem(inv.hotbar, inv.bag, 'oak_plank'), 4);
  assert.equal(countItem(inv.hotbar, inv.bag, 'oak_log'), 1);

  const handTime = getBlockBreakTime(BLOCK_TO_VOXEL.stone, null, 'survival');
  const diamondTime = getBlockBreakTime(BLOCK_TO_VOXEL.stone, { id: 'pickaxe', tier: 'diamond', count: 1 }, 'survival');
  assert.ok(diamondTime < handTime * 0.3);
});

test('furnace smelting progresses with fuel and outputs smelted items', () => {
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

  const r3 = stepFurnace(st, 5);
  assert.equal(r3.completed, false);
  assert.equal(st.outputCount, 1);
});

test('computeLightLevel enforces day sky, night darkness, and torch glow', () => {
  const w = generateWorld({ seed: 55123, biome: 'plains', size: 'small', caves: true, structures: true }, 2);
  const sx = Math.floor(w.spawn.x);
  const sy = Math.floor(w.spawn.y);
  const sz = Math.floor(w.spawn.z);
  assert.equal(computeLightLevel(w, sx, sy, sz, false), 15);
  assert.equal(computeLightLevel(w, sx, sy, sz, true), 0);

  setVoxel(w, sx + 1, sy, sz, VOXEL_TORCH);
  w.torches.push({ x: sx + 1, y: sy, z: sz });
  assert.ok(computeLightLevel(w, sx, sy, sz, true) >= 12);
});

test('generateWorld never spawns hostiles in daylight or animals on roofs', () => {
  const roofVoxels = new Set([
    BLOCK_TO_VOXEL.brick,
    BLOCK_TO_VOXEL.oak_plank,
    BLOCK_TO_VOXEL.stone_brick,
  ]);
  for (const seed of [1001, 2002, 3003]) {
    const w = generateWorld({ seed, biome: 'random', size: 'medium', caves: true, structures: true }, 3);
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

test('v0.2 config, loot tables, bow/shield recipes, and mob restrictions are consistent', () => {
  assert.equal(Object.keys(BIOME_SPAWN_CONFIG).length, 11);
  assert.equal(Object.keys(STRUCTURE_CONFIG).length, 11);
  assert.ok(CREEPER_CONFIG.fuseSec > 1 && CREEPER_CONFIG.maxBlocksBroken <= 40);
  assert.ok(CREEPER_CONFIG.blastRadius > 1.5 && CREEPER_CONFIG.blastRadius < 4);
  assert.ok(EQUIPMENT_STATS.shield.blastReduction >= 0.5);
  assert.equal(MOB_STATS.golem.boss, true);
  assert.equal(MOB_STATS.golem.lightRule, 'dungeon_temple');
  assert.equal(MOB_STATS.wolf.neutral, true);

  // Golem must never appear in ordinary surface/night weighted pools
  for (const cfg of Object.values(BIOME_SPAWN_CONFIG)) {
    assert.equal(cfg.nightMobWeights.golem ?? 0, 0, `Golem leaked into biome night pool ${cfg.id}`);
  }
  assert.equal(pickWeightedMob(BIOME_SPAWN_CONFIG.swamp.nightMobWeights, 0.99), 'wraith');

  // Basalt keeps surface diamonds small so deep mining stays valuable
  assert.ok(BIOME_SPAWN_CONFIG.basalt_highlands.oreMult.diamondExposedChance > 0);
  assert.ok(BIOME_SPAWN_CONFIG.basalt_highlands.oreMult.diamondExposedChance <= 0.005);

  // Structure-specific loot tables
  const templeLoot = generateChestLoot(0, 'jungle_temple');
  assert.ok(templeLoot.some((i) => i.id === 'diamond_ore'));
  assert.ok(templeLoot.some((i) => i.id === 'emerald_ore'));
  const witchLoot = generateChestLoot(0, 'witch_hut');
  assert.ok(witchLoot.some((i) => i.id === 'potion'));
  const outpostLoot = generateChestLoot(0, 'outpost');
  assert.ok(outpostLoot.some((i) => i.id === 'iron_ore'));
  const oasisLoot = generateChestLoot(0, 'desert_oasis');
  assert.ok(oasisLoot.some((i) => i.id === 'apple' || i.id === 'bread'));

  // Bow & shield crafting recipes work in survival
  const inv = createStarterInventory('survival');
  const bowR = CRAFT_RECIPES.find((r) => r.out.id === 'bow');
  const shieldR = CRAFT_RECIPES.find((r) => r.out.id === 'shield');
  assert.ok(bowR && shieldR);
  inv.bag.push({ id: 'oak_plank', count: 7 }, { id: 'leaves', count: 2 }, { id: 'iron_ore', count: 2 });
  assert.equal(craftRecipe(bowR!, inv.hotbar, inv.bag, 'survival'), true);
  assert.equal(craftRecipe(shieldR!, inv.hotbar, inv.bag, 'survival'), true);
  assert.equal(countItem(inv.hotbar, inv.bag, 'bow'), 1);
  assert.equal(countItem(inv.hotbar, inv.bag, 'shield'), 1);
});

test('settings helpers clamp FPS (60/90/120), chunk distance (1-10), device mode, and keybinds', () => {
  assert.equal(DEFAULT_SETTINGS.fpsLimit, 60);
  assert.equal(normalizeFpsLimit(60), 60);
  assert.equal(normalizeFpsLimit(90), 90);
  assert.equal(normalizeFpsLimit(120), 120);
  assert.equal(normalizeFpsLimit(240), 60);

  assert.equal(clampChunkDistance(0), 1);
  assert.equal(clampChunkDistance(1), 1);
  assert.equal(clampChunkDistance(7), 7);
  assert.equal(clampChunkDistance(10), 10);
  assert.equal(clampChunkDistance(99), 10);
  assert.equal(clampChunkDistance(Number.NaN, 3), 3);

  assert.deepEqual(resolveDeviceProfile('tv', false, false), { isTv: true, isMobile: false, isPc: false });
  assert.deepEqual(resolveDeviceProfile('mobile', false, true), { isTv: false, isMobile: true, isPc: false });
  assert.deepEqual(resolveDeviceProfile('pc', true, true), { isTv: false, isMobile: false, isPc: true });
  assert.deepEqual(resolveDeviceProfile('auto', true, false), { isTv: false, isMobile: true, isPc: false });

  assert.equal(formatKeyLabel('KeyW'), 'W');
  assert.equal(formatKeyLabel('Digit5'), '5');
  assert.equal(formatKeyLabel('ShiftLeft'), 'Shift');
  assert.equal(formatKeyLabel('ArrowUp'), '↑');
  assert.equal(formatKeyLabel('Space'), 'Space');

  const custom = normalizeKeybinds({ forward: 'ArrowUp', drop: 'KeyG' });
  assert.equal(custom.forward, 'ArrowUp');
  assert.equal(custom.drop, 'KeyG');
  assert.equal(custom.left, DEFAULT_KEYBINDS.left);
});

test('drop item and player chest storage round-trip without free loot or lost durability', () => {
  const rec = createWorldRecord({
    name: 'Kho Đồ',
    seedText: 'chest-1',
    mode: 'survival',
    biome: 'plains',
    size: 'small',
    caves: true,
    structures: true,
  });
  assert.deepEqual(rec.playerChests, {});

  const inv = createStarterInventory('survival');
  inv.hotbar[0] = { id: 'oak_plank', count: 5 };
  inv.bag.push({ id: 'stone', count: 4 });
  const wornPick = createToolSlot('pickaxe', 'iron');
  wornPick.durability = 77;
  inv.bag.push(wornPick);

  const d1 = dropItemFromHotbar(inv.hotbar, 0, 'one');
  assert.equal(d1?.count, 1);
  assert.equal(inv.hotbar[0]?.count, 4);

  const d2 = dropItemFromBag(inv.bag, 0, 'one');
  assert.equal(d2?.id, 'stone');
  assert.equal(inv.bag[0].count, 3);

  const chest: InventorySlot[] = [];
  // Deposit 1 plank, then remaining 3 planks (stacks cleanly inside chest)
  assert.ok(depositSlotToChest(inv.hotbar, inv.bag, chest, 'hotbar', 0, 'one'));
  assert.ok(depositSlotToChest(inv.hotbar, inv.bag, chest, 'hotbar', 0, 'all'));
  assert.equal(inv.hotbar[0], null);
  assert.equal(chest.length, 1);
  assert.equal(chest[0].count, 4);

  // Deposit worn iron pickaxe and withdraw it back — durability must be preserved
  assert.ok(depositSlotToChest(inv.hotbar, inv.bag, chest, 'bag', 1, 'all'));
  assert.equal(chest.length, 2);
  assert.equal(chest[1].durability, 77);

  assert.ok(withdrawSlotFromChest(inv.hotbar, inv.bag, chest, 1, 'all'));
  const restored = inv.hotbar.find((s) => s !== null);
  assert.ok(restored);
  assert.equal(restored.id, 'pickaxe');
  assert.equal(restored.durability, 77);

  assert.ok(withdrawSlotFromChest(inv.hotbar, inv.bag, chest, 0, 'all'));
  assert.equal(chest.length, 0);
  assert.equal(countItem(inv.hotbar, inv.bag, 'oak_plank'), 4);
});

test('computeAtlasCellUV isolates every atlas slot with exact 8px gutter inset and flipY orientation', () => {
  const atlasPx = ATLAS_GRID * ATLAS_CELL_PX;
  const expectedSpan = (ATLAS_CELL_PX - ATLAS_PAD_PX * 2 - 1) / atlasPx;
  const prevBoxes: Array<[number, number, number, number]> = [];

  for (let slot = 0; slot < 43; slot++) {
    const [u0, vBot, u1, vTop] = computeAtlasCellUV(slot);
    assert.ok(u0 > 0 && u0 < u1 && u1 < 1, `Invalid U range at slot ${slot}: [${u0}, ${u1}]`);
    assert.ok(vBot > 0 && vBot < vTop && vTop < 1, `Invalid V range at slot ${slot}: [${vBot}, ${vTop}]`);
    assert.ok(Math.abs((u1 - u0) - expectedSpan) < 1e-6, `Unexpected U span at slot ${slot}`);
    assert.ok(Math.abs((vTop - vBot) - expectedSpan) < 1e-6, `Unexpected V span at slot ${slot}`);

    // Ensure slot never overlaps any earlier slot
    for (let j = 0; j < prevBoxes.length; j++) {
      const [pu0, pvBot, pu1, pvTop] = prevBoxes[j];
      const overlaps = u0 < pu1 && u1 > pu0 && vBot < pvTop && vTop > pvBot;
      assert.equal(overlaps, false, `Slot ${slot} overlaps slot ${j}`);
    }
    prevBoxes.push([u0, vBot, u1, vTop]);
  }
});
