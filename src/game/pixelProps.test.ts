import test from 'node:test';
import assert from 'node:assert/strict';
import { GAME_ASSETS, type AssetPropId } from './assetManifest';
import {
  PIXEL_PROP_FRAMES,
  PIXEL_PROP_SPECS,
  PIXEL_TOWER_PAD_GRID,
  PIXEL_TOWER_PAD_URI,
} from './pixelProps';

test('defines crisp pixel-art sprites for every single AssetPropId in the game', () => {
  const expectedIds = Object.keys(GAME_ASSETS.props) as AssetPropId[];
  for (const id of expectedIds) {
    const spec = PIXEL_PROP_SPECS[id];
    const rendered = PIXEL_PROP_FRAMES[id];
    assert.ok(spec, `Missing pixel prop spec for ${id}`);
    assert.ok(rendered, `Missing rendered pixel prop frames for ${id}`);
    assert.ok(spec.frames.length >= 1, `Prop ${id} must have at least 1 frame`);
    assert.equal(rendered.frames.length, spec.frames.length);

    for (let f = 0; f < spec.frames.length; f++) {
      const grid = spec.frames[f];
      assert.equal(grid.length, spec.height, `${id} frame ${f} height mismatch`);
      for (let y = 0; y < grid.length; y++) {
        assert.equal(
          grid[y].length,
          spec.width,
          `${id} frame ${f} row ${y} width mismatch (got ${grid[y].length}, expected ${spec.width})`,
        );
        for (let x = 0; x < grid[y].length; x++) {
          const ch = grid[y][x];
          if (ch === '.' || ch === ' ') continue;
          assert.ok(spec.palette[ch], `${id} frame ${f} (${x},${y}) uses unknown color '${ch}'`);
        }
      }
      assert.ok(
        rendered.frames[f].startsWith('data:image/svg+xml;base64,'),
        `${id} frame ${f} must be a base64 SVG data URI`,
      );
      const decoded = Buffer.from(rendered.frames[f].split(',')[1], 'base64').toString('utf8');
      assert.ok(decoded.includes('shape-rendering="crispEdges"'), `${id} must enforce crispEdges`);
    }
  }
});

test('animated scenery props (windmill, campfire, lanternPost) have 2 distinct frames', () => {
  for (const id of ['windmill', 'campfire', 'lanternPost'] as const) {
    assert.equal(PIXEL_PROP_FRAMES[id].frames.length, 2, `${id} should have 2 animation frames`);
    assert.notEqual(
      PIXEL_PROP_FRAMES[id].frames[0],
      PIXEL_PROP_FRAMES[id].frames[1],
      `${id} frames must differ visually`,
    );
  }
});

test('pixel tower pad has uniform width and crispEdges data URI', () => {
  const w = PIXEL_TOWER_PAD_GRID[0].length;
  for (const row of PIXEL_TOWER_PAD_GRID) {
    assert.equal(row.length, w);
  }
  const decoded = Buffer.from(PIXEL_TOWER_PAD_URI.split(',')[1], 'base64').toString('utf8');
  assert.ok(decoded.includes('shape-rendering="crispEdges"'));
});
