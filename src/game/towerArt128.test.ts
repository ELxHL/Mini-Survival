import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TOWER_ART_FOOT_Y,
  TOWER_ART_SIZE,
  renderTowerBase128,
  renderTowerChar128,
  renderTowerComposite128,
} from './towerArt128';
import type { TowerRarityId, TowerTypeId } from './towerData';

interface MockCanvas {
  width: number;
  height: number;
  ops: string[];
  getContext: (kind: string) => Record<string, unknown>;
}

function installMockDocument(): void {
  const prevDoc = (globalThis as Record<string, unknown>).document;
  (globalThis as Record<string, unknown>)._prevDoc = prevDoc;
  (globalThis as Record<string, unknown>).document = {
    createElement(tag: string): MockCanvas {
      assert.equal(tag, 'canvas');
      const ops: string[] = [];
      let fillStyle = '';
      let strokeStyle = '';
      let lineWidth = 1;
      const ctx: Record<string, unknown> = {
        imageSmoothingEnabled: true,
        lineJoin: 'miter',
        get fillStyle() {
          return fillStyle;
        },
        set fillStyle(v: string) {
          fillStyle = v;
        },
        get strokeStyle() {
          return strokeStyle;
        },
        set strokeStyle(v: string) {
          strokeStyle = v;
        },
        get lineWidth() {
          return lineWidth;
        },
        set lineWidth(v: number) {
          lineWidth = v;
        },
        fillRect(x: number, y: number, w: number, h: number) {
          ops.push(`R:${x},${y},${w},${h},${fillStyle}`);
        },
        beginPath() {
          ops.push('B');
        },
        closePath() {
          ops.push('C');
        },
        moveTo(x: number, y: number) {
          ops.push(`M:${Math.round(x)},${Math.round(y)}`);
        },
        lineTo(x: number, y: number) {
          ops.push(`L:${Math.round(x)},${Math.round(y)}`);
        },
        arc(x: number, y: number, r: number) {
          ops.push(`A:${Math.round(x)},${Math.round(y)},${Math.round(r)}`);
        },
        ellipse(x: number, y: number, rx: number, ry: number) {
          ops.push(`E:${Math.round(x)},${Math.round(y)},${Math.round(rx)},${Math.round(ry)}`);
        },
        fill() {
          ops.push(`F:${fillStyle}`);
        },
        stroke() {
          ops.push(`S:${strokeStyle}:${lineWidth}`);
        },
        save() {
          ops.push('SV');
        },
        restore() {
          ops.push('RS');
        },
        translate(x: number, y: number) {
          ops.push(`TR:${Math.round(x)},${Math.round(y)}`);
        },
        rotate(a: number) {
          ops.push(`RT:${a.toFixed(2)}`);
        },
        drawImage(src: MockCanvas) {
          ops.push(`DI:${src?.ops?.length ?? 0}`);
        },
      };
      const canvas: MockCanvas = {
        width: 0,
        height: 0,
        ops,
        getContext: () => ctx,
      };
      return canvas;
    },
  };
}

function restoreDocument(): void {
  const prevDoc = (globalThis as Record<string, unknown>)._prevDoc;
  if (prevDoc === undefined) delete (globalThis as Record<string, unknown>).document;
  else (globalThis as Record<string, unknown>).document = prevDoc;
  delete (globalThis as Record<string, unknown>)._prevDoc;
}

const TYPES: readonly TowerTypeId[] = ['archer', 'cannon', 'mage'];
const RARITIES: readonly TowerRarityId[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

test('towerArt128 exports native 128x128 dimensions and consistent ground foot row', () => {
  assert.equal(TOWER_ART_SIZE, 128);
  assert.equal(TOWER_ART_FOOT_Y, 118);
});

test('all 15 (type x rarity) towers render native 128x128 distinct silhouettes across rarities', () => {
  installMockDocument();
  try {
    for (const typeId of TYPES) {
      const geometrySignatures = new Set<string>();
      for (const rarity of RARITIES) {
        const base = renderTowerBase128(typeId, rarity, 0) as unknown as MockCanvas;
        assert.equal(base.width, 128);
        assert.equal(base.height, 128);
        assert.ok(base.ops.length > 25, `${typeId}/${rarity} base should have rich geometry`);

        // Compare color-stripped geometry signatures so recolors alone cannot pass!
        const geomOnly = base.ops
          .filter((op) => !op.startsWith('F:'))
          .map((op) => (op.startsWith('R:') ? op.split(',').slice(0, 4).join(',') : op.startsWith('S:') ? 'S' : op))
          .join('|');
        geometrySignatures.add(geomOnly);

        const charIdle = renderTowerChar128(typeId, rarity, 'idle', 0) as unknown as MockCanvas;
        const charAtk = renderTowerChar128(typeId, rarity, 'attack', 9) as unknown as MockCanvas;
        assert.equal(charIdle.width, 128);
        assert.equal(charAtk.width, 128);
        assert.ok(charIdle.ops.length > 10);
        assert.ok(charAtk.ops.length > 10);

        const comp = renderTowerComposite128(typeId, rarity, 0) as unknown as MockCanvas;
        assert.equal(comp.width, 128);
        assert.equal(comp.height, 128);
      }
      assert.equal(
        geometrySignatures.size,
        5,
        `${typeId} must have 5 genuinely distinct architectural silhouettes across rarities`,
      );
    }
  } finally {
    restoreDocument();
  }
});

test('all 4 ambient base frames and 15 character frames execute cleanly', () => {
  installMockDocument();
  try {
    for (const typeId of TYPES) {
      for (const rarity of RARITIES) {
        for (let b = 0; b < 4; b++) {
          const c = renderTowerBase128(typeId, rarity, b) as unknown as MockCanvas;
          assert.ok(c.ops.length > 20);
        }
        for (let f = 0; f < 15; f++) {
          const ci = renderTowerChar128(typeId, rarity, 'idle', f) as unknown as MockCanvas;
          const ca = renderTowerChar128(typeId, rarity, 'attack', f) as unknown as MockCanvas;
          assert.ok(ci.ops.length > 8);
          assert.ok(ca.ops.length > 8);
        }
      }
    }
  } finally {
    restoreDocument();
  }
});
