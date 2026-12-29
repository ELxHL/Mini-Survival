import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { PROP_CATALOG } from './assetManifest';
import { ALL_HERO_IDS } from './heroSystem';
import { HIRES_ENEMY_SIZE, HIRES_HERO_SIZE, renderHiResEnemy80, renderHiResHero96 } from './hiResPixelEntities';
import {
  HIRES_TOWER_SIZE,
  renderHiResTowerBase128,
  renderHiResTowerChar128,
  renderHiResTowerComposite128,
} from './hiResPixelTowers';
import {
  HIRES_PAD_H,
  HIRES_PAD_W,
  HIRES_TERRAIN_H,
  HIRES_TERRAIN_W,
  renderHiResPixelTerrain500x280,
  renderHiResProp72,
  renderHiResTowerPad96,
} from './hiResPixelWorld';
import { generateModularStageMap } from './modularMapGen';
import type { PixelEnemyKey } from './pixelSprites';
import { ALL_TOWER_IDS, RARITY_ORDER } from './towerData';

const ALL_PIXEL_ENEMY_KEYS: readonly PixelEnemyKey[] = [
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

interface MockCanvas {
  width: number;
  height: number;
  ops: number;
  lastCtx: Record<string, unknown>;
  getContext: (kind: string) => Record<string, unknown>;
  toDataURL: () => string;
}

function installMockDocument(): () => void {
  const prevDoc = (globalThis as { document?: unknown }).document;
  (globalThis as { document?: unknown }).document = {
    createElement(tag: string) {
      if (tag !== 'canvas') return {};
      const canvas: MockCanvas = {
        width: 0,
        height: 0,
        ops: 0,
        lastCtx: {},
        getContext() {
          const ctx = {
            fillStyle: '#000',
            imageSmoothingEnabled: true,
            fillRect() {
              canvas.ops++;
            },
          };
          canvas.lastCtx = ctx;
          return ctx;
        },
        toDataURL() {
          return `data:image/png;base64,HIRES_${canvas.width}x${canvas.height}_${canvas.ops}`;
        },
      };
      return canvas;
    },
  };
  return () => {
    if (prevDoc === undefined) {
      delete (globalThis as { document?: unknown }).document;
    } else {
      (globalThis as { document?: unknown }).document = prevDoc;
    }
  };
}

describe('Pure-Code High-Resolution Pixel Art Suite', () => {
  let restoreDoc: (() => void) | null = null;

  before(() => {
    restoreDoc = installMockDocument();
  });

  after(() => {
    restoreDoc?.();
  });

  it('renders all 15 distinct 128×128 towers (3 types × 5 rarities) with split base, defender, and composite', () => {
    for (const typeId of ALL_TOWER_IDS) {
      const fingerprints = new Set<number>();
      for (const rarity of RARITY_ORDER) {
        const base = renderHiResTowerBase128(typeId, rarity, 0) as unknown as MockCanvas;
        const charIdle = renderHiResTowerChar128(typeId, rarity, 'idle', 2) as unknown as MockCanvas;
        const charAtk = renderHiResTowerChar128(typeId, rarity, 'attack', 9) as unknown as MockCanvas;
        const full = renderHiResTowerComposite128(typeId, rarity, 9) as unknown as MockCanvas;

        assert.equal(base.width, HIRES_TOWER_SIZE);
        assert.equal(base.height, HIRES_TOWER_SIZE);
        assert.ok(base.ops > 40, `Expected rich pixel base for ${typeId}:${rarity}`);
        assert.ok(charIdle.ops > 15);
        assert.ok(charAtk.ops > 15);
        assert.ok(full.ops > 60);
        fingerprints.add(base.ops);
      }
      assert.ok(fingerprints.size >= 4, `Expected distinct pixel architectures across rarities for ${typeId}`);
    }
  });

  it('renders all 3 playable 96×96 heroes across idle/walk/attack/die animation frames and hit-flash', () => {
    for (const heroId of ALL_HERO_IDS) {
      for (const [state, sampleFrames] of [
        ['idle', [0, 5]],
        ['walk', [0, 7, 12]],
        ['attack', [0, 12, 24]],
        ['die', [0, 4]],
      ] as const) {
        for (const f of sampleFrames) {
          const c = renderHiResHero96(heroId, state, f, false) as unknown as MockCanvas;
          assert.equal(c.width, HIRES_HERO_SIZE);
          assert.equal(c.height, HIRES_HERO_SIZE);
          assert.ok(c.ops > 30, `Hero ${heroId} ${state}#${f} drew pixels`);
        }
      }
      const flash = renderHiResHero96(heroId, 'attack', 12, true) as unknown as MockCanvas;
      assert.ok(flash.ops > 30);
    }
  });

  it('renders all 10 distinct 80×80 enemies and Wyvern boss across walk/attack/die states', () => {
    for (const key of ALL_PIXEL_ENEMY_KEYS) {
      for (const state of ['idle', 'walk', 'attack', 'die'] as const) {
        const c = renderHiResEnemy80(key, state, 2, false) as unknown as MockCanvas;
        assert.equal(c.width, HIRES_ENEMY_SIZE);
        assert.equal(c.height, HIRES_ENEMY_SIZE);
        assert.ok(c.ops > 20, `Enemy ${key} ${state} rendered cleanly`);
      }
    }
  });

  it('renders all 30 scenery props at 72×72 (including 2-frame animations) and 96×64 cobblestone pad', () => {
    for (const item of PROP_CATALOG) {
      const c = renderHiResProp72(item.id, 0) as unknown as MockCanvas;
      assert.equal(c.width, 72);
      assert.equal(c.height, 72);
      assert.ok(c.ops > 15, `Prop ${item.id} rendered cleanly`);
    }
    const pad = renderHiResTowerPad96() as unknown as MockCanvas;
    assert.equal(pad.width, HIRES_PAD_W);
    assert.equal(pad.height, HIRES_PAD_H);
    assert.ok(pad.ops > 50);
  });

  it('renders crisp 500×280 pixel terrains across all 7 campaign biomes', () => {
    const biomeStages = [1, 4, 8, 12, 16, 22, 32]; // covers meadow, blossom, autumn, desert, swamp, snow, volcanic
    const seenBiomes = new Set<string>();
    for (const st of biomeStages) {
      const map = generateModularStageMap(st);
      seenBiomes.add(map.biome.id);
      const terrain = renderHiResPixelTerrain500x280(map) as unknown as MockCanvas;
      assert.equal(terrain.width, HIRES_TERRAIN_W);
      assert.equal(terrain.height, HIRES_TERRAIN_H);
      assert.ok(terrain.ops > 500, `Terrain for stage ${st} (${map.biome.id}) rendered densely`);
    }
    assert.equal(seenBiomes.size, 7);
  });
});
