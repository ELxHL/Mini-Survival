import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SINGLE_DRAW_COST,
  TRIPLE_DRAW_COST,
  applyMetaToTowerStats,
  computeStageGemReward,
  createDefaultPlayerMeta,
  drawTowerCards,
  equipTowerRarity,
  getEffectiveStartingGold,
  getMetaUpgradeCost,
  toggleSquadTower,
  upgradeMetaBranch,
} from './playerMetaStore';
import {
  ALL_TOWER_IDS,
  CORE_TOWER_IDS,
  DEFAULT_EQUIPPED_SQUAD,
  getTowerMinRarity,
  getTowerSkinRarity,
  getTowerStatsAtLevel,
} from './towerData';

test('default meta starts core trio at Thông thường (uncommon) with Phổ biến skin, new trio at Phổ biến', () => {
  const meta = createDefaultPlayerMeta();
  assert.equal(meta.gems, 400);
  for (const tid of ALL_TOWER_IDS) {
    const expectedMin = getTowerMinRarity(tid);
    assert.equal(meta.equippedRarity[tid], expectedMin);
    assert.deepEqual(meta.unlockedRarities[tid], [expectedMin]);
  }
  for (const coreId of CORE_TOWER_IDS) {
    assert.equal(meta.equippedRarity[coreId], 'uncommon');
    assert.equal(getTowerSkinRarity(coreId, 'uncommon'), 'common');
    assert.equal(getTowerSkinRarity(coreId, 'legendary'), 'common');
  }
  assert.equal(getTowerSkinRarity('crossbow', 'rare'), 'rare');
  assert.deepEqual(meta.equippedSquad, DEFAULT_EQUIPPED_SQUAD);
});

test('upgrading meta branches deducts gems and strengthens towers and starting gold', () => {
  let meta = createDefaultPlayerMeta();
  const cost = getMetaUpgradeCost('archer', 0);
  assert.ok(cost !== null && cost > 0);

  const up = upgradeMetaBranch(meta, 'archer');
  assert.equal(up.ok, true);
  meta = up.meta;
  assert.equal(meta.upgradeLevels.archer, 1);
  assert.equal(meta.gems, 400 - cost);

  const base = getTowerStatsAtLevel('archer', 1, 'common');
  const boosted = applyMetaToTowerStats(base, 'archer', meta);
  assert.ok(boosted.damage > base.damage);
  assert.equal(boosted.range, base.range + 5);

  const eco = upgradeMetaBranch(meta, 'economy');
  assert.equal(eco.ok, true);
  assert.equal(getEffectiveStartingGold(230, eco.meta), 250);
});

test('card draw unlocks higher rarities, auto-equips upgrades, and refunds duplicates', () => {
  const meta = createDefaultPlayerMeta();
  // Seeded rng yielding roll 0.99 (legendary) on draw
  let step = 0;
  const values = [0.05, 0.99];
  const single = drawTowerCards(meta, 1, () => values[step++ % values.length]);
  assert.equal(single.ok, true);
  assert.equal(single.drawn.length, 1);
  assert.equal(single.drawn[0].towerId, 'archer');
  assert.equal(single.drawn[0].rarity, 'legendary');
  assert.equal(single.drawn[0].isNewUnlock, true);
  assert.equal(single.meta.gems, 400 - SINGLE_DRAW_COST);
  assert.ok(single.meta.unlockedRarities.archer.includes('legendary'));
  assert.equal(single.meta.equippedRarity.archer, 'legendary');

  // Core tower archer cannot drop down to common; switch back to uncommon cleanly
  const blockedCommon = equipTowerRarity(single.meta, 'archer', 'common');
  assert.equal(blockedCommon.equippedRarity.archer, 'legendary');
  const swapped = equipTowerRarity(single.meta, 'archer', 'uncommon');
  assert.equal(swapped.equippedRarity.archer, 'uncommon');

  // Even lowest RNG roll (0.0) MUST yield at least Thông thường (uncommon) for archer/cannon/mage
  const lowRoll = drawTowerCards(meta, 1, () => 0.0);
  assert.equal(lowRoll.ok, true);
  assert.equal(lowRoll.drawn[0].towerId, 'archer');
  assert.equal(lowRoll.drawn[0].rarity, 'uncommon');

  // Duplicate pull refunds gems
  let step2 = 0;
  const dup = drawTowerCards(single.meta, 1, () => values[step2++ % values.length]);
  assert.equal(dup.ok, true);
  assert.equal(dup.drawn[0].isNewUnlock, false);
  assert.ok(dup.drawn[0].duplicateGems > 0);

  // 3-card bundle deducts TRIPLE_DRAW_COST and guarantees 3 pulls
  const triple = drawTowerCards({ ...meta, gems: 1000 }, 3, () => 0.45);
  assert.equal(triple.ok, true);
  assert.equal(triple.drawn.length, 3);
  assert.equal(triple.meta.gems <= 1000 - TRIPLE_DRAW_COST + 300, true);
});

test('stage victory rewards gems proportional to stage and stars', () => {
  const first3 = computeStageGemReward(1, 3, true);
  const repeat1 = computeStageGemReward(1, 1, false);
  assert.ok(first3 > repeat1);
});

test('toggleSquadTower strictly enforces min 1 and max 5 equipped towers', () => {
  let meta = createDefaultPlayerMeta();
  assert.equal(meta.equippedSquad.length, 5);

  // Attempting to add a 6th tower ('mortar') when full at 5 must be rejected
  const full = toggleSquadTower(meta, 'mortar');
  assert.equal(full.ok, false);
  assert.equal(full.reason, 'max');
  assert.equal(full.meta.equippedSquad.length, 5);

  // Remove one ('mage'), then add 'mortar' cleanly
  const removed = toggleSquadTower(meta, 'mage');
  assert.equal(removed.ok, true);
  assert.equal(removed.meta.equippedSquad.length, 4);
  const added = toggleSquadTower(removed.meta, 'mortar');
  assert.equal(added.ok, true);
  assert.ok(added.meta.equippedSquad.includes('mortar'));
  meta = added.meta;

  // Remove down to 1 tower
  for (const tid of ['archer', 'cannon', 'crossbow', 'frost'] as const) {
    const r = toggleSquadTower(meta, tid);
    assert.equal(r.ok, true);
    meta = r.meta;
  }
  assert.deepEqual(meta.equippedSquad, ['mortar']);

  // Cannot remove the last remaining tower
  const minBlocked = toggleSquadTower(meta, 'mortar');
  assert.equal(minBlocked.ok, false);
  assert.equal(minBlocked.reason, 'min');
  assert.deepEqual(minBlocked.meta.equippedSquad, ['mortar']);
});
