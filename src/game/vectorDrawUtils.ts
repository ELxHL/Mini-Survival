/**
 * Shared Modern Casual 2D Stylized / Cartoon Vector drawing primitives.
 * Crisp anti-aliased Bézier curves, warm rounded ink outlines, rich multi-stop
 * gradients, glossy specular sweeps, and ambient glow halos — NO pixel art,
 * NO flat old Flash fills.
 */

export const VECTOR_SIZE = 256;
export const VECTOR_FOOT_Y = 236;
export const INK = '#26171d';

export function makeVectorCanvas(size = VECTOR_SIZE): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  if ('imageSmoothingQuality' in ctx) {
    ctx.imageSmoothingQuality = 'high';
  }
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  return [c, ctx];
}

export function linGrad(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  stops: ReadonlyArray<readonly [number, string]>,
): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [pos, col] of stops) g.addColorStop(pos, col);
  return g;
}

export function radGrad(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r0: number,
  r1: number,
  stops: ReadonlyArray<readonly [number, string]>,
): CanvasGradient {
  const g = ctx.createRadialGradient(cx, cy, r0, cx, cy, r1);
  for (const [pos, col] of stops) g.addColorStop(pos, col);
  return g;
}

export function rrect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

export function fillStrokeRRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string | CanvasGradient,
  stroke = INK,
  lineW = 4.5,
  gloss = false,
): void {
  rrect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (gloss) {
    ctx.save();
    ctx.clip();
    const g = linGrad(ctx, x, y, x, y + h * 0.45, [
      [0, 'rgba(255,255,255,0.34)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h * 0.45);
    // Ambient bottom shadow bevel
    const sh = linGrad(ctx, x, y + h * 0.72, x, y + h, [
      [0, 'rgba(18,8,16,0)'],
      [1, 'rgba(18,8,16,0.28)'],
    ]);
    ctx.fillStyle = sh;
    ctx.fillRect(x, y + h * 0.72, w, h * 0.28);
    ctx.restore();
  }
  if (lineW > 0) {
    rrect(ctx, x, y, w, h, r);
    ctx.lineWidth = lineW;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

export function fillStrokePoly(
  ctx: CanvasRenderingContext2D,
  pts: ReadonlyArray<readonly [number, number]>,
  fill: string | CanvasGradient,
  stroke = INK,
  lineW = 4.5,
): void {
  if (pts.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (lineW > 0) {
    ctx.lineWidth = lineW;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

export function fillStrokeCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  fill: string | CanvasGradient,
  stroke = INK,
  lineW = 4,
): void {
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(0.5, r), 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (lineW > 0) {
    ctx.lineWidth = lineW;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

export function fillStrokeEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fill: string | CanvasGradient,
  stroke = INK,
  lineW = 4,
  rot = 0,
): void {
  ctx.beginPath();
  ctx.ellipse(cx, cy, Math.max(0.5, rx), Math.max(0.5, ry), rot, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (lineW > 0) {
    ctx.lineWidth = lineW;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

export function drawSoftShadow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  alpha = 0.32,
): void {
  ctx.fillStyle = radGrad(ctx, cx, cy, 4, rx, [
    [0, `rgba(18, 12, 22, ${alpha})`],
    [0.65, `rgba(18, 12, 22, ${alpha * 0.45})`],
    [1, 'rgba(18, 12, 22, 0)'],
  ]);
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawGlow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  hexRgbaInner: string,
  hexRgbaOuter = 'rgba(255,255,255,0)',
): void {
  ctx.fillStyle = radGrad(ctx, cx, cy, 2, r, [
    [0, hexRgbaInner],
    [1, hexRgbaOuter],
  ]);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
}

export function drawSpecularArc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  startAng: number,
  endAng: number,
  lineW = 4,
  alpha = 0.65,
): void {
  ctx.save();
  ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
  ctx.lineWidth = lineW;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, r, startAng, endAng);
  ctx.stroke();
  ctx.restore();
}

export function drawCartoonEye(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  irisColor = '#2d1c1e',
  glintColor = '#ffffff',
  angryTilt = 0,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  if (angryTilt !== 0) ctx.rotate(angryTilt);
  // Crisp white sclera
  fillStrokeEllipse(ctx, 0, 0, rx, ry, '#fffdf9', INK, Math.max(1.8, rx * 0.3), 0);
  // Glossy pupil
  fillStrokeEllipse(ctx, rx * 0.14, 0.5, rx * 0.55, ry * 0.66, irisColor, undefined, 0);
  // Sparkling catchlights
  ctx.fillStyle = glintColor;
  ctx.beginPath();
  ctx.arc(rx * 0.32, -ry * 0.25, Math.max(1.2, rx * 0.26), 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-rx * 0.12, ry * 0.28, Math.max(0.7, rx * 0.14), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawSparkleStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color = '#fff8c7',
): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.32;
    const x = cx + Math.cos(ang) * rad;
    const y = cy + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawSmoothCrystal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  mainCol: string,
  hiCol: string,
  deepCol: string,
  lineW = 3.5,
): void {
  ctx.beginPath();
  ctx.moveTo(cx, cy - ry);
  ctx.lineTo(cx + rx, cy - ry * 0.1);
  ctx.lineTo(cx + rx * 0.72, cy + ry * 0.45);
  ctx.lineTo(cx, cy + ry);
  ctx.lineTo(cx - rx * 0.72, cy + ry * 0.45);
  ctx.lineTo(cx - rx, cy - ry * 0.1);
  ctx.closePath();
  ctx.fillStyle = linGrad(ctx, cx - rx, cy - ry, cx + rx, cy + ry, [
    [0, hiCol],
    [0.45, mainCol],
    [1, deepCol],
  ]);
  ctx.fill();
  // Inner crisp facet shine
  ctx.beginPath();
  ctx.moveTo(cx, cy - ry + 2);
  ctx.lineTo(cx + rx * 0.36, cy - ry * 0.08);
  ctx.lineTo(cx, cy + ry * 0.52);
  ctx.lineTo(cx - rx * 0.42, cy - ry * 0.08);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,255,255,0.42)';
  ctx.fill();
  ctx.lineWidth = lineW;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

export function drawSmoothBanner(
  ctx: CanvasRenderingContext2D,
  poleX: number,
  topY: number,
  poleH: number,
  colLight: string,
  colMid: string,
  colDark: string,
  trimCol: string,
  dir: 1 | -1,
  frameIdx: number,
  width = 36,
  height = 24,
): void {
  const wave = Math.sin((frameIdx / 4) * Math.PI * 2) * 4.5;
  // Pole with golden knob
  fillStrokeRRect(ctx, poleX - 3, topY, 6, poleH, 3, linGrad(ctx, poleX - 3, topY, poleX + 3, topY, [
    [0, '#f5d282'],
    [0.5, '#b8823c'],
    [1, '#6e471a'],
  ]), INK, 3);
  fillStrokeCircle(ctx, poleX, topY - 4, 6, radGrad(ctx, poleX - 2, topY - 6, 1, 6, [
    [0, '#fff7bf'],
    [0.5, '#f2b830'],
    [1, '#9e620c'],
  ]), INK, 3);

  const bx = poleX + dir * 2;
  const ex = bx + dir * width;
  const midY = topY + height * 0.52;

  ctx.beginPath();
  ctx.moveTo(bx, topY + 2);
  ctx.quadraticCurveTo(bx + dir * width * 0.45, topY + 2 - wave * 0.4, ex, topY + 4 + wave);
  ctx.lineTo(ex - dir * 10, midY + wave * 0.7);
  ctx.lineTo(ex, topY + height + wave);
  ctx.quadraticCurveTo(bx + dir * width * 0.45, topY + height - wave * 0.4, bx, topY + height + 1);
  ctx.closePath();
  ctx.fillStyle = linGrad(ctx, bx, topY, bx, topY + height, [
    [0, colLight],
    [0.5, colMid],
    [1, colDark],
  ]);
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Golden stripe trim
  ctx.save();
  ctx.strokeStyle = trimCol;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(bx + dir * 4, topY + height * 0.52);
  ctx.quadraticCurveTo(bx + dir * width * 0.42, midY - wave * 0.25, ex - dir * 12, midY + wave * 0.65);
  ctx.stroke();
  ctx.restore();
}

export function drawSmoothFlame(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  size: number,
  outer: string,
  mid: string,
  core: string,
  frameIdx: number,
): void {
  const sway = Math.sin((frameIdx / 4) * Math.PI * 2) * (size * 0.24);
  drawGlow(ctx, cx, baseY - size * 0.9, size * 2.1, `${mid}66`, `${mid}00`);
  ctx.beginPath();
  ctx.moveTo(cx, baseY + size * 0.15);
  ctx.bezierCurveTo(cx - size * 1.15, baseY - size * 0.2, cx - size * 0.85, baseY - size * 1.25, cx + sway, baseY - size * 2.15);
  ctx.bezierCurveTo(cx + size * 0.85, baseY - size * 1.25, cx + size * 1.15, baseY - size * 0.2, cx, baseY + size * 0.15);
  ctx.closePath();
  ctx.fillStyle = linGrad(ctx, cx, baseY - size * 2.1, cx, baseY, [
    [0, outer],
    [0.55, mid],
    [1, core],
  ]);
  ctx.fill();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = INK;
  ctx.stroke();
  fillStrokeEllipse(ctx, cx + sway * 0.25, baseY - size * 0.45, size * 0.36, size * 0.55, core, undefined, 0);
}

export function drawSmoothStoneBlockRow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  rows: number,
  cols: number,
  mortarColor: string,
  hiColor: string,
): void {
  const rh = h / rows;
  const cw = w / cols;
  ctx.save();
  for (let r = 0; r < rows; r++) {
    const yy = y + r * rh;
    if (r > 0) {
      ctx.strokeStyle = mortarColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 2, yy);
      ctx.lineTo(x + w - 2, yy);
      ctx.stroke();
      ctx.strokeStyle = hiColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + 4, yy + 2.5);
      ctx.lineTo(x + w - 4, yy + 2.5);
      ctx.stroke();
    }
    const off = r % 2 === 0 ? 0 : cw * 0.5;
    for (let c = 0; c <= cols; c++) {
      const xx = x + off + c * cw;
      if (xx <= x + 6 || xx >= x + w - 6) continue;
      ctx.strokeStyle = mortarColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(xx, yy + 1);
      ctx.lineTo(xx, yy + rh - 1);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function applyHitFlash(canvas: HTMLCanvasElement, tintHex = '#fff8df'): HTMLCanvasElement {
  const [out, ctx] = makeVectorCanvas(canvas.width);
  ctx.drawImage(canvas, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = tintHex;
  ctx.globalAlpha = 0.72;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  return out;
}
