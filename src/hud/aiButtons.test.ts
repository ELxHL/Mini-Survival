import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('all external WebP game assets exist and stay lightweight (no multi-MB bloat)', () => {
  const expectedFiles = [
    'public/assets/game/bg/lobby-winter.webp',
    'public/assets/game/bg/zone-1.webp',
    'public/assets/game/bg/zone-2.webp',
    'public/assets/game/bg/zone-3.webp',
    'public/assets/game/bg/arena-meadow.webp',
    'public/assets/game/bg/arena-autumn.webp',
    'public/assets/game/bg/arena-valley.webp',
    'public/assets/game/bg/arena-ruins.webp',
    'public/assets/game/bg/arena-highland.webp',
    'public/assets/game/bg/arena-sunset.webp',
    'public/assets/game/bg/arena-bamboo.webp',
    'public/assets/game/bg/arena-coast.webp',
    'public/assets/game/bg/arena-canyon.webp',
    'public/assets/game/bg/arena-blossom.webp',
    'public/assets/game/hud/btn-play.webp',
    'public/assets/game/hud/btn-team.webp',
    'public/assets/game/hud/btn-upgrade.webp',
    'public/assets/game/hud/btn-summon.webp',
    'public/assets/game/hud/btn-shop.webp',
    'public/assets/game/hud/btn-quest.webp',
    'public/assets/game/ui/plate-navy.webp',
    'public/assets/game/ui/plate-green.webp',
    'public/assets/game/ui/plate-red.webp',
    'public/assets/game/arena/tower-pad.webp',
    'public/assets/game/arena/spawn-gate.webp',
    'public/assets/game/arena/castle-base.webp',
    'public/assets/game/arena/road-texture.webp',
    'public/assets/game/towers/tower-archer.webp',
    'public/assets/game/towers/tower-cannon.webp',
    'public/assets/game/towers/tower-mage.webp',
    'public/assets/game/defenders/defender-archer.webp',
    'public/assets/game/defenders/defender-gunner.webp',
    'public/assets/game/defenders/defender-cannon.webp',
    'public/assets/game/defenders/defender-mage.webp',
    'public/assets/game/props/tree-oak.webp',
    'public/assets/game/props/tree-blossom.webp',
    'public/assets/game/props/tree-pine.webp',
    'public/assets/game/props/prop-rock.webp',
    'public/assets/game/props/prop-fence.webp',
    'public/assets/game/props/prop-ruin.webp',
    'public/assets/game/props/bush-daisy.webp',
    'public/assets/game/props/flowers-tuft.webp',
    'public/assets/game/props/shrub-stones.webp',
    'public/assets/game/props/cottage-hut.webp',
    'public/assets/game/props/signpost-logs.webp',
    'public/assets/game/props/ferns-reeds.webp',
    'public/assets/game/props/windmill.webp',
    'public/assets/game/props/wishing-well.webp',
    'public/assets/game/props/haystack.webp',
    'public/assets/game/props/pumpkin-patch.webp',
    'public/assets/game/props/mushrooms.webp',
    'public/assets/game/props/stone-bench.webp',
    'public/assets/game/props/scout-tent.webp',
    'public/assets/game/props/campfire.webp',
    'public/assets/game/props/lantern-post.webp',
    'public/assets/game/props/lily-pond.webp',
    'public/assets/game/props/autumn-tree.webp',
    'public/assets/game/props/obelisk.webp',
  ];

  for (const rel of expectedFiles) {
    assert.equal(fs.existsSync(path.join(rel)), true, `Missing optimized WebP asset ${rel}`);
    const stat = fs.statSync(rel);
    assert.ok(stat.size > 1_000, `Asset ${rel} looks empty (${stat.size} bytes)`);
    assert.ok(stat.size < 220_000, `Asset ${rel} exceeds compact budget (${stat.size} bytes)`);
  }
});

test('aiButtons module excludes profile names, currencies, and base64 imports', () => {
  const src = fs.readFileSync('src/hud/aiButtons.ts', 'utf8');
  assert.doesNotMatch(src, /Cao Sơn/i);
  assert.doesNotMatch(src, /gold|coin|diamond|gem|energy|currency/i);
  assert.doesNotMatch(src, /data:image|\.png/i);
});
