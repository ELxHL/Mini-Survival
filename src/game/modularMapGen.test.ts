import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { GAME_ASSETS } from './assetManifest';
import {
  MOD_MAP_H,
  MOD_MAP_W,
  countCannonRoadHits,
  generateModularStageMap,
} from './modularMapGen';

test('all 10 seamless AI textures exist on disk and stay lightweight', () => {
  for (const [key, relUrl] of Object.entries(GAME_ASSETS.textures)) {
    const filePath = path.join(process.cwd(), 'public', relUrl.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(filePath), `Missing texture ${key}: ${filePath}`);
    const stat = fs.statSync(filePath);
    assert.ok(stat.size > 1000 && stat.size < 250_000, `Unexpected size for ${key}: ${stat.size}B`);
  }
});

test('every regular stage generates a genuinely unique, deterministic, in-bounds map with 4-10 Cannon-reachable slots', () => {
  const signatures = new Set<string>();
  const biomesSeen = new Set<string>();
  let totalBridges = 0;

  for (let s = 1; s <= 49; s++) {
    if (s === 20 || s === 35) continue;
    const m = generateModularStageMap(s);
    const repeat = generateModularStageMap(s);
    assert.deepEqual(m.towerSlots, repeat.towerSlots, `Stage ${s} must be deterministic`);

    // Confirm unique geometry fingerprint per stage
    const mid = m.lowerLane[Math.floor(m.lowerLane.length / 2)];
    const sig = `${m.biome.id}|${m.archetype}|${mid.x.toFixed(0)},${mid.y.toFixed(0)}|${m.towerSlots[0].x},${m.towerSlots[0].y}|${m.towerSlots[1].x},${m.towerSlots[1].y}`;
    assert.ok(!signatures.has(sig), `Duplicate map signature found on stage ${s}: ${sig}`);
    signatures.add(sig);
    biomesSeen.add(m.biome.id);
    totalBridges += m.bridges.length;

    // Bounds, Cannon-reach, & tower separation sanity
    assert.ok(m.towerSlots.length >= 4 && m.towerSlots.length <= 10, `Stage ${s} must have 4-10 tower slots, got ${m.towerSlots.length}`);
    for (const slot of m.towerSlots) {
      assert.ok(
        countCannonRoadHits(slot, m.lowerLane, m.upperLane) >= 4,
        `Stage ${s} slot (${slot.x},${slot.y}) is too far from road for Level 1 Tháp Pháo`,
      );
    }
    for (const pt of [...m.lowerLane, ...(m.upperLane ?? []), ...m.towerSlots, m.spawnPt, m.exitPt]) {
      assert.ok(pt.x >= 0 && pt.x <= MOD_MAP_W && pt.y >= 0 && pt.y <= MOD_MAP_H, `Stage ${s} out of bounds`);
    }
    for (let i = 0; i < m.towerSlots.length; i++) {
      for (let j = i + 1; j < m.towerSlots.length; j++) {
        const d = Math.hypot(
          m.towerSlots[i].x - m.towerSlots[j].x,
          m.towerSlots[i].y - m.towerSlots[j].y,
        );
        assert.ok(d >= 62, `Stage ${s} towers too close: ${d.toFixed(1)}px`);
      }
    }
  }

  assert.equal(signatures.size, 47, 'All 47 regular stages must have unique maps');
  assert.ok(biomesSeen.size >= 6, `Expected rich biome variety, saw ${biomesSeen.size}`);
  assert.ok(totalBridges >= 20, `Expected auto-placed bridges across stages, saw ${totalBridges}`);
});
