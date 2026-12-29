import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SINGLE_DRAW_COST,
  TRIPLE_DRAW_COST,
  applyMetaToTowerStats,
  awardHeroMetaXp,
  computeStageGemReward,
  computeStageGoldReward,
  createDefaultPlayerMeta,
  drawTowerCards,
  equipTowerRarity,
  getEffectiveStartingGold,
  getMetaUpgradeCost,
  toggleSquadTower,
  upgradeHeroMeta,
  upgradeMetaBranch,
} from './playerMetaStore';
import {
  ALL_TOWER_IDS,
  DEFAULT_EQUIPPED_SQUAD,
  getTowerMinRarity,
  getTowerStatsAtLevel,
} from './towerData';

test('default meta unlocks both Phổ biến (common) and Thông thường (uncommon) with upgraded skin equipped', () => {
  const meta = createDefaultPlayerMeta();
  assert.equal(meta.gems, 400);
  assert.deepEqual(ALL_TOWER_IDS, ['archer', 'cannon', 'mage']);
  for (const tid of ALL_TOWER_IDS) {
    assert.equal(getTowerMinRarity(tid), 'common');
    assert.equal(meta.equippedRarity[tid], 'uncommon');
    assert.deepEqual(meta.unlockedRarities[tid], ['common', 'uncommon']);
  }
  assert.deepEqual(meta.equippedSquad, DEFAULT_EQUIPPED_SQUAD);
});

test('upgrading meta branches deducts gold (keeping diamonds for gacha) and strengthens towers and starting gold', () => {
  let meta = createDefaultPlayerMeta();
  const startGold = meta.gold;
  const startGems = meta.gems;
  const cost = getMetaUpgradeCost('archer', 0);
  assert.ok(cost !== null && cost > 0);

  const up = upgradeMetaBranch(meta, 'archer');
  assert.equal(up.ok, true);
  meta = up.meta;
  assert.equal(meta.upgradeLevels.archer, 1);
  assert.equal(meta.gold, startGold - cost);
  assert.equal(meta.gems, startGems);

  const base = getTowerStatsAtLevel('archer', 1, 'common');
  const boosted = applyMetaToTowerStats(base, 'archer', meta);
  assert.ok(boosted.damage > base.damage);
  assert.equal(boosted.range, base.range + 5);

  const eco = upgradeMetaBranch(meta, 'economy');
  assert.equal(eco.ok, true);
  assert.equal(getEffectiveStartingGold(230, eco.meta), 250);
});

test('meta hero upgrade spends gold and XP, blocks when lacking XP or gold', () => {
  let meta = createDefaultPlayerMeta();
  const failXp = upgradeHeroMeta(meta, 'knight');
  assert.equal(failXp.ok, false);
  assert.equal(failXp.reason, 'xp');

  meta = awardHeroMetaXp(meta, 'knight', 500);
  const okUp = upgradeHeroMeta(meta, 'knight');
  assert.equal(okUp.ok, true);
  assert.equal(okUp.meta.heroProgress.knight.level, 2);
  assert.ok(okUp.meta.gold < meta.gold);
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

  // Players can freely switch between Phổ biến (classic skin) and Thông thường (upgraded skin)
  const switchedCommon = equipTowerRarity(single.meta, 'archer', 'common');
  assert.equal(switchedCommon.equippedRarity.archer, 'common');
  const swapped = equipTowerRarity(switchedCommon, 'archer', 'uncommon');
  assert.equal(swapped.equippedRarity.archer, 'uncommon');

  // Lowest RNG roll (0.0) yields Phổ biến (common)
  const lowRoll = drawTowerCards(meta, 1, () => 0.0);
  assert.equal(lowRoll.ok, true);
  assert.equal(lowRoll.drawn[0].towerId, 'archer');
  assert.equal(lowRoll.drawn[0].rarity, 'common');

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

test('stage victory rewards gold and gems proportional to stage, stars, and kills', () => {
  const first3 = computeStageGemReward(1, 3, true);
  const repeat1 = computeStageGemReward(1, 1, false);
  assert.ok(first3 > repeat1);
  const goldFirst = computeStageGoldReward(1, 3, true, 30);
  const goldRepeat = computeStageGoldReward(1, 1, false, 10);
  assert.ok(goldFirst > goldRepeat);
});

test('toggleSquadTower strictly enforces min 1 and max 3 equipped towers', () => {
  let meta = createDefaultPlayerMeta();
  assert.deepEqual(meta.equippedSquad, ['archer', 'cannon', 'mage']);

  // Remove one ('mage') cleanly
  const removed = toggleSquadTower(meta, 'mage');
  assert.equal(removed.ok, true);
  assert.deepEqual(removed.meta.equippedSquad, ['archer', 'cannon']);

  // Re-add 'mage' back to full squad of 3
  const added = toggleSquadTower(removed.meta, 'mage');
  assert.equal(added.ok, true);
  assert.deepEqual(added.meta.equippedSquad, ['archer', 'cannon', 'mage']);
  meta = added.meta;

  // Remove down to 1 tower
  for (const tid of ['archer', 'cannon'] as const) {
    const r = toggleSquadTower(meta, tid);
    assert.equal(r.ok, true);
    meta = r.meta;
  }
  assert.deepEqual(meta.equippedSquad, ['mage']);

  // Cannot remove the last remaining tower
  const minBlocked = toggleSquadTower(meta, 'mage');
  assert.equal(minBlocked.ok, false);
  assert.equal(minBlocked.reason, 'min');
  assert.deepEqual(minBlocked.meta.equippedSquad, ['mage']);
});
