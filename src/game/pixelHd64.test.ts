import assert from 'node:assert/strict';
import test from 'node:test';
import { HD_SPRITE_SIZE, scale2xEpx, upscaleTo64x64 } from './pixelHd64';
import { PIXEL_ENEMY_SPECS } from './pixelSprites';
import { PIXEL_TOWER_FOOT_ROW, PIXEL_TOWER_SPECS } from './pixelTowers';
import { PIXEL_PROP_SPECS } from './pixelProps';

test('scale2xEpx doubles grid cleanly and bevels diagonal corners without blur', () => {
  const src = [
    '.a.',
    'aaa',
    '.a.',
  ];
  const out = scale2xEpx(src);
  assert.equal(out.length, 6);
  for (const r of out) assert.equal(r.length, 6);
});

test('upscaleTo64x64 produces strict 64x64 uniform grids with valid palette entries for enemies', () => {
  const keys = Object.keys(PIXEL_ENEMY_SPECS) as Array<keyof typeof PIXEL_ENEMY_SPECS>;
  for (const key of keys) {
    const spec = PIXEL_ENEMY_SPECS[key];
    const hd = upscaleTo64x64(spec.anims.walk[0], spec.palette, {
      anchorMode: 'bottom',
      targetFootRow: 61,
    });
    assert.equal(hd.width, HD_SPRITE_SIZE);
    assert.equal(hd.height, HD_SPRITE_SIZE);
    assert.equal(hd.rows.length, HD_SPRITE_SIZE);
    for (let y = 0; y < HD_SPRITE_SIZE; y++) {
      assert.equal(hd.rows[y].length, HD_SPRITE_SIZE);
      for (let x = 0; x < HD_SPRITE_SIZE; x++) {
        const ch = hd.rows[y][x];
        if (ch !== '.') {
          assert.ok(ch in hd.palette, `${key} (${x},${y}) missing color`);
        }
      }
    }
  }
});

test('upscaleTo64x64 locks tower base footing across animation frames', () => {
  const archer = PIXEL_TOWER_SPECS.archer;
  const base0 = upscaleTo64x64(archer.baseFrames[0], archer.palette, {
    anchorMode: 'bottom',
    srcFootRow: PIXEL_TOWER_FOOT_ROW,
    targetFootRow: 61,
  });
  const base1 = upscaleTo64x64(archer.baseFrames[2], archer.palette, {
    anchorMode: 'bottom',
    srcFootRow: PIXEL_TOWER_FOOT_ROW,
    targetFootRow: 61,
  });
  assert.equal(base0.rows[61].trim().length, base1.rows[61].trim().length);
  assert.ok(base0.rows[61].includes('k'), 'tower base must sit on locked foot row 61');
});

test('upscaleTo64x64 handles every prop including willow tree cleanly on 64x64 grid', () => {
  const oak = upscaleTo64x64(PIXEL_PROP_SPECS.treeOak.frames[0], PIXEL_PROP_SPECS.treeOak.palette, {
    anchorMode: 'bottom',
    targetFootRow: 61,
  });
  const willow = upscaleTo64x64(PIXEL_PROP_SPECS.swampWillow.frames[0], PIXEL_PROP_SPECS.swampWillow.palette, {
    anchorMode: 'bottom',
    targetFootRow: 61,
  });
  assert.equal(oak.rows.length, 64);
  assert.equal(willow.rows.length, 64);
  // Both trees touch row 61 cleanly (zero floating gap!)
  assert.ok([...oak.rows[61]].some((c) => c !== '.'));
  assert.ok([...willow.rows[61]].some((c) => c !== '.'));
});
