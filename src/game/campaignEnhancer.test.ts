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

test('all 50 enhanced stages follow the exact 3-zone order (1-16 Đồng Xanh, 17-34 Thung Lũng Sông, 35-50 Cao Nguyên Pháo Đài)', () => {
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

  // Strict 3-zone biome & feature cohesion
  for (const st of stages) {
    if (st.stage <= 16) {
      assert.ok(
        st.biomeId === 'meadow' || st.biomeId === 'blossom',
        `Stage ${st.stage} (Đồng Xanh) should stay in meadow/blossom, got ${st.biomeId}`,
      );
    } else if (st.stage <= 34) {
      assert.ok(
        st.biomeId === 'swamp' || st.biomeId === 'autumn' || st.biomeId === 'meadow' || st.biomeId === 'blossom',
        `Stage ${st.stage} (Thung Lũng Sông) should stay in valley biomes, got ${st.biomeId}`,
      );
      assert.ok(st.streamCtrl.length >= 2, `Stage ${st.stage} (Thung Lũng Sông) must always have a river`);
    } else {
      assert.ok(
        st.biomeId === 'volcanic' || st.biomeId === 'snow' || st.biomeId === 'desert',
        `Stage ${st.stage} (Cao Nguyên Pháo Đài) should stay in highland fortress biomes, got ${st.biomeId}`,
      );
      assert.equal(st.roadKind, 'stone', `Stage ${st.stage} (Cao Nguyên Pháo Đài) must use stone fortress roads`);
    }
  }

  // Ensure every stage has a distinct geometry signature (road + stream + biome)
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
        assert.ok(
          Math.hypot(p.x - slot.x, p.y - slot.y) >= 76,
          `Stage ${s} prop ${p.id} overlaps tower pad center (${slot.x},${slot.y})`,
        );
      }

      // Check real rendered bounding box stays strictly inside 1000x560 canvas
      const mp = mod.props.find((item) => item.id === p.id && item.x === Math.round(p.x) && item.y === Math.round(p.y));
      assert.ok(mp, `Stage ${s} prop ${p.id} missing from ModularMapData`);
      const drawSize = Math.max(mp.w, mp.h) * 1.12;
      const halfDraw = drawSize * 0.5;
      const topY = mp.isGroundDetail ? mp.y - drawSize * 0.56 : mp.y - drawSize + 8;
      const botY = mp.isGroundDetail ? mp.y + drawSize * 0.44 : mp.y + 10;
      assert.ok(
        mp.x - halfDraw >= 0 && mp.x + halfDraw <= 1000 && topY >= 0 && botY <= 560,
        `Stage ${s} prop ${p.id} clips past canvas edge`,
      );
    }

    // Strict zero prop-on-prop overlap across all 50 stages
    for (let i = 0; i < mod.props.length; i++) {
      for (let j = i + 1; j < mod.props.length; j++) {
        const a = mod.props[i];
        const b = mod.props[j];
        const minDist = (a.w + b.w) * 0.42;
        assert.ok(
          Math.hypot(a.x - b.x, a.y - b.y) >= minDist,
          `Stage ${s} props ${a.id} and ${b.id} overlap (${Math.round(Math.hypot(a.x - b.x, a.y - b.y))} < ${Math.round(minDist)})`,
        );
      }
    }

    // Đồng Xanh (1..16, including Stage 6 blossom) uses warm dirt village trails
    if (s <= 16) {
      assert.equal(st.roadKind, 'dirt', `Stage ${s} (Đồng Xanh) should use dirt village trail`);
    }
    if (st.biomeId === 'blossom') {
      assert.ok(
        st.props.every((p) => p.id !== 'crystalCluster' && p.id !== 'treeOak'),
        `Stage ${s} blossom biome should stay pure without clashing crystals or green oaks`,
      );
    }
  }

  for (const id of newPropIds) {
    assert.ok(usedProps.has(id), `New prop ${id} must actively appear in the 50-stage campaign`);
  }
});
