import assert from 'node:assert/strict';
import test from 'node:test';
import {
  GEO_TOWER_BASE_RADIUS,
  createGeoArcherState,
  evalBowStringVibration,
  getGeoTowerRange,
  normalizeAngleDiff,
  setGeoLevel,
  stepGeoArcher,
  triggerGeoBuildAnim,
  triggerGeoWave,
  type GeoSoundEvent,
} from './geoArcherEngine';

test('normalizeAngleDiff wraps across +-PI via shortest arc', () => {
  const diff = normalizeAngleDiff(Math.PI - 0.1, -Math.PI + 0.1);
  assert.ok(Math.abs(diff - 0.2) < 1e-6, `Expected ~0.2, got ${diff}`);
  const diffBack = normalizeAngleDiff(-Math.PI + 0.1, Math.PI - 0.1);
  assert.ok(Math.abs(diffBack - -0.2) < 1e-6, `Expected ~-0.2, got ${diffBack}`);
});

test('evalBowStringVibration oscillates right after release and decays to zero', () => {
  assert.equal(evalBowStringVibration(-0.1), 0);
  assert.equal(evalBowStringVibration(0.5), 0);
  const early = evalBowStringVibration(0.02);
  const late = evalBowStringVibration(0.3);
  assert.ok(Math.abs(early) > Math.abs(late), 'Vibration amplitude must damp over time');
});

test('tower footprint stays fixed across levels 1 -> 2 -> 3 and range increases', () => {
  const state = createGeoArcherState(1);
  assert.equal(GEO_TOWER_BASE_RADIUS, 44);
  const r1 = getGeoTowerRange(1);
  const r2 = getGeoTowerRange(2);
  const r3 = getGeoTowerRange(3);
  assert.ok(r1 < r2 && r2 < r3);

  setGeoLevel(state, 3);
  assert.equal(state.tower.level, 3);
  assert.ok(state.tower.upgradePulse > 0.9);
  assert.ok(state.rings.length >= 2, 'Upgrade should emit crisp geometric pulse rings');
});

test('levels 1, 2, and 3 fire exact 1, 2, and 3 arrows per volley', () => {
  for (const level of [1, 2, 3] as const) {
    const state = createGeoArcherState(level);
    triggerGeoWave(state);
    // Position an enemy straight ahead in range so tower locks immediately
    state.enemies[0].progress = 0.24;
    const events: GeoSoundEvent[] = [];

    for (let i = 0; i < 120; i++) {
      stepGeoArcher(state, 1 / 60, (e) => events.push(e));
      if (state.tower.arrowsFired > 0) break;
    }

    assert.equal(
      state.tower.arrowsFired,
      level,
      `Level ${level} should fire exactly ${level} arrow(s) on first volley`,
    );
    assert.ok(events.includes('twang'), 'Firing should emit a bow twang sound event');
  }
});

test('arrows hit and damage geometric targets over time and spawn particles', () => {
  const state = createGeoArcherState(3);
  triggerGeoWave(state);
  const events: GeoSoundEvent[] = [];
  for (let i = 0; i < 240; i++) {
    stepGeoArcher(state, 1 / 60, (e) => events.push(e));
  }
  assert.ok(state.hitCount > 0, 'Expected arrows to connect with marching shapes');
  assert.ok(events.includes('hit') || events.includes('kill'), 'Expected impact sound cues');

  triggerGeoBuildAnim(state);
  assert.equal(state.tower.buildAnim, 0);
  assert.ok(state.particles.length > 0);
});
