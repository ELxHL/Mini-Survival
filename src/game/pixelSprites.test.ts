import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ANIM_FRAME_COUNTS,
  PIXEL_ENEMY_ANIMS,
  PIXEL_ENEMY_FRAMES,
  PIXEL_ENEMY_SPECS,
  TOTAL_ANIM_FRAMES,
  renderPixelGridToDataUrl,
  resolveEnemyAnimFrame,
  type PixelEnemyKey,
  type SpriteAnimState,
} from './pixelSprites';

const ENEMY_KEYS: PixelEnemyKey[] = [
  'coral',
  'amber',
  'boar',
  'shaman',
  'lizard',
  'teal',
  'troll',
  'knight',
  'violet',
  'wyvern',
];
const STATES: SpriteAnimState[] = ['idle', 'walk', 'attack', 'die'];

test('every pixel-art enemy ships exact 15/15/15/5 (50 total) uniform-grid frames', () => {
  assert.equal(TOTAL_ANIM_FRAMES, 50);
  assert.equal(ANIM_FRAME_COUNTS.idle, 15);
  assert.equal(ANIM_FRAME_COUNTS.walk, 15);
  assert.equal(ANIM_FRAME_COUNTS.attack, 15);
  assert.equal(ANIM_FRAME_COUNTS.die, 5);

  for (const key of ENEMY_KEYS) {
    const spec = PIXEL_ENEMY_SPECS[key];
    let total = 0;

    for (const st of STATES) {
      const anim = spec.anims[st];
      assert.equal(anim.length, ANIM_FRAME_COUNTS[st], `${key}.${st} frame count`);
      total += anim.length;

      for (let f = 0; f < anim.length; f++) {
        const grid = anim[f];
        assert.equal(grid.length, spec.height, `${key}.${st}[${f}] height mismatch`);
        for (let y = 0; y < grid.length; y++) {
          assert.equal(
            grid[y].length,
            spec.width,
            `${key}.${st}[${f}] row ${y} width mismatch`,
          );
          for (const ch of grid[y]) {
            assert.ok(
              ch === '.' || ch in spec.palette,
              `${key}.${st}[${f}] row ${y} uses unknown palette char "${ch}"`,
            );
          }
        }
      }
    }

    assert.equal(total, 50, `${key} must total exactly 50 animation frames`);
    assert.equal(spec.frames.length, 15, `${key} default walk alias must have 15 frames`);
  }
});

test('PIXEL_ENEMY_ANIMS produces valid crispEdges SVG data URIs for all 50 frames per enemy', () => {
  for (const key of ENEMY_KEYS) {
    for (const st of STATES) {
      const frames = PIXEL_ENEMY_ANIMS[key][st];
      assert.equal(frames.length, ANIM_FRAME_COUNTS[st]);
      for (const url of frames) {
        assert.ok(url.startsWith('data:image/svg+xml;base64,'));
        const decoded = Buffer.from(url.split(',')[1], 'base64').toString('utf8');
        assert.ok(decoded.includes('shape-rendering="crispEdges"'));
        assert.ok(decoded.includes('<rect '));
        assert.ok(!decoded.includes('Gradient'));
      }
    }
    assert.equal(PIXEL_ENEMY_FRAMES[key].length, 15);
  }
});

test('resolveEnemyAnimFrame loops 0..14 for idle/walk/attack and clamps 0..4 for die', () => {
  assert.equal(resolveEnemyAnimFrame('walk', 0, 15), 0);
  assert.equal(resolveEnemyAnimFrame('walk', 14 / 15, 15), 14);
  assert.equal(resolveEnemyAnimFrame('walk', 1, 15), 0);
  assert.equal(resolveEnemyAnimFrame('attack', 0.5, 10), 5);
  assert.equal(resolveEnemyAnimFrame('idle', 0.2, 10), 2);
  assert.equal(resolveEnemyAnimFrame('die', 0), 0);
  assert.equal(resolveEnemyAnimFrame('die', 0.5), 2);
  assert.equal(resolveEnemyAnimFrame('die', 0.99), 4);
  assert.equal(resolveEnemyAnimFrame('die', 1.5), 4);
});

test('renderPixelGridToDataUrl merges adjacent horizontal pixels cleanly', () => {
  const url = renderPixelGridToDataUrl(['.aaa.', '.aba.'], { a: '#111111', b: '#ff0000' }, 2);
  const svg = Buffer.from(url.split(',')[1], 'base64').toString('utf8');
  assert.ok(svg.includes('width="10" height="4"'));
  assert.ok(svg.includes('x="1" y="0" width="3" height="1" fill="#111111"'));
  assert.ok(svg.includes('x="2" y="1" width="1" height="1" fill="#ff0000"'));
});
