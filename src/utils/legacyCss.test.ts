import test from 'node:test';
import assert from 'node:assert/strict';
import { oklabToRgba, transformCssForLegacyTv } from './legacyCss';

test('oklabToRgba converts black, white, and translucent sRGB accurately', () => {
  assert.equal(oklabToRgba('0%', '0', '0'), 'rgb(0, 0, 0)');
  assert.equal(oklabToRgba('100%', '0', '0'), 'rgb(255, 255, 255)');
  assert.equal(oklabToRgba('17.5587%', '-.00929228', '.00359279', '.8'), 'rgba(13, 18, 15, 0.8)');
});

test('transformCssForLegacyTv unwraps layers, replaces oklab/color-mix/where, and expands inset', () => {
  const input = `
    @layer properties { @property --tw-x { syntax: "*"; } *, ::before { --tw-border-style: solid; } }
    @layer components;
    @layer base { :where(select:is([multiple], [size])) { color: red; } }
    @layer utilities {
      .a { --tw-ring-inset: initial; inset: 0; inset-block: 4px; border-color: oklab(17.5587% -.00929228 .00359279 / .8); }
      .b { color: color-mix(in oklab, var(--color-black) 40%, transparent); rotate: -90deg; scale: .98; }
      .c { translate: var(--tw-translate-x) var(--tw-translate-y); --tw-hue-rotate: initial; }
    }
  `;
  const out = transformCssForLegacyTv(input);
  assert.equal(out.includes('@layer'), false);
  assert.equal(out.includes('@property'), false);
  assert.equal(out.includes(':where('), false);
  assert.equal(out.includes('oklab('), false);
  assert.equal(out.includes('color-mix('), false);
  assert.ok(out.includes('--tw-ring-inset: initial'));
  assert.ok(out.includes('top: 0; right: 0; bottom: 0; left: 0'));
  assert.ok(out.includes('top: 4px; bottom: 4px'));
  assert.ok(out.includes('rgba(13, 18, 15, 0.8)'));
  assert.ok(out.includes('rgba(0, 0, 0, 0.4)'));
  assert.ok(out.includes('transform: rotate(-90deg)'));
  assert.ok(out.includes('transform: scale(.98)'));
  assert.ok(out.includes('transform: translate(var(--tw-translate-x, 0), var(--tw-translate-y, 0))'));
  assert.ok(out.includes('--tw-hue-rotate: initial'));
});
