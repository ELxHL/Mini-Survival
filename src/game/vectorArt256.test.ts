import test from 'node:test';
import assert from 'node:assert/strict';
import { renderVectorEnemy256 } from './vectorEnemies256';
import { renderVectorHero256 } from './vectorHeroes256';
import { renderVectorProp256, renderVectorTowerPad256 } from './vectorProps256';
import {
  VECTOR_TOWER_FOOT_Y,
  VECTOR_TOWER_SIZE,
  renderVectorTowerBase256,
  renderVectorTowerChar256,
  renderVectorTowerComposite256,
} from './vectorTowers256';
import {
  SUN_FALCON_NATIVE_SIZE,
  renderSunFalconConceptSheet,
  renderSunFalconTowerBase,
  renderSunFalconTowerChar,
  renderSunFalconTowerComposite,
} from './legendarySunFalconTower';
import {
  ARCHER_LINEUP_H,
  ARCHER_LINEUP_TIERS,
  ARCHER_LINEUP_W,
  renderArcherLineupPixelCanvas,
} from './archerLineupPixel';
import type { PixelEnemyKey } from './pixelSprites';
import type { HeroId } from './heroSystem';
import type { TowerRarityId, TowerTypeId } from './towerData';
import { PROP_CATALOG } from './assetManifest';

interface MockCanvas {
  width: number;
  height: number;
  ops: string[];
  getContext: () => Record<string, unknown>;
}

function installMockCanvasDocument(): void {
  const prev = (globalThis as Record<string, unknown>).document;
  (globalThis as Record<string, unknown>)._prevVecDoc = prev;
  (globalThis as Record<string, unknown>).document = {
    createElement(): MockCanvas {
      const ops: string[] = [];
      const noopGrad = { addColorStop() {} };
      const ctx: Record<string, unknown> = {
        imageSmoothingEnabled: true,
        imageSmoothingQuality: 'high',
        lineJoin: 'round',
        lineCap: 'round',
        fillStyle: '',
        strokeStyle: '',
        lineWidth: 1,
        globalAlpha: 1,
        globalCompositeOperation: 'source-over',
        createLinearGradient: () => noopGrad,
        createRadialGradient: () => noopGrad,
        beginPath: () => ops.push('B'),
        closePath: () => ops.push('C'),
        moveTo: (x: number, y: number) => ops.push(`M:${Math.round(x)},${Math.round(y)}`),
        lineTo: (x: number, y: number) => ops.push(`L:${Math.round(x)},${Math.round(y)}`),
        quadraticCurveTo: (cx: number, cy: number, x: number, y: number) =>
          ops.push(`Q:${Math.round(cx)},${Math.round(cy)},${Math.round(x)},${Math.round(y)}`),
        bezierCurveTo: (x1: number, y1: number, x2: number, y2: number, x: number, y: number) =>
          ops.push(`BZ:${Math.round(x1)},${Math.round(y1)},${Math.round(x2)},${Math.round(y2)},${Math.round(x)},${Math.round(y)}`),
        arc: (x: number, y: number, r: number) => ops.push(`A:${Math.round(x)},${Math.round(y)},${Math.round(r)}`),
        ellipse: (x: number, y: number, rx: number, ry: number) =>
          ops.push(`E:${Math.round(x)},${Math.round(y)},${Math.round(rx)},${Math.round(ry)}`),
        fillRect: () => ops.push('FR'),
        fill: () => ops.push('F'),
        stroke: () => ops.push('S'),
        clip: () => ops.push('CL'),
        save: () => ops.push('SV'),
        restore: () => ops.push('RS'),
        translate: () => ops.push('TR'),
        rotate: () => ops.push('RT'),
        scale: () => ops.push('SC'),
        setLineDash: () => {},
        drawImage: () => ops.push('DI'),
      };
      return { width: 0, height: 0, ops, getContext: () => ctx };
    },
  };
}

function restoreDocument(): void {
  const prev = (globalThis as Record<string, unknown>)._prevVecDoc;
  if (prev === undefined) delete (globalThis as Record<string, unknown>).document;
  else (globalThis as Record<string, unknown>).document = prev;
  delete (globalThis as Record<string, unknown>)._prevVecDoc;
}

const TOWER_TYPES: readonly TowerTypeId[] = ['archer', 'cannon', 'mage'];
const RARITIES: readonly TowerRarityId[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
const HERO_IDS: readonly HeroId[] = ['knight', 'ranger', 'frost_mage'];
const ENEMY_KEYS: readonly PixelEnemyKey[] = [
  'coral', 'amber', 'boar', 'shaman', 'lizard', 'teal', 'troll', 'knight', 'violet', 'wyvern',
];

test('vector towers export 256x256 smooth dimensions and 15 distinct architectural silhouettes', () => {
  assert.equal(VECTOR_TOWER_SIZE, 256);
  assert.equal(VECTOR_TOWER_FOOT_Y, 236);
  installMockCanvasDocument();
  try {
    for (const tid of TOWER_TYPES) {
      const sigs = new Set<string>();
      for (const r of RARITIES) {
        const b = renderVectorTowerBase256(tid, r, 0) as unknown as MockCanvas;
        assert.equal(b.width, 256);
        assert.equal(b.height, 256);
        assert.ok(b.ops.length > 20, `${tid}/${r} base must have rich vector paths`);
        sigs.add(b.ops.join('|'));

        const cIdle = renderVectorTowerChar256(tid, r, 'idle', 0) as unknown as MockCanvas;
        const cAtk = renderVectorTowerChar256(tid, r, 'attack', 9) as unknown as MockCanvas;
        assert.ok(cIdle.ops.length > 10);
        assert.ok(cAtk.ops.length > 10);

        const comp = renderVectorTowerComposite256(tid, r, 0) as unknown as MockCanvas;
        assert.equal(comp.width, 256);
      }
      assert.equal(sigs.size, 5, `${tid} must have 5 distinct vector silhouettes across rarities`);
    }
  } finally {
    restoreDocument();
  }
});

test('vector heroes, enemies, tower pad, and all props render cleanly at 256x256', () => {
  installMockCanvasDocument();
  try {
    for (const hid of HERO_IDS) {
      assert.ok((renderVectorHero256(hid, 'idle', 0) as unknown as MockCanvas).ops.length > 20);
      assert.ok((renderVectorHero256(hid, 'walk', 4) as unknown as MockCanvas).ops.length > 20);
      assert.ok((renderVectorHero256(hid, 'attack', 15) as unknown as MockCanvas).ops.length > 20);
      assert.ok((renderVectorHero256(hid, 'die', 2) as unknown as MockCanvas).ops.length > 15);
    }
    for (const ek of ENEMY_KEYS) {
      assert.ok((renderVectorEnemy256(ek, 'walk', 3) as unknown as MockCanvas).ops.length > 15);
      assert.ok((renderVectorEnemy256(ek, 'die', 2) as unknown as MockCanvas).ops.length > 10);
    }
    assert.ok((renderVectorTowerPad256() as unknown as MockCanvas).ops.length > 10);
    for (const item of PROP_CATALOG) {
      assert.ok((renderVectorProp256(item.id, 0) as unknown as MockCanvas).ops.length > 5);
    }
  } finally {
    restoreDocument();
  }
});

test('hand-drawn Legendary Elven Sun-Falcon Archer Tower renders 512px studio sheet and 256px idle/attack layers', () => {
  assert.equal(SUN_FALCON_NATIVE_SIZE, 512);
  installMockCanvasDocument();
  try {
    const base = renderSunFalconTowerBase(256, 0, 'idle') as unknown as MockCanvas;
    const charIdle = renderSunFalconTowerChar(256, 'idle', 0) as unknown as MockCanvas;
    const charAtk = renderSunFalconTowerChar(256, 'attack', 7) as unknown as MockCanvas;
    const comp = renderSunFalconTowerComposite(512, 'attack', 7) as unknown as MockCanvas;

    assert.equal(base.width, 256);
    assert.equal(charIdle.width, 256);
    assert.equal(charAtk.width, 256);
    assert.equal(comp.width, 512);
    assert.ok(comp.ops.length > 150, 'Full Sun-Falcon tower must contain rich layered paths');

    const sheet = document.createElement('canvas') as unknown as HTMLCanvasElement & MockCanvas;
    sheet.width = 720;
    sheet.height = 720;
    renderSunFalconConceptSheet(sheet, 7, 'attack');
    assert.ok(sheet.ops.includes('FR') && sheet.ops.includes('DI'));
  } finally {
    restoreDocument();
  }
});

test('pixel-art 5-tier Archer Tower lineup renders integer pixels with all 5 exact rarity labels', () => {
  assert.deepEqual(
    ARCHER_LINEUP_TIERS.map((t) => t.label),
    [
      'COMMON / PHỔ BIẾN',
      'UNCOMMON / THÔNG THƯỜNG',
      'RARE / HIẾM',
      'EPIC / SỬ THI',
      'LEGENDARY / HUYỀN THOẠI',
    ],
  );
  installMockCanvasDocument();
  try {
    const c = renderArcherLineupPixelCanvas(2) as unknown as MockCanvas;
    assert.equal(c.width, ARCHER_LINEUP_W * 2);
    assert.equal(c.height, ARCHER_LINEUP_H * 2);
    assert.ok(c.ops.every((op) => op === 'FR'), 'Lineup must strictly emit discrete fillRect pixels only');
  } finally {
    restoreDocument();
  }
});
