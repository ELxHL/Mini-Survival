import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PIXEL_TOWER_FOOT_ROW,
  PIXEL_TOWER_FRAMES,
  PIXEL_TOWER_HEIGHT,
  PIXEL_TOWER_SPECS,
  PIXEL_TOWER_WIDTH,
  resolveTowerAnimFrame,
} from './pixelTowers';

const TOWER_IDS = ['archer', 'cannon', 'mage'] as const;

function decodeSvgDataUrl(uri: string): string {
  assert.ok(uri.startsWith('data:image/svg+xml;base64,'), 'Must emit SVG data URI');
  const b64 = uri.slice('data:image/svg+xml;base64,'.length);
  return Buffer.from(b64, 'base64').toString('utf8');
}

function getOpaqueSpan(row: string): { first: number; last: number } {
  let first = -1;
  let last = -1;
  for (let i = 0; i < row.length; i++) {
    if (row[i] !== '.' && row[i] !== ' ') {
      if (first === -1) first = i;
      last = i;
    }
  }
  return { first, last };
}

test('all 3 detailed Common pixel towers use uniform 40x48 grids across 4 aligned frames', () => {
  for (const id of TOWER_IDS) {
    const spec = PIXEL_TOWER_SPECS[id];
    assert.equal(spec.width, PIXEL_TOWER_WIDTH, `${id} width`);
    assert.equal(spec.height, PIXEL_TOWER_HEIGHT, `${id} height`);
    assert.equal(spec.frames.length, 4, `${id} must have 4 animation frames`);

    const refFoot = getOpaqueSpan(spec.frames[0][PIXEL_TOWER_FOOT_ROW]);
    assert.ok(refFoot.first > 0 && refFoot.last < PIXEL_TOWER_WIDTH - 1, `${id} footing needs side padding`);

    spec.frames.forEach((frame, fi) => {
      assert.equal(frame.length, PIXEL_TOWER_HEIGHT, `${id} f${fi} row count`);
      // Top and bottom rows strictly empty padding
      assert.equal(getOpaqueSpan(frame[0]).first, -1, `${id} f${fi} top row must be transparent padding`);
      assert.equal(
        getOpaqueSpan(frame[PIXEL_TOWER_HEIGHT - 1]).first,
        -1,
        `${id} f${fi} bottom row must be transparent padding`,
      );

      frame.forEach((row, y) => {
        assert.equal(row.length, PIXEL_TOWER_WIDTH, `${id} f${fi} r${y} width`);
        for (const ch of row) {
          if (ch === '.') continue;
          assert.ok(ch in spec.palette, `${id} f${fi} r${y} unknown palette key '${ch}'`);
        }
      });

      // Strictly locked footing row alignment across every frame
      const foot = getOpaqueSpan(frame[PIXEL_TOWER_FOOT_ROW]);
      assert.deepEqual(foot, refFoot, `${id} f${fi} footing must stay strictly locked to frame 0`);
    });

    // Ensure every frame is visibly distinct (real animation, zero duplicates)
    const serialized = spec.frames.map((f) => f.join('\n'));
    assert.equal(new Set(serialized).size, 4, `${id} must have 4 distinct animation frames`);
  }
});

test('rendered tower data URIs enforce crispEdges and exact 40x48 viewBox dimensions', () => {
  for (const id of TOWER_IDS) {
    const entry = PIXEL_TOWER_FRAMES[id];
    assert.equal(entry.frames.length, 4);
    for (const uri of entry.frames) {
      const svg = decodeSvgDataUrl(uri);
      assert.ok(svg.includes('shape-rendering="crispEdges"'), `${id} must enforce crispEdges`);
      assert.ok(
        svg.includes(`viewBox="0 0 ${PIXEL_TOWER_WIDTH} ${PIXEL_TOWER_HEIGHT}"`),
        `${id} must keep native viewBox`,
      );
      assert.ok(!svg.includes('linearGradient'), `${id} must have no gradients`);
      assert.ok(!svg.includes('radialGradient'), `${id} must have no radial gradients`);
    }
  }
});

test('resolveTowerAnimFrame maps idle, charge, and fire states deterministically', () => {
  assert.equal(resolveTowerAnimFrame(0.0, false, 0, 2), 0);
  assert.equal(resolveTowerAnimFrame(0.6, false, 0, 2), 1);
  assert.equal(resolveTowerAnimFrame(0.2, false, 0.7, 2), 2);
  assert.equal(resolveTowerAnimFrame(0.2, true, 0.9, 2), 3);
  assert.equal(resolveTowerAnimFrame(0.2, true, 0, 2), 3);
});
