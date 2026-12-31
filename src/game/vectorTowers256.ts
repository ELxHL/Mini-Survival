/**
 * Modern Casual 2D Hand-Drawn Cel-Shading Tower Art Engine (256×256).
 * Inspired by Kingdom Rush / Gold Tower Defense architectural craft:
 *   - ZERO pixel art, ZERO flat geometric blocks, ZERO ctx.roundRect (iOS 15 safe)
 *   - Multi-layered storytelling props: stone quoins, timber corbels, shingled
 *     awnings, hanging brass lanterns, ladders, archery targets, ammo crates,
 *     cannonball stacks, powder kegs, copper exhaust chimneys, brass gear rings,
 *     flying buttresses, gothic stained-glass tracery, velvet guild sashes,
 *     carved rune plinths, floating spellbooks & animated smoke/glow halos.
 *   - 3 tower types × 5 rarities = 15 genuinely DISTINCT monumental silhouettes.
 *
 * Split-layer rendering keeps structures stationary when defenders aim left/right:
 *   - `base`: 4 ambient animation frames (flags, flames, smoke, lanterns, gems)
 *   - `char`: 15 idle/attack frames (chibi defender, bow/cannon/staff, recoil/VFX)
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

/* ============================================================================
 *  Shared Hand-Drawn Architectural Detail Helpers
 * ==========================================================================*/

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
    4.6,
    true,
  );
  // Subtle flagstone vertical seams along plinth face
  ctx.save();
  ctx.strokeStyle = 'rgba(43, 24, 18, 0.42)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 5; i++) {
    const sx = x + (w * i) / 5 + (i % 2 === 0 ? -3 : 3);
    ctx.beginPath();
    ctx.moveTo(sx, y + 3);
    ctx.lineTo(sx - 1, y + h - 3);
    ctx.stroke();
  }
  ctx.restore();
  if (trimGlow) {
    fillStrokeRRect(ctx, x + 14, y + h * 0.44, w - 28, 4.5, 2.2, trimGlow, undefined, 0);
  }
}

function drawRunePlinth(
  ctx: CanvasRenderingContext2D,
  w: number,
  y: number,
  h: number,
  topCol: string,
  midCol: string,
  botCol: string,
  runeCol: string,
  frameIdx: number,
) {
  const x = 128 - w / 2;
  // Upper stepped lip
  fillStrokeRRect(ctx, x + 12, y - 8, w - 24, 14, 6, linGrad(ctx, x + 12, y - 8, x + w - 12, y + 6, [
    [0, topCol],
    [0.55, midCol],
    [1, botCol],
  ]), INK, 3.8, true);
  // Main octagonal-chamfered lower plinth
  fillStrokePoly(
    ctx,
    [
      [x + 6, y],
      [x + w - 6, y],
      [x + w + 4, y + h * 0.6],
      [x + w - 8, y + h],
      [x + 8, y + h],
      [x - 4, y + h * 0.6],
    ],
    linGrad(ctx, x, y, x + w, y + h, [
      [0, topCol],
      [0.45, midCol],
      [1, botCol],
    ]),
    INK,
    4.6,
  );
  // Carved glowing rune glyphs across plinth face
  const glowA = 0.72 + (frameIdx % 2) * 0.28;
  ctx.save();
  ctx.globalAlpha = glowA;
  ctx.strokeStyle = runeCol;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    if (i === 0) continue;
    const rx = 128 + i * (w * 0.16);
    const ry = y + h * 0.52;
    ctx.beginPath();
    if (Math.abs(i) === 1) {
      ctx.moveTo(rx, ry - 5);
      ctx.lineTo(rx + 4, ry);
      ctx.lineTo(rx, ry + 5);
      ctx.lineTo(rx - 4, ry);
      ctx.closePath();
    } else {
      ctx.moveTo(rx - 3, ry - 4);
      ctx.lineTo(rx + 3, ry + 4);
      ctx.moveTo(rx, ry - 5);
      ctx.lineTo(rx, ry + 5);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawRivets(ctx: CanvasRenderingContext2D, pts: ReadonlyArray<readonly [number, number]>, col: string, r = 3.6) {
  for (const [x, y] of pts) {
    fillStrokeCircle(ctx, x, y, r, radGrad(ctx, x - r * 0.3, y - r * 0.3, 0.4, r * 1.1, [
      [0, '#ffffff'],
      [0.45, col],
      [1, '#5a3d1a'],
    ]), INK, 1.9);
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
  scale = 1,
) {
  drawSmoothFlame(ctx, cx, cy - 2 * scale, 10 * scale, outer, mid, core, frameIdx);
  fillStrokePoly(
    ctx,
    [
      [cx - 11 * scale, cy - 3 * scale],
      [cx + 11 * scale, cy - 3 * scale],
      [cx + 7.5 * scale, cy + 7 * scale],
      [cx - 7.5 * scale, cy + 7 * scale],
    ],
    linGrad(ctx, cx - 10 * scale, cy, cx + 10 * scale, cy + 6 * scale, [
      [0, '#ffe078'],
      [0.5, '#b87a24'],
      [1, '#5e3912'],
    ]),
    INK,
    3.2,
  );
}

/** Alternating carved corner stone blocks (quoins) along a vertical wall edge */
function drawQuoins(
  ctx: CanvasRenderingContext2D,
  blocks: ReadonlyArray<readonly [number, number, number, number]>,
  lightCol: string,
  darkCol: string,
) {
  for (const [x, y, w, h] of blocks) {
    fillStrokePoly(
      ctx,
      [
        [x, y + 1],
        [x + w, y],
        [x + w - 1, y + h],
        [x + 1, y + h - 1],
      ],
      linGrad(ctx, x, y, x + w, y + h, [
        [0, lightCol],
        [1, darkCol],
      ]),
      INK,
      2.6,
    );
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 248, 220, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + 2.5, y + 3);
    ctx.lineTo(x + w - 3, y + 2.2);
    ctx.stroke();
    ctx.restore();
  }
}

/** Curved timber or stone corbel bracket supporting overhanging watch-decks */
function drawCorbelBracket(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: 1 | -1,
  w: number,
  h: number,
  topCol: string,
  botCol: string,
) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + dir * w, y);
  ctx.lineTo(x + dir * w, y + h * 0.34);
  ctx.quadraticCurveTo(x + dir * w * 0.32, y + h * 0.48, x + dir * 2, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fillStyle = linGrad(ctx, x, y, x + dir * w, y + h, [
    [0, topCol],
    [1, botCol],
  ]);
  ctx.fill();
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

/** Hanging wrought-iron & brass lantern with gentle sway and warm glow halo */
function drawHangingLantern(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  frameIdx: number,
  glowRgba = 'rgba(255, 206, 92, 0.72)',
  coreCol = '#FFF5B8',
) {
  const sway = Math.sin((frameIdx / 4) * Math.PI * 2) * 0.11;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  // Hook chain
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 9);
  ctx.stroke();
  // Warm glow pool
  drawGlow(ctx, 0, 17, 21, glowRgba);
  // Hexagonal brass lantern body
  fillStrokePoly(ctx, [[-7, 11], [7, 11], [5.5, 24], [-5.5, 24]], coreCol, INK, 2.4);
  // Warm orange lower glass bevel
  ctx.fillStyle = 'rgba(255, 148, 42, 0.58)';
  ctx.fillRect(-4.5, 18, 9, 5);
  // Lantern cross mullion + peaked brass cap + base plate
  ctx.strokeStyle = '#52341A';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 11); ctx.lineTo(0, 24);
  ctx.stroke();
  fillStrokePoly(ctx, [[-9.5, 12], [0, 6], [9.5, 12]], linGrad(ctx, -8, 6, 8, 12, [[0, '#FFE47A'], [1, '#7D4A14']]), INK, 2.4);
  fillStrokeRRect(ctx, -7, 23, 14, 4, 2, '#6E4518', INK, 2.2);
  ctx.restore();
}

/** Hand-drawn wooden siege ladder leaning softly against a tower wall */
function drawWoodenLadder(ctx: CanvasRenderingContext2D, x: number, topY: number, botY: number, w: number) {
  ctx.save();
  ctx.lineCap = 'round';
  // Drop shadow on wall
  ctx.strokeStyle = 'rgba(32, 18, 14, 0.35)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x + 3, topY + 2); ctx.lineTo(x + 1, botY);
  ctx.moveTo(x + w + 3, topY + 2); ctx.lineTo(x + w + 1, botY);
  ctx.stroke();
  // Side rails
  ctx.strokeStyle = INK; ctx.lineWidth = 7.2;
  ctx.beginPath();
  ctx.moveTo(x, topY); ctx.lineTo(x - 2, botY);
  ctx.moveTo(x + w, topY); ctx.lineTo(x + w - 2, botY);
  ctx.stroke();
  ctx.strokeStyle = '#B8783D'; ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(x, topY); ctx.lineTo(x - 2, botY);
  ctx.moveTo(x + w, topY); ctx.lineTo(x + w - 2, botY);
  ctx.stroke();
  // Rungs
  const steps = Math.max(3, Math.round((botY - topY) / 14));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const ry = topY + (botY - topY) * t;
    const rx = x - t * 2;
    ctx.strokeStyle = INK; ctx.lineWidth = 5.4;
    ctx.beginPath(); ctx.moveTo(rx - 1, ry); ctx.lineTo(rx + w + 1, ry); ctx.stroke();
    ctx.strokeStyle = '#D99B58'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(rx, ry - 0.3); ctx.lineTo(rx + w, ry - 0.3); ctx.stroke();
  }
  ctx.restore();
}

/** Scalloped overlapping shingled turret awning roof (iconic Kingdom Rush silhouette accent!) */
function drawShingledAwning(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  lightCol: string,
  midCol: string,
  darkCol: string,
  trimCol: string,
) {
  // Subtle underside shadow
  ctx.fillStyle = 'rgba(28, 14, 24, 0.38)';
  ctx.beginPath();
  ctx.moveTo(x + 4, y + h);
  ctx.lineTo(x + w - 2, y + h);
  ctx.lineTo(x + w - 6, y + h + 8);
  ctx.lineTo(x + 8, y + h + 8);
  ctx.closePath();
  ctx.fill();

  // Sloped trapezoidal roof shell
  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(x + w * 0.24, y);
    ctx.quadraticCurveTo(x + w * 0.56, y - 3, x + w * 0.92, y + 4);
    ctx.quadraticCurveTo(x + w * 0.98, y + h * 0.55, x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.quadraticCurveTo(x + w * 0.08, y + h * 0.48, x + w * 0.24, y);
    ctx.closePath();
  };
  trace();
  ctx.fillStyle = linGrad(ctx, x, y, x + w, y + h, [
    [0, lightCol],
    [0.52, midCol],
    [1, darkCol],
  ]);
  ctx.fill();
  ctx.save();
  trace();
  ctx.clip();
  // Shingle rows (hand-inked fish-scale scallops)
  const rows = 3;
  ctx.strokeStyle = 'rgba(40, 14, 16, 0.52)';
  ctx.lineWidth = 1.9;
  for (let r = 1; r <= rows; r++) {
    const ry = y + (h * r) / rows;
    const cols = 4 + r;
    const cw = w / cols;
    const off = (r % 2) * (cw * 0.45);
    ctx.beginPath();
    for (let c = -1; c <= cols; c++) {
      const sx = x + off + c * cw;
      ctx.moveTo(sx, ry - 4);
      ctx.quadraticCurveTo(sx + cw * 0.5, ry + 3, sx + cw, ry - 4);
    }
    ctx.stroke();
  }
  // Top sunlit specular glaze
  ctx.strokeStyle = 'rgba(255, 244, 190, 0.6)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.25, y + 3);
  ctx.quadraticCurveTo(x + w * 0.55, y + 1, x + w * 0.82, y + 6);
  ctx.stroke();
  ctx.restore();
  trace();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  // Bottom eave wooden trim lip
  fillStrokeRRect(ctx, x - 2, y + h - 3, w + 4, 7, 3, trimCol, INK, 2.8);
}

/** Mounted painted archery bullseye buckler with a stuck miniature arrow */
function drawArcheryTarget(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  fillStrokeCircle(ctx, cx + 1.5, cy + 2, r, 'rgba(28, 16, 18, 0.35)', undefined, 0);
  fillStrokeCircle(ctx, cx, cy, r, '#F2E5C7', INK, 3);
  fillStrokeCircle(ctx, cx, cy, r * 0.72, '#D43B35', INK, 1.8);
  fillStrokeCircle(ctx, cx, cy, r * 0.44, '#FFF7E0', INK, 1.4);
  fillStrokeCircle(ctx, cx, cy, r * 0.2, '#D43B35', undefined, 0);
  // Stuck angled feathered arrow
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(cx + 1, cy - 1); ctx.lineTo(cx + r * 0.9, cy - r * 0.85); ctx.stroke();
  ctx.strokeStyle = '#E8C089';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  fillStrokePoly(ctx, [
    [cx + r * 0.65, cy - r * 0.65],
    [cx + r * 0.98, cy - r * 0.95],
    [cx + r * 0.95, cy - r * 0.55],
  ], '#66D66E', INK, 1.5);
  ctx.restore();
}

/** Stacked glossy iron cannonballs resting on a small timber rack */
function drawCannonballStack(ctx: CanvasRenderingContext2D, cx: number, cy: number, r = 9.5) {
  // Small timber rack box base
  fillStrokeRRect(ctx, cx - r * 2.2, cy + r * 0.35, r * 4.4, r * 0.9, 3, '#8C5228', INK, 2.8);
  // Back-bottom row & top ball
  const balls: ReadonlyArray<readonly [number, number]> = [
    [cx - r * 0.95, cy],
    [cx + r * 0.95, cy],
    [cx, cy - r * 1.45],
  ];
  for (const [bx, by] of balls) {
    fillStrokeCircle(ctx, bx, by, r, radGrad(ctx, bx - r * 0.35, by - r * 0.35, 1, r * 1.25, [
      [0, '#8C99B3'],
      [0.42, '#404657'],
      [1, '#1E212B'],
    ]), INK, 3);
    fillStrokeEllipse(ctx, bx - r * 0.32, by - r * 0.35, r * 0.34, r * 0.2, '#D7E4F5', undefined, 0, -0.5);
  }
}

/** Curved oak powder keg with twin riveted iron hoops & flame warning icon */
function drawPowderKeg(ctx: CanvasRenderingContext2D, cx: number, cy: number, w = 22, h = 28) {
  const hw = w / 2;
  const hh = h / 2;
  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(cx - hw + 2, cy - hh);
    ctx.lineTo(cx + hw - 2, cy - hh);
    ctx.quadraticCurveTo(cx + hw + 5, cy, cx + hw - 2, cy + hh);
    ctx.lineTo(cx - hw + 2, cy + hh);
    ctx.quadraticCurveTo(cx - hw - 5, cy, cx - hw + 2, cy - hh);
    ctx.closePath();
  };
  trace();
  ctx.fillStyle = linGrad(ctx, cx - hw, cy, cx + hw, cy, [
    [0, '#C47D41'],
    [0.5, '#8F4F24'],
    [1, '#4F2812'],
  ]);
  ctx.fill();
  ctx.save();
  trace();
  ctx.clip();
  // Vertical barrel stave lines
  ctx.strokeStyle = 'rgba(42, 20, 12, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - hw * 0.35, cy - hh); ctx.lineTo(cx - hw * 0.35, cy + hh);
  ctx.moveTo(cx + hw * 0.35, cy - hh); ctx.lineTo(cx + hw * 0.35, cy + hh);
  ctx.stroke();
  // Iron hoops
  ctx.fillStyle = '#4B5263';
  ctx.fillRect(cx - hw - 5, cy - hh * 0.58, w + 10, 4.5);
  ctx.fillRect(cx - hw - 5, cy + hh * 0.28, w + 10, 4.5);
  ctx.restore();
  trace();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  // Red powder diamond badge
  fillStrokePoly(ctx, [[cx, cy - 5], [cx + 4.5, cy], [cx, cy + 5], [cx - 4.5, cy]], '#F2503D', INK, 1.4);
}

/** Notched brass azimuth gear wheel rim tucked under artillery decks */
function drawGearRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  teeth: number,
  topCol: string,
  botCol: string,
) {
  const hw = w / 2;
  fillStrokeRRect(ctx, cx - hw, cy, w, h, 4, linGrad(ctx, cx - hw, cy, cx + hw, cy + h, [
    [0, topCol],
    [0.5, botCol],
    [1, '#523008'],
  ]), INK, 3.2);
  const step = w / teeth;
  for (let i = 0; i < teeth; i++) {
    const tx = cx - hw + i * step + step * 0.18;
    fillStrokeRRect(ctx, tx, cy + h - 3, step * 0.58, 7, 2, i < teeth / 2 ? topCol : botCol, INK, 2.2);
  }
}

/** Animated stylized cel-shaded smoke puffs rising from copper exhaust chimneys */
function drawSmokePuff(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, frameIdx: number) {
  const p = (frameIdx % 4) / 4;
  for (let i = 0; i < 3; i++) {
    const u = (p + i * 0.33) % 1;
    const px = cx + Math.sin(u * Math.PI * 2 + i) * 7 + u * 10;
    const py = cy - u * 34;
    const r = size * (0.55 + u * 0.65);
    ctx.save();
    ctx.globalAlpha = Math.max(0.18, 0.92 - u * 0.72);
    fillStrokeCircle(ctx, px, py, r, radGrad(ctx, px - r * 0.25, py - r * 0.25, 1, r * 1.1, [
      [0, '#FFFFFF'],
      [0.65, '#DCE2EB'],
      [1, '#9BA5B8'],
    ]), INK, 2.4);
    ctx.restore();
  }
}

/** Arched flying stone buttress embracing mage spires */
function drawFlyingButtress(
  ctx: CanvasRenderingContext2D,
  attachX: number,
  topY: number,
  botY: number,
  span: number,
  dir: 1 | -1,
  lightCol: string,
  darkCol: string,
) {
  ctx.beginPath();
  ctx.moveTo(attachX, topY);
  ctx.quadraticCurveTo(attachX + dir * span * 0.85, topY + (botY - topY) * 0.22, attachX + dir * span, botY);
  ctx.lineTo(attachX + dir * (span * 0.62), botY);
  ctx.quadraticCurveTo(attachX + dir * span * 0.45, topY + (botY - topY) * 0.45, attachX, topY + 28);
  ctx.closePath();
  ctx.fillStyle = linGrad(ctx, attachX, topY, attachX + dir * span, botY, [
    [0, lightCol],
    [1, darkCol],
  ]);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  // Carved pinnacle cap on outer foot
  fillStrokePoly(
    ctx,
    [
      [attachX + dir * (span * 0.64), botY - 34],
      [attachX + dir * (span * 0.82), botY - 56],
      [attachX + dir * span, botY - 34],
    ],
    lightCol,
    INK,
    2.8,
  );
}

/** Ornate gothic lancet stained-glass portal with keystone, lead diamond tracery & floor light spill */
function drawStainedGlassPortal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  botY: number,
  w: number,
  hiCol: string,
  midCol: string,
  deepCol: string,
  glowRgba: string,
) {
  const hw = w / 2;
  const shoulderY = topY + hw * 1.15;
  // Soft light spill onto stone steps below
  ctx.save();
  ctx.fillStyle = glowRgba;
  ctx.beginPath();
  ctx.ellipse(cx, botY + 3, hw * 1.75, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  drawGlow(ctx, cx, (topY + botY) * 0.52, w * 1.25, glowRgba);

  // Deep outer stone arch recess frame
  ctx.beginPath();
  ctx.moveTo(cx - hw - 5, botY + 2);
  ctx.lineTo(cx - hw - 5, shoulderY);
  ctx.quadraticCurveTo(cx - hw - 2, topY + 8, cx, topY - 6);
  ctx.quadraticCurveTo(cx + hw + 2, topY + 8, cx + hw + 5, shoulderY);
  ctx.lineTo(cx + hw + 5, botY + 2);
  ctx.closePath();
  ctx.fillStyle = '#1E2A26';
  ctx.fill();
  ctx.lineWidth = 4.2;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Luminous stained glass fill
  const traceInner = () => {
    ctx.beginPath();
    ctx.moveTo(cx - hw + 2, botY - 2);
    ctx.lineTo(cx - hw + 2, shoulderY + 2);
    ctx.quadraticCurveTo(cx - hw + 3, topY + 12, cx, topY + 3);
    ctx.quadraticCurveTo(cx + hw - 3, topY + 12, cx + hw - 2, shoulderY + 2);
    ctx.lineTo(cx + hw - 2, botY - 2);
    ctx.closePath();
  };
  traceInner();
  ctx.fillStyle = linGrad(ctx, cx, topY, cx, botY, [
    [0, hiCol],
    [0.46, midCol],
    [1, deepCol],
  ]);
  ctx.fill();
  ctx.save();
  traceInner();
  ctx.clip();
  // Golden lead tracery mullions (diamond rose lattice)
  ctx.strokeStyle = '#33291A';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx, topY + 4); ctx.lineTo(cx, botY);
  ctx.moveTo(cx - hw, shoulderY + 6); ctx.lineTo(cx + hw, shoulderY + 6);
  const midY = (shoulderY + botY) * 0.56;
  ctx.moveTo(cx - hw, midY - 12); ctx.lineTo(cx, midY + 8); ctx.lineTo(cx + hw, midY - 12);
  ctx.moveTo(cx - hw, midY + 12); ctx.lineTo(cx, midY - 8); ctx.lineTo(cx + hw, midY + 12);
  ctx.stroke();
  // Sparkling center rose dot
  fillStrokeCircle(ctx, cx, shoulderY - 4, 5.5, '#FFFFFF', '#4D3918', 1.8);
  ctx.restore();
  traceInner();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#FFE47A';
  ctx.stroke();

  // Carved keystone crowning the arch
  fillStrokePoly(
    ctx,
    [[cx - 7, topY - 12], [cx + 7, topY - 12], [cx + 4.5, topY + 2], [cx - 4.5, topY + 2]],
    '#FFF2CC',
    INK,
    2.6,
  );
}

/** Velvet hanging guild banner suspended from a horizontal brass crossbar */
function drawHangingGuildBanner(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  w: number,
  h: number,
  lightCol: string,
  midCol: string,
  darkCol: string,
  trimCol: string,
  frameIdx: number,
) {
  const sway = Math.sin((frameIdx / 4) * Math.PI * 2) * 3.5;
  const hw = w / 2;
  // Horizontal brass rod & end finials
  fillStrokeRRect(ctx, cx - hw - 5, topY - 3, w + 10, 6, 3, '#D9A438', INK, 2.4);
  fillStrokeCircle(ctx, cx - hw - 5, topY, 4, '#FFF09E', INK, 1.8);
  fillStrokeCircle(ctx, cx + hw + 5, topY, 4, '#FFF09E', INK, 1.8);
  // Cloth pennant body
  ctx.beginPath();
  ctx.moveTo(cx - hw, topY + 2);
  ctx.lineTo(cx + hw, topY + 2);
  ctx.quadraticCurveTo(cx + hw + sway * 0.5, topY + h * 0.55, cx + hw + sway, topY + h - 4);
  ctx.lineTo(cx + sway * 0.9, topY + h + 10);
  ctx.lineTo(cx - hw + sway, topY + h - 4);
  ctx.quadraticCurveTo(cx - hw + sway * 0.5, topY + h * 0.55, cx - hw, topY + 2);
  ctx.closePath();
  ctx.fillStyle = linGrad(ctx, cx - hw, topY, cx + hw, topY + h, [
    [0, lightCol],
    [0.5, midCol],
    [1, darkCol],
  ]);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  // Gold diamond crest
  fillStrokePoly(
    ctx,
    [
      [cx + sway * 0.45, topY + h * 0.25],
      [cx + 4.5 + sway * 0.45, topY + h * 0.46],
      [cx + sway * 0.45, topY + h * 0.67],
      [cx - 4.5 + sway * 0.45, topY + h * 0.46],
    ],
    trimCol,
    INK,
    1.5,
  );
}

/** Hand-drawn creeping ivy vine hugging masonry walls */
function drawIvyVine(
  ctx: CanvasRenderingContext2D,
  pts: ReadonlyArray<readonly [number, number]>,
  lightCol = '#9EE052',
  darkCol = '#2C6E31',
) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.strokeStyle = '#264D24';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
  for (let i = 0; i < pts.length; i++) {
    const [px, py] = pts[i];
    const side = i % 2 === 0 ? -1 : 1;
    fillStrokeEllipse(
      ctx,
      px + side * 5,
      py + 1,
      6.5,
      4.2,
      i % 2 === 0 ? lightCol : darkCol,
      INK,
      1.8,
      side * 0.45,
    );
  }
  ctx.restore();
}

/** Miniature hovering enchanted spellbook beside the Archmage */
function drawFloatingSpellbook(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  frameIdx: number,
  coverCol: string,
  glowCol: string,
) {
  const by = cy + Math.sin((frameIdx / 15) * Math.PI * 2) * 3.5;
  drawGlow(ctx, cx, by, 18, `${glowCol}66`, `${glowCol}00`);
  ctx.save();
  ctx.translate(cx, by);
  ctx.rotate(-0.18);
  // Leather cover wings
  fillStrokePoly(ctx, [[-14, -4], [0, -1], [14, -4], [12, 8], [0, 11], [-12, 8]], coverCol, INK, 2.4);
  // Open glowing cream pages
  fillStrokePoly(ctx, [[-12, -5], [0, -2], [-1, 7], [-11, 5]], '#FFF8E6', INK, 1.6);
  fillStrokePoly(ctx, [[12, -5], [0, -2], [1, 7], [11, 5]], '#F0E4C8', INK, 1.6);
  // Tiny glowing rune lines
  ctx.strokeStyle = glowCol;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-9, -1); ctx.lineTo(-3, 0.5);
  ctx.moveTo(3, 0.5); ctx.lineTo(9, -1);
  ctx.moveTo(-8, 2.5); ctx.lineTo(-3, 3.8);
  ctx.stroke();
  ctx.restore();
}

/* ============================================================================
 *  1. THÁP CUNG (ARCHER) — 5 Distinct Layered Stylized Vector Fortresses
 * ==========================================================================*/

function drawArcherBase(ctx: CanvasRenderingContext2D, rarity: TowerRarityId, frameIdx: number) {
  drawSoftShadow(ctx, 128, 226, rarity === 'legendary' ? 94 : 79, 18, 0.36);

  if (rarity === 'common') {
    // Rich Frontier Timber Outpost: stacked fieldstone base, curved stilts, ladder, target buckler, awning roof, lantern!
    drawPlinth(ctx, 148, 210, 24, '#C4B8A3', '#8E8375', '#544B4E');
    // Curved flaring oak stilts
    for (const [sx, dir] of [[70, -1], [164, 1]] as const) {
      ctx.beginPath();
      ctx.moveTo(sx + dir * 4, 130);
      ctx.quadraticCurveTo(sx - dir * 4, 172, sx - dir * 8, 214);
      ctx.lineTo(sx + 22 - dir * 6, 214);
      ctx.quadraticCurveTo(sx + 20 - dir * 2, 172, sx + 22 + dir * 2, 130);
      ctx.closePath();
      ctx.fillStyle = linGrad(ctx, sx, 130, sx + 22, 214, [[0, '#D49556'], [0.55, '#9E602D'], [1, '#5E3316']]);
      ctx.fill();
      ctx.lineWidth = 4.6;
      ctx.strokeStyle = INK;
      ctx.stroke();
      // Iron nail bands around stilts
      fillStrokeRRect(ctx, sx + (dir < 0 ? -1 : 1), 156, 20, 6, 2, '#596070', INK, 2);
    }
    // Cross timber bracing with wood highlights
    ctx.lineWidth = 14; ctx.strokeStyle = INK;
    ctx.beginPath(); ctx.moveTo(84, 146); ctx.quadraticCurveTo(128, 170, 172, 206); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(172, 146); ctx.quadraticCurveTo(128, 170, 84, 206); ctx.stroke();
    ctx.lineWidth = 7.5; ctx.strokeStyle = '#BA783B';
    ctx.beginPath(); ctx.moveTo(84, 146); ctx.quadraticCurveTo(128, 170, 172, 206); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(172, 146); ctx.quadraticCurveTo(128, 170, 84, 206); ctx.stroke();
    // Wooden siege ladder leaning on the right & mounted archery target on lower-left brace
    drawWoodenLadder(ctx, 148, 138, 214, 18);
    drawArcheryTarget(ctx, 96, 178, 15);
    // Strapped wooden quiver barrel beside left foot
    fillStrokeRRect(ctx, 56, 188, 15, 24, 5, '#7A4624', INK, 2.8);
    fillStrokePoly(ctx, [[58, 188], [56, 174], [62, 188]], '#F2E5C4', INK, 1.6);
    fillStrokePoly(ctx, [[64, 188], [67, 172], [70, 188]], '#D94336', INK, 1.6);

    // Moss tufts clinging to base feet
    for (const [mx, my, rx] of [[72, 215, 19], [184, 215, 17]] as const) {
      fillStrokeEllipse(ctx, mx, my, rx, 10, linGrad(ctx, mx, my - 10, mx, my + 10, [[0, '#9BE052'], [0.55, '#4F9E3A'], [1, '#265928']]), INK, 3.2);
    }

    // Timber corbel brackets supporting watch-deck
    drawCorbelBracket(ctx, 84, 142, -1, 20, 22, '#B87439', '#613318');
    drawCorbelBracket(ctx, 172, 142, 1, 20, 22, '#A3612E', '#4F2812');
    // Hanging warm brass lantern beneath deck
    drawHangingLantern(ctx, 64, 144, frameIdx);

    // Subtle shingled forest-green corner awning behind left side of archer
    drawShingledAwning(ctx, 42, 68, 48, 26, '#84C958', '#3F8C3D', '#21542C', '#9E602D');

    // Curved overhanging timber watch-deck with plank seams
    ctx.beginPath();
    ctx.moveTo(48, 114);
    ctx.quadraticCurveTo(128, 126, 208, 112);
    ctx.quadraticCurveTo(202, 142, 194, 146);
    ctx.quadraticCurveTo(128, 155, 62, 146);
    ctx.quadraticCurveTo(54, 138, 48, 114);
    ctx.closePath();
    ctx.fillStyle = linGrad(ctx, 48, 112, 208, 150, [[0, '#E3A45F'], [0.55, '#A66230'], [1, '#613318']]);
    ctx.fill();
    ctx.lineWidth = 4.6; ctx.strokeStyle = INK; ctx.stroke();
    ctx.strokeStyle = 'rgba(46, 24, 14, 0.45)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(54, 128); ctx.quadraticCurveTo(128, 136, 200, 126);
    for (const px of [84, 116, 144, 174]) { ctx.moveTo(px, 118); ctx.lineTo(px - 2, 146); }
    ctx.stroke();
    ctx.strokeStyle = '#FFEFA6'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(54, 117); ctx.quadraticCurveTo(96, 123, 138, 122); ctx.stroke();

    // Notched wooden parapet merlons dipped cleanly at center
    for (const [mx, my, mw, mh] of [[50, 90, 26, 26], [80, 96, 18, 18], [158, 96, 18, 18], [180, 88, 26, 28]] as const) {
      fillStrokeRRect(ctx, mx, my, mw, mh, 5, linGrad(ctx, mx, my, mx, my + mh, [[0, '#EBB575'], [1, '#7D421E']]), INK, 3.6, true);
    }
    drawRivets(ctx, [[72, 132], [128, 135], [184, 132]], '#F2C96B');
    // Small crossed-arrow wooden crest plaque on center fascia
    fillStrokePoly(ctx, [[116, 119], [140, 119], [138, 137], [128, 144], [118, 137]], '#D94336', INK, 2.8);
    ctx.strokeStyle = '#FFE27A'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(122, 135); ctx.lineTo(134, 124); ctx.moveTo(134, 135); ctx.lineTo(122, 124); ctx.stroke();

    drawSmoothBanner(ctx, 56, 34, 62, '#F46958', '#CC3339', '#7D192B', '#FFE27A', -1, frameIdx, 34, 22);
    return;
  }

  if (rarity === 'uncommon') {
    // Signature Kingdom Rush Ranger Keep: shingled side gable roof, quoins, corbels, target buckler, ivy, hanging lantern, arrow-slit & cyan medallion!
    drawPlinth(ctx, 174, 210, 26, '#EDE5D4', '#B5AA99', '#635C6E', '#62CBEB');

    // Organic bell-curved stone keep body
    const traceKeep = () => {
      ctx.beginPath();
      ctx.moveTo(50, 222);
      ctx.bezierCurveTo(54, 176, 70, 146, 68, 116);
      ctx.quadraticCurveTo(128, 126, 188, 114);
      ctx.bezierCurveTo(188, 146, 202, 176, 206, 222);
      ctx.quadraticCurveTo(128, 236, 50, 222);
      ctx.closePath();
    };
    traceKeep();
    ctx.fillStyle = linGrad(ctx, 52, 118, 204, 224, [
      [0, '#F0E9DA'],
      [0.46, '#C4B9A7'],
      [0.82, '#877E91'],
      [1, '#58536B'],
    ]);
    ctx.fill();
    ctx.save();
    traceKeep();
    ctx.clip();
    // Cast AO shadow band under timber watch-deck
    ctx.fillStyle = 'rgba(32, 19, 38, 0.5)';
    ctx.beginPath();
    ctx.moveTo(44, 114); ctx.lineTo(212, 114); ctx.lineTo(212, 144);
    ctx.quadraticCurveTo(128, 152, 44, 142); ctx.closePath(); ctx.fill();
    // Staggered masonry courses & hand-drawn weathered cracks
    ctx.strokeStyle = 'rgba(43, 24, 18, 0.58)'; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(52, 156); ctx.quadraticCurveTo(128, 164, 204, 152);
    ctx.moveTo(48, 188); ctx.quadraticCurveTo(128, 196, 208, 186);
    ctx.moveTo(106, 122); ctx.lineTo(102, 158);
    ctx.moveTo(154, 120); ctx.lineTo(158, 155);
    ctx.moveTo(82, 158); ctx.lineTo(78, 190);
    ctx.moveTo(174, 156); ctx.lineTo(178, 188);
    ctx.moveTo(72, 165); ctx.lineTo(79, 176); ctx.lineTo(74, 184);
    ctx.moveTo(168, 194); ctx.lineTo(175, 206); ctx.lineTo(170, 214);
    ctx.stroke();
    // Sunlit left warm rim + cool cyan bounce right rim
    ctx.strokeStyle = 'rgba(255, 244, 174, 0.88)'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(56, 216); ctx.bezierCurveTo(58, 176, 73, 146, 71, 124); ctx.stroke();
    ctx.strokeStyle = 'rgba(110, 238, 255, 0.72)'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(200, 216); ctx.bezierCurveTo(197, 176, 183, 146, 184, 122); ctx.stroke();
    ctx.restore();
    traceKeep();
    ctx.lineWidth = 5.2; ctx.strokeStyle = INK; ctx.stroke();

    // Alternating beveled corner quoins wrapping keep edges
    drawQuoins(ctx, [
      [58, 134, 18, 15], [50, 168, 22, 18], [46, 196, 22, 17],
    ], '#F5EFE0', '#A89BA3');
    drawQuoins(ctx, [
      [178, 132, 19, 15], [182, 164, 21, 17], [186, 194, 22, 18],
    ], '#A69FA8', '#565169');

    // Deep recessed gothic arrow-slit window on upper-right wall
    fillStrokePoly(ctx, [[156, 148], [164, 142], [172, 148], [172, 174], [156, 174]], '#261C24', INK, 3.2);
    fillStrokeRRect(ctx, 161, 148, 6, 22, 2, '#120D14', undefined, 0);
    fillStrokeRRect(ctx, 154, 173, 20, 5, 2, '#DDD2BE', INK, 2.2);

    // Crooked arched oak doorway offset left with wrought-iron hinges & ring handle
    ctx.beginPath();
    ctx.moveTo(86, 224); ctx.lineTo(88, 180);
    ctx.bezierCurveTo(94, 156, 128, 156, 134, 180);
    ctx.lineTo(136, 224); ctx.closePath();
    ctx.fillStyle = linGrad(ctx, 86, 162, 136, 224, [[0, '#9E5E33'], [0.55, '#6E3B20'], [1, '#422214']]);
    ctx.fill(); ctx.lineWidth = 4.2; ctx.strokeStyle = INK; ctx.stroke();
    ctx.strokeStyle = 'rgba(38, 20, 14, 0.72)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(111, 164); ctx.lineTo(111, 222); ctx.stroke();
    // Forged iron strap hinges
    fillStrokeRRect(ctx, 88, 186, 17, 4.5, 2, '#3D4250', INK, 1.5);
    fillStrokeRRect(ctx, 88, 204, 15, 4.5, 2, '#3D4250', INK, 1.5);
    fillStrokeCircle(ctx, 124, 198, 3.6, '#FFD459', INK, 1.8);

    // Mounted painted archery target buckler on right masonry wall
    drawArcheryTarget(ctx, 160, 196, 14.5);

    // Creeping ivy vine climbing left corner stones + mossy foot tufts
    drawIvyVine(ctx, [[64, 212], [68, 196], [62, 178], [72, 160], [66, 146]]);
    for (const [mx, my, rx, ry] of [[66, 220, 24, 13], [186, 218, 22, 12], [148, 221, 16, 9]] as const) {
      fillStrokeEllipse(ctx, mx, my, rx, ry, linGrad(ctx, mx, my - ry, mx, my + ry, [[0, '#A6DF52'], [0.5, '#4F9E3A'], [1, '#265928']]), INK, 3.2);
    }

    // Timber corbel brackets supporting the overhanging watch-deck
    drawCorbelBracket(ctx, 74, 138, -1, 24, 26, '#C78042', '#613318');
    drawCorbelBracket(ctx, 114, 140, -1, 10, 20, '#B57038', '#522B14');
    drawCorbelBracket(ctx, 144, 140, 1, 10, 20, '#9E5C2D', '#4A2411');
    drawCorbelBracket(ctx, 182, 138, 1, 24, 26, '#A3612E', '#4A2411');
    // Hanging warm brass lantern casting cozy light onto the doorway side
    drawHangingLantern(ctx, 64, 140, frameIdx);

    // Iconic asymmetrical crimson-shingled mini-turret awning roof tucked behind left side!
    drawShingledAwning(ctx, 32, 58, 52, 30, '#F46E5D', '#C93238', '#781929', '#C98A4B');

    // Corbelled overhanging curved timber watch-deck with plank seams
    ctx.beginPath();
    ctx.moveTo(42, 106);
    ctx.quadraticCurveTo(128, 120, 214, 104);
    ctx.bezierCurveTo(210, 128, 200, 138, 194, 142);
    ctx.quadraticCurveTo(128, 152, 60, 142);
    ctx.bezierCurveTo(52, 134, 46, 122, 42, 106);
    ctx.closePath();
    ctx.fillStyle = linGrad(ctx, 42, 104, 214, 146, [[0, '#DB9754'], [0.55, '#9E5A2B'], [1, '#592E16']]);
    ctx.fill();
    ctx.lineWidth = 4.8; ctx.strokeStyle = INK; ctx.stroke();
    ctx.strokeStyle = 'rgba(46, 22, 12, 0.48)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(48, 122); ctx.quadraticCurveTo(128, 132, 206, 120);
    for (const px of [78, 108, 140, 178]) { ctx.moveTo(px, 114); ctx.lineTo(px - 2, 142); }
    ctx.stroke();
    ctx.strokeStyle = '#FFEFA6'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(48, 110); ctx.quadraticCurveTo(100, 117, 150, 115); ctx.stroke();

    // Glowing cyan rune medallion set in collar + brass bolts
    drawRivets(ctx, [[58, 128], [86, 131], [198, 126]], '#FFE27A', 3);
    drawGlow(ctx, 156, 125, 22, 'rgba(84, 198, 232, 0.7)');
    fillStrokeCircle(ctx, 156, 125, 11, linGrad(ctx, 146, 115, 166, 135, [[0, '#FFE47A'], [1, '#9E6212']]), INK, 2.8);
    drawSmoothCrystal(ctx, 156, 125, 6.5, 7.5, '#59BEE6', '#EFFBFF', '#18639E', 2);

    // Notched curved parapet merlons dipped cleanly at center so Chibi Archer pops tall!
    for (const [mx, my, mw, mh] of [[44, 84, 28, 28], [76, 92, 18, 18], [162, 92, 18, 18], [184, 82, 28, 30]] as const) {
      fillStrokeRRect(ctx, mx, my, mw, mh, 6, linGrad(ctx, mx, my, mx, my + mh, [[0, '#EAB273'], [0.6, '#A66230'], [1, '#633418']]), INK, 3.8, true);
    }
    // Heraldic crossed-arrow crest shield pinned to center parapet lip
    fillStrokePoly(ctx, [[114, 108], [142, 108], [139, 128], [128, 136], [117, 128]], '#2B6842', INK, 3);
    ctx.strokeStyle = '#FFE47A'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(121, 126); ctx.lineTo(135, 113); ctx.moveTo(135, 126); ctx.lineTo(121, 113); ctx.stroke();

    drawBrazier(ctx, 56, 78, '#FF681C', '#FFD447', '#FFFDE0', frameIdx);
    drawSmoothBanner(ctx, 52, 24, 58, '#F46958', '#CC3339', '#7D192B', '#FFE27A', -1, frameIdx, 36, 23);
    return;
  }

  if (rarity === 'rare') {
    // Sapphire Vaulted Watch-Citadel with quoined buttresses, twin gothic lancets, portcullis & blue braziers
    drawPlinth(ctx, 174, 208, 26, '#a4c4e8', '#688cb8', '#395273', '#66d9ff');
    fillStrokeRRect(ctx, 42, 144, 26, 70, 10, linGrad(ctx, 42, 144, 68, 214, [[0, '#a6c9f0'], [1, '#436085']]), INK, 4.5, true);
    fillStrokeRRect(ctx, 188, 144, 26, 70, 10, linGrad(ctx, 188, 144, 214, 214, [[0, '#a6c9f0'], [1, '#436085']]), INK, 4.5, true);
    drawQuoins(ctx, [[40, 152, 16, 14], [38, 178, 18, 15]], '#cfe8ff', '#5c7fa8');
    drawQuoins(ctx, [[200, 152, 16, 14], [200, 178, 18, 15]], '#8eb3db', '#395273');
    fillStrokeRRect(ctx, 58, 120, 140, 94, 16, linGrad(ctx, 58, 120, 198, 214, [
      [0, '#cfe3f7'], [0.48, '#87a6cc'], [1, '#4c678a'],
    ]), INK, 4.6, true);
    drawSmoothStoneBlockRow(ctx, 60, 126, 136, 82, 4, 4, 'rgba(32,52,82,0.4)', 'rgba(230,245,255,0.48)');
    for (const wx of [76, 160]) {
      fillStrokeRRect(ctx, wx, 142, 20, 40, 10, '#143054', INK, 3.5);
      fillStrokeRRect(ctx, wx + 4, 147, 12, 30, 6, linGrad(ctx, wx, 147, wx, 177, [
        [0, '#d9faff'], [0.5, '#42c9ff'], [1, '#1875d1'],
      ]), undefined, 0);
      ctx.strokeStyle = '#9eeaff'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(wx + 10, 148); ctx.lineTo(wx + 10, 176); ctx.stroke();
      fillStrokeRRect(ctx, wx - 2, 180, 24, 5, 2, '#d6ebff', INK, 2);
    }
    ctx.beginPath();
    ctx.moveTo(106, 210); ctx.lineTo(106, 172);
    ctx.quadraticCurveTo(128, 146, 150, 172);
    ctx.lineTo(150, 210); ctx.closePath();
    ctx.fillStyle = linGrad(ctx, 106, 158, 150, 210, [[0, '#4d99f0'], [1, '#1a427a']]);
    ctx.fill(); ctx.lineWidth = 4.4; ctx.strokeStyle = INK; ctx.stroke();
    drawRivets(ctx, [[118, 188], [138, 188]], '#9eeaff');
    drawCorbelBracket(ctx, 64, 134, -1, 18, 22, '#6caee8', '#254a7d');
    drawCorbelBracket(ctx, 192, 134, 1, 18, 22, '#538ec7', '#1d3c69');
    drawHangingLantern(ctx, 56, 134, frameIdx, 'rgba(92, 214, 255, 0.72)', '#D9FAFF');
    fillStrokeRRect(ctx, 40, 104, 176, 28, 11, linGrad(ctx, 40, 104, 40, 132, [
      [0, '#6FAFE8'], [0.5, '#2E6CB8'], [1, '#173E78'],
    ]), INK, 4.6, true);
    drawRivets(ctx, [[56, 118], [92, 118], [128, 118], [164, 118], [200, 118]], '#e0f6ff');
    for (const bx of [44, 82, 146, 184]) {
      fillStrokeRRect(ctx, bx, 84, 28, 24, 8, linGrad(ctx, bx, 84, bx, 108, [
        [0, '#e0f0ff'], [1, '#7898bd'],
      ]), INK, 4, true);
    }
    drawShingledAwning(ctx, 36, 56, 46, 24, '#79BBE8', '#2E6CB8', '#173A73', '#d9ecff');
    drawSmoothBanner(ctx, 48, 22, 62, '#6FAFE8', '#2E6CB8', '#173A73', '#ffffff', -1, frameIdx, 36, 24);
    drawSmoothBanner(ctx, 208, 22, 62, '#6FAFE8', '#2E6CB8', '#173A73', '#ffffff', 1, frameIdx + 1, 36, 24);
    drawBrazier(ctx, 56, 78, '#2bb8ff', '#8cebff', '#ffffff', frameIdx);
    drawBrazier(ctx, 200, 78, '#2bb8ff', '#8cebff', '#ffffff', frameIdx + 2);
    return;
  }

  if (rarity === 'epic') {
    // Amethyst Winged Citadel Spire with pulsing violet rune tracery & swept buttresses
    drawGlow(ctx, 128, 152, 92, 'rgba(204, 82, 255, 0.3)');
    drawPlinth(ctx, 180, 206, 28, '#9668c7', '#5c3487', '#2f1647', '#f08cff');
    fillStrokePoly(ctx, [[26, 214], [58, 130], [84, 130], [68, 214]],
      linGrad(ctx, 30, 130, 76, 214, [[0, '#c085f0'], [0.5, '#7e3eb5'], [1, '#3d195e']]), INK, 4.5);
    fillStrokePoly(ctx, [[230, 214], [198, 130], [172, 130], [188, 214]],
      linGrad(ctx, 226, 130, 180, 214, [[0, '#c085f0'], [0.5, '#7e3eb5'], [1, '#3d195e']]), INK, 4.5);
    fillStrokeRRect(ctx, 62, 118, 132, 94, 18, linGrad(ctx, 62, 118, 194, 212, [
      [0, '#b57be0'], [0.45, '#6d399c'], [1, '#391a59'],
    ]), INK, 4.6, true);
    drawSmoothStoneBlockRow(ctx, 64, 124, 128, 82, 4, 4, 'rgba(32,12,54,0.45)', 'rgba(235,190,255,0.34)');
    drawStainedGlassPortal(
      ctx,
      128,
      138,
      202,
      36,
      '#FFFFFF',
      frameIdx % 2 === 0 ? '#ffd6ff' : '#ea7dff',
      '#7a1bb8',
      'rgba(235, 115, 255, 0.56)',
    );
    drawHangingGuildBanner(ctx, 84, 132, 18, 38, '#f0a6ff', '#9c36d9', '#4a146e', '#ffe27a', frameIdx);
    drawHangingGuildBanner(ctx, 172, 132, 18, 38, '#f0a6ff', '#9c36d9', '#4a146e', '#ffe27a', frameIdx + 1);
    fillStrokeRRect(ctx, 38, 100, 180, 28, 12, linGrad(ctx, 38, 100, 38, 128, [
      [0, '#ffe88a'], [0.5, '#e09d24'], [1, '#8c5308'],
    ]), INK, 4.6, true);
    drawRivets(ctx, [[56, 114], [92, 114], [164, 114], [200, 114]], '#fff4bd', 3.2);
    drawSmoothCrystal(ctx, 128, 114, 14, 16, '#d95eff', '#ffd4ff', '#6b1899', 3.5);
    for (const bx of [46, 86, 152, 192]) {
      fillStrokePoly(ctx, [[bx - 6, 102], [bx + 9, 68], [bx + 24, 102]],
        linGrad(ctx, bx, 68, bx + 18, 102, [[0, '#e39eff'], [0.5, '#8a40ba'], [1, '#441763']]), INK, 4);
    }
    drawSmoothBanner(ctx, 42, 20, 74, '#eb99ff', '#9c36d9', '#4a146e', '#ffe27a', -1, frameIdx, 36, 24);
    drawSmoothBanner(ctx, 214, 20, 74, '#eb99ff', '#9c36d9', '#4a146e', '#ffe27a', 1, frameIdx + 2, 36, 24);
    drawBrazier(ctx, 54, 72, '#d44aff', '#f5abff', '#ffffff', frameIdx);
    drawBrazier(ctx, 202, 72, '#d44aff', '#f5abff', '#ffffff', frameIdx + 1);
    return;
  }

  // LEGENDARY: Imperial Sun-Marble Eagle Fortress — halo, feathered wings, fluted columns & royal tapestry!
  const wy = Math.sin((frameIdx / 4) * Math.PI * 2) * 5;
  drawGlow(ctx, 128, 92, 98, 'rgba(255, 224, 102, 0.44)');
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 230, 120, 0.8)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(128, 86, 74 + (frameIdx % 2 === 0 ? 3 : 0), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  for (const side of [-1, 1] as const) {
    ctx.save();
    ctx.translate(128 + side * 66, 134 + wy);
    ctx.scale(side, 1);
    fillStrokePoly(
      ctx,
      [[0, 0], [46, -38], [58, -10], [34, 8], [50, 22], [18, 28], [0, 26]],
      linGrad(ctx, 0, -34, 52, 26, [[0, '#fff7bf'], [0.45, '#ffd040'], [1, '#b8720e']]),
      INK,
      4.5,
    );
    ctx.restore();
  }
  drawRunePlinth(ctx, 190, 206, 28, '#fffaf0', '#e3d1ae', '#9c8358', '#ffe066', frameIdx);
  fillStrokeRRect(ctx, 56, 116, 144, 96, 18, linGrad(ctx, 56, 116, 200, 212, [
    [0, '#ffffff'], [0.5, '#f2e8d5'], [1, '#bfb093'],
  ]), INK, 4.6, true);
  drawSmoothStoneBlockRow(ctx, 58, 122, 140, 86, 4, 4, 'rgba(148,128,96,0.34)', 'rgba(255,255,255,0.68)');
  fillStrokeRRect(ctx, 50, 116, 26, 96, 8, linGrad(ctx, 50, 116, 76, 116, [
    [0, '#fff29e'], [0.5, '#f0b228'], [1, '#9c6009'],
  ]), INK, 4.2);
  fillStrokeRRect(ctx, 180, 116, 26, 96, 8, linGrad(ctx, 180, 116, 206, 116, [
    [0, '#fff29e'], [0.5, '#f0b228'], [1, '#9c6009'],
  ]), INK, 4.2);
  fillStrokePoly(ctx, [[102, 124], [154, 124], [154, 188], [128, 208], [102, 188]],
    linGrad(ctx, 102, 124, 154, 208, [[0, '#f25c54'], [0.5, '#c92828'], [1, '#781212']]), INK, 4.5);
  fillStrokeRRect(ctx, 123, 130, 10, 62, 4, '#ffe266', undefined, 0);
  fillStrokeRRect(ctx, 110, 148, 36, 10, 4, '#ffe266', undefined, 0);
  drawSparkleStar(ctx, 128, 153, 12, '#FFF9D6');
  fillStrokeRRect(ctx, 36, 98, 184, 30, 13, linGrad(ctx, 36, 98, 36, 128, [
    [0, '#fff5a6'], [0.5, '#f0b326'], [1, '#9c6008'],
  ]), INK, 4.6, true);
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
  const by = 91 + bob;

  // Feathered arrow quiver peeking over left shoulder
  ctx.save();
  ctx.translate(cx - 19, by - 22);
  ctx.rotate(-0.42);
  fillStrokeRRect(ctx, -6, -12, 12, 26, 4, '#7D4724', INK, 3);
  fillStrokePoly(ctx, [[-4, -12], [-7, -23], [0, -14]], '#FFF6DE', INK, 1.8);
  fillStrokePoly(ctx, [[1, -12], [5, -24], [6, -12]], '#F25C54', INK, 1.8);
  ctx.restore();

  // Flowing asymmetric emerald/royal cape with hard cel fold
  const traceCape = () => {
    ctx.beginPath();
    ctx.moveTo(cx - 10, by - 20);
    ctx.quadraticCurveTo(cx - 34, by - 8, cx - 40, by + 10);
    ctx.quadraticCurveTo(cx - 20, by + 16, cx - 4, by + 6);
    ctx.closePath();
  };
  traceCape();
  ctx.fillStyle = tunicBot; ctx.fill();
  ctx.save(); traceCape(); ctx.clip();
  ctx.fillStyle = tunicTop;
  ctx.beginPath();
  ctx.moveTo(cx - 10, by - 20);
  ctx.quadraticCurveTo(cx - 28, by - 6, cx - 34, by + 6);
  ctx.lineTo(cx - 14, by - 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  traceCape();
  ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();

  // Stylized torso with hard cel shade split + leather baldric strap
  const traceTorso = () => {
    const x = cx - 20;
    const y = by - 22;
    const w = 40;
    const h = 34;
    const r = 13;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };
  fillStrokeRRect(ctx, cx - 20, by - 22, 40, 34, 13, tunicTop, INK, 4.4, true);
  ctx.save(); traceTorso(); ctx.clip();
  ctx.fillStyle = tunicBot;
  ctx.fillRect(cx + 2, by - 22, 22, 36);
  // Diagonal leather baldric strap
  ctx.strokeStyle = '#5C341A'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(cx - 18, by - 20); ctx.lineTo(cx + 16, by + 2); ctx.stroke();
  ctx.strokeStyle = '#9E6135'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.restore();
  traceTorso();
  ctx.lineWidth = 4.2; ctx.strokeStyle = INK; ctx.stroke();
  fillStrokeRRect(ctx, cx - 20, by - 4, 40, 8, 3, '#5C341A', INK, 2.8);
  fillStrokeRRect(ctx, cx - 6, by - 6, 12, 12, 3, '#FFD859', INK, 2.5);

  // Expressive rounded head
  fillStrokeEllipse(ctx, cx, by - 42, 22, 21, '#F7CE9E', INK, 4.4);
  fillStrokeEllipse(ctx, cx - 5, by - 46, 13, 12, '#FFF1DA', undefined, 0);
  fillStrokeEllipse(ctx, cx + 10, by - 36, 5.2, 3, 'rgba(245, 102, 92, 0.42)', undefined, 0);
  drawCartoonEye(ctx, cx + 4, by - 42, 5.2, 6.2, '#24151C');
  drawCartoonEye(ctx, cx + 15, by - 42, 4.4, 5.8, '#24151C');
  ctx.save();
  ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 2, by - 50); ctx.lineTo(cx + 8, by - 47);
  ctx.moveTo(cx + 12, by - 48); ctx.lineTo(cx + 19, by - 49);
  ctx.stroke();
  ctx.restore();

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
    // Classic Ranger hood with pointed sweeping tail, fold crease & golden feather
    const traceHood = () => {
      ctx.beginPath();
      ctx.moveTo(cx - 30, by - 45);
      ctx.bezierCurveTo(cx - 26, by - 74, cx + 8, by - 80, cx + 24, by - 51);
      ctx.lineTo(cx + 22, by - 45);
      ctx.quadraticCurveTo(cx, by - 56, cx - 30, by - 45);
      ctx.closePath();
    };
    traceHood();
    ctx.fillStyle = tunicTop; ctx.fill();
    ctx.save(); traceHood(); ctx.clip();
    ctx.fillStyle = tunicBot; ctx.fillRect(cx + 2, by - 78, 30, 36);
    ctx.restore();
    traceHood();
    ctx.lineWidth = 4.2; ctx.strokeStyle = INK; ctx.stroke();
    ctx.strokeStyle = 'rgba(28, 62, 24, 0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - 10, by - 66); ctx.quadraticCurveTo(cx - 16, by - 58, cx - 22, by - 50); ctx.stroke();
    fillStrokeEllipse(ctx, cx - 21, by - 67, 11.5, 5, '#FFE066', INK, 2.6, -0.58);
  }

  // Glossy Curved Recurve Bow with golden limb tip nocks
  const bx = cx + 30;
  ctx.lineWidth = 11; ctx.strokeStyle = INK;
  ctx.beginPath(); ctx.arc(bx - 12, by - 20, 30, -Math.PI * 0.44, Math.PI * 0.44); ctx.stroke();
  ctx.lineWidth = 5.5; ctx.strokeStyle = bowCol;
  ctx.beginPath(); ctx.arc(bx - 12, by - 20, 30, -Math.PI * 0.44, Math.PI * 0.44); ctx.stroke();
  fillStrokeCircle(ctx, bx - 4, by - 48, 3.6, '#FFE066', INK, 1.8);
  fillStrokeCircle(ctx, bx - 4, by + 8, 3.6, '#FFE066', INK, 1.8);

  // Bowstring
  ctx.lineWidth = 2.4; ctx.strokeStyle = '#fff9eb';
  ctx.beginPath();
  ctx.moveTo(bx - 4, by - 48);
  ctx.lineTo(bx - 10 - pull, by - 20);
  ctx.lineTo(bx - 4, by + 8);
  ctx.stroke();

  if (!flash) {
    fillStrokeRRect(ctx, bx - 10 - pull, by - 23, 44, 6, 3, '#f2d9b6', INK, 2.4);
    fillStrokePoly(ctx, [[bx + 30 - pull, by - 31], [bx + 49 - pull, by - 20], [bx + 30 - pull, by - 9]],
      rarity === 'uncommon' ? '#6EE8FF' : tunicTop, INK, 2.8);
  } else {
    drawGlow(ctx, bx + 38, by - 20, 26, 'rgba(255, 240, 120, 0.85)');
    drawSparkleStar(ctx, bx + 38, by - 20, 20, '#ffffff');
  }
}

/* ============================================================================
 *  2. THÁP PHÁO (CANNON) — 5 Distinct Layered Artillery Fortresses
 * ==========================================================================*/

function drawCannonBase(ctx: CanvasRenderingContext2D, rarity: TowerRarityId, frameIdx: number) {
  drawSoftShadow(ctx, 128, 226, rarity === 'legendary' ? 98 : 88, 18, 0.38);

  if (rarity === 'common') {
    // Detailed Stone Siege Bastion: buttress feet, quoins, chimney puff, furnace grate, cannonball stack & powder keg!
    // Copper exhaust chimney peeking from upper-right rear corner
    fillStrokeRRect(ctx, 178, 62, 22, 58, 6, linGrad(ctx, 178, 62, 200, 62, [[0, '#E89B62'], [0.55, '#B56235'], [1, '#612D16']]), INK, 3.8);
    fillStrokeRRect(ctx, 174, 58, 30, 10, 4, '#D9A03C', INK, 3.2);
    drawSmokePuff(ctx, 190, 52, 9.5, frameIdx);

    drawPlinth(ctx, 184, 210, 25, '#C9BCA5', '#8C8074', '#524957');
    const traceKeep = () => {
      ctx.beginPath();
      ctx.moveTo(38, 218);
      ctx.bezierCurveTo(42, 174, 56, 142, 56, 116);
      ctx.quadraticCurveTo(128, 126, 200, 116);
      ctx.bezierCurveTo(200, 142, 214, 174, 218, 218);
      ctx.quadraticCurveTo(128, 232, 38, 218);
      ctx.closePath();
    };
    traceKeep();
    ctx.fillStyle = '#B8AD9D'; ctx.fill();
    ctx.save(); traceKeep(); ctx.clip();
    ctx.fillStyle = '#EBE2D0'; ctx.fillRect(34, 114, 62, 122);
    ctx.fillStyle = '#6D657A'; ctx.fillRect(156, 114, 70, 122);
    ctx.fillStyle = 'rgba(34, 20, 32, 0.46)'; ctx.fillRect(34, 114, 192, 26);
    ctx.strokeStyle = 'rgba(43, 24, 18, 0.58)'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(42, 158); ctx.quadraticCurveTo(128, 166, 214, 156);
    ctx.moveTo(38, 188); ctx.quadraticCurveTo(128, 196, 218, 186);
    ctx.moveTo(98, 122); ctx.lineTo(94, 158);
    ctx.moveTo(158, 122); ctx.lineTo(162, 158);
    ctx.moveTo(176, 164); ctx.lineTo(182, 176); ctx.lineTo(178, 184);
    ctx.stroke();
    ctx.restore();
    traceKeep();
    ctx.lineWidth = 5.2; ctx.strokeStyle = INK; ctx.stroke();

    // Angled protruding stone buttress feet & riveted iron straps
    drawQuoins(ctx, [[38, 144, 20, 16], [34, 174, 24, 18], [32, 198, 24, 16]], '#EFE8D8', '#918794');
    drawQuoins(ctx, [[196, 144, 20, 16], [198, 174, 24, 18], [200, 198, 24, 16]], '#9C94A6', '#4E475E');

    // Arched glowing forge grate opening in center
    drawGlow(ctx, 128, 182, 28, 'rgba(255, 138, 38, 0.42)');
    ctx.beginPath();
    ctx.moveTo(106, 216); ctx.lineTo(108, 176);
    ctx.quadraticCurveTo(128, 154, 148, 176);
    ctx.lineTo(150, 216); ctx.closePath();
    ctx.fillStyle = '#241418'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    fillStrokeEllipse(ctx, 128, 198, 16, 11, frameIdx % 2 === 0 ? '#FF8726' : '#FFBF38', undefined, 0);
    for (const bx of [118, 128, 138]) {
      fillStrokeRRect(ctx, bx - 2.2, 166, 4.4, 48, 2, '#3D4250', undefined, 0);
    }

    // Notched brass azimuth gear wheel tucked directly under wooden deck
    drawGearRing(ctx, 128, 134, 154, 12, 11, '#E8C068', '#9A6B1C');

    // Heavy iron-riveted wooden turret rim
    ctx.beginPath();
    ctx.moveTo(30, 108);
    ctx.quadraticCurveTo(128, 120, 226, 108);
    ctx.lineTo(214, 136);
    ctx.quadraticCurveTo(128, 146, 42, 136);
    ctx.closePath();
    ctx.fillStyle = linGrad(ctx, 34, 108, 222, 142, [[0, '#E39F5B'], [0.55, '#A3602B'], [1, '#5A2E16']]);
    ctx.fill(); ctx.lineWidth = 4.8; ctx.strokeStyle = INK; ctx.stroke();
    drawRivets(ctx, [[52, 122], [90, 125], [166, 125], [204, 122]], '#E3E8F2');

    // Ammo rack cannonball stack lower-left & hooped powder keg lower-right
    drawCannonballStack(ctx, 76, 204, 9.5);
    drawPowderKeg(ctx, 180, 204, 22, 27);
    fillStrokeEllipse(ctx, 50, 219, 18, 9, '#58AD3B', INK, 3);
    fillStrokeEllipse(ctx, 204, 219, 16, 8.5, '#2D6E36', INK, 3);
    drawSmoothBanner(ctx, 42, 44, 62, '#F27870', '#CF3A34', '#7A1916', '#FFE27A', -1, frameIdx, 32, 20);
    return;
  }

  if (rarity === 'uncommon') {
    // Signature Kingdom Rush Dwarven Bombard Foundry: buttress feet, exhaust chimney w/ smoke, gear wheel, ember grate, cannonball stack, powder keg, hanging lantern & giant bomb crest!
    // Copper exhaust smokestack jutting upper-right behind deck
    fillStrokeRRect(ctx, 182, 54, 24, 60, 6, linGrad(ctx, 182, 54, 206, 54, [[0, '#F5B576'], [0.48, '#C46C35'], [1, '#662E14']]), INK, 4);
    fillStrokeRRect(ctx, 177, 50, 34, 11, 4, linGrad(ctx, 177, 50, 211, 50, [[0, '#FFE47A'], [1, '#8C5310']]), INK, 3.4);
    drawRivets(ctx, [[185, 55.5], [203, 55.5]], '#FFF5B8', 2.4);
    drawSmokePuff(ctx, 195, 44, 11, frameIdx);

    drawPlinth(ctx, 192, 210, 26, '#E0D7C5', '#9E9388', '#524C61', '#FFD459');

    // Angled heavy protruding stone buttresses left & right
    fillStrokePoly(ctx, [[26, 218], [46, 154], [62, 154], [58, 218]],
      linGrad(ctx, 28, 154, 62, 218, [[0, '#EFE6D2'], [1, '#877C8C']]), INK, 4.4);
    fillStrokePoly(ctx, [[230, 218], [210, 154], [194, 154], [198, 218]],
      linGrad(ctx, 194, 154, 228, 218, [[0, '#968DA3'], [1, '#4C465C']]), INK, 4.4);

    const traceKeep = () => {
      ctx.beginPath();
      ctx.moveTo(36, 218);
      ctx.bezierCurveTo(40, 174, 54, 142, 54, 114);
      ctx.quadraticCurveTo(128, 124, 202, 114);
      ctx.bezierCurveTo(202, 142, 216, 174, 220, 218);
      ctx.quadraticCurveTo(128, 234, 36, 218);
      ctx.closePath();
    };
    traceKeep();
    ctx.fillStyle = '#C4B8A5'; ctx.fill();
    ctx.save(); traceKeep(); ctx.clip();
    ctx.fillStyle = '#F0E8D4'; ctx.fillRect(32, 110, 62, 128);
    ctx.fillStyle = '#6E6780'; ctx.fillRect(160, 110, 70, 128);
    // Cast AO shadow band under turret deck
    ctx.fillStyle = 'rgba(32, 18, 38, 0.5)';
    ctx.beginPath();
    ctx.moveTo(32, 112); ctx.lineTo(224, 112); ctx.lineTo(224, 144);
    ctx.quadraticCurveTo(128, 154, 32, 144); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(43, 24, 18, 0.6)'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(40, 156); ctx.quadraticCurveTo(128, 164, 216, 154);
    ctx.moveTo(36, 188); ctx.quadraticCurveTo(128, 196, 220, 186);
    ctx.moveTo(86, 118); ctx.lineTo(82, 158);
    ctx.moveTo(170, 118); ctx.lineTo(174, 158);
    ctx.moveTo(164, 190); ctx.lineTo(172, 202); ctx.lineTo(166, 212);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 246, 178, 0.85)'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(42, 214); ctx.bezierCurveTo(46, 174, 58, 142, 58, 120); ctx.stroke();
    ctx.strokeStyle = 'rgba(130, 232, 255, 0.6)'; ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.moveTo(214, 214); ctx.bezierCurveTo(210, 174, 198, 142, 198, 120); ctx.stroke();
    ctx.restore();
    traceKeep();
    ctx.lineWidth = 5.2; ctx.strokeStyle = INK; ctx.stroke();

    // Heavy arched brass-and-iron corner armor ribs with bolted gusset plates
    for (const [rx, dir] of [[44, -1], [190, 1]] as const) {
      ctx.beginPath();
      ctx.moveTo(rx + dir * 2, 118);
      ctx.quadraticCurveTo(rx - dir * 8, 168, rx - dir * 8, 216);
      ctx.lineTo(rx + 20 - dir * 6, 216);
      ctx.quadraticCurveTo(rx + 20 - dir * 6, 168, rx + 20, 118);
      ctx.closePath();
      ctx.fillStyle = linGrad(ctx, rx, 118, rx + 20, 118, [[0, '#FFF1A6'], [0.5, '#E09D22'], [1, '#7A460A']]);
      ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
      drawRivets(ctx, [[rx + 9, 144], [rx + 7, 176], [rx + 5, 204]], '#FFF7BD', 3);
    }

    // Glowing arched iron-grate furnace mouth spilling orange light onto plinth
    ctx.save();
    ctx.fillStyle = 'rgba(255, 148, 42, 0.36)';
    ctx.beginPath(); ctx.ellipse(128, 216, 40, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    drawGlow(ctx, 128, 178, 42, 'rgba(255, 138, 38, 0.48)');
    ctx.beginPath();
    ctx.moveTo(96, 218); ctx.lineTo(98, 172);
    ctx.bezierCurveTo(106, 144, 150, 144, 158, 172);
    ctx.lineTo(160, 218); ctx.closePath();
    ctx.fillStyle = '#26141A'; ctx.fill(); ctx.lineWidth = 4.4; ctx.strokeStyle = INK; ctx.stroke();
    fillStrokeEllipse(ctx, 128, 201, 23, 14, frameIdx % 2 === 0 ? '#FF8F29' : '#FFBF38', undefined, 0);
    // Forged grate bars behind bomb crest
    for (const bx of [112, 128, 144]) {
      fillStrokeRRect(ctx, bx - 2.5, 162, 5, 54, 2, '#3D4252', undefined, 0);
    }
    // Giant embossed iron bomb emblem mounted above furnace mouth
    fillStrokeCircle(ctx, 128, 166, 22, radGrad(ctx, 120, 156, 2, 24, [
      [0, '#78849E'], [0.45, '#343845'], [1, '#1A1C24'],
    ]), INK, 4.2);
    fillStrokeEllipse(ctx, 119, 156, 8, 4.8, '#C8D6EB', undefined, 0, -0.5);
    fillStrokeRRect(ctx, 123, 142, 10, 8, 2, '#E0A226', INK, 2.2);
    drawSmoothFlame(ctx, 128, 140, 8, '#FF5C1C', '#FFD942', '#FFFBE0', frameIdx);

    // Ammo rack cannonball stack lower-left & hooped powder keg lower-right
    drawCannonballStack(ctx, 76, 205, 9.5);
    drawPowderKeg(ctx, 180, 204, 22, 27);
    fillStrokeEllipse(ctx, 46, 220, 18, 9, '#58AD3B', INK, 3);
    fillStrokeEllipse(ctx, 210, 219, 17, 9, '#2D6E36', INK, 3);

    // Toothed brass azimuth gear wheel rim tucked beneath turret deck
    drawGearRing(ctx, 128, 132, 168, 12, 12, '#FFE88A', '#C9871E');

    // Heavy curved emerald-and-brass armored turret deck with specular rim
    ctx.beginPath();
    ctx.moveTo(26, 102);
    ctx.quadraticCurveTo(128, 116, 230, 102);
    ctx.lineTo(216, 133);
    ctx.quadraticCurveTo(128, 145, 40, 133);
    ctx.closePath();
    ctx.fillStyle = linGrad(ctx, 30, 102, 226, 138, [[0, '#73BA5F'], [0.48, '#327841'], [1, '#1C4A32']]);
    ctx.fill(); ctx.lineWidth = 4.8; ctx.strokeStyle = INK; ctx.stroke();
    ctx.strokeStyle = '#DCF5AE'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(34, 107); ctx.quadraticCurveTo(96, 113, 150, 112); ctx.stroke();
    drawRivets(ctx, [[50, 120], [90, 123], [166, 123], [206, 120]], '#F2D670');

    // Hanging warm brass lantern beneath left lip
    drawHangingLantern(ctx, 40, 134, frameIdx);
    drawSmoothBanner(ctx, 40, 34, 66, '#74BD62', '#317A42', '#194D2B', '#FFE27A', -1, frameIdx, 34, 22);
    return;
  }

  if (rarity === 'rare') {
    // Sloped Cobalt-Steel Siege Bunker with dual copper exhaust vents, brass azimuth ring, portcullis & cannonball stack
    for (const sx of [184, 52]) {
      fillStrokeRRect(ctx, sx, 64, 18, 48, 5, linGrad(ctx, sx, 64, sx + 18, 64, [[0, '#d9ecff'], [1, '#4a6b94']]), INK, 3.6);
      drawSmokePuff(ctx, sx + 9, 58, 8.5, frameIdx + (sx === 52 ? 2 : 0));
    }
    drawPlinth(ctx, 190, 206, 28, '#9eb9d9', '#5a789c', '#2d4059', '#66d9ff');
    fillStrokePoly(ctx, [[36, 210], [54, 118], [202, 118], [220, 210]],
      linGrad(ctx, 54, 118, 202, 210, [[0, '#b5cce8'], [0.48, '#6584ab'], [1, '#314763']]), INK, 4.8);
    drawQuoins(ctx, [[40, 146, 18, 16], [36, 178, 20, 16]], '#dceeff', '#4e6f99');
    drawQuoins(ctx, [[198, 146, 18, 16], [200, 178, 20, 16]], '#7c9fc9', '#2b4261');
    fillStrokeRRect(ctx, 98, 150, 60, 58, 10, '#182436', INK, 4);
    for (let x = 110; x <= 146; x += 12) fillStrokeRRect(ctx, x, 152, 6, 54, 2, '#7d9ec4', undefined, 0);
    fillStrokeRRect(ctx, 100, 176, 56, 6, 2, '#7d9ec4', undefined, 0);
    drawCannonballStack(ctx, 74, 203, 9);
    drawPowderKeg(ctx, 182, 202, 20, 25);
    drawGearRing(ctx, 128, 128, 176, 12, 13, '#d9f2ff', '#4b7ab0');
    fillStrokeRRect(ctx, 28, 100, 200, 28, 12, linGrad(ctx, 28, 100, 28, 128, [
      [0, '#72B3E8'], [0.5, '#2E6CB8'], [1, '#173E78'],
    ]), INK, 4.6, true);
    drawRivets(ctx, [[46, 114], [88, 114], [128, 114], [168, 114], [210, 114]], '#e6f7ff');
    drawBrazier(ctx, 42, 94, '#29b6ff', '#8cebff', '#ffffff', frameIdx);
    drawBrazier(ctx, 214, 94, '#29b6ff', '#8cebff', '#ffffff', frameIdx + 2);
    return;
  }

  if (rarity === 'epic') {
    // Obsidian Dragon-Maw Magma Foundry with twin flaming smokestacks, buttress armor & gear ring
    drawGlow(ctx, 128, 168, 90, 'rgba(255, 106, 26, 0.36)');
    drawPlinth(ctx, 192, 206, 28, '#6e5285', '#3c2a4d', '#1d1226', '#ff8529');
    for (const sx of [32, 192]) {
      fillStrokeRRect(ctx, sx, 82, 32, 126, 10, linGrad(ctx, sx, 82, sx + 32, 82, [
        [0, '#785a91'], [0.5, '#3f2e4f'], [1, '#1f1529'],
      ]), INK, 4.5, true);
      drawRivets(ctx, [[sx + 16, 120], [sx + 16, 160], [sx + 16, 192]], '#ff9e4a', 2.8);
      drawSmoothFlame(ctx, sx + 16, 84, 11, '#ff471c', '#ffa629', '#fff6bf', frameIdx + (sx === 32 ? 0 : 2));
    }
    fillStrokeRRect(ctx, 56, 118, 144, 92, 16, linGrad(ctx, 56, 118, 200, 210, [
      [0, '#5d4275'], [0.5, '#2f203d'], [1, '#170f21'],
    ]), INK, 4.6, true);
    const hot = frameIdx % 2 === 0 ? '#ff6a1a' : '#ffc229';
    fillStrokeRRect(ctx, 80, 144, 96, 48, 12, '#1f0d0a', INK, 4);
    fillStrokeRRect(ctx, 86, 150, 84, 36, 8, linGrad(ctx, 128, 150, 128, 186, [
      [0, '#fff2a6'], [0.45, hot], [1, '#c92818'],
    ]), undefined, 0);
    for (const bx of [100, 124, 148]) fillStrokeRRect(ctx, bx, 146, 8, 44, 3, '#2b1d36', undefined, 0);
    drawGearRing(ctx, 128, 124, 158, 12, 11, '#e89eff', '#5a1e7d');
    fillStrokeRRect(ctx, 44, 98, 168, 28, 12, linGrad(ctx, 44, 98, 44, 126, [
      [0, '#e39eff'], [0.5, '#8c34bd'], [1, '#431463'],
    ]), INK, 4.6, true);
    drawSmoothCrystal(ctx, 128, 112, 14, 14, '#ff771c', '#fff0a6', '#a6280c', 3.2);
    return;
  }

  // LEGENDARY: Winged Imperial Sunburst Dreadnought with blazing ruby furnace & golden gear ring!
  const wy = Math.sin((frameIdx / 4) * Math.PI * 2) * 5;
  drawGlow(ctx, 128, 164, 96, 'rgba(255, 196, 66, 0.36)');
  for (const side of [-1, 1] as const) {
    ctx.save();
    ctx.translate(128 + side * 72, 138 + wy);
    ctx.scale(side, 1);
    fillStrokePoly(ctx, [[0, -10], [48, -28], [44, 18], [6, 30]],
      linGrad(ctx, 0, -26, 48, 28, [[0, '#fff7bd'], [0.5, '#ffca38'], [1, '#b06a0a']]), INK, 4.5);
    ctx.restore();
  }
  drawRunePlinth(ctx, 196, 206, 28, '#fffaf0', '#e3d0ad', '#998055', '#ffd84d', frameIdx);
  fillStrokeRRect(ctx, 48, 114, 160, 96, 18, linGrad(ctx, 48, 114, 208, 210, [
    [0, '#ffffff'], [0.5, '#f2e6cf'], [1, '#bda988'],
  ]), INK, 4.6, true);
  fillStrokeRRect(ctx, 48, 114, 28, 96, 9, linGrad(ctx, 48, 114, 76, 114, [[0, '#fff5a6'], [0.5, '#f0b024'], [1, '#995c08']]), INK, 4.2);
  fillStrokeRRect(ctx, 180, 114, 28, 96, 9, linGrad(ctx, 180, 114, 208, 114, [[0, '#fff5a6'], [0.5, '#f0b024'], [1, '#995c08']]), INK, 4.2);
  drawGlow(ctx, 128, 166, 44, 'rgba(255, 72, 56, 0.56)');
  fillStrokeCircle(ctx, 128, 166, 32, '#3d0e0e', INK, 4.5);
  fillStrokeCircle(ctx, 128, 166, 23, radGrad(ctx, 122, 158, 4, 24, [
    [0, '#ffffff'], [0.3, '#ffe275'], [0.68, frameIdx % 2 === 0 ? '#ff3d33' : '#ff7a29'], [1, '#8c1010'],
  ]), undefined, 0);
  drawGearRing(ctx, 128, 120, 178, 12, 13, '#fff5a6', '#c9871e');
  fillStrokeRRect(ctx, 32, 92, 192, 30, 13, linGrad(ctx, 32, 92, 32, 122, [
    [0, '#fff5a6'], [0.5, '#f0b024'], [1, '#995c08'],
  ]), INK, 4.6, true);
  drawSmoothBanner(ctx, 38, 22, 74, '#ff8f85', '#d62e29', '#7d1212', '#ffe266', -1, frameIdx, 34, 24);
  drawSmoothBanner(ctx, 218, 22, 74, '#ff8f85', '#d62e29', '#7d1212', '#ffe266', 1, frameIdx + 2, 34, 24);
}

function drawCannonChar(ctx: CanvasRenderingContext2D, rarity: TowerRarityId, state: SpriteAnimState, frameIdx: number) {
  const isAtk = state === 'attack';
  const recoil = isAtk ? (frameIdx >= 8 && frameIdx <= 11 ? 15 : frameIdx >= 12 ? 6 : 0) : 0;
  const flash = isAtk && frameIdx >= 8 && frameIdx <= 10;

  const bTop =
    rarity === 'legendary' ? '#fff099' : rarity === 'epic' ? '#d48cff' : rarity === 'rare' ? '#9fd0ff' : rarity === 'uncommon' ? '#f7d57c' : '#969fb3';
  const bMid =
    rarity === 'legendary' ? '#f0b024' : rarity === 'epic' ? '#5e2f7d' : rarity === 'rare' ? '#456a96' : rarity === 'uncommon' ? '#bf802c' : '#4a4f5c';
  const bBot =
    rarity === 'legendary' ? '#8f5808' : rarity === 'epic' ? '#261136' : rarity === 'rare' ? '#1c2f47' : rarity === 'uncommon' ? '#633d0c' : '#22242b';
  const trimCol =
    rarity === 'legendary' ? '#ff4a42' : rarity === 'epic' ? '#ff9429' : rarity === 'rare' ? '#e8f7ff' : '#ffd859';

  // Coiled fuse rope sitting beside carriage base
  fillStrokeEllipse(ctx, 108, 102, 11, 5.5, '#D49E5A', INK, 2.2);
  fillStrokeEllipse(ctx, 108, 99, 7.5, 3.6, '#E8BE7D', INK, 1.8);

  // Expressive Chibi Dwarven Engineer with tilted cap, cyan-glinting brass goggles & braided beard
  const gx = 82 - recoil * 0.4;
  const gy = 95;
  fillStrokeRRect(ctx, gx - 17, gy - 22, 34, 26, 10, '#CF3A34', INK, 4, true);
  // Leather apron strap across chest
  fillStrokeRRect(ctx, gx - 10, gy - 22, 6, 22, 2, '#5E361B', INK, 1.6);
  fillStrokeRRect(ctx, gx + 4, gy - 22, 6, 22, 2, '#5E361B', INK, 1.6);
  fillStrokeEllipse(ctx, gx, gy - 38, 18, 16.5, '#F7CE9E', INK, 4.2);
  // Bushy braided ginger dwarf beard with golden clasp bead
  fillStrokePoly(ctx, [[gx - 15, gy - 32], [gx + 15, gy - 32], [gx + 9, gy - 14], [gx - 1, gy - 10], [gx - 12, gy - 16]],
    linGrad(ctx, gx - 12, gy - 32, gx + 12, gy - 10, [[0, '#FFCC78'], [0.6, '#D97B29'], [1, '#8C3F14']]), INK, 3.4);
  fillStrokeRRect(ctx, gx - 4.5, gy - 19, 9, 5, 2, '#FFE066', INK, 1.6);
  // Determined eye, angled brow & rosy bulb nose
  drawCartoonEye(ctx, gx + 7, gy - 38, 4.4, 5.2, '#24151C');
  ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(gx + 1, gy - 45); ctx.lineTo(gx + 12, gy - 42); ctx.stroke(); ctx.restore();
  fillStrokeCircle(ctx, gx + 14, gy - 34, 4.6, '#E89B7A', INK, 2.2);
  // Tilted cap / helmet with brass goggles & strap
  ctx.beginPath();
  ctx.arc(gx, gy - 44, 19, Math.PI * 1.04, Math.PI * -0.04, false);
  ctx.closePath();
  ctx.fillStyle = linGrad(ctx, gx, gy - 62, gx, gy - 44, [
    [0, rarity === 'legendary' ? '#FFF5A6' : rarity === 'uncommon' ? '#F26258' : '#808AA1'],
    [1, rarity === 'legendary' ? '#B8760B' : rarity === 'uncommon' ? '#8C1F24' : '#303645'],
  ]);
  ctx.fill(); ctx.lineWidth = 4.2; ctx.strokeStyle = INK; ctx.stroke();
  fillStrokeRRect(ctx, gx - 19, gy - 53, 38, 5, 2, '#4A2B18', INK, 1.8);
  fillStrokeCircle(ctx, gx + 3, gy - 50, 7, '#64D9FF', INK, 3);
  fillStrokeCircle(ctx, gx + 13, gy - 50, 6.2, '#64D9FF', INK, 2.8);
  fillStrokeCircle(ctx, gx + 2, gy - 52, 2.3, '#FFFFFF', undefined, 0);
  fillStrokeCircle(ctx, gx + 12, gy - 52, 2, '#FFFFFF', undefined, 0);

  // Heavy Tapered Flared Mortar Barrel with cel band highlights & dark muzzle bore
  const bx = 94 - recoil;
  const by = 63;
  if (rarity === 'rare') {
    for (const dy of [-8, 20]) {
      fillStrokeRRect(ctx, bx, by + dy, 92, 24, 10, linGrad(ctx, bx, by + dy, bx, by + dy + 24, [
        [0, bTop], [0.45, bMid], [1, bBot],
      ]), INK, 4.2, true);
      fillStrokeRRect(ctx, bx + 78, by + dy - 4, 20, 32, 7, linGrad(ctx, bx + 78, by + dy, bx + 78, by + dy + 26, [
        [0, '#FFFFFF'], [0.5, '#A8D5FF'], [1, '#3B5D85'],
      ]), INK, 4);
    }
  } else {
    const bh = rarity === 'legendary' ? 46 : rarity === 'epic' ? 42 : 38;
    const traceBarrel = () => {
      ctx.beginPath();
      ctx.moveTo(bx, by + 5);
      ctx.quadraticCurveTo(bx + 46, by - 3, bx + 90, by - 5);
      ctx.lineTo(bx + 90, by + bh + 5);
      ctx.quadraticCurveTo(bx + 46, by + bh + 3, bx, by + bh - 5);
      ctx.closePath();
    };
    traceBarrel();
    ctx.fillStyle = bMid; ctx.fill();
    ctx.save(); traceBarrel(); ctx.clip();
    ctx.fillStyle = bTop; ctx.fillRect(bx - 4, by - 7, 100, bh * 0.34);
    ctx.fillStyle = '#FFFFFF'; ctx.globalAlpha = 0.45; ctx.fillRect(bx + 4, by + 1, 78, 5); ctx.globalAlpha = 1;
    ctx.fillStyle = bBot; ctx.fillRect(bx - 4, by + bh * 0.66, 100, bh * 0.45);
    ctx.restore();
    traceBarrel();
    ctx.lineWidth = 4.8; ctx.strokeStyle = INK; ctx.stroke();

    // Embossed brass reinforcement bands & rivets
    fillStrokeRRect(ctx, bx + 22, by - 4, 13, bh + 8, 5, trimCol, INK, 3.4);
    fillStrokeRRect(ctx, bx + 54, by - 5, 9, bh + 10, 4, trimCol, INK, 2.8);
    // Flanged flared muzzle lip with deep bore opening
    fillStrokeRRect(ctx, bx + 78, by - 9, 24, bh + 18, 7, linGrad(ctx, bx + 78, by - 9, bx + 78, by + bh + 9, [
      [0, '#FFF5B8'], [0.5, trimCol], [1, '#61300B'],
    ]), INK, 4.2);
    fillStrokeEllipse(ctx, bx + 98, by + bh / 2, 5.5, bh * 0.42, '#1A1114', INK, 2.6);
  }
  // Sturdy spoked wooden recoil wheel with iron rim & hub rivets
  const wx = bx + 30;
  const wy = 102;
  fillStrokeCircle(ctx, wx, wy, 19.5, '#596375', INK, 4.2);
  fillStrokeCircle(ctx, wx, wy, 15, '#9E622A', INK, 2.6);
  ctx.save(); ctx.strokeStyle = '#6B3B16'; ctx.lineWidth = 3.2;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath(); ctx.moveTo(wx - Math.cos(a) * 14, wy - Math.sin(a) * 14);
    ctx.lineTo(wx + Math.cos(a) * 14, wy + Math.sin(a) * 14); ctx.stroke();
  }
  ctx.restore();
  fillStrokeCircle(ctx, wx, wy, 7, '#FFD859', INK, 2.6);

  if (flash) {
    drawGlow(ctx, bx + 114, by + 20, 40, 'rgba(255, 224, 102, 0.94)', 'rgba(255, 92, 26, 0)');
    drawSparkleStar(ctx, bx + 114, by + 20, 30, '#FFFDF0');
  }
}

/* ============================================================================
 *  3. THÁP PHÉP (MAGE) — 5 Distinct Layered Arcane Sanctums
 * ==========================================================================*/

function drawMageBase(ctx: CanvasRenderingContext2D, rarity: TowerRarityId, frameIdx: number) {
  const floatY = Math.sin((frameIdx / 4) * Math.PI * 2) * 5;
  drawSoftShadow(ctx, 128, 226, rarity === 'legendary' ? 90 : 78, 17, 0.34);

  if (rarity === 'common') {
    // Detailed Apprentice Rune Spire: rune plinth, quoins, stained oculus, ivy, hanging sash & corner finials!
    drawRunePlinth(ctx, 156, 210, 24, '#CFC5B6', '#8A8278', '#524C5C', '#7AE8FF', frameIdx);
    const traceKeep = () => {
      ctx.beginPath();
      ctx.moveTo(62, 216);
      ctx.bezierCurveTo(68, 172, 78, 142, 80, 118);
      ctx.quadraticCurveTo(128, 126, 176, 118);
      ctx.bezierCurveTo(178, 142, 188, 172, 194, 216);
      ctx.quadraticCurveTo(128, 228, 62, 216);
      ctx.closePath();
    };
    traceKeep();
    ctx.fillStyle = '#CFC8BA'; ctx.fill();
    ctx.save(); traceKeep(); ctx.clip();
    ctx.fillStyle = '#F2ECE0'; ctx.fillRect(58, 116, 48, 116);
    ctx.fillStyle = '#736D82'; ctx.fillRect(148, 116, 52, 116);
    ctx.fillStyle = 'rgba(26, 20, 42, 0.42)'; ctx.fillRect(58, 116, 140, 22);
    ctx.strokeStyle = 'rgba(43, 24, 18, 0.56)'; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(66, 158); ctx.quadraticCurveTo(128, 166, 190, 156);
    ctx.moveTo(64, 190); ctx.quadraticCurveTo(128, 196, 192, 188);
    ctx.stroke();
    ctx.restore();
    traceKeep();
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();

    drawQuoins(ctx, [[64, 142, 16, 14], [60, 174, 18, 15]], '#F5EFE0', '#A399A8');
    drawQuoins(ctx, [[174, 142, 16, 14], [176, 174, 18, 15]], '#968FA6', '#56506B');
    drawStainedGlassPortal(ctx, 128, 152, 216, 30, '#FFFFFF', '#59D2FF', '#1954A8', 'rgba(90, 210, 255, 0.55)');
    drawIvyVine(ctx, [[72, 212], [78, 194], [74, 174], [82, 156]]);
    drawHangingGuildBanner(ctx, 172, 130, 18, 36, '#8DA6FF', '#4259C2', '#232F70', '#FFE47A', frameIdx);
    fillStrokeEllipse(ctx, 74, 218, 18, 9, '#58AD3B', INK, 3);
    fillStrokeEllipse(ctx, 182, 218, 16, 8, '#2D6E36', INK, 3);

    // Curved indigo wizard terrace with gilded corner spire finials
    ctx.beginPath();
    ctx.moveTo(52, 108);
    ctx.quadraticCurveTo(128, 118, 204, 108);
    ctx.lineTo(194, 132);
    ctx.quadraticCurveTo(128, 142, 62, 132);
    ctx.closePath();
    ctx.fillStyle = linGrad(ctx, 56, 108, 200, 138, [[0, '#8DA6FF'], [0.52, '#4259C2'], [1, '#232F70']]);
    ctx.fill(); ctx.lineWidth = 4.6; ctx.strokeStyle = INK; ctx.stroke();
    fillStrokePoly(ctx, [[54, 108], [62, 86], [70, 108]], '#FFE078', INK, 3);
    fillStrokePoly(ctx, [[186, 108], [194, 86], [202, 108]], '#FFE078', INK, 3);
    drawSmoothCrystal(ctx, 128, 120, 9, 11, '#5BD9FF', '#FFFFFF', '#1863A8', 2.6);
    return;
  }

  if (rarity === 'uncommon') {
    // Signature Kingdom Rush Emerald Arcane Sanctum: rune plinth, flying buttresses, gothic stained-glass portal, twin guild sashes, gilded balcony finials, rune halo & floating crystals!
    drawGlow(ctx, 128, 112, 82, 'rgba(84, 240, 140, 0.24)');

    // Subtle tilted glowing emerald rune halo drifting behind Archmage (clear of hat!)
    ctx.save();
    ctx.translate(128, 66);
    ctx.rotate(-0.14 + Math.sin((frameIdx / 4) * Math.PI * 2) * 0.08);
    ctx.strokeStyle = 'rgba(110, 255, 168, 0.68)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 56, 22, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    drawRunePlinth(ctx, 180, 208, 27, '#D4E8D0', '#7D9980', '#385442', '#64FFA0', frameIdx);

    // Sculpted arched flying stone buttresses hugging left & right sides
    drawFlyingButtress(ctx, 74, 134, 214, 34, -1, '#CFE6CC', '#5D7864');
    drawFlyingButtress(ctx, 182, 134, 214, 34, 1, '#799680', '#395246');

    // Gracefully tapered ivory-emerald spire keep
    const traceKeep = () => {
      ctx.beginPath();
      ctx.moveTo(58, 218);
      ctx.bezierCurveTo(64, 174, 72, 140, 70, 112);
      ctx.quadraticCurveTo(128, 122, 186, 112);
      ctx.bezierCurveTo(184, 140, 192, 174, 198, 218);
      ctx.quadraticCurveTo(128, 230, 58, 218);
      ctx.closePath();
    };
    traceKeep();
    ctx.fillStyle = '#B8CEB6'; ctx.fill();
    ctx.save(); traceKeep(); ctx.clip();
    ctx.fillStyle = '#E3F0DB'; ctx.fillRect(54, 108, 56, 124);
    ctx.fillStyle = '#587366'; ctx.fillRect(148, 108, 58, 124);
    ctx.fillStyle = 'rgba(20, 42, 34, 0.46)'; ctx.fillRect(54, 108, 152, 26);
    ctx.strokeStyle = 'rgba(34, 52, 42, 0.56)'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(62, 156); ctx.quadraticCurveTo(128, 164, 194, 154);
    ctx.moveTo(60, 188); ctx.quadraticCurveTo(128, 196, 196, 186);
    ctx.moveTo(164, 160); ctx.lineTo(170, 174); ctx.lineTo(166, 184);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 224, 0.85)'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(64, 214); ctx.bezierCurveTo(66, 176, 76, 140, 74, 118); ctx.stroke();
    ctx.restore();
    traceKeep();
    ctx.lineWidth = 5.2; ctx.strokeStyle = INK; ctx.stroke();

    // Ornate gothic stained-glass portal arch with keystone, lead diamond tracery & floor glow!
    drawStainedGlassPortal(ctx, 128, 134, 212, 44, '#E8FAF0', '#48B876', '#1B663D', 'rgba(72, 198, 122, 0.56)');

    // Creeping ivy vine climbing left stone edge & mossy foot tufts
    drawIvyVine(ctx, [[72, 212], [68, 192], [74, 170], [66, 150]], '#84C754', '#266136');
    fillStrokeEllipse(ctx, 62, 220, 21, 10, '#4E993C', INK, 3.2);
    fillStrokeEllipse(ctx, 194, 219, 19, 9.5, '#2A6334', INK, 3.2);

    // Twin velvet emerald & gold guild sash banners swaying cleanly on both flanks
    drawHangingGuildBanner(ctx, 82, 128, 20, 42, '#73C78C', '#2B8F4E', '#17522E', '#FFE47A', frameIdx);
    drawHangingGuildBanner(ctx, 174, 128, 20, 42, '#73C78C', '#2B8F4E', '#17522E', '#FFE47A', frameIdx + 2);

    // Ornate gilded balcony deck with carved balustrade posts & pointed spire finials!
    ctx.beginPath();
    ctx.moveTo(38, 102);
    ctx.quadraticCurveTo(128, 114, 218, 102);
    ctx.lineTo(206, 130);
    ctx.quadraticCurveTo(128, 140, 50, 130);
    ctx.closePath();
    ctx.fillStyle = linGrad(ctx, 42, 102, 214, 136, [[0, '#FFF5A6'], [0.48, '#E0A226'], [1, '#7D4D0A']]);
    ctx.fill(); ctx.lineWidth = 4.8; ctx.strokeStyle = INK; ctx.stroke();
    // Carved vertical balustrade posts & pointed corner finials (kept low in center!)
    for (const bx of [54, 72, 184, 202]) {
      fillStrokeRRect(ctx, bx - 4, 86, 8, 20, 3, linGrad(ctx, bx - 4, 86, bx + 4, 86, [[0, '#FFF5B0'], [1, '#B87616']]), INK, 2.4);
    }
    fillStrokePoly(ctx, [[40, 104], [50, 74], [60, 104]], linGrad(ctx, 40, 74, 60, 104, [[0, '#E8FAF0'], [0.55, '#48B876'], [1, '#1A6139']]), INK, 3.2);
    fillStrokePoly(ctx, [[196, 104], [206, 74], [216, 104]], linGrad(ctx, 196, 74, 216, 104, [[0, '#E8FAF0'], [0.55, '#48B876'], [1, '#1A6139']]), INK, 3.2);
    drawRivets(ctx, [[62, 118], [96, 121], [160, 121], [194, 118]], '#FFF6BF', 3);
    drawSmoothCrystal(ctx, 128, 118, 13, 15, '#4AC27A', '#EAFFF2', '#17693D', 3.2);

    // Floating faceted emerald crystals + orbiting sparkle motes
    drawSmoothCrystal(ctx, 36, 62 + floatY, 10, 17, '#48B876', '#E8FFF0', '#166138', 3);
    drawSmoothCrystal(ctx, 220, 62 - floatY, 10, 17, '#48B876', '#E8FFF0', '#166138', 3);
    drawSparkleStar(ctx, 56, 36 - floatY * 0.6, 8, '#EAFFF2');
    drawSparkleStar(ctx, 200, 38 + floatY * 0.6, 7, '#EAFFF2');
    return;
  }

  if (rarity === 'rare') {
    // Frost Crystal Observatory — rune plinth, ice buttresses, gothic tracery core, gilded frost balustrade & halo!
    drawGlow(ctx, 128, 110, 86, 'rgba(90, 210, 255, 0.34)');
    drawRunePlinth(ctx, 172, 206, 28, '#cfeaff', '#75a8db', '#345a85', '#9eeeff', frameIdx);
    drawFlyingButtress(ctx, 72, 132, 212, 32, -1, '#e6f7ff', '#4e83b8');
    drawFlyingButtress(ctx, 184, 132, 212, 32, 1, '#9cd1f5', '#2c5887');
    fillStrokeRRect(ctx, 64, 118, 128, 92, 18, linGrad(ctx, 64, 118, 192, 210, [
      [0, '#e6f7ff'], [0.5, '#8ac6f5'], [1, '#3b73b5'],
    ]), INK, 4.6, true);
    drawStainedGlassPortal(ctx, 128, 134, 206, 44, '#FFFFFF', '#66e0ff', '#1c69c2', 'rgba(110, 232, 255, 0.62)');
    drawHangingGuildBanner(ctx, 84, 128, 18, 38, '#a6ecff', '#3b9be0', '#174880', '#ffffff', frameIdx);
    drawHangingGuildBanner(ctx, 172, 128, 18, 38, '#a6ecff', '#3b9be0', '#174880', '#ffffff', frameIdx + 1);
    fillStrokeRRect(ctx, 44, 102, 168, 26, 12, linGrad(ctx, 44, 102, 44, 128, [
      [0, '#85C4ED'], [0.5, '#2E6CB8'], [1, '#173E78'],
    ]), INK, 4.6, true);
    fillStrokePoly(ctx, [[46, 102], [56, 72], [66, 102]], '#c2f0ff', INK, 3);
    fillStrokePoly(ctx, [[190, 102], [200, 72], [210, 102]], '#c2f0ff', INK, 3);
    ctx.save();
    ctx.strokeStyle = 'rgba(140, 235, 255, 0.72)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(128, 68, 52, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    drawSmoothCrystal(ctx, 40, 62 + floatY, 13, 22, '#47d4ff', '#e0faff', '#1766bd', 3.4);
    drawSmoothCrystal(ctx, 216, 62 - floatY, 13, 22, '#47d4ff', '#e0faff', '#1766bd', 3.4);
    return;
  }

  if (rarity === 'epic') {
    // Floating Void Amethyst Sanctum — levitating crystal monolith + rune plinth + energy beam + orbiting orbs!
    drawGlow(ctx, 128, 146, 90, 'rgba(217, 79, 255, 0.36)');
    drawRunePlinth(ctx, 174, 210, 24, '#8c5eb8', '#4c2670', '#230e36', '#f29eff', frameIdx);
    fillStrokeRRect(ctx, 110, 178, 36, 36, 12, linGrad(ctx, 128, 178, 128, 214, [
      [0, '#f7c2ff'], [0.5, '#cc47ff'], [1, 'rgba(204,71,255,0.2)'],
    ]), undefined, 0);
    fillStrokePoly(ctx, [[64, 132 + floatY], [128, 200 + floatY], [192, 132 + floatY]],
      linGrad(ctx, 64, 132, 192, 200, [[0, '#783ca8'], [0.5, '#3e1a5e'], [1, '#1d0b2e']]), INK, 4.8);
    fillStrokePoly(ctx, [[88, 136 + floatY], [128, 180 + floatY], [168, 136 + floatY]],
      linGrad(ctx, 128, 136, 128, 180, [[0, '#ff9eff'], [0.5, '#b838f5'], [1, '#5a168a']]), undefined, 0);
    fillStrokeRRect(ctx, 44, 108 + floatY, 168, 28, 14, linGrad(ctx, 44, 108 + floatY, 44, 136 + floatY, [
      [0, '#eb9eff'], [0.5, '#8c34bd'], [1, '#441463'],
    ]), INK, 4.6, true);
    drawSmoothCrystal(ctx, 128, 122 + floatY, 16, 16, '#ff66f5', '#ffe8ff', '#7d1799', 3.5);
    ctx.save();
    ctx.strokeStyle = 'rgba(224, 110, 255, 0.72)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(128, 70 + floatY * 0.4, 56, 0, Math.PI * 2); ctx.stroke();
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
  drawGlow(ctx, 128, 134, 98, 'rgba(255, 224, 102, 0.44)');
  ctx.save();
  ctx.strokeStyle = '#ffe266'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.ellipse(128, 222, 86, 16, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  fillStrokePoly(ctx, [[62, 130 + floatY], [128, 210 + floatY], [194, 130 + floatY]],
    linGrad(ctx, 62, 130, 194, 210, [[0, '#ffffff'], [0.5, '#f0e4cc'], [1, '#baa682']]), INK, 4.8);
  fillStrokePoly(ctx, [[88, 134 + floatY], [128, 188 + floatY], [168, 134 + floatY]],
    linGrad(ctx, 128, 134, 128, 188, [[0, '#fff9bd'], [0.5, '#ffd040'], [1, '#a6680a']]), undefined, 0);
  fillStrokePoly(ctx, [[22, 148 - floatY], [42, 82 - floatY], [58, 148 - floatY]],
    linGrad(ctx, 22, 82, 58, 148, [[0, '#ffffff'], [1, '#d6c3a1']]), INK, 4.2);
  fillStrokePoly(ctx, [[198, 148 - floatY], [214, 82 - floatY], [234, 148 - floatY]],
    linGrad(ctx, 198, 82, 234, 148, [[0, '#ffffff'], [1, '#d6c3a1']]), INK, 4.2);
  ctx.save();
  ctx.translate(128, 76 + floatY);
  ctx.rotate((frameIdx % 4) * 0.14 - 0.22);
  ctx.strokeStyle = '#ffd040'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.ellipse(0, 0, 88, 48, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#fff9d6'; ctx.lineWidth = 2.8; ctx.stroke();
  ctx.restore();
  fillStrokeRRect(ctx, 40, 104 + floatY, 176, 30, 14, linGrad(ctx, 40, 104 + floatY, 40, 134 + floatY, [
    [0, '#fff7b0'], [0.5, '#f0b324'], [1, '#9c6008'],
  ]), INK, 4.6, true);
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
    rarity === 'legendary' ? '#fffdf5' : rarity === 'epic' ? '#B978D9' : rarity === 'rare' ? '#63ADE0' : rarity === 'uncommon' ? '#58AE74' : '#6A83CC';
  const rBot =
    rarity === 'legendary' ? '#cbb892' : rarity === 'epic' ? '#541E80' : rarity === 'rare' ? '#1E4A8F' : rarity === 'uncommon' ? '#1F633B' : '#283678';
  const orbHex =
    rarity === 'legendary' ? '#F0CE59' : rarity === 'epic' ? '#DF7BE8' : rarity === 'rare' ? '#58BCE3' : rarity === 'uncommon' ? '#48B876' : '#5EBEE3';

  const cx = 128;
  const by = 96 + bob;

  // Hovering open glowing spellbook beside left hand
  drawFloatingSpellbook(ctx, cx - 38, by - 16, frameIdx, rBot, orbHex);

  // Flowing wizard robe with hard cel shadow split, gold stole & layered shoulder mantle
  const traceRobe = () => {
    ctx.beginPath();
    ctx.moveTo(cx - 26, by + 12);
    ctx.quadraticCurveTo(cx - 20, by - 14, cx - 15, by - 24);
    ctx.lineTo(cx + 15, by - 24);
    ctx.quadraticCurveTo(cx + 22, by - 12, cx + 26, by + 12);
    ctx.quadraticCurveTo(cx, by + 17, cx - 26, by + 12);
    ctx.closePath();
  };
  traceRobe();
  ctx.fillStyle = rTop; ctx.fill();
  ctx.save(); traceRobe(); ctx.clip();
  ctx.fillStyle = rBot; ctx.fillRect(cx + 2, by - 26, 30, 44);
  ctx.restore();
  traceRobe();
  ctx.lineWidth = 4.4; ctx.strokeStyle = INK; ctx.stroke();
  fillStrokeRRect(ctx, cx - 5, by - 21, 10, 31, 4, rarity === 'legendary' ? '#FFE066' : 'rgba(255,244,180,0.8)', INK, 2.2);
  // Gold-trimmed arched shoulder mantle & brass clasp
  fillStrokePoly(ctx, [[cx - 22, by - 16], [cx, by - 25], [cx + 22, by - 16], [cx + 14, by - 6], [cx, by - 12], [cx - 14, by - 6]],
    '#FFE078', INK, 2.6);
  fillStrokeCircle(ctx, cx, by - 15, 4.2, orbHex, INK, 1.8);

  // Expressive head + wizard brows
  fillStrokeEllipse(ctx, cx, by - 40, 20.5, 19.5, '#F7CE9E', INK, 4.4);
  fillStrokeEllipse(ctx, cx - 5, by - 44, 12, 11, '#FFF1DA', undefined, 0);
  drawCartoonEye(ctx, cx + 4, by - 40, 4.8, 5.8, rarity === 'legendary' || rarity === 'epic' ? orbHex : '#24151C');
  drawCartoonEye(ctx, cx + 14, by - 40, 4.2, 5.2, rarity === 'legendary' || rarity === 'epic' ? orbHex : '#24151C');
  ctx.save();
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 2, by - 48); ctx.lineTo(cx + 8, by - 46);
  ctx.moveTo(cx + 11, by - 46); ctx.lineTo(cx + 19, by - 48);
  ctx.stroke();
  ctx.restore();

  // Crooked sweeping Kingdom Rush peaked wizard hat with curled tip, band & crescent moon pin
  const traceHat = () => {
    ctx.beginPath();
    ctx.moveTo(cx - 38, by - 48);
    ctx.quadraticCurveTo(cx, by - 58, cx + 38, by - 48);
    ctx.bezierCurveTo(cx + 22, by - 62, cx + 16, by - 84, cx - 8, by - 95);
    ctx.quadraticCurveTo(cx - 24, by - 88, cx - 25, by - 76);
    ctx.quadraticCurveTo(cx - 10, by - 76, cx - 18, by - 62);
    ctx.quadraticCurveTo(cx - 28, by - 54, cx - 38, by - 48);
    ctx.closePath();
  };
  traceHat();
  ctx.fillStyle = rTop; ctx.fill();
  ctx.save(); traceHat(); ctx.clip();
  ctx.fillStyle = rBot; ctx.fillRect(cx + 2, by - 98, 40, 58);
  ctx.restore();
  traceHat();
  ctx.lineWidth = 4.4; ctx.strokeStyle = INK; ctx.stroke();
  fillStrokeRRect(ctx, cx - 21, by - 57, 42, 8, 4, '#FFD859', INK, 2.6);
  // Brass star emblem on hat front
  drawSparkleStar(ctx, cx - 2, by - 69, 7, '#FFF4A6');

  // Gnarled carved root-wood staff cradling floating faceted crystal orb
  const sx = cx + 34;
  ctx.save();
  ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sx - 2, by + 12); ctx.quadraticCurveTo(sx + 6, by - 20, sx, by - 50); ctx.stroke();
  ctx.strokeStyle = rarity === 'legendary' ? '#F2B82E' : '#A66A36'; ctx.lineWidth = 6.2; ctx.stroke();
  ctx.restore();
  // Golden claw prongs cradling crystal orb
  ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sx, by - 48); ctx.quadraticCurveTo(sx - 12, by - 52, sx - 10, by - 62);
  ctx.moveTo(sx, by - 48); ctx.quadraticCurveTo(sx + 12, by - 52, sx + 10, by - 62);
  ctx.stroke();
  ctx.strokeStyle = '#FFD859'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.restore();
  drawGlow(ctx, sx, by - 60, flash ? 40 : 26, `${orbHex}bb`, `${orbHex}00`);
  drawSmoothCrystal(ctx, sx, by - 60, flash ? 14 : 11, flash ? 18 : 14, orbHex, '#FFFFFF', rBot, 3.2);
  if (flash) drawSparkleStar(ctx, sx, by - 60, 26, '#FFFFFF');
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
