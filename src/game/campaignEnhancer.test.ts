import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { GAME_ASSETS, PROP_CATALOG } from './assetManifest';
import {
  getAllEnhancedCampaignStages,
  getEnhancedCampaignStage,
} from './campaignEnhancer';
import { buildModularDataFromCustom } from './customStageStore';

test('all 30 prop assets in PROP_CATALOG exist on disk as non-empty WebP files', () => {
  assert.equal(PROP_CATALOG.length, 30);
  for (const item of PROP_CATALOG) {
    const rel = GAME_ASSETS.props[item.id].replace(/^\.\//, '');
    const full = path.join(process.cwd(), 'public', rel);
    assert.ok(fs.existsSync(full), `Missing prop image on disk: ${full}`);
    assert.ok(fs.statSync(full).size > 2000, `Prop image unexpectedly small: ${full}`);
  }
});

test('all 50 enhanced stages have unique variety, zero adjacent same biomes, and matched Boss biomes', () => {
  const stages = getAllEnhancedCampaignStages();
  assert.equal(stages.length, 50);

  // Boss stages match their narrative themes
  assert.equal(getEnhancedCampaignStage(20).biomeId, 'swamp');
  assert.equal(getEnhancedCampaignStage(35).biomeId, 'volcanic');
  assert.equal(getEnhancedCampaignStage(35).streamKind, 'lava');
  assert.equal(getEnhancedCampaignStage(50).biomeId, 'volcanic');
  assert.equal(getEnhancedCampaignStage(50).streamKind, 'lava');
  assert.ok(getEnhancedCampaignStage(20).upperCtrl.length >= 2, 'Boss 20 should have dual lanes');
  assert.ok(getEnhancedCampaignStage(50).upperCtrl.length >= 2, 'Boss 50 should have grand dual lanes');

  // Zero adjacent identical biomes across the whole 50-stage campaign
  for (let i = 1; i < stages.length; i++) {
    assert.notEqual(
      stages[i].biomeId,
      stages[i - 1].biomeId,
      `Stage ${stages[i].stage} repeats biome ${stages[i].biomeId} of stage ${stages[i - 1].stage}`,
    );
  }

  // Ensure every stage has a distinct geometry signature (road + slots + stream)
  const signatures = new Set(
    stages.map((st) =>
      JSON.stringify({
        l: st.lowerCtrl.map((p) => [Math.round(p.x / 10), Math.round(p.y / 10)]),
        u: st.upperCtrl.length,
        s: st.streamCtrl.length > 0 ? Math.round(st.streamCtrl[0].x / 20) : -1,
        b: st.biomeId,
      }),
    ),
  );
  assert.equal(signatures.size, 50, 'All 50 stages must have distinct map silhouettes');
});

test('all 50 stages are richly populated with non-overlapping props including all 6 new sprites', () => {
  const usedProps = new Set<string>();
  const newPropIds = [
    'cactusSaguaro',
    'snowPine',
    'crystalCluster',
    'lavaRock',
    'swampWillow',
    'logStump',
  ] as const;

  // Boss stages must each have distinct bespoke road layouts
  const b20 = JSON.stringify(getEnhancedCampaignStage(20).lowerCtrl);
  const b35 = JSON.stringify(getEnhancedCampaignStage(35).lowerCtrl);
  const b50 = JSON.stringify(getEnhancedCampaignStage(50).lowerCtrl);
  assert.notEqual(b20, b35, 'Boss 20 and Boss 35 must have distinct road silhouettes');
  assert.notEqual(b35, b50, 'Boss 35 and Boss 50 must have distinct road silhouettes');
  assert.notEqual(b20, b50, 'Boss 20 and Boss 50 must have distinct road silhouettes');

  for (let s = 1; s <= 50; s++) {
    const st = getEnhancedCampaignStage(s);
    const mod = buildModularDataFromCustom(st);

    assert.ok(
      st.props.length >= 16,
      `Stage ${s} (${st.biomeId}) feels sparse with only ${st.props.length} props`,
    );

    for (const p of st.props) {
      usedProps.add(p.id);
      assert.ok(p.x >= 20 && p.x <= 980 && p.y >= 40 && p.y <= 520, `Stage ${s} prop ${p.id} out of bounds: ${p.x},${p.y}`);
      assert.ok(
        Math.hypot(p.x - mod.spawnPt.x, p.y - mod.spawnPt.y) >= 70,
        `Stage ${s} prop ${p.id} too close to spawn`,
      );
      assert.ok(
        Math.hypot(p.x - mod.exitPt.x, p.y - mod.exitPt.y) >= 76,
        `Stage ${s} prop ${p.id} too close to goal flag`,
      );
      for (const slot of mod.towerSlots) {
        assert.ok(
          Math.hypot(p.x - slot.x, p.y - (slot.y + 24)) >= 84,
          `Stage ${s} prop ${p.id} crowds tower slot (${slot.x},${slot.y})`,
        );
      }
    }
  }

  for (const id of newPropIds) {
    assert.ok(usedProps.has(id), `New prop ${id} must actively appear in the 50-stage campaign`);
  }
});
