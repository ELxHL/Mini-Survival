import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_HERO_IDS,
  DEFAULT_HERO_ID,
  HERO_DEFS,
  HERO_SPRITE_SPECS,
  createInitialHeroState,
  getHeroEffectiveDamage,
  isHeroId,
  stepHeroMovement,
} from './heroSystem';

test('all 3 heroes have valid sprite matrices and stats', () => {
  assert.deepEqual(ALL_HERO_IDS, ['knight', 'ranger', 'frost_mage']);
  for (const id of ALL_HERO_IDS) {
    const def = HERO_DEFS[id];
    assert.ok(def.maxHp > 100);
    assert.ok(def.damage > 10);
    assert.ok(def.moveSpeed > 100);
    const spec = HERO_SPRITE_SPECS[id];
    assert.ok(spec.idle.length >= 2);
    assert.ok(spec.attack.length >= 2);
    for (const row of spec.idle[0]) {
      assert.equal(row.length, spec.idle[0][0].length);
    }
  }
});

test('stepHeroMovement moves smoothly toward target and flips facing', () => {
  const hero = createInitialHeroState(DEFAULT_HERO_ID, 500, 300);
  hero.targetX = 620;
  hero.targetY = 300;
  const moved = stepHeroMovement(hero, 0.5, 1000, 560);
  assert.equal(moved, true);
  assert.ok(hero.x > 500 && hero.x < 620);
  assert.equal(hero.facing, 1);

  hero.targetX = 500;
  stepHeroMovement(hero, 1.0, 1000, 560);
  assert.equal(hero.facing, -1);
});

test('stepHeroMovement does not move when dead and clamps to bounds', () => {
  const hero = createInitialHeroState('ranger', 500, 300);
  hero.targetX = -50;
  hero.targetY = 900;
  stepHeroMovement(hero, 10, 1000, 560);
  assert.equal(hero.x, 36);
  assert.equal(hero.y, 518);

  hero.isDead = true;
  hero.targetX = 400;
  assert.equal(stepHeroMovement(hero, 1, 1000, 560), false);
});

test('isHeroId and getHeroEffectiveDamage behave cleanly', () => {
  assert.equal(isHeroId('knight'), true);
  assert.equal(isHeroId('ranger'), true);
  assert.equal(isHeroId('frost_mage'), true);
  assert.equal(isHeroId('unknown'), false);
  assert.ok(getHeroEffectiveDamage('knight', 1.35) > HERO_DEFS.knight.damage);
});
