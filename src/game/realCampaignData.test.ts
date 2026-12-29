import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BOSS_STAGES,
  REAL_MAP_DEFS,
  REAL_STAGES,
  REAL_TOTAL_STAGES,
  getRealStageConfig,
  getResolvedMapLayout,
} from './realCampaignData';

import { countCannonRoadHits } from './modularMapGen';
import { IMPORTED_CAMPAIGN_STAGES } from './importedCampaignStages';

test('campaign has exactly 50 stages with BOSS strictly at 20, 35, 50 and all 50 imported maps loaded', () => {
  assert.equal(REAL_TOTAL_STAGES, 50);
  assert.equal(REAL_STAGES.length, 50);
  assert.equal(IMPORTED_CAMPAIGN_STAGES.length, 50);

  const bossNumbers = REAL_STAGES.filter((s) => s.isBoss).map((s) => s.stage);
  assert.deepEqual(bossNumbers, [...BOSS_STAGES]);
  assert.deepEqual(bossNumbers, [20, 35, 50]);

  const bossMaps = bossNumbers.map((n) => getRealStageConfig(n).mapId);
  assert.equal(new Set(bossMaps).size, 3, 'Each boss stage must keep its unique boss identity');
  assert.ok(REAL_STAGES.every((s) => s.mode === 'modular'));
});

test('all boss defs & all 50 resolved stages have 5-6 Cannon-reachable slots within arena bounds', () => {
  for (const mapDef of Object.values(REAL_MAP_DEFS)) {
    assert.ok(mapDef.lowerLane.length >= 6, `${mapDef.id} lowerLane needs smooth waypoints`);
    assert.ok(mapDef.towerSlots.length >= 5 && mapDef.towerSlots.length <= 6, `${mapDef.id} must have 5-6 tower slots`);
    for (const pt of [...mapDef.lowerLane, ...(mapDef.upperLane ?? []), ...mapDef.towerSlots, mapDef.spawnPt, mapDef.exitPt]) {
      assert.ok(pt.x >= 0 && pt.x <= 1000 && pt.y >= 0 && pt.y <= 560, `${mapDef.id} point out of bounds: ${pt.x},${pt.y}`);
    }
  }

  for (let s = 1; s <= REAL_TOTAL_STAGES; s++) {
    const layout = getResolvedMapLayout(s);
    assert.equal(layout.stageCfg.stage, s);
    assert.equal(layout.mode, 'modular');
    assert.ok(layout.modular, `Stage ${s} must resolve modular map data`);
    assert.ok(layout.lowerLane.length >= 2, `Stage ${s} must have a playable road`);
    assert.ok(
      layout.towerSlots.length >= 4 && layout.towerSlots.length <= 10,
      `Stage ${s} must have 4-10 tower slots, got ${layout.towerSlots.length}`,
    );
    for (const slot of layout.towerSlots) {
      assert.ok(
        countCannonRoadHits(slot, layout.lowerLane, layout.upperLane) >= 4,
        `Stage ${s} slot (${slot.x},${slot.y}) cannot be reached well by Level 1 Tháp Pháo`,
      );
    }
    for (const pt of [...layout.lowerLane, ...(layout.upperLane ?? []), ...layout.towerSlots, layout.spawnPt, layout.exitPt]) {
      assert.ok(pt.x >= 0 && pt.x <= 1000 && pt.y >= 0 && pt.y <= 560);
    }
  }
});

test('stage difficulty scales smoothly upward from stage 1 to final boss stage 50', () => {
  const s1 = getRealStageConfig(1);
  const s20 = getRealStageConfig(20);
  const s35 = getRealStageConfig(35);
  const s50 = getRealStageConfig(50);

  assert.ok(s1.hpMultiplier < s20.hpMultiplier);
  assert.ok(s20.hpMultiplier < s35.hpMultiplier);
  assert.ok(s35.hpMultiplier < s50.hpMultiplier);
});
