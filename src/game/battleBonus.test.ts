import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TREASURE_CHEST_DEFS,
  createTreasureChest,
  nextBattleSpeed,
  parseTvDigitKey,
  rollTreasureChestKind,
} from './battleBonus';

test('rollTreasureChestKind distributes across all four chest types', () => {
  assert.equal(rollTreasureChestKind(0.1), 'gold');
  assert.equal(rollTreasureChestKind(0.5), 'fury');
  assert.equal(rollTreasureChestKind(0.75), 'gems');
  assert.equal(rollTreasureChestKind(0.95), 'heal');
});

test('createTreasureChest clamps coordinates inside arena and computes rewards', () => {
  const goldChest = createTreasureChest(1, 5, 10, 10, 'gold');
  assert.equal(goldChest.x, 70);
  assert.equal(goldChest.y, 85);
  assert.ok(goldChest.rewardAmount >= 45);
  assert.equal(goldChest.ttl, goldChest.maxTtl);

  const gemChest = createTreasureChest(2, 999, 999, 24, 'gems');
  assert.equal(gemChest.x, 930);
  assert.equal(gemChest.y, 485);
  assert.equal(gemChest.rewardAmount, 11);

  const furyChest = createTreasureChest(3, 400, 300, 1, 'fury');
  assert.equal(furyChest.rewardAmount, 10);

  const healChest = createTreasureChest(4, 400, 300, 1, 'heal');
  assert.equal(healChest.rewardAmount, 2);

  for (const kind of ['gold', 'gems', 'fury', 'heal'] as const) {
    assert.ok(TREASURE_CHEST_DEFS[kind].label.length > 0);
  }
});

test('nextBattleSpeed cycles cleanly 1 -> 2 -> 3 -> 1', () => {
  assert.equal(nextBattleSpeed(1), 2);
  assert.equal(nextBattleSpeed(2), 3);
  assert.equal(nextBattleSpeed(3), 1);
});

test('parseTvDigitKey parses single digits 0-9 and ignores other keys', () => {
  for (let d = 0; d <= 9; d++) {
    assert.equal(parseTvDigitKey(String(d)), d);
  }
  assert.equal(parseTvDigitKey('a'), null);
  assert.equal(parseTvDigitKey('10'), null);
  assert.equal(parseTvDigitKey('Enter'), null);
  assert.equal(parseTvDigitKey(' '), null);
});
