import assert from 'node:assert/strict';
import test from 'node:test';
import {
  LEGENDARY_TOWER_SKILLS,
  computeEffectiveMovementSpeed,
  getLegendarySkillDef,
  hasLegendarySkill,
  resolveClusterTargets,
  resolveDeathRayDamage,
} from './legendarySkills';

test('Legendary tower skills are strictly gated to legendary rarity', () => {
  assert.equal(hasLegendarySkill('common'), false);
  assert.equal(hasLegendarySkill('uncommon'), false);
  assert.equal(hasLegendarySkill('rare'), false);
  assert.equal(hasLegendarySkill('epic'), false);
  assert.equal(hasLegendarySkill('legendary'), true);

  for (const typeId of ['archer', 'cannon', 'mage'] as const) {
    assert.equal(getLegendarySkillDef(typeId, 'common'), null);
    assert.equal(getLegendarySkillDef(typeId, 'epic'), null);
    const skill = getLegendarySkillDef(typeId, 'legendary');
    assert.ok(skill);
    assert.equal(skill.id, LEGENDARY_TOWER_SKILLS[typeId].id);
    assert.ok(skill.cooldown >= 6 && skill.cooldown <= 9);
  }
});

test('resolveClusterTargets generates bounded radial sub-bomb landing positions', () => {
  const pts = resolveClusterTargets(600, 300, 5, 66, 0.2, 1200, 560);
  assert.equal(pts.length, 5);
  for (const pt of pts) {
    assert.ok(pt.x >= 48 && pt.x <= 1152);
    assert.ok(pt.y >= 64 && pt.y <= 512);
    const d = Math.hypot(pt.x - 600, pt.y - 300);
    assert.ok(d > 30 && d <= 72);
  }

  // Edge clamp safety
  const corner = resolveClusterTargets(10, 10, 4, 60, 0, 1200, 560);
  assert.ok(corner.every((p) => p.x >= 48 && p.y >= 64));
});

test('resolveDeathRayDamage executes non-boss foes <=45% HP and chunks bosses safely', () => {
  // Non-boss at 40% HP is executed instantly
  const execRes = resolveDeathRayDamage(400, 1000, 100, false);
  assert.equal(execRes.executed, true);
  assert.equal(execRes.damage, 400);

  // Healthy non-boss takes max(3.4x damage, 14% max HP)
  const chunkRes = resolveDeathRayDamage(900, 1000, 100, false);
  assert.equal(chunkRes.executed, false);
  assert.equal(chunkRes.damage, 340);

  // Boss is NEVER instant-killed even at 20% HP
  const bossRes = resolveDeathRayDamage(2000, 10000, 120, true);
  assert.equal(bossRes.executed, false);
  assert.equal(bossRes.damage, 1400);
});

test('computeEffectiveMovementSpeed stops enemies completely when rooted or stunned', () => {
  assert.equal(computeEffectiveMovementSpeed(60, 0, 0, 0), 60);
  assert.equal(computeEffectiveMovementSpeed(60, 0.5, 0, 0), 30);
  assert.equal(computeEffectiveMovementSpeed(60, 0, 0.4, 0), 0);
  assert.equal(computeEffectiveMovementSpeed(60, 0, 0, 2.0), 0);
  assert.equal(computeEffectiveMovementSpeed(60, 0.9, 0, 0), 15);
});
