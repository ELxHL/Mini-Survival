/**
 * Hand-Drawn 2D Cel-Shading Environment Props & Tower Pad Engine (256×256).
 * Inspired by Kingdom Rush / Gold Tower Defense:
 *  - Asymmetric scalloped organic silhouettes (no bare circles or straight triangles)
 *  - Hard 3-band hue-shifted cel shading (warm top-left highlight → rich mid → cool shadow)
 *  - Variable espresso ink weight (bold outer contour + fine interior seams/bark/cracks)
 *  - Weathered stone tower pads with carved flagstones, moss tufts, rune bevel & cast shadow
 */

import type { AssetPropId } from './assetManifest';
import {
  VECTOR_SIZE,
  drawGlow,
  drawSmoothCrystal,
  drawSmoothFlame,
  drawSparkleStar,
  fillStrokeCircle,
  fillStrokeEllipse,
  fillStrokePoly,
  fillStrokeRRect,
  linGrad,
  makeVectorCanvas,
  radGrad,
} from './vectorDrawUtils';

const PROP_INK = '#1d151b';

function drawCastShadow(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, alpha = 0.34) {
  ctx.save();
  ctx.fillStyle = `rgba(18, 28, 30, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(cx + 9, cy + 3, rx, ry, 0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(14, 22, 24, ${alpha * 0.55})`;
  ctx.beginPath();
  ctx.ellipse(cx + 3, cy + 1, rx * 0.72, ry * 0.68, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function traceAndFillClippedCel(
  ctx: CanvasRenderingContext2D,
  tracePath: () => void,
  midFill: string | CanvasGradient,
  drawBands: () => void,
  strokeW = 4.8,
  inkColor = PROP_INK,
) {
  tracePath();
  ctx.fillStyle = midFill;
  ctx.fill();

  ctx.save();
  tracePath();
  ctx.clip();
  drawBands();
  ctx.restore();

  tracePath();
  ctx.lineWidth = strokeW;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = inkColor;
  ctx.stroke();
}

export function renderVectorTowerPad256(): HTMLCanvasElement {
  const [c, ctx] = makeVectorCanvas(VECTOR_SIZE);

  // Directional bottom-right cast ground shadow
  drawCastShadow(ctx, 130, 148, 108, 62, 0.38);

  // Outer carved stone skirt/rim (raised plinth thickness)
  const traceSkirt = () => {
    ctx.beginPath();
    ctx.moveTo(26, 132);
    ctx.bezierCurveTo(24, 174, 72, 198, 128, 199);
    ctx.bezierCurveTo(186, 199, 232, 174, 230, 132);
    ctx.bezierCurveTo(230, 94, 184, 74, 128, 74);
    ctx.bezierCurveTo(72, 74, 26, 94, 26, 132);
    ctx.closePath();
  };
  traceAndFillClippedCel(
    ctx,
    traceSkirt,
    '#8A7765',
    () => {
      // Cool shadow side right/bottom
      ctx.fillStyle = '#564959';
      ctx.beginPath();
      ctx.ellipse(164, 162, 110, 56, -0.1, 0, Math.PI * 2);
      ctx.fill();
      // Vertical masonry skirt cracks
      ctx.strokeStyle = 'rgba(35, 20, 16, 0.55)';
      ctx.lineWidth = 2.6;
      for (const sx of [56, 94, 136, 176, 206]) {
        ctx.beginPath();
        ctx.moveTo(sx, 148);
        ctx.lineTo(sx + (sx > 128 ? 4 : -3), 192);
        ctx.stroke();
      }
      // Subtle moss at skirt base
      ctx.fillStyle = '#4B9639';
      ctx.beginPath();
      ctx.ellipse(58, 174, 22, 10, 0.32, 0, Math.PI * 2);
      ctx.ellipse(198, 170, 18, 9, -0.3, 0, Math.PI * 2);
      ctx.fill();
    },
    5.2,
  );

  // Top weathered sandstone platform (irregular hand-chiseled oval)
  const traceTop = () => {
    ctx.beginPath();
    ctx.moveTo(31, 124);
    ctx.bezierCurveTo(32, 89, 76, 70, 128, 70);
    ctx.bezierCurveTo(182, 70, 226, 90, 225, 124);
    ctx.bezierCurveTo(224, 159, 182, 181, 128, 181);
    ctx.bezierCurveTo(74, 181, 31, 159, 31, 124);
    ctx.closePath();
  };
  traceAndFillClippedCel(
    ctx,
    traceTop,
    '#E0BF86',
    () => {
      // Warm sunlit top-left band
      ctx.fillStyle = '#FAEBCA';
      ctx.beginPath();
      ctx.ellipse(104, 108, 86, 46, -0.14, 0, Math.PI * 2);
      ctx.fill();

      // Cool shaded bottom-right crescent
      ctx.fillStyle = '#B5926A';
      ctx.beginPath();
      ctx.ellipse(174, 156, 72, 34, -0.12, 0, Math.PI * 2);
      ctx.fill();

      // Hand-inked radial flagstone joints & weathered hairline cracks
      ctx.strokeStyle = 'rgba(58, 38, 24, 0.56)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(128, 125, 72, 38, 0, 0, Math.PI * 2);
      ctx.stroke();

      const spokes = [0.22, 1.05, 1.92, 2.75, 3.6, 4.48, 5.4];
      for (const a of spokes) {
        ctx.beginPath();
        ctx.moveTo(128 + Math.cos(a) * 50, 125 + Math.sin(a) * 26);
        ctx.lineTo(128 + Math.cos(a) * 96, 125 + Math.sin(a) * 54);
        ctx.stroke();
      }
      // Hairline cracks
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(76, 112); ctx.lineTo(86, 118); ctx.lineTo(82, 126);
      ctx.moveTo(170, 146); ctx.lineTo(182, 142); ctx.lineTo(188, 150);
      ctx.moveTo(118, 82); ctx.lineTo(124, 92); ctx.lineTo(119, 98);
      ctx.stroke();

      // Subtle warm highlight bevel on sunlit inner stones
      ctx.strokeStyle = 'rgba(255, 252, 232, 0.72)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(128, 125, 91, 49, 0, Math.PI * 1.08, Math.PI * 1.72);
      ctx.stroke();

      // Subtle carved golden emblem ring in center
      ctx.strokeStyle = 'rgba(242, 186, 52, 0.85)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(128, 125, 48, 25, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Tiny recessed stone diamond center
      ctx.fillStyle = '#C9A875';
      ctx.beginPath();
      ctx.ellipse(128, 125, 44, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E8CF9E';
      ctx.beginPath();
      ctx.ellipse(122, 121, 32, 15, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crossed construction swords mark in warm bronze
      ctx.strokeStyle = 'rgba(130, 86, 36, 0.42)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(114, 118); ctx.lineTo(142, 132);
      ctx.moveTo(142, 118); ctx.lineTo(114, 132);
      ctx.stroke();
    },
    4.6,
  );

  // Brass corner rivets around flagstone rim
  for (const [rx, ry] of [[128, 86], [128, 165], [56, 125], [200, 125]] as const) {
    fillStrokeCircle(
      ctx,
      rx,
      ry,
      6.2,
      radGrad(ctx, rx - 2, ry - 2, 1, 6.2, [
        [0, '#FFF8BE'],
        [0.48, '#EFA822'],
        [1, '#8A4E08'],
      ]),
      PROP_INK,
      2.6,
    );
  }

  // Hand-drawn creeping moss tufts hugging rim cracks
  for (const [mx, my, rx, ry, rot] of [
    [60, 156, 17, 9, 0.25],
    [194, 102, 15, 8, -0.35],
    [88, 172, 13, 7, 0.1],
  ] as const) {
    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(rot);
    traceAndFillClippedCel(
      ctx,
      () => {
        ctx.beginPath();
        ctx.moveTo(-rx, 2);
        ctx.bezierCurveTo(-rx, -ry * 1.1, -rx * 0.2, -ry * 1.2, 0, -ry * 0.65);
        ctx.bezierCurveTo(rx * 0.25, -ry * 1.3, rx * 0.9, -ry * 0.9, rx, 2);
        ctx.quadraticCurveTo(0, ry * 0.95, -rx, 2);
        ctx.closePath();
      },
      '#539B3E',
      () => {
        ctx.fillStyle = '#87CA56';
        ctx.beginPath();
        ctx.ellipse(-rx * 0.25, -ry * 0.45, rx * 0.55, ry * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#245732';
        ctx.fillRect(-rx, 1, rx * 2, ry);
      },
      2.8,
    );
    ctx.restore();
  }

  return c;
}

function drawScallopedCanopy(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scaleX: number,
  scaleY: number,
  litCol: string,
  midCol: string,
  shadeCol: string,
  deepCol: string,
  blossomDot?: string,
) {
  const traceOutline = () => {
    ctx.beginPath();
    ctx.moveTo(cx - 72 * scaleX, cy + 18 * scaleY);
    ctx.bezierCurveTo(cx - 94 * scaleX, cy - 2 * scaleY, cx - 80 * scaleX, cy - 38 * scaleY, cx - 54 * scaleX, cy - 38 * scaleY);
    ctx.bezierCurveTo(cx - 56 * scaleX, cy - 68 * scaleY, cx - 22 * scaleX, cy - 86 * scaleY, cx - 4 * scaleX, cy - 78 * scaleY);
    ctx.bezierCurveTo(cx + 12 * scaleX, cy - 96 * scaleY, cx + 52 * scaleX, cy - 82 * scaleY, cx + 54 * scaleX, cy - 52 * scaleY);
    ctx.bezierCurveTo(cx + 88 * scaleX, cy - 50 * scaleY, cx + 96 * scaleX, cy - 10 * scaleY, cx + 76 * scaleX, cy + 16 * scaleY);
    ctx.bezierCurveTo(cx + 84 * scaleX, cy + 44 * scaleY, cx + 44 * scaleX, cy + 56 * scaleY, cx + 22 * scaleX, cy + 42 * scaleY);
    ctx.bezierCurveTo(cx + 4 * scaleX, cy + 62 * scaleY, cx - 38 * scaleX, cy + 58 * scaleY, cx - 48 * scaleX, cy + 38 * scaleY);
    ctx.bezierCurveTo(cx - 74 * scaleX, cy + 48 * scaleY, cx - 82 * scaleX, cy + 32 * scaleY, cx - 72 * scaleX, cy + 18 * scaleY);
    ctx.closePath();
  };

  traceAndFillClippedCel(
    ctx,
    traceOutline,
    midCol,
    () => {
      // Deep cool underside shadow lobe
      ctx.fillStyle = deepCol;
      ctx.beginPath();
      ctx.ellipse(cx + 18 * scaleX, cy + 34 * scaleY, 92 * scaleX, 34 * scaleY, -0.06, 0, Math.PI * 2);
      ctx.fill();

      // Secondary shade mass on right/lower cluster
      ctx.fillStyle = shadeCol;
      ctx.beginPath();
      ctx.ellipse(cx + 42 * scaleX, cy + 4 * scaleY, 56 * scaleX, 46 * scaleY, 0.15, 0, Math.PI * 2);
      ctx.ellipse(cx - 10 * scaleX, cy + 22 * scaleY, 58 * scaleX, 26 * scaleY, 0, 0, Math.PI * 2);
      ctx.fill();

      // Hard warm sunlit top-left leaf puffs
      ctx.fillStyle = litCol;
      ctx.beginPath();
      ctx.ellipse(cx - 32 * scaleX, cy - 42 * scaleY, 34 * scaleX, 24 * scaleY, -0.25, 0, Math.PI * 2);
      ctx.ellipse(cx + 16 * scaleX, cy - 58 * scaleY, 30 * scaleX, 20 * scaleY, 0.1, 0, Math.PI * 2);
      ctx.ellipse(cx - 56 * scaleX, cy - 10 * scaleY, 22 * scaleX, 18 * scaleY, -0.35, 0, Math.PI * 2);
      ctx.fill();

      // Thin hand-inked internal leaf cluster scalloped arcs
      ctx.strokeStyle = 'rgba(26, 22, 18, 0.42)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx - 24 * scaleX, cy - 12 * scaleY, 26 * scaleX, 0.25, Math.PI * 0.92);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 28 * scaleX, cy - 18 * scaleY, 24 * scaleX, 0.18, Math.PI * 0.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx - 4 * scaleX, cy + 16 * scaleY, 22 * scaleX, 0.15, Math.PI * 0.88);
      ctx.stroke();

      // Subtle sunlit rim flecks along top-left edge
      ctx.fillStyle = 'rgba(255, 255, 215, 0.35)';
      ctx.beginPath();
      ctx.ellipse(cx - 42 * scaleX, cy - 56 * scaleY, 16 * scaleX, 7 * scaleY, -0.5, 0, Math.PI * 2);
      ctx.fill();

      if (blossomDot) {
        for (const [dx, dy, r] of [
          [-34, -36, 7.5],
          [18, -50, 8],
          [48, -14, 7],
          [-48, 8, 6.5],
          [6, 12, 7.2],
          [32, 26, 6],
        ] as const) {
          fillStrokeCircle(ctx, cx + dx * scaleX, cy + dy * scaleY, r, blossomDot, 'rgba(70, 28, 42, 0.35)', 1.5);
        }
      }
    },
    5.2,
  );
}

function drawFlaredTrunk(ctx: CanvasRenderingContext2D, baseY: number, topY: number, trunkLit: string, trunkMid: string, trunkDark: string) {
  const traceTrunk = () => {
    ctx.beginPath();
    ctx.moveTo(92, baseY);
    ctx.bezierCurveTo(106, baseY - 12, 114, topY + 34, 108, topY);
    ctx.lineTo(148, topY);
    ctx.bezierCurveTo(142, topY + 34, 148, baseY - 14, 168, baseY - 2);
    ctx.quadraticCurveTo(150, baseY + 6, 138, baseY - 2);
    ctx.quadraticCurveTo(126, baseY + 8, 116, baseY - 1);
    ctx.quadraticCurveTo(102, baseY + 6, 92, baseY);
    ctx.closePath();
  };
  traceAndFillClippedCel(
    ctx,
    traceTrunk,
    trunkMid,
    () => {
      // Shaded right bark plane
      ctx.fillStyle = trunkDark;
      ctx.fillRect(128, topY - 4, 48, baseY - topY + 14);
      // Warm sunlit left rim sliver
      ctx.fillStyle = trunkLit;
      ctx.beginPath();
      ctx.moveTo(104, topY);
      ctx.quadraticCurveTo(116, (topY + baseY) * 0.5, 98, baseY);
      ctx.lineTo(110, baseY);
      ctx.quadraticCurveTo(124, (topY + baseY) * 0.5, 115, topY);
      ctx.closePath();
      ctx.fill();
      // Bark grain ink lines
      ctx.strokeStyle = 'rgba(35, 20, 16, 0.52)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(120, topY + 14); ctx.quadraticCurveTo(116, baseY - 28, 112, baseY - 8);
      ctx.moveTo(136, topY + 18); ctx.quadraticCurveTo(140, baseY - 24, 146, baseY - 6);
      ctx.stroke();
    },
    4.8,
  );
}

function drawFluffyTree(
  ctx: CanvasRenderingContext2D,
  trunkLit: string,
  trunkMid: string,
  trunkDark: string,
  litCol: string,
  midCol: string,
  shadeCol: string,
  deepCol: string,
  blossomDot?: string,
) {
  drawCastShadow(ctx, 130, 224, 68, 16, 0.36);
  drawFlaredTrunk(ctx, 224, 136, trunkLit, trunkMid, trunkDark);
  // Subtle mossy root tufts grounding the tree
  fillStrokeEllipse(ctx, 98, 222, 16, 8, '#4F9E3A', PROP_INK, 2.8, -0.2);
  fillStrokeEllipse(ctx, 158, 222, 15, 7.5, '#337538', PROP_INK, 2.8, 0.2);
  drawScallopedCanopy(ctx, 128, 108, 1.0, 1.0, litCol, midCol, shadeCol, deepCol, blossomDot);
}

function drawPine(ctx: CanvasRenderingContext2D, litCol: string, midCol: string, shadeCol: string, deepCol: string, snowCap = false) {
  drawCastShadow(ctx, 130, 226, 62, 15, 0.36);
  drawFlaredTrunk(ctx, 226, 174, '#BA804B', '#87512A', '#47251A');

  const tiers = [
    { by: 196, hw: 86, topY: 112 },
    { by: 152, hw: 70, topY: 68 },
    { by: 108, hw: 52, topY: 26 },
  ];
  for (const { by, hw, topY } of tiers) {
    const traceTier = () => {
      ctx.beginPath();
      ctx.moveTo(128 - 4, topY);
      ctx.bezierCurveTo(128 + hw * 0.32, topY + (by - topY) * 0.36, 128 + hw * 0.72, topY + (by - topY) * 0.74, 128 + hw, by - 4);
      // Scalloped drooping bough tips along bottom edge
      ctx.quadraticCurveTo(128 + hw * 0.72, by + 12, 128 + hw * 0.44, by - 2);
      ctx.quadraticCurveTo(128 + hw * 0.16, by + 14, 128 - hw * 0.1, by);
      ctx.quadraticCurveTo(128 - hw * 0.42, by + 14, 128 - hw * 0.68, by - 2);
      ctx.quadraticCurveTo(128 - hw * 0.88, by + 8, 128 - hw, by - 2);
      ctx.bezierCurveTo(128 - hw * 0.72, topY + (by - topY) * 0.72, 128 - hw * 0.32, topY + (by - topY) * 0.34, 128 - 4, topY);
      ctx.closePath();
    };
    traceAndFillClippedCel(
      ctx,
      traceTier,
      midCol,
      () => {
        // Cool right-hand shadow wedge
        ctx.fillStyle = shadeCol;
        ctx.beginPath();
        ctx.moveTo(124, topY);
        ctx.lineTo(128 + hw + 10, by + 20);
        ctx.lineTo(118, by + 20);
        ctx.closePath();
        ctx.fill();
        // Deep underside band
        ctx.fillStyle = deepCol;
        ctx.fillRect(128 - hw - 6, by - 14, hw * 2 + 12, 28);
        // Warm sunlit left rim wedge
        ctx.fillStyle = litCol;
        ctx.beginPath();
        ctx.moveTo(124, topY);
        ctx.quadraticCurveTo(128 - hw * 0.45, topY + (by - topY) * 0.45, 128 - hw + 4, by - 4);
        ctx.lineTo(128 - hw * 0.36, by - 14);
        ctx.closePath();
        ctx.fill();

        if (snowCap) {
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.moveTo(124, topY);
          ctx.quadraticCurveTo(128 - hw * 0.35, topY + 24, 128 - hw * 0.56, topY + 34);
          ctx.quadraticCurveTo(128 - hw * 0.24, topY + 24, 128, topY + 30);
          ctx.quadraticCurveTo(128 + hw * 0.22, topY + 22, 128 + hw * 0.52, topY + 34);
          ctx.quadraticCurveTo(128 + hw * 0.28, topY + 18, 124, topY);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#BCE0FA';
          ctx.fillRect(124, topY, hw * 0.6, 38);
        }
      },
      4.8,
    );
  }
}

function drawMossyBush(ctx: CanvasRenderingContext2D, withFlowers: boolean, isFerns = false) {
  drawCastShadow(ctx, 130, 178, 72, 18, 0.28);
  if (isFerns) {
    // Organic spiky fern frond cluster
    for (const [ang, len, col] of [
      [-1.05, 62, '#347A38'],
      [-0.55, 74, '#4CA33E'],
      [0.05, 78, '#80D94F'],
      [0.58, 68, '#4CA33E'],
      [1.08, 56, '#276138'],
    ] as const) {
      ctx.save();
      ctx.translate(128, 176);
      ctx.rotate(ang);
      traceAndFillClippedCel(
        ctx,
        () => {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(-18, -len * 0.55, 0, -len);
          ctx.quadraticCurveTo(18, -len * 0.55, 0, 0);
          ctx.closePath();
        },
        col,
        () => {
          ctx.strokeStyle = 'rgba(255, 255, 200, 0.45)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(0, -6);
          ctx.lineTo(0, -len * 0.85);
          ctx.stroke();
        },
        3.8,
      );
      ctx.restore();
    }
    return;
  }

  // Asymmetric scalloped bush silhouette
  traceAndFillClippedCel(
    ctx,
    () => {
      ctx.beginPath();
      ctx.moveTo(52, 166);
      ctx.bezierCurveTo(46, 132, 76, 118, 96, 126);
      ctx.bezierCurveTo(106, 94, 152, 90, 164, 124);
      ctx.bezierCurveTo(192, 116, 214, 140, 202, 168);
      ctx.bezierCurveTo(182, 186, 72, 188, 52, 166);
      ctx.closePath();
    },
    '#48943D',
    () => {
      ctx.fillStyle = '#1E5234';
      ctx.fillRect(40, 150, 180, 44);
      ctx.fillStyle = '#2E6B36';
      ctx.beginPath();
      ctx.ellipse(164, 144, 52, 30, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#84C954';
      ctx.beginPath();
      ctx.ellipse(122, 118, 28, 16, -0.18, 0, Math.PI * 2);
      ctx.ellipse(82, 138, 20, 13, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(26, 24, 18, 0.42)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(104, 142, 18, 0.3, Math.PI * 0.85);
      ctx.stroke();
    },
    4.6,
  );

  if (withFlowers) {
    for (const [fx, fy, col, core] of [
      [88, 136, '#FFF7B8', '#F2A218'],
      [130, 116, '#FF9AB8', '#FFE46B'],
      [164, 144, '#A8EEFF', '#FFBA2B'],
      [114, 154, '#FFFFFF', '#F5A623'],
    ] as const) {
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        fillStrokeCircle(ctx, fx + Math.cos(a) * 6.5, fy + Math.sin(a) * 6.5, 5.2, col, PROP_INK, 2);
      }
      fillStrokeCircle(ctx, fx, fy, 4.4, core, PROP_INK, 1.8);
    }
  }
}

function drawMossyBoulder(ctx: CanvasRenderingContext2D) {
  drawCastShadow(ctx, 130, 212, 68, 18, 0.36);

  // Secondary smaller companion pebble at lower-left
  traceAndFillClippedCel(
    ctx,
    () => {
      ctx.beginPath();
      ctx.moveTo(52, 206);
      ctx.bezierCurveTo(48, 178, 72, 166, 94, 176);
      ctx.lineTo(100, 206);
      ctx.quadraticCurveTo(74, 214, 52, 206);
      ctx.closePath();
    },
    '#9E968C',
    () => {
      ctx.fillStyle = '#DED7C8';
      ctx.beginPath();
      ctx.ellipse(66, 182, 20, 11, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5B566E';
      ctx.fillRect(74, 182, 32, 32);
    },
    4.2,
  );

  // Main chiseled asymmetric boulder with flat sunlit facet + cool shadow facet
  traceAndFillClippedCel(
    ctx,
    () => {
      ctx.beginPath();
      ctx.moveTo(64, 210);
      ctx.bezierCurveTo(60, 166, 82, 116, 122, 108);
      ctx.bezierCurveTo(156, 102, 188, 124, 198, 162);
      ctx.lineTo(202, 206);
      ctx.quadraticCurveTo(134, 224, 64, 210);
      ctx.closePath();
    },
    '#A8A095',
    () => {
      // Cool violet-slate shadow plane
      ctx.fillStyle = '#605B73';
      ctx.beginPath();
      ctx.moveTo(136, 106);
      ctx.lineTo(210, 106);
      ctx.lineTo(210, 224);
      ctx.lineTo(126, 220);
      ctx.lineTo(150, 166);
      ctx.closePath();
      ctx.fill();
      // Warm sunlit top-left stone facet
      ctx.fillStyle = '#EDE6D6';
      ctx.beginPath();
      ctx.moveTo(74, 166);
      ctx.lineTo(118, 110);
      ctx.lineTo(148, 132);
      ctx.lineTo(114, 178);
      ctx.closePath();
      ctx.fill();
      // Crisp hand-inked facet cracks
      ctx.strokeStyle = 'rgba(35, 20, 16, 0.56)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(118, 112); ctx.lineTo(148, 154); ctx.lineTo(132, 204);
      ctx.moveTo(100, 176); ctx.lineTo(116, 186); ctx.lineTo(110, 200);
      ctx.stroke();
    },
    5.0,
  );

  // Creeping moss cap hugging top-left ridge
  traceAndFillClippedCel(
    ctx,
    () => {
      ctx.beginPath();
      ctx.moveTo(86, 138);
      ctx.bezierCurveTo(96, 104, 146, 98, 162, 128);
      ctx.quadraticCurveTo(142, 142, 122, 134);
      ctx.quadraticCurveTo(104, 146, 86, 138);
      ctx.closePath();
    },
    '#4D993E',
    () => {
      ctx.fillStyle = '#8CCF5A';
      ctx.beginPath();
      ctx.ellipse(116, 116, 26, 11, -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#245732';
      ctx.fillRect(86, 128, 78, 18);
    },
    3.6,
  );
}

function drawProp(ctx: CanvasRenderingContext2D, id: AssetPropId, frameIdx: number) {
  switch (id) {
    case 'treeOak':
      drawFluffyTree(ctx, '#BA804E', '#7D4A29', '#45261D', '#7FB852', '#3A783B', '#235938', '#153A2B');
      break;
    case 'treeBlossom':
      drawFluffyTree(ctx, '#B37B5C', '#7D4F3B', '#422624', '#FFE4F2', '#FF8CC2', '#D44D8E', '#852960', '#FFF7FB');
      break;
    case 'autumnTree':
      drawFluffyTree(ctx, '#BA7D45', '#7D4622', '#452216', '#FFE66D', '#F28624', '#C4431D', '#6E1E1D', '#FFF3B8');
      break;
    case 'swampWillow':
      drawFluffyTree(ctx, '#877664', '#5A4B3E', '#332A24', '#A8D474', '#5A8044', '#395732', '#1F3626');
      break;
    case 'treePine':
      drawPine(ctx, '#6FD168', '#267A45', '#17523A', '#0F3329', false);
      break;
    case 'snowPine':
      drawPine(ctx, '#8EE6B8', '#308570', '#1E5752', '#113336', true);
      break;
    case 'cactusSaguaro':
      drawCastShadow(ctx, 130, 224, 44, 12, 0.32);
      fillStrokeRRect(ctx, 108, 72, 40, 152, 20, linGrad(ctx, 108, 72, 148, 72, [[0, '#96F06E'], [0.5, '#3AA347'], [1, '#1A5434']]), PROP_INK, 4.8, true);
      fillStrokeRRect(ctx, 68, 122, 42, 24, 12, '#3AA347', PROP_INK, 4.5);
      fillStrokeRRect(ctx, 68, 92, 24, 52, 12, '#57CC58', PROP_INK, 4.5);
      fillStrokeRRect(ctx, 146, 138, 42, 24, 12, '#3AA347', PROP_INK, 4.5);
      fillStrokeRRect(ctx, 164, 104, 24, 56, 12, '#57CC58', PROP_INK, 4.5);
      break;
    case 'bushDaisy':
    case 'flowersTuft':
      drawMossyBush(ctx, true, false);
      break;
    case 'shrubStones':
      drawMossyBush(ctx, false, false);
      break;
    case 'fernsReeds':
      drawMossyBush(ctx, false, true);
      break;
    case 'mushrooms':
      drawCastShadow(ctx, 130, 186, 56, 15, 0.3);
      for (const [mx, my, s, rot] of [
        [94, 174, 0.85, -0.14],
        [160, 176, 0.72, 0.18],
        [128, 168, 1.08, -0.04],
      ] as const) {
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(rot);
        fillStrokeRRect(ctx, -11 * s, -28 * s, 22 * s, 42 * s, 8 * s, '#FFF3D9', PROP_INK, 3.8);
        traceAndFillClippedCel(
          ctx,
          () => {
            ctx.beginPath();
            ctx.moveTo(-34 * s, -24 * s);
            ctx.bezierCurveTo(-36 * s, -60 * s, 36 * s, -60 * s, 34 * s, -24 * s);
            ctx.quadraticCurveTo(0, -14 * s, -34 * s, -24 * s);
            ctx.closePath();
          },
          '#DE3432',
          () => {
            ctx.fillStyle = '#FF8A7A';
            ctx.beginPath();
            ctx.ellipse(-12 * s, -42 * s, 16 * s, 10 * s, -0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#7D1728';
            ctx.fillRect(6 * s, -60 * s, 36 * s, 46 * s);
            fillStrokeCircle(ctx, -11 * s, -38 * s, 5.2 * s, '#FFF9E8', undefined, 0);
            fillStrokeCircle(ctx, 12 * s, -32 * s, 4.2 * s, '#FFF9E8', undefined, 0);
          },
          4.2,
        );
        ctx.restore();
      }
      break;
    case 'crystalCluster':
      drawGlow(ctx, 128, 146, 76, 'rgba(92, 224, 255, 0.42)');
      drawCastShadow(ctx, 130, 212, 56, 14, 0.34);
      drawSmoothCrystal(ctx, 90, 152, 20, 48, '#3AC9FF', '#E8FBFF', '#165EB5', 4.2);
      drawSmoothCrystal(ctx, 164, 158, 18, 42, '#A35EFF', '#F5E6FF', '#4B168C', 4.2);
      drawSmoothCrystal(ctx, 128, 124, 26, 72, '#5AD9FF', '#FFFFFF', '#185EB8', 4.5);
      drawSparkleStar(ctx, 122, 92, 12, '#FFFFFF');
      break;
    case 'campfire':
      drawGlow(ctx, 128, 136, 72, 'rgba(255, 148, 46, 0.5)');
      fillStrokeRRect(ctx, 72, 156, 112, 20, 10, '#784824', PROP_INK, 4);
      fillStrokeRRect(ctx, 84, 144, 88, 18, 9, '#945D31', PROP_INK, 4);
      drawSmoothFlame(ctx, 128, 152, 24, '#FF4D1C', '#FFC229', '#FFFDF0', frameIdx);
      break;
    case 'lanternPost':
      drawCastShadow(ctx, 130, 224, 34, 10, 0.32);
      fillStrokeRRect(ctx, 118, 72, 20, 152, 7, '#754B28', PROP_INK, 4.2);
      fillStrokeRRect(ctx, 118, 66, 62, 16, 7, '#8F5D34', PROP_INK, 4);
      drawGlow(ctx, 168, 106, 48, 'rgba(255, 222, 102, 0.65)');
      fillStrokeRRect(ctx, 152, 82, 32, 42, 10, linGrad(ctx, 168, 82, 168, 124, [[0, '#FFFDF0'], [0.5, '#FFCF4D'], [1, '#E07B1A']]), PROP_INK, 4);
      break;
    case 'cottageHut':
      drawCastShadow(ctx, 132, 222, 82, 17, 0.36);
      fillStrokeRRect(ctx, 56, 122, 144, 96, 14, linGrad(ctx, 56, 122, 200, 218, [[0, '#FFF5DC'], [1, '#B89E7A']]), PROP_INK, 4.8, true);
      traceAndFillClippedCel(
        ctx,
        () => {
          ctx.beginPath();
          ctx.moveTo(32, 132);
          ctx.quadraticCurveTo(86, 94, 128, 52);
          ctx.quadraticCurveTo(170, 94, 224, 132);
          ctx.quadraticCurveTo(128, 144, 32, 132);
          ctx.closePath();
        },
        '#D43D32',
        () => {
          ctx.fillStyle = '#FF8A70';
          ctx.beginPath();
          ctx.moveTo(32, 132); ctx.lineTo(128, 52); ctx.lineTo(116, 138); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#7D1924';
          ctx.beginPath();
          ctx.moveTo(128, 52); ctx.lineTo(224, 132); ctx.lineTo(154, 138); ctx.closePath(); ctx.fill();
        },
        5.0,
      );
      fillStrokeRRect(ctx, 108, 162, 40, 56, 10, '#854E24', PROP_INK, 4);
      fillStrokeCircle(ctx, 138, 192, 4, '#FFD859', PROP_INK, 2);
      fillStrokeRRect(ctx, 68, 144, 28, 28, 7, '#FFE07A', PROP_INK, 3.5);
      break;
    case 'windmill':
      drawCastShadow(ctx, 134, 224, 72, 16, 0.36);
      // Curved flared plaster windmill tower with hard cel shadow
      traceAndFillClippedCel(
        ctx,
        () => {
          ctx.beginPath();
          ctx.moveTo(74, 222);
          ctx.bezierCurveTo(84, 168, 92, 128, 94, 98);
          ctx.lineTo(162, 98);
          ctx.bezierCurveTo(164, 128, 172, 168, 182, 222);
          ctx.quadraticCurveTo(128, 232, 74, 222);
          ctx.closePath();
        },
        '#E8D3AE',
        () => {
          ctx.fillStyle = '#FFF7E0';
          ctx.fillRect(72, 96, 46, 136);
          ctx.fillStyle = '#9E8570';
          ctx.fillRect(142, 96, 46, 136);
          ctx.fillStyle = 'rgba(35, 20, 16, 0.25)';
          ctx.fillRect(72, 96, 118, 22);
          // Stone seam lines near base
          ctx.strokeStyle = 'rgba(58, 38, 26, 0.45)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(78, 194); ctx.quadraticCurveTo(128, 202, 178, 194);
          ctx.moveTo(86, 164); ctx.quadraticCurveTo(128, 170, 170, 164);
          ctx.stroke();
        },
        5.0,
      );
      // Arched oak doorway + warm window
      fillStrokeRRect(ctx, 112, 176, 32, 46, 14, '#7A4624', PROP_INK, 3.8);
      fillStrokeRRect(ctx, 116, 134, 24, 22, 8, '#FFE382', PROP_INK, 3.2);
      // Creeping moss tufts at windmill base
      fillStrokeEllipse(ctx, 84, 220, 16, 8, '#4CA33E', PROP_INK, 2.8);
      fillStrokeEllipse(ctx, 172, 220, 14, 7, '#2F7538', PROP_INK, 2.8);
      // Domed crimson roof with hard cel bands
      traceAndFillClippedCel(
        ctx,
        () => {
          ctx.beginPath();
          ctx.moveTo(84, 102);
          ctx.bezierCurveTo(96, 44, 160, 44, 172, 102);
          ctx.quadraticCurveTo(128, 112, 84, 102);
          ctx.closePath();
        },
        '#D93B36',
        () => {
          ctx.fillStyle = '#FF8A70';
          ctx.beginPath();
          ctx.ellipse(110, 74, 22, 28, 0.32, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#7D1924';
          ctx.fillRect(138, 46, 44, 66);
        },
        4.8,
      );
      // Rotating lattice wood sails
      ctx.save();
      ctx.translate(128, 112);
      ctx.rotate(0.4 + (frameIdx * Math.PI) / 4);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        fillStrokeRRect(ctx, -4.5, -94, 9, 94, 3, '#7D4822', PROP_INK, 3.4);
        fillStrokeRRect(ctx, 4, -88, 22, 64, 4, '#FFF3D4', PROP_INK, 3.2);
        ctx.strokeStyle = '#C99B5E';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(4, -68); ctx.lineTo(26, -68);
        ctx.moveTo(4, -46); ctx.lineTo(26, -46);
        ctx.stroke();
      }
      fillStrokeCircle(ctx, 0, 0, 14, '#8F562B', PROP_INK, 4);
      fillStrokeCircle(ctx, -4, -4, 5, '#E3A45B', undefined, 0);
      ctx.restore();
      break;
    case 'pumpkinPatch':
      drawCastShadow(ctx, 130, 178, 78, 22, 0.3);
      for (const [px, py, r] of [[86, 156, 28], [168, 158, 26], [128, 148, 34]] as const) {
        fillStrokeEllipse(ctx, px, py, r * 1.15, r * 0.85, radGrad(ctx, px - 8, py - 10, 4, r * 1.2, [
          [0, '#FFC05C'], [0.55, '#F07418'], [1, '#993409'],
        ]), PROP_INK, 4.2);
        fillStrokeRRect(ctx, px - 5, py - r, 10, 16, 4, '#429E38', PROP_INK, 3);
      }
      break;
    case 'lilyPond':
      fillStrokeEllipse(ctx, 128, 144, 102, 54, radGrad(ctx, 114, 128, 8, 102, [
        [0, '#A6F2FF'], [0.55, '#349DE0'], [1, '#1B5A96'],
      ]), PROP_INK, 4.8);
      fillStrokeEllipse(ctx, 98, 138, 24, 12, '#5AD45E', PROP_INK, 3);
      fillStrokeEllipse(ctx, 158, 150, 20, 10, '#44B84A', PROP_INK, 3);
      fillStrokeCircle(ctx, 100, 132, 9, '#FF99CC', PROP_INK, 2.5);
      break;
    case 'lavaRock':
      drawGlow(ctx, 128, 156, 68, 'rgba(255, 100, 32, 0.42)');
      fillStrokePoly(ctx, [[56, 212], [78, 106], [134, 82], [186, 118], [202, 212]],
        linGrad(ctx, 64, 84, 194, 212, [[0, '#6E525C'], [0.55, '#36242C'], [1, '#1B1116']]), PROP_INK, 4.8);
      ctx.strokeStyle = '#FF7B24'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(116, 114); ctx.lineTo(132, 156); ctx.lineTo(118, 200); ctx.stroke();
      break;
    case 'ruin':
    case 'obelisk':
      drawCastShadow(ctx, 130, 222, 48, 13, 0.34);
      fillStrokePoly(ctx, [[90, 218], [96, 86], [128, 48], [160, 86], [166, 218]],
        linGrad(ctx, 92, 52, 164, 218, [[0, '#E8E3D8'], [0.55, '#A8A296'], [1, '#66615A']]), PROP_INK, 4.8);
      drawSmoothCrystal(ctx, 128, 126, 10, 16, '#5AD9FF', '#FFFFFF', '#1B66BA', 2.8);
      break;
    default: {
      drawCastShadow(ctx, 130, 212, 62, 16, 0.32);
      if (id === 'haystack') {
        traceAndFillClippedCel(
          ctx,
          () => {
            ctx.beginPath();
            ctx.moveTo(60, 208);
            ctx.bezierCurveTo(64, 132, 102, 106, 128, 104);
            ctx.bezierCurveTo(154, 106, 192, 132, 196, 208);
            ctx.quadraticCurveTo(128, 222, 60, 208);
            ctx.closePath();
          },
          '#E3A82D',
          () => {
            ctx.fillStyle = '#FFF08F';
            ctx.beginPath();
            ctx.ellipse(106, 138, 34, 28, -0.35, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#9E6114';
            ctx.fillRect(142, 104, 60, 120);
            ctx.strokeStyle = 'rgba(72, 42, 12, 0.48)';
            ctx.lineWidth = 2.6;
            for (const x of [92, 118, 146, 170]) {
              ctx.beginPath();
              ctx.moveTo(x, 124);
              ctx.quadraticCurveTo(x + (x > 128 ? 8 : -8), 166, x + (x > 128 ? 14 : -14), 204);
              ctx.stroke();
            }
          },
          4.8,
        );
      } else if (id === 'scoutTent') {
        fillStrokePoly(ctx, [[46, 206], [128, 92], [210, 206]],
          linGrad(ctx, 128, 92, 128, 206, [[0, '#FFF4D6'], [1, '#C9B082']]), PROP_INK, 4.8);
        fillStrokePoly(ctx, [[104, 206], [128, 140], [152, 206]], '#4A3222', PROP_INK, 3.8);
      } else if (id === 'fence' || id === 'signpostLogs') {
        fillStrokeRRect(ctx, 52, 128, 152, 19, 8, '#C98A48', PROP_INK, 4.2);
        fillStrokeRRect(ctx, 54, 162, 148, 19, 8, '#A86A30', PROP_INK, 4.2);
        fillStrokeRRect(ctx, 66, 98, 24, 114, 7, '#8A5226', PROP_INK, 4.4);
        fillStrokeRRect(ctx, 166, 100, 24, 112, 7, '#8A5226', PROP_INK, 4.4);
        // Sunlit top bevel strips
        ctx.fillStyle = '#F2C179';
        ctx.fillRect(62, 130, 128, 4.5);
        ctx.fillRect(64, 164, 124, 4.5);
      } else if (id === 'wishingWell') {
        fillStrokeRRect(ctx, 74, 146, 108, 68, 14, linGrad(ctx, 74, 146, 182, 214, [[0, '#EFE6D2'], [1, '#756C78']]), PROP_INK, 4.8, true);
        fillStrokeRRect(ctx, 84, 72, 14, 80, 5, '#85532B', PROP_INK, 3.8);
        fillStrokeRRect(ctx, 158, 72, 14, 80, 5, '#85532B', PROP_INK, 3.8);
        fillStrokePoly(ctx, [[54, 92], [128, 40], [202, 92]], '#D13D2E', PROP_INK, 4.8);
      } else if (id === 'logStump') {
        fillStrokeEllipse(ctx, 128, 174, 58, 36, linGrad(ctx, 128, 138, 128, 210, [[0, '#BA7B42'], [1, '#5A341A']]), PROP_INK, 4.6);
        fillStrokeEllipse(ctx, 128, 148, 52, 22, '#F2D098', PROP_INK, 4);
        ctx.strokeStyle = 'rgba(120, 74, 34, 0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(128, 148, 34, 13, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(128, 148, 16, 6, 0, 0, Math.PI * 2); ctx.stroke();
      } else {
        drawMossyBoulder(ctx);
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
