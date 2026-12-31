import assert from 'node:assert/strict';
import test from 'node:test';
import {
  WAVE_CALL_COOLDOWN_SEC,
  advanceWaveCooldown,
  computeVictoryStars,
  evaluateWaveCallStatus,
  flattenWaveSpawns,
  getEarlyCallBonus,
  getHighestUnlockedStage,
  getNextPlayableStage,
  getStageWavePlan,
  isStageUnlocked,
  selectTowerTargets,
} from './campaignWaves.ts';
import { selectSingleProjectileHitTarget } from './combatTargeting.ts';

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

test('all 50 campaign stages unlock chapter-distinct monsters across Đồng Xanh, Thung Lũng Sông, and Cao Nguyên Pháo Đài', () => {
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
        flatEnemies.every((k) => k === 'coral' || k === 'amber' || k === 'boar' || k === 'shaman'),
        `Đồng Xanh stage ${stage} should feature plains monsters only`,
      );
      if (stage >= 4) {
        assert.ok(flatEnemies.includes('boar'), `Stage ${stage} introduces Heo Rừng`);
      }
      if (stage >= 8) {
        assert.ok(flatEnemies.includes('shaman'), `Stage ${stage} introduces Pháp Sư Rừng`);
      }
    } else if (stage <= 34) {
      assert.equal(plan.chapterId, 'river-valley');
      assert.equal(plan.chapterName, 'Thung Lũng Sông');
      assert.ok(
        flatEnemies.includes('lizard') && flatEnemies.includes('teal'),
        `Thung Lũng Sông stage ${stage} should feature Thằn Lằn & Orc Bọc Thép`,
      );
      if (stage >= 23) {
        assert.ok(flatEnemies.includes('troll'), `Stage ${stage} introduces Quỷ Sông Rêu`);
      }
    } else {
      assert.equal(plan.chapterId, 'highland-fortress');
      assert.equal(plan.chapterName, 'Cao Nguyên Pháo Đài');
      assert.ok(
        flatEnemies.includes('knight') && flatEnemies.includes('violet'),
        `Cao Nguyên Pháo Đài stage ${stage} should feature Kỵ Sĩ Hắc Thiết & Golem Cổ Đại`,
      );
      if (stage >= 39) {
        assert.ok(flatEnemies.includes('wyvern'), `Stage ${stage} introduces Quỷ Dung Nham`);
      }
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

test('evaluateWaveCallStatus enforces 20s cooldown per wave unless current wave enemies are cleared', () => {
  assert.equal(WAVE_CALL_COOLDOWN_SEC, 20);

  // Before Wave 1 -> immediately ready
  const beforeW1 = evaluateWaveCallStatus({
    outcome: 'playing',
    currentWave: 0,
    totalWaves: 3,
    waveCooldown: 0,
    enemiesAlive: 0,
    queuePending: 0,
  });
  assert.equal(beforeW1.canCall, true);
  assert.equal(beforeW1.lockedByCooldown, false);
  assert.equal(beforeW1.nextWaveNumber, 1);

  // Right after calling Wave 1 -> enemies/queue exist & cooldown = 20 -> MUST block Wave 2!
  const locked = evaluateWaveCallStatus({
    outcome: 'playing',
    currentWave: 1,
    totalWaves: 3,
    waveCooldown: 20,
    enemiesAlive: 2,
    queuePending: 5,
  });
  assert.equal(locked.canCall, false);
  assert.equal(locked.lockedByCooldown, true);
  assert.equal(locked.cooldownRemaining, 20);

  // Still waiting after 12 seconds with enemies remaining -> still blocked (8s left)
  const midWait = evaluateWaveCallStatus({
    outcome: 'playing',
    currentWave: 1,
    totalWaves: 3,
    waveCooldown: 7.4,
    enemiesAlive: 3,
    queuePending: 0,
  });
  assert.equal(midWait.canCall, false);
  assert.equal(midWait.lockedByCooldown, true);
  assert.equal(midWait.cooldownRemaining, 8);

  // Full 20 seconds elapsed while enemies still remain -> early call unlocked!
  const after20s = evaluateWaveCallStatus({
    outcome: 'playing',
    currentWave: 1,
    totalWaves: 3,
    waveCooldown: 0,
    enemiesAlive: 1,
    queuePending: 0,
  });
  assert.equal(after20s.canCall, true);
  assert.equal(after20s.lockedByCooldown, false);
  assert.equal(after20s.nextWaveNumber, 2);

  // All enemies killed & queue empty BEFORE 20s finishes -> unlocked immediately!
  const waveCleared = evaluateWaveCallStatus({
    outcome: 'playing',
    currentWave: 1,
    totalWaves: 3,
    waveCooldown: 14,
    enemiesAlive: 0,
    queuePending: 0,
  });
  assert.equal(waveCleared.canCall, true);
  assert.equal(waveCleared.lockedByCooldown, false);
  assert.equal(advanceWaveCooldown(14, 0.016, true), 0);
  assert.equal(advanceWaveCooldown(14, 2, false), 12);

  // Final wave reached -> no more wave calls
  const finalDone = evaluateWaveCallStatus({
    outcome: 'playing',
    currentWave: 3,
    totalWaves: 3,
    waveCooldown: 0,
    enemiesAlive: 0,
    queuePending: 0,
  });
  assert.equal(finalDone.canCall, false);
  assert.equal(finalDone.nextWaveNumber, null);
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

test('sequential stage unlock strictly gates stage N+1 on clearing stage N', () => {
  // Fresh player -> only stage 1 unlocked
  assert.equal(getHighestUnlockedStage({}), 1);
  assert.equal(isStageUnlocked(1, {}), true);
  assert.equal(isStageUnlocked(2, {}), false);
  assert.equal(getNextPlayableStage({}), 1);

  // Even if stage 5 somehow had stars without stage 2, contiguous unlock stops at 2
  const sparse = { 1: 3 as const, 5: 2 as const };
  assert.equal(getHighestUnlockedStage(sparse), 2);
  assert.equal(isStageUnlocked(2, sparse), true);
  assert.equal(isStageUnlocked(3, sparse), false);
  assert.equal(getNextPlayableStage(sparse), 2);

  // Cleared stages 1..3 -> stage 4 is next playable
  const prog = { 1: 3 as const, 2: 2 as const, 3: 1 as const };
  assert.equal(getHighestUnlockedStage(prog), 4);
  assert.equal(isStageUnlocked(4, prog), true);
  assert.equal(isStageUnlocked(5, prog), false);
  assert.equal(getNextPlayableStage(prog), 4);

  // All 50 cleared -> capped cleanly at 50
  const allCleared: Record<number, 1 | 2 | 3> = {};
  for (let i = 1; i <= 50; i++) allCleared[i] = 3;
  assert.equal(getHighestUnlockedStage(allCleared), 50);
  assert.equal(getNextPlayableStage(allCleared), 50);
});

test('selectSingleProjectileHitTarget skips dead corpses and prioritizes intended living target', () => {
  const deadCorpse = { id: 10, hp: 0, x: 200, y: 200 };
  const nearbyLiving = { id: 11, hp: 24, x: 214, y: 202 };

  // When target #10 died earlier in the same frame, arrow must NOT soak into dead #10 — must strike living #11
  const resolved = selectSingleProjectileHitTarget([deadCorpse, nearbyLiving], 10, 200, 200);
  assert.equal(resolved?.id, 11);

  // When intended living target #11 is within directMatchRadius even if #12 is slightly closer, #11 wins
  const closerLiving = { id: 12, hp: 30, x: 203, y: 201 };
  const direct = selectSingleProjectileHitTarget([closerLiving, nearbyLiving], 11, 200, 200);
  assert.equal(direct?.id, 11);

  // When only dead enemies are near impact, returns null cleanly
  assert.equal(selectSingleProjectileHitTarget([deadCorpse], 10, 200, 200), null);
});

test('Stage 1 Wave 1 opens with clean non-splitting Goblin scouts before Slime splitter waves', () => {
  const s1 = getStageWavePlan(1);
  assert.equal(s1.waves[0].groups[0].enemyKey, 'amber');
  const laterEnemies = s1.waves.slice(1).flatMap((w) => flattenWaveSpawns(w).map((e) => e.enemyKey));
  assert.ok(laterEnemies.includes('coral'));
});

