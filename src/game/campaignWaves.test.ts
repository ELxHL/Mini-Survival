import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeVictoryStars,
  flattenWaveSpawns,
  getEarlyCallBonus,
  getStageWavePlan,
  selectTowerTargets,
} from './campaignWaves.ts';

test('selectTowerTargets strictly caps at maxTargets and never duplicates or pads when fewer enemies exist', () => {
  const enemies = [
    { id: 1, progress: 0.2 },
    { id: 2, progress: 0.7 },
    { id: 3, progress: 0.5 },
    { id: 4, progress: 0.9 },
  ];

  // Lv 3 facing 1 enemy -> EXACTLY 1 target (no wasted extra shots!)
  assert.deepEqual(
    selectTowerTargets([enemies[0]], 3).map((e) => e.id),
    [1],
  );

  // Lv 3 facing 2 enemies -> EXACTLY 2 distinct targets ordered furthest first
  assert.deepEqual(
    selectTowerTargets([enemies[0], enemies[1]], 3).map((e) => e.id),
    [2, 1],
  );

  // Lv 2 facing 4 enemies -> EXACTLY 2 distinct furthest targets
  assert.deepEqual(
    selectTowerTargets(enemies, 2).map((e) => e.id),
    [4, 2],
  );

  // Lv 3 facing 4 enemies -> EXACTLY 3 distinct furthest targets
  assert.deepEqual(
    selectTowerTargets(enemies, 3).map((e) => e.id),
    [4, 2, 3],
  );

  // Duplicate id filtering safety
  assert.deepEqual(
    selectTowerTargets([enemies[0], enemies[0]], 3).map((e) => e.id),
    [1],
  );
});

test('all 50 campaign stages match the 3 story chapters and enemy progression', () => {
  for (let stage = 1; stage <= 50; stage++) {
    const plan = getStageWavePlan(stage);
    assert.equal(plan.stage, stage);
    assert.ok(plan.waves.length >= 3, `Stage ${stage} needs at least 3 waves`);
    assert.ok(plan.startingGold >= 220, `Stage ${stage} starting gold must let player build`);
    assert.equal(plan.maxHp, 20);

    const flatEnemies = plan.waves.flatMap((w) => flattenWaveSpawns(w).map((s) => s.enemyKey));
    assert.ok(flatEnemies.length >= 10, `Stage ${stage} must spawn a meaningful campaign army`);

    if (stage <= 16) {
      assert.equal(plan.chapterId, 'plains');
      assert.equal(plan.chapterName, 'Đồng Xanh');
      assert.ok(
        flatEnemies.every((k) => k === 'coral' || k === 'amber'),
        `Đồng Xanh stage ${stage} should only feature Slime Đỏ & Goblin`,
      );
    } else if (stage <= 34) {
      assert.equal(plan.chapterId, 'river-valley');
      assert.equal(plan.chapterName, 'Thung Lũng Sông');
      assert.ok(
        flatEnemies.includes('teal'),
        `Thung Lũng Sông stage ${stage} should feature Orc Bọc Thép`,
      );
    } else {
      assert.equal(plan.chapterId, 'highland-fortress');
      assert.equal(plan.chapterName, 'Cao Nguyên Pháo Đài');
      assert.ok(
        flatEnemies.includes('violet'),
        `Cao Nguyên Pháo Đài stage ${stage} should feature Golem Cổ Đại`,
      );
    }

    if ([10, 20, 30, 40, 50].includes(stage)) {
      assert.equal(plan.isBossStage, true, `Stage ${stage} must be a Boss stage`);
      const lastWave = plan.waves[plan.waves.length - 1];
      assert.ok(
        flattenWaveSpawns(lastWave).some((s) => s.isBoss),
        `Stage ${stage} final wave must spawn a Boss`,
      );
    }
  }
});

test('computeVictoryStars awards 3/2/1 stars cleanly and early call bonus scales', () => {
  assert.equal(computeVictoryStars(20, 20), 3);
  assert.equal(computeVictoryStars(16, 20), 3);
  assert.equal(computeVictoryStars(15, 20), 2);
  assert.equal(computeVictoryStars(9, 20), 2);
  assert.equal(computeVictoryStars(8, 20), 1);
  assert.equal(computeVictoryStars(1, 20), 1);
  assert.ok(getEarlyCallBonus(3) > getEarlyCallBonus(1));
});
