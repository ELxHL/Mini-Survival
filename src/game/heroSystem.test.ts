import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_HERO_IDS,
  DEFAULT_HERO_ID,
  HERO_DEFS,
  HERO_FOOT_ROW,
  HERO_FRAME_COUNTS,
  HERO_SPRITE_H,
  HERO_SPRITE_SPECS,
  HERO_SPRITE_W,
  MAX_HERO_LEVEL,
  MAX_META_HERO_LEVEL,
  awardHeroXp,
  createInitialHeroState,
  getHeroEffectiveDamage,
  getHeroLevelMult,
  getHeroMetaGoldCost,
  getHeroMetaStatMult,
  getHeroMetaXpRequired,
  isHeroId,
  resolveHeroAnimFrame,
  stepHeroMovement,
  type HeroAnimState,
} from './heroSystem';

const HERO_STATES: HeroAnimState[] = ['idle', 'walk', 'attack', 'die'];

test('all 3 heroes have crisp 32x36 sprites with 60 frames (10 idle / 15 walk / 30 attack / 5 die)', () => {
  assert.deepEqual(ALL_HERO_IDS, ['knight', 'ranger', 'frost_mage']);
  assert.deepEqual(HERO_FRAME_COUNTS, { idle: 10, walk: 15, attack: 30, die: 5 });

  for (const id of ALL_HERO_IDS) {
    const def = HERO_DEFS[id];
    assert.ok(def.maxHp > 100);
    assert.ok(def.damage > 10);
    assert.ok(def.moveSpeed > 100);

    const spec = HERO_SPRITE_SPECS[id];
    assert.ok(HERO_FOOT_ROW > 0 && HERO_FOOT_ROW < HERO_SPRITE_H - 1);

    let total = 0;
    for (const st of HERO_STATES) {
      const frames = spec[st];
      assert.equal(frames.length, HERO_FRAME_COUNTS[st], `${id}.${st} frame count`);
      total += frames.length;
      const distinct = new Set(frames.map((f) => f.join('\n'))).size;
      assert.ok(distinct >= 4, `${id}.${st} should have lively distinct motion`);

      for (let f = 0; f < frames.length; f++) {
        const frame = frames[f];
        assert.equal(frame.length, HERO_SPRITE_H, `${id}.${st}[${f}] height`);
        for (let y = 0; y < frame.length; y++) {
          assert.equal(frame[y].length, HERO_SPRITE_W, `${id}.${st}[${f}] row ${y} width`);
          for (const ch of frame[y]) {
            if (ch === '.') continue;
            assert.ok(ch in spec.palette, `${id}.${st}[${f}] unknown palette char '${ch}'`);
          }
        }
      }
    }
    assert.equal(total, 60, `${id} must total 60 animation frames`);
  }
});

test('resolveHeroAnimFrame loops idle/walk/attack and clamps die at frame 4', () => {
  assert.equal(resolveHeroAnimFrame('idle', 0, 10), 0);
  assert.equal(resolveHeroAnimFrame('idle', 1.0, 10), 0);
  assert.equal(resolveHeroAnimFrame('walk', 0.7, 10), 7);
  assert.equal(resolveHeroAnimFrame('attack', 2.9, 10), 29);
  assert.equal(resolveHeroAnimFrame('die', 0, 8), 0);
  assert.equal(resolveHeroAnimFrame('die', 0.3, 8), 2);
  assert.equal(resolveHeroAnimFrame('die', 5, 8), 4);
});

test('stepHeroMovement moves smoothly toward target and flips facing', () => {
  const hero = createInitialHeroState(DEFAULT_HERO_ID, 500, 300);
  assert.equal(hero.dieAnimAge, 0);
  hero.targetX = 620;
  hero.targetY = 300;
  const moved = stepHeroMovement(hero, 0.5, 1000, 560);
  assert.equal(moved, true);
  assert.ok(hero.x > 500 && hero.x < 620);
  assert.equal(hero.facing, 1);

  hero.targetX = 500;
  stepHeroMovement(hero, 1.0, 1000, 560);
  assert.equal(hero.facing, -1);
});

test('stepHeroMovement does not move when dead and clamps to bounds', () => {
  const hero = createInitialHeroState('ranger', 500, 300);
  hero.targetX = -50;
  hero.targetY = 900;
  stepHeroMovement(hero, 10, 1000, 560);
  assert.equal(hero.x, 36);
  assert.equal(hero.y, 518);

  hero.isDead = true;
  hero.targetX = 400;
  assert.equal(stepHeroMovement(hero, 1, 1000, 560), false);
});

test('isHeroId and getHeroEffectiveDamage behave cleanly', () => {
  assert.equal(isHeroId('knight'), true);
  assert.equal(isHeroId('ranger'), true);
  assert.equal(isHeroId('frost_mage'), true);
  assert.equal(isHeroId('unknown'), false);
  assert.ok(getHeroEffectiveDamage('knight', 1.35) > HERO_DEFS.knight.damage);
  assert.ok(getHeroEffectiveDamage('knight', 1, 3) > getHeroEffectiveDamage('knight', 1, 1));
});

test('awardHeroXp levels hero up, restores full HP, and caps at MAX_HERO_LEVEL', () => {
  const hero = createInitialHeroState('knight', 400, 300);
  const startMaxHp = hero.maxHp;
  hero.hp = 50;

  const leveled = awardHeroXp(hero, hero.xpToNext);
  assert.equal(leveled, true);
  assert.equal(hero.level, 2);
  assert.equal(hero.maxHp, Math.round(HERO_DEFS.knight.maxHp * getHeroLevelMult(2)));
  assert.ok(hero.maxHp > startMaxHp);
  assert.equal(hero.hp, hero.maxHp);

  // Overshoot XP should cap cleanly at MAX_HERO_LEVEL
  awardHeroXp(hero, 5000);
  assert.equal(hero.level, MAX_HERO_LEVEL);
  assert.equal(hero.xp, 0);
  assert.equal(awardHeroXp(hero, 100), false);
});

test('meta hero Lv.1-30 scaling curves grow cleanly', () => {
  assert.equal(MAX_META_HERO_LEVEL, 30);
  assert.equal(getHeroMetaStatMult(1), 1);
  assert.ok(getHeroMetaStatMult(30) > getHeroMetaStatMult(15));
  assert.ok(getHeroMetaStatMult(15) > getHeroMetaStatMult(1));
  assert.ok(getHeroMetaXpRequired(30) > getHeroMetaXpRequired(1));
  assert.ok(getHeroMetaGoldCost(30) > getHeroMetaGoldCost(1));
});


