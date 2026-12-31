import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { renderCelShadedTowerDemo } from './celShadedTowerDemo';

describe('2D Cel-Shading Demo Tower', () => {
  it('renders organic curved cel-shaded attack, idle, and ink-only states at 900x900', () => {
    const ops = { bezier: 0, quad: 0, stroke: 0, fill: 0 };
    const ctxStub = {
      clearRect() {},
      fillRect() {
        ops.fill++;
      },
      beginPath() {},
      closePath() {},
      moveTo() {},
      lineTo() {},
      bezierCurveTo() {
        ops.bezier++;
      },
      quadraticCurveTo() {
        ops.quad++;
      },
      arc() {},
      ellipse() {},
      roundRect() {},
      fill() {
        ops.fill++;
      },
      stroke() {
        ops.stroke++;
      },
      clip() {},
      save() {},
      restore() {},
      translate() {},
      rotate() {},
      scale() {},
      createRadialGradient() {
        return { addColorStop() {} };
      },
      fillStyle: '#000',
      strokeStyle: '#000',
      lineWidth: 1,
      lineCap: 'butt',
      lineJoin: 'miter',
    };

    const canvas = {
      width: 0,
      height: 0,
      getContext: () => ctxStub,
    } as unknown as HTMLCanvasElement;

    renderCelShadedTowerDemo(canvas, { pose: 'attack', timeSec: 1.25, inkOnly: false });
    assert.equal(canvas.width, 900);
    assert.equal(canvas.height, 900);
    assert.ok(ops.bezier > 25, 'Expected extensive bezier organic curves');
    assert.ok(ops.quad > 50, 'Expected asymmetrical quadratic contours and shingles');
    assert.ok(ops.stroke > 60, 'Expected multi-weight outer + fine inner ink strokes');

    const prevStrokes = ops.stroke;
    renderCelShadedTowerDemo(canvas, { pose: 'idle', timeSec: 2.0, inkOnly: true });
    assert.ok(ops.stroke > prevStrokes, 'Expected ink-only mode to render crisp contour linework');
  });
});
