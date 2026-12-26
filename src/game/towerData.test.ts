import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_EQUIPPED_SQUAD,
  INITIAL_SANDBOX_GOLD,
  MAX_SQUAD_SIZE,
  MIN_SQUAD_SIZE,
  RARITY_ORDER,
  TOWER_DEFS,
  TOWER_LIST,
  TOWER_RARITIES,
  buildTowerOnSlot,
  getSellRefund,
  getTowerBuildCost,
  getTowerStatsAtLevel,
  sellTowerOnSlot,
  upgradeTowerOnSlot,
} from './towerData.ts';

test('defines exactly 6 manned defense towers with squad bounds 1..5 and maxTargets 1->2->3', () => {
  assert.equal(TOWER_LIST.length, 6);
  assert.deepEqual(
    TOWER_LIST.map((t) => t.id),
    ['archer', 'cannon', 'mage', 'crossbow', 'mortar', 'frost'],
  );
  assert.equal(MIN_SQUAD_SIZE, 1);
  assert.equal(MAX_SQUAD_SIZE, 5);
  assert.ok(
    DEFAULT_EQUIPPED_SQUAD.length >= MIN_SQUAD_SIZE &&
      DEFAULT_EQUIPPED_SQUAD.length <= MAX_SQUAD_SIZE,
  );
  for (const def of TOWER_LIST) {
    assert.ok(def.buildCost > 0);
    assert.ok(def.shortName.length > 0);
    assert.equal(def.levels.length, 3);
    assert.ok(def.levels[1].damage > def.levels[0].damage);
    assert.ok(def.levels[2].damage > def.levels[1].damage);
    assert.ok(def.levels[1].range > def.levels[0].range);
    assert.ok(def.levels[2].range > def.levels[1].range);
    assert.equal(def.levels[2].upgradeCost, null);
    assert.deepEqual(
      def.levels.map((l) => l.maxTargets),
      [1, 2, 3],
    );
  }
  assert.deepEqual(
    TOWER_DEFS.archer.levels.map((l) => l.arrowsPerShot),
    [1, 2, 3],
  );

  // Verify distinct balance identity at every level 1..3:
  for (const lvl of [1, 2, 3] as const) {
    const a = getTowerStatsAtLevel('archer', lvl, 'common');
    const c = getTowerStatsAtLevel('cannon', lvl, 'common');
    const m = getTowerStatsAtLevel('mage', lvl, 'common');
    const xb = getTowerStatsAtLevel('crossbow', lvl, 'common');
    const mt = getTowerStatsAtLevel('mortar', lvl, 'common');
    const fr = getTowerStatsAtLevel('frost', lvl, 'common');
    assert.ok(a.range > m.range && m.range > c.range, `L${lvl}: archer range > mage > cannon`);
    assert.ok(a.fireRate > m.fireRate && m.fireRate > c.fireRate, `L${lvl}: archer fireRate > mage > cannon`);
    assert.ok(c.damage > m.damage && m.damage > a.damage, `L${lvl}: cannon damage > mage > archer`);
    assert.ok((c.splashRadius ?? 0) >= 55, `L${lvl}: cannon must have meaningful AoE splash radius`);
    assert.ok(xb.damage > a.damage && xb.range > m.range, `L${lvl}: crossbow hits harder than archer`);
    assert.ok((mt.splashRadius ?? 0) > (c.splashRadius ?? 0) && mt.damage > c.damage, `L${lvl}: mortar wider & heavier than cannon`);
    assert.ok((fr.slowFactor ?? 1) < 0.75 && (fr.slowDuration ?? 0) >= 1.5, `L${lvl}: frost meaningfully slows enemies`);
  }
});

test('5 rarity tiers strictly ascend with Phổ biến as weakest and Huyền thoại as strongest', () => {
  assert.deepEqual(RARITY_ORDER, ['common', 'uncommon', 'rare', 'epic', 'legendary']);
  assert.equal(TOWER_RARITIES.common.label, 'Phổ biến');
  assert.equal(TOWER_RARITIES.uncommon.label, 'Thông thường');
  assert.equal(TOWER_RARITIES.rare.label, 'Hiếm');
  assert.equal(TOWER_RARITIES.epic.label, 'Sử thi');
  assert.equal(TOWER_RARITIES.legendary.label, 'Huyền thoại');

  for (let i = 1; i < RARITY_ORDER.length; i++) {
    const prev = getTowerStatsAtLevel('archer', 1, RARITY_ORDER[i - 1]);
    const curr = getTowerStatsAtLevel('archer', 1, RARITY_ORDER[i]);
    assert.ok(curr.damage > prev.damage);
    assert.ok(curr.fireRate > prev.fireRate);
    assert.ok(curr.range > prev.range);
    assert.ok(
      getTowerBuildCost('archer', RARITY_ORDER[i]) > getTowerBuildCost('archer', RARITY_ORDER[i - 1]),
    );
    const prevDpsPerGold = (prev.damage * prev.fireRate) / getTowerBuildCost('archer', RARITY_ORDER[i - 1]);
    const currDpsPerGold = (curr.damage * curr.fireRate) / getTowerBuildCost('archer', RARITY_ORDER[i]);
    assert.ok(
      currDpsPerGold > prevDpsPerGold,
      `Rarity ${RARITY_ORDER[i]} must deliver strictly better DPS per gold than ${RARITY_ORDER[i - 1]}`,
    );
  }
  const epicArcherLv1 = getTowerStatsAtLevel('archer', 1, 'epic');
  const epicArcherLv3 = getTowerStatsAtLevel('archer', 3, 'epic');
  assert.ok(epicArcherLv1.damage >= 40, `Epic Archer Lv1 should hit >= 40 dmg, got ${epicArcherLv1.damage}`);
  assert.ok(epicArcherLv3.damage >= 100, `Epic Archer Lv3 should hit >= 100 dmg, got ${epicArcherLv3.damage}`);
});

test('building, upgrading to level 3, and selling with rarity computes gold and refunds accurately', () => {
  let gold = INITIAL_SANDBOX_GOLD;
  let towers = {};

  const built = buildTowerOnSlot(gold, towers, 0, 'archer', 'rare');
  assert.equal(built.ok, true);
  assert.equal(built.gold, INITIAL_SANDBOX_GOLD - getTowerBuildCost('archer', 'rare'));
  gold = built.gold;
  towers = built.towers;

  const dup = buildTowerOnSlot(gold, towers, 0, 'cannon', 'common');
  assert.equal(dup.ok, false);

  const up2 = upgradeTowerOnSlot(gold, towers, 0);
  assert.equal(up2.ok, true);
  gold = up2.gold;
  towers = up2.towers;

  const up3 = upgradeTowerOnSlot(gold, towers, 0);
  assert.equal(up3.ok, true);
  gold = up3.gold;
  towers = up3.towers;

  const up4 = upgradeTowerOnSlot(gold, towers, 0);
  assert.equal(up4.ok, false);

  const totalSpent =
    getTowerBuildCost('archer', 'rare') +
    (getTowerStatsAtLevel('archer', 1, 'rare').upgradeCost ?? 0) +
    (getTowerStatsAtLevel('archer', 2, 'rare').upgradeCost ?? 0);
  const expectedRefund = getSellRefund((towers as Record<number, never>)[0]);
  assert.equal(expectedRefund, Math.round(totalSpent * 0.7));

  const sold = sellTowerOnSlot(gold, towers, 0);
  assert.equal(sold.ok, true);
  assert.equal(sold.gold, gold + expectedRefund);
  assert.equal(Object.keys(sold.towers).length, 0);
});

test('cannot build when gold is insufficient', () => {
  const res = buildTowerOnSlot(20, {}, 0, 'cannon', 'legendary');
  assert.equal(res.ok, false);
  assert.equal(res.gold, 20);
});
