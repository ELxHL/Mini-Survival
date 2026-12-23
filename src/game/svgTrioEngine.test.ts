import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createTrioSimState,
  getTrioTowerRange,
  setTrioTowerLevel,
  setTrioTowerRarity,
  stepTrioSim,
  triggerTrioWave,
} from './svgTrioEngine';

test('all 3 SVG towers fire their distinct projectiles (arrow, bomb, magic)', () => {
  const sim = createTrioSimState();
  triggerTrioWave(sim);

  const seenKinds = new Set<string>();
  for (let i = 0; i < 180; i++) {
    stepTrioSim(sim, 1 / 60);
    for (const p of sim.projectiles) seenKinds.add(p.kind);
  }

  assert.ok(seenKinds.has('arrow'), 'Archer tower must fire arrows');
  assert.ok(seenKinds.has('bomb'), 'Bomb tower must fire arcing bombs');
  assert.ok(seenKinds.has('magic'), 'Mage tower must fire arcane bolts');
  assert.ok(sim.totalHits > 0, 'Combined towers must hit marching enemies');
});

test('upgrading rarity from common to legendary boosts range strictly across all 3 towers', () => {
  for (const typeId of ['archer', 'cannon', 'mage'] as const) {
    const rCommon = getTrioTowerRange(typeId, 1, 'common');
    const rEpic = getTrioTowerRange(typeId, 1, 'epic');
    const rLegend = getTrioTowerRange(typeId, 1, 'legendary');
    assert.ok(rCommon < rEpic && rEpic < rLegend);
  }

  const sim = createTrioSimState();
  setTrioTowerLevel(sim, 0, 3);
  setTrioTowerRarity(sim, 0, 'legendary');
  assert.equal(sim.towers[0].level, 3);
  assert.equal(sim.towers[0].rarity, 'legendary');
  assert.ok(sim.towers[0].upgradePulse > 0.9);
});
