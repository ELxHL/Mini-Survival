import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEndlessWave,
  computeEndlessGemReward,
  computePerkModifiers,
  getEnemyShieldAmount,
  getEnemySkillTrait,
  getStageMutator,
  resolveTowerCombo,
  rollPerkChoices,
} from './rogueliteSystem';

test('rollPerkChoices returns 3 unique valid perks', () => {
  const choices = rollPerkChoices(3, () => 0.12);
  assert.equal(choices.length, 3);
  assert.equal(new Set(choices).size, 3);
});

test('computePerkModifiers stacks duplicate perks cleanly', () => {
  const mods = computePerkModifiers(['archer_aspd', 'archer_aspd', 'spell_cdr', 'gold_rush']);
  assert.equal(mods.archerFireRateMult, 1.5);
  assert.ok(mods.spellCooldownMult < 0.8);
  assert.equal(mods.goldMult, 1.3);
});

test('resolveTowerCombo triggers VỠ GIÁP, XUYÊN TÂM, and SÉT LAN', () => {
  const shatter = resolveTowerCombo('cannon', 100, true, false, 1);
  assert.equal(shatter?.kind, 'shatter');
  assert.equal(shatter?.bonusDamage, 45);

  const frostCrit = resolveTowerCombo('archer', 100, true, false, 1.45);
  assert.equal(frostCrit?.kind, 'frost_crit');
  assert.ok((frostCrit?.bonusDamage ?? 0) > 70);

  const conduct = resolveTowerCombo('mage', 100, false, true, 1);
  assert.equal(conduct?.kind, 'conduct');
  assert.equal(conduct?.chainArc, true);

  assert.equal(resolveTowerCombo('archer', 100, false, false, 1), null);
});

test('stage mutators and enemy skill traits map properly', () => {
  assert.equal(getStageMutator(1).id, 'none');
  assert.equal(getStageMutator(5).id, 'gold_rain');
  assert.equal(getStageMutator(3).id, 'frost_bite');
  assert.equal(getEnemySkillTrait('shaman'), 'healer');
  assert.equal(getEnemySkillTrait('teal'), 'shield');
  assert.equal(getEnemySkillTrait('coral'), 'splitter');
  assert.equal(getEnemySkillTrait('violet', true), 'summoner');
  assert.ok(getEnemyShieldAmount(200, 'shield') > 50);
  assert.equal(getEnemyShieldAmount(200, 'none'), 0);
});

test('buildEndlessWave scales across waves 1-50 rosters and spawns bosses every 5 waves', () => {
  const w1 = buildEndlessWave(1);
  const w5 = buildEndlessWave(5);
  const w18 = buildEndlessWave(18);
  assert.ok(w1.groups.length >= 1);
  assert.equal(w5.groups.some((g) => g.isBoss), true);
  assert.ok(w18.groups[0].hpMult > w5.groups[0].hpMult);
  assert.ok(computeEndlessGemReward(10) > computeEndlessGemReward(3));
});
