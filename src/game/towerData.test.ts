import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_SANDBOX_GOLD,
  TOWER_DEFS,
  TOWER_LIST,
  buildTowerOnSlot,
  getSellRefund,
  getTowerStatsAtLevel,
  sellTowerOnSlot,
  upgradeTowerOnSlot,
} from './towerData.ts';

test('defines exactly 3 manned defense towers with 3 ascending levels each', () => {
  assert.equal(TOWER_LIST.length, 3);
  assert.deepEqual(
    TOWER_LIST.map((t) => t.id),
    ['archer', 'cannon', 'mage'],
  );
  for (const def of TOWER_LIST) {
    assert.ok(def.buildCost > 0);
    assert.equal(def.levels.length, 3);
    assert.ok(def.levels[1].damage > def.levels[0].damage);
    assert.ok(def.levels[2].damage > def.levels[1].damage);
    assert.ok(def.levels[1].range > def.levels[0].range);
    assert.ok(def.levels[2].range > def.levels[1].range);
    assert.equal(def.levels[2].upgradeCost, null);
  }
  assert.deepEqual(
    TOWER_DEFS.archer.levels.map((l) => l.arrowsPerShot),
    [1, 2, 3],
  );
  assert.ok(
    (TOWER_DEFS.cannon.levels[2].splashRadius ?? 0) >
      (TOWER_DEFS.cannon.levels[1].splashRadius ?? 0) &&
      (TOWER_DEFS.cannon.levels[1].splashRadius ?? 0) >
        (TOWER_DEFS.cannon.levels[0].splashRadius ?? 0),
  );
});

test('building, upgrading to level 3, and selling computes gold and refunds accurately', () => {
  let gold = INITIAL_SANDBOX_GOLD;
  let towers = {};

  const built = buildTowerOnSlot(gold, towers, 0, 'archer');
  assert.equal(built.ok, true);
  assert.equal(built.gold, INITIAL_SANDBOX_GOLD - TOWER_DEFS.archer.buildCost);
  gold = built.gold;
  towers = built.towers;

  // Duplicate build on occupied slot is rejected
  const dup = buildTowerOnSlot(gold, towers, 0, 'cannon');
  assert.equal(dup.ok, false);

  // Upgrade L1 -> L2 -> L3
  const up2 = upgradeTowerOnSlot(gold, towers, 0);
  assert.equal(up2.ok, true);
  gold = up2.gold;
  towers = up2.towers;
  assert.equal((towers as Record<number, { level: number }>)[0].level, 2);

  const up3 = upgradeTowerOnSlot(gold, towers, 0);
  assert.equal(up3.ok, true);
  gold = up3.gold;
  towers = up3.towers;
  assert.equal((towers as Record<number, { level: number }>)[0].level, 3);

  // Cannot upgrade past L3
  const up4 = upgradeTowerOnSlot(gold, towers, 0);
  assert.equal(up4.ok, false);

  // Sell refunds 70% of total spent
  const totalSpent =
    TOWER_DEFS.archer.buildCost +
    (getTowerStatsAtLevel('archer', 1).upgradeCost ?? 0) +
    (getTowerStatsAtLevel('archer', 2).upgradeCost ?? 0);
  const expectedRefund = getSellRefund((towers as Record<number, never>)[0]);
  assert.equal(expectedRefund, Math.round(totalSpent * 0.7));

  const sold = sellTowerOnSlot(gold, towers, 0);
  assert.equal(sold.ok, true);
  assert.equal(sold.gold, gold + expectedRefund);
  assert.equal(Object.keys(sold.towers).length, 0);
});

test('cannot build when gold is insufficient', () => {
  const res = buildTowerOnSlot(20, {}, 0, 'cannon');
  assert.equal(res.ok, false);
  assert.equal(res.gold, 20);
});
