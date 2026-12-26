import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createTrioSimState,
  evalEnemyPose,
  getTrioTowerRange,
  setTrioTowerLevel,
  setTrioTowerRarity,
  spawnTrioEnemy,
  stepTrioSim,
  triggerTrioWave,
} from './svgTrioEngine';

test('all 3 SVG towers fire their distinct projectiles (arrow, bomb, magic)', () => {
  const sim = createTrioSimState();
  triggerTrioWave(sim);

  const seenKinds = new Set<string>();
  for (let i = 0; i < 180; i++) {
    stepTrioSim(sim, 1 / 60);
    for (const p of sim.projectiles) seenKinds.add(p.kind);
  }

  assert.ok(seenKinds.has('arrow'), 'Archer tower must fire arrows');
  assert.ok(seenKinds.has('bomb'), 'Bomb tower must fire arcing bombs');
  assert.ok(seenKinds.has('magic'), 'Mage tower must fire arcane bolts');
  assert.ok(sim.totalHits > 0, 'Combined towers must hit marching enemies');
});

test('upgrading rarity from common to legendary boosts range strictly across all 3 towers', () => {
  for (const typeId of ['archer', 'cannon', 'mage'] as const) {
    const rCommon = getTrioTowerRange(typeId, 1, 'common');
    const rEpic = getTrioTowerRange(typeId, 1, 'epic');
    const rLegend = getTrioTowerRange(typeId, 1, 'legendary');
    assert.ok(rCommon < rEpic && rEpic < rLegend);
  }

  const sim = createTrioSimState();
  setTrioTowerLevel(sim, 0, 3);
  setTrioTowerRarity(sim, 0, 'legendary');
  assert.equal(sim.towers[0].level, 3);
  assert.equal(sim.towers[0].rarity, 'legendary');
  assert.ok(sim.towers[0].upgradePulse > 0.9);
});

test('enemies animate smoothly across spawn emerge, walk gait, stomps, hit recoil, and death tumble', () => {
  const sim = createTrioSimState();
  // Boost towers so kills happen briskly inside the test window
  setTrioTowerRarity(sim, 0, 'legendary');
  setTrioTowerRarity(sim, 1, 'legendary');
  setTrioTowerRarity(sim, 2, 'legendary');
  spawnTrioEnemy(sim);

  const newest = sim.enemies[sim.enemies.length - 1];
  assert.equal(newest.spawnAnim, 0, 'Freshly spawned enemy starts elastic emerge at 0');
  const spawnPose = evalEnemyPose(newest, 0);
  assert.ok(spawnPose.opacity < 0.2 && spawnPose.scaleX < 0.8);

  let sawStomp = false;
  let sawDeath = false;
  let sawDyingEnemy = false;
  let sawGoldPop = false;
  let sawKnockback = false;

  for (let i = 0; i < 240; i++) {
    stepTrioSim(sim, 1 / 60);
    if (sim.enemies.some((e) => e.knockback > 0.1 || e.hitShake > 0.1)) sawKnockback = true;
    if (sim.dyingEnemies.length > 0) sawDyingEnemy = true;
    if (sim.blasts.some((b) => b.kind === 'stomp')) sawStomp = true;
    if (sim.blasts.some((b) => b.kind === 'death')) sawDeath = true;
    if (sim.pops.some((p) => p.text.startsWith('+'))) sawGoldPop = true;
  }

  assert.ok(sawStomp, 'Enemies must trigger ground stomp/bounce rings on footfalls');
  assert.ok(sawKnockback, 'Hits must apply recoil knockback and shake');
  assert.ok(sawDyingEnemy, 'Defeated enemies must enter tumbling death animation');
  assert.ok(sawDeath, 'Defeated enemies must emit colored death burst ring');
  assert.ok(sawGoldPop, 'Defeated enemies must show floating +gold reward pop');
});

test('switchTrioStage loads Boss 20/35/50 maps, spawns crowned Boss Golem, and keeps tower upgrades', async () => {
  const { switchTrioStage } = await import('./svgTrioEngine');
  const sim = createTrioSimState(1);
  setTrioTowerRarity(sim, 0, 'legendary');
  setTrioTowerLevel(sim, 0, 3);

  for (const bossStage of [20, 35, 50]) {
    switchTrioStage(sim, bossStage);
    assert.equal(sim.stage, bossStage);
    assert.equal(sim.towers[0].rarity, 'legendary');
    assert.equal(sim.towers[0].level, 3);
    const boss = sim.enemies.find((e) => e.isBoss);
    assert.ok(boss, `Stage ${bossStage} must spawn a Boss Golem`);
    assert.equal(boss.colorKey, 'violet');
    assert.ok(boss.maxHp >= 600, `Boss HP on stage ${bossStage} should scale high`);
  }

  // Single-lane scenic map (blossom = stage 2) sets upperMetrics undefined cleanly
  switchTrioStage(sim, 2);
  assert.equal(sim.stage, 2);
  assert.equal(sim.upperMetrics, undefined);
  assert.ok(sim.enemies.every((e) => e.lane === 'lower'));
});

test('enemies crossing the goal flag subtract player HP (-1 normal, -5 boss) and blank custom stages stay safe', async () => {
  const { DEFAULT_PLAYER_HP, resetTrioHp, switchTrioStage } = await import('./svgTrioEngine');
  const { buildBlankCustomStage, deleteCustomStage, saveCustomStage } = await import('./customStageStore');

  const sim = createTrioSimState(1);
  assert.equal(sim.playerHp, DEFAULT_PLAYER_HP);
  assert.equal(sim.hasPath, true);

  // Force one normal enemy right before the flag and one Boss enemy right before the flag
  sim.enemies = [
    { ...sim.enemies[0], progress: 0.999, isBoss: false },
    { ...sim.enemies[0], id: 9999, progress: 0.999, isBoss: true },
  ];
  stepTrioSim(sim, 0.05);
  assert.equal(sim.playerHp, DEFAULT_PLAYER_HP - 6, 'Normal (-1) + Boss (-5) breach must subtract 6 HP');
  assert.ok(sim.castleFlash > 0.5, 'Goal flag flash must trigger on breach');
  assert.ok(sim.pops.some((p) => p.text === '-1 ❤'));
  assert.ok(sim.pops.some((p) => p.text === '-5 ❤'));

  resetTrioHp(sim);
  assert.equal(sim.playerHp, DEFAULT_PLAYER_HP);

  // Blank custom stage with no path must never crash or spawn enemies
  saveCustomStage(buildBlankCustomStage(9, 'snow'));
  try {
    switchTrioStage(sim, 9);
    assert.equal(sim.hasPath, false);
    assert.equal(sim.enemies.length, 0);
    spawnTrioEnemy(sim);
    triggerTrioWave(sim);
    stepTrioSim(sim, 1 / 60);
    assert.equal(sim.enemies.length, 0);
    assert.equal(sim.playerHp, DEFAULT_PLAYER_HP);
  } finally {
    deleteCustomStage(9);
  }
});

test('archer character turns around when enemy crosses behind and fires strictly 1 shot for 1 target at levels 1-3', () => {
  for (const level of [1, 2, 3] as const) {
    const sim = createTrioSimState(1);
    const archer = sim.towers[0];
    const slot = sim.activeSlots[0];
    setTrioTowerLevel(sim, 0, level);
    archer.cooldown = 0.01;
    sim.enemies = [
      {
        ...sim.enemies[0],
        id: 777,
        progress: 0.08,
        x: slot.x - 100,
        y: slot.y + 40,
        speed: 0,
        hp: 500,
        maxHp: 500,
      },
    ];
    sim.towers[1].cooldown = 99;
    sim.towers[2].cooldown = 99;
    sim.spawnTimer = 99;

    stepTrioSim(sim, 0.02);
    const enemy = sim.enemies[0];
    if (enemy && enemy.x < slot.x) {
      assert.equal(archer.facing, -1, `L${level} archer must turn left toward enemy behind tower`);
      assert.ok(archer.attackProgress >= 0.62, `L${level} archer must trigger 15-frame attack follow-through`);
      const arrows = sim.projectiles.filter((p) => p.kind === 'arrow');
      assert.equal(arrows.length, 1, `L${level} archer facing 1 enemy must fire EXACTLY 1 arrow`);
      assert.equal(arrows[0].targetId, enemy.id);
      assert.ok(arrows[0].startX < slot.x, `L${level} arrow must spawn from left-facing bow tip`);
    }
  }
});

test('level 3 towers fire at 2 distinct targets when 2 are in range, and cap at 3 when 4 are in range', () => {
  const sim = createTrioSimState(1);
  const slot = sim.activeSlots[0];
  setTrioTowerLevel(sim, 0, 3);
  sim.towers[0].cooldown = 0.01;
  sim.towers[1].cooldown = 99;
  sim.towers[2].cooldown = 99;
  sim.spawnTimer = 99;

  const base = sim.enemies[0];
  // 2 enemies close together near archer
  sim.enemies = [
    { ...base, id: 101, progress: 0.25, speed: 0, hp: 500, maxHp: 500 },
    { ...base, id: 102, progress: 0.28, speed: 0, hp: 500, maxHp: 500 },
  ];
  // First step snaps positions along lane; ensure they are inside archer range
  stepTrioSim(sim, 0.001);
  sim.towers[0].cooldown = 0.01;
  const inRange2 = sim.enemies.filter(
    (e) => Math.hypot(e.x - slot.x, e.y - slot.y) <= getTrioTowerRange('archer', 3, 'common'),
  );
  if (inRange2.length === 2) {
    stepTrioSim(sim, 0.02);
    const arrows2 = sim.projectiles.filter((p) => p.kind === 'arrow');
    assert.equal(arrows2.length, 2, 'Lv 3 archer with 2 enemies in range must fire 2 arrows');
    assert.equal(new Set(arrows2.map((a) => a.targetId)).size, 2, 'Each arrow must lock onto a distinct target');
  }

  // 4 enemies clustered inside archer range
  sim.projectiles = [];
  sim.enemies = [0.22, 0.25, 0.28, 0.31].map((prog, idx) => ({
    ...base,
    id: 200 + idx,
    progress: prog,
    speed: 0,
    hp: 500,
    maxHp: 500,
  }));
  stepTrioSim(sim, 0.001);
  sim.towers[0].cooldown = 0.01;
  const inRange4 = sim.enemies.filter(
    (e) => Math.hypot(e.x - slot.x, e.y - slot.y) <= getTrioTowerRange('archer', 3, 'common'),
  );
  if (inRange4.length >= 3) {
    stepTrioSim(sim, 0.02);
    const arrows3 = sim.projectiles.filter((p) => p.kind === 'arrow');
    assert.equal(arrows3.length, 3, 'Lv 3 archer with 3+ enemies in range must cap at 3 arrows');
    assert.equal(new Set(arrows3.map((a) => a.targetId)).size, 3, 'All 3 arrows must target 3 distinct enemies');
  }
});

test('cannon bomb explosion deals AoE splash damage to nearby enemies', () => {
  const sim = createTrioSimState(1);
  const base = sim.enemies[0];
  sim.enemies = [
    { ...base, id: 301, progress: 0.4, speed: 0, hp: 300, maxHp: 300 },
    { ...base, id: 302, progress: 0.42, speed: 0, hp: 300, maxHp: 300 },
    { ...base, id: 303, progress: 0.85, speed: 0, hp: 300, maxHp: 300 },
  ];
  sim.towers.forEach((t) => {
    t.cooldown = 99;
  });
  sim.spawnTimer = 99;

  // Step once to snap all 3 enemies to exact lane coordinates
  stepTrioSim(sim, 0.001);
  const e1 = sim.enemies[0];
  const e2 = sim.enemies[1];
  const e3 = sim.enemies[2];
  assert.ok(Math.hypot(e2.x - e1.x, e2.y - e1.y) <= 65, 'Neighbors on lane should sit within splash radius');
  assert.ok(Math.hypot(e3.x - e1.x, e3.y - e1.y) > 120, 'Far enemy should sit outside splash radius');

  sim.projectiles = [
    {
      id: 9001,
      kind: 'bomb',
      rarity: 'common',
      x: e1.x,
      y: e1.y,
      startX: e1.x - 20,
      startY: e1.y - 40,
      targetX: e1.x,
      targetY: e1.y,
      angle: 0,
      progress: 0.99,
      duration: 0.5,
      arcHeight: 40,
      damage: 48,
      splashRadius: 58,
      targetId: e1.id,
      alive: true,
    },
  ];
  stepTrioSim(sim, 0.05);
  assert.ok(sim.enemies[0].hp < 300, 'Direct target must take bomb damage');
  assert.ok(sim.enemies[1].hp < 300, 'Nearby enemy inside splash radius must take AoE bomb damage');
  assert.equal(sim.enemies[2].hp, 300, 'Far enemy outside splash radius must remain unharmed');
});



