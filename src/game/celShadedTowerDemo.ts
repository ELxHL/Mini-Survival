/**
 * Hand-Drawn 2D Cel-Shading Showcase Tower (Kingdom Rush / Gold Tower Defense Style).
 * Pure HTML5 Canvas 2D vector illustration — NO AI images, NO pixel grid, NO stiff primitives.
 *
 * Visual hallmarks:
 *  - Organic asymmetrical Bezier silhouettes (curved pointed roof, chipped tapered stones, chibi hero).
 *  - Line-weight hierarchy: thick outer contour ink (#1C100D) + crisp fine inner texture lines.
 *  - 3-Layer Cel-Shading: deep under-eave ambient occlusion + hard-edged cel shadows +
 *    warm gold & cool cyan bounce rim lighting.
 *  - Hand-drawn surface craft: stone cracks, creeping moss, wood grain & knots, and
 *    individually layered curved roof shingles.
 */

export type CelTowerPose = 'attack' | 'idle';

export interface CelTowerRenderOptions {
  pose: CelTowerPose;
  timeSec?: number;
  inkOnly?: boolean;
}

const INK_OUTER = '#1C100D';
const INK_MED = '#2B1812';
const INK_FINE = '#472B20';

type Pt = readonly [number, number];

function traceOrganicClosed(
  ctx: CanvasRenderingContext2D,
  pts: ReadonlyArray<Pt>,
  wobbleAmp = 0,
  seed = 1,
): void {
  if (pts.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const mx = (a[0] + b[0]) * 0.5;
    const my = (a[1] + b[1]) * 0.5;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const s = Math.sin((i + 1) * 7.13 + seed * 3.71);
    const off = wobbleAmp * s;
    ctx.quadraticCurveTo(mx + nx * off, my + ny * off, b[0], b[1]);
  }
  ctx.closePath();
}

function drawStoneCrack(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  pts: ReadonlyArray<Pt>,
  alpha = 0.78,
): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = `rgba(43, 24, 18, ${alpha})`;
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.stroke();

  // Subtle sunlit chip lip next to crack
  ctx.strokeStyle = 'rgba(255, 247, 224, 0.34)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(x0 + 1.1, y0 + 1.1);
  for (const [x, y] of pts) ctx.lineTo(x + 1.1, y + 1.1);
  ctx.stroke();
  ctx.restore();
}

function drawWoodGrain(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  vertical: boolean,
  seed: number,
): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(66, 36, 19, 0.56)';
  ctx.lineWidth = 1.15;
  ctx.lineCap = 'round';
  const count = vertical ? 3 : 2;
  for (let i = 0; i < count; i++) {
    const t = (i + 1) / (count + 1);
    ctx.beginPath();
    if (vertical) {
      const gx = x + w * t;
      const sway = Math.sin(seed + i * 2.1) * 2.6;
      ctx.moveTo(gx, y + 3);
      ctx.bezierCurveTo(gx + sway, y + h * 0.34, gx - sway, y + h * 0.66, gx + sway * 0.5, y + h - 3);
    } else {
      const gy = y + h * t;
      const sway = Math.sin(seed + i * 2.4) * 2.2;
      ctx.moveTo(x + 4, gy);
      ctx.bezierCurveTo(x + w * 0.34, gy + sway, x + w * 0.66, gy - sway, x + w - 4, gy + sway * 0.4);
    }
    ctx.stroke();
  }
  // Organic wood knot
  const kx = x + w * (0.35 + ((seed * 37) % 30) / 100);
  const ky = y + h * (0.4 + ((seed * 19) % 25) / 100);
  ctx.beginPath();
  ctx.ellipse(kx, ky, vertical ? 2.1 : 4.2, vertical ? 4.2 : 1.9, (seed % 5) * 0.12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawChippedStoneBlock(
  ctx: CanvasRenderingContext2D,
  pts: ReadonlyArray<Pt>,
  opts: {
    lit: string;
    mid: string;
    shadow: string;
    rimGold?: boolean;
    rimCyan?: boolean;
    seed: number;
    crack?: ReadonlyArray<Pt>;
    inkOnly?: boolean;
  },
): void {
  ctx.save();
  traceOrganicClosed(ctx, pts, 1.4, opts.seed);
  if (opts.inkOnly) {
    ctx.fillStyle = '#F7F5EE';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = INK_MED;
    ctx.stroke();
    if (opts.crack && opts.crack.length > 0) {
      drawStoneCrack(ctx, opts.crack[0][0], opts.crack[0][1], opts.crack.slice(1), 0.72);
    }
    ctx.restore();
    return;
  }

  ctx.fillStyle = opts.mid;
  ctx.fill();
  ctx.clip();

  // Compute bounds for crisp 2-step cel shadow & top-left highlight
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [px, py] of pts) {
    if (px < minX) minX = px;
    if (py < minY) minY = py;
    if (px > maxX) maxX = px;
    if (py > maxY) maxY = py;
  }
  const bw = maxX - minX;
  const bh = maxY - minY;

  // Hard-edged cel-shadow wedge on bottom-right
  ctx.fillStyle = opts.shadow;
  ctx.beginPath();
  ctx.moveTo(maxX + 6, minY - 4);
  ctx.lineTo(maxX + 6, maxY + 6);
  ctx.lineTo(minX - 4, maxY + 6);
  ctx.quadraticCurveTo(minX + bw * 0.58, minY + bh * 0.62, maxX + 6, minY + bh * 0.12);
  ctx.closePath();
  ctx.fill();

  // Crisp top-left sunlit face band
  ctx.fillStyle = opts.lit;
  ctx.beginPath();
  ctx.moveTo(minX - 4, minY - 4);
  ctx.lineTo(maxX - bw * 0.18, minY - 4);
  ctx.quadraticCurveTo(minX + bw * 0.42, minY + bh * 0.25, minX - 4, minY + bh * 0.65);
  ctx.closePath();
  ctx.fill();

  // Surface crack if present
  if (opts.crack && opts.crack.length > 0) {
    drawStoneCrack(ctx, opts.crack[0][0], opts.crack[0][1], opts.crack.slice(1));
  }

  // Rim highlight (gold top-left / cyan cool bottom-right bounce)
  if (opts.rimGold) {
    ctx.strokeStyle = 'rgba(255, 244, 174, 0.85)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(pts[0][0] + 1, pts[0][1] + 2.5);
    ctx.quadraticCurveTo(
      (pts[0][0] + pts[1][0]) * 0.5,
      (pts[0][1] + pts[1][1]) * 0.5 + 2.5,
      pts[1][0] - 2,
      pts[1][1] + 2.5,
    );
    ctx.stroke();
  }
  if (opts.rimCyan) {
    ctx.strokeStyle = 'rgba(112, 236, 255, 0.72)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(pts[1][0] - 2, pts[1][1] + 4);
    ctx.quadraticCurveTo(
      (pts[1][0] + pts[2][0]) * 0.5 - 2,
      (pts[1][1] + pts[2][1]) * 0.5,
      pts[2][0] - 2,
      pts[2][1] - 3,
    );
    ctx.stroke();
  }

  ctx.restore();

  // Fine inner ink stroke around each stone block
  ctx.save();
  traceOrganicClosed(ctx, pts, 1.4, opts.seed);
  ctx.lineWidth = 2.1;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK_MED;
  ctx.stroke();
  ctx.restore();
}

function drawMossCluster(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scaleX: number,
  scaleY: number,
  seed: number,
  inkOnly = false,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scaleX, scaleY);

  // Scalloped asymmetric multi-lobe moss silhouette
  ctx.beginPath();
  ctx.moveTo(-26, 8);
  ctx.bezierCurveTo(-30, -4, -18, -16, -8, -11);
  ctx.bezierCurveTo(-3, -23, 12, -21, 15, -9);
  ctx.bezierCurveTo(26, -13, 33, -1, 25, 10);
  ctx.bezierCurveTo(18, 17, 5, 12, 0, 16);
  ctx.bezierCurveTo(-9, 20, -21, 16, -26, 8);
  ctx.closePath();

  if (inkOnly) {
    ctx.fillStyle = '#F7F5EE';
    ctx.fill();
    ctx.lineWidth = 2.3;
    ctx.strokeStyle = INK_MED;
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.fillStyle = '#539A3B';
  ctx.fill();
  ctx.save();
  ctx.clip();

  // Hard cel shadow along lower droop
  ctx.fillStyle = '#2B5B2D';
  ctx.beginPath();
  ctx.moveTo(-34, 4);
  ctx.bezierCurveTo(-12, 9, 8, 2, 34, 2);
  ctx.lineTo(36, 26);
  ctx.lineTo(-34, 26);
  ctx.closePath();
  ctx.fill();

  // Bright yellow-green cel rim tuft on top
  ctx.fillStyle = '#A6DF52';
  ctx.beginPath();
  ctx.ellipse(-6, -10, 10, 5.5, -0.2, 0, Math.PI * 2);
  ctx.ellipse(9, -8, 8, 4.5, 0.25, 0, Math.PI * 2);
  ctx.fill();

  // Tiny gold rim dots on moss top
  ctx.fillStyle = '#EEFF9A';
  ctx.beginPath();
  ctx.arc(-9, -12, 2.2, 0, Math.PI * 2);
  ctx.arc(8, -10, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK_MED;
  ctx.stroke();

  // Hand-drawn moss tendrils & tiny clovers
  ctx.strokeStyle = INK_FINE;
  ctx.lineWidth = 1.25;
  ctx.lineCap = 'round';
  for (let i = -1; i <= 1; i++) {
    const tx = i * 11 + Math.sin(seed + i) * 2;
    ctx.beginPath();
    ctx.moveTo(tx, -3);
    ctx.quadraticCurveTo(tx + i * 2, 4, tx - i * 1.5, 9);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCreasedBanner(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  timeSec: number,
  inkOnly = false,
): void {
  const flutter = Math.sin(timeSec * 3.1) * 4.5;
  const flutter2 = Math.cos(timeSec * 2.4 + 0.8) * 3.5;

  ctx.save();
  // Crooked iron crossbar pole
  ctx.strokeStyle = INK_OUTER;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 18, y);
  ctx.quadraticCurveTo(x, y - 3, x + 19, y + 2);
  ctx.stroke();

  // Banner body with asymmetric swallowtail & blowing wave
  ctx.beginPath();
  ctx.moveTo(x - 15, y + 1);
  ctx.bezierCurveTo(
    x - 18,
    y + 28,
    x - 11 + flutter * 0.4,
    y + 52,
    x - 14 + flutter,
    y + 78,
  );
  ctx.lineTo(x + 1 + flutter * 0.75, y + 63);
  ctx.lineTo(x + 15 + flutter + flutter2 * 0.35, y + 76);
  ctx.bezierCurveTo(
    x + 17 + flutter * 0.4,
    y + 46,
    x + 14,
    y + 22,
    x + 15,
    y + 2,
  );
  ctx.closePath();

  if (inkOnly) {
    ctx.fillStyle = '#F7F5EE';
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = INK_OUTER;
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.fillStyle = '#D13B42';
  ctx.fill();
  ctx.save();
  ctx.clip();

  // Hard cel shadow fold down right side & bottom curve
  ctx.fillStyle = '#7E1A2E';
  ctx.beginPath();
  ctx.moveTo(x + 2, y);
  ctx.bezierCurveTo(x - 3 + flutter * 0.3, y + 32, x + 8 + flutter * 0.6, y + 52, x - 4 + flutter, y + 82);
  ctx.lineTo(x + 30 + flutter, y + 82);
  ctx.lineTo(x + 30, y);
  ctx.closePath();
  ctx.fill();

  // Bright warm crimson-orange rim fold on left
  ctx.fillStyle = '#F46958';
  ctx.beginPath();
  ctx.moveTo(x - 16, y + 2);
  ctx.quadraticCurveTo(x - 9, y + 24, x - 14 + flutter * 0.5, y + 55);
  ctx.lineTo(x - 20 + flutter, y + 55);
  ctx.closePath();
  ctx.fill();

  // Gold embroidered diamond crest
  ctx.fillStyle = '#F5C443';
  ctx.strokeStyle = INK_MED;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x + flutter * 0.35, y + 18);
  ctx.lineTo(x + 8 + flutter * 0.35, y + 31);
  ctx.lineTo(x + flutter * 0.35, y + 44);
  ctx.lineTo(x - 8 + flutter * 0.35, y + 31);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gold hem trim
  ctx.strokeStyle = '#FFE37A';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(x - 12 + flutter, y + 73);
  ctx.lineTo(x + 1 + flutter * 0.75, y + 59);
  ctx.lineTo(x + 13 + flutter + flutter2 * 0.35, y + 71);
  ctx.stroke();
  ctx.restore();

  // Thick outer contour
  ctx.lineWidth = 3.2;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();

  // Fine cloth fold lines inside
  ctx.strokeStyle = INK_FINE;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(x - 4, y + 10);
  ctx.quadraticCurveTo(x - 1 + flutter * 0.25, y + 20, x - 6 + flutter * 0.4, y + 30);
  ctx.moveTo(x + 6, y + 42);
  ctx.quadraticCurveTo(x + 4 + flutter * 0.5, y + 53, x + 9 + flutter * 0.7, y + 61);
  ctx.stroke();
  ctx.restore();
}

function drawCurvedRoofShingles(
  ctx: CanvasRenderingContext2D,
  apexX: number,
  apexY: number,
  leftEaveX: number,
  leftEaveY: number,
  rightEaveX: number,
  rightEaveY: number,
  inkOnly: boolean,
): void {
  const rows = 8;
  for (let r = rows; r >= 1; r--) {
    const t = r / (rows + 0.5);
    const ySpanLeft = apexY + (leftEaveY - apexY) * t;
    const ySpanRight = apexY + (rightEaveY - apexY) * t;
    // Playful swept witch-roof concave slope bending asymmetrically toward apex
    const curveSweep = Math.pow(t, 1.28);
    const spineX = 450 + (apexX - 450) * (1 - t);
    const xLeft = spineX + (leftEaveX - 450) * curveSweep;
    const xRight = spineX + (rightEaveX - 450) * curveSweep;
    const rowWidth = xRight - xLeft;
    const tileCount = Math.max(3, Math.round(2 + r * 1.35));
    const tileH = 26 + r * 1.6;
    const staggerOffset = r % 2 === 0 ? 0.25 / tileCount : 0;

    for (let i = -1; i <= tileCount; i++) {
      const u0 = i / tileCount + staggerOffset;
      const u1 = (i + 1) / tileCount + staggerOffset;
      const um = (u0 + u1) * 0.5;
      const sx0 = xLeft + rowWidth * u0;
      const sx1 = xLeft + rowWidth * u1;
      const sxm = xLeft + rowWidth * um;
      const archLift0 = Math.sin(Math.max(0, Math.min(1, u0)) * Math.PI) * 18 * t;
      const archLift1 = Math.sin(Math.max(0, Math.min(1, u1)) * Math.PI) * 18 * t;
      const sy0 = ySpanLeft + (ySpanRight - ySpanLeft) * u0 - archLift0;
      const sy1 = ySpanLeft + (ySpanRight - ySpanLeft) * u1 - archLift1;
      const sym = (sy0 + sy1) * 0.5 + 11;

      const isLitLeft = um < 0.52;
      const isHighlightTile = (r + i) % 4 === 0 && um < 0.62;
      const isGoldTrim = r === rows && (i % 3 === 1);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(sx0 - 1, sy0 - tileH);
      ctx.lineTo(sx1 + 1, sy1 - tileH);
      ctx.lineTo(sx1 + 1.5, sy1 - 3);
      ctx.bezierCurveTo(sx1 - (sx1 - sx0) * 0.2, sym + 9, sx0 + (sx1 - sx0) * 0.2, sym + 9, sx0 - 1.5, sy0 - 3);
      ctx.closePath();

      if (inkOnly) {
        ctx.fillStyle = '#F7F5EE';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = INK_MED;
        ctx.stroke();
        ctx.restore();
        continue;
      }

      const baseCol = isGoldTrim
        ? isLitLeft
          ? '#DF9F32'
          : '#9A601E'
        : isLitLeft
          ? isHighlightTile
            ? '#5D9BD8'
            : '#4278B8'
          : isHighlightTile
            ? '#325A90'
            : '#25426E';
      ctx.fillStyle = baseCol;
      ctx.fill();

      ctx.save();
      ctx.clip();
      // Hard upper lip shadow cast by shingle row above
      ctx.fillStyle = 'rgba(17, 21, 45, 0.42)';
      ctx.fillRect(sx0 - 4, sy0 - tileH - 2, sx1 - sx0 + 8, 10);

      // Right-hand cel shadow plane inside each tile
      if (!isLitLeft || um > 0.36) {
        ctx.fillStyle = 'rgba(15, 22, 46, 0.38)';
        ctx.beginPath();
        ctx.moveTo(sxm, sy0 - tileH);
        ctx.lineTo(sx1 + 5, sy1 - tileH);
        ctx.lineTo(sx1 + 5, sy1 + 12);
        ctx.lineTo(sxm - 3, sym + 10);
        ctx.closePath();
        ctx.fill();
      }

      // Warm rim catchlight on curved lower lip of sunlit tiles
      if (isLitLeft) {
        ctx.strokeStyle = isGoldTrim ? '#FFF4AA' : 'rgba(174, 232, 255, 0.78)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(sx0 + 2, sy0 - 4);
        ctx.quadraticCurveTo(sxm, sym + 5, sx1 - 2, sy1 - 5);
        ctx.stroke();
      } else if (i >= tileCount - 2) {
        ctx.strokeStyle = 'rgba(104, 238, 255, 0.75)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(sx1 - 2, sy1 - tileH + 3);
        ctx.lineTo(sx1 - 2, sy1 - 4);
        ctx.stroke();
      }

      // Occasional hand-drawn shingle crack or moss fleck
      if ((r * 7 + i * 5) % 9 === 0) {
        ctx.strokeStyle = 'rgba(28, 16, 13, 0.58)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(sxm - 2, sym - 9);
        ctx.lineTo(sxm + 1.5, sym - 2);
        ctx.lineTo(sxm - 1, sym + 3);
        ctx.stroke();
      } else if ((r * 11 + i * 3) % 13 === 0 && r >= 5) {
        ctx.fillStyle = '#62AF3F';
        ctx.beginPath();
        ctx.ellipse(sxm - 3, sym - 2, 4.5, 2.5, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ctx.lineWidth = 1.65;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = INK_MED;
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawChibiArcherHero(
  ctx: CanvasRenderingContext2D,
  cx: number,
  footY: number,
  pose: CelTowerPose,
  timeSec: number,
  inkOnly = false,
): void {
  const bob = Math.sin(timeSec * (pose === 'attack' ? 5.2 : 2.6)) * (pose === 'attack' ? 2.2 : 1.5);
  const capeSway = Math.sin(timeSec * 3.8) * 6;
  const pullBack = pose === 'attack' ? 14 + Math.sin(timeSec * 7.5) * 1.5 : 4;
  const blink = Math.sin(timeSec * 1.7) > 0.96;

  ctx.save();
  ctx.translate(cx, footY + bob);
  ctx.scale(1.24, 1.24);

  // 1. Wide Billowing Emerald Cape with S-curve Folds & Creases (sweeping visibly left past pillar!)
  ctx.beginPath();
  ctx.moveTo(-12, -40);
  ctx.bezierCurveTo(-56, -44 + capeSway * 0.35, -90, -24 + capeSway * 0.8, -106, 4 + capeSway * 1.1);
  ctx.bezierCurveTo(-84, 1 + capeSway * 0.65, -62, 10 + capeSway * 0.7, -54, 24 + capeSway * 0.75);
  ctx.quadraticCurveTo(-38, 7 + capeSway * 0.4, -22, 16 + capeSway * 0.3);
  ctx.quadraticCurveTo(-15, 2, -9, 10);
  ctx.lineTo(10, -14);
  ctx.closePath();

  if (inkOnly) {
    ctx.fillStyle = '#F7F5EE';
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = INK_OUTER;
    ctx.stroke();
  } else {
    ctx.fillStyle = '#2CA166';
    ctx.fill();
    ctx.save();
    ctx.clip();
    // Deep cel shadow fold creases inside cloak
    ctx.fillStyle = '#144D3D';
    ctx.beginPath();
    ctx.moveTo(-16, -34);
    ctx.bezierCurveTo(-50, -22, -72, -4, -98, 12 + capeSway);
    ctx.lineTo(-46, 28);
    ctx.quadraticCurveTo(-24, -6, -8, -16);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#1D6B4E';
    ctx.beginPath();
    ctx.moveTo(-24, -18);
    ctx.quadraticCurveTo(-48, -2, -56, 24 + capeSway);
    ctx.lineTo(-18, 22);
    ctx.closePath();
    ctx.fill();

    // Sunlit warm-lime rim along sweeping top edge of cape
    ctx.strokeStyle = '#B8FF8A';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-13, -38);
    ctx.bezierCurveTo(-54, -41 + capeSway * 0.35, -86, -21 + capeSway * 0.8, -102, 3 + capeSway * 1.1);
    ctx.stroke();
    ctx.restore();

    ctx.lineWidth = 3.2;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK_OUTER;
    ctx.stroke();

    // Crisp hand-drawn cloth fold lines inside cape ("nếp gấp áo choàng")
    ctx.strokeStyle = INK_MED;
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-19, -28);
    ctx.bezierCurveTo(-44, -22 + capeSway * 0.4, -66, -10 + capeSway * 0.7, -86, 2 + capeSway * 0.9);
    ctx.moveTo(-17, -16);
    ctx.quadraticCurveTo(-37, -5 + capeSway * 0.5, -51, 14 + capeSway * 0.7);
    ctx.moveTo(-14, -6);
    ctx.quadraticCurveTo(-24, 2 + capeSway * 0.3, -24, 12);
    ctx.stroke();
  }

  // 2. Quiver with feathered arrows peeking over left shoulder
  ctx.save();
  ctx.translate(-17, -36);
  ctx.rotate(-0.42);
  ctx.fillStyle = inkOnly ? '#F7F5EE' : '#7C4525';
  ctx.strokeStyle = INK_OUTER;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-6, -14, 12, 22, 4);
  ctx.fill();
  ctx.stroke();
  if (!inkOnly) {
    // Arrow fletchings
    for (const ax of [-3, 1, 4]) {
      ctx.fillStyle = '#F04E4E';
      ctx.beginPath();
      ctx.moveTo(ax, -22);
      ctx.lineTo(ax - 3, -15);
      ctx.lineTo(ax + 3, -15);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = INK_MED;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }
  ctx.restore();

  // 3. Chibi Boots & Tunic Torso
  for (const [bx, by, tilt] of [[-8, -6, -0.08], [9, -5, 0.1]] as const) {
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(tilt);
    ctx.beginPath();
    ctx.ellipse(0, 0, 7.5, 5.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = inkOnly ? '#F7F5EE' : '#58321F';
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = INK_OUTER;
    ctx.stroke();
    ctx.restore();
  }

  // Tunic & Leather Breastplate
  ctx.beginPath();
  ctx.moveTo(-14, -38);
  ctx.bezierCurveTo(-18, -22, -18, -11, -12, -7);
  ctx.quadraticCurveTo(2, -4, 14, -8);
  ctx.bezierCurveTo(18, -16, 17, -28, 12, -38);
  ctx.closePath();
  if (inkOnly) {
    ctx.fillStyle = '#F7F5EE';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = INK_OUTER;
    ctx.stroke();
  } else {
    ctx.fillStyle = '#A86234';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#6A381D';
    ctx.fillRect(2, -42, 20, 40);
    // Gold belt buckle & chest trim
    ctx.fillStyle = '#F5C443';
    ctx.fillRect(-16, -15, 34, 6);
    ctx.strokeStyle = '#FFF4AE';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-13, -35);
    ctx.quadraticCurveTo(-15, -24, -12, -16);
    ctx.stroke();
    ctx.restore();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = INK_OUTER;
    ctx.stroke();

    // Inner belt buckle detail
    ctx.fillStyle = '#FFE47A';
    ctx.strokeStyle = INK_MED;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-2, -16, 8, 7, 1.5);
    ctx.fill();
    ctx.stroke();
  }

  // 4. Expressive Chibi Head, Elven Ears, Tousled Hair & Hood
  ctx.save();
  ctx.translate(1, -55);

  // Left & Right Pointy Elven Ears
  for (const dir of [-1, 1] as const) {
    ctx.beginPath();
    ctx.moveTo(dir * 18, -2);
    ctx.quadraticCurveTo(dir * 31, -11, dir * 34, -17);
    ctx.quadraticCurveTo(dir * 27, -2, dir * 19, 5);
    ctx.closePath();
    ctx.fillStyle = inkOnly ? '#F7F5EE' : '#FFD3B0';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK_OUTER;
    ctx.stroke();
  }

  // Chibi Head Circle (smooth rounded head)
  ctx.beginPath();
  ctx.ellipse(0, 1, 21.5, 19.5, 0, 0, Math.PI * 2);
  if (inkOnly) {
    ctx.fillStyle = '#F7F5EE';
    ctx.fill();
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = INK_OUTER;
    ctx.stroke();
  } else {
    ctx.fillStyle = '#FFE0C2';
    ctx.fill();
    ctx.save();
    ctx.clip();
    // Hard cel shadow along cheek & under hood
    ctx.fillStyle = '#E5AA84';
    ctx.beginPath();
    ctx.ellipse(12, 8, 16, 17, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFE0C2';
    ctx.beginPath();
    ctx.ellipse(-4, 0, 16, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    // Soft cel blush cheeks spaced outward from eyes/smirk
    ctx.fillStyle = 'rgba(244, 114, 114, 0.42)';
    ctx.beginPath();
    ctx.ellipse(-13, 8, 4.4, 2.7, 0, 0, Math.PI * 2);
    ctx.ellipse(15, 8, 4.1, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = INK_OUTER;
    ctx.stroke();
  }

  // Expressive Eyes & Fierce Arched Eyebrows
  for (const [ex, dir] of [[-6.5, -1], [9.5, 1]] as const) {
    if (blink) {
      ctx.strokeStyle = INK_OUTER;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(ex, 2, 3.6, 0.1, Math.PI - 0.1);
      ctx.stroke();
    } else {
      // Eye sclera & iris
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(ex, 2, 4.4, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = INK_OUTER;
      ctx.stroke();

      if (!inkOnly) {
        ctx.fillStyle = '#1E5B48';
        ctx.beginPath();
        ctx.ellipse(ex + 0.8, 2.3, 2.8, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#151018';
        ctx.beginPath();
        ctx.arc(ex + 0.9, 2.4, 1.5, 0, Math.PI * 2);
        ctx.fill();
        // Specular catchlight
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(ex - 0.6, 0.3, 1.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Thick Expressive Arched Eyebrows ("lông mày biểu cảm") lifted cleanly above eyes
    ctx.strokeStyle = '#3B1E12';
    ctx.lineWidth = 3.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (dir === -1) {
      ctx.moveTo(ex - 5, -8.8);
      ctx.quadraticCurveTo(ex + 0.5, -11, ex + 4.8, -6.0);
    } else {
      ctx.moveTo(ex - 4.5, -6.2);
      ctx.quadraticCurveTo(ex + 0.5, -11, ex + 5, -8.8);
    }
    ctx.stroke();
  }

  // Cheeky Determined Smirk + Cute Nose
  ctx.strokeStyle = INK_MED;
  ctx.lineWidth = 1.7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(2, 5.5);
  ctx.lineTo(3.2, 7.2);
  ctx.moveTo(-2.5, 11.5);
  ctx.quadraticCurveTo(3.5, 13.5, 7.5, 9.8);
  ctx.stroke();

  // Golden-chestnut Windblown Bangs
  ctx.beginPath();
  ctx.moveTo(-18, -7);
  ctx.quadraticCurveTo(-13, -18, -3, -15);
  ctx.quadraticCurveTo(-1, -7, -6, -4);
  ctx.quadraticCurveTo(-2, -13, 6, -15);
  ctx.quadraticCurveTo(10, -7, 5, -3);
  ctx.quadraticCurveTo(13, -14, 19, -7);
  ctx.quadraticCurveTo(17, -20, 0, -21);
  ctx.quadraticCurveTo(-17, -20, -18, -7);
  ctx.closePath();
  ctx.fillStyle = inkOnly ? '#F7F5EE' : '#D98632';
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();

  // Curved Pointed Forest-Ranger Hood with Gold Brooch
  ctx.beginPath();
  ctx.moveTo(-23, -1);
  ctx.bezierCurveTo(-26, -21, -8, -32, 12, -31);
  ctx.bezierCurveTo(22, -31, 31, -39, 34, -46);
  ctx.bezierCurveTo(31, -28, 25, -16, 22, -2);
  ctx.quadraticCurveTo(15, -14, 0, -15);
  ctx.quadraticCurveTo(-15, -14, -23, -1);
  ctx.closePath();
  if (inkOnly) {
    ctx.fillStyle = '#F7F5EE';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = INK_OUTER;
    ctx.stroke();
  } else {
    ctx.fillStyle = '#339D65';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#1B5E46';
    ctx.beginPath();
    ctx.moveTo(4, -34);
    ctx.lineTo(38, -48);
    ctx.lineTo(30, 4);
    ctx.lineTo(6, -12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9CF27E';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-21, -4);
    ctx.bezierCurveTo(-23, -20, -6, -29, 14, -29);
    ctx.stroke();
    ctx.restore();
    ctx.lineWidth = 3.5;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK_OUTER;
    ctx.stroke();
  }
  ctx.restore();

  // 5. Curved Recurve Bow & Drawn Glowing Arrow (right side)
  ctx.save();
  ctx.translate(15, -24);
  ctx.rotate(pose === 'attack' ? -0.14 : 0.12);

  // Bowstring (pulled taut back in attack pose)
  ctx.strokeStyle = inkOnly ? INK_MED : '#FFF5C4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(10, -24);
  ctx.lineTo(10 - pullBack, 0);
  ctx.lineTo(10, 24);
  ctx.stroke();

  // Bow limbs (curved golden-amber wood + cyan tip finials)
  ctx.strokeStyle = INK_OUTER;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(10, -25);
  ctx.bezierCurveTo(22, -16, 22, -6, 15, 0);
  ctx.bezierCurveTo(22, 6, 22, 16, 10, 25);
  ctx.stroke();

  if (!inkOnly) {
    ctx.strokeStyle = '#D68928';
    ctx.lineWidth = 3.8;
    ctx.stroke();
    ctx.strokeStyle = '#FFE37A';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(12, -22);
    ctx.bezierCurveTo(20, -14, 20, -6, 15, -1);
    ctx.stroke();
  }

  // Drawn Arrow + Glowing Cyan/Gold Tip
  const arrowTailX = 10 - pullBack;
  const arrowHeadX = arrowTailX + 34;
  ctx.strokeStyle = INK_OUTER;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(arrowTailX, 0);
  ctx.lineTo(arrowHeadX, 0);
  ctx.stroke();
  if (!inkOnly) {
    ctx.strokeStyle = '#F7CA52';
    ctx.lineWidth = 2.0;
    ctx.stroke();

    // Glowing crystalline arrowhead
    ctx.fillStyle = '#6DF3FF';
    ctx.strokeStyle = INK_OUTER;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(arrowHeadX + 10, 0);
    ctx.lineTo(arrowHeadX - 2, -5.5);
    ctx.lineTo(arrowHeadX + 1, 0);
    ctx.lineTo(arrowHeadX - 2, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (pose === 'attack') {
      // Magical sparkle burst around arrow tip
      const gl = ctx.createRadialGradient(arrowHeadX + 4, 0, 1, arrowHeadX + 4, 0, 16);
      gl.addColorStop(0, 'rgba(130, 250, 255, 0.88)');
      gl.addColorStop(0.5, 'rgba(255, 224, 102, 0.35)');
      gl.addColorStop(1, 'rgba(255, 224, 102, 0)');
      ctx.fillStyle = gl;
      ctx.beginPath();
      ctx.arc(arrowHeadX + 4, 0, 16, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Front hand gripping arrow nock / bow handle
  ctx.fillStyle = inkOnly ? '#F7F5EE' : '#FFE0C2';
  ctx.strokeStyle = INK_OUTER;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(15, 0, 4.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(arrowTailX + 2, 1, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}

interface StaticLayerCache {
  back: HTMLCanvasElement;
  front: HTMLCanvasElement;
}

const staticLayerCache: { color?: StaticLayerCache; ink?: StaticLayerCache } = {};

function renderStaticBackLayer(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  inkOnly: boolean,
): void {
  const SIZE = 900;

  // 1. Clean studio backdrop (warm parchment-mist gradient so thick dark ink & gold/cyan rims pop!)
  if (inkOnly) {
    ctx.fillStyle = '#F6F3EB';
    ctx.fillRect(0, 0, SIZE, SIZE);
  } else {
    const bg = ctx.createRadialGradient(cx - 80, 320, 60, cx, 460, 620);
    bg.addColorStop(0, '#F5F1E6');
    bg.addColorStop(0.65, '#E4DEC9');
    bg.addColorStop(1, '#CFC7B2');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, SIZE, SIZE);

    // Subtle sunlit atmospheric halo behind spire
    const halo = ctx.createRadialGradient(cx - 35, 310, 20, cx, 360, 310);
    halo.addColorStop(0, 'rgba(255, 248, 210, 0.72)');
    halo.addColorStop(0.6, 'rgba(255, 232, 168, 0.18)');
    halo.addColorStop(1, 'rgba(255, 232, 168, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, 360, 310, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Grounded organic dirt mound & cast shadow
  if (!inkOnly) {
    ctx.fillStyle = 'rgba(46, 33, 28, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx + 12, groundY + 12, 205, 42, 0.02, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(34, 22, 20, 0.36)';
    ctx.beginPath();
    ctx.ellipse(cx + 6, groundY + 4, 168, 30, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Lower Stone Keep Body — Organic Asymmetric Bell-Curve Silhouette + Protruding Stones
  const keepOuterPts: Pt[] = [
    [cx - 166, groundY - 2],
    [cx - 134, 650],
    [cx - 118, 558],
    [cx - 122, 500],
    [cx + 118, 496],
    [cx + 114, 560],
    [cx + 136, 654],
    [cx + 168, groundY - 4],
  ];

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(keepOuterPts[0][0], keepOuterPts[0][1]);
  // Sweeping S-curved left keep wall (flared mossy foot curving inward to slim waist!)
  ctx.bezierCurveTo(cx - 162, 692, cx - 122, 608, cx - 120, 494);
  ctx.quadraticCurveTo(cx, 508, cx + 118, 490);
  // Sweeping asymmetrical right keep wall
  ctx.bezierCurveTo(cx + 120, 610, cx + 158, 690, cx + 168, groundY - 2);
  ctx.quadraticCurveTo(cx, groundY + 28, keepOuterPts[0][0], keepOuterPts[0][1]);
  ctx.closePath();

  if (inkOnly) {
    ctx.fillStyle = '#F7F5EE';
    ctx.fill();
  } else {
    // Deep mortar backing behind stone blocks
    ctx.fillStyle = '#4B3E44';
    ctx.fill();
  }
  ctx.lineWidth = 5.4;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();

  // Clip interior for layered organic chipped stone blocks
  ctx.save();
  ctx.clip();

  // Row 1 (Foundation Chipped Boulders)
  drawChippedStoneBlock(
    ctx,
    [
      [cx - 150, 694],
      [cx - 64, 698],
      [cx - 68, 766],
      [cx - 154, 766],
    ],
    {
      lit: '#E8E0CF',
      mid: '#C4B8A4',
      shadow: '#827788',
      rimGold: true,
      seed: 11,
      crack: [
        [cx - 124, 712],
        [cx - 110, 728],
        [cx - 116, 744],
        [cx - 103, 756],
      ],
      inkOnly,
    },
  );
  drawChippedStoneBlock(
    ctx,
    [
      [cx - 63, 700],
      [cx + 38, 702],
      [cx + 34, 770],
      [cx - 67, 768],
    ],
    {
      lit: '#DFD6C4',
      mid: '#B6AA97',
      shadow: '#776D7E',
      seed: 17,
      crack: [
        [cx + 2, 706],
        [cx - 6, 726],
        [cx + 4, 742],
      ],
      inkOnly,
    },
  );
  drawChippedStoneBlock(
    ctx,
    [
      [cx + 39, 700],
      [cx + 150, 692],
      [cx + 156, 768],
      [cx + 35, 770],
    ],
    {
      lit: '#C9BEA9',
      mid: '#988F95',
      shadow: '#615B72',
      rimCyan: true,
      seed: 23,
      crack: [
        [cx + 95, 710],
        [cx + 104, 730],
        [cx + 94, 746],
      ],
      inkOnly,
    },
  );

  // Row 2 (Mid Lower Course)
  drawChippedStoneBlock(
    ctx,
    [
      [cx - 138, 624],
      [cx - 28, 628],
      [cx - 34, 698],
      [cx - 146, 694],
    ],
    {
      lit: '#ECE5D6',
      mid: '#C9BEA9',
      shadow: '#85798A',
      rimGold: true,
      seed: 31,
      crack: [
        [cx - 94, 636],
        [cx - 82, 654],
        [cx - 90, 672],
      ],
      inkOnly,
    },
  );
  drawChippedStoneBlock(
    ctx,
    [
      [cx - 27, 628],
      [cx + 68, 626],
      [cx + 64, 700],
      [cx - 33, 698],
    ],
    {
      lit: '#D8CEBC',
      mid: '#B0A493',
      shadow: '#73687B',
      seed: 37,
      inkOnly,
    },
  );
  drawChippedStoneBlock(
    ctx,
    [
      [cx + 69, 626],
      [cx + 138, 620],
      [cx + 148, 692],
      [cx + 65, 700],
    ],
    {
      lit: '#C3B8A6',
      mid: '#948B93',
      shadow: '#5B566E',
      rimCyan: true,
      seed: 41,
      crack: [
        [cx + 114, 646],
        [cx + 102, 665],
      ],
      inkOnly,
    },
  );

  // Row 3 (Upper Waist Course)
  drawChippedStoneBlock(
    ctx,
    [
      [cx - 128, 554],
      [cx - 50, 560],
      [cx - 56, 626],
      [cx - 136, 622],
    ],
    {
      lit: '#EBE3D3',
      mid: '#C7BCAA',
      shadow: '#827788',
      rimGold: true,
      seed: 43,
      inkOnly,
    },
  );
  drawChippedStoneBlock(
    ctx,
    [
      [cx - 49, 560],
      [cx + 48, 558],
      [cx + 44, 626],
      [cx - 55, 626],
    ],
    {
      lit: '#DAD1BF',
      mid: '#B2A797',
      shadow: '#74697D',
      seed: 47,
      crack: [
        [cx + 12, 566],
        [cx + 22, 588],
        [cx + 14, 608],
      ],
      inkOnly,
    },
  );
  drawChippedStoneBlock(
    ctx,
    [
      [cx + 49, 558],
      [cx + 126, 550],
      [cx + 136, 620],
      [cx + 45, 626],
    ],
    {
      lit: '#BEB4A5',
      mid: '#8F8791',
      shadow: '#5A556E',
      rimCyan: true,
      seed: 53,
      inkOnly,
    },
  );

  // Row 4 (Neck Stones Right Under Timber Overhang)
  drawChippedStoneBlock(
    ctx,
    [
      [cx - 124, 502],
      [cx + 6, 508],
      [cx + 2, 558],
      [cx - 127, 554],
    ],
    {
      lit: '#E3DAC8',
      mid: '#BEB3A1',
      shadow: '#7B7083',
      seed: 59,
      inkOnly,
    },
  );
  drawChippedStoneBlock(
    ctx,
    [
      [cx + 7, 508],
      [cx + 122, 498],
      [cx + 125, 550],
      [cx + 3, 558],
    ],
    {
      lit: '#BCB2A4',
      mid: '#8D8490',
      shadow: '#57526A',
      rimCyan: true,
      seed: 61,
      inkOnly,
    },
  );

  // LAYER 1 Ambient Occlusion Cast Shadow under overhanging wooden deck onto stone wall!
  if (!inkOnly) {
    ctx.fillStyle = 'rgba(31, 19, 36, 0.56)';
    ctx.beginPath();
    ctx.moveTo(cx - 135, 498);
    ctx.lineTo(cx + 135, 494);
    ctx.lineTo(cx + 135, 542);
    ctx.bezierCurveTo(cx + 65, 534, cx - 25, 548, cx - 135, 538);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore(); // end keep clip

  // Re-stroke thick bold outer ink around tower keep
  ctx.beginPath();
  ctx.moveTo(keepOuterPts[0][0], keepOuterPts[0][1]);
  ctx.bezierCurveTo(cx - 162, 692, cx - 122, 608, cx - 120, 494);
  ctx.quadraticCurveTo(cx, 508, cx + 118, 490);
  ctx.bezierCurveTo(cx + 120, 610, cx + 158, 690, cx + 168, groundY - 2);
  ctx.quadraticCurveTo(cx, groundY + 28, keepOuterPts[0][0], keepOuterPts[0][1]);
  ctx.closePath();
  ctx.lineWidth = 5.4;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();
  ctx.restore();

  // Protruding hand-chiseled corner stones breaking the straight silhouette
  drawChippedStoneBlock(
    ctx,
    [
      [cx - 148, 646],
      [cx - 116, 648],
      [cx - 118, 686],
      [cx - 154, 682],
    ],
    { lit: '#ECE4D3', mid: '#C5B9A4', shadow: '#807586', rimGold: true, seed: 83, crack: [[cx - 140, 656], [cx - 130, 670]], inkOnly },
  );
  drawChippedStoneBlock(
    ctx,
    [
      [cx + 114, 576],
      [cx + 144, 572],
      [cx + 148, 616],
      [cx + 116, 620],
    ],
    { lit: '#C1B7A7', mid: '#928993', shadow: '#58536B', rimCyan: true, seed: 89, inkOnly },
  );

  // 4. Asymmetric Crooked Arched Timber Doorway (offset slightly left at cx - 28)
  const doorX = cx - 28;
  const doorY = groundY + 8;
  ctx.save();
  // Stone arch voussoirs framing doorway
  const archLeft: Pt[] = [
    [doorX - 46, doorY - 2],
    [doorX - 42, doorY - 68],
    [doorX - 24, doorY - 62],
    [doorX - 28, doorY - 2],
  ];
  const archTop: Pt[] = [
    [doorX - 42, doorY - 68],
    [doorX - 8, doorY - 104],
    [doorX + 34, doorY - 82],
    [doorX + 18, doorY - 62],
    [doorX - 24, doorY - 62],
  ];
  const archRight: Pt[] = [
    [doorX + 20, doorY - 62],
    [doorX + 38, doorY - 76],
    [doorX + 46, doorY - 2],
    [doorX + 26, doorY - 2],
  ];
  drawChippedStoneBlock(ctx, archLeft, { lit: '#EDE5D5', mid: '#C8BDAA', shadow: '#7D7284', rimGold: true, seed: 71, inkOnly });
  drawChippedStoneBlock(ctx, archTop, { lit: '#E5DCCB', mid: '#BEB3A1', shadow: '#726779', rimGold: true, seed: 73, crack: [[doorX - 4, doorY - 98], [doorX - 2, doorY - 80]], inkOnly });
  drawChippedStoneBlock(ctx, archRight, { lit: '#C5BAAE', mid: '#948B94', shadow: '#5B566E', rimCyan: true, seed: 79, inkOnly });

  // Curved Heavy Oak Door Planks
  ctx.beginPath();
  ctx.moveTo(doorX - 28, doorY - 2);
  ctx.lineTo(doorX - 25, doorY - 58);
  ctx.bezierCurveTo(doorX - 18, doorY - 84, doorX + 18, doorY - 84, doorX + 26, doorY - 58);
  ctx.lineTo(doorX + 28, doorY - 2);
  ctx.quadraticCurveTo(doorX, doorY + 4, doorX - 28, doorY - 2);
  ctx.closePath();

  if (inkOnly) {
    ctx.fillStyle = '#F7F5EE';
    ctx.fill();
  } else {
    ctx.fillStyle = '#7D4728';
    ctx.fill();
    ctx.save();
    ctx.clip();
    // Cel shadow under arch top & right side
    ctx.fillStyle = '#4A2618';
    ctx.fillRect(doorX - 32, doorY - 92, 68, 22);
    ctx.fillRect(doorX + 6, doorY - 80, 26, 86);
    // Vertical plank gaps & organic wood grain
    for (const px of [doorX - 10, doorX + 9]) {
      ctx.strokeStyle = INK_MED;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(px, doorY - 82);
      ctx.quadraticCurveTo(px + 1.5, doorY - 40, px - 0.5, doorY);
      ctx.stroke();
    }
    drawWoodGrain(ctx, doorX - 25, doorY - 72, 16, 68, true, 9);
    drawWoodGrain(ctx, doorX - 9, doorY - 76, 17, 72, true, 15);
    drawWoodGrain(ctx, doorX + 9, doorY - 72, 16, 68, true, 21);

    // Wrought-iron hinge straps + brass ring handle
    ctx.fillStyle = '#333645';
    ctx.strokeStyle = INK_OUTER;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(doorX - 26, doorY - 50, 24, 8, 3);
    ctx.roundRect(doorX - 26, doorY - 22, 22, 8, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F4C144';
    ctx.beginPath();
    ctx.arc(doorX + 14, doorY - 34, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.lineWidth = 3.4;
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();
  ctx.restore();

  // 5. Lush Creeping Moss & Wild Grass Tufts Clinging to Foot of Tower
  drawMossCluster(ctx, cx - 120, groundY - 4, 1.35, 1.25, 3, inkOnly);
  drawMossCluster(ctx, cx - 86, groundY - 36, 0.72, 0.68, 7, inkOnly);
  drawMossCluster(ctx, cx + 108, groundY - 8, 1.25, 1.15, 11, inkOnly);
  drawMossCluster(ctx, cx + 48, groundY - 28, 0.65, 0.58, 14, inkOnly);

  // Curved grass tufts around stone foot
  if (!inkOnly) {
    for (const [gx, gy, dir] of [
      [cx - 156, groundY + 4, -1],
      [cx - 64, groundY + 11, -1],
      [cx + 68, groundY + 10, 1],
      [cx + 152, groundY + 3, 1],
    ] as const) {
      ctx.save();
      ctx.fillStyle = '#62AF3F';
      ctx.strokeStyle = INK_OUTER;
      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(gx - 10, gy);
      ctx.quadraticCurveTo(gx - 16 + dir * 3, gy - 18, gx - 5 + dir * 5, gy - 22);
      ctx.quadraticCurveTo(gx - 2, gy - 10, gx + 1, gy - 6);
      ctx.quadraticCurveTo(gx + 6, gy - 24, gx + 14 + dir * 4, gy - 20);
      ctx.quadraticCurveTo(gx + 11, gy - 8, gx + 10, gy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // 6. Protruding Asymmetric Corbelled Timber Watch-Deck & Parapet (y = 408..518)
  ctx.save();
  // Carved timber corbel brackets underneath deck
  for (const [bx, tilt] of [
    [cx - 102, -0.06],
    [cx - 32, -0.02],
    [cx + 38, 0.03],
    [cx + 98, 0.08],
  ] as const) {
    ctx.save();
    ctx.translate(bx, 496);
    ctx.rotate(tilt);
    ctx.beginPath();
    ctx.moveTo(-11, -16);
    ctx.lineTo(12, -16);
    ctx.bezierCurveTo(10, 4, 2, 16, -6, 26);
    ctx.lineTo(-11, 22);
    ctx.closePath();
    ctx.fillStyle = inkOnly ? '#F7F5EE' : '#7D4728';
    ctx.fill();
    if (!inkOnly) {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#4B2719';
      ctx.fillRect(0, -16, 14, 46);
      ctx.restore();
    }
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = INK_OUTER;
    ctx.stroke();
    ctx.restore();
  }

  // Main Curved Timber Deck Collar
  ctx.beginPath();
  ctx.moveTo(cx - 144, 466);
  ctx.quadraticCurveTo(cx, 480, cx + 144, 462);
  ctx.bezierCurveTo(cx + 140, 486, cx + 132, 502, cx + 126, 506);
  ctx.quadraticCurveTo(cx, 518, cx - 128, 508);
  ctx.bezierCurveTo(cx - 138, 496, cx - 142, 482, cx - 144, 466);
  ctx.closePath();

  if (inkOnly) {
    ctx.fillStyle = '#F7F5EE';
    ctx.fill();
  } else {
    ctx.fillStyle = '#A86434';
    ctx.fill();
    ctx.save();
    ctx.clip();
    // Hard cel shadow along right & underside
    ctx.fillStyle = '#6B381F';
    ctx.beginPath();
    ctx.moveTo(cx + 8, 460);
    ctx.lineTo(cx + 150, 456);
    ctx.lineTo(cx + 150, 524);
    ctx.lineTo(cx - 148, 524);
    ctx.lineTo(cx - 148, 496);
    ctx.quadraticCurveTo(cx - 10, 504, cx + 18, 482);
    ctx.closePath();
    ctx.fill();

    // Horizontal curved plank seams & wood grain
    ctx.strokeStyle = INK_MED;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(cx - 144, 487);
    ctx.quadraticCurveTo(cx, 499, cx + 142, 483);
    ctx.stroke();
    drawWoodGrain(ctx, cx - 130, 468, 120, 20, false, 4);
    drawWoodGrain(ctx, cx + 4, 466, 126, 20, false, 12);

    // Sunlit gold rim along top-left plank lip
    ctx.strokeStyle = '#FFE88A';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx - 140, 469);
    ctx.quadraticCurveTo(cx - 40, 477, cx + 30, 474);
    ctx.stroke();
    ctx.restore();
  }
  ctx.lineWidth = 4.6;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();

  // Glowing Cyan Rune Medallion set in center-right collar
  ctx.save();
  ctx.translate(cx + 38, 488);
  if (!inkOnly) {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
    glow.addColorStop(0, 'rgba(95, 240, 255, 0.78)');
    glow.addColorStop(0.55, 'rgba(95, 240, 255, 0.22)');
    glow.addColorStop(1, 'rgba(95, 240, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ornate gilded bezel
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 15, -0.05, 0, Math.PI * 2);
  ctx.fillStyle = inkOnly ? '#F7F5EE' : '#DDA232';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();
  // Inner glowing cyan gem
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(10, 0);
  ctx.lineTo(0, 10);
  ctx.lineTo(-10, 0);
  ctx.closePath();
  ctx.fillStyle = inkOnly ? '#F7F5EE' : '#5BE8FF';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK_MED;
  ctx.stroke();
  if (!inkOnly) {
    ctx.fillStyle = '#EFFFFF';
    ctx.beginPath();
    ctx.arc(-3, -3, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();

  // 7. Upper Open-Air Watch Balcony: Timber Back Wall & Oak Pillars (y = 295..474)
  ctx.save();
  // Warm shadowed timber-stone interior backdrop so Chibi hero contour & cape pop clearly
  ctx.beginPath();
  ctx.moveTo(cx - 110, 308);
  ctx.lineTo(cx + 110, 302);
  ctx.lineTo(cx + 116, 466);
  ctx.quadraticCurveTo(cx, 476, cx - 116, 466);
  ctx.closePath();
  ctx.fillStyle = inkOnly ? '#ECE9DF' : '#563B3D';
  ctx.fill();

  // Curved Oak Corner Pillars framing left & right of balcony
  for (const [px, lean, isLeft] of [
    [cx - 104, -0.05, true],
    [cx + 104, 0.05, false],
  ] as const) {
    ctx.save();
    ctx.translate(px, 468);
    ctx.rotate(lean);
    ctx.beginPath();
    ctx.moveTo(-14, 2);
    ctx.bezierCurveTo(-15, -48, -12, -104, -15, -154);
    ctx.lineTo(14, -154);
    ctx.bezierCurveTo(11, -104, 15, -48, 14, 2);
    ctx.closePath();
    ctx.fillStyle = inkOnly ? '#F7F5EE' : isLeft ? '#9C5C31' : '#733D22';
    ctx.fill();
    if (!inkOnly) {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#4E281B';
      ctx.fillRect(1, -158, 16, 164);
      // Top shadow cast by overhanging curved roof eaves!
      ctx.fillStyle = 'rgba(22, 12, 30, 0.68)';
      ctx.fillRect(-18, -158, 36, 40);
      drawWoodGrain(ctx, -12, -135, 24, 126, true, isLeft ? 5 : 19);
      if (isLeft) {
        ctx.strokeStyle = '#FFE47E';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-11, -110);
        ctx.lineTo(-11, -10);
        ctx.stroke();
      } else {
        ctx.strokeStyle = 'rgba(104, 238, 255, 0.72)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(11, -110);
        ctx.lineTo(11, -10);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK_OUTER;
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function renderStaticFrontLayer(
  ctx: CanvasRenderingContext2D,
  cx: number,
  inkOnly: boolean,
): void {
  // Front Curved Wooden Parapet Rail with low center opening so Hero's belt, boots & cape remain visible!
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - 134, 434);
  ctx.quadraticCurveTo(cx - 102, 436, cx - 84, 452);
  ctx.quadraticCurveTo(cx, 462, cx + 84, 450);
  ctx.quadraticCurveTo(cx + 104, 434, cx + 134, 430);
  ctx.bezierCurveTo(cx + 138, 448, cx + 138, 464, cx + 136, 468);
  ctx.quadraticCurveTo(cx, 480, cx - 138, 470);
  ctx.bezierCurveTo(cx - 140, 456, cx - 138, 442, cx - 134, 434);
  ctx.closePath();

  if (inkOnly) {
    ctx.fillStyle = '#F7F5EE';
    ctx.fill();
  } else {
    ctx.fillStyle = '#B8723E';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#733D22';
    ctx.fillRect(cx + 12, 424, 134, 58);
    drawWoodGrain(ctx, cx - 132, 444, 264, 30, false, 29);
    // Warm sunlit top rail rim highlight
    ctx.strokeStyle = '#FFF0A6';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx - 130, 437);
    ctx.quadraticCurveTo(cx - 100, 439, cx - 84, 454);
    ctx.stroke();
    ctx.restore();
  }
  ctx.lineWidth = 4.2;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();

  // Brass studs along parapet
  if (!inkOnly) {
    for (const [sx, sy] of [
      [cx - 114, 456],
      [cx - 58, 464],
      [cx + 58, 463],
      [cx + 114, 454],
    ] as const) {
      ctx.fillStyle = '#F6C648';
      ctx.strokeStyle = INK_MED;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(sx, sy, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();

  // 8. Dramatic Swept Curved Pointed Roof ("Mái cong đầu nhọn" + Under-eave Shadows + Layered Shingles)
  const apexX = cx + 28; // playful swept Kingdom Rush hook peak!
  const apexY = 82;
  const leftEaveX = cx - 208;
  const leftEaveY = 326;
  const rightEaveX = cx + 206;
  const rightEaveY = 310;

  // Under-eave deep shadow soffit + carved wooden rafter tips (Layer 1 Ambient Occlusion)
  if (!inkOnly) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(leftEaveX + 12, leftEaveY - 4);
    ctx.quadraticCurveTo(cx, 282, rightEaveX - 12, rightEaveY - 4);
    ctx.quadraticCurveTo(cx, 344, leftEaveX + 12, leftEaveY - 4);
    ctx.closePath();
    ctx.fillStyle = '#211326';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK_OUTER;
    ctx.stroke();

    // Crooked carved oak rafter ends peeking under shadow soffit
    for (const [rx, ry, ang] of [
      [cx - 134, 326, -0.18],
      [cx - 54, 320, -0.06],
      [cx + 54, 318, 0.06],
      [cx + 134, 316, 0.18],
    ] as const) {
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(ang);
      ctx.fillStyle = '#6A3820';
      ctx.strokeStyle = INK_OUTER;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(-7, -6, 14, 15, 3);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // Main Roof Curved Silhouette + Clip for Shingles
  const traceRoofSilhouette = () => {
    ctx.beginPath();
    ctx.moveTo(apexX, apexY);
    // Sweeping S-curved left witch-spire down to upturned left eave curl
    ctx.bezierCurveTo(cx - 2, 168, cx - 102, 266, leftEaveX, leftEaveY);
    ctx.quadraticCurveTo(cx - 184, 344, leftEaveX + 30, leftEaveY - 10);
    // Arched front eaves lip
    ctx.quadraticCurveTo(cx, 282, rightEaveX - 28, rightEaveY - 8);
    ctx.quadraticCurveTo(cx + 186, 328, rightEaveX, rightEaveY);
    // Sweeping right concave curve back up to curved hooked pinnacle
    ctx.bezierCurveTo(cx + 116, 250, cx + 62, 170, apexX, apexY);
    ctx.closePath();
  };

  ctx.save();
  traceRoofSilhouette();

  if (inkOnly) {
    ctx.fillStyle = '#F7F5EE';
    ctx.fill();
  } else {
    ctx.fillStyle = '#243C66';
    ctx.fill();
  }

  ctx.save();
  ctx.clip();
  drawCurvedRoofShingles(ctx, apexX, apexY, leftEaveX, leftEaveY, rightEaveX, rightEaveY, inkOnly);

  // Broad 3-Layer Cel Rim highlights along swept roof ridges & upturned eaves
  if (!inkOnly) {
    // Warm Golden Sun Rim along left curved spire ridge
    ctx.strokeStyle = 'rgba(255, 241, 160, 0.94)';
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(apexX - 5, apexY + 14);
    ctx.bezierCurveTo(cx - 2, 168, cx - 100, 264, leftEaveX + 10, leftEaveY - 5);
    ctx.stroke();

    // Cool Cyan Sky Bounce Rim along right shaded roof curve
    ctx.strokeStyle = 'rgba(110, 238, 255, 0.88)';
    ctx.lineWidth = 4.0;
    ctx.beginPath();
    ctx.moveTo(apexX + 5, apexY + 26);
    ctx.bezierCurveTo(cx + 62, 174, cx + 118, 252, rightEaveX - 8, rightEaveY - 4);
    ctx.stroke();
  }
  ctx.restore();

  // Re-trace & stroke Thick Bold Outer Silhouette Ink around entire swept roof
  traceRoofSilhouette();
  ctx.lineWidth = 5.4;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();
  ctx.restore();

  // Ornate Curved Gilded Spire Tip ("đầu nhọn" + Glowing Cyan Gem)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(apexX - 11, apexY + 24);
  ctx.quadraticCurveTo(apexX - 2, apexY - 12, apexX + 14, apexY - 26);
  ctx.quadraticCurveTo(apexX + 14, apexY - 6, apexX + 13, apexY + 22);
  ctx.closePath();
  ctx.fillStyle = inkOnly ? '#F7F5EE' : '#F3BA39';
  ctx.fill();
  ctx.lineWidth = 3.8;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();

  // Small cyan crystal perched at hooked roof finial
  ctx.beginPath();
  ctx.arc(apexX + 9, apexY - 14, 7.5, 0, Math.PI * 2);
  ctx.fillStyle = inkOnly ? '#F7F5EE' : '#58EAFF';
  ctx.fill();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = INK_OUTER;
  ctx.stroke();
  if (!inkOnly) {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(apexX + 6.5, apexY - 16.5, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function getOrCreateStaticLayerCache(cx: number, groundY: number, inkOnly: boolean): StaticLayerCache | null {
  if (typeof document === 'undefined') return null;
  const key = inkOnly ? 'ink' : 'color';
  const existing = staticLayerCache[key];
  if (existing) return existing;

  const SIZE = 900;
  const back = document.createElement('canvas');
  back.width = SIZE;
  back.height = SIZE;
  const backCtx = back.getContext('2d');
  if (backCtx) renderStaticBackLayer(backCtx, cx, groundY, inkOnly);

  const front = document.createElement('canvas');
  front.width = SIZE;
  front.height = SIZE;
  const frontCtx = front.getContext('2d');
  if (frontCtx) renderStaticFrontLayer(frontCtx, cx, inkOnly);

  const created = { back, front };
  staticLayerCache[key] = created;
  return created;
}

export function renderCelShadedTowerDemo(
  canvas: HTMLCanvasElement,
  options: CelTowerRenderOptions = { pose: 'attack', timeSec: 0, inkOnly: false },
): void {
  const SIZE = 900;
  if (canvas.width !== SIZE || canvas.height !== SIZE) {
    canvas.width = SIZE;
    canvas.height = SIZE;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const t = options.timeSec ?? 0;
  const inkOnly = Boolean(options.inkOnly);
  const cx = 450;
  const groundY = 768;

  ctx.clearRect(0, 0, SIZE, SIZE);

  const cached = getOrCreateStaticLayerCache(cx, groundY, inkOnly);
  if (cached) {
    ctx.drawImage(cached.back, 0, 0);
  } else {
    renderStaticBackLayer(ctx, cx, groundY, inkOnly);
  }

  // Animated middle layer: fluttering heraldic banner + expressive Chibi Archer hero
  drawCreasedBanner(ctx, cx - 86, 486, t, inkOnly);
  drawChibiArcherHero(ctx, cx + 10, 466, options.pose, t, inkOnly);

  if (cached) {
    ctx.drawImage(cached.front, 0, 0);
  } else {
    renderStaticFrontLayer(ctx, cx, inkOnly);
  }

  // Floating subtle sunlit dust/magic motes around tower crown
  if (!inkOnly) {
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const ang = t * 0.9 + i * 1.05;
      const mx = cx + Math.cos(ang) * (165 + (i % 2) * 35);
      const my = 275 + Math.sin(ang * 1.3) * 115;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 232, 118, 0.85)' : 'rgba(110, 240, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(mx, my, 3.2 + Math.sin(t * 4 + i) * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
