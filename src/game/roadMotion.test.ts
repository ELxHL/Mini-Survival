import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getArcherSpreadAngles,
  measurePolyline,
  offsetVectorByAngle,
  samplePolylineAt,
} from './roadMotion.ts';

test('samples polyline smoothly at constant Euclidean speed', () => {
  const metrics = measurePolyline([
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 100, y: 100 },
  ]);
  assert.equal(metrics.totalLength, 200);
  assert.deepEqual(samplePolylineAt(metrics, 0), { x: 0, y: 0 });
  assert.deepEqual(samplePolylineAt(metrics, 0.25), { x: 50, y: 0 });
  assert.deepEqual(samplePolylineAt(metrics, 0.5), { x: 100, y: 0 });
  assert.deepEqual(samplePolylineAt(metrics, 0.75), { x: 100, y: 50 });
  assert.deepEqual(samplePolylineAt(metrics, 1), { x: 100, y: 100 });
});

test('archer spread produces symmetric 1, 2, and 3 arrow fans', () => {
  assert.deepEqual(getArcherSpreadAngles(1), [0]);
  assert.equal(getArcherSpreadAngles(2).length, 2);
  assert.equal(getArcherSpreadAngles(2)[0], -getArcherSpreadAngles(2)[1]);
  assert.equal(getArcherSpreadAngles(3).length, 3);
  assert.equal(getArcherSpreadAngles(3)[1], 0);
  assert.equal(getArcherSpreadAngles(3)[0], -getArcherSpreadAngles(3)[2]);

  const rotated = offsetVectorByAngle(10, 0, 90);
  assert.ok(Math.abs(rotated.x) < 0.001);
  assert.ok(Math.abs(rotated.y - 10) < 0.001);
});
