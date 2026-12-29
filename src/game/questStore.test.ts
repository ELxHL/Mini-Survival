import test from 'node:test';
import assert from 'node:assert/strict';
import {
  QUEST_DEFS,
  advanceQuestProgress,
  claimQuestReward,
  countClaimableQuests,
  createDefaultQuestState,
  isQuestClaimable,
} from './questStore';

test('quests track progress, unlock claims at target, and prevent double-claiming', () => {
  let state = createDefaultQuestState();
  assert.equal(countClaimableQuests(state), 0);

  state = advanceQuestProgress(state, 'kill', 24);
  const kill25 = QUEST_DEFS.find((q) => q.id === 'kill_25')!;
  assert.equal(isQuestClaimable(state, kill25), false);

  state = advanceQuestProgress(state, 'kill', 1);
  assert.equal(isQuestClaimable(state, kill25), true);
  assert.equal(countClaimableQuests(state), 1);

  const claimed = claimQuestReward(state, 'kill_25');
  assert.equal(claimed.ok, true);
  assert.equal(claimed.rewardGold, kill25.rewardGold);
  assert.equal(claimed.rewardGems, kill25.rewardGems);
  assert.equal(countClaimableQuests(claimed.state), 0);

  const doubleClaim = claimQuestReward(claimed.state, 'kill_25');
  assert.equal(doubleClaim.ok, false);
  assert.equal(doubleClaim.rewardGold, 0);
  assert.equal(doubleClaim.rewardGems, 0);

  // Casting 3 spells unlocks the spell quest
  let s2 = advanceQuestProgress(claimed.state, 'spell', 3);
  const cast3 = QUEST_DEFS.find((q) => q.id === 'cast_3')!;
  assert.equal(isQuestClaimable(s2, cast3), true);
  s2 = claimQuestReward(s2, 'cast_3').state;
  assert.equal(s2.claimedIds.includes('cast_3'), true);
});
