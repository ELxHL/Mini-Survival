import assert from 'node:assert/strict';
import test from 'node:test';
import { ANIM_FRAME_COUNTS, type SpriteAnimState } from './pixelSprites';
import {
  PIXEL_TOWER_ATTACK_FRAMES,
  PIXEL_TOWER_FOOT_ROW,
  PIXEL_TOWER_FRAMES,
  PIXEL_TOWER_HEIGHT,
  PIXEL_TOWER_LAYERS,
  PIXEL_TOWER_LAYERS_BY_TIER,
  PIXEL_TOWER_SPECS_BY_TIER,
  PIXEL_TOWER_WIDTH,
  getTowerMuzzleOffset,
  getTowerSpecForRarity,
  resolveTowerAnimFrame,
} from './pixelTowers';

const TOWER_IDS = ['archer', 'cannon', 'mage'] as const;
const SKIN_TIERS = ['common', 'uncommon', 'rare', 'epic', 'legendary'] as const;
const STATES: SpriteAnimState[] = ['idle', 'walk', 'attack', 'die'];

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

test('all 5 tower skin tiers (Phổ biến -> Huyền thoại) use split unflipped bases + 50-frame (15/15/15/5) defenders and differ visually', () => {
  assert.equal(PIXEL_TOWER_ATTACK_FRAMES, 15);

  for (const id of TOWER_IDS) {
    for (const tier of SKIN_TIERS) {
      const spec = PIXEL_TOWER_SPECS_BY_TIER[tier][id];
      assert.equal(spec.width, PIXEL_TOWER_WIDTH, `${tier}.${id} width`);
      assert.equal(spec.height, PIXEL_TOWER_HEIGHT, `${tier}.${id} height`);
      assert.equal(spec.baseFrames.length, 4, `${tier}.${id} base must have 4 ambient frames`);
      assert.equal(spec.frames.length, 15, `${tier}.${id} composite sheet must have 15 attack frames`);

      const refFoot = getOpaqueSpan(spec.baseFrames[0][PIXEL_TOWER_FOOT_ROW]);
      assert.ok(refFoot.first > 0 && refFoot.last < PIXEL_TOWER_WIDTH - 1, `${tier}.${id} footing needs side padding`);

      // Check base frames lock footing & padding strictly
      spec.baseFrames.forEach((base, bi) => {
        assert.equal(base.length, PIXEL_TOWER_HEIGHT);
        assert.equal(getOpaqueSpan(base[0]).first, -1, `${tier}.${id} base[${bi}] top row empty`);
        assert.equal(getOpaqueSpan(base[PIXEL_TOWER_HEIGHT - 1]).first, -1, `${tier}.${id} base[${bi}] bottom row empty`);
        assert.deepEqual(getOpaqueSpan(base[PIXEL_TOWER_FOOT_ROW]), refFoot, `${tier}.${id} base[${bi}] footing locked`);
      });

      // Check defender character animations: 15 idle + 15 walk + 15 attack + 5 die = 50 total!
      let charTotal = 0;
      for (const st of STATES) {
        const anim = spec.charAnims[st];
        assert.equal(anim.length, ANIM_FRAME_COUNTS[st], `${tier}.${id}.char.${st} frame count`);
        charTotal += anim.length;
        for (let f = 0; f < anim.length; f++) {
          const frame = anim[f];
          assert.equal(frame.length, PIXEL_TOWER_HEIGHT, `${tier}.${id}.char.${st}[${f}] height`);
          for (let y = 0; y < frame.length; y++) {
            assert.equal(frame[y].length, PIXEL_TOWER_WIDTH, `${tier}.${id}.char.${st}[${f}] r${y} width`);
            for (const ch of frame[y]) {
              if (ch === '.') continue;
              assert.ok(ch in spec.palette, `${tier}.${id}.char.${st}[${f}] unknown palette '${ch}'`);
            }
          }
        }
      }
      assert.equal(charTotal, 50, `${tier}.${id} character must total 50 animation frames`);

      // Composite 15 attack frames must all be distinct/valid and share locked base footing
      const serializedAttack = spec.charAnims.attack.map((f) => f.join('\n'));
      assert.ok(new Set(serializedAttack).size >= 12, `${tier}.${id} 15-frame attack should have rich distinct motion`);

      spec.frames.forEach((frame, fi) => {
        assert.deepEqual(getOpaqueSpan(frame[PIXEL_TOWER_FOOT_ROW]), refFoot, `${tier}.${id} composite[${fi}] locked`);
      });
    }

    // Every rarity tier must produce a visually distinct base geometry
    const serializedBases = SKIN_TIERS.map((tier) =>
      getTowerSpecForRarity(id, tier).baseFrames[0].join('\n'),
    );
    assert.equal(
      new Set(serializedBases).size,
      SKIN_TIERS.length,
      `${id} all 5 rarity tiers must have distinct base geometry`,
    );
    const serializedPalettes = SKIN_TIERS.map((tier) =>
      JSON.stringify(getTowerSpecForRarity(id, tier).palette),
    );
    assert.equal(
      new Set(serializedPalettes).size,
      SKIN_TIERS.length,
      `${id} all 5 rarity tiers must have distinct palettes`,
    );
  }
});

test('rendered tower layers and composites emit crispEdges 40x48 SVG data URIs for all 5 tiers', () => {
  for (const id of TOWER_IDS) {
    assert.equal(PIXEL_TOWER_FRAMES[id].frames.length, 15);
    assert.equal(PIXEL_TOWER_LAYERS[id].base.length, 4);
    for (const tier of SKIN_TIERS) {
      const layer = PIXEL_TOWER_LAYERS_BY_TIER[tier][id];
      assert.equal(layer.base.length, 4);
      for (const st of STATES) {
        assert.equal(layer.char[st].length, ANIM_FRAME_COUNTS[st]);
      }
      const svg = decodeSvgDataUrl(layer.base[0]);
      assert.ok(svg.includes('shape-rendering="crispEdges"'));
      assert.ok(svg.includes(`viewBox="0 0 ${PIXEL_TOWER_WIDTH} ${PIXEL_TOWER_HEIGHT}"`));
      assert.ok(!svg.includes('linearGradient'));
      assert.ok(!svg.includes('radialGradient'));
    }
    for (const uri of PIXEL_TOWER_FRAMES[id].frames.slice(0, 3)) {
      const svg = decodeSvgDataUrl(uri);
      assert.ok(svg.includes('shape-rendering="crispEdges"'));
      assert.ok(svg.includes(`viewBox="0 0 ${PIXEL_TOWER_WIDTH} ${PIXEL_TOWER_HEIGHT}"`));
    }
  }
});

test('resolveTowerAnimFrame drives full 0..14 attack sequence and 0..14 idle loop', () => {
  assert.equal(resolveTowerAnimFrame(0, false, 0, 10), 0);
  assert.equal(resolveTowerAnimFrame(0.5, false, 0, 10), 5);
  assert.equal(resolveTowerAnimFrame(1.4, false, 0, 10), 14);
  assert.equal(resolveTowerAnimFrame(0, false, 0.5, 10), 5);
  assert.equal(resolveTowerAnimFrame(0, false, 1.0, 10), 9);
  assert.equal(resolveTowerAnimFrame(0, true, 0, 10), 10);
  assert.equal(resolveTowerAnimFrame(0, false, 0, 10, 0.0), 0);
  assert.equal(resolveTowerAnimFrame(0, false, 0, 10, 0.65), 9);
  assert.equal(resolveTowerAnimFrame(0, false, 0, 10, 0.99), 14);
});

test('getTowerMuzzleOffset mirrors cleanly horizontally for left/right character rotation', () => {
  for (const id of TOWER_IDS) {
    const right = getTowerMuzzleOffset(id, 1);
    const left = getTowerMuzzleOffset(id, -1);
    assert.equal(right.dx, -left.dx);
    assert.equal(right.dy, left.dy);
    assert.ok(right.dx > 0 && left.dx < 0);
  }
});
