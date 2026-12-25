import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PIXEL_ENEMY_FRAMES,
  PIXEL_ENEMY_SPECS,
  renderPixelGridToDataUrl,
  type PixelEnemyKey,
} from './pixelSprites';

const ENEMY_KEYS: PixelEnemyKey[] = ['coral', 'amber', 'teal', 'violet'];

test('every pixel-art enemy spec has exact uniform grid dimensions across 3 frames', () => {
  for (const key of ENEMY_KEYS) {
    const spec = PIXEL_ENEMY_SPECS[key];
    assert.equal(spec.frames.length, 3, `${key} should have 3 animation frames`);
    for (let f = 0; f < spec.frames.length; f++) {
      const grid = spec.frames[f];
      assert.equal(grid.length, spec.height, `${key} frame ${f} height mismatch`);
      for (let y = 0; y < grid.length; y++) {
        assert.equal(
          grid[y].length,
          spec.width,
          `${key} frame ${f} row ${y} width mismatch (${grid[y].length} vs ${spec.width})`,
        );
        for (const ch of grid[y]) {
          assert.ok(
            ch === '.' || ch in spec.palette,
            `${key} frame ${f} row ${y} uses unknown palette char "${ch}"`,
          );
        }
      }
    }
  }
});

test('PIXEL_ENEMY_FRAMES produces valid crispEdges SVG data URIs for all frames', () => {
  for (const key of ENEMY_KEYS) {
    const frames = PIXEL_ENEMY_FRAMES[key];
    assert.equal(frames.length, 3);
    for (const url of frames) {
      assert.ok(url.startsWith('data:image/svg+xml;base64,'));
      const decoded = Buffer.from(url.split(',')[1], 'base64').toString('utf8');
      assert.ok(decoded.includes('shape-rendering="crispEdges"'));
      assert.ok(decoded.includes('<rect '));
    }
  }
});

test('renderPixelGridToDataUrl merges adjacent horizontal pixels cleanly', () => {
  const url = renderPixelGridToDataUrl(['.aaa.', '.aba.'], { a: '#111111', b: '#ff0000' }, 2);
  const svg = Buffer.from(url.split(',')[1], 'base64').toString('utf8');
  assert.ok(svg.includes('width="10" height="4"'));
  assert.ok(svg.includes('x="1" y="0" width="3" height="1" fill="#111111"'));
  assert.ok(svg.includes('x="2" y="1" width="1" height="1" fill="#ff0000"'));
});
