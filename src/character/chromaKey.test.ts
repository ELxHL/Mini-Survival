import test from 'node:test';
import assert from 'node:assert/strict';
import {
  colorDistance,
  computeChromaAlpha,
  despillCyan,
  sampleCornerKeyColor,
} from './chromaKey';

const CYAN_KEY = { r: 0, g: 183, b: 255 };

test('computeChromaAlpha removes exact cyan background while preserving ivory, black, red, and gold', () => {
  assert.equal(computeChromaAlpha({ r: 2, g: 182, b: 253 }, CYAN_KEY), 0);
  assert.equal(computeChromaAlpha({ r: 245, g: 240, b: 224 }, CYAN_KEY), 255); // ivory white
  assert.equal(computeChromaAlpha({ r: 24, g: 20, b: 18 }, CYAN_KEY), 255); // ink black
  assert.equal(computeChromaAlpha({ r: 220, g: 38, b: 38 }, CYAN_KEY), 255); // crimson red
  assert.equal(computeChromaAlpha({ r: 242, g: 196, b: 64 }, CYAN_KEY), 255); // gold trim
});

test('despillCyan reduces blue halo fringe on edge pixels without distorting warm hues', () => {
  const fringed = { r: 60, g: 140, b: 220 };
  const cleaned = despillCyan(fringed, CYAN_KEY);
  assert.ok(cleaned.b < fringed.b);

  const warm = { r: 215, g: 55, b: 42 };
  assert.deepEqual(despillCyan(warm, CYAN_KEY), warm);
});

test('sampleCornerKeyColor averages the outer corners accurately', () => {
  const w = 10;
  const h = 10;
  const buf = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i += 1) {
    buf[i * 4] = 10;
    buf[i * 4 + 1] = 180;
    buf[i * 4 + 2] = 250;
    buf[i * 4 + 3] = 255;
  }
  const key = sampleCornerKeyColor(buf, w, h);
  assert.deepEqual(key, { r: 10, g: 180, b: 250 });
  assert.equal(colorDistance(key, { r: 10, g: 180, b: 250 }), 0);
});
