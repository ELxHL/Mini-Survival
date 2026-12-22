import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeFramePose,
  getExplodedOffset,
  getSpriteSheetTimestamps,
  isLayerVisible,
} from './kinematics';
import { DEFAULT_LAYERS } from './palettes';

test('computeFramePose stays finite and differs across idle, roar, and burst modes', () => {
  const idle = computeFramePose(0.35, 'idle');
  const roar = computeFramePose(0.35, 'roar');
  const burst = computeFramePose(0.55, 'burst');

  assert.ok(Number.isFinite(idle.heroY));
  assert.ok(Number.isFinite(roar.dragons.right.jawAngle));
  assert.ok(roar.dragons.right.jawAngle > idle.dragons.right.jawAngle);
  assert.ok(burst.burstFlash > idle.burstFlash);
  assert.equal(idle.burstFlash, 0);
});

test('isLayerVisible respects both buildStep slider and explicit toggles', () => {
  assert.equal(isLayerVisible('shadow', DEFAULT_LAYERS, 1), true);
  assert.equal(isLayerVisible('aura', DEFAULT_LAYERS, 1), false);
  assert.equal(isLayerVisible('dragons', DEFAULT_LAYERS, 3), true);
  assert.equal(isLayerVisible('highlights', DEFAULT_LAYERS, 6), false);
  assert.equal(isLayerVisible('highlights', DEFAULT_LAYERS, 7), true);

  const withoutDragons = { ...DEFAULT_LAYERS, dragons: false };
  assert.equal(isLayerVisible('dragons', withoutDragons, 7), false);
});

test('getExplodedOffset separates layers when active and zeroes when collapsed', () => {
  assert.deepEqual(getExplodedOffset('aura', false), { x: 0, y: 0 });
  assert.deepEqual(getExplodedOffset('hairHorns', false), { x: 0, y: 0 });

  const aura = getExplodedOffset('aura', true);
  const body = getExplodedOffset('body', true);
  assert.ok(aura.x < body.x);
});

test('getSpriteSheetTimestamps clamps frame count and generates strictly increasing times', () => {
  const frames = getSpriteSheetTimestamps(8, 'idle');
  assert.equal(frames.length, 8);
  assert.equal(frames[0], 0);
  for (let i = 1; i < frames.length; i += 1) {
    assert.ok(frames[i] > frames[i - 1]);
  }
  assert.equal(getSpriteSheetTimestamps(1, 'roar').length, 2);
  assert.equal(getSpriteSheetTimestamps(99, 'burst').length, 16);
});
