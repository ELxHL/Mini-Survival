import test from 'node:test';
import assert from 'node:assert/strict';
import { getStageWavePlan, selectTowerTargets } from './campaignWaves';
import {
  SPELL_DEFS,
  SPELL_ORDER,
  computeEffectiveEnemySpeed,
  formatWavePreviewCompact,
  getNextTargetMode,
  getSpellDamage,
  getWavePreviewSummary,
  isSpellReady,
  resolveArcherCrit,
  tickSpellCooldowns,
} from './combatExtras';
import {
  buildTowerOnSlot,
  cycleTowerTargetMode,
  getTowerStatsAtLevel,
  upgradeTowerOnSlot,
} from './towerData';

test('active commander spells scale damage with stage and tick cooldowns safely', () => {
  assert.deepEqual(SPELL_ORDER, ['arrowRain', 'meteor', 'freeze']);
  assert.ok(getSpellDamage('meteor', 1) > getSpellDamage('arrowRain', 1));
  assert.ok(getSpellDamage('arrowRain', 1) > getSpellDamage('freeze', 1));
  assert.ok(getSpellDamage('meteor', 10) > getSpellDamage('meteor', 1));

  assert.equal(isSpellReady(0), true);
  assert.equal(isSpellReady(0.5), false);

  const ticked = tickSpellCooldowns({ arrowRain: 5, meteor: 1, freeze: 0 }, 2);
  assert.deepEqual(ticked, { arrowRain: 3, meteor: 0, freeze: 0 });
  assert.equal(SPELL_DEFS.freeze.targeted, false);
  assert.equal(SPELL_DEFS.arrowRain.targeted, true);
  assert.equal(SPELL_DEFS.meteor.targeted, true);
});

test('target modes cycle cleanly and selectTowerTargets respects first, strong, weak, and close', () => {
  assert.equal(getNextTargetMode('first'), 'strong');
  assert.equal(getNextTargetMode('strong'), 'weak');
  assert.equal(getNextTargetMode('weak'), 'close');
  assert.equal(getNextTargetMode('close'), 'first');

  const candidates = [
    { id: 1, progress: 0.8, hp: 50, x: 400, y: 200 },
    { id: 2, progress: 0.4, hp: 300, x: 120, y: 200 },
    { id: 3, progress: 0.6, hp: 20, x: 250, y: 200 },
  ];
  assert.equal(selectTowerTargets(candidates, 1, 'first')[0].id, 1);
  assert.equal(selectTowerTargets(candidates, 1, 'strong')[0].id, 2);
  assert.equal(selectTowerTargets(candidates, 1, 'weak')[0].id, 3);
  assert.equal(selectTowerTargets(candidates, 1, 'close', { x: 100, y: 200 })[0].id, 2);
});

test('enemy slow/stun speed math and archer crit multiplier work deterministically', () => {
  assert.equal(computeEffectiveEnemySpeed(100, 0.5, 0), 50);
  assert.equal(computeEffectiveEnemySpeed(100, 0.99, 0), 25); // clamped at 75% slow
  assert.equal(computeEffectiveEnemySpeed(100, 0.5, 0.4), 0); // stunned stops completely

  const crit = resolveArcherCrit(40, 0.3, 2.0, () => 0.1);
  assert.deepEqual(crit, { damage: 80, isCrit: true });
  const normal = resolveArcherCrit(40, 0.3, 2.0, () => 0.9);
  assert.deepEqual(normal, { damage: 40, isCrit: false });
});

test('all 3 towers support 2 distinct Level 3 specialization branches and target mode cycling', () => {
  const archerLongbow = getTowerStatsAtLevel('archer', 3, 'common', 'longbow');
  const archerMulti = getTowerStatsAtLevel('archer', 3, 'common', 'multishot');
  assert.ok(archerLongbow.damage > archerMulti.damage);
  assert.ok(archerLongbow.range > archerMulti.range);
  assert.equal(archerMulti.maxTargets, 3);
  assert.ok((archerLongbow.critChance ?? 0) > (archerMulti.critChance ?? 0));

  const cannonSiege = getTowerStatsAtLevel('cannon', 3, 'common', 'siege');
  const cannonConc = getTowerStatsAtLevel('cannon', 3, 'common', 'concussion');
  assert.ok(cannonSiege.damage > cannonConc.damage);
  assert.ok((cannonSiege.splashRadius ?? 0) > (cannonConc.splashRadius ?? 0));
  assert.ok((cannonConc.stunDuration ?? 0) > (cannonSiege.stunDuration ?? 0));

  const mageFrost = getTowerStatsAtLevel('mage', 3, 'common', 'frost_spire');
  const mageArch = getTowerStatsAtLevel('mage', 3, 'common', 'archmage');
  assert.ok((mageFrost.slowFactor ?? 0) > (mageArch.slowFactor ?? 0));
  assert.ok(mageArch.damage > mageFrost.damage);
  assert.equal(mageArch.maxTargets, 3);

  // Full build -> upgrade Lv2 -> evolve Lv3 branch -> cycle target mode flow
  let gold = 1000;
  let towers = buildTowerOnSlot(gold, {}, 0, 'archer', 'common').towers;
  gold = 930;
  const up2 = upgradeTowerOnSlot(gold, towers, 0);
  assert.equal(up2.ok, true);
  assert.equal(up2.towers[0].level, 2);
  const up3 = upgradeTowerOnSlot(up2.gold, up2.towers, 0, 'longbow');
  assert.equal(up3.ok, true);
  assert.equal(up3.towers[0].level, 3);
  assert.equal(up3.towers[0].branch, 'longbow');

  const cycled = cycleTowerTargetMode(up3.towers, 0);
  assert.equal(cycled[0].targetMode, 'strong');
});

test('getWavePreviewSummary condenses wave spawns into readable preview entries', () => {
  const plan = getStageWavePlan(1);
  const summary = getWavePreviewSummary(plan.waves[0]);
  assert.ok(summary.length >= 1);
  assert.ok(summary[0].count > 0);
  const line = formatWavePreviewCompact(summary);
  assert.ok(line.includes('×'));
});
