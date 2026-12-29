/**
 * Modern Casual 2D Stylized / Cartoon Vector Environment Props & Tower Pad Engine (256×256).
 * Smooth anti-aliased rounded foliage, warm sandstone tower pads with runic bevels,
 * charming village buildings, crystals, and glowing campfire/lantern lighting —
 * matching modern Gold Tower Defense casual 2D aesthetics!
 */

import type { AssetPropId } from './assetManifest';
import {
  INK,
  VECTOR_SIZE,
  drawGlow,
  drawSmoothCrystal,
  drawSmoothFlame,
  drawSoftShadow,
  fillStrokeCircle,
  fillStrokeEllipse,
  fillStrokePoly,
  fillStrokeRRect,
  linGrad,
  makeVectorCanvas,
  radGrad,
} from './vectorDrawUtils';

export function renderVectorTowerPad256(): HTMLCanvasElement {
  const [c, ctx] = makeVectorCanvas(VECTOR_SIZE);
  // Warm grounded drop shadow
  drawSoftShadow(ctx, 128, 146, 108, 66, 0.36);

  // Outer carved golden-stone bevel base
  fillStrokeEllipse(ctx, 128, 138, 102, 58, linGrad(ctx, 128, 82, 128, 196, [
    [0, '#b58d5e'],
    [0.5, '#785634'],
    [1, '#47301b'],
  ]), INK, 5.5);

  // Top playable sandstone platform
  fillStrokeEllipse(ctx, 128, 126, 98, 54, radGrad(ctx, 114, 110, 8, 98, [
    [0, '#fff2cf'],
    [0.52, '#e0c088'],
    [1, '#b0864d'],
  ]), INK, 4.8);

  // Golden inner rune ring
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 226, 112, 0.85)';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.ellipse(128, 126, 72, 38, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Subtle dashed inner emblem
  ctx.save();
  ctx.setLineDash([12, 9]);
  ctx.strokeStyle = 'rgba(130, 88, 38, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(128, 126, 52, 26, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Golden cross rivets
  for (const [rx, ry] of [[128, 88], [128, 164], [58, 126], [198, 126]] as const) {
    fillStrokeCircle(ctx, rx, ry, 6, radGrad(ctx, rx - 2, ry - 2, 1, 6, [
      [0, '#fff8bf'], [0.5, '#f0b228'], [1, '#8c5409'],
    ]), INK, 2.5);
  }
  // Soft top-left sunlight gleam
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.ellipse(128, 126, 90, 48, 0, Math.PI * 1.12, Math.PI * 1.72);
  ctx.stroke();
  ctx.restore();
  return c;
}

function drawFluffyTree(
  ctx: CanvasRenderingContext2D,
  trunkCol: string,
  topCol: string,
  midCol: string,
  botCol: string,
  blossomDot?: string,
) {
  drawSoftShadow(ctx, 128, 224, 62, 15, 0.32);
  fillStrokePoly(ctx, [[106, 222], [116, 146], [140, 146], [150, 222]],
    linGrad(ctx, 108, 146, 148, 222, [[0, trunkCol], [1, '#4a2e1a']]), INK, 4.8);
  // Stylized multi-puff canopy
  for (const [cx, cy, r] of [[86, 134, 42], [170, 134, 42], [128, 140, 48], [98, 96, 42], [158, 96, 42], [128, 78, 50]] as const) {
    fillStrokeCircle(ctx, cx, cy, r, radGrad(ctx, cx - 12, cy - 16, 4, r * 1.15, [
      [0, topCol],
      [0.52, midCol],
      [1, botCol],
    ]), INK, 4.8);
  }
  if (blossomDot) {
    for (const [dx, dy] of [[96, 92], [146, 78], [164, 122], [112, 132], [126, 102]] as const) {
      fillStrokeCircle(ctx, dx, dy, 6.5, blossomDot, undefined, 0);
    }
  }
}

function drawPine(ctx: CanvasRenderingContext2D, topCol: string, midCol: string, botCol: string, snowCap = false) {
  drawSoftShadow(ctx, 128, 226, 56, 14, 0.32);
  fillStrokeRRect(ctx, 114, 178, 28, 48, 8, linGrad(ctx, 114, 178, 142, 178, [[0, '#a66b3c'], [1, '#593418']]), INK, 4.5);
  const tiers = [
    [194, 82, 116],
    [152, 68, 76],
    [110, 52, 34],
  ] as const;
  for (const [by, halfW, topY] of tiers) {
    fillStrokePoly(ctx, [[128 - halfW, by], [128, topY], [128 + halfW, by]],
      linGrad(ctx, 128, topY, 128, by, [[0, topCol], [0.55, midCol], [1, botCol]]), INK, 4.8);
    if (snowCap) {
      fillStrokePoly(ctx, [[128 - halfW * 0.54, topY + (by - topY) * 0.46], [128, topY], [128 + halfW * 0.54, topY + (by - topY) * 0.46], [128, topY + (by - topY) * 0.3]],
        linGrad(ctx, 128, topY, 128, topY + 34, [[0, '#ffffff'], [1, '#c9e8ff']]), INK, 3);
    }
  }
}

function drawProp(ctx: CanvasRenderingContext2D, id: AssetPropId, frameIdx: number) {
  switch (id) {
    case 'treeOak':
      drawFluffyTree(ctx, '#a66d3c', '#a3f06e', '#4bb340', '#236624');
      break;
    case 'treeBlossom':
      drawFluffyTree(ctx, '#8f5d42', '#ffd6ec', '#ff8cc2', '#b8427d', '#fff7fb');
      break;
    case 'autumnTree':
      drawFluffyTree(ctx, '#8f552b', '#ffe066', '#f28224', '#9e2e16', '#fff2b0');
      break;
    case 'swampWillow':
      drawFluffyTree(ctx, '#5c4d3e', '#99cc78', '#567844', '#2c4224');
      break;
    case 'treePine':
      drawPine(ctx, '#66d97c', '#298a4a', '#144d2a', false);
      break;
    case 'snowPine':
      drawPine(ctx, '#7ce0b2', '#2d826e', '#174740', true);
      break;
    case 'cactusSaguaro':
      drawSoftShadow(ctx, 128, 224, 42, 12, 0.3);
      fillStrokeRRect(ctx, 108, 72, 40, 152, 20, linGrad(ctx, 108, 72, 148, 72, [[0, '#85f07d'], [0.5, '#3aa347'], [1, '#1d5e28']]), INK, 4.8, true);
      fillStrokeRRect(ctx, 68, 122, 42, 24, 12, '#3aa347', INK, 4.5);
      fillStrokeRRect(ctx, 68, 92, 24, 52, 12, '#4cc458', INK, 4.5);
      fillStrokeRRect(ctx, 146, 138, 42, 24, 12, '#3aa347', INK, 4.5);
      fillStrokeRRect(ctx, 164, 104, 24, 56, 12, '#4cc458', INK, 4.5);
      break;
    case 'bushDaisy':
    case 'flowersTuft':
    case 'shrubStones':
    case 'fernsReeds':
      drawSoftShadow(ctx, 128, 174, 72, 22, 0.25);
      for (const [cx, cy, r] of [[84, 150, 32], [172, 150, 32], [128, 138, 40]] as const) {
        fillStrokeCircle(ctx, cx, cy, r, radGrad(ctx, cx - 8, cy - 12, 4, r, [
          [0, '#a3f06e'], [0.55, '#42ab3d'], [1, '#1e5e22'],
        ]), INK, 4.2);
      }
      if (id === 'bushDaisy' || id === 'flowersTuft') {
        for (const [fx, fy, col] of [[96, 132, '#fff5a6'], [134, 122, '#ff8cb8'], [160, 144, '#8ce8ff']] as const) {
          fillStrokeCircle(ctx, fx, fy, 11, col, INK, 2.5);
          fillStrokeCircle(ctx, fx, fy, 4.5, '#ffbb29', undefined, 0);
        }
      }
      break;
    case 'mushrooms':
      drawSoftShadow(ctx, 128, 186, 56, 16, 0.28);
      for (const [mx, my, s] of [[96, 172, 0.85], [156, 176, 0.72], [128, 166, 1.05]] as const) {
        fillStrokeRRect(ctx, mx - 11 * s, my - 26 * s, 22 * s, 40 * s, 8 * s, '#fff5e0', INK, 4);
        ctx.beginPath();
        ctx.ellipse(mx, my - 28 * s, 32 * s, 22 * s, 0, Math.PI, 0, false);
        ctx.closePath();
        ctx.fillStyle = linGrad(ctx, mx, my - 50 * s, mx, my - 24 * s, [[0, '#ff857a'], [0.5, '#db322c'], [1, '#851614']]);
        ctx.fill(); ctx.lineWidth = 4.2; ctx.strokeStyle = INK; ctx.stroke();
        fillStrokeCircle(ctx, mx - 10 * s, my - 36 * s, 4.5 * s, '#fff9eb', undefined, 0);
        fillStrokeCircle(ctx, mx + 12 * s, my - 32 * s, 3.8 * s, '#fff9eb', undefined, 0);
      }
      break;
    case 'crystalCluster':
      drawGlow(ctx, 128, 146, 76, 'rgba(92, 224, 255, 0.4)');
      drawSoftShadow(ctx, 128, 212, 56, 14, 0.34);
      drawSmoothCrystal(ctx, 90, 152, 20, 48, '#3ac9ff', '#e8fbff', '#165eb5', 4.2);
      drawSmoothCrystal(ctx, 164, 158, 18, 42, '#a35eff', '#f5e6ff', '#4b168c', 4.2);
      drawSmoothCrystal(ctx, 128, 124, 26, 72, '#5ad9ff', '#ffffff', '#185eb8', 4.5);
      break;
    case 'campfire':
      drawGlow(ctx, 128, 136, 72, 'rgba(255, 148, 46, 0.5)');
      fillStrokeRRect(ctx, 72, 156, 112, 20, 10, '#784824', INK, 4);
      fillStrokeRRect(ctx, 84, 144, 88, 18, 9, '#945d31', INK, 4);
      drawSmoothFlame(ctx, 128, 152, 24, '#ff4d1c', '#ffc229', '#fffdf0', frameIdx);
      break;
    case 'lanternPost':
      drawSoftShadow(ctx, 128, 224, 34, 10, 0.32);
      fillStrokeRRect(ctx, 118, 72, 20, 152, 7, '#754b28', INK, 4.2);
      fillStrokeRRect(ctx, 118, 66, 62, 16, 7, '#8f5d34', INK, 4);
      drawGlow(ctx, 168, 106, 48, 'rgba(255, 222, 102, 0.65)');
      fillStrokeRRect(ctx, 152, 82, 32, 42, 10, linGrad(ctx, 168, 82, 168, 124, [[0, '#fffdf0'], [0.5, '#ffcf4d'], [1, '#e07b1a']]), INK, 4);
      break;
    case 'cottageHut':
      drawSoftShadow(ctx, 128, 222, 78, 16, 0.34);
      fillStrokeRRect(ctx, 56, 122, 144, 96, 14, linGrad(ctx, 56, 122, 200, 218, [[0, '#fff5dc'], [1, '#cbb38a']]), INK, 4.8, true);
      fillStrokePoly(ctx, [[36, 130], [128, 56], [220, 130]],
        linGrad(ctx, 128, 56, 128, 130, [[0, '#ff8570'], [0.5, '#d13d2e'], [1, '#821c16']]), INK, 5);
      fillStrokeRRect(ctx, 108, 162, 40, 56, 10, '#854e24', INK, 4);
      fillStrokeCircle(ctx, 138, 192, 4, '#ffd859', INK, 2);
      fillStrokeRRect(ctx, 68, 144, 28, 28, 7, '#ffe07a', INK, 3.5);
      break;
    case 'windmill':
      drawSoftShadow(ctx, 128, 222, 66, 15, 0.32);
      fillStrokePoly(ctx, [[82, 218], [98, 96], [158, 96], [174, 218]],
        linGrad(ctx, 90, 96, 166, 218, [[0, '#fff2d6'], [1, '#bda47a']]), INK, 4.8);
      fillStrokePoly(ctx, [[90, 100], [128, 56], [166, 100]], '#d63e34', INK, 4.5);
      ctx.save();
      ctx.translate(128, 106);
      ctx.rotate((frameIdx * Math.PI) / 4);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        fillStrokeRRect(ctx, -9, -76, 18, 66, 6, '#f5d9a3', INK, 3.8);
      }
      fillStrokeCircle(ctx, 0, 0, 12, '#784824', INK, 3.8);
      ctx.restore();
      break;
    case 'pumpkinPatch':
      drawSoftShadow(ctx, 128, 178, 78, 22, 0.28);
      for (const [px, py, r] of [[86, 156, 28], [168, 158, 26], [128, 148, 34]] as const) {
        fillStrokeEllipse(ctx, px, py, r * 1.15, r * 0.85, radGrad(ctx, px - 8, py - 10, 4, r * 1.2, [
          [0, '#ffc05c'], [0.55, '#f07418'], [1, '#993409'],
        ]), INK, 4.2);
        fillStrokeRRect(ctx, px - 5, py - r, 10, 16, 4, '#429e38', INK, 3);
      }
      break;
    case 'lilyPond':
      fillStrokeEllipse(ctx, 128, 144, 102, 54, radGrad(ctx, 114, 128, 8, 102, [
        [0, '#a6f2ff'], [0.55, '#349de0'], [1, '#1b5a96'],
      ]), INK, 4.8);
      fillStrokeEllipse(ctx, 98, 138, 24, 12, '#5ad45e', INK, 3);
      fillStrokeEllipse(ctx, 158, 150, 20, 10, '#44b84a', INK, 3);
      fillStrokeCircle(ctx, 100, 132, 9, '#ff99cc', INK, 2.5);
      break;
    case 'lavaRock':
      drawGlow(ctx, 128, 156, 68, 'rgba(255, 100, 32, 0.42)');
      fillStrokePoly(ctx, [[56, 212], [78, 106], [134, 82], [186, 118], [202, 212]],
        linGrad(ctx, 64, 84, 194, 212, [[0, '#6e525c'], [0.55, '#36242c'], [1, '#1b1116']]), INK, 4.8);
      ctx.strokeStyle = '#ff7b24'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(116, 114); ctx.lineTo(132, 156); ctx.lineTo(118, 200); ctx.stroke();
      break;
    case 'ruin':
    case 'obelisk':
      drawSoftShadow(ctx, 128, 222, 48, 13, 0.34);
      fillStrokePoly(ctx, [[90, 218], [96, 86], [128, 48], [160, 86], [166, 218]],
        linGrad(ctx, 92, 52, 164, 218, [[0, '#e8e3d8'], [0.55, '#a8a296'], [1, '#66615a']]), INK, 4.8);
      drawSmoothCrystal(ctx, 128, 126, 10, 16, '#5ad9ff', '#ffffff', '#1b66ba', 2.8);
      break;
    default: {
      // Rounded mossy boulders, benches, stumps, wells, tents, fences & haystacks
      drawSoftShadow(ctx, 128, 212, 62, 16, 0.32);
      if (id === 'haystack') {
        fillStrokeEllipse(ctx, 128, 162, 68, 52, radGrad(ctx, 110, 138, 6, 72, [
          [0, '#fff29e'], [0.55, '#e8b030'], [1, '#9c6610'],
        ]), INK, 4.8);
      } else if (id === 'scoutTent') {
        fillStrokePoly(ctx, [[46, 206], [128, 92], [210, 206]],
          linGrad(ctx, 128, 92, 128, 206, [[0, '#fff4d6'], [1, '#c9b082']]), INK, 4.8);
        fillStrokePoly(ctx, [[104, 206], [128, 140], [152, 206]], '#4a3222', INK, 3.8);
      } else if (id === 'fence' || id === 'signpostLogs') {
        fillStrokeRRect(ctx, 56, 128, 144, 18, 8, '#c78a4a', INK, 4);
        fillStrokeRRect(ctx, 56, 162, 144, 18, 8, '#b37639', INK, 4);
        fillStrokeRRect(ctx, 68, 102, 22, 108, 7, '#8f5829', INK, 4.2);
        fillStrokeRRect(ctx, 166, 102, 22, 108, 7, '#8f5829', INK, 4.2);
      } else if (id === 'wishingWell') {
        fillStrokeRRect(ctx, 74, 146, 108, 68, 14, linGrad(ctx, 74, 146, 182, 214, [[0, '#d9d4c7'], [1, '#787268']]), INK, 4.8, true);
        fillStrokeRRect(ctx, 84, 72, 14, 80, 5, '#85532b', INK, 3.8);
        fillStrokeRRect(ctx, 158, 72, 14, 80, 5, '#85532b', INK, 3.8);
        fillStrokePoly(ctx, [[56, 92], [128, 42], [200, 92]], '#d13d2e', INK, 4.8);
      } else if (id === 'logStump') {
        fillStrokeEllipse(ctx, 128, 174, 58, 36, linGrad(ctx, 128, 138, 128, 210, [[0, '#b57842'], [1, '#5e3819']]), INK, 4.6);
        fillStrokeEllipse(ctx, 128, 148, 52, 22, '#f0cc96', INK, 4);
      } else {
        // Cozy mossy stylized boulder / stone bench
        fillStrokeEllipse(ctx, 128, 168, 64, 46, radGrad(ctx, 108, 146, 8, 68, [
          [0, '#e3e0d8'], [0.55, '#a19d94'], [1, '#5e5b54'],
        ]), INK, 4.8);
        fillStrokeEllipse(ctx, 114, 136, 28, 12, '#62cc56', undefined, 0, -0.2);
      }
      break;
    }
  }
}

export function renderVectorProp256(propId: AssetPropId, frameIdx = 0): HTMLCanvasElement {
  const [c, ctx] = makeVectorCanvas(VECTOR_SIZE);
  drawProp(ctx, propId, frameIdx);
  return c;
}
