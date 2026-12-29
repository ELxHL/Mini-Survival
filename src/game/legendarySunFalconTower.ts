/**
 * Hand-Drawn 2D Game Asset: Legendary Elven Sun-Falcon Archer Tower (Lv.4 Max Upgrade).
 * Pure HTML5 Canvas 2D digital illustration (NO AI image generation, NO pixel art, NO flat fills).
 *
 * Crafted in modern glossy chibi & 2.5D stylized mobile aesthetics inspired by
 * Gold Tower Defense (2026) and Kingdom Rush Alliance:
 *  - Isometric 2.5D 3/4 view with thick outer contour ink (#26140D) & fine inner linework.
 *  - Multi-stop cel-shading, deep under-corbel ambient occlusion, specular rim highlights,
 *    and golden-amber + cyan emissive crystal/rune glow.
 */

import type { SpriteAnimState } from './pixelSprites';
import { linGrad, makeVectorCanvas, radGrad } from './vectorDrawUtils';

export const SUN_FALCON_NATIVE_SIZE = 512;

const INK_OUTER = '#26140D';
const INK_INNER = '#3D2216';
const INK_CHARCOAL = '#1D1826';

/* ============================================================================
 *  PAINTERLY CEL-SHADING, INK & GLOW PRIMITIVES
 * ==========================================================================*/

function tracePoly(
  ctx: CanvasRenderingContext2D,
  pts: ReadonlyArray<readonly [number, number]>,
): void {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
}

function fillInkPoly(
  ctx: CanvasRenderingContext2D,
  pts: ReadonlyArray<readonly [number, number]>,
  fill: string | CanvasGradient,
  stroke = INK_OUTER,
  lineW = 3,
): void {
  tracePoly(ctx, pts);
  ctx.fillStyle = fill;
  ctx.fill();
  if (lineW > 0) {
    ctx.lineWidth = lineW;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

function drawBloom(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  inner: string,
  mid?: string,
): void {
  ctx.fillStyle = radGrad(ctx, cx, cy, 1, r, [
    [0, inner],
    [0.42, mid ?? inner],
    [1, 'rgba(255, 255, 255, 0)'],
  ]);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawRimArc(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  color = 'rgba(255, 248, 198, 0.82)',
  lineW = 2.4,
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineW;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.stroke();
  ctx.restore();
}

function drawStarSpark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  coreColor = '#FFFFFF',
  rimColor = '#5CEEFF',
): void {
  ctx.save();
  ctx.translate(cx, cy);
  drawBloom(ctx, 0, 0, r * 1.65, 'rgba(255, 244, 175, 0.82)', 'rgba(92, 238, 255, 0.28)');
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.2;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = coreColor;
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = rimColor;
  ctx.stroke();
  ctx.restore();
}

/** Draws glowing carved cyan Elven rune glyph with engraved shadow recess */
function drawCyanRune(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  variant: 0 | 1 | 2,
  glowAlpha = 0.8,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  drawBloom(ctx, 0, 0, size * 1.85, `rgba(74, 242, 255, ${glowAlpha * 0.58})`, 'rgba(14, 165, 233, 0.16)');

  const traceGlyph = () => {
    ctx.beginPath();
    if (variant === 0) {
      ctx.moveTo(0, -size * 0.78);
      ctx.lineTo(size * 0.45, 0);
      ctx.lineTo(0, size * 0.78);
      ctx.lineTo(-size * 0.45, 0);
      ctx.closePath();
      ctx.moveTo(0, -size);
      ctx.lineTo(0, size);
    } else if (variant === 1) {
      ctx.moveTo(-size * 0.56, -size * 0.38);
      ctx.lineTo(0, -size * 0.88);
      ctx.lineTo(size * 0.56, -size * 0.38);
      ctx.moveTo(0, -size * 0.88);
      ctx.lineTo(0, size * 0.86);
      ctx.moveTo(-size * 0.42, size * 0.28);
      ctx.lineTo(size * 0.42, size * 0.28);
    } else {
      ctx.moveTo(-size * 0.46, -size * 0.7);
      ctx.lineTo(0, 0);
      ctx.lineTo(size * 0.46, -size * 0.7);
      ctx.moveTo(0, -size * 0.88);
      ctx.lineTo(0, size * 0.88);
    }
  };

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#0A3347';
  ctx.lineWidth = Math.max(3.2, size * 0.3);
  traceGlyph();
  ctx.stroke();

  ctx.strokeStyle = '#4FF4FF';
  ctx.lineWidth = Math.max(1.8, size * 0.17);
  traceGlyph();
  ctx.stroke();

  ctx.strokeStyle = '#ECFFFF';
  ctx.lineWidth = Math.max(0.9, size * 0.08);
  traceGlyph();
  ctx.stroke();
  ctx.restore();
}

/** Draws an isometric beveled brass gear wheel */
function drawBrassGear(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  teeth: number,
  rot: number,
  thickness = 6,
  strokeW = 2.4,
): void {
  const ptsOuter: [number, number][] = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = rot + i * step;
    const a1 = a0 + step * 0.2;
    const a2 = a0 + step * 0.56;
    const a3 = a0 + step * 0.76;
    ptsOuter.push([cx + Math.cos(a0) * rx * 0.84, cy + Math.sin(a0) * ry * 0.84]);
    ptsOuter.push([cx + Math.cos(a1) * rx, cy + Math.sin(a1) * ry]);
    ptsOuter.push([cx + Math.cos(a2) * rx, cy + Math.sin(a2) * ry]);
    ptsOuter.push([cx + Math.cos(a3) * rx * 0.84, cy + Math.sin(a3) * ry * 0.84]);
  }

  if (thickness > 0) {
    const ptsBottom = ptsOuter.map(([x, y]) => [x, y + thickness] as const);
    fillInkPoly(
      ctx,
      ptsBottom,
      linGrad(ctx, cx - rx, cy, cx + rx, cy, [
        [0, '#8A5410'],
        [0.45, '#593408'],
        [1, '#3D2204'],
      ]),
      INK_OUTER,
      strokeW,
    );
  }

  fillInkPoly(
    ctx,
    ptsOuter,
    linGrad(ctx, cx - rx, cy - ry, cx + rx, cy + ry, [
      [0, '#FFF3AD'],
      [0.32, '#F0B638'],
      [0.7, '#B87818'],
      [1, '#7A480B'],
    ]),
    INK_OUTER,
    strokeW,
  );

  ctx.beginPath();
  ctx.ellipse(cx, cy, rx * 0.58, ry * 0.58, 0, 0, Math.PI * 2);
  ctx.fillStyle = linGrad(ctx, cx, cy - ry * 0.5, cx, cy + ry * 0.5, [
    [0, '#5E380A'],
    [1, '#BE7F1C'],
  ]);
  ctx.fill();
  ctx.lineWidth = Math.max(1.4, strokeW * 0.72);
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();

  // Inner carved spoke rivets
  for (let s = 0; s < 4; s++) {
    const sa = rot + (s * Math.PI) / 2;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(sa) * rx * 0.4, cy + Math.sin(sa) * ry * 0.4, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = '#FFEFA3';
    ctx.fill();
  }

  ctx.beginPath();
  ctx.ellipse(cx, cy, rx * 0.24, ry * 0.24, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#FFE885';
  ctx.fill();
  ctx.stroke();
}

/** Draws a faceted Sun-Crystal blazing with golden-amber and cyan magical light */
function drawSunCrystal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  angle: number,
  intensity = 1,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  drawBloom(
    ctx,
    0,
    0,
    Math.max(w, h) * (1.2 + intensity * 0.45),
    `rgba(255, 240, 128, ${0.46 * intensity})`,
    `rgba(64, 224, 255, ${0.24 * intensity})`,
  );

  // Brass collar socket holding the crystal
  fillInkPoly(
    ctx,
    [
      [-w * 0.42, h * 0.28],
      [w * 0.42, h * 0.28],
      [w * 0.34, h * 0.58],
      [-w * 0.34, h * 0.58],
    ],
    linGrad(ctx, -w * 0.4, h * 0.28, w * 0.4, h * 0.58, [
      [0, '#FFF2A6'],
      [0.5, '#D4921E'],
      [1, '#78480A'],
    ]),
    INK_OUTER,
    2.2,
  );

  const outer: [number, number][] = [
    [0, -h * 0.58],
    [w * 0.5, -h * 0.08],
    [w * 0.32, h * 0.36],
    [-w * 0.32, h * 0.36],
    [-w * 0.5, -h * 0.08],
  ];
  fillInkPoly(
    ctx,
    outer,
    linGrad(ctx, -w * 0.5, -h * 0.5, w * 0.5, h * 0.4, [
      [0, '#FFFFFF'],
      [0.24, '#FFE869'],
      [0.64, '#F59E0B'],
      [1, '#B45309'],
    ]),
    INK_OUTER,
    2.4,
  );

  // Cyan-white left prism facet
  fillInkPoly(
    ctx,
    [
      [0, -h * 0.54],
      [0, h * 0.34],
      [-w * 0.28, h * 0.34],
      [-w * 0.45, -h * 0.07],
    ],
    linGrad(ctx, -w * 0.45, -h * 0.5, 0, h * 0.34, [
      [0, '#FFFFFF'],
      [0.45, '#9DF7FF'],
      [1, '#FBBF24'],
    ]),
    INK_INNER,
    1.1,
  );

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(-w * 0.16, -h * 0.36);
  ctx.lineTo(w * 0.03, -h * 0.14);
  ctx.lineTo(-w * 0.08, h * 0.06);
  ctx.lineTo(-w * 0.24, -h * 0.12);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/** Draws a curved royal crimson banner with gold fringe & embroidered falcon crest */
function drawFalconBanner(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  skewY: number,
  wavePhase: number,
): void {
  const sway = Math.sin(wavePhase) * 3.2;
  const topY0 = y;
  const topY1 = y + skewY;
  const midX = x + w * 0.5 + sway * 0.7;
  const botL = y + h * 0.94;
  const botR = y + skewY + h * 0.94;
  const tipY = Math.max(botL, botR) + h * 0.14;
  const notchY = Math.max(botL, botR) - h * 0.07;

  // Gold rod with rounded acorn finials
  fillInkPoly(
    ctx,
    [
      [x - 4, topY0 - 4],
      [x + w + 4, topY1 - 4],
      [x + w + 4, topY1 + 5],
      [x - 4, topY0 + 5],
    ],
    linGrad(ctx, x, topY0, x + w, topY1, [
      [0, '#FFF5B8'],
      [0.5, '#F5B727'],
      [1, '#9E630F'],
    ]),
    INK_OUTER,
    2.4,
  );

  // Curved banner cloth silhouette (gold trim border)
  ctx.save();
  const traceBannerCurve = (inset: number) => {
    ctx.beginPath();
    ctx.moveTo(x + inset, topY0 + 4 + inset * 0.4);
    ctx.lineTo(x + w - inset, topY1 + 4 + inset * 0.4);
    ctx.quadraticCurveTo(x + w - inset + sway * 0.35, topY1 + h * 0.5, x + w - inset + sway, botR - inset);
    ctx.lineTo(midX + (w * 0.22 - inset * 0.5), tipY - inset);
    ctx.lineTo(midX, notchY - inset * 0.6);
    ctx.lineTo(midX - (w * 0.22 - inset * 0.5), tipY - inset);
    ctx.lineTo(x + inset + sway, botL - inset);
    ctx.quadraticCurveTo(x + inset + sway * 0.35, topY0 + h * 0.5, x + inset, topY0 + 4 + inset * 0.4);
    ctx.closePath();
  };

  traceBannerCurve(0);
  ctx.fillStyle = '#F5BA32';
  ctx.fill();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();

  traceBannerCurve(3.4);
  ctx.fillStyle = linGrad(ctx, x, topY0, x + w, topY0 + h, [
    [0, '#F03846'],
    [0.36, '#C81E2B'],
    [0.75, '#8F101B'],
    [1, '#5C0810'],
  ]);
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#750B14';
  ctx.stroke();

  // Warm ambient cast shadow from stone corbel overhang onto top of banner
  ctx.clip();
  ctx.fillStyle = linGrad(ctx, x, topY0, x, topY0 + 26, [
    [0, 'rgba(32, 12, 16, 0.55)'],
    [1, 'rgba(32, 12, 16, 0)'],
  ]);
  ctx.fillRect(x - 10, topY0, w + 20, 28);

  // Soft silk fold sheen
  ctx.strokeStyle = 'rgba(255, 184, 184, 0.34)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.33, topY0 + 12);
  ctx.quadraticCurveTo(x + w * 0.33 + sway * 0.5, topY0 + h * 0.56, x + w * 0.35 + sway, notchY - 10);
  ctx.stroke();
  ctx.restore();

  // Embroidered golden Sun-Falcon crest in banner center
  const cx = x + w * 0.5 + sway * 0.45;
  const cy = (topY0 + topY1) * 0.5 + h * 0.45;
  const s = w * 0.33;
  fillInkPoly(
    ctx,
    [
      [cx, cy - s * 0.92],
      [cx + s * 0.28, cy - s * 0.35],
      [cx + s * 1.08, cy - s * 0.55],
      [cx + s * 0.85, cy + s * 0.12],
      [cx + s * 0.3, cy + s * 0.46],
      [cx, cy + s * 0.95],
      [cx - s * 0.3, cy + s * 0.46],
      [cx - s * 0.85, cy + s * 0.12],
      [cx - s * 1.08, cy - s * 0.55],
      [cx - s * 0.28, cy - s * 0.35],
    ],
    linGrad(ctx, cx, cy - s, cx, cy + s, [
      [0, '#FFF8BA'],
      [0.5, '#FFD04D'],
      [1, '#B37212'],
    ]),
    '#6B1115',
    1.5,
  );
}

/* ============================================================================
 *  TOWER BASE ARCHITECTURE (Granite Tiers, Spiral Staircase, Gears, Runes)
 * ==========================================================================*/

function drawTowerFoundationAndKeep(
  ctx: CanvasRenderingContext2D,
  frameIdx: number,
  isAttackPeak: boolean,
): void {
  const f = ((Math.round(frameIdx) % 4) + 4) % 4;
  const pulse = 0.78 + Math.sin((f / 4) * Math.PI * 2) * 0.16 + (isAttackPeak ? 0.32 : 0);

  // Soft studio drop shadow directly beneath the granite plinth
  ctx.fillStyle = radGrad(ctx, 256, 444, 18, 154, [
    [0, 'rgba(20, 18, 28, 0.42)'],
    [0.58, 'rgba(20, 18, 28, 0.18)'],
    [1, 'rgba(20, 18, 28, 0)'],
  ]);
  ctx.beginPath();
  ctx.ellipse(256, 444, 154, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm golden rim backlighting halo behind the tower
  drawBloom(ctx, 256, 286, 206, 'rgba(255, 224, 118, 0.28)', 'rgba(92, 232, 255, 0.08)');

  // --- TIER 1: Heavy Weathered Ivory-White Granite Octagonal Foundation ---
  // Left sunlit facet
  fillInkPoly(
    ctx,
    [
      [122, 372],
      [188, 394],
      [186, 444],
      [126, 420],
    ],
    linGrad(ctx, 122, 372, 188, 444, [
      [0, '#FAF6EC'],
      [0.55, '#E4DCCB'],
      [1, '#C5BBAA'],
    ]),
    INK_OUTER,
    3.6,
  );
  // Front-center midtone facet
  fillInkPoly(
    ctx,
    [
      [188, 394],
      [324, 394],
      [322, 450],
      [186, 444],
    ],
    linGrad(ctx, 188, 394, 324, 450, [
      [0, '#EFE9DA'],
      [0.55, '#CEC5B2'],
      [1, '#A49985'],
    ]),
    INK_OUTER,
    3.6,
  );
  // Right shaded facet
  fillInkPoly(
    ctx,
    [
      [324, 394],
      [390, 372],
      [384, 420],
      [322, 450],
    ],
    linGrad(ctx, 324, 394, 390, 420, [
      [0, '#BDB3A0'],
      [0.55, '#978D7A'],
      [1, '#706556'],
    ]),
    INK_OUTER,
    3.6,
  );
  // Sloped chamfered granite collar above Tier 1
  fillInkPoly(
    ctx,
    [
      [122, 372],
      [154, 356],
      [358, 356],
      [390, 372],
      [324, 394],
      [188, 394],
    ],
    linGrad(ctx, 122, 356, 390, 394, [
      [0, '#FFFDF7'],
      [0.45, '#EAE2D0'],
      [1, '#B8AD99'],
    ]),
    INK_OUTER,
    3.4,
  );

  // Masonry stone block bevel seams & subtle weathered cracks on Tier 1
  ctx.save();
  ctx.strokeStyle = 'rgba(68, 52, 38, 0.45)';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(188, 418);
  ctx.lineTo(323, 422);
  ctx.moveTo(222, 395);
  ctx.lineTo(221, 419);
  ctx.moveTo(290, 395);
  ctx.lineTo(290, 421);
  ctx.moveTo(324, 422);
  ctx.lineTo(387, 396);
  ctx.moveTo(124, 396);
  ctx.lineTo(187, 418);
  // Weathering crack notches
  ctx.moveTo(166, 376);
  ctx.lineTo(171, 385);
  ctx.moveTo(342, 424);
  ctx.lineTo(337, 434);
  ctx.stroke();
  // Top-left stone bevel highlight
  ctx.strokeStyle = 'rgba(255, 253, 244, 0.65)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(126, 374);
  ctx.lineTo(187, 396);
  ctx.lineTo(322, 396);
  ctx.stroke();
  ctx.restore();

  // Ornate gold corner filigree pilaster brackets on Tier 1
  for (const [bx, by, dir] of [
    [188, 394, -1],
    [324, 394, 1],
  ] as const) {
    fillInkPoly(
      ctx,
      [
        [bx - 8, by - 4],
        [bx + 8, by - 4],
        [bx + 9 * dir, by + 50],
        [bx - 4 * dir, by + 48],
      ],
      linGrad(ctx, bx, by, bx, by + 50, [
        [0, '#FFF5B8'],
        [0.45, '#F5B828'],
        [1, '#8C540B'],
      ]),
      INK_OUTER,
      2.4,
    );
  }

  // Carved glowing cyan runes on lower stone blocks (centered cleanly clear of stair tread)
  drawCyanRune(ctx, 165, 420, 10.5, 0, pulse);
  drawCyanRune(ctx, 356, 408, 11.5, 2, pulse);

  // Interlocking brass gears bolted to the right stone buttress
  drawBrassGear(ctx, 362, 354, 24, 19, 10, (f * Math.PI) / 10, 5, 2.2);
  drawBrassGear(ctx, 330, 382, 16, 13, 8, -(f * Math.PI) / 8 + 0.3, 4, 2.0);

  // --- TIER 2: Tapered Ivory Granite Keep Shaft ---
  fillInkPoly(
    ctx,
    [
      [154, 256],
      [204, 272],
      [196, 386],
      [148, 366],
    ],
    linGrad(ctx, 148, 256, 204, 386, [
      [0, '#FAF6EC'],
      [0.6, '#E2DAC9'],
      [1, '#BFB5A2'],
    ]),
    INK_OUTER,
    3.4,
  );
  fillInkPoly(
    ctx,
    [
      [204, 272],
      [308, 272],
      [314, 390],
      [196, 386],
    ],
    linGrad(ctx, 204, 272, 314, 390, [
      [0, '#EFE9DA'],
      [0.55, '#D2C9B6'],
      [1, '#A69C88'],
    ]),
    INK_OUTER,
    3.4,
  );
  fillInkPoly(
    ctx,
    [
      [308, 272],
      [358, 256],
      [362, 366],
      [314, 390],
    ],
    linGrad(ctx, 308, 272, 362, 366, [
      [0, '#BFB5A2'],
      [0.6, '#968B78'],
      [1, '#6E6454'],
    ]),
    INK_OUTER,
    3.4,
  );

  // Deep ambient shadow cast by upper corbel overhang onto Tier 2
  ctx.fillStyle = linGrad(ctx, 256, 256, 256, 294, [
    [0, 'rgba(34, 22, 18, 0.42)'],
    [1, 'rgba(34, 22, 18, 0)'],
  ]);
  ctx.beginPath();
  ctx.moveTo(154, 256);
  ctx.lineTo(204, 272);
  ctx.lineTo(308, 272);
  ctx.lineTo(358, 256);
  ctx.lineTo(360, 292);
  ctx.lineTo(308, 304);
  ctx.lineTo(204, 304);
  ctx.lineTo(152, 292);
  ctx.closePath();
  ctx.fill();

  // Horizontal gilded gold filigree belt around Tier 2
  fillInkPoly(
    ctx,
    [
      [148, 330],
      [198, 342],
      [312, 342],
      [362, 330],
      [362, 341],
      [312, 353],
      [198, 353],
      [148, 341],
    ],
    linGrad(ctx, 148, 336, 362, 336, [
      [0, '#FFF5B8'],
      [0.45, '#F2B528'],
      [1, '#8F560C'],
    ]),
    INK_OUTER,
    2.4,
  );

  // Arched gilded sanctuary gate at base center with glowing cyan core rune
  fillInkPoly(
    ctx,
    [
      [234, 446],
      [234, 398],
      [246, 382],
      [256, 376],
      [266, 382],
      [278, 398],
      [278, 448],
    ],
    linGrad(ctx, 234, 376, 278, 448, [
      [0, '#FFF4AE'],
      [0.5, '#D99B26'],
      [1, '#784A0C'],
    ]),
    INK_OUTER,
    2.8,
  );
  fillInkPoly(
    ctx,
    [
      [241, 446],
      [241, 402],
      [250, 390],
      [256, 386],
      [262, 390],
      [271, 402],
      [271, 447],
    ],
    linGrad(ctx, 256, 386, 256, 447, [
      [0, '#1B3A4B'],
      [0.55, '#0F2537'],
      [1, '#091522'],
    ]),
    INK_OUTER,
    2.0,
  );
  drawCyanRune(ctx, 256, 416, 13, 1, pulse + 0.15);
  drawCyanRune(ctx, 256, 304, 13, 0, pulse + 0.1);

  // Twin royal crimson banners with gold embroidered falcon crests
  drawFalconBanner(ctx, 208, 282, 34, 92, 3, f * 1.3);
  drawFalconBanner(ctx, 270, 282, 34, 92, -3, f * 1.3 + 1.1);

  // --- CURVED SPIRAL STONE STAIRCASE WITH BRASS RAILINGS (hugging left wall) ---
  const steps = [
    { x: 118, y: 406, w: 34, h: 11 },
    { x: 109, y: 389, w: 34, h: 11 },
    { x: 108, y: 372, w: 33, h: 11 },
    { x: 114, y: 355, w: 33, h: 11 },
    { x: 123, y: 338, w: 33, h: 11 },
    { x: 134, y: 321, w: 33, h: 11 },
    { x: 145, y: 304, w: 33, h: 11 },
    { x: 156, y: 287, w: 32, h: 11 },
  ];
  fillInkPoly(
    ctx,
    [
      [112, 410],
      [156, 292],
      [184, 296],
      [150, 420],
    ],
    linGrad(ctx, 112, 340, 184, 410, [
      [0, '#CFC6B2'],
      [0.5, '#9F9481'],
      [1, '#6E6353'],
    ]),
    INK_OUTER,
    2.6,
  );
  for (const st of steps) {
    fillInkPoly(
      ctx,
      [
        [st.x, st.y],
        [st.x + st.w, st.y + 4],
        [st.x + st.w, st.y + 4 + st.h],
        [st.x, st.y + st.h],
      ],
      '#A89E8B',
      INK_OUTER,
      2.1,
    );
    fillInkPoly(
      ctx,
      [
        [st.x, st.y],
        [st.x + 10, st.y - 7],
        [st.x + st.w + 8, st.y - 3],
        [st.x + st.w, st.y + 4],
      ],
      '#F9F5EA',
      INK_OUTER,
      2.1,
    );
  }
  for (let i = 0; i < steps.length; i += 2) {
    const st = steps[i];
    ctx.strokeStyle = INK_OUTER;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(st.x + 4, st.y - 2);
    ctx.lineTo(st.x + 4, st.y - 21);
    ctx.stroke();
    ctx.strokeStyle = '#F5BC34';
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }
  ctx.save();
  const drawRail = () => {
    ctx.beginPath();
    ctx.moveTo(122, 384);
    ctx.bezierCurveTo(102, 356, 116, 322, 160, 262);
  };
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK_OUTER;
  ctx.lineWidth = 6.8;
  drawRail();
  ctx.stroke();
  ctx.strokeStyle = linGrad(ctx, 108, 384, 162, 262, [
    [0, '#D49222'],
    [0.5, '#FFF3A8'],
    [1, '#F5B828'],
  ]);
  ctx.lineWidth = 3.4;
  drawRail();
  ctx.stroke();
  ctx.restore();

  // --- TIER 3: Flared Corbel Crown & Battlement Platform ---
  fillInkPoly(
    ctx,
    [
      [130, 232],
      [194, 248],
      [204, 274],
      [154, 258],
    ],
    linGrad(ctx, 130, 232, 204, 274, [
      [0, '#FAF5E8'],
      [1, '#BFB5A0'],
    ]),
    INK_OUTER,
    3.2,
  );
  fillInkPoly(
    ctx,
    [
      [194, 248],
      [318, 248],
      [308, 274],
      [204, 274],
    ],
    linGrad(ctx, 194, 248, 318, 274, [
      [0, '#EFE7D6'],
      [1, '#AEA38E'],
    ]),
    INK_OUTER,
    3.2,
  );
  fillInkPoly(
    ctx,
    [
      [318, 248],
      [382, 232],
      [358, 258],
      [308, 274],
    ],
    linGrad(ctx, 318, 248, 382, 232, [
      [0, '#B5AA95'],
      [1, '#7C7260'],
    ]),
    INK_OUTER,
    3.2,
  );

  // Gold gilded cornice rim
  fillInkPoly(
    ctx,
    [
      [126, 224],
      [192, 240],
      [320, 240],
      [386, 224],
      [382, 234],
      [318, 250],
      [194, 250],
      [130, 234],
    ],
    linGrad(ctx, 126, 224, 386, 240, [
      [0, '#FFF6BA'],
      [0.45, '#F5B828'],
      [1, '#965B0D'],
    ]),
    INK_OUTER,
    2.6,
  );

  // Upper battlement stone floor
  fillInkPoly(
    ctx,
    [
      [138, 212],
      [256, 176],
      [374, 212],
      [318, 240],
      [194, 240],
    ],
    linGrad(ctx, 160, 176, 352, 240, [
      [0, '#ECE4D2'],
      [0.5, '#CEC4AF'],
      [1, '#A39883'],
    ]),
    INK_OUTER,
    3.0,
  );

  // Rear & side granite crenellations capped in gold
  const drawMerlon = (mx: number, my: number, mw: number, mh: number, shade: 'light' | 'mid' | 'dark') => {
    const cTop = shade === 'light' ? '#FFFDF5' : shade === 'mid' ? '#EAE2D2' : '#CFC5B1';
    const cBot = shade === 'light' ? '#DED5C2' : shade === 'mid' ? '#BFB5A0' : '#948977';
    fillInkPoly(
      ctx,
      [
        [mx, my],
        [mx + mw, my],
        [mx + mw, my + mh],
        [mx, my + mh],
      ],
      linGrad(ctx, mx, my, mx + mw, my + mh, [
        [0, cTop],
        [1, cBot],
      ]),
      INK_OUTER,
      2.8,
    );
    fillInkPoly(
      ctx,
      [
        [mx - 2, my - 4],
        [mx + mw + 2, my - 4],
        [mx + mw + 1, my + 4],
        [mx - 1, my + 4],
      ],
      '#F8C63D',
      INK_OUTER,
      2.2,
    );
  };
  drawMerlon(168, 164, 30, 32, 'light');
  drawMerlon(241, 150, 30, 30, 'mid');
  drawMerlon(314, 164, 30, 32, 'dark');
  drawMerlon(128, 190, 28, 34, 'light');
  drawMerlon(356, 190, 28, 34, 'dark');

  // Heavy Rotating Brass Gear Ring mounted on the upper platform deck
  const gearSpin = (f * Math.PI) / 14;
  drawBrassGear(ctx, 266, 214, 78, 30, 14, gearSpin, 6, 2.4);

  // Kicking stone dust puffs around rotating brass base (intense at peak attack!)
  const dustAlpha = isAttackPeak ? 0.62 : 0.25;
  for (const [dx, dy, dr] of [
    [188, 224, 13],
    [346, 226, 15],
    [232, 236, 12],
    [310, 238, 12],
  ] as const) {
    ctx.fillStyle = `rgba(248, 240, 224, ${dustAlpha})`;
    ctx.beginPath();
    ctx.ellipse(dx, dy, dr, dr * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hovering cyan runes orbiting the keep
  const floatA = Math.sin((f / 4) * Math.PI * 2) * 5;
  drawCyanRune(ctx, 110, 276 + floatA, 9.5, 2, pulse);
  drawCyanRune(ctx, 400, 284 - floatA, 9.5, 1, pulse);
}

/* ============================================================================
 *  CREW & WEAPON LAYER (Chibi Elven Hero, Mechanical Ballista, Sun-Falcon)
 * ==========================================================================*/

function drawElvenHeroAndBallista(
  ctx: CanvasRenderingContext2D,
  state: SpriteAnimState,
  frameIdx: number,
): void {
  const f = ((Math.round(frameIdx) % 15) + 15) % 15;
  const isAtk = state === 'attack';

  // Dramatic Idle (poised ready) vs Attack (peak full pullback tension!)
  const drawRatio = isAtk
    ? f <= 8
      ? 0.52 + (f / 8) * 0.48
      : Math.max(0.28, 1.0 - (f - 8) * 0.11)
    : 0.12 + Math.sin((f / 15) * Math.PI * 2) * 0.05;
  const isPeak = isAtk && f >= 5 && f <= 10;
  const vib = isPeak ? (f % 2 === 0 ? 1.5 : -1.5) : 0;
  const bob = isAtk ? (isPeak ? -2 : 0) : Math.sin((f / 15) * Math.PI * 2) * 2.5;
  const flex = drawRatio * 12;

  // Hero placed cleanly left-back of the bowstring so ZERO string crosses his face!
  const hx = 178 - drawRatio * 5 + vib * 0.4;
  const hy = 224 + bob;

  // --- 1. BILLOWING CURVED EMERALD-GREEN ELVEN CAPE ---
  ctx.save();
  const capeSway = Math.sin((f / 15) * Math.PI * 2) * 4 + drawRatio * 8;
  const drawCapePath = () => {
    ctx.beginPath();
    ctx.moveTo(hx - 6, hy - 62);
    ctx.bezierCurveTo(hx - 34, hy - 48, hx - 64 - capeSway, hy - 18, hx - 56 - capeSway, hy + 4);
    ctx.bezierCurveTo(hx - 36 - capeSway * 0.4, hy + 10, hx - 12, hy + 4, hx + 6, hy - 4);
    ctx.quadraticCurveTo(hx + 4, hy - 34, hx - 6, hy - 62);
    ctx.closePath();
  };
  drawCapePath();
  ctx.fillStyle = linGrad(ctx, hx - 62, hy - 58, hx + 4, hy + 8, [
    [0, '#14532D'],
    [0.45, '#16A34A'],
    [0.85, '#22C55E'],
    [1, '#4ADE80'],
  ]);
  ctx.fill();
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = INK_CHARCOAL;
  ctx.stroke();

  // Soft curved emerald fabric fold + gold hem
  drawRimArc(
    ctx,
    hx - 16,
    hy - 50,
    hx - 46 - capeSway * 0.6,
    hy - 20,
    hx - 44 - capeSway * 0.7,
    hy - 2,
    'rgba(134, 239, 172, 0.68)',
    2.4,
  );
  ctx.restore();

  // --- 2. CHIBI ELVEN ARCHER HERO (Rounded organic 2.7-head Super-Deformed anatomy) ---
  // Armored golden boots / greaves
  const drawBoot = (bx: number, by: number) => {
    ctx.beginPath();
    ctx.moveTo(bx - 7, by - 26);
    ctx.quadraticCurveTo(bx - 9, by - 8, bx - 8, by);
    ctx.quadraticCurveTo(bx + 2, by + 3, bx + 11, by);
    ctx.quadraticCurveTo(bx + 8, by - 12, bx + 6, by - 26);
    ctx.closePath();
    ctx.fillStyle = linGrad(ctx, bx - 8, by - 26, bx + 10, by, [
      [0, '#FFE985'],
      [0.5, '#D4921E'],
      [1, '#7A4B0A'],
    ]);
    ctx.fill();
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = INK_OUTER;
    ctx.stroke();
  };
  drawBoot(hx - 7, hy);
  drawBoot(hx + 11, hy);

  // Sculpted emerald tunic + curved golden breastplate cuirass
  ctx.beginPath();
  ctx.moveTo(hx - 16, hy - 62);
  ctx.quadraticCurveTo(hx + 2, hy - 68, hx + 18, hy - 62);
  ctx.quadraticCurveTo(hx + 22, hy - 42, hx + 16, hy - 24);
  ctx.quadraticCurveTo(hx + 1, hy - 18, hx - 14, hy - 24);
  ctx.quadraticCurveTo(hx - 20, hy - 42, hx - 16, hy - 62);
  ctx.closePath();
  ctx.fillStyle = linGrad(ctx, hx - 16, hy - 64, hx + 18, hy - 22, [
    [0, '#FFF5B2'],
    [0.36, '#F5B828'],
    [0.78, '#B87612'],
    [1, '#784708'],
  ]);
  ctx.fill();
  ctx.lineWidth = 3.0;
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();

  // Emerald belt sash + cyan sun gem buckle
  fillInkPoly(
    ctx,
    [
      [hx - 15, hy - 33],
      [hx + 17, hy - 33],
      [hx + 16, hy - 24],
      [hx - 14, hy - 24],
    ],
    '#15803D',
    INK_OUTER,
    2.0,
  );
  drawBloom(ctx, hx + 2, hy - 46, 9, 'rgba(92, 240, 255, 0.7)');

  // Back rounded golden pauldron
  ctx.beginPath();
  ctx.ellipse(hx - 16, hy - 56, 12, 9, -0.25, 0, Math.PI * 2);
  ctx.fillStyle = linGrad(ctx, hx - 26, hy - 64, hx - 6, hy - 48, [
    [0, '#FFF5B2'],
    [1, '#C48118'],
  ]);
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();

  // Large Expressive Chibi Head (completely unobstructed!)
  const headCx = hx + 2;
  const headCy = hy - 84;

  // Flowing silky crimson feather plume sweeping back from gilded helmet crest
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(headCx - 2, headCy - 24);
  ctx.bezierCurveTo(headCx - 16, headCy - 52, headCx - 58, headCy - 40, headCx - 64, headCy + 2);
  ctx.bezierCurveTo(headCx - 46, headCy - 8, headCx - 30, headCy - 4, headCx - 24, headCy - 2);
  ctx.quadraticCurveTo(headCx - 42, headCy + 8, headCx - 44, headCy + 16);
  ctx.quadraticCurveTo(headCx - 20, headCy + 6, headCx - 8, headCy - 14);
  ctx.closePath();
  ctx.fillStyle = linGrad(ctx, headCx - 64, headCy - 42, headCx, headCy + 12, [
    [0, '#991B1B'],
    [0.45, '#DC2626'],
    [0.82, '#F87171'],
    [1, '#EF4444'],
  ]);
  ctx.fill();
  ctx.lineWidth = 3.0;
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();
  drawRimArc(
    ctx,
    headCx - 8,
    headCy - 32,
    headCx - 32,
    headCy - 38,
    headCx - 54,
    headCy - 12,
    'rgba(255, 212, 206, 0.78)',
    2.4,
  );
  ctx.restore();

  // Sunlit Chibi Elven head & jaw
  ctx.beginPath();
  ctx.ellipse(headCx + 2, headCy + 2, 21.5, 20.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = radGrad(ctx, headCx + 6, headCy - 2, 3, 24, [
    [0, '#FFE6CC'],
    [0.65, '#F5C49B'],
    [1, '#D49870'],
  ]);
  ctx.fill();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();

  // Pointed Elven ear + blonde sideburn lock
  fillInkPoly(
    ctx,
    [
      [headCx - 16, headCy + 1],
      [headCx - 31, headCy - 8],
      [headCx - 16, headCy + 10],
    ],
    '#F5C49B',
    INK_OUTER,
    2.4,
  );

  // Expressive determined Elven eyes locked downrange
  const drawEye = (ex: number, ey: number, rx: number, ry: number) => {
    ctx.beginPath();
    ctx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = INK_CHARCOAL;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(ex + 1.2, ey + 0.6, rx * 0.58, ry * 0.68, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#0D9488';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(ex + 1.7, ey + 0.4, rx * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = '#0F172A';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(ex - 0.6, ey - 1.5, rx * 0.26, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
  };
  drawEye(headCx + 6, headCy + 3, 4.4, 5.2);
  drawEye(headCx + 17, headCy + 3, 3.6, 4.8);

  // Determined golden-blonde brow ridge + subtle heroic nose & confident smirk
  ctx.strokeStyle = INK_OUTER;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(headCx + 1, headCy - 4);
  ctx.lineTo(headCx + 11, headCy - 1);
  ctx.moveTo(headCx + 14, headCy - 1);
  ctx.lineTo(headCx + 22, headCy - 4);
  ctx.stroke();

  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(headCx + 12, headCy + 6);
  ctx.lineTo(headCx + 14, headCy + 8);
  ctx.moveTo(headCx + 8, headCy + 13);
  ctx.quadraticCurveTo(headCx + 13, headCy + 15, headCx + 17, headCy + 12);
  ctx.stroke();

  // Sculpted Curved Golden Elven Helmet with Winged Temple Fins
  ctx.beginPath();
  ctx.moveTo(headCx - 21, headCy - 1);
  ctx.bezierCurveTo(headCx - 20, headCy - 26, headCx + 12, headCy - 32, headCx + 24, headCy - 4);
  ctx.quadraticCurveTo(headCx + 12, headCy - 10, headCx + 4, headCy - 1);
  ctx.quadraticCurveTo(headCx - 7, headCy - 10, headCx - 21, headCy - 1);
  ctx.closePath();
  ctx.fillStyle = linGrad(ctx, headCx - 20, headCy - 28, headCx + 24, headCy, [
    [0, '#FFF8BE'],
    [0.4, '#F5B828'],
    [0.82, '#B87612'],
    [1, '#7D4B09'],
  ]);
  ctx.fill();
  ctx.lineWidth = 3.0;
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();

  // Winged helmet cheek fin
  ctx.beginPath();
  ctx.moveTo(headCx - 16, headCy - 5);
  ctx.quadraticCurveTo(headCx - 28, headCy - 18, headCx - 28, headCy - 26);
  ctx.quadraticCurveTo(headCx - 14, headCy - 20, headCx - 10, headCy - 14);
  ctx.closePath();
  ctx.fillStyle = '#FFF3A8';
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();

  // Front sculpted double-layered golden pauldron
  ctx.beginPath();
  ctx.ellipse(hx + 7, hy - 54, 14, 10, 0.15, 0, Math.PI * 2);
  ctx.fillStyle = linGrad(ctx, hx - 6, hy - 64, hx + 20, hy - 44, [
    [0, '#FFF7B8'],
    [0.5, '#F5B828'],
    [1, '#9E610E'],
  ]);
  ctx.fill();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();

  // --- 3. OVERSIZED MECHANICAL GOLDEN BALLISTA (shifted cleanly right of Hero face!) ---
  const pivotX = 278 + vib * 0.3;
  const pivotY = 204;

  // Brass swivel yoke
  fillInkPoly(
    ctx,
    [
      [pivotX - 15, pivotY + 20],
      [pivotX - 9, pivotY - 2],
      [pivotX + 12, pivotY - 2],
      [pivotX + 17, pivotY + 20],
    ],
    linGrad(ctx, pivotX - 14, pivotY, pivotX + 16, pivotY + 20, [
      [0, '#FFF09E'],
      [0.5, '#D49222'],
      [1, '#78480A'],
    ]),
    INK_OUTER,
    2.6,
  );

  // Back-upper curved enchanted amber wood prod arm + gold wing-plate
  const upTipX = 266 - flex * 0.85 + vib * 0.7;
  const upTipY = 114 + flex * 0.4;
  ctx.beginPath();
  ctx.moveTo(294, 184);
  ctx.quadraticCurveTo(286, 142, upTipX + 8, upTipY + 4);
  ctx.lineTo(upTipX - 6, upTipY + 12);
  ctx.quadraticCurveTo(268, 152, 276, 190);
  ctx.closePath();
  ctx.fillStyle = linGrad(ctx, upTipX, upTipY, 294, 190, [
    [0, '#DF7A20'],
    [0.5, '#9A430D'],
    [1, '#592204'],
  ]);
  ctx.fill();
  ctx.lineWidth = 3.0;
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();

  // Gold swept wing armor plate over upper limb
  ctx.beginPath();
  ctx.moveTo(296, 178);
  ctx.quadraticCurveTo(288, 144, upTipX + 12, upTipY + 16);
  ctx.quadraticCurveTo(274, 162, 282, 186);
  ctx.closePath();
  ctx.fillStyle = linGrad(ctx, upTipX, upTipY, 296, 186, [
    [0, '#FFF6B8'],
    [0.5, '#F5B828'],
    [1, '#A66710'],
  ]);
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();

  // Enchanted amber wood stock + golden guide rail (aims cleanly down-right)
  const tailX = 212;
  const tailY = 186;
  const noseX = 352;
  const noseY = 220;
  fillInkPoly(
    ctx,
    [
      [tailX, tailY - 7],
      [noseX, noseY - 10],
      [noseX + 6, noseY + 3],
      [tailX - 2, tailY + 10],
    ],
    linGrad(ctx, tailX, tailY - 10, noseX, noseY + 6, [
      [0, '#8A3A0B'],
      [0.45, '#CE6E1E'],
      [0.85, '#9E460F'],
      [1, '#592204'],
    ]),
    INK_OUTER,
    3.2,
  );
  fillInkPoly(
    ctx,
    [
      [tailX + 4, tailY - 9],
      [noseX + 4, noseY - 11],
      [noseX + 2, noseY - 3],
      [tailX + 2, tailY - 2],
    ],
    linGrad(ctx, tailX, tailY - 10, noseX, noseY - 6, [
      [0, '#FFF7BE'],
      [0.5, '#F5BA2E'],
      [1, '#B37314'],
    ]),
    INK_OUTER,
    2.2,
  );

  // Swept Sculpted Golden Falcon-Wing Armor Housing at ballista front (no flat chunk!)
  ctx.beginPath();
  ctx.moveTo(292, 180);
  ctx.bezierCurveTo(306, 162, 336, 164, 354, 184);
  ctx.quadraticCurveTo(358, 206, 334, 224);
  ctx.quadraticCurveTo(308, 218, 294, 206);
  ctx.closePath();
  ctx.fillStyle = linGrad(ctx, 292, 164, 356, 224, [
    [0, '#FFF7BA'],
    [0.45, '#F5B828'],
    [0.82, '#C27E16'],
    [1, '#7D4B09'],
  ]);
  ctx.fill();
  ctx.lineWidth = 3.0;
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();

  // Carved feather-wing filigree lines + glowing cyan socket on crest housing
  ctx.strokeStyle = INK_INNER;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(302, 182);
  ctx.quadraticCurveTo(324, 174, 344, 186);
  ctx.moveTo(302, 192);
  ctx.quadraticCurveTo(324, 186, 346, 198);
  ctx.stroke();
  drawBloom(ctx, 326, 200, 12, 'rgba(74, 244, 255, 0.72)');
  ctx.beginPath();
  ctx.arc(326, 200, 6.2, 0, Math.PI * 2);
  ctx.fillStyle = '#5EF2FF';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();

  // Front-lower curved enchanted amber wood prod arm + gold wing-plate
  const lowTipX = 368 - flex * 0.85 + vib * 0.7;
  const lowTipY = 268 - flex * 0.22;
  ctx.beginPath();
  ctx.moveTo(322, 208);
  ctx.quadraticCurveTo(352, 226, lowTipX + 6, lowTipY - 4);
  ctx.lineTo(lowTipX - 8, lowTipY + 6);
  ctx.quadraticCurveTo(334, 242, 310, 216);
  ctx.closePath();
  ctx.fillStyle = linGrad(ctx, 312, 208, lowTipX, lowTipY, [
    [0, '#DF7A20'],
    [0.5, '#9A430D'],
    [1, '#592204'],
  ]);
  ctx.fill();
  ctx.lineWidth = 3.0;
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(324, 212);
  ctx.quadraticCurveTo(352, 232, lowTipX + 2, lowTipY + 4);
  ctx.quadraticCurveTo(334, 248, 316, 222);
  ctx.closePath();
  ctx.fillStyle = linGrad(ctx, 316, 212, lowTipX, lowTipY, [
    [0, '#FFF6B8'],
    [0.5, '#F5B828'],
    [1, '#A66710'],
  ]);
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();

  // Blazing Sun-Crystals mounted at both ballista limb tips
  drawSunCrystal(ctx, upTipX - 4, upTipY - 5, 24, 34, -0.35, isPeak ? 1.45 : 0.75);
  drawSunCrystal(ctx, lowTipX + 4, lowTipY + 6, 26, 36, 2.45, isPeak ? 1.45 : 0.75);

  // --- 4. GLOWING ETHEREAL ENERGY BOWSTRING (clear of Hero's face!) ---
  const drawHandX = 216 - drawRatio * 12 + vib;
  const drawHandY = 184 + bob * 0.4;
  const stringTopX = upTipX - 4;
  const stringTopY = upTipY - 3;
  const stringBotX = lowTipX + 4;
  const stringBotY = lowTipY + 4;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = isPeak ? 'rgba(255, 214, 70, 0.94)' : 'rgba(255, 214, 70, 0.56)';
  ctx.lineWidth = isPeak ? 8.5 : 5;
  ctx.beginPath();
  ctx.moveTo(stringTopX, stringTopY);
  ctx.lineTo(drawHandX, drawHandY);
  ctx.lineTo(stringBotX, stringBotY);
  ctx.stroke();

  ctx.strokeStyle = '#E8FFFF';
  ctx.lineWidth = isPeak ? 3.2 : 2.0;
  ctx.stroke();
  ctx.restore();

  // --- 5. NOTCHED GLOWING CRYSTALLINE ARROW + SWIRLING EMBERS & ARCS ---
  const arrowTailX = drawHandX;
  const arrowTailY = drawHandY;
  const arrowTipX = 408 - drawRatio * 6 + vib;
  const arrowTipY = 234 - drawRatio * 2 + vib * 0.25;
  const arrowAng = Math.atan2(arrowTipY - arrowTailY, arrowTipX - arrowTailX);
  const arrowLen = Math.hypot(arrowTipX - arrowTailX, arrowTipY - arrowTailY);

  ctx.save();
  ctx.translate(arrowTailX, arrowTailY);
  ctx.rotate(arrowAng);

  if (isPeak) {
    drawBloom(ctx, arrowLen * 0.88, 0, 52, 'rgba(92, 238, 255, 0.68)', 'rgba(255, 215, 70, 0.28)');
    // Surging cyan & gold helical energy arcs
    ctx.strokeStyle = 'rgba(128, 248, 255, 0.94)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(16, -4);
    ctx.bezierCurveTo(arrowLen * 0.32, -26, arrowLen * 0.65, 24, arrowLen * 0.98, -9);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 224, 92, 0.94)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(20, 6);
    ctx.bezierCurveTo(arrowLen * 0.36, 24, arrowLen * 0.68, -22, arrowLen * 0.96, 8);
    ctx.stroke();
  } else {
    drawBloom(ctx, arrowLen * 0.88, 0, 24, 'rgba(92, 238, 255, 0.34)');
  }

  // Cyan luminous fletching fins
  fillInkPoly(
    ctx,
    [
      [0, 0],
      [-12, -10],
      [12, -9],
      [18, -2],
      [18, 2],
      [12, 9],
      [-12, 10],
    ],
    '#4FF4FF',
    INK_OUTER,
    2.0,
  );

  // Enchanted golden-cyan arrow shaft
  fillInkPoly(
    ctx,
    [
      [4, -3.5],
      [arrowLen - 26, -3.5],
      [arrowLen - 26, 3.5],
      [4, 3.5],
    ],
    linGrad(ctx, 0, -4, arrowLen, 4, [
      [0, '#FFF5B8'],
      [0.5, '#F5B828'],
      [1, '#80F8FF'],
    ]),
    INK_OUTER,
    2.2,
  );

  // Massive faceted crystalline Sun-Broadhead
  fillInkPoly(
    ctx,
    [
      [arrowLen - 34, -13],
      [arrowLen + 10, 0],
      [arrowLen - 34, 13],
      [arrowLen - 24, 0],
    ],
    linGrad(ctx, arrowLen - 34, -12, arrowLen + 10, 12, [
      [0, '#5CEEFF'],
      [0.45, '#FFFFFF'],
      [0.85, '#FFE869'],
      [1, '#F59E0B'],
    ]),
    INK_OUTER,
    2.6,
  );
  ctx.restore();

  if (isPeak) {
    drawStarSpark(ctx, arrowTipX, arrowTipY, 24, '#FFFFFF', '#5CEEFF');
    for (const [ex, ey, er, ecol] of [
      [arrowTipX - 30, arrowTipY - 26, 4.0, '#FFE869'],
      [arrowTipX + 18, arrowTipY - 18, 3.4, '#80F8FF'],
      [arrowTipX - 16, arrowTipY + 28, 3.6, '#FFE869'],
      [arrowTipX - 60, arrowTipY - 20, 2.8, '#FFFFFF'],
      [upTipX - 24, upTipY - 18, 3.2, '#FFE869'],
      [lowTipX + 20, lowTipY + 22, 3.2, '#80F8FF'],
    ] as const) {
      ctx.fillStyle = ecol;
      ctx.beginPath();
      ctx.arc(ex, ey, er, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    drawStarSpark(ctx, arrowTipX, arrowTipY, 10, '#FFFFFF', '#5CEEFF');
  }

  // Hero's curved articulated golden arm & gauntlet fist gripping the drawstring!
  ctx.beginPath();
  ctx.moveTo(hx + 6, hy - 54);
  ctx.quadraticCurveTo(hx + 16, hy - 40, drawHandX + 2, drawHandY + 4);
  ctx.lineTo(drawHandX + 5, drawHandY - 5);
  ctx.quadraticCurveTo(hx + 20, hy - 46, hx + 12, hy - 56);
  ctx.closePath();
  ctx.fillStyle = linGrad(ctx, hx, hy - 56, drawHandX, drawHandY + 4, [
    [0, '#FFF5B2'],
    [0.5, '#F5B828'],
    [1, '#9E610E'],
  ]);
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(drawHandX + 1, drawHandY + 1, 7.2, 0, Math.PI * 2);
  ctx.fillStyle = '#FFE480';
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();

  // --- 6. MAGICAL SUN-FALCON COMPANION WITH LUSH FEATHERED SOLAR WINGS ---
  const fx = 324;
  const fy = 160 + Math.sin((f / 15) * Math.PI * 2) * 1.5;
  const wingFlap = isPeak ? -7 : Math.sin((f / 15) * Math.PI * 2) * 4;

  drawBloom(ctx, fx, fy - 18, 44, 'rgba(255, 224, 92, 0.56)', 'rgba(255, 130, 28, 0.18)');

  // Far sweeping multi-feathered solar wing
  ctx.beginPath();
  ctx.moveTo(fx - 4, fy - 16);
  ctx.bezierCurveTo(fx - 18, fy - 42 + wingFlap, fx - 38, fy - 46 + wingFlap, fx - 44, fy - 34 + wingFlap);
  ctx.quadraticCurveTo(fx - 28, fy - 24 + wingFlap * 0.7, fx - 36, fy - 18 + wingFlap * 0.5);
  ctx.quadraticCurveTo(fx - 20, fy - 12, fx - 26, fy - 8 + wingFlap * 0.3);
  ctx.quadraticCurveTo(fx - 10, fy - 4, fx - 4, fy - 16);
  ctx.closePath();
  ctx.fillStyle = linGrad(ctx, fx - 44, fy - 44, fx, fy - 8, [
    [0, '#FFFBEB'],
    [0.45, '#FBBF24'],
    [1, '#EA580C'],
  ]);
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();

  // Near sweeping multi-feathered solar wing
  ctx.beginPath();
  ctx.moveTo(fx + 2, fy - 16);
  ctx.bezierCurveTo(fx + 18, fy - 44 + wingFlap, fx + 40, fy - 48 + wingFlap, fx + 48, fy - 36 + wingFlap);
  ctx.quadraticCurveTo(fx + 32, fy - 24 + wingFlap * 0.7, fx + 40, fy - 18 + wingFlap * 0.5);
  ctx.quadraticCurveTo(fx + 22, fy - 12, fx + 28, fy - 8 + wingFlap * 0.3);
  ctx.quadraticCurveTo(fx + 12, fy - 4, fx + 2, fy - 16);
  ctx.closePath();
  ctx.fillStyle = linGrad(ctx, fx, fy - 14, fx + 48, fy - 46, [
    [0, '#EA580C'],
    [0.45, '#FBBF24'],
    [1, '#FFFBEB'],
  ]);
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();

  // Sculpted rounded Falcon chest, head, crest feathers & tail
  ctx.beginPath();
  ctx.moveTo(fx - 10, fy - 4);
  ctx.quadraticCurveTo(fx - 15, fy - 24, fx - 4, fy - 34);
  ctx.quadraticCurveTo(fx - 14, fy - 40, fx - 18, fy - 36);
  ctx.quadraticCurveTo(fx - 6, fy - 38, fx + 4, fy - 33);
  ctx.quadraticCurveTo(fx + 13, fy - 24, fx + 8, fy - 4);
  ctx.lineTo(fx - 12, fy + 10);
  ctx.quadraticCurveTo(fx - 14, fy + 2, fx - 10, fy - 4);
  ctx.closePath();
  ctx.fillStyle = linGrad(ctx, fx - 12, fy - 36, fx + 10, fy + 8, [
    [0, '#FEF08A'],
    [0.45, '#F59E0B'],
    [1, '#9A3412'],
  ]);
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();

  // Hooked golden raptor beak & glowing cyan falcon eye
  fillInkPoly(
    ctx,
    [
      [fx + 7, fy - 28],
      [fx + 18, fy - 24],
      [fx + 9, fy - 20],
    ],
    '#FFE869',
    INK_OUTER,
    1.8,
  );
  ctx.beginPath();
  ctx.arc(fx + 4.5, fy - 26, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = '#5CEEFF';
  ctx.fill();

  // Golden talons gripping the ballista crest
  ctx.strokeStyle = INK_OUTER;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(fx - 2, fy - 4);
  ctx.lineTo(fx - 2, fy + 5);
  ctx.moveTo(fx + 5, fy - 4);
  ctx.lineTo(fx + 5, fy + 5);
  ctx.stroke();
}

/* ============================================================================
 *  PUBLIC RENDERERS (Game 256×256 Layers + 512×512 Studio Concept Sheet)
 * ==========================================================================*/

export function renderSunFalconTowerBase(
  targetSize = 256,
  frameIdx = 0,
  animState: SpriteAnimState = 'idle',
): HTMLCanvasElement {
  const [hi, hiCtx] = makeVectorCanvas(SUN_FALCON_NATIVE_SIZE);
  drawTowerFoundationAndKeep(hiCtx, frameIdx, animState === 'attack');
  if (targetSize === SUN_FALCON_NATIVE_SIZE) return hi;

  const [out, outCtx] = makeVectorCanvas(targetSize);
  outCtx.drawImage(hi, 0, 0, targetSize, targetSize);
  return out;
}

export function renderSunFalconTowerChar(
  targetSize = 256,
  state: SpriteAnimState = 'idle',
  frameIdx = 0,
): HTMLCanvasElement {
  const [hi, hiCtx] = makeVectorCanvas(SUN_FALCON_NATIVE_SIZE);
  drawElvenHeroAndBallista(hiCtx, state, frameIdx);
  if (targetSize === SUN_FALCON_NATIVE_SIZE) return hi;

  const [out, outCtx] = makeVectorCanvas(targetSize);
  outCtx.drawImage(hi, 0, 0, targetSize, targetSize);
  return out;
}

export function renderSunFalconTowerComposite(
  targetSize = 256,
  state: SpriteAnimState = 'attack',
  frameIdx = 7,
): HTMLCanvasElement {
  const [hi, hiCtx] = makeVectorCanvas(SUN_FALCON_NATIVE_SIZE);
  drawTowerFoundationAndKeep(hiCtx, frameIdx, state === 'attack');
  drawElvenHeroAndBallista(hiCtx, state, frameIdx);
  if (targetSize === SUN_FALCON_NATIVE_SIZE) return hi;

  const [out, outCtx] = makeVectorCanvas(targetSize);
  outCtx.drawImage(hi, 0, 0, targetSize, targetSize);
  return out;
}

export function renderSunFalconConceptSheet(
  canvas: HTMLCanvasElement,
  frameIdx = 7,
  state: SpriteAnimState = 'attack',
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.imageSmoothingEnabled = true;
  if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';

  ctx.fillStyle = '#E5E7EB';
  ctx.fillRect(0, 0, w, h);

  const sprite = renderSunFalconTowerComposite(SUN_FALCON_NATIVE_SIZE, state, frameIdx);
  const fit = Math.min(w, h) * 0.9;
  ctx.drawImage(sprite, (w - fit) / 2, (h - fit) / 2, fit, fit);
}
