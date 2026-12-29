/**
 * Modern Casual 2D Stylized / Cartoon Vector Tower Art Engine (256×256).
 * Inspired by modern Gold Tower Defense / polished casual mobile TD games:
 *   - ZERO pixel art, ZERO flat old Flash fills
 *   - Smooth anti-aliased Bézier architecture with warm rounded ink outlines
 *   - Multi-stop cel + soft gradients, glossy specular sweeps, glowing magic/flames
 *   - 3 tower types × 5 rarities = 15 genuinely DISTINCT monumental silhouettes
 *
 * Split-layer rendering keeps structures stationary when defenders aim left/right:
 *   - `base`: 4 ambient animation frames (flags, flames, floating gems, astrolabe)
 *   - `char`: 15 idle/attack frames (cartoon defender, bow/cannon/staff, recoil/VFX)
 */

import type { SpriteAnimState } from './pixelSprites';
import type { TowerRarityId, TowerTypeId } from './towerData';
import {
  INK,
  VECTOR_FOOT_Y,
  VECTOR_SIZE,
  drawCartoonEye,
  drawGlow,
  drawSmoothBanner,
  drawSmoothCrystal,
  drawSmoothFlame,
  drawSmoothStoneBlockRow,
  drawSoftShadow,
  drawSparkleStar,
  fillStrokeCircle,
  fillStrokeEllipse,
  fillStrokePoly,
  fillStrokeRRect,
  linGrad,
  makeVectorCanvas,
  radGrad,
} from './vectorDrawUtils';

export const VECTOR_TOWER_SIZE = VECTOR_SIZE;
export const VECTOR_TOWER_FOOT_Y = VECTOR_FOOT_Y;

function drawPlinth(
  ctx: CanvasRenderingContext2D,
  w: number,
  y: number,
  h: number,
  topCol: string,
  midCol: string,
  botCol: string,
  trimGlow?: string,
) {
  const x = 128 - w / 2;
  fillStrokeRRect(
    ctx,
    x,
    y,
    w,
    h,
    10,
    linGrad(ctx, x, y, x, y + h, [
      [0, topCol],
      [0.45, midCol],
      [1, botCol],
    ]),
    INK,
    4.5,
    true,
  );
  if (trimGlow) {
    fillStrokeRRect(ctx, x + 12, y + h * 0.42, w - 24, 5, 2.5, trimGlow, undefined, 0);
  }
}

function drawRivets(ctx: CanvasRenderingContext2D, pts: ReadonlyArray<readonly [number, number]>, col: string) {
  for (const [x, y] of pts) {
    fillStrokeCircle(ctx, x, y, 4, radGrad(ctx, x - 1.2, y - 1.2, 0.5, 4.2, [
      [0, '#ffffff'],
      [0.4, col],
      [1, '#5a3d1a'],
    ]), INK, 2);
  }
}

function drawBrazier(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outer: string,
  mid: string,
  core: string,
  frameIdx: number,
) {
  drawSmoothFlame(ctx, cx, cy - 2, 11, outer, mid, core, frameIdx);
  fillStrokePoly(
    ctx,
    [[cx - 12, cy - 4], [cx + 12, cy - 4], [cx + 8, cy + 7], [cx - 8, cy + 7]],
    linGrad(ctx, cx - 10, cy, cx + 10, cy + 6, [
      [0, '#ffd466'],
      [0.5, '#b87a24'],
      [1, '#5e3912'],
    ]),
    INK,
    3.5,
  );
}

/* ============================================================================
 *  1. THÁP CUNG (ARCHER) — 5 Distinct Stylized Vector Fortresses
 * ==========================================================================*/

function drawArcherBase(ctx: CanvasRenderingContext2D, rarity: TowerRarityId, frameIdx: number) {
  drawSoftShadow(ctx, 128, 224, rarity === 'legendary' ? 92 : 76, 18, 0.36);

  if (rarity === 'common') {
    // Cozy Timber Watchtower on Cross-Braced Stilts
    drawPlinth(ctx, 134, 212, 22, '#9a968c', '#74706a', '#4c4944');
    // Stilt legs
    fillStrokeRRect(ctx, 74, 138, 20, 78, 6, linGrad(ctx, 74, 138, 94, 138, [[0, '#c7884a'], [1, '#754621']]), INK, 4.5);
    fillStrokeRRect(ctx, 162, 138, 20, 78, 6, linGrad(ctx, 162, 138, 182, 138, [[0, '#c7884a'], [1, '#754621']]), INK, 4.5);
    // Cross braces
    ctx.lineWidth = 14;
    ctx.strokeStyle = INK;
    ctx.beginPath(); ctx.moveTo(86, 148); ctx.lineTo(170, 204); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(170, 148); ctx.lineTo(86, 204); ctx.stroke();
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#b87a3d';
    ctx.beginPath(); ctx.moveTo(86, 148); ctx.lineTo(170, 204); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(170, 148); ctx.lineTo(86, 204); ctx.stroke();
    // Wooden platform balcony
    fillStrokeRRect(ctx, 56, 118, 144, 28, 10, linGrad(ctx, 56, 118, 56, 146, [
      [0, '#e0a564'], [0.5, '#b8783c'], [1, '#73441c'],
    ]), INK, 4.5, true);
    // Cute picket merlons
    for (const bx of [62, 112, 162]) {
      fillStrokeRRect(ctx, bx, 100, 32, 22, 7, linGrad(ctx, bx, 100, bx, 122, [
        [0, '#e8b072'], [1, '#9c6230'],
      ]), INK, 4, true);
    }
    drawRivets(ctx, [[72, 132], [128, 132], [184, 132]], '#e5c185');
    drawSmoothBanner(ctx, 58, 42, 66, '#f27266', '#d63e38', '#8a1e1a', '#ffe27a', -1, frameIdx, 34, 22);
    return;
  }

  if (rarity === 'uncommon') {
    // Stone & Emerald Ranger Bastion with arched wooden door + emerald shield crest
    drawPlinth(ctx, 152, 210, 24, '#b8b2a6', '#8a847a', '#524e48', '#52d669');
    fillStrokeRRect(ctx, 64, 130, 128, 86, 14, linGrad(ctx, 64, 130, 192, 216, [
      [0, '#ded8cc'], [0.5, '#b3aca0'], [1, '#787268'],
    ]), INK, 4.5, true);
    drawSmoothStoneBlockRow(ctx, 66, 134, 124, 78, 4, 4, 'rgba(62,54,48,0.45)', 'rgba(255,252,240,0.42)');
    // Rounded arch doorway
    ctx.beginPath();
    ctx.moveTo(106, 212); ctx.lineTo(106, 178);
    ctx.arc(128, 178, 22, Math.PI, 0, false);
    ctx.lineTo(150, 212); ctx.closePath();
    ctx.fillStyle = linGrad(ctx, 106, 160, 150, 212, [[0, '#9e6231'], [1, '#522c14']]);
    ctx.fill();
    ctx.lineWidth = 4.5; ctx.strokeStyle = INK; ctx.stroke();
    fillStrokeCircle(ctx, 140, 192, 3.5, '#ffd859', INK, 1.8);
    // Emerald forest parapet deck
    fillStrokeRRect(ctx, 48, 110, 160, 30, 11, linGrad(ctx, 48, 110, 48, 140, [
      [0, '#6ee376'], [0.5, '#35a347'], [1, '#1d6629'],
    ]), INK, 4.5, true);
    for (const bx of [54, 96, 138, 174]) {
      fillStrokeRRect(ctx, bx, 92, 28, 22, 7, linGrad(ctx, bx, 92, bx, 114, [
        [0, '#e3ddd2'], [1, '#9c968b'],
      ]), INK, 4, true);
    }
    // Emerald crest shield
    fillStrokePoly(ctx, [[128, 114], [148, 122], [144, 144], [128, 154], [112, 144], [108, 122]],
      linGrad(ctx, 112, 116, 144, 152, [[0, '#85f58a'], [0.5, '#32a845'], [1, '#195e25']]), INK, 3.8);
    drawSparkleStar(ctx, 128, 133, 8, '#fff7c4');
    drawBrazier(ctx, 56, 86, '#ff681c', '#ffd447', '#fffde0', frameIdx);
    drawSmoothBanner(ctx, 52, 34, 62, '#7bf07e', '#32a845', '#175e25', '#ffe27a', -1, frameIdx, 36, 23);
    return;
  }

  if (rarity === 'rare') {
    // Sapphire Vaulted Watch-Citadel with twin glowing lancets & twin outward banners
    drawPlinth(ctx, 168, 208, 26, '#a4c4e8', '#688cb8', '#395273', '#66d9ff');
    // Side buttress fins
    fillStrokeRRect(ctx, 44, 146, 26, 68, 10, linGrad(ctx, 44, 146, 70, 214, [[0, '#96b9e0'], [1, '#436085']]), INK, 4.5, true);
    fillStrokeRRect(ctx, 186, 146, 26, 68, 10, linGrad(ctx, 186, 146, 212, 214, [[0, '#96b9e0'], [1, '#436085']]), INK, 4.5, true);
    // Main vaulted stone keep
    fillStrokeRRect(ctx, 60, 122, 136, 92, 16, linGrad(ctx, 60, 122, 196, 214, [
      [0, '#cfe3f7'], [0.48, '#87a6cc'], [1, '#4c678a'],
    ]), INK, 4.5, true);
    drawSmoothStoneBlockRow(ctx, 62, 126, 132, 82, 4, 4, 'rgba(32,52,82,0.38)', 'rgba(230,245,255,0.45)');
    // Twin glowing sapphire arrow windows
    for (const wx of [78, 158]) {
      fillStrokeRRect(ctx, wx, 144, 20, 40, 10, '#143054', INK, 3.5);
      fillStrokeRRect(ctx, wx + 4, 149, 12, 30, 6, linGrad(ctx, wx, 149, wx, 179, [
        [0, '#d9faff'], [0.5, '#42c9ff'], [1, '#1875d1'],
      ]), undefined, 0);
    }
    // Royal sapphire vaulted door
    ctx.beginPath();
    ctx.moveTo(106, 210); ctx.lineTo(106, 174);
    ctx.quadraticCurveTo(128, 148, 150, 174);
    ctx.lineTo(150, 210); ctx.closePath();
    ctx.fillStyle = linGrad(ctx, 106, 158, 150, 210, [[0, '#4d99f0'], [1, '#1a427a']]);
    ctx.fill(); ctx.lineWidth = 4.5; ctx.strokeStyle = INK; ctx.stroke();
    drawRivets(ctx, [[118, 188], [138, 188]], '#9eeaff');
    // Glossy sapphire overhanging deck
    fillStrokeRRect(ctx, 42, 106, 172, 28, 11, linGrad(ctx, 42, 106, 42, 134, [
      [0, '#78c9ff'], [0.5, '#2b7de0'], [1, '#144487'],
    ]), INK, 4.5, true);
    drawRivets(ctx, [[58, 120], [92, 120], [128, 120], [164, 120], [198, 120]], '#e0f6ff');
    for (const bx of [46, 84, 144, 182]) {
      fillStrokeRRect(ctx, bx, 86, 28, 24, 8, linGrad(ctx, bx, 86, bx, 110, [
        [0, '#e0f0ff'], [1, '#7898bd'],
      ]), INK, 4, true);
    }
    drawSmoothBanner(ctx, 48, 24, 68, '#78cfff', '#2b7de0', '#133e80', '#ffffff', -1, frameIdx, 36, 24);
    drawSmoothBanner(ctx, 208, 24, 68, '#78cfff', '#2b7de0', '#133e80', '#ffffff', 1, frameIdx + 1, 36, 24);
    drawBrazier(ctx, 56, 80, '#2bb8ff', '#8cebff', '#ffffff', frameIdx);
    drawBrazier(ctx, 200, 80, '#2bb8ff', '#8cebff', '#ffffff', frameIdx + 2);
    return;
  }

  if (rarity === 'epic') {
    // Amethyst Winged Citadel Spire with pulsing violet rune core & swept buttresses
    drawGlow(ctx, 128, 152, 92, 'rgba(204, 82, 255, 0.28)');
    drawPlinth(ctx, 178, 206, 28, '#9668c7', '#5c3487', '#2f1647', '#f08cff');
    // Curved sweeping wing buttresses
    fillStrokePoly(ctx, [[28, 214], [58, 132], [84, 132], [68, 214]],
      linGrad(ctx, 32, 132, 76, 214, [[0, '#c085f0'], [0.5, '#7e3eb5'], [1, '#3d195e']]), INK, 4.5);
    fillStrokePoly(ctx, [[228, 214], [198, 132], [172, 132], [188, 214]],
      linGrad(ctx, 224, 132, 180, 214, [[0, '#c085f0'], [0.5, '#7e3eb5'], [1, '#3d195e']]), INK, 4.5);
    // Main faceted violet keep
    fillStrokeRRect(ctx, 62, 118, 132, 94, 18, linGrad(ctx, 62, 118, 194, 212, [
      [0, '#b57be0'], [0.45, '#6d399c'], [1, '#391a59'],
    ]), INK, 4.5, true);
    drawSmoothStoneBlockRow(ctx, 64, 124, 128, 82, 4, 4, 'rgba(32,12,54,0.45)', 'rgba(235,190,255,0.3)');
    // Pulsing glowing rune core window
    drawGlow(ctx, 128, 168, 38, 'rgba(235, 115, 255, 0.55)');
    fillStrokeRRect(ctx, 110, 138, 36, 62, 18, '#210c36', INK, 4);
    const pulse = frameIdx % 2 === 0 ? '#ffd6ff' : '#ea7dff';
    fillStrokeRRect(ctx, 117, 145, 22, 48, 11, linGrad(ctx, 128, 145, 128, 193, [
      [0, '#ffffff'], [0.45, pulse], [1, '#9e2ee0'],
    ]), undefined, 0);
    // Ornate gold & amethyst cornice deck
    fillStrokeRRect(ctx, 38, 100, 180, 28, 12, linGrad(ctx, 38, 100, 38, 128, [
      [0, '#ffe88a'], [0.5, '#e09d24'], [1, '#8c5308'],
    ]), INK, 4.5, true);
    drawSmoothCrystal(ctx, 128, 114, 14, 16, '#d95eff', '#ffd4ff', '#6b1899', 3.5);
    // Tall pointed spire merlons
    for (const bx of [46, 86, 152, 192]) {
      fillStrokePoly(ctx, [[bx - 6, 102], [bx + 9, 68], [bx + 24, 102]],
        linGrad(ctx, bx, 68, bx + 18, 102, [[0, '#e39eff'], [0.5, '#8a40ba'], [1, '#441763']]), INK, 4);
    }
    drawSmoothBanner(ctx, 42, 20, 78, '#eb99ff', '#9c36d9', '#4a146e', '#ffe27a', -1, frameIdx, 36, 24);
    drawSmoothBanner(ctx, 214, 20, 78, '#eb99ff', '#9c36d9', '#4a146e', '#ffe27a', 1, frameIdx + 2, 36, 24);
    drawBrazier(ctx, 54, 72, '#d44aff', '#f5abff', '#ffffff', frameIdx);
    drawBrazier(ctx, 202, 72, '#d44aff', '#f5abff', '#ffffff', frameIdx + 1);
    return;
  }

  // LEGENDARY: Imperial Sun-Marble Eagle Fortress — golden halo, feathered wings & royal tapestry!
  const wy = Math.sin((frameIdx / 4) * Math.PI * 2) * 5;
  drawGlow(ctx, 128, 92, 96, 'rgba(255, 224, 102, 0.42)');
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 230, 120, 0.78)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(128, 86, 74 + (frameIdx % 2 === 0 ? 3 : 0), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // Curved feathered golden wings
  for (const side of [-1, 1] as const) {
    ctx.save();
    ctx.translate(128 + side * 66, 134 + wy);
    ctx.scale(side, 1);
    fillStrokePoly(
      ctx,
      [[0, 0], [44, -36], [56, -10], [32, 8], [48, 22], [18, 28], [0, 26]],
      linGrad(ctx, 0, -34, 52, 26, [[0, '#fff7bf'], [0.45, '#ffd040'], [1, '#b8720e']]),
      INK,
      4.5,
    );
    ctx.restore();
  }
  drawPlinth(ctx, 188, 206, 28, '#fffaf0', '#e3d1ae', '#9c8358', '#ffe066');
  // Grand pearlescent marble body
  fillStrokeRRect(ctx, 56, 116, 144, 96, 18, linGrad(ctx, 56, 116, 200, 212, [
    [0, '#ffffff'], [0.5, '#f2e8d5'], [1, '#bfb093'],
  ]), INK, 4.5, true);
  drawSmoothStoneBlockRow(ctx, 58, 122, 140, 86, 4, 4, 'rgba(148,128,96,0.34)', 'rgba(255,255,255,0.65)');
  // Twin gilded columns
  fillStrokeRRect(ctx, 52, 116, 24, 96, 8, linGrad(ctx, 52, 116, 76, 116, [
    [0, '#fff29e'], [0.5, '#f0b228'], [1, '#9c6009'],
  ]), INK, 4);
  fillStrokeRRect(ctx, 180, 116, 24, 96, 8, linGrad(ctx, 180, 116, 204, 116, [
    [0, '#fff29e'], [0.5, '#f0b228'], [1, '#9c6009'],
  ]), INK, 4);
  // Royal crimson & gold banner crest
  fillStrokePoly(ctx, [[102, 122], [154, 122], [154, 188], [128, 208], [102, 188]],
    linGrad(ctx, 102, 122, 154, 208, [[0, '#f25c54'], [0.5, '#c92828'], [1, '#781212']]), INK, 4.5);
  fillStrokeRRect(ctx, 123, 128, 10, 62, 4, '#ffe266', undefined, 0);
  fillStrokeRRect(ctx, 110, 146, 36, 10, 4, '#ffe266', undefined, 0);
  // Grand golden terrace
  fillStrokeRRect(ctx, 36, 98, 184, 30, 13, linGrad(ctx, 36, 98, 36, 128, [
    [0, '#fff5a6'], [0.5, '#f0b326'], [1, '#9c6008'],
  ]), INK, 4.5, true);
  drawSmoothCrystal(ctx, 128, 113, 15, 16, '#ff4d4d', '#ffcccc', '#8a1212', 3.5);
  drawSmoothBanner(ctx, 38, 18, 80, '#ff8f85', '#d62e29', '#7d1212', '#ffe266', -1, frameIdx, 36, 26);
  drawSmoothBanner(ctx, 218, 18, 80, '#ff8f85', '#d62e29', '#7d1212', '#ffe266', 1, frameIdx + 2, 36, 26);
  drawBrazier(ctx, 50, 74, '#ff771c', '#ffe052', '#ffffff', frameIdx);
  drawBrazier(ctx, 206, 74, '#ff771c', '#ffe052', '#ffffff', frameIdx + 2);
}

function drawArcherChar(ctx: CanvasRenderingContext2D, rarity: TowerRarityId, state: SpriteAnimState, frameIdx: number) {
  const isAtk = state === 'attack';
  const bob = isAtk ? (frameIdx > 6 && frameIdx < 11 ? -3 : 1.5) : Math.sin((frameIdx / 15) * Math.PI * 2) * 2.2;
  const pull = isAtk ? (frameIdx < 9 ? frameIdx * 1.6 : Math.max(0, (14 - frameIdx) * 2.6)) : 0;
  const flash = isAtk && frameIdx >= 8 && frameIdx <= 10;

  const tunicTop =
    rarity === 'legendary' ? '#f25752' : rarity === 'epic' ? '#b85eff' : rarity === 'rare' ? '#4fa3ff' : rarity === 'uncommon' ? '#58cf62' : '#6db056';
  const tunicBot =
    rarity === 'legendary' ? '#8c1a1a' : rarity === 'epic' ? '#5b1b8f' : rarity === 'rare' ? '#1c4d9c' : rarity === 'uncommon' ? '#206e2c' : '#325c28';
  const bowCol =
    rarity === 'legendary' ? '#ffe066' : rarity === 'epic' ? '#e58cff' : rarity === 'rare' ? '#e0f2ff' : '#c98842';

  const cx = 128;
  const by = 92 + bob;

  // Flowing mini-cape
  fillStrokePoly(ctx, [[cx - 10, by - 20], [cx - 32, by + 6], [cx - 14, by + 10], [cx - 4, by - 4]],
    linGrad(ctx, cx - 30, by - 16, cx, by + 10, [[0, tunicTop], [1, tunicBot]]), INK, 3.8);
  // Stylized torso
  fillStrokeRRect(ctx, cx - 20, by - 22, 40, 34, 13, linGrad(ctx, cx, by - 22, cx, by + 12, [[0, tunicTop], [1, tunicBot]]), INK, 4.2, true);
  // Leather belt & buckle
  fillStrokeRRect(ctx, cx - 20, by - 4, 40, 8, 3, '#5c381c', INK, 2.8);
  fillStrokeRRect(ctx, cx - 6, by - 6, 12, 12, 3, '#ffd859', INK, 2.5);
  // Expressive rounded head
  fillStrokeEllipse(ctx, cx, by - 42, 22, 21, radGrad(ctx, cx - 5, by - 48, 3, 24, [
    [0, '#ffecd4'], [0.65, '#f5c79d'], [1, '#cf9468'],
  ]), INK, 4.2);
  // Rosy cheek + glossy eyes
  fillStrokeEllipse(ctx, cx + 10, by - 36, 5, 3, 'rgba(245, 110, 100, 0.38)', undefined, 0);
  drawCartoonEye(ctx, cx + 4, by - 42, 5.2, 6.2, '#24151c');
  drawCartoonEye(ctx, cx + 15, by - 42, 4.4, 5.8, '#24151c');

  // Rarity Headgear
  if (rarity === 'legendary') {
    fillStrokePoly(ctx, [[cx - 22, by - 52], [cx - 16, by - 76], [cx - 6, by - 60], [cx, by - 82], [cx + 6, by - 60], [cx + 16, by - 76], [cx + 22, by - 52]],
      linGrad(ctx, cx, by - 80, cx, by - 52, [[0, '#fff7b0'], [0.55, '#f2b82e'], [1, '#a66508']]), INK, 4);
    fillStrokeCircle(ctx, cx, by - 59, 5, '#ff4747', INK, 2);
  } else if (rarity === 'epic') {
    fillStrokeEllipse(ctx, cx, by - 54, 24, 13, linGrad(ctx, cx, by - 68, cx, by - 42, [[0, '#e59eff'], [1, '#682496']]), INK, 4);
    fillStrokePoly(ctx, [[cx - 20, by - 52], [cx - 34, by - 76], [cx - 10, by - 60]], '#ffd859', INK, 3.2);
    fillStrokePoly(ctx, [[cx + 20, by - 52], [cx + 34, by - 76], [cx + 10, by - 60]], '#ffd859', INK, 3.2);
  } else if (rarity === 'rare') {
    ctx.beginPath();
    ctx.arc(cx, by - 49, 23, Math.PI * 1.05, Math.PI * -0.05, false);
    ctx.closePath();
    ctx.fillStyle = linGrad(ctx, cx, by - 72, cx, by - 46, [[0, '#91d2ff'], [1, '#1e5aa8']]);
    ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    fillStrokePoly(ctx, [[cx - 4, by - 66], [cx, by - 82], [cx + 10, by - 66]], '#eef8ff', INK, 3);
  } else {
    // Classic Ranger hood with feather
    ctx.beginPath();
    ctx.moveTo(cx - 25, by - 44);
    ctx.quadraticCurveTo(cx - 12, by - 74, cx + 22, by - 52);
    ctx.lineTo(cx + 22, by - 46);
    ctx.quadraticCurveTo(cx, by - 54, cx - 25, by - 44);
    ctx.closePath();
    ctx.fillStyle = linGrad(ctx, cx, by - 68, cx, by - 44, [[0, tunicTop], [1, tunicBot]]);
    ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    fillStrokeEllipse(ctx, cx - 18, by - 64, 9, 4.5, '#ffe066', INK, 2.5, -0.5);
  }

  // Glossy Curved Recurve Bow
  const bx = cx + 30;
  ctx.lineWidth = 11;
  ctx.strokeStyle = INK;
  ctx.beginPath(); ctx.arc(bx - 12, by - 20, 30, -Math.PI * 0.44, Math.PI * 0.44); ctx.stroke();
  ctx.lineWidth = 5.5;
  ctx.strokeStyle = bowCol;
  ctx.beginPath(); ctx.arc(bx - 12, by - 20, 30, -Math.PI * 0.44, Math.PI * 0.44); ctx.stroke();

  // Bowstring
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#fff9eb';
  ctx.beginPath();
  ctx.moveTo(bx - 4, by - 48);
  ctx.lineTo(bx - 10 - pull, by - 20);
  ctx.lineTo(bx - 4, by + 8);
  ctx.stroke();

  if (!flash) {
    fillStrokeRRect(ctx, bx - 10 - pull, by - 23, 44, 6, 3, '#f2d9b6', INK, 2.4);
    fillStrokePoly(ctx, [[bx + 30 - pull, by - 31], [bx + 48 - pull, by - 20], [bx + 30 - pull, by - 9]],
      tunicTop, INK, 2.8);
  } else {
    drawGlow(ctx, bx + 38, by - 20, 26, 'rgba(255, 240, 120, 0.85)');
    drawSparkleStar(ctx, bx + 38, by - 20, 20, '#ffffff');
  }
}

/* ============================================================================
 *  2. THÁP PHÁO (CANNON) — 5 Distinct Stylized Vector Artillery Bases
 * ==========================================================================*/

function drawCannonBase(ctx: CanvasRenderingContext2D, rarity: TowerRarityId, frameIdx: number) {
  drawSoftShadow(ctx, 128, 224, rarity === 'legendary' ? 96 : 84, 18, 0.38);

  if (rarity === 'common') {
    drawPlinth(ctx, 166, 208, 26, '#a6a095', '#78736b', '#474440');
    fillStrokeRRect(ctx, 50, 130, 156, 84, 14, linGrad(ctx, 50, 130, 206, 214, [
      [0, '#cfc9bd'], [0.5, '#a19c92'], [1, '#6b6760'],
    ]), INK, 4.5, true);
    drawSmoothStoneBlockRow(ctx, 54, 134, 148, 74, 4, 4, 'rgba(58,54,48,0.42)', 'rgba(255,252,244,0.38)');
    fillStrokeRRect(ctx, 38, 110, 180, 28, 11, linGrad(ctx, 38, 110, 38, 138, [
      [0, '#de9e5c'], [0.5, '#a66830'], [1, '#613917'],
    ]), INK, 4.5, true);
    drawRivets(ctx, [[54, 124], [90, 124], [166, 124], [202, 124]], '#d9dce6');
    // Glossy iron cannonballs
    for (const [cx, cy] of [[80, 200], [104, 200], [92, 180]] as const) {
      fillStrokeCircle(ctx, cx, cy, 13, radGrad(ctx, cx - 4, cy - 5, 2, 13, [
        [0, '#8d96ab'], [0.45, '#464a57'], [1, '#1e2026'],
      ]), INK, 3.8);
    }
    drawSmoothBanner(ctx, 44, 52, 60, '#f27870', '#cf3a34', '#7a1916', '#ffe27a', -1, frameIdx, 32, 20);
    return;
  }

  if (rarity === 'uncommon') {
    drawPlinth(ctx, 174, 206, 28, '#aba599', '#7d7870', '#484540', '#ffd459');
    fillStrokeRRect(ctx, 46, 126, 164, 86, 15, linGrad(ctx, 46, 126, 210, 212, [
      [0, '#d9d4c7'], [0.5, '#a6a094'], [1, '#6b675e'],
    ]), INK, 4.5, true);
    drawSmoothStoneBlockRow(ctx, 52, 132, 152, 74, 3, 4, 'rgba(60,55,48,0.38)', 'rgba(255,252,240,0.4)');
    // Heavy brass corner pillars
    fillStrokeRRect(ctx, 46, 126, 24, 86, 9, linGrad(ctx, 46, 126, 70, 126, [[0, '#fff09e'], [0.5, '#dba025'], [1, '#85580a']]), INK, 4);
    fillStrokeRRect(ctx, 186, 126, 24, 86, 9, linGrad(ctx, 186, 126, 210, 126, [[0, '#fff09e'], [0.5, '#dba025'], [1, '#85580a']]), INK, 4);
    // Emerald armored deck
    fillStrokeRRect(ctx, 34, 106, 188, 28, 12, linGrad(ctx, 34, 106, 34, 134, [
      [0, '#72e378'], [0.5, '#349940'], [1, '#1c5e25'],
    ]), INK, 4.5, true);
    drawRivets(ctx, [[52, 120], [88, 120], [168, 120], [204, 120]], '#ffe470');
    // Glossy giant bomb emblem
    fillStrokeCircle(ctx, 128, 170, 25, radGrad(ctx, 120, 160, 4, 26, [
      [0, '#858d9e'], [0.45, '#3b3e47'], [1, '#191a21'],
    ]), INK, 4.2);
    drawSmoothFlame(ctx, 128, 146, 8, '#ff5c1c', '#ffd942', '#fffbe0', frameIdx);
    drawSmoothBanner(ctx, 44, 42, 66, '#7bf07e', '#32a845', '#175e25', '#ffe27a', -1, frameIdx, 34, 22);
    return;
  }

  if (rarity === 'rare') {
    // Sloped Cobalt-Steel Siege Bunker with glowing blue braziers & portcullis
    drawPlinth(ctx, 186, 206, 28, '#9eb9d9', '#5a789c', '#2d4059', '#66d9ff');
    fillStrokePoly(ctx, [[38, 210], [56, 118], [200, 118], [218, 210]],
      linGrad(ctx, 56, 118, 200, 210, [[0, '#b5cce8'], [0.48, '#6584ab'], [1, '#314763']]), INK, 4.8);
    // Steel portcullis grate
    fillStrokeRRect(ctx, 98, 152, 60, 56, 10, '#182436', INK, 4);
    for (let x = 110; x <= 146; x += 12) {
      fillStrokeRRect(ctx, x, 154, 6, 52, 2, '#7d9ec4', undefined, 0);
    }
    fillStrokeRRect(ctx, 100, 176, 56, 6, 2, '#7d9ec4', undefined, 0);
    // Heavy steel cobalt shield turret rim
    fillStrokeRRect(ctx, 30, 102, 196, 28, 12, linGrad(ctx, 30, 102, 30, 130, [
      [0, '#80cfff'], [0.5, '#2b7de0'], [1, '#144282'],
    ]), INK, 4.5, true);
    drawRivets(ctx, [[48, 116], [88, 116], [128, 116], [168, 116], [208, 116]], '#e6f7ff');
    drawBrazier(ctx, 44, 96, '#29b6ff', '#8cebff', '#ffffff', frameIdx);
    drawBrazier(ctx, 212, 96, '#29b6ff', '#8cebff', '#ffffff', frameIdx + 2);
    return;
  }

  if (rarity === 'epic') {
    // Obsidian Dragon-Maw Magma Foundry with twin chimneys & glowing molten core
    drawGlow(ctx, 128, 168, 86, 'rgba(255, 106, 26, 0.35)');
    drawPlinth(ctx, 188, 206, 28, '#6e5285', '#3c2a4d', '#1d1226', '#ff8529');
    // Twin furnace smokestacks
    for (const sx of [34, 190]) {
      fillStrokeRRect(ctx, sx, 84, 32, 124, 10, linGrad(ctx, sx, 84, sx + 32, 84, [
        [0, '#785a91'], [0.5, '#3f2e4f'], [1, '#1f1529'],
      ]), INK, 4.5, true);
      drawSmoothFlame(ctx, sx + 16, 86, 11, '#ff471c', '#ffa629', '#fff6bf', frameIdx + (sx === 34 ? 0 : 2));
    }
    fillStrokeRRect(ctx, 56, 118, 144, 92, 16, linGrad(ctx, 56, 118, 200, 210, [
      [0, '#5d4275'], [0.5, '#2f203d'], [1, '#170f21'],
    ]), INK, 4.5, true);
    // Blazing molten furnace grate
    const hot = frameIdx % 2 === 0 ? '#ff6a1a' : '#ffc229';
    fillStrokeRRect(ctx, 80, 144, 96, 46, 12, '#1f0d0a', INK, 4);
    fillStrokeRRect(ctx, 86, 150, 84, 34, 8, linGrad(ctx, 128, 150, 128, 184, [
      [0, '#fff2a6'], [0.45, hot], [1, '#c92818'],
    ]), undefined, 0);
    for (const bx of [100, 124, 148]) {
      fillStrokeRRect(ctx, bx, 146, 8, 42, 3, '#2b1d36', undefined, 0);
    }
    // Amethyst spiked cornice
    fillStrokeRRect(ctx, 44, 100, 168, 28, 12, linGrad(ctx, 44, 100, 44, 128, [
      [0, '#e39eff'], [0.5, '#8c34bd'], [1, '#431463'],
    ]), INK, 4.5, true);
    drawSmoothCrystal(ctx, 128, 114, 14, 14, '#ff771c', '#fff0a6', '#a6280c', 3.2);
    return;
  }

  // LEGENDARY: Winged Imperial Sunburst Dreadnought with blazing ruby furnace core!
  const wy = Math.sin((frameIdx / 4) * Math.PI * 2) * 5;
  drawGlow(ctx, 128, 164, 96, 'rgba(255, 196, 66, 0.35)');
  for (const side of [-1, 1] as const) {
    ctx.save();
    ctx.translate(128 + side * 72, 138 + wy);
    ctx.scale(side, 1);
    fillStrokePoly(
      ctx,
      [[0, -10], [48, -28], [44, 18], [6, 30]],
      linGrad(ctx, 0, -26, 48, 28, [[0, '#fff7bd'], [0.5, '#ffca38'], [1, '#b06a0a']]),
      INK,
      4.5,
    );
    ctx.restore();
  }
  drawPlinth(ctx, 194, 206, 28, '#fffaf0', '#e3d0ad', '#998055', '#ffd84d');
  fillStrokeRRect(ctx, 48, 114, 160, 96, 18, linGrad(ctx, 48, 114, 208, 210, [
    [0, '#ffffff'], [0.5, '#f2e6cf'], [1, '#bda988'],
  ]), INK, 4.5, true);
  fillStrokeRRect(ctx, 48, 114, 28, 96, 9, linGrad(ctx, 48, 114, 76, 114, [[0, '#fff5a6'], [0.5, '#f0b024'], [1, '#995c08']]), INK, 4);
  fillStrokeRRect(ctx, 180, 114, 28, 96, 9, linGrad(ctx, 180, 114, 208, 114, [[0, '#fff5a6'], [0.5, '#f0b024'], [1, '#995c08']]), INK, 4);
  // Blazing ruby furnace core
  drawGlow(ctx, 128, 166, 44, 'rgba(255, 72, 56, 0.55)');
  fillStrokeCircle(ctx, 128, 166, 32, '#3d0e0e', INK, 4.5);
  fillStrokeCircle(ctx, 128, 166, 23, radGrad(ctx, 122, 158, 4, 24, [
    [0, '#ffffff'], [0.3, '#ffe275'], [0.68, frameIdx % 2 === 0 ? '#ff3d33' : '#ff7a29'], [1, '#8c1010'],
  ]), undefined, 0);
  fillStrokeRRect(ctx, 32, 94, 192, 30, 13, linGrad(ctx, 32, 94, 32, 124, [
    [0, '#fff5a6'], [0.5, '#f0b024'], [1, '#995c08'],
  ]), INK, 4.5, true);
  drawSmoothBanner(ctx, 38, 22, 74, '#ff8f85', '#d62e29', '#7d1212', '#ffe266', -1, frameIdx, 34, 24);
  drawSmoothBanner(ctx, 218, 22, 74, '#ff8f85', '#d62e29', '#7d1212', '#ffe266', 1, frameIdx + 2, 34, 24);
}

function drawCannonChar(ctx: CanvasRenderingContext2D, rarity: TowerRarityId, state: SpriteAnimState, frameIdx: number) {
  const isAtk = state === 'attack';
  const recoil = isAtk ? (frameIdx >= 8 && frameIdx <= 11 ? 15 : frameIdx >= 12 ? 6 : 0) : 0;
  const flash = isAtk && frameIdx >= 8 && frameIdx <= 10;

  const bTop =
    rarity === 'legendary' ? '#fff099' : rarity === 'epic' ? '#d48cff' : rarity === 'rare' ? '#9fd0ff' : rarity === 'uncommon' ? '#f5cf73' : '#858d9e';
  const bMid =
    rarity === 'legendary' ? '#f0b024' : rarity === 'epic' ? '#5e2f7d' : rarity === 'rare' ? '#456a96' : rarity === 'uncommon' ? '#bf802c' : '#4a4f5c';
  const bBot =
    rarity === 'legendary' ? '#8f5808' : rarity === 'epic' ? '#261136' : rarity === 'rare' ? '#1c2f47' : rarity === 'uncommon' ? '#633d0c' : '#22242b';
  const trimCol =
    rarity === 'legendary' ? '#ff4a42' : rarity === 'epic' ? '#ff9429' : rarity === 'rare' ? '#e8f7ff' : '#ffd859';

  // Stylized cartoon gunner crew behind cannon
  const gx = 84 - recoil * 0.4;
  const gy = 96;
  fillStrokeRRect(ctx, gx - 16, gy - 22, 32, 26, 10, linGrad(ctx, gx, gy - 22, gx, gy + 4, [
    [0, '#f26258'], [1, '#9c221d'],
  ]), INK, 4, true);
  fillStrokeEllipse(ctx, gx, gy - 38, 17, 16, radGrad(ctx, gx - 4, gy - 43, 2, 18, [
    [0, '#ffecd4'], [0.65, '#f5c79d'], [1, '#cf9468'],
  ]), INK, 4);
  drawCartoonEye(ctx, gx + 6, gy - 38, 4.4, 5.2, '#24151c');
  // Helmet
  ctx.beginPath();
  ctx.arc(gx, gy - 44, 18, Math.PI, 0, false);
  ctx.closePath();
  ctx.fillStyle = linGrad(ctx, gx, gy - 62, gx, gy - 44, [
    [0, rarity === 'legendary' ? '#fff5a6' : '#808aa1'],
    [1, rarity === 'legendary' ? '#b8760b' : '#303645'],
  ]);
  ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();

  // Sculpted Glossy Cannon Barrel
  const bx = 94 - recoil;
  const by = 64;
  if (rarity === 'rare') {
    // Dual-barrel twin siege cannon!
    for (const dy of [-8, 20]) {
      fillStrokeRRect(ctx, bx, by + dy, 92, 24, 10, linGrad(ctx, bx, by + dy, bx, by + dy + 24, [
        [0, bTop], [0.45, bMid], [1, bBot],
      ]), INK, 4.2, true);
      fillStrokeRRect(ctx, bx + 78, by + dy - 4, 20, 32, 7, linGrad(ctx, bx + 78, by + dy, bx + 78, by + dy + 26, [
        [0, '#ffffff'], [0.5, '#a8d5ff'], [1, '#3b5d85'],
      ]), INK, 4);
    }
  } else {
    const bh = rarity === 'legendary' ? 46 : rarity === 'epic' ? 42 : 36;
    fillStrokeRRect(ctx, bx, by, 96, bh, 15, linGrad(ctx, bx, by, bx, by + bh, [
      [0, bTop], [0.45, bMid], [1, bBot],
    ]), INK, 4.5, true);
    fillStrokeRRect(ctx, bx + 26, by - 4, 12, bh + 8, 5, trimCol, INK, 3.2);
    fillStrokeRRect(ctx, bx + 78, by - 6, 20, bh + 12, 7, linGrad(ctx, bx + 78, by - 4, bx + 78, by + bh + 4, [
      [0, '#fff2b0'], [0.5, trimCol], [1, '#5e2e0c'],
    ]), INK, 4);
  }
  // Sturdy wooden wheel mount
  fillStrokeCircle(ctx, bx + 30, 102, 18, radGrad(ctx, bx + 25, 97, 3, 19, [
    [0, '#e39e5b'], [0.55, '#9e622a'], [1, '#4f2d11'],
  ]), INK, 4.2);
  fillStrokeCircle(ctx, bx + 30, 102, 7, '#ffd859', INK, 2.5);

  if (flash) {
    drawGlow(ctx, bx + 114, by + 20, 36, 'rgba(255, 224, 102, 0.92)', 'rgba(255, 92, 26, 0)');
    drawSparkleStar(ctx, bx + 114, by + 20, 26, '#fffdf0');
  }
}

/* ============================================================================
 *  3. THÁP PHÉP (MAGE) — 5 Distinct Stylized Vector Arcane Sanctums
 * ==========================================================================*/

function drawMageBase(ctx: CanvasRenderingContext2D, rarity: TowerRarityId, frameIdx: number) {
  const floatY = Math.sin((frameIdx / 4) * Math.PI * 2) * 5;
  drawSoftShadow(ctx, 128, 224, rarity === 'legendary' ? 88 : 74, 16, 0.34);

  if (rarity === 'common') {
    drawPlinth(ctx, 134, 210, 24, '#ada79c', '#7a756c', '#4a4742');
    fillStrokePoly(ctx, [[72, 212], [86, 124], [170, 124], [184, 212]],
      linGrad(ctx, 82, 124, 174, 212, [[0, '#dcd6ca'], [0.5, '#aba59a'], [1, '#706c64']]), INK, 4.5);
    drawSmoothStoneBlockRow(ctx, 84, 130, 88, 76, 4, 3, 'rgba(58,54,48,0.4)', 'rgba(255,252,244,0.42)');
    // Rounded door
    fillStrokeRRect(ctx, 114, 178, 28, 34, 8, '#7a4d28', INK, 4);
    fillStrokeCircle(ctx, 128, 152, 11, radGrad(ctx, 126, 149, 2, 12, [
      [0, '#ffffff'], [0.45, '#5ad2ff'], [1, '#1c63ba'],
    ]), INK, 3.2);
    // Indigo wizard terrace
    fillStrokeRRect(ctx, 64, 108, 128, 24, 11, linGrad(ctx, 64, 108, 64, 132, [
      [0, '#859eff'], [0.5, '#4259c2'], [1, '#233075'],
    ]), INK, 4.5, true);
    return;
  }

  if (rarity === 'uncommon') {
    drawPlinth(ctx, 158, 206, 28, '#b5d4ba', '#698a6f', '#354f3a', '#54f08c');
    // Carved side stone buttresses
    fillStrokeRRect(ctx, 50, 146, 24, 66, 9, linGrad(ctx, 50, 146, 74, 212, [[0, '#c2d9c5'], [1, '#4c6650']]), INK, 4.2, true);
    fillStrokeRRect(ctx, 182, 146, 24, 66, 9, linGrad(ctx, 182, 146, 206, 212, [[0, '#c2d9c5'], [1, '#4c6650']]), INK, 4.2, true);
    // Main vaulted tower body
    fillStrokeRRect(ctx, 64, 118, 128, 94, 16, linGrad(ctx, 64, 118, 192, 212, [
      [0, '#e3f0e4'], [0.5, '#9ab59e'], [1, '#58705b'],
    ]), INK, 4.5, true);
    drawSmoothStoneBlockRow(ctx, 68, 124, 120, 82, 4, 3, 'rgba(42,64,46,0.4)', 'rgba(235,255,238,0.45)');
    // Glowing emerald stained-glass arch window
    drawGlow(ctx, 128, 168, 36, 'rgba(72, 245, 140, 0.56)');
    fillStrokePoly(ctx, [[106, 206], [106, 150], [128, 130], [150, 150], [150, 206]], '#153b24', INK, 4.2);
    fillStrokePoly(ctx, [[114, 202], [114, 154], [128, 138], [142, 154], [142, 202]],
      linGrad(ctx, 128, 138, 128, 202, [[0, '#eafff2'], [0.45, '#4be884'], [1, '#198042']]), undefined, 0);
    // Golden emerald cornice deck with rivets
    fillStrokeRRect(ctx, 48, 102, 160, 28, 12, linGrad(ctx, 48, 102, 48, 130, [
      [0, '#fff2a3'], [0.5, '#e0a226'], [1, '#85580a'],
    ]), INK, 4.5, true);
    drawRivets(ctx, [[64, 116], [96, 116], [160, 116], [192, 116]], '#fff6bf');
    drawSmoothCrystal(ctx, 128, 116, 12, 14, '#54f08c', '#eafff2', '#177542', 3);
    // Side mini floating emerald shards
    drawSmoothCrystal(ctx, 50, 74 + floatY, 9, 14, '#4be884', '#e8fff0', '#166e3a', 2.8);
    drawSmoothCrystal(ctx, 206, 74 - floatY, 9, 14, '#4be884', '#e8fff0', '#166e3a', 2.8);
    return;
  }

  if (rarity === 'rare') {
    // Frost Crystal Observatory — glossy icy columns + flanking floating crystals + frost ring!
    drawGlow(ctx, 128, 110, 82, 'rgba(90, 210, 255, 0.3)');
    drawPlinth(ctx, 164, 206, 28, '#cfeaff', '#75a8db', '#345a85', '#7be3ff');
    // Glossy ice citadel body
    fillStrokeRRect(ctx, 64, 118, 128, 92, 18, linGrad(ctx, 64, 118, 192, 210, [
      [0, '#e6f7ff'], [0.5, '#8ac6f5'], [1, '#3b73b5'],
    ]), INK, 4.5, true);
    // Tall glowing crystal arch core
    drawGlow(ctx, 128, 166, 36, 'rgba(110, 232, 255, 0.6)');
    fillStrokePoly(ctx, [[106, 206], [106, 150], [128, 128], [150, 150], [150, 206]],
      '#1a497d', INK, 4);
    fillStrokePoly(ctx, [[114, 202], [114, 154], [128, 138], [142, 154], [142, 202]],
      linGrad(ctx, 128, 138, 128, 202, [[0, '#ffffff'], [0.45, '#66e0ff'], [1, '#247ad6']]), undefined, 0);
    // Crowned frost terrace
    fillStrokeRRect(ctx, 46, 102, 164, 26, 12, linGrad(ctx, 46, 102, 46, 128, [
      [0, '#9ee0ff'], [0.5, '#2b7de0'], [1, '#144282'],
    ]), INK, 4.5, true);
    // Soft frost halo ring behind Mage (clear of hat!)
    ctx.save();
    ctx.strokeStyle = 'rgba(140, 235, 255, 0.72)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(128, 68, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    // Flanking floating ice gems
    drawSmoothCrystal(ctx, 44, 62 + floatY, 14, 24, '#47d4ff', '#e0faff', '#1766bd', 3.5);
    drawSmoothCrystal(ctx, 212, 62 - floatY, 14, 24, '#47d4ff', '#e0faff', '#1766bd', 3.5);
    return;
  }

  if (rarity === 'epic') {
    // Floating Void Amethyst Sanctum — levitating crystal monolith + energy beam + orbiting orbs!
    drawGlow(ctx, 128, 146, 86, 'rgba(217, 79, 255, 0.34)');
    drawPlinth(ctx, 168, 210, 24, '#8c5eb8', '#4c2670', '#230e36', '#eb7dff');
    // Pulsing levitation beam
    fillStrokeRRect(ctx, 110, 178, 36, 36, 12, linGrad(ctx, 128, 178, 128, 214, [
      [0, '#f7c2ff'], [0.5, '#cc47ff'], [1, 'rgba(204,71,255,0.2)'],
    ]), undefined, 0);
    // Floating inverted obsidian crystal base
    fillStrokePoly(ctx, [[64, 132 + floatY], [128, 200 + floatY], [192, 132 + floatY]],
      linGrad(ctx, 64, 132, 192, 200, [[0, '#783ca8'], [0.5, '#3e1a5e'], [1, '#1d0b2e']]), INK, 4.8);
    fillStrokePoly(ctx, [[88, 136 + floatY], [128, 180 + floatY], [168, 136 + floatY]],
      linGrad(ctx, 128, 136, 128, 180, [[0, '#ff9eff'], [0.5, '#b838f5'], [1, '#5a168a']]), undefined, 0);
    // Floating violet ring terrace
    fillStrokeRRect(ctx, 44, 108 + floatY, 168, 28, 14, linGrad(ctx, 44, 108 + floatY, 44, 136 + floatY, [
      [0, '#eb9eff'], [0.5, '#8c34bd'], [1, '#441463'],
    ]), INK, 4.5, true);
    drawSmoothCrystal(ctx, 128, 122 + floatY, 16, 16, '#ff66f5', '#ffe8ff', '#7d1799', 3.5);
    // Void halo ring + twin glossy orbiting orbs
    ctx.save();
    ctx.strokeStyle = 'rgba(224, 110, 255, 0.72)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(128, 70 + floatY * 0.4, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    fillStrokeCircle(ctx, 36, 78 - floatY, 15, radGrad(ctx, 31, 72 - floatY, 2, 15, [
      [0, '#ffffff'], [0.4, '#e678ff'], [1, '#681899'],
    ]), INK, 3.8);
    fillStrokeCircle(ctx, 220, 78 + floatY, 15, radGrad(ctx, 215, 72 + floatY, 2, 15, [
      [0, '#ffffff'], [0.4, '#e678ff'], [1, '#681899'],
    ]), INK, 3.8);
    drawSmoothCrystal(ctx, 60, 34 - floatY, 9, 15, '#e066ff', '#ffe6ff', '#6b1899', 2.8);
    drawSmoothCrystal(ctx, 196, 34 + floatY, 9, 15, '#e066ff', '#ffe6ff', '#6b1899', 2.8);
    return;
  }

  // LEGENDARY: Celestial Astral Cathedral — glowing golden floor sigil + rotating astrolabe + floating spires!
  drawGlow(ctx, 128, 134, 98, 'rgba(255, 224, 102, 0.42)');
  ctx.save();
  ctx.strokeStyle = '#ffe266';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(128, 222, 86, 16, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // Floating pearlescent marble crystal base
  fillStrokePoly(ctx, [[62, 130 + floatY], [128, 210 + floatY], [194, 130 + floatY]],
    linGrad(ctx, 62, 130, 194, 210, [[0, '#ffffff'], [0.5, '#f0e4cc'], [1, '#baa682']]), INK, 4.8);
  fillStrokePoly(ctx, [[88, 134 + floatY], [128, 188 + floatY], [168, 134 + floatY]],
    linGrad(ctx, 128, 134, 128, 188, [[0, '#fff9bd'], [0.5, '#ffd040'], [1, '#a6680a']]), undefined, 0);
  // Twin floating wing spires
  fillStrokePoly(ctx, [[22, 148 - floatY], [42, 82 - floatY], [58, 148 - floatY]],
    linGrad(ctx, 22, 82, 58, 148, [[0, '#ffffff'], [1, '#d6c3a1']]), INK, 4.2);
  fillStrokePoly(ctx, [[198, 148 - floatY], [214, 82 - floatY], [234, 148 - floatY]],
    linGrad(ctx, 198, 82, 234, 148, [[0, '#ffffff'], [1, '#d6c3a1']]), INK, 4.2);
  // Rotating golden astrolabe ring cleanly framing the Mage
  ctx.save();
  ctx.translate(128, 76 + floatY);
  ctx.rotate((frameIdx % 4) * 0.14 - 0.22);
  ctx.strokeStyle = '#ffd040';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(0, 0, 88, 48, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#fff9d6';
  ctx.lineWidth = 2.8;
  ctx.stroke();
  ctx.restore();
  // Grand golden terrace
  fillStrokeRRect(ctx, 40, 104 + floatY, 176, 30, 14, linGrad(ctx, 40, 104 + floatY, 40, 134 + floatY, [
    [0, '#fff7b0'], [0.5, '#f0b324'], [1, '#9c6008'],
  ]), INK, 4.5, true);
  drawSmoothCrystal(ctx, 128, 119 + floatY, 18, 18, '#4beeff', '#ffffff', '#1678c2', 3.5);
  drawSmoothCrystal(ctx, 48, 34 + floatY, 11, 17, '#ffe047', '#ffffff', '#b8760b', 3);
  drawSmoothCrystal(ctx, 208, 34 - floatY, 11, 17, '#ffe047', '#ffffff', '#b8760b', 3);
}

function drawMageChar(ctx: CanvasRenderingContext2D, rarity: TowerRarityId, state: SpriteAnimState, frameIdx: number) {
  const isAtk = state === 'attack';
  const floatAdd = rarity === 'epic' || rarity === 'legendary' ? Math.sin((frameIdx / 4) * Math.PI * 2) * 3 : 0;
  const bob = (isAtk ? -2 : Math.sin((frameIdx / 15) * Math.PI * 2) * 2.2) + floatAdd;
  const flash = isAtk && frameIdx >= 7 && frameIdx <= 11;

  const rTop =
    rarity === 'legendary' ? '#fffdf5' : rarity === 'epic' ? '#d48cff' : rarity === 'rare' ? '#6cbfff' : rarity === 'uncommon' ? '#6ae08c' : '#7a94ff';
  const rBot =
    rarity === 'legendary' ? '#cbb892' : rarity === 'epic' ? '#581c8a' : rarity === 'rare' ? '#1c4d9c' : rarity === 'uncommon' ? '#1f6e3c' : '#2a3a82';
  const orbHex =
    rarity === 'legendary' ? '#ffe85c' : rarity === 'epic' ? '#f57dff' : rarity === 'rare' ? '#5ad9ff' : rarity === 'uncommon' ? '#4be884' : '#6be4ff';

  const cx = 128;
  const by = 96 + bob;

  // Flowing wizard robe
  fillStrokePoly(ctx, [[cx - 24, by + 12], [cx - 16, by - 22], [cx + 16, by - 22], [cx + 24, by + 12]],
    linGrad(ctx, cx, by - 22, cx, by + 12, [[0, rTop], [1, rBot]]), INK, 4.2);
  fillStrokeRRect(ctx, cx - 5, by - 20, 10, 30, 4, rarity === 'legendary' ? '#ffe066' : 'rgba(255,255,255,0.45)', undefined, 0);
  // Head
  fillStrokeEllipse(ctx, cx, by - 40, 20, 19, radGrad(ctx, cx - 5, by - 46, 3, 21, [
    [0, '#ffecd4'], [0.65, '#f5c79d'], [1, '#cf9468'],
  ]), INK, 4.2);
  drawCartoonEye(ctx, cx + 4, by - 40, 4.8, 5.8, rarity === 'legendary' || rarity === 'epic' ? orbHex : '#24151c');
  drawCartoonEye(ctx, cx + 14, by - 40, 4.2, 5.2, rarity === 'legendary' || rarity === 'epic' ? orbHex : '#24151c');

  // Sweeping curved pointed wizard hat
  ctx.beginPath();
  ctx.moveTo(cx - 34, by - 48);
  ctx.quadraticCurveTo(cx, by - 56, cx + 34, by - 48);
  ctx.quadraticCurveTo(cx + 22, by - 66, cx + 6, by - 88);
  ctx.quadraticCurveTo(cx - 16, by - 66, cx - 34, by - 48);
  ctx.closePath();
  ctx.fillStyle = linGrad(ctx, cx, by - 88, cx, by - 46, [[0, rTop], [1, rBot]]);
  ctx.fill(); ctx.lineWidth = 4.2; ctx.strokeStyle = INK; ctx.stroke();
  if (rarity === 'legendary') {
    fillStrokeRRect(ctx, cx - 18, by - 56, 36, 8, 4, '#ffe066', INK, 2.5);
  }

  // Arcane Staff + Glowing Spell Orb
  const sx = cx + 34;
  fillStrokeRRect(ctx, sx - 4, by - 52, 8, 66, 4, linGrad(ctx, sx - 4, by - 52, sx + 4, by - 52, [
    [0, rarity === 'legendary' ? '#fff29e' : '#c78c52'],
    [1, rarity === 'legendary' ? '#9e620c' : '#5e3616'],
  ]), INK, 3.2);
  drawGlow(ctx, sx, by - 58, flash ? 34 : 22, `${orbHex}aa`, `${orbHex}00`);
  fillStrokeCircle(ctx, sx, by - 58, flash ? 16 : 12, radGrad(ctx, sx - 3, by - 62, 2, 16, [
    [0, '#ffffff'], [0.45, orbHex], [1, '#261742'],
  ]), INK, 3.5);
  if (flash) drawSparkleStar(ctx, sx, by - 58, 22, '#ffffff');
}

/* ============================================================================
 *  Public 256×256 Smooth Cartoon Vector API
 * ==========================================================================*/

export function renderVectorTowerBase256(
  typeId: TowerTypeId,
  rarity: TowerRarityId = 'uncommon',
  frameIdx = 0,
): HTMLCanvasElement {
  const [c, ctx] = makeVectorCanvas(VECTOR_SIZE);
  const f = ((Math.round(frameIdx) % 4) + 4) % 4;
  if (typeId === 'archer') drawArcherBase(ctx, rarity, f);
  else if (typeId === 'cannon') drawCannonBase(ctx, rarity, f);
  else drawMageBase(ctx, rarity, f);
  return c;
}

export function renderVectorTowerChar256(
  typeId: TowerTypeId,
  rarity: TowerRarityId = 'uncommon',
  state: SpriteAnimState = 'idle',
  frameIdx = 0,
): HTMLCanvasElement {
  const [c, ctx] = makeVectorCanvas(VECTOR_SIZE);
  const f = ((Math.round(frameIdx) % 15) + 15) % 15;
  if (typeId === 'archer') drawArcherChar(ctx, rarity, state, f);
  else if (typeId === 'cannon') drawCannonChar(ctx, rarity, state, f);
  else drawMageChar(ctx, rarity, state, f);
  return c;
}

export function renderVectorTowerComposite256(
  typeId: TowerTypeId,
  rarity: TowerRarityId = 'uncommon',
  frameIdx = 0,
): HTMLCanvasElement {
  const [c, ctx] = makeVectorCanvas(VECTOR_SIZE);
  const base = renderVectorTowerBase256(typeId, rarity, frameIdx % 4);
  const char = renderVectorTowerChar256(typeId, rarity, 'idle', frameIdx % 15);
  ctx.drawImage(base, 0, 0);
  ctx.drawImage(char, 0, 0);
  return c;
}
