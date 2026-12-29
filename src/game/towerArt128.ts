/**
 * High-Craft Native 128×128 Procedural Pixel-Art Tower Architecture Engine.
 *
 * Every tower (archer, cannon, mage) × every rarity tier (common, uncommon,
 * rare, epic, legendary) has a genuinely DISTINCT architectural silhouette,
 * materials, roofline, banners, lighting, runes, and animated ambience —
 * NOT a simple palette recolor!
 *
 * Split-layer design guarantees the tower structure NEVER mirrors backwards
 * when the defender flips left/right to aim at enemies:
 *   - `base`: 4 ambient animation frames (flags, flames, runes, astrolabe, crystals)
 *   - `char`: 15 idle/attack frames (defender, weapon, recoil, muzzle/cast flash)
 *
 * Crisp pixel discipline:
 *   - Native 128×128 HTMLCanvasElement with `imageSmoothingEnabled = false`
 *   - Consistent footing row `y = 118` centered at `x = 64`
 *   - Warm dark ink outlines (`#1e1410`), multi-step cel shading, zero blur
 */

import type { SpriteAnimState } from './pixelSprites';
import type { TowerRarityId, TowerTypeId } from './towerData';

export const TOWER_ART_SIZE = 128;
export const TOWER_ART_FOOT_Y = 118;

const INK = '#1e1410';

function makeCanvas128(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = TOWER_ART_SIZE;
  c.height = TOWER_ART_SIZE;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
}

function outlineBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  hi?: string,
  sh?: string,
  border = 2,
) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);
  px(ctx, rx, ry, rw, rh, INK);
  px(ctx, rx + border, ry + border, rw - border * 2, rh - border * 2, fill);
  if (hi) {
    px(ctx, rx + border, ry + border, rw - border * 2, 3, hi);
    px(ctx, rx + border, ry + border, 3, rh - border * 2, hi);
  }
  if (sh) {
    px(ctx, rx + border, ry + rh - border - 4, rw - border * 2, 4, sh);
    px(ctx, rx + rw - border - 4, ry + border, 4, rh - border * 2, sh);
  }
}

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  pts: ReadonlyArray<readonly [number, number]>,
  fill: string,
  stroke = INK,
  lineWidth = 2,
) {
  ctx.beginPath();
  ctx.moveTo(Math.round(pts[0][0]), Math.round(pts[0][1]));
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(Math.round(pts[i][0]), Math.round(pts[i][1]));
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (lineWidth > 0) {
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = stroke;
    ctx.lineJoin = 'miter';
    ctx.stroke();
  }
}

function drawCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  fill: string,
  stroke?: string,
  strokeW = 2,
) {
  ctx.beginPath();
  ctx.arc(Math.round(cx), Math.round(cy), Math.max(1, r), 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.lineWidth = strokeW;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

function drawBrickRows(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  mortarColor: string,
  hiColor: string,
  rowH = 8,
  brickW = 14,
) {
  let row = 0;
  for (let yy = y + rowH; yy < y + h - 3; yy += rowH) {
    px(ctx, x, yy, w, 2, mortarColor);
    const offset = row % 2 === 0 ? 0 : Math.floor(brickW / 2);
    for (let xx = x + offset; xx < x + w - 2; xx += brickW) {
      px(ctx, xx, yy - rowH + 2, 2, rowH - 2, mortarColor);
      px(ctx, xx + 2, yy - rowH + 2, 3, 2, hiColor);
    }
    row++;
  }
}

function drawBanner(
  ctx: CanvasRenderingContext2D,
  poleX: number,
  topY: number,
  poleH: number,
  color: string,
  hiColor: string,
  trimColor: string,
  frameIdx: number,
  dir: 1 | -1 = 1,
  width = 22,
  height = 14,
) {
  px(ctx, poleX - 1, topY, 4, poleH, INK);
  px(ctx, poleX, topY + 1, 2, poleH - 2, '#9c7848');
  px(ctx, poleX - 2, topY - 4, 6, 5, INK);
  px(ctx, poleX - 1, topY - 3, 4, 3, trimColor);

  const wave = [0, 2, 0, -2][frameIdx % 4];
  const bx = dir === 1 ? poleX + 3 : poleX - 1;
  const ex = bx + dir * width;
  const midY = topY + 2 + height / 2;

  drawPolygon(
    ctx,
    [
      [bx, topY + 1],
      [ex, topY + 2 + wave],
      [ex - dir * 5, midY + wave],
      [ex, topY + height + wave],
      [bx, topY + height + 1],
    ],
    color,
    INK,
    2,
  );
  px(ctx, dir === 1 ? bx + 2 : ex + 2, topY + 3, width - 8, 3, hiColor);
  px(ctx, dir === 1 ? bx + 2 : ex + 6, midY - 1 + Math.round(wave * 0.4), width - 11, 2, trimColor);
}

function drawFlame(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  size: number,
  outer: string,
  mid: string,
  core: string,
  frameIdx: number,
) {
  const f = [0, 2, -1, 1][frameIdx % 4];
  drawPolygon(
    ctx,
    [
      [cx - size, baseY],
      [cx - size * 0.6, baseY - size * 1.1],
      [cx + f, baseY - size * 2.1 - (frameIdx % 2) * 2],
      [cx + size * 0.6, baseY - size * 1.1],
      [cx + size, baseY],
    ],
    outer,
    INK,
    1.5,
  );
  drawPolygon(
    ctx,
    [
      [cx - size * 0.55, baseY - 1],
      [cx + f * 0.5, baseY - size * 1.4],
      [cx + size * 0.55, baseY - 1],
    ],
    mid,
    mid,
    0,
  );
  px(ctx, cx - 2, baseY - 4, 4, 3, core);
}

function drawBrazier(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  outer: string,
  mid: string,
  core: string,
  frameIdx: number,
) {
  outlineBox(ctx, cx - 6, y, 12, 6, '#594a42', '#8f7b6e', '#2e241f', 1.5);
  px(ctx, cx - 3, y + 6, 6, 4, '#2d2521');
  drawFlame(ctx, cx, y, 5, outer, mid, core, frameIdx);
}

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
  hi: string,
  core?: string,
) {
  drawPolygon(
    ctx,
    [
      [cx, cy - ry],
      [cx + rx, cy],
      [cx, cy + ry],
      [cx - rx, cy],
    ],
    color,
    INK,
    2,
  );
  drawPolygon(
    ctx,
    [
      [cx, cy - ry + 2],
      [cx + rx * 0.35, cy - 1],
      [cx - rx * 0.55, cy],
    ],
    hi,
    hi,
    0,
  );
  if (core) {
    px(ctx, cx - 2, cy - 2, 4, 4, core);
  }
}

function drawGroundShadow(ctx: CanvasRenderingContext2D, rx: number, ry: number, y = TOWER_ART_FOOT_Y) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 14, 10, 0.35)';
  ctx.beginPath();
  ctx.ellipse(64, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlinth(
  ctx: CanvasRenderingContext2D,
  width: number,
  y: number,
  h: number,
  fill: string,
  hi: string,
  sh: string,
  trim?: string,
) {
  const x = Math.round(64 - width / 2);
  outlineBox(ctx, x, y, width, h, fill, hi, sh, 2);
  if (trim) {
    px(ctx, x + 2, y + 2, width - 4, 3, trim);
  }
}

function drawRivets(ctx: CanvasRenderingContext2D, pts: ReadonlyArray<readonly [number, number]>, col = '#ffe082') {
  for (const [x, y] of pts) {
    px(ctx, x - 1, y - 1, 4, 4, INK);
    px(ctx, x, y, 2, 2, col);
  }
}

/* ============================================================================
 *  1. THÁP CUNG (ARCHER) — 5 Distinct Architectural Designs
 * ==========================================================================*/

function drawArcherBase128(ctx: CanvasRenderingContext2D, rarity: TowerRarityId, frameIdx: number) {
  drawGroundShadow(ctx, rarity === 'legendary' ? 42 : rarity === 'epic' ? 38 : 34, 9);

  if (rarity === 'common') {
    // Cozy Wooden Watchtower on stout cross-braced timber stilts
    drawPlinth(ctx, 64, 106, 12, '#8a857b', '#bab5aa', '#59554f');
    // 4 Timber stilts
    outlineBox(ctx, 38, 72, 10, 36, '#9c6633', '#c78c52', '#663f1c', 2);
    outlineBox(ctx, 80, 72, 10, 36, '#9c6633', '#c78c52', '#663f1c', 2);
    // Cross-bracing
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(46, 76); ctx.lineTo(82, 104);
    ctx.moveTo(82, 76); ctx.lineTo(46, 104);
    ctx.stroke();
    ctx.strokeStyle = '#b57b42';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Wooden deck & battlement railing
    outlineBox(ctx, 28, 60, 72, 15, '#bf8549', '#ebba7a', '#7d5027', 2);
    for (let x = 32; x < 94; x += 10) px(ctx, x, 62, 2, 11, '#6e451f');
    outlineBox(ctx, 30, 50, 12, 12, '#ad733c', '#e0a86c', '#6e451f', 2);
    outlineBox(ctx, 58, 52, 12, 10, '#ad733c', '#e0a86c', '#6e451f', 2);
    outlineBox(ctx, 86, 50, 12, 12, '#ad733c', '#e0a86c', '#6e451f', 2);
    // Red swallowtail pennant
    drawBanner(ctx, 33, 18, 34, '#cf3e38', '#f5827a', '#ffdf6b', frameIdx, 1, 20, 12);
    return;
  }

  if (rarity === 'uncommon') {
    // Stone-Base Ranger Bastion with timber upper gallery & emerald heraldry
    drawPlinth(ctx, 76, 106, 12, '#7d7a72', '#b0aba2', '#4f4d47', '#d4af37');
    outlineBox(ctx, 34, 72, 60, 36, '#a6a196', '#d6d1c6', '#69655c', 2);
    drawBrickRows(ctx, 36, 74, 56, 32, '#5c5850', '#c7c2b6', 8, 14);
    // Arched door
    outlineBox(ctx, 55, 86, 18, 22, '#694022', '#945d34', '#3d2210', 2);
    px(ctx, 63, 88, 2, 18, '#3d2210');
    px(ctx, 59, 96, 3, 3, '#f2c852');
    // Timber overhanging deck with emerald shield crest
    outlineBox(ctx, 26, 60, 76, 15, '#ab6e38', '#e3a668', '#6b401b', 2);
    drawRivets(ctx, [[32, 66], [42, 66], [86, 66], [96, 66]], '#f2c852');
    // Crenellations
    for (const bx of [26, 44, 62, 78, 92]) {
      outlineBox(ctx, bx, 50, 10, 12, '#4d8c4a', '#8ce07c', '#2b5929', 2);
    }
    // Center emerald shield
    drawPolygon(ctx, [[56, 60], [72, 60], [72, 73], [64, 80], [56, 73]], '#3e9947', INK, 2);
    px(ctx, 62, 63, 4, 11, '#ffe066');
    px(ctx, 59, 67, 10, 3, '#ffe066');
    // Twin emerald & gold banner
    drawBanner(ctx, 30, 16, 36, '#3ea348', '#8ce884', '#ffe066', frameIdx, 1, 22, 13);
    drawBrazier(ctx, 97, 46, '#ff8f2e', '#ffd44d', '#fff9d6', frameIdx);
    return;
  }

  if (rarity === 'rare') {
    // Sapphire Twin-Arch Turret with blue-slate citadel walls & glowing lanterns
    drawPlinth(ctx, 84, 105, 13, '#69788c', '#a3b8d1', '#3f4c5e', '#5ad2ff');
    outlineBox(ctx, 30, 68, 68, 39, '#8193a8', '#bdd0e6', '#4c5b6e', 2);
    drawBrickRows(ctx, 32, 70, 64, 35, '#414f61', '#b4c9e0', 9, 16);
    // Side buttress columns
    outlineBox(ctx, 22, 78, 12, 32, '#5c6e85', '#9ab2cf', '#334052', 2);
    outlineBox(ctx, 94, 78, 12, 32, '#5c6e85', '#9ab2cf', '#334052', 2);
    // Sapphire pointed arrow-slits
    outlineBox(ctx, 42, 78, 10, 20, '#1e3552', undefined, undefined, 2);
    px(ctx, 45, 81, 4, 14, '#5ad2ff');
    outlineBox(ctx, 76, 78, 10, 20, '#1e3552', undefined, undefined, 2);
    px(ctx, 79, 81, 4, 14, '#5ad2ff');
    // Royal vaulted arch door
    drawPolygon(ctx, [[54, 105], [54, 88], [64, 80], [74, 88], [74, 105]], '#274d7d', INK, 2);
    px(ctx, 63, 84, 2, 20, '#122640');
    drawRivets(ctx, [[59, 94], [69, 94]], '#7cd8ff');
    // Overhanging stone gallery
    outlineBox(ctx, 22, 56, 84, 15, '#2b6cb0', '#70b8ff', '#17406b', 2);
    drawRivets(ctx, [[28, 62], [46, 62], [64, 62], [82, 62], [100, 62]], '#d9f0ff');
    // Sharp steel merlons
    for (const bx of [22, 38, 59, 80, 96]) {
      outlineBox(ctx, bx, 46, 10, 12, '#8fa6c2', '#d2e4f7', '#4b5e75', 2);
    }
    // Twin sapphire banners flying outward & blue flame braziers
    drawBanner(ctx, 25, 12, 36, '#2d7ce0', '#85c7ff', '#e8f7ff', frameIdx, -1, 18, 12);
    drawBanner(ctx, 103, 12, 36, '#2d7ce0', '#85c7ff', '#e8f7ff', frameIdx + 1, 1, 18, 12);
    drawBrazier(ctx, 26, 42, '#2d9dff', '#8fe3ff', '#ffffff', frameIdx);
    drawBrazier(ctx, 102, 42, '#2d9dff', '#8fe3ff', '#ffffff', frameIdx + 2);
    return;
  }

  if (rarity === 'epic') {
    // Violet Citadel Watch-Spire — tall sculpted amethyst keep with wing buttresses
    drawPlinth(ctx, 90, 104, 14, '#4f3a61', '#8868a6', '#2c1e38', '#d96bff');
    // Sweeping wing buttresses
    drawPolygon(ctx, [[16, 108], [32, 66], [42, 66], [34, 108]], '#684785', INK, 2);
    drawPolygon(ctx, [[112, 108], [96, 66], [86, 66], [94, 108]], '#684785', INK, 2);
    // Main faceted violet keep
    outlineBox(ctx, 30, 60, 68, 46, '#563970', '#9668bd', '#2e1d3d', 2);
    drawBrickRows(ctx, 32, 62, 64, 42, '#342047', '#a979d1', 9, 16);
    // Glowing rune slit core
    outlineBox(ctx, 56, 68, 16, 32, '#231233', undefined, undefined, 2);
    const pulseHex = frameIdx % 2 === 0 ? '#f0a6ff' : '#d159ff';
    px(ctx, 60, 72, 8, 24, pulseHex);
    px(ctx, 62, 74, 4, 20, '#fff2ff');
    // Gold & amethyst balcony cornice
    outlineBox(ctx, 20, 50, 88, 13, '#d99e26', '#ffe480', '#87560b', 2);
    drawDiamond(ctx, 64, 56, 9, 9, '#c94fff', '#f5b8ff', '#ffffff');
    // Tall pointed spire-merlons
    for (const bx of [22, 42, 76, 96]) {
      drawPolygon(ctx, [[bx, 50], [bx + 5, 36], [bx + 10, 50]], '#7f4da8', INK, 2);
    }
    drawBanner(ctx, 21, 10, 42, '#9e36d9', '#e59eff', '#ffe066', frameIdx, -1, 17, 13);
    drawBanner(ctx, 107, 10, 42, '#9e36d9', '#e59eff', '#ffe066', frameIdx + 2, 1, 17, 13);
    drawBrazier(ctx, 28, 46, '#c842ff', '#f2a6ff', '#ffffff', frameIdx);
    drawBrazier(ctx, 100, 46, '#c842ff', '#f2a6ff', '#ffffff', frameIdx + 1);
    return;
  }

  // LEGENDARY: Imperial Solar Eagle Keep — white marble, gold wings & radiant halo
  const haloR = 38 + (frameIdx % 2 === 0 ? 2 : 0);
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 224, 102, 0.5)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(64, 42, haloR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // Floating golden wing-blades
  const wy = Math.round(Math.sin((frameIdx / 4) * Math.PI * 2) * 2);
  drawPolygon(ctx, [[10, 48 + wy], [30, 62 + wy], [30, 74 + wy], [14, 68 + wy]], '#ffd147', INK, 2);
  drawPolygon(ctx, [[14, 52 + wy], [28, 63 + wy], [18, 66 + wy]], '#fff5bd', '#fff5bd', 0);
  drawPolygon(ctx, [[118, 48 + wy], [98, 62 + wy], [98, 74 + wy], [114, 68 + wy]], '#ffd147', INK, 2);
  drawPolygon(ctx, [[114, 52 + wy], [100, 63 + wy], [110, 66 + wy]], '#fff5bd', '#fff5bd', 0);
  // Grand marble plinth & gold trims
  drawPlinth(ctx, 94, 104, 14, '#e6d8bd', '#fff8e6', '#a8926d', '#ffd147');
  outlineBox(ctx, 28, 60, 72, 46, '#f2ead8', '#ffffff', '#baa98c', 2);
  drawBrickRows(ctx, 30, 62, 68, 42, '#baa98c', '#ffffff', 9, 17);
  // Twin gilded pillars
  outlineBox(ctx, 26, 60, 12, 46, '#e8ae27', '#fff29c', '#99640b', 2);
  outlineBox(ctx, 90, 60, 12, 46, '#e8ae27', '#fff29c', '#99640b', 2);
  // Royal crimson & gold tapestry arch
  drawPolygon(ctx, [[52, 62], [76, 62], [76, 98], [64, 106], [52, 98]], '#c92e2e', INK, 2);
  px(ctx, 62, 64, 4, 34, '#ffe066');
  px(ctx, 56, 74, 16, 4, '#ffe066');
  // Grand crowned gallery balcony
  outlineBox(ctx, 18, 50, 92, 13, '#f0b62b', '#fff5b0', '#9c6609', 2);
  drawDiamond(ctx, 64, 56, 10, 10, '#ff4d4d', '#ffb3b3', '#fff7d6');
  // Royal banners flying cleanly outward & twin golden fire braziers
  drawBanner(ctx, 20, 8, 44, '#d9322c', '#ff948a', '#ffe066', frameIdx, -1, 17, 14);
  drawBanner(ctx, 108, 8, 44, '#d9322c', '#ff948a', '#ffe066', frameIdx + 2, 1, 17, 14);
  drawBrazier(ctx, 26, 44, '#ff771c', '#ffd942', '#ffffff', frameIdx);
  drawBrazier(ctx, 102, 44, '#ff771c', '#ffd942', '#ffffff', frameIdx + 2);
}

function drawArcherChar128(
  ctx: CanvasRenderingContext2D,
  rarity: TowerRarityId,
  state: SpriteAnimState,
  frameIdx: number,
) {
  const isAtk = state === 'attack';
  const bob = isAtk ? (frameIdx > 6 && frameIdx < 11 ? -1 : 1) : frameIdx % 8 < 4 ? 0 : 1;
  const pull = isAtk ? (frameIdx < 9 ? frameIdx * 0.7 : Math.max(0, (14 - frameIdx) * 1.1)) : 0;
  const releaseFlash = isAtk && frameIdx >= 8 && frameIdx <= 10;

  const cloakCol =
    rarity === 'legendary'
      ? '#c92e2e'
      : rarity === 'epic'
        ? '#7a31b0'
        : rarity === 'rare'
          ? '#2466ba'
          : rarity === 'uncommon'
            ? '#328a40'
            : '#4a7c3a';
  const hoodHi =
    rarity === 'legendary'
      ? '#ffe066'
      : rarity === 'epic'
        ? '#e09eff'
        : rarity === 'rare'
          ? '#8cd2ff'
          : rarity === 'uncommon'
            ? '#8ce07c'
            : '#7cb55c';
  const bowCol =
    rarity === 'legendary'
      ? '#ffe066'
      : rarity === 'epic'
        ? '#d96bff'
        : rarity === 'rare'
          ? '#d9e8f5'
          : '#b57b3d';

  const cx = 64;
  const by = 46 + bob;

  // Body / tunic
  outlineBox(ctx, cx - 10, by - 11, 20, 18, cloakCol, hoodHi, INK, 2);
  // Quiver straps
  px(ctx, cx - 6, by - 9, 4, 14, '#7d4a21');
  // Head
  outlineBox(ctx, cx - 9, by - 26, 18, 17, '#f7d2ab', '#ffe8cf', '#cf9d72', 2);
  // Eyes
  px(ctx, cx + 1, by - 19, 3, 4, INK);
  px(ctx, cx + 6, by - 19, 2, 4, INK);

  // Hood / Helm / Crown by rarity
  if (rarity === 'legendary') {
    outlineBox(ctx, cx - 10, by - 31, 20, 8, '#f0b62b', '#fff5b0', '#9c6609', 2);
    drawPolygon(ctx, [[cx - 10, by - 30], [cx - 6, by - 39], [cx, by - 32], [cx + 6, by - 39], [cx + 10, by - 30]], '#ffd642', INK, 2);
    px(ctx, cx - 2, by - 31, 4, 4, '#ff4d4d');
  } else if (rarity === 'epic') {
    outlineBox(ctx, cx - 11, by - 30, 22, 10, '#8038b8', '#e09eff', '#3d165e', 2);
    drawPolygon(ctx, [[cx - 12, by - 26], [cx - 18, by - 38], [cx - 6, by - 30]], '#ffd642', INK, 1.5);
    drawPolygon(ctx, [[cx + 12, by - 26], [cx + 18, by - 38], [cx + 6, by - 30]], '#ffd642', INK, 1.5);
  } else if (rarity === 'rare') {
    outlineBox(ctx, cx - 11, by - 30, 22, 11, '#2d76cc', '#91ceff', '#163c6e', 2);
    px(ctx, cx - 2, by - 36, 4, 8, '#e8f7ff');
  } else {
    drawPolygon(ctx, [[cx - 11, by - 22], [cx - 8, by - 33], [cx + 8, by - 32], [cx + 11, by - 22]], cloakCol, INK, 2);
    px(ctx, cx - 6, by - 30, 10, 4, hoodHi);
  }

  // Recurve Bow + String + Arrow
  const bx = cx + 14;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(bx - 5, by - 11, 15, -Math.PI * 0.44, Math.PI * 0.44);
  ctx.stroke();
  ctx.strokeStyle = bowCol;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Bowstring
  ctx.strokeStyle = '#fff5db';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(bx - 1, by - 25);
  ctx.lineTo(bx - 4 - pull, by - 11);
  ctx.lineTo(bx - 1, by + 3);
  ctx.stroke();

  // Arrow nocked
  if (!releaseFlash) {
    px(ctx, bx - 4 - pull, by - 12, 22, 3, '#e8d5b5');
    drawPolygon(ctx, [[bx + 17 - pull, by - 16], [bx + 25 - pull, by - 11], [bx + 17 - pull, by - 6]], hoodHi, INK, 1.5);
  }

  if (releaseFlash) {
    drawDiamond(ctx, bx + 20, by - 11, 8, 8, '#ffe066', '#ffffff', '#ffffff');
  }
}

/* ============================================================================
 *  2. THÁP PHÁO / BOM (CANNON) — 5 Distinct Architectural Designs
 * ==========================================================================*/

function drawCannonBase128(ctx: CanvasRenderingContext2D, rarity: TowerRarityId, frameIdx: number) {
  drawGroundShadow(ctx, rarity === 'legendary' ? 44 : 40, 10);

  if (rarity === 'common') {
    // Low rustic stone & iron mortar bunker + stacked cannonballs
    drawPlinth(ctx, 82, 105, 13, '#6e6a62', '#a6a197', '#42403b');
    outlineBox(ctx, 26, 66, 76, 41, '#8c8880', '#bfb9ae', '#54514b', 2);
    drawBrickRows(ctx, 28, 68, 72, 37, '#4d4a44', '#b8b3a8', 9, 18);
    // Heavy wooden turret rim
    outlineBox(ctx, 20, 56, 88, 13, '#9e6734', '#d99e62', '#613b18', 2);
    drawRivets(ctx, [[27, 62], [44, 62], [84, 62], [101, 62]], '#d9d9d9');
    // Stacked iron cannonballs
    drawCircle(ctx, 42, 100, 6, '#3d3f47', INK, 2);
    drawCircle(ctx, 52, 100, 6, '#3d3f47', INK, 2);
    drawCircle(ctx, 47, 92, 6, '#4c4f59', INK, 2);
    px(ctx, 45, 89, 2, 2, '#99a1b0');
    drawBanner(ctx, 23, 28, 30, '#cf3e38', '#f5827a', '#ffdf6b', frameIdx, -1, 17, 11);
    return;
  }

  if (rarity === 'uncommon') {
    // Brass-riveted stone bastion with emerald shield & stacked bombs
    drawPlinth(ctx, 86, 104, 14, '#706c64', '#ada89e', '#403d38', '#f2c852');
    outlineBox(ctx, 24, 64, 80, 42, '#948f85', '#cbc6bc', '#57534c', 2);
    drawBrickRows(ctx, 26, 66, 76, 38, '#4f4c45', '#c4bfb4', 9, 19);
    // Reinforced brass corner plates
    outlineBox(ctx, 24, 64, 12, 42, '#d49d2a', '#ffeb99', '#82580c', 2);
    outlineBox(ctx, 92, 64, 12, 42, '#d49d2a', '#ffeb99', '#82580c', 2);
    // Emerald armored deck
    outlineBox(ctx, 18, 54, 92, 13, '#3c803b', '#86d97c', '#1e4a1d', 2);
    drawRivets(ctx, [[26, 60], [42, 60], [86, 60], [102, 60]], '#ffe066');
    // Bomb crest front plate
    drawCircle(ctx, 64, 84, 12, '#3a3b42', INK, 2);
    px(ctx, 60, 79, 4, 4, '#888e9c');
    drawFlame(ctx, 64, 72, 4, '#ff771c', '#ffd942', '#fff9d6', frameIdx);
    drawBanner(ctx, 23, 20, 34, '#3ea348', '#8ce884', '#ffe066', frameIdx, -1, 18, 12);
    return;
  }

  if (rarity === 'rare') {
    // Sloped Cobalt-Steel Siege Bunker with armored shields & blue braziers
    drawPlinth(ctx, 92, 104, 14, '#4c5e75', '#87a4c7', '#2b3747', '#5ad2ff');
    // Sloped trapezoid armor fortress
    drawPolygon(ctx, [[20, 106], [28, 60], [100, 60], [108, 106]], '#5d738f', INK, 2.5);
    drawPolygon(ctx, [[30, 64], [98, 64], [102, 82], [26, 82]], '#7c96b8', '#7c96b8', 0);
    // Steel portcullis grate
    outlineBox(ctx, 50, 78, 28, 26, '#1f2b3b', undefined, undefined, 2);
    for (let x = 55; x <= 73; x += 6) px(ctx, x, 80, 3, 22, '#6983a3');
    px(ctx, 52, 88, 24, 3, '#6983a3');
    // Heavy steel shield trim
    outlineBox(ctx, 16, 52, 96, 13, '#2d6cb5', '#78bdff', '#163d6b', 2);
    drawRivets(ctx, [[24, 58], [44, 58], [64, 58], [84, 58], [104, 58]], '#e6f5ff');
    drawBrazier(ctx, 22, 48, '#2d9dff', '#8fe3ff', '#ffffff', frameIdx);
    drawBrazier(ctx, 106, 48, '#2d9dff', '#8fe3ff', '#ffffff', frameIdx + 2);
    return;
  }

  if (rarity === 'epic') {
    // Obsidian Dragon-Maw Foundry with glowing magma core & twin chimneys!
    drawPlinth(ctx, 94, 104, 14, '#322938', '#604e6e', '#1c1521', '#ff7b29');
    // Twin furnace smokestacks
    outlineBox(ctx, 18, 42, 16, 62, '#3d3047', '#6c567d', '#211829', 2);
    outlineBox(ctx, 94, 42, 16, 62, '#3d3047', '#6c567d', '#211829', 2);
    drawFlame(ctx, 26, 42, 5, '#ff4d1c', '#ffa629', '#fff4b8', frameIdx);
    drawFlame(ctx, 102, 42, 5, '#ff4d1c', '#ffa629', '#fff4b8', frameIdx + 2);
    // Jagged dark-obsidian bastion body
    outlineBox(ctx, 28, 60, 72, 46, '#2e2236', '#5c466b', '#17101c', 2);
    // Glowing molten magma vents
    const glow = frameIdx % 2 === 0 ? '#ff6a1a' : '#ffb829';
    outlineBox(ctx, 40, 72, 48, 22, '#1f0d0a', undefined, undefined, 2);
    px(ctx, 44, 76, 40, 14, '#d9381e');
    px(ctx, 48, 79, 32, 8, glow);
    px(ctx, 56, 81, 16, 4, '#fff2b2');
    for (let x = 49; x <= 77; x += 9) px(ctx, x, 73, 4, 20, '#2e2236');
    // Spiked gold & amethyst parapet
    outlineBox(ctx, 22, 52, 84, 12, '#8d36b8', '#e09eff', '#471561', 2);
    drawDiamond(ctx, 64, 58, 8, 8, '#ff771c', '#ffe066', '#ffffff');
    return;
  }

  // LEGENDARY: Imperial Sunburst Dreadnought — white marble, gold wing plates, ruby furnace core
  const wy = Math.round(Math.sin((frameIdx / 4) * Math.PI * 2) * 2);
  drawPolygon(ctx, [[6, 56 + wy], [28, 64 + wy], [26, 86 + wy], [10, 82 + wy]], '#ffd147', INK, 2);
  drawPolygon(ctx, [[122, 56 + wy], [100, 64 + wy], [102, 86 + wy], [118, 82 + wy]], '#ffd147', INK, 2);
  drawPlinth(ctx, 98, 104, 14, '#e6d8bd', '#fff9eb', '#9e8864', '#ffd147');
  outlineBox(ctx, 24, 58, 80, 48, '#f0e6d2', '#ffffff', '#b3a080', 2);
  outlineBox(ctx, 24, 58, 14, 48, '#ebb028', '#fff29c', '#996209', 2);
  outlineBox(ctx, 90, 58, 14, 48, '#ebb028', '#fff29c', '#996209', 2);
  // Blazing ruby furnace core
  drawCircle(ctx, 64, 83, 16, '#401111', INK, 2.5);
  drawCircle(ctx, 64, 83, 12, frameIdx % 2 === 0 ? '#ff3b30' : '#ff7b29');
  drawCircle(ctx, 64, 83, 6, '#ffe88a');
  px(ctx, 62, 81, 4, 4, '#ffffff');
  // Grand golden siege platform
  outlineBox(ctx, 16, 48, 96, 13, '#f0b62b', '#fff5b0', '#966109', 2);
  drawBanner(ctx, 20, 12, 38, '#c92e2e', '#ff8f85', '#ffe066', frameIdx, -1, 17, 13);
  drawBanner(ctx, 108, 12, 38, '#c92e2e', '#ff8f85', '#ffe066', frameIdx + 2, 1, 17, 13);
}

function drawCannonChar128(
  ctx: CanvasRenderingContext2D,
  rarity: TowerRarityId,
  state: SpriteAnimState,
  frameIdx: number,
) {
  const isAtk = state === 'attack';
  const recoil = isAtk ? (frameIdx >= 8 && frameIdx <= 11 ? 7 : frameIdx >= 12 ? 3 : 0) : 0;
  const flash = isAtk && frameIdx >= 8 && frameIdx <= 10;

  const barrelMain =
    rarity === 'legendary'
      ? '#f0b62b'
      : rarity === 'epic'
        ? '#4c2c66'
        : rarity === 'rare'
          ? '#4b6d96'
          : rarity === 'uncommon'
            ? '#b87d32'
            : '#42454f';
  const barrelHi =
    rarity === 'legendary'
      ? '#fff2a3'
      : rarity === 'epic'
        ? '#c77dff'
        : rarity === 'rare'
          ? '#96c9ff'
          : rarity === 'uncommon'
            ? '#f0c46c'
            : '#7a8091';
  const trimCol =
    rarity === 'legendary'
      ? '#ff4d4d'
      : rarity === 'epic'
        ? '#ff8c29'
        : rarity === 'rare'
          ? '#e8f7ff'
          : '#ffd147';

  // Gunner crew behind cannon
  const gx = 42 - Math.round(recoil * 0.4);
  const gy = 48;
  outlineBox(ctx, gx - 8, gy - 12, 16, 14, rarity === 'legendary' ? '#c92e2e' : '#b84239', '#eb7a70', '#5e1a15', 2);
  outlineBox(ctx, gx - 7, gy - 25, 14, 14, '#f7d2ab', '#ffe8cf', '#cf9d72', 2);
  px(ctx, gx + 1, gy - 19, 3, 3, INK);
  outlineBox(ctx, gx - 8, gy - 29, 16, 6, rarity === 'legendary' ? '#ffd147' : '#3a4252', '#fff29c', '#222630', 2);

  // Sculpted Cannon Barrel
  const bx = 48 - recoil;
  const by = 32;
  if (rarity === 'rare') {
    // Twin-barrel siege cannon with bright steel seam highlight & dual muzzle rings!
    outlineBox(ctx, bx, by - 3, 46, 11, barrelMain, barrelHi, '#1c2a3b', 2);
    outlineBox(ctx, bx + 2, by + 10, 44, 11, barrelMain, barrelHi, '#1c2a3b', 2);
    px(ctx, bx + 6, by + 7, 36, 3, '#101824');
    outlineBox(ctx, bx + 38, by - 5, 10, 13, '#d4ecff', '#ffffff', '#3e5c82', 2);
    outlineBox(ctx, bx + 38, by + 9, 10, 13, '#d4ecff', '#ffffff', '#3e5c82', 2);
  } else {
    const bh = rarity === 'legendary' ? 24 : rarity === 'epic' ? 22 : 18;
    outlineBox(ctx, bx, by, 48, bh, barrelMain, barrelHi, INK, 2.5);
    // Decorative muzzle ring
    outlineBox(ctx, bx + 40, by - 3, 10, bh + 6, trimCol, '#fff8cf', INK, 2);
    // Rear breech cap
    outlineBox(ctx, bx - 6, by + 3, 8, bh - 6, trimCol, '#fff8cf', INK, 2);
    if (rarity === 'epic' || rarity === 'legendary') {
      // Decorative dorsal dragon/sun crest fins on barrel
      drawPolygon(ctx, [[bx + 12, by], [bx + 20, by - 11], [bx + 28, by]], trimCol, INK, 2);
    }
  }

  // Heavy carriage wheel
  drawCircle(ctx, 64 - Math.round(recoil * 0.6), 49, 9, '#6e4522', INK, 2);
  drawCircle(ctx, 64 - Math.round(recoil * 0.6), 49, 4, '#f0b62b', INK, 1.5);

  if (flash) {
    drawPolygon(
      ctx,
      [
        [bx + 49, by + 10],
        [bx + 68, by - 2],
        [bx + 64, by + 9],
        [bx + 76, by + 10],
        [bx + 64, by + 13],
        [bx + 68, by + 24],
      ],
      '#ff771c',
      INK,
      1.5,
    );
    drawCircle(ctx, bx + 58, by + 10, 7, '#fff2a3');
  }
}

/* ============================================================================
 *  3. THÁP PHÉP (MAGE) — 5 Distinct Architectural Designs
 * ==========================================================================*/

function drawMageBase128(ctx: CanvasRenderingContext2D, rarity: TowerRarityId, frameIdx: number) {
  const floatY = Math.round(Math.sin((frameIdx / 4) * Math.PI * 2) * 3);
  drawGroundShadow(ctx, rarity === 'legendary' ? 42 : rarity === 'epic' ? 38 : 32, 9);

  if (rarity === 'common') {
    // Cozy Apprentice Rune Tower — rustic tapered stone cylinder & indigo wizard cap
    drawPlinth(ctx, 66, 106, 12, '#7d7a74', '#b0aba2', '#4f4c47');
    drawPolygon(ctx, [[36, 108], [42, 62], [86, 62], [92, 108]], '#948f85', INK, 2);
    drawBrickRows(ctx, 42, 66, 44, 38, '#5c5850', '#c7c2b6', 9, 14);
    // Pointed arch door + tiny glowing window
    outlineBox(ctx, 56, 86, 16, 20, '#593922', '#825636', '#331e10', 2);
    outlineBox(ctx, 59, 70, 10, 10, '#1e3552', undefined, undefined, 2);
    px(ctx, 61, 72, 6, 6, '#6be0ff');
    // Collar parapet
    outlineBox(ctx, 32, 54, 64, 12, '#414f8a', '#7c90e0', '#232c52', 2);
    // Floating simple cyan crystal
    drawDiamond(ctx, 64, 24 + floatY, 7, 10, '#3ac9ff', '#b8f2ff', '#ffffff');
    return;
  }

  if (rarity === 'uncommon') {
    // Emerald Conduit Spire — stepped dressed-stone + emerald crystal pilasters + gilded collar
    drawPlinth(ctx, 74, 105, 13, '#6e736b', '#a8b0a4', '#424740', '#5be083');
    outlineBox(ctx, 36, 62, 56, 45, '#8b9187', '#c4ccc0', '#52574f', 2);
    drawBrickRows(ctx, 38, 64, 52, 41, '#4f544c', '#c8d1c2', 9, 13);
    // Emerald inlaid side crystal pilasters
    outlineBox(ctx, 30, 68, 10, 34, '#298a4a', '#7ef5a6', '#164d29', 2);
    outlineBox(ctx, 88, 68, 10, 34, '#298a4a', '#7ef5a6', '#164d29', 2);
    // Glowing emerald window core
    outlineBox(ctx, 56, 72, 16, 26, '#13301f', undefined, undefined, 2);
    px(ctx, 60, 76, 8, 18, '#4be87e');
    px(ctx, 62, 78, 4, 14, '#e6fff0');
    // Gilded emerald cornice
    outlineBox(ctx, 28, 52, 72, 13, '#d99e26', '#ffe480', '#87560b', 2);
    drawDiamond(ctx, 64, 20 + floatY, 8, 12, '#2ed96f', '#b5ffd1', '#ffffff');
    return;
  }

  if (rarity === 'rare') {
    // Frost Crystal Observatory — fluted white & sapphire spire + triple orbiting ice shards
    drawPlinth(ctx, 82, 105, 13, '#94b1cc', '#d4ebff', '#526f8a', '#5ad2ff');
    outlineBox(ctx, 34, 58, 60, 49, '#c7def2', '#f2f9ff', '#789aba', 2);
    // Fluted vertical sapphire ribs
    for (const rx of [42, 54, 70, 82]) {
      px(ctx, rx, 60, 4, 45, '#598ec4');
    }
    // Tall glowing frost-arch doorway
    drawPolygon(ctx, [[54, 105], [54, 74], [64, 65], [74, 74], [74, 105]], '#1d4d82', INK, 2);
    drawPolygon(ctx, [[58, 103], [58, 77], [64, 70], [70, 77], [70, 103]], '#5ad2ff', '#5ad2ff', 0);
    px(ctx, 62, 76, 4, 22, '#e6faff');
    // Crowned observatory terrace
    outlineBox(ctx, 24, 50, 80, 12, '#2d76cc', '#8cd4ff', '#163c6e', 2);
    // Twin flanking sapphire ice crystals (clear of wizard hat!)
    drawDiamond(ctx, 22, 30 + floatY, 7, 12, '#3ac9ff', '#ccf5ff', '#ffffff');
    drawDiamond(ctx, 106, 30 - floatY, 7, 12, '#3ac9ff', '#ccf5ff', '#ffffff');
    // Subtle ice halo ring framed behind the Mage
    ctx.save();
    ctx.strokeStyle = 'rgba(107, 224, 255, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(64, 34, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (rarity === 'epic') {
    // Void Amethyst Sanctum — floating segmented obsidian monolith + glowing rune bands + orbiting orbs!
    // Base arcane pedestal sigil
    drawPlinth(ctx, 84, 106, 12, '#3d2457', '#754ca3', '#201130', '#e066ff');
    // Hovering gap energy beam!
    px(ctx, 56, 94, 16, 14, 'rgba(224, 102, 255, 0.55)');
    px(ctx, 60, 94, 8, 14, '#f5c2ff');
    // Floating inverted lower monolith crystal
    drawPolygon(ctx, [[34, 66 + floatY], [64, 98 + floatY], [94, 66 + floatY]], '#3e2359', INK, 2.5);
    drawPolygon(ctx, [[46, 68 + floatY], [64, 89 + floatY], [82, 68 + floatY]], '#b842ff', '#b842ff', 0);
    // Upper floating violet sanctum ring
    outlineBox(ctx, 24, 54 + floatY, 80, 14, '#7d34b8', '#e59eff', '#3a145c', 2);
    drawDiamond(ctx, 64, 61 + floatY, 9, 9, '#ff59f0', '#ffe0fc', '#ffffff');
    // Twin orbiting void orbs & glowing void halo behind hat
    ctx.save();
    ctx.strokeStyle = 'rgba(217, 79, 255, 0.55)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(64, 34 + floatY * 0.5, 29, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    drawCircle(ctx, 18, 38 - floatY, 8, '#c842ff', INK, 2);
    px(ctx, 15, 35 - floatY, 3, 3, '#ffffff');
    drawCircle(ctx, 110, 38 + floatY, 8, '#c842ff', INK, 2);
    px(ctx, 107, 35 + floatY, 3, 3, '#ffffff');
    // Flanking mini void shards clear of hat
    drawDiamond(ctx, 30, 18 - floatY, 5, 8, '#d94fff', '#ffd4ff', '#ffffff');
    drawDiamond(ctx, 98, 18 + floatY, 5, 8, '#d94fff', '#ffd4ff', '#ffffff');
    return;
  }

  // LEGENDARY: Celestial Astral Cathedral — rotating golden astrolabe ring + pearlescent floating spire!
  // Glowing golden arcane floor circle
  ctx.save();
  ctx.strokeStyle = '#ffe066';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(64, 111, 44, 9, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // Floating pearlescent base pillar
  drawPolygon(ctx, [[32, 66 + floatY], [64, 106 + floatY], [96, 66 + floatY]], '#f2ead8', INK, 2.5);
  drawPolygon(ctx, [[44, 68 + floatY], [64, 96 + floatY], [84, 68 + floatY]], '#ffd147', '#ffd147', 0);
  px(ctx, 61, 70 + floatY, 6, 20, '#fffdf0');
  // Twin floating wing spires
  drawPolygon(ctx, [[12, 74 - floatY], [22, 42 - floatY], [30, 74 - floatY]], '#fff5e0', INK, 2);
  drawPolygon(ctx, [[98, 74 - floatY], [106, 42 - floatY], [116, 74 - floatY]], '#fff5e0', INK, 2);
  // Tilted golden astrolabe halo cleanly behind the Mage's torso
  ctx.save();
  ctx.translate(64, 38 + floatY);
  const tilt = (frameIdx % 4) * 0.12;
  ctx.rotate(tilt);
  ctx.strokeStyle = '#ffd147';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, 0, 44, 24, -0.22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#fff9d6';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
  // Grand golden terrace
  outlineBox(ctx, 22, 52 + floatY, 84, 14, '#f0b62b', '#fff5b0', '#9c6609', 2);
  drawDiamond(ctx, 64, 59 + floatY, 10, 10, '#4beeff', '#e6fcff', '#ffffff');
  // Twin solar prism stars flanking cleanly clear of the crown hat
  drawDiamond(ctx, 24, 18 + floatY, 6, 9, '#ffe047', '#ffffff', '#ffffff');
  drawDiamond(ctx, 104, 18 - floatY, 6, 9, '#ffe047', '#ffffff', '#ffffff');
}

function drawMageChar128(
  ctx: CanvasRenderingContext2D,
  rarity: TowerRarityId,
  state: SpriteAnimState,
  frameIdx: number,
) {
  const isAtk = state === 'attack';
  const bob = (isAtk ? -1 : frameIdx % 8 < 4 ? 0 : 1) + (rarity === 'epic' || rarity === 'legendary' ? Math.round(Math.sin((frameIdx / 4) * Math.PI) * 1.5) : 0);
  const castFlash = isAtk && frameIdx >= 7 && frameIdx <= 11;

  const robe =
    rarity === 'legendary'
      ? '#f5f0e1'
      : rarity === 'epic'
        ? '#69289e'
        : rarity === 'rare'
          ? '#2466ba'
          : rarity === 'uncommon'
            ? '#2c8a4a'
            : '#3e54a8';
  const robeHi =
    rarity === 'legendary'
      ? '#ffe066'
      : rarity === 'epic'
        ? '#e59eff'
        : rarity === 'rare'
          ? '#8cd2ff'
          : rarity === 'uncommon'
            ? '#8ce0a3'
            : '#8fa4ff';
  const orbHex =
    rarity === 'legendary'
      ? '#ffe85c'
      : rarity === 'epic'
        ? '#f07dff'
        : rarity === 'rare'
          ? '#5ad2ff'
          : rarity === 'uncommon'
            ? '#4be87e'
            : '#6be0ff';

  const cx = 64;
  const by = 48 + bob;

  // Robe
  drawPolygon(ctx, [[cx - 12, by + 6], [cx - 8, by - 11], [cx + 8, by - 11], [cx + 12, by + 6]], robe, INK, 2);
  px(ctx, cx - 2, by - 10, 4, 15, robeHi);
  // Head
  outlineBox(ctx, cx - 8, by - 25, 16, 15, '#f7d2ab', '#ffe8cf', '#cf9d72', 2);
  px(ctx, cx + 1, by - 18, 3, 3, rarity === 'legendary' || rarity === 'epic' ? orbHex : INK);
  px(ctx, cx + 5, by - 18, 2, 3, rarity === 'legendary' || rarity === 'epic' ? orbHex : INK);

  // Iconic Hat / Crown
  drawPolygon(ctx, [[cx - 15, by - 23], [cx + 15, by - 23], [cx + 2, by - 40]], robe, INK, 2);
  px(ctx, cx - 10, by - 26, 20, 3, robeHi);
  if (rarity === 'legendary') {
    px(ctx, cx - 6, by - 32, 12, 3, '#ffe066');
  }

  // Arcane Staff + Orbiting Spell Orb
  const sx = cx + 16;
  px(ctx, sx - 1, by - 26, 5, 32, INK);
  px(ctx, sx, by - 25, 3, 30, rarity === 'legendary' ? '#ffd147' : '#8a5a32');
  drawCircle(ctx, sx + 1.5, by - 29, castFlash ? 9 : 6, orbHex, INK, 2);
  px(ctx, sx - 1, by - 31, 3, 3, '#ffffff');
}

/* ============================================================================
 *  Public Cached 128×128 Canvas & DataURL API
 * ==========================================================================*/

export function renderTowerBase128(
  typeId: TowerTypeId,
  rarity: TowerRarityId = 'uncommon',
  frameIdx = 0,
): HTMLCanvasElement {
  const [c, ctx] = makeCanvas128();
  const f = ((frameIdx % 4) + 4) % 4;
  if (typeId === 'archer') drawArcherBase128(ctx, rarity, f);
  else if (typeId === 'cannon') drawCannonBase128(ctx, rarity, f);
  else drawMageBase128(ctx, rarity, f);
  return c;
}

export function renderTowerChar128(
  typeId: TowerTypeId,
  rarity: TowerRarityId = 'uncommon',
  state: SpriteAnimState = 'idle',
  frameIdx = 0,
): HTMLCanvasElement {
  const [c, ctx] = makeCanvas128();
  const f = ((frameIdx % 15) + 15) % 15;
  if (typeId === 'archer') drawArcherChar128(ctx, rarity, state, f);
  else if (typeId === 'cannon') drawCannonChar128(ctx, rarity, state, f);
  else drawMageChar128(ctx, rarity, state, f);
  return c;
}

export function renderTowerComposite128(
  typeId: TowerTypeId,
  rarity: TowerRarityId = 'uncommon',
  frameIdx = 0,
): HTMLCanvasElement {
  const [c, ctx] = makeCanvas128();
  const base = renderTowerBase128(typeId, rarity, frameIdx % 4);
  const char = renderTowerChar128(typeId, rarity, 'idle', frameIdx % 15);
  ctx.drawImage(base, 0, 0);
  ctx.drawImage(char, 0, 0);
  return c;
}
