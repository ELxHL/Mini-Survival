/**
 * Modern Casual 2D Stylized / Cartoon Vector Hero Art Engine (256×256).
 * Inspired by modern Gold Tower Defense / Kingdom Rush heroic chibi silhouettes:
 *   - `knight` (Kỵ Sĩ Ánh Dương): Radiant golden-steel paladin, curved pauldrons, crest plume, glowing sword & shield
 *   - `ranger` (Xạ Thủ Rừng Xanh): Forest emerald archer, sweeping scarf, quiver, golden recurve bow, arrow volley
 *   - `frost_mage` (Pháp Sư Hàn Băng): Glacial archmage, crystal halo, ornate fur mantle, curved frost staff, blizzard orb
 *
 * Frame counts match `HERO_FRAME_COUNTS`: idle 10, walk 15, attack 30, die 5.
 */

import type { HeroAnimState, HeroId } from './heroSystem';
import {
  INK,
  VECTOR_SIZE,
  applyHitFlash,
  drawCartoonEye,
  drawGlow,
  drawSmoothCrystal,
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

function drawHeroBrow(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, w = 4.2, col = INK) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.restore();
}

/** Helper: brushed steel linear gradient avoiding harsh pure-white plastic blocks */
function steelGrad(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  dim = false,
): CanvasGradient {
  return linGrad(ctx, x0, y0, x1, y1, dim
    ? [
        [0, '#8FA2BD'],
        [0.45, '#5E728E'],
        [1, '#2B374C'],
      ]
    : [
        [0, '#CEDAE8'],
        [0.24, '#9DB1C9'],
        [0.64, '#607491'],
        [1, '#2C394E'],
      ]);
}

/** Helper: burnished antique royal brass/gold gradient */
function brassGrad(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  dim = false,
): CanvasGradient {
  return linGrad(ctx, x0, y0, x1, y1, dim
    ? [
        [0, '#DFB456'],
        [0.52, '#99651E'],
        [1, '#52300C'],
      ]
    : [
        [0, '#F5DFA0'],
        [0.28, '#D79F38'],
        [0.68, '#9A631A'],
        [1, '#56310B'],
      ]);
}

/** Helper: textured chainmail stipple rows clipped to current region */
function drawChainmailPattern(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  ctx.save();
  ctx.fillStyle = '#3B485E';
  ctx.fillRect(x, y, w, h);
  const stepX = 5.5;
  const stepY = 4.5;
  for (let row = 0; row * stepY <= h; row++) {
    const yy = y + row * stepY;
    const off = (row % 2) * (stepX * 0.5);
    for (let col = -1; col * stepX <= w + stepX; col++) {
      const xx = x + col * stepX + off;
      ctx.strokeStyle = 'rgba(20, 26, 38, 0.72)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(xx, yy, 2.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(182, 200, 224, 0.45)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(xx - 0.5, yy - 0.5, 1.8, Math.PI * 0.95, Math.PI * 1.75);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawHeroKnight(ctx: CanvasRenderingContext2D, state: HeroAnimState, f: number) {
  const isWalk = state === 'walk';
  const isAtk = state === 'attack';
  const isDie = state === 'die';
  const idleT = (f / 10) * Math.PI * 2;
  const walkT = (f / 15) * Math.PI * 2;
  const atkP = isAtk ? f / 29 : 0;

  const bob = isWalk
    ? Math.abs(Math.sin(walkT)) * -8
    : isAtk
      ? Math.sin(atkP * Math.PI) * -6
      : Math.sin(idleT) * 2.4;
  const sway = isWalk ? Math.sin(walkT) * 1.05 : Math.sin(idleT) * 0.6;
  const lean = isAtk
    ? atkP < 0.32
      ? -0.12 * (atkP / 0.32)
      : atkP < 0.62
        ? -0.12 + ((atkP - 0.32) / 0.3) * 0.27
        : 0.15 * (1 - (atkP - 0.62) / 0.38)
    : isWalk
      ? 0.06
      : 0.02;

  const stride = isWalk ? Math.sin(walkT) * 14 : 0;
  const footLiftL = isWalk ? Math.max(0, -Math.cos(walkT)) * 6 : 0;
  const footLiftR = isWalk ? Math.max(0, Math.cos(walkT)) * 6 : 0;

  // Sword arm angle & tapered bastard sword rotation (3/4 heroic guard -> sweeping forward-right cleave)
  const armAng = isAtk
    ? atkP < 0.28
      ? -0.56 - (atkP / 0.28) * 1.68
      : atkP < 0.56
        ? -2.24 + ((atkP - 0.28) / 0.28) * 3.16
        : 0.92 - ((atkP - 0.56) / 0.44) * 1.48
    : -0.56 + Math.sin(idleT) * 0.04;

  const swordRelAng = isAtk
    ? atkP < 0.28
      ? 0.45
      : atkP < 0.56
        ? 0.85
        : 1.15
    : 1.14 + Math.sin(idleT) * 0.025;

  const dieAlpha = isDie ? Math.max(0.28, 1 - f * 0.16) : 1;
  ctx.save();
  ctx.globalAlpha = dieAlpha;

  // Subtle warm bronze-gold hero ring under grounded boots (never over-bright neon glow)
  if (!isDie) {
    drawGlow(ctx, 130, 224, 68, 'rgba(222, 168, 72, 0.2)', 'rgba(222, 168, 72, 0)');
    ctx.save();
    ctx.strokeStyle = 'rgba(232, 184, 88, 0.42)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(130, 224, 56, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Grounded charcoal cast shadow anchoring boots solidly
  ctx.fillStyle = 'rgba(20, 14, 18, 0.46)';
  ctx.beginPath();
  ctx.ellipse(132, 225, isDie ? 76 : 56, 13.5, 0.02, 0, Math.PI * 2);
  ctx.fill();
  drawSoftShadow(ctx, 129, 223, isDie ? 64 : 44, 11, 0.26);

  ctx.translate(128, isDie ? 204 : 196 + bob);
  if (isDie) {
    ctx.rotate(Math.min(Math.PI * 0.46, f * 0.4));
    ctx.translate(0, -16);
  }

  // ── 1. Rich Velvet Royal Crimson Cape streaming backward-LEFT ──
  const capeWhip = sway * 10 + (isWalk ? 14 : 0) + (isAtk ? 14 : 0);
  const traceBackCape = () => {
    ctx.beginPath();
    ctx.moveTo(-12, -80);
    ctx.bezierCurveTo(-48, -62, -78 - capeWhip * 0.5, -24, -94 - capeWhip * 0.62, 10);
    ctx.quadraticCurveTo(-70 - capeWhip * 0.34, 24, -44 - capeWhip * 0.14, 13);
    ctx.quadraticCurveTo(-22, 24, -2, 12);
    ctx.quadraticCurveTo(10, 2, 8, -28);
    ctx.quadraticCurveTo(8, -56, 2, -78);
    ctx.closePath();
  };
  traceBackCape();
  ctx.fillStyle = linGrad(ctx, -90, -76, 10, 22, [
    [0, '#A82632'],
    [0.52, '#7D1924'],
    [1, '#430B14'],
  ]);
  ctx.fill();
  ctx.save();
  traceBackCape();
  ctx.clip();
  // Deep oxblood shaded underside fold
  ctx.fillStyle = '#3C0811';
  ctx.beginPath();
  ctx.moveTo(-104 - capeWhip * 0.7, -2);
  ctx.quadraticCurveTo(-40, -9, 14, -22);
  ctx.lineTo(14, 34);
  ctx.lineTo(-104 - capeWhip * 0.7, 34);
  ctx.closePath();
  ctx.fill();
  // Matte terracotta-crimson sunlit fold crest (natural velvet sheen, not neon red)
  ctx.fillStyle = '#C73F42';
  ctx.beginPath();
  ctx.moveTo(-14, -80);
  ctx.bezierCurveTo(-46, -56, -72 - capeWhip * 0.44, -24, -82 - capeWhip * 0.54, 1);
  ctx.lineTo(-56 - capeWhip * 0.3, 4);
  ctx.quadraticCurveTo(-36, -32, -8, -74);
  ctx.closePath();
  ctx.fill();
  // Deep velvet drape creases
  ctx.strokeStyle = 'rgba(34, 6, 12, 0.62)';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-28, -52);
  ctx.quadraticCurveTo(-48 - capeWhip * 0.24, -14, -60 - capeWhip * 0.34, 16);
  ctx.moveTo(-14, -46);
  ctx.quadraticCurveTo(-24 - capeWhip * 0.12, -10, -26, 16);
  ctx.stroke();
  // Woven antique-gold royal hem trim
  ctx.strokeStyle = '#CFA044';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(-90 - capeWhip * 0.58, 4);
  ctx.quadraticCurveTo(-65 - capeWhip * 0.32, 18, -43 - capeWhip * 0.12, 8);
  ctx.quadraticCurveTo(-22, 18, -2, 8);
  ctx.stroke();
  ctx.restore();
  traceBackCape();
  ctx.lineWidth = 4.2;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // ── 1b. Leather Baldric & Sheathed Scabbard tip peeking behind hip ──
  ctx.save();
  ctx.translate(-22, -4);
  ctx.rotate(0.55);
  fillStrokeRRect(ctx, -4, -6, 9, 34, 3, '#4A2817', INK, 3);
  fillStrokeRRect(ctx, -4.5, 22, 10, 8, 2.5, brassGrad(ctx, -4, 22, 5, 30, true), INK, 2.2);
  ctx.restore();

  // ── 2. Athletic Staggered 3/4 Greaves, Poleyn Knee Guards & Sabatons ──
  const drawLeg = (hipX: number, footX: number, liftY: number, isFront: boolean) => {
    const legTopY = -18;
    const bootY = 18 - liftY;
    // Upper thigh cuisse & chainmail back peek
    fillStrokePoly(
      ctx,
      [
        [hipX - 9, legTopY - 2],
        [hipX + 10, legTopY - 2],
        [footX + 9, -5 - liftY * 0.4],
        [footX - 9, -5 - liftY * 0.4],
      ],
      steelGrad(ctx, hipX - 9, legTopY, hipX + 10, -5, !isFront),
      INK,
      3.4,
    );

    // Fluted shin greave tapering toward ankle
    const traceGreave = () => {
      ctx.beginPath();
      ctx.moveTo(footX - 8.5, -5 - liftY * 0.45);
      ctx.lineTo(footX + 9.5, -5 - liftY * 0.45);
      ctx.quadraticCurveTo(footX + 10.5, (bootY - 5) * 0.5, footX + 8.5, bootY);
      ctx.lineTo(footX - 8.5, bootY);
      ctx.quadraticCurveTo(footX - 10.5, (bootY - 5) * 0.5, footX - 8.5, -5 - liftY * 0.45);
      ctx.closePath();
    };
    traceGreave();
    ctx.fillStyle = steelGrad(ctx, footX - 9, -4, footX + 10, bootY, !isFront);
    ctx.fill();
    ctx.save();
    traceGreave();
    ctx.clip();
    // Subtle brushed steel bevel ridge down shin center-left (NO harsh white rect!)
    ctx.strokeStyle = isFront ? 'rgba(228, 238, 248, 0.72)' : 'rgba(176, 194, 218, 0.45)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(footX - 3, -4 - liftY * 0.45);
    ctx.lineTo(footX - 3, bootY - 1);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(28, 38, 56, 0.52)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(footX + 4, -4 - liftY * 0.45);
    ctx.lineTo(footX + 4, bootY - 1);
    ctx.stroke();
    ctx.restore();
    traceGreave();
    ctx.lineWidth = 3.8;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Articulated pointed Sabaton Boot facing RIGHT (+x)
    const toeReach = isFront ? 23 : 19;
    const traceBoot = () => {
      ctx.beginPath();
      ctx.moveTo(footX - 10, bootY - 5);
      ctx.lineTo(footX + 9, bootY - 5);
      ctx.quadraticCurveTo(footX + toeReach, bootY + 1, footX + toeReach + 2, bootY + 10.5);
      ctx.lineTo(footX - 10, bootY + 10.5);
      ctx.quadraticCurveTo(footX - 12, bootY + 4, footX - 10, bootY - 5);
      ctx.closePath();
    };
    traceBoot();
    ctx.fillStyle = steelGrad(ctx, footX - 10, bootY - 5, footX + toeReach, bootY + 11, !isFront);
    ctx.fill();
    ctx.save();
    traceBoot();
    ctx.clip();
    // Articulated lamellar toe plate ridges + leather sole
    ctx.strokeStyle = 'rgba(28, 38, 56, 0.55)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(footX + 4, bootY - 3);
    ctx.lineTo(footX + 8, bootY + 7);
    ctx.moveTo(footX + 10, bootY - 1);
    ctx.lineTo(footX + 14, bootY + 7);
    ctx.stroke();
    ctx.strokeStyle = isFront ? 'rgba(228, 238, 248, 0.65)' : 'rgba(176, 194, 218, 0.4)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(footX - 7, bootY - 3.5);
    ctx.quadraticCurveTo(footX + 8, bootY - 3, footX + toeReach - 3, bootY + 4);
    ctx.stroke();
    ctx.fillStyle = '#2B1B15';
    ctx.fillRect(footX - 14, bootY + 7.5, 44, 5);
    ctx.restore();
    traceBoot();
    ctx.lineWidth = 3.9;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Antique brass ankle trim & sculpted poleyn knee-cop
    ctx.strokeStyle = isFront ? '#D19B38' : '#966A22';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(footX - 9, bootY - 1);
    ctx.lineTo(footX + 10, bootY - 1);
    ctx.stroke();
    fillStrokePoly(
      ctx,
      [
        [footX - 6, -5 - liftY * 0.48],
        [footX + 3, -11.5 - liftY * 0.48],
        [footX + 11.5, -4 - liftY * 0.48],
        [footX + 8.5, 4.5 - liftY * 0.48],
        [footX + 1.5, 6.5 - liftY * 0.48],
        [footX - 5, 3.5 - liftY * 0.48],
      ],
      brassGrad(ctx, footX - 6, -11, footX + 11, 7, !isFront),
      INK,
      2.8,
    );
  };
  // Back planted leg (stepped forward-right, darker) + near grounded leg (stepped back-left)
  drawLeg(7, 20 + stride * 0.72, footLiftR, false);
  drawLeg(-9, -18 - stride * 0.72, footLiftL, true);

  // Lean upper torso dynamically forward-right into guard & cleave
  ctx.save();
  ctx.translate(2, -18);
  ctx.rotate(lean + 0.06 + (isAtk ? 0.08 : 0));
  ctx.translate(-2, 18);

  // ── 3. Far-Right Sword Arm & Tapered Templar Bastard Sword ──
  ctx.save();
  ctx.translate(23, -64);
  ctx.rotate(armAng);

  // Chainmail sleeve under steel vambrace
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-7, -5);
  ctx.lineTo(9, -5);
  ctx.lineTo(9, 15);
  ctx.lineTo(-7, 15);
  ctx.closePath();
  ctx.clip();
  drawChainmailPattern(ctx, -8, -6, 18, 22);
  ctx.restore();

  // Articulated steel rerebrace & vambrace
  fillStrokeRRect(ctx, -6.5, 4, 15.5, 22, 6, steelGrad(ctx, -6, 4, 9, 26, true), INK, 3.4);
  fillStrokeRRect(ctx, -7.5, 9, 17.5, 5.5, 2.5, brassGrad(ctx, -7, 9, 10, 14, true), INK, 2.1);

  // Gauntlet & greatsword pivot
  ctx.save();
  ctx.translate(2.5, 24);
  ctx.rotate(swordRelAng);

  // Sweeping tapered forged-amber & silver crescent cleave (razor-pointed crescent horns inside 256px bounds!)
  if (isAtk && atkP >= 0.3 && atkP <= 0.68) {
    const slashAlpha = Math.sin(((atkP - 0.3) / 0.38) * Math.PI);
    ctx.save();
    ctx.globalAlpha *= slashAlpha;
    drawGlow(ctx, 12, -52, 54, 'rgba(242, 186, 76, 0.56)');
    // Offset outer/inner quadratic crescent tapering smoothly to sharp points at both ends
    ctx.beginPath();
    ctx.moveTo(-26, -98);
    ctx.bezierCurveTo(28, -96, 72, -56, 60, -2);
    ctx.bezierCurveTo(56, -46, 20, -78, -26, -98);
    ctx.closePath();
    ctx.fillStyle = linGrad(ctx, -18, -96, 62, -6, [
      [0, 'rgba(242, 184, 72, 0.2)'],
      [0.45, 'rgba(245, 204, 108, 0.92)'],
      [1, 'rgba(255, 248, 214, 0.98)'],
    ]);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 250, 230, 0.92)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-14, -93);
    ctx.quadraticCurveTo(46, -68, 57, -14);
    ctx.stroke();
    drawSparkleStar(ctx, 48, -74, 11, '#FFF6CF');
    drawSparkleStar(ctx, 56, -26, 8, '#F5C45E');
    ctx.restore();
  }

  // Sleek Tapered Diamond-Section Bastard Sword (realistic martial taper, brushed steel facets!)
  const traceBlade = () => {
    ctx.beginPath();
    ctx.moveTo(-7.5, -18);
    ctx.lineTo(-5.8, -90);
    ctx.lineTo(0, -124);
    ctx.lineTo(5.8, -90);
    ctx.lineTo(7.5, -18);
    ctx.closePath();
  };
  traceBlade();
  ctx.fillStyle = '#9CB0C9';
  ctx.fill();
  ctx.save();
  traceBlade();
  ctx.clip();
  // Left sunlit bevel facet (satin silver-steel, NOT pure white!)
  ctx.fillStyle = linGrad(ctx, -8, -120, 0, -18, [
    [0, '#E3ECF5'],
    [0.5, '#C4D2E3'],
    [1, '#9EB0C9'],
  ]);
  ctx.beginPath();
  ctx.moveTo(-10, -126);
  ctx.lineTo(0, -126);
  ctx.lineTo(0, -16);
  ctx.lineTo(-10, -16);
  ctx.closePath();
  ctx.fill();
  // Right shaded bevel facet (deep gunmetal steel)
  ctx.fillStyle = linGrad(ctx, 0, -120, 8, -18, [
    [0, '#6E829E'],
    [0.55, '#4A5D7A'],
    [1, '#314059'],
  ]);
  ctx.beginPath();
  ctx.moveTo(0, -126);
  ctx.lineTo(10, -126);
  ctx.lineTo(10, -16);
  ctx.lineTo(0, -16);
  ctx.closePath();
  ctx.fill();
  // Subtle crisp 1.5px keen edge gleam along cutting edge
  ctx.strokeStyle = 'rgba(242, 246, 252, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-7, -22);
  ctx.lineTo(-5.5, -90);
  ctx.lineTo(0, -121);
  ctx.stroke();
  ctx.restore();
  traceBlade();
  ctx.lineWidth = 3.9;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Deep recessed fuller groove + subtle golden sun-rune glint on strike
  ctx.strokeStyle = '#314159';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(0, -82);
  ctx.stroke();
  fillStrokeRRect(ctx, -8.5, -26, 17, 9, 2.5, brassGrad(ctx, -8, -26, 8, -17), INK, 2.3);

  // Sculpted Swept Antique Brass Crossguard with ruby cabochon
  const traceGuard = () => {
    ctx.beginPath();
    ctx.moveTo(-24, -22);
    ctx.quadraticCurveTo(-15, -10, 0, -13.5);
    ctx.quadraticCurveTo(15, -10, 24, -22);
    ctx.quadraticCurveTo(18, -5, 0, -6);
    ctx.quadraticCurveTo(-18, -5, -24, -22);
    ctx.closePath();
  };
  traceGuard();
  ctx.fillStyle = brassGrad(ctx, -24, -22, 24, -5);
  ctx.fill();
  ctx.lineWidth = 3.4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  fillStrokeCircle(ctx, 0, -12, 4.4, '#9E1F28', INK, 2);

  // Cord-wrapped oiled leather grip + faceted brass pommel + articulated steel gauntlet
  fillStrokeRRect(ctx, -4.8, -6, 9.6, 23, 3, '#4A2616', INK, 3);
  fillStrokeCircle(ctx, 0, 21, 7.2, brassGrad(ctx, -4, 17, 6, 27), INK, 2.8);
  fillStrokeCircle(ctx, 0, 21, 3, '#A6222B', INK, 1.4);
  fillStrokeRRect(ctx, -8.5, -3, 17, 13.5, 5, steelGrad(ctx, -8, -3, 8, 11), INK, 3.2);
  ctx.strokeStyle = '#C9963B';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-6, 1.5);
  ctx.lineTo(6, 1.5);
  ctx.stroke();
  ctx.restore(); // end sword pivot
  ctx.restore(); // end far right arm

  // ── 4. Chainmail Fauld Skirt, Flared Steel Tassets & Crimson Tabard ──
  // Chainmail skirt backing beneath waist armor
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-27, -23);
  ctx.lineTo(27, -23);
  ctx.lineTo(31, 4);
  ctx.quadraticCurveTo(0, 11, -31, 4);
  ctx.closePath();
  ctx.clip();
  drawChainmailPattern(ctx, -32, -24, 64, 36);
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(-27, -23);
  ctx.lineTo(27, -23);
  ctx.lineTo(31, 4);
  ctx.quadraticCurveTo(0, 11, -31, 4);
  ctx.closePath();
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Far right tasset (dimmer steel)
  fillStrokePoly(
    ctx,
    [
      [10, -24],
      [27, -21],
      [31, 1],
      [12, 2],
    ],
    steelGrad(ctx, 10, -24, 31, 2, true),
    INK,
    3.4,
  );

  // Pleated Velvet Crimson Tabard with antique-gold chevron trim
  fillStrokePoly(
    ctx,
    [
      [-7, -24],
      [13, -24],
      [17, 10],
      [4, 22],
      [-9, 9],
    ],
    linGrad(ctx, -5, -24, 15, 22, [
      [0, '#B02A33'],
      [0.55, '#7E1721'],
      [1, '#4A0C14'],
    ]),
    INK,
    3.4,
  );
  ctx.strokeStyle = '#CFA044';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-5, 7);
  ctx.lineTo(4, 16);
  ctx.lineTo(13, 7);
  ctx.stroke();

  // Near left tasset (articulated 2-lame plate with brass border, NO white rect!)
  const traceTassetL = () => {
    ctx.beginPath();
    ctx.moveTo(-29, -22);
    ctx.lineTo(-6, -24);
    ctx.lineTo(-8, 3);
    ctx.quadraticCurveTo(-21, 8, -33, 2);
    ctx.closePath();
  };
  traceTassetL();
  ctx.fillStyle = steelGrad(ctx, -32, -24, -6, 6);
  ctx.fill();
  ctx.save();
  traceTassetL();
  ctx.clip();
  // Horizontal articulation lame seam + subtle upper rim highlight
  ctx.strokeStyle = 'rgba(28, 38, 56, 0.56)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-32, -10);
  ctx.lineTo(-6, -11);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(228, 238, 248, 0.6)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-29, -9);
  ctx.lineTo(-9, -9.5);
  ctx.stroke();
  ctx.strokeStyle = '#C9963B';
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(-33, 0);
  ctx.lineTo(-7, 0);
  ctx.stroke();
  ctx.restore();
  traceTassetL();
  ctx.lineWidth = 3.6;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // ── 5. Sculpted 3/4 Knight Cuirass (Broad Heroic Chest, Matte Satin Steel) ──
  const traceTorso = () => {
    ctx.beginPath();
    ctx.moveTo(-34, -73);
    ctx.quadraticCurveTo(3, -86, 33, -70);
    ctx.lineTo(27, -23);
    ctx.quadraticCurveTo(4, -15, -25, -24);
    ctx.closePath();
  };
  traceTorso();
  ctx.fillStyle = steelGrad(ctx, -30, -82, 32, -20);
  ctx.fill();
  ctx.save();
  traceTorso();
  ctx.clip();
  // Sculpted pectoral breastplate ridge + center keel shadow (gives 3D faceted armor depth)
  ctx.fillStyle = 'rgba(226, 236, 246, 0.28)';
  ctx.beginPath();
  ctx.moveTo(-30, -73);
  ctx.quadraticCurveTo(-8, -76, 6, -64);
  ctx.lineTo(5, -42);
  ctx.quadraticCurveTo(-16, -46, -28, -56);
  ctx.closePath();
  ctx.fill();
  // Deep shaded far-right side flank
  ctx.fillStyle = 'rgba(26, 36, 54, 0.42)';
  ctx.beginPath();
  ctx.moveTo(15, -82);
  ctx.lineTo(36, -74);
  ctx.lineTo(32, -18);
  ctx.lineTo(14, -22);
  ctx.closePath();
  ctx.fill();
  // Lower abdominal plackart articulation line + faint steel battle nick
  ctx.strokeStyle = 'rgba(26, 36, 54, 0.5)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-25, -44);
  ctx.quadraticCurveTo(4, -36, 28, -46);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(232, 240, 250, 0.58)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-22, -41.5);
  ctx.quadraticCurveTo(4, -34, 24, -43);
  ctx.stroke();
  // Subtle cross-scratch wear on left chest plate
  ctx.strokeStyle = 'rgba(42, 54, 76, 0.45)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-18, -58);
  ctx.lineTo(-9, -51);
  ctx.stroke();
  ctx.restore();
  traceTorso();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Diagonal Oiled Leather Baldric across chest with brass rivets
  ctx.save();
  traceTorso();
  ctx.clip();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 11.5;
  ctx.beginPath();
  ctx.moveTo(-26, -76);
  ctx.lineTo(24, -24);
  ctx.stroke();
  ctx.strokeStyle = '#5E331B';
  ctx.lineWidth = 7.2;
  ctx.stroke();
  ctx.strokeStyle = '#8E5632';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-25, -77.5);
  ctx.lineTo(24, -26.5);
  ctx.stroke();
  ctx.restore();

  // Burnished Brass Sun-Crest Gorget & Collar
  fillStrokePoly(
    ctx,
    [
      [-15, -72],
      [25, -69],
      [19, -39],
      [6, -29],
      [-9, -40],
    ],
    brassGrad(ctx, -12, -72, 24, -30),
    INK,
    3.2,
  );
  // Subtle riveted gorget collar neck guard
  fillStrokeRRect(ctx, -18, -80, 38, 12, 5, steelGrad(ctx, -18, -80, 20, -68), INK, 3.2);
  fillStrokeCircle(ctx, 7.5, -51, 7.2, '#9A1D27', INK, 2.4);
  fillStrokeCircle(ctx, 5.5, -53.2, 2.2, '#E89B96', undefined, 0);

  // Heavy Leather Sword-Belt & Cast Brass Buckle
  fillStrokeRRect(ctx, -27, -29, 56, 11.5, 4, '#4A2614', INK, 3.4);
  fillStrokeRRect(ctx, -2, -31.5, 19, 16.5, 4, brassGrad(ctx, -2, -31, 17, -15), INK, 3);
  fillStrokeRRect(ctx, 3, -26, 8.5, 5.5, 1.5, '#9A1D27', INK, 1.6);

  // ── 6. Multi-Lame Steel & Antique Brass Pauldrons (Broad Athletic Shoulders) ──
  const drawPauldron = (px: number, py: number, side: -1 | 1, sc: number) => {
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(sc, sc);
    ctx.rotate(side * 0.22);
    // Lower steel lame
    const traceLower = () => {
      ctx.beginPath();
      ctx.moveTo(side * -14, -3);
      ctx.quadraticCurveTo(side * 16, -7, side * 26, 9);
      ctx.quadraticCurveTo(side * 18, 22, side * -8, 17);
      ctx.closePath();
    };
    traceLower();
    ctx.fillStyle = steelGrad(ctx, side * -12, -5, side * 24, 20, side > 0);
    ctx.fill();
    ctx.lineWidth = 3.8;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Main sculpted steel pauldron shell with thick burnished brass rim!
    const traceTop = () => {
      ctx.beginPath();
      ctx.moveTo(side * -16, -6);
      ctx.quadraticCurveTo(side * 3, -25, side * 24, -3);
      ctx.quadraticCurveTo(side * 16, 12, side * -12, 9);
      ctx.closePath();
    };
    traceTop();
    ctx.fillStyle = steelGrad(ctx, side * -14, -22, side * 22, 12, side > 0);
    ctx.fill();
    ctx.save();
    traceTop();
    ctx.clip();
    // Smooth directional specular arc (NO flat white blob!)
    ctx.strokeStyle = side < 0 ? 'rgba(230, 240, 250, 0.72)' : 'rgba(182, 200, 224, 0.45)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(side * -10, -10);
    ctx.quadraticCurveTo(side * 3, -20, side * 16, -7);
    ctx.stroke();
    // Heavy burnished brass border piping along bottom edge
    ctx.strokeStyle = side < 0 ? '#D7A03A' : '#A67222';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(side * -15, 7);
    ctx.quadraticCurveTo(side * 5, 11, side * 24, -2);
    ctx.stroke();
    ctx.restore();
    traceTop();
    ctx.lineWidth = 4.1;
    ctx.strokeStyle = INK;
    ctx.stroke();
    // Forged steel rivet studs
    fillStrokeCircle(ctx, side * 11, 0, 2.8, '#E4D29A', INK, 1.6);
    fillStrokeCircle(ctx, side * -4, 3, 2.5, '#E4D29A', INK, 1.5);
    ctx.restore();
  };
  drawPauldron(31, -69, 1, 0.85);
  drawPauldron(-30, -69, -1, 1.08);

  // ── 7. Near Left Armored Arm + Detailed 3/4 Heraldic Heater Shield ──
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-40, -56);
  ctx.lineTo(-20, -56);
  ctx.lineTo(-20, -30);
  ctx.lineTo(-40, -30);
  ctx.closePath();
  ctx.clip();
  drawChainmailPattern(ctx, -40, -56, 20, 26);
  ctx.restore();
  fillStrokeRRect(ctx, -37, -48, 17, 22, 6, steelGrad(ctx, -37, -48, -20, -26), INK, 3.3);

  ctx.save();
  ctx.translate(-27, -29);
  ctx.rotate(isAtk ? -0.2 : 0.06);
  ctx.scale(0.76, 0.94);

  const traceShieldOuter = () => {
    ctx.beginPath();
    ctx.moveTo(-26, -34);
    ctx.quadraticCurveTo(0, -43, 26, -34);
    ctx.lineTo(23, 6);
    ctx.quadraticCurveTo(14, 29, 0, 41);
    ctx.quadraticCurveTo(-14, 29, -23, 6);
    ctx.closePath();
  };
  traceShieldOuter();
  ctx.fillStyle = brassGrad(ctx, -26, -42, 26, 40);
  ctx.fill();
  traceShieldOuter();
  ctx.lineWidth = 4.6;
  ctx.strokeStyle = INK;
  ctx.stroke();

  const traceShieldInner = () => {
    ctx.beginPath();
    ctx.moveTo(-18, -26);
    ctx.quadraticCurveTo(0, -32, 18, -26);
    ctx.lineTo(16, 4);
    ctx.quadraticCurveTo(10, 21, 0, 30);
    ctx.quadraticCurveTo(-10, 21, -16, 4);
    ctx.closePath();
  };
  traceShieldInner();
  ctx.fillStyle = linGrad(ctx, -18, -30, 18, 30, [
    [0, '#A82632'],
    [0.52, '#7B1621'],
    [1, '#460B14'],
  ]);
  ctx.fill();
  ctx.save();
  traceShieldInner();
  ctx.clip();
  // Diagonal bevel gloss strip (subtle satin, not pure white)
  ctx.strokeStyle = 'rgba(244, 218, 176, 0.22)';
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(-20, -16);
  ctx.lineTo(16, 16);
  ctx.stroke();
  // Embossed antique-gold royal cross + subtle steel wear nick
  ctx.strokeStyle = '#D7A03A';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.lineTo(0, 30);
  ctx.moveTo(-20, -4);
  ctx.lineTo(20, -4);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(42, 14, 18, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-13, 8);
  ctx.lineTo(-4, 13);
  ctx.stroke();
  ctx.restore();
  traceShieldInner();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Central sculpted gold shield boss + rim rivets
  fillStrokeCircle(ctx, 0, -4, 7.2, brassGrad(ctx, -6, -10, 6, 4), INK, 2.4);
  fillStrokeCircle(ctx, 0, -4, 2.8, '#A6222B', INK, 1.4);
  for (const [rx, ry] of [
    [-21, -29],
    [21, -29],
    [-19, 3],
    [19, 3],
    [0, 34],
  ] as const) {
    fillStrokeCircle(ctx, rx, ry, 2, '#EBD69C', INK, 1.2);
  }
  ctx.restore(); // end shield

  // ── 8. Proportional Sculpted 3/4 Knight Barbute/Great-Helm (NOT a plastic cube!) ──
  ctx.save();
  ctx.translate(4, -77);
  ctx.rotate(sway * 0.02 + 0.04);

  // Far-right bronze wing (recessed behind helm dome)
  const traceFarWing = () => {
    ctx.beginPath();
    ctx.moveTo(14, -24);
    ctx.bezierCurveTo(25, -43, 34, -56, 39, -59);
    ctx.quadraticCurveTo(36, -44, 30, -39);
    ctx.quadraticCurveTo(36, -33, 36, -26);
    ctx.quadraticCurveTo(28, -22, 18, -14);
    ctx.closePath();
  };
  traceFarWing();
  ctx.fillStyle = brassGrad(ctx, 14, -58, 38, -16, true);
  ctx.fill();
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Layered Horsehair Velvet-Crimson Crest Plume with carved vane strokes
  const plumeWhip = sway * 6.5 + (isAtk ? 9 : 0) + (isWalk ? 8 : 0);
  const tracePlume = () => {
    ctx.beginPath();
    ctx.moveTo(-2, -55);
    ctx.bezierCurveTo(-22, -79, -52 - plumeWhip * 0.45, -76, -68 - plumeWhip * 0.6, -44);
    ctx.quadraticCurveTo(-52 - plumeWhip * 0.36, -45, -43 - plumeWhip * 0.24, -37);
    ctx.quadraticCurveTo(-54 - plumeWhip * 0.32, -28, -54 - plumeWhip * 0.4, -14);
    ctx.quadraticCurveTo(-28 - plumeWhip * 0.14, -27, -11, -46);
    ctx.closePath();
  };
  tracePlume();
  ctx.fillStyle = linGrad(ctx, -64, -76, -10, -16, [
    [0, '#BD373E'],
    [0.5, '#8A1C27'],
    [1, '#480C15'],
  ]);
  ctx.fill();
  ctx.save();
  tracePlume();
  ctx.clip();
  ctx.strokeStyle = 'rgba(236, 128, 120, 0.45)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-8, -58);
  ctx.quadraticCurveTo(-36 - plumeWhip * 0.28, -68, -58 - plumeWhip * 0.5, -46);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(42, 6, 12, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-14, -50);
  ctx.quadraticCurveTo(-34 - plumeWhip * 0.2, -46, -48 - plumeWhip * 0.34, -26);
  ctx.stroke();
  ctx.restore();
  tracePlume();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Antique brass crest mount socket
  fillStrokeRRect(ctx, -9, -62, 16, 10, 4, brassGrad(ctx, -9, -62, 7, -52), INK, 3);

  // Chainmail aventail draping under helmet jaw/neck
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-22, -4);
  ctx.lineTo(20, -2);
  ctx.lineTo(16, 13);
  ctx.quadraticCurveTo(0, 17, -20, 12);
  ctx.closePath();
  ctx.clip();
  drawChainmailPattern(ctx, -24, -4, 46, 22);
  ctx.restore();

  // Proportional Sculpted 3/4 Knight Helm (~16% sleeker, beveled cranium & resolute jaw)
  const traceHelm = () => {
    ctx.beginPath();
    ctx.moveTo(-25, -20);
    ctx.bezierCurveTo(-27, -48, -12, -57, 2, -57);
    ctx.bezierCurveTo(16, -57, 27, -46, 28, -21);
    ctx.lineTo(27, -4);
    ctx.quadraticCurveTo(19, 8, 9, 10);
    ctx.quadraticCurveTo(-8, 8, -21, -4);
    ctx.closePath();
  };
  traceHelm();
  ctx.fillStyle = steelGrad(ctx, -26, -56, 28, 10);
  ctx.fill();
  ctx.save();
  traceHelm();
  ctx.clip();
  // Soft directional brushed steel crown sheen (NO solid white half!)
  ctx.fillStyle = 'rgba(226, 236, 246, 0.36)';
  ctx.beginPath();
  ctx.ellipse(-8, -42, 15, 11, -0.32, 0, Math.PI * 2);
  ctx.fill();
  // Deep shaded far-right cheek bevel
  ctx.fillStyle = 'rgba(24, 34, 52, 0.45)';
  ctx.beginPath();
  ctx.moveTo(16, -58);
  ctx.lineTo(32, -58);
  ctx.lineTo(32, 12);
  ctx.lineTo(14, 12);
  ctx.closePath();
  ctx.fill();
  // Brow ridge underside shadow
  ctx.fillStyle = 'rgba(20, 28, 44, 0.36)';
  ctx.fillRect(-28, -32, 60, 8);
  ctx.restore();
  traceHelm();
  ctx.lineWidth = 4.3;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Deep Shadowed T-Visor shifted decisively RIGHT
  const traceVisor = () => {
    ctx.beginPath();
    ctx.moveTo(-5, -24);
    ctx.quadraticCurveTo(12, -20, 26, -24);
    ctx.lineTo(26, -9);
    ctx.quadraticCurveTo(18, -6, 13.5, -6);
    ctx.lineTo(13, 4);
    ctx.lineTo(7.5, 4);
    ctx.lineTo(7.5, -6);
    ctx.quadraticCurveTo(1, -6, -3.5, -9);
    ctx.closePath();
  };
  traceVisor();
  ctx.fillStyle = '#131722';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Resolute Golden-Amber Knight Eyes peering from shadowed visor (fierce & warm, zero neon LED!)
  for (const [ex, rx, tilt] of [
    [3.5, 4.6, 0.18],
    [19.5, 3.7, -0.2],
  ] as const) {
    ctx.save();
    ctx.translate(ex, -15.5);
    ctx.rotate(tilt);
    drawGlow(ctx, 0, 0, 7, 'rgba(245, 184, 72, 0.42)', 'rgba(245, 184, 72, 0)');
    ctx.fillStyle = '#F0AE42';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF3C9';
    ctx.beginPath();
    ctx.ellipse(0.8, -0.35, rx * 0.46, 1.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Sculpted Burnished Brass Brow Crown & Central Nasal Guard
  const traceCrown = () => {
    ctx.beginPath();
    ctx.moveTo(-20, -30);
    ctx.lineTo(-3, -39);
    ctx.lineTo(10.5, -32);
    ctx.lineTo(21, -39);
    ctx.lineTo(27, -30);
    ctx.lineTo(26, -23);
    ctx.quadraticCurveTo(18, -20, 14, -22);
    ctx.lineTo(13, -5);
    ctx.lineTo(9.8, -0.5);
    ctx.lineTo(6.5, -5);
    ctx.lineTo(5.8, -22);
    ctx.quadraticCurveTo(-4, -19, -16, -22);
    ctx.closePath();
  };
  traceCrown();
  ctx.fillStyle = brassGrad(ctx, -18, -39, 26, -4);
  ctx.fill();
  ctx.lineWidth = 3.1;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Crimson forehead gem + angled breathing slits
  fillStrokeCircle(ctx, 10.5, -28.5, 3.6, '#A6222B', INK, 1.8);
  fillStrokeCircle(ctx, 9.5, -29.5, 1.2, '#F0B6AF', undefined, 0);
  ctx.strokeStyle = '#26344E';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(17, -2);
  ctx.lineTo(23, -4);
  ctx.moveTo(16, 3.5);
  ctx.lineTo(21.5, 1.8);
  ctx.moveTo(-3.5, -2);
  ctx.lineTo(2.5, -1);
  ctx.stroke();

  // Near-left Sweeping Antique Brass Helmet Wing (refined feathered curves)
  const traceNearWing = () => {
    ctx.beginPath();
    ctx.moveTo(-16, -22);
    ctx.bezierCurveTo(-30, -42, -44, -59, -52, -62);
    ctx.quadraticCurveTo(-47, -46, -40, -40);
    ctx.quadraticCurveTo(-47, -36, -49, -29);
    ctx.quadraticCurveTo(-39, -25, -33, -22);
    ctx.quadraticCurveTo(-37, -18, -38, -13);
    ctx.quadraticCurveTo(-28, -10, -16, -12);
    ctx.closePath();
  };
  traceNearWing();
  ctx.fillStyle = brassGrad(ctx, -50, -62, -16, -12);
  ctx.fill();
  ctx.save();
  traceNearWing();
  ctx.clip();
  ctx.strokeStyle = 'rgba(255, 240, 184, 0.65)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-20, -25);
  ctx.quadraticCurveTo(-34, -44, -47, -56);
  ctx.stroke();
  ctx.fillStyle = 'rgba(72, 40, 10, 0.42)';
  ctx.fillRect(-56, -22, 42, 14);
  ctx.restore();
  traceNearWing();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.strokeStyle = '#5E380B';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-23, -20);
  ctx.quadraticCurveTo(-34, -34, -40, -40);
  ctx.moveTo(-22, -16);
  ctx.quadraticCurveTo(-30, -20, -33, -22);
  ctx.stroke();

  ctx.restore(); // end helm

  ctx.restore(); // end lean
  ctx.restore(); // end outer
}

function drawHeroRanger(ctx: CanvasRenderingContext2D, state: HeroAnimState, f: number) {
  const isWalk = state === 'walk';
  const isAtk = state === 'attack';
  const isDie = state === 'die';
  const idleT = (f / 10) * Math.PI * 2;
  const walkT = (f / 15) * Math.PI * 2;
  const atkP = isAtk ? f / 29 : 0;

  const bob = isWalk
    ? Math.abs(Math.sin(walkT)) * -9
    : isAtk
      ? Math.sin(atkP * Math.PI) * -5
      : Math.sin(idleT) * 3;
  const sway = isWalk ? Math.sin(walkT) * 1.1 : Math.sin(idleT) * 0.7;
  const stride = isWalk ? Math.sin(walkT) * 14 : 0;
  const footLiftL = isWalk ? Math.max(0, -Math.cos(walkT)) * 6 : 0;
  const footLiftR = isWalk ? Math.max(0, Math.cos(walkT)) * 6 : 0;
  const pull = isAtk
    ? atkP < 0.5
      ? (atkP / 0.5) * 34
      : Math.max(0, (1 - (atkP - 0.5) / 0.22) * 34)
    : 4 + Math.sin(idleT) * 2;
  const bowTilt = isAtk
    ? atkP < 0.5
      ? -0.08 * (atkP / 0.5)
      : 0.05 * (1 - atkP)
    : -0.04 + Math.sin(idleT) * 0.025;
  const dieAlpha = isDie ? Math.max(0.28, 1 - f * 0.16) : 1;

  ctx.save();
  ctx.globalAlpha = dieAlpha;

  // Emerald forest spirit ground aura ring
  if (!isDie) {
    drawGlow(ctx, 128, 224, 72, 'rgba(92, 232, 130, 0.24)', 'rgba(92, 232, 130, 0)');
    ctx.save();
    ctx.strokeStyle = 'rgba(130, 245, 148, 0.44)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(128, 224, 56, 13.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Directional cast ground shadow
  ctx.fillStyle = 'rgba(18, 24, 18, 0.38)';
  ctx.beginPath();
  ctx.ellipse(134, 225, isDie ? 74 : 54, 13.5, 0.03, 0, Math.PI * 2);
  ctx.fill();
  drawSoftShadow(ctx, 128, 223, isDie ? 62 : 42, 11, 0.24);

  ctx.translate(128, isDie ? 204 : 196 + bob);
  if (isDie) {
    ctx.rotate(Math.min(Math.PI * 0.46, f * 0.4));
    ctx.translate(0, -16);
  }

  const capeWhip = sway * 10 + (isWalk ? 10 : 0) + (isAtk ? 8 : 0);

  // ── 1. Ornate Leather Quiver strapped diagonally behind shoulder ──
  ctx.save();
  ctx.translate(-28, -74);
  ctx.rotate(-0.46);
  fillStrokeRRect(ctx, -10, -24, 20, 48, 6, linGrad(ctx, -10, -24, 10, 24, [
    [0, '#a66838'],
    [0.55, '#6e3d1c'],
    [1, '#3b1e0d'],
  ]), INK, 3.8);
  fillStrokeRRect(ctx, -11, -18, 22, 7, 3, '#f0b83a', INK, 2.2);
  // 3 distinct feathered arrows tucked inside quiver
  fillStrokePoly(ctx, [[-6, -24], [-13, -44], [-1, -28]], '#ffe266', INK, 2.4);
  fillStrokePoly(ctx, [[0, -24], [-2, -48], [6, -28]], '#85f799', INK, 2.4);
  fillStrokePoly(ctx, [[5, -24], [12, -42], [9, -26]], '#ff6e5e', INK, 2.4);
  ctx.restore();

  // ── 2. Twin-Layered Windswept Forest Cloak with Gold Leaf Hem ──
  const traceCloak = () => {
    ctx.beginPath();
    ctx.moveTo(-24, -76);
    ctx.bezierCurveTo(-54, -52, -74 - capeWhip * 0.45, -16, -82 - capeWhip * 0.55, 16);
    ctx.quadraticCurveTo(-54 - capeWhip * 0.3, 24, -30 - capeWhip * 0.1, 12);
    ctx.quadraticCurveTo(-6, 20, 14, 8);
    ctx.quadraticCurveTo(32, 16, 40 + capeWhip * 0.18, 4);
    ctx.bezierCurveTo(36, -28, 28, -56, 20, -76);
    ctx.closePath();
  };
  traceCloak();
  ctx.fillStyle = '#24663A';
  ctx.fill();
  ctx.save();
  traceCloak();
  ctx.clip();
  ctx.fillStyle = '#133C24';
  ctx.beginPath();
  ctx.moveTo(-88 - capeWhip * 0.6, -4);
  ctx.quadraticCurveTo(-18, -14, 48 + capeWhip * 0.25, -16);
  ctx.lineTo(50, 32);
  ctx.lineTo(-92 - capeWhip * 0.6, 32);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#53A65B';
  ctx.beginPath();
  ctx.moveTo(-24, -76);
  ctx.bezierCurveTo(-48, -46, -64 - capeWhip * 0.4, -14, -70 - capeWhip * 0.5, 10);
  ctx.lineTo(-42 - capeWhip * 0.28, 8);
  ctx.quadraticCurveTo(-32, -32, -10, -72);
  ctx.closePath();
  ctx.fill();
  // Golden embroidered cloak hem
  ctx.strokeStyle = '#EBC45B';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(-78 - capeWhip * 0.5, 8);
  ctx.quadraticCurveTo(-52 - capeWhip * 0.25, 16, -28, 6);
  ctx.quadraticCurveTo(-4, 14, 14, 2);
  ctx.stroke();
  ctx.restore();
  traceCloak();
  ctx.lineWidth = 4.4;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Fluttering Golden Scarf Tail over right shoulder
  const scarfWhip = sway * 9 + (isWalk ? 8 : 0);
  const traceScarf = () => {
    ctx.beginPath();
    ctx.moveTo(-10, -68);
    ctx.bezierCurveTo(-42, -74, -72 - scarfWhip * 0.4, -56 + scarfWhip * 0.2, -92 - scarfWhip * 0.5, -36 + scarfWhip * 0.35);
    ctx.quadraticCurveTo(-76 - scarfWhip * 0.4, -30 + scarfWhip * 0.2, -62 - scarfWhip * 0.3, -44 + scarfWhip * 0.15);
    ctx.quadraticCurveTo(-36, -54, -8, -52);
    ctx.closePath();
  };
  traceScarf();
  ctx.fillStyle = '#F2B122';
  ctx.fill();
  ctx.save();
  traceScarf();
  ctx.clip();
  ctx.fillStyle = '#FFF5B5';
  ctx.fillRect(-98, -76, 94, 20);
  ctx.fillStyle = '#A85C08';
  ctx.fillRect(-98, -46, 94, 24);
  ctx.restore();
  traceScarf();
  ctx.lineWidth = 3.8;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // ── 3. Dynamic Ranger Boots & Leather Leggings ──
  const drawBoot = (hipX: number, footX: number, liftY: number, isFront: boolean) => {
    const topY = -18;
    const bootY = 17 - liftY;
    fillStrokeRRect(
      ctx,
      footX - 10,
      topY,
      20,
      bootY - topY + 2,
      7,
      isFront ? '#35593F' : '#243D2C',
      INK,
      3.8,
    );
    // Tall calf leather boot + cuffed fold-over top
    const dir = isFront ? 1 : -1;
    const traceFoot = () => {
      ctx.beginPath();
      ctx.moveTo(footX - 11, bootY - 12);
      ctx.lineTo(footX + 11, bootY - 12);
      ctx.quadraticCurveTo(footX + (dir > 0 ? 20 : 12), bootY + 2, footX + (dir > 0 ? 18 : 11), bootY + 11);
      ctx.lineTo(footX + (dir < 0 ? -18 : -11), bootY + 11);
      ctx.quadraticCurveTo(footX + (dir < 0 ? -20 : -11), bootY + 2, footX - 11, bootY - 12);
      ctx.closePath();
    };
    traceFoot();
    ctx.fillStyle = isFront ? '#8F5326' : '#633717';
    ctx.fill();
    ctx.save();
    traceFoot();
    ctx.clip();
    ctx.fillStyle = isFront ? '#C98A52' : '#966134';
    ctx.fillRect(footX - 14, bootY - 12, 14, 18);
    ctx.fillStyle = '#381C0B';
    ctx.fillRect(footX - 20, bootY + 6, 42, 8);
    ctx.restore();
    traceFoot();
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    // Folded boot cuff & brass buckle
    fillStrokeRRect(ctx, footX - 12, bootY - 15, 24, 8, 3, isFront ? '#B8763C' : '#855228', INK, 2.8);
    fillStrokeRRect(ctx, footX + (isFront ? 2 : -7), bootY - 5, 6, 5, 1.5, '#FFD95E', INK, 1.4);
  };
  drawBoot(-14, -19 - stride * 0.75, footLiftL, false);
  drawBoot(14, 19 + stride * 0.75, footLiftR, true);

  // ── 4. Agile Quilted Emerald Tunic & Leather Brigandine Chest Harness ──
  // Flared ranger tunic skirt tails
  for (const side of [-1, 1] as const) {
    fillStrokePoly(
      ctx,
      [
        [side * 8, -24],
        [side * 30, -22],
        [side * 36, 4],
        [side * 12, 8],
      ],
      side < 0 ? '#318046' : '#1E592E',
      INK,
      3.8,
    );
  }
  const traceTorso = () => {
    ctx.beginPath();
    ctx.moveTo(-30, -70);
    ctx.quadraticCurveTo(0, -82, 30, -70);
    ctx.lineTo(25, -24);
    ctx.quadraticCurveTo(0, -17, -25, -24);
    ctx.closePath();
  };
  traceTorso();
  ctx.fillStyle = '#2F8245';
  ctx.fill();
  ctx.save();
  traceTorso();
  ctx.clip();
  ctx.fillStyle = '#62B368';
  ctx.fillRect(-34, -84, 24, 68);
  ctx.fillStyle = '#184A27';
  ctx.fillRect(10, -84, 24, 68);
  // Subtle quilted diamond stitch
  ctx.strokeStyle = 'rgba(18, 56, 30, 0.34)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-22, -52);
  ctx.lineTo(0, -34);
  ctx.lineTo(22, -52);
  ctx.stroke();
  ctx.restore();
  traceTorso();
  ctx.lineWidth = 4.6;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Diagonal riveted leather chest strap + brass leaf brooch
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(-24, -69);
  ctx.lineTo(20, -28);
  ctx.stroke();
  ctx.strokeStyle = '#8F562B';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.strokeStyle = '#FFE066';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // Leather shoulder guard pauldron (left shoulder)
  fillStrokeEllipse(ctx, -29, -66, 17, 13, linGrad(ctx, -40, -76, -18, -56, [
    [0, '#D49254'],
    [0.55, '#8A4F22'],
    [1, '#47250D'],
  ]), INK, 3.8, -0.32);
  fillStrokeCircle(ctx, -31, -67, 3, '#FFE066', INK, 1.5);

  // Sculpted leather belt & stag-gold buckle
  fillStrokeRRect(ctx, -28, -29, 56, 11, 4, '#5E3218', INK, 3.4);
  fillStrokeRRect(ctx, -10, -32, 20, 17, 4, linGrad(ctx, -10, -32, 10, -15, [
    [0, '#FFF7B5'],
    [0.5, '#F0AE24'],
    [1, '#945208'],
  ]), INK, 3);
  fillStrokeCircle(ctx, 0, -23.5, 3.6, '#40A65E', INK, 1.5);

  // Front scarf collar wrap
  fillStrokeRRect(ctx, -26, -77, 52, 14, 7, linGrad(ctx, -26, -77, 26, -63, [
    [0, '#FFF6B8'],
    [0.55, '#F0AE24'],
    [1, '#A35E08'],
  ]), INK, 3.6);

  // ── 5. Expressive 3/4 Chibi Face, Auburn Hair Tufts & Hood ──
  ctx.save();
  ctx.translate(0, -76);
  ctx.rotate(sway * 0.025);

  // Warm shadowed hood backing framing ears & back of head
  const traceHoodBack = () => {
    ctx.beginPath();
    ctx.moveTo(-36, -6);
    ctx.bezierCurveTo(-44, -46, -16, -74, 6, -70);
    ctx.bezierCurveTo(28, -68, 42, -44, 34, -4);
    ctx.closePath();
  };
  traceHoodBack();
  ctx.fillStyle = '#18542C';
  ctx.fill();
  ctx.lineWidth = 4.4;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Soft sunlit Chibi head
  fillStrokeEllipse(ctx, 2, -26, 28, 27, radGrad(ctx, -6, -36, 4, 30, [
    [0, '#FFF1DE'],
    [0.62, '#F5C496'],
    [1, '#C7885C'],
  ]), INK, 4.4);
  // Subtle warm blush & determined jaw shadow
  fillStrokeEllipse(ctx, 20, -18, 6.2, 3.5, 'rgba(242, 102, 92, 0.36)', undefined, 0);
  fillStrokeEllipse(ctx, -14, -18, 5.2, 3, 'rgba(242, 102, 92, 0.25)', undefined, 0);

  // Fierce Emerald Ranger Eyes & Expressive Brows
  drawCartoonEye(ctx, -6, -26, 6.2, 7.2, '#1A7A38', '#FFFFFF', 0.14);
  drawCartoonEye(ctx, 14, -26, 6.2, 7.2, '#1A7A38', '#FFFFFF', -0.14);
  drawHeroBrow(ctx, -14, -36, 1, -31.5, 4, '#3B2012');
  drawHeroBrow(ctx, 22, -36, 8, -31.5, 4, '#3B2012');
  // Confident smirk
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(6, -15, 5.5, 0.18, Math.PI * 0.72);
  ctx.stroke();

  // Sweeping chestnut-auburn hair bangs tucked under hood
  const traceBangs = () => {
    ctx.beginPath();
    ctx.moveTo(-26, -32);
    ctx.quadraticCurveTo(-18, -50, 2, -48);
    ctx.quadraticCurveTo(22, -48, 28, -30);
    ctx.quadraticCurveTo(18, -36, 10, -30);
    ctx.quadraticCurveTo(2, -42, -8, -31);
    ctx.quadraticCurveTo(-16, -38, -26, -32);
    ctx.closePath();
  };
  traceBangs();
  ctx.fillStyle = '#7C3E22';
  ctx.fill();
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Iconic Pointed Emerald Ranger Hood with layered crown ridge & gold piping
  const traceHoodTop = () => {
    ctx.beginPath();
    ctx.moveTo(-36, -22);
    ctx.bezierCurveTo(-40, -56, -12, -74, 16, -68);
    ctx.quadraticCurveTo(-4, -84, -42, -78);
    ctx.quadraticCurveTo(-30, -64, -28, -54);
    ctx.bezierCurveTo(6, -64, 34, -50, 36, -20);
    ctx.quadraticCurveTo(16, -38, 0, -48);
    ctx.quadraticCurveTo(-16, -38, -36, -22);
    ctx.closePath();
  };
  traceHoodTop();
  ctx.fillStyle = '#2C7B42';
  ctx.fill();
  ctx.save();
  traceHoodTop();
  ctx.clip();
  ctx.fillStyle = '#68B86A';
  ctx.beginPath();
  ctx.ellipse(-6, -60, 28, 12, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#174727';
  ctx.fillRect(10, -52, 32, 36);
  ctx.restore();
  traceHoodTop();
  ctx.lineWidth = 4.6;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Golden brow trim piping along front hood peak
  ctx.strokeStyle = '#FFD95E';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-32, -26);
  ctx.quadraticCurveTo(-12, -41, 0, -46);
  ctx.quadraticCurveTo(14, -40, 32, -25);
  ctx.stroke();

  // Dramatic Golden-Crimson Falcon Feather swept from hood side
  ctx.save();
  ctx.translate(-22, -52);
  ctx.rotate(-0.62 + sway * 0.04);
  const traceFeather = () => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-12, -16, -10, -34, 4, -44);
    ctx.bezierCurveTo(14, -30, 12, -12, 0, 0);
    ctx.closePath();
  };
  traceFeather();
  ctx.fillStyle = linGrad(ctx, 0, -44, 0, 0, [
    [0, '#FFF6BA'],
    [0.45, '#F5B82E'],
    [1, '#C92B2B'],
  ]);
  ctx.fill();
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.strokeStyle = '#FFFDF0';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -2);
  ctx.lineTo(3, -36);
  ctx.stroke();
  ctx.restore();
  ctx.restore(); // end head/hood

  // ── 6. Articulated Arms + Carved Elven Golden-Wing Recurve Greatbow ──
  ctx.save();
  ctx.translate(22, -56);
  ctx.rotate(bowTilt);

  // Left bow-arm bracer reaching forward to grip bow riser
  fillStrokeRRect(ctx, -2, -6, 30, 13, 6, '#2F8245', INK, 3.4);
  fillStrokeRRect(ctx, 12, -7, 14, 15, 4, '#8F5326', INK, 2.8);

  const bx = 32;
  const by = 4;

  // Bowstring (dynamically drawn back!)
  ctx.strokeStyle = isAtk ? '#D9FFE0' : '#FFF9EB';
  ctx.lineWidth = isAtk ? 3 : 2.5;
  ctx.beginPath();
  ctx.moveTo(bx + 2, by - 49);
  ctx.lineTo(bx - 12 - pull * 0.65, by);
  ctx.lineTo(bx + 2, by + 49);
  ctx.stroke();

  // Carved Recurve Bow Limbs (ink outline → golden wood → specular bevel)
  const traceBowArc = () => {
    ctx.beginPath();
    ctx.moveTo(bx + 2, by - 50);
    ctx.bezierCurveTo(bx + 26, by - 38, bx + 32, by - 14, bx + 20, by);
    ctx.bezierCurveTo(bx + 32, by + 14, bx + 26, by + 38, bx + 2, by + 50);
  };
  ctx.lineWidth = 13;
  ctx.strokeStyle = INK;
  traceBowArc();
  ctx.stroke();
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#E8A825';
  traceBowArc();
  ctx.stroke();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#FFF9C4';
  traceBowArc();
  ctx.stroke();

  // Emerald jewel grip & wing-tips
  fillStrokeRRect(ctx, bx + 13, by - 11, 13, 22, 4, '#5E3218', INK, 3);
  fillStrokeCircle(ctx, bx + 19.5, by, 4, '#46A866', INK, 1.8);
  fillStrokeCircle(ctx, bx + 2, by - 50, 4.5, '#EBC45B', INK, 2.2);
  fillStrokeCircle(ctx, bx + 2, by + 50, 4.5, '#EBC45B', INK, 2.2);

  // Nocked arrow / glowing Emerald Energy Volley on attack release!
  if (isAtk && atkP >= 0.46 && atkP <= 0.78) {
    const burst = Math.sin(((atkP - 0.46) / 0.32) * Math.PI);
    ctx.save();
    ctx.globalAlpha *= burst;
    drawGlow(ctx, bx + 42, by, 52, 'rgba(98, 212, 128, 0.85)', 'rgba(98, 212, 128, 0)');
    ctx.strokeStyle = '#B8F0BE';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(bx + 26, by, 12 + burst * 8, 28 + burst * 16, 0, 0, Math.PI * 2);
    ctx.stroke();
    drawSparkleStar(ctx, bx + 48, by, 26, '#FFFDF2');
    drawSparkleStar(ctx, bx + 32, by - 26, 12, '#7ED489');
    drawSparkleStar(ctx, bx + 32, by + 26, 12, '#F2CF68');
    ctx.restore();
  } else {
    const tailX = bx - 12 - pull * 0.65;
    fillStrokeRRect(ctx, tailX, by - 3.2, 54, 6.4, 3, '#EED3A7', INK, 2.6);
    // Emerald fletching
    fillStrokePoly(ctx, [[tailX - 4, by - 8], [tailX + 8, by - 3], [tailX + 5, by], [tailX + 8, by + 3], [tailX - 4, by + 8], [tailX, by]], '#4BA862', INK, 2);
    // Glowing forged arrow tip
    fillStrokePoly(ctx, [[tailX + 49, by - 9], [tailX + 67, by], [tailX + 49, by + 9], [tailX + 53, by]], '#A8D4B2', INK, 2.6);
  }
  ctx.restore(); // end bow arm

  ctx.restore(); // end outer
}

function drawHeroFrostMage(ctx: CanvasRenderingContext2D, state: HeroAnimState, f: number) {
  const isAtk = state === 'attack';
  const isDie = state === 'die';
  const idleT = (f / 10) * Math.PI * 2;
  const atkP = isAtk ? f / 29 : 0;
  const hover = Math.sin(idleT) * 6;
  const sway = Math.sin(idleT) * 0.8;
  const dieAlpha = isDie ? Math.max(0.28, 1 - f * 0.16) : 1;

  ctx.save();
  ctx.globalAlpha = dieAlpha;

  // Glacial rune ground aura ring
  if (!isDie) {
    drawGlow(ctx, 128, 224, 76, 'rgba(92, 224, 255, 0.28)', 'rgba(92, 224, 255, 0)');
    ctx.save();
    ctx.strokeStyle = 'rgba(155, 240, 255, 0.56)';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.ellipse(128, 224, 58, 14, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Hovering soft cast shadow
  drawSoftShadow(ctx, 128, 224, isDie ? 72 : 48 + Math.sin(idleT) * 4, 12, 0.3);

  ctx.translate(128, isDie ? 204 : 192 + hover);
  if (isDie) {
    ctx.rotate(Math.min(Math.PI * 0.46, f * 0.4));
    ctx.translate(0, -16);
  }

  // ── 1. Glowing Glacial Halo Ring & Orbiting Ice Shards behind Mage ──
  if (!isDie) {
    drawGlow(ctx, 0, -74, 86, 'rgba(92, 224, 255, 0.32)', 'rgba(92, 224, 255, 0)');
    ctx.save();
    ctx.strokeStyle = 'rgba(175, 244, 255, 0.82)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, -80, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 14]);
    ctx.beginPath();
    ctx.arc(0, -80, 62, idleT * 0.5, idleT * 0.5 + Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // ── 2. Flowing Twin-Tailed Arctic Archmage Cloak (behind robe) ──
  const capeWhip = sway * 10 + (isAtk ? 10 : 0);
  const traceCape = () => {
    ctx.beginPath();
    ctx.moveTo(-26, -74);
    ctx.bezierCurveTo(-56, -48, -74 - capeWhip * 0.5, -6, -78 - capeWhip * 0.55, 24);
    ctx.quadraticCurveTo(-52 - capeWhip * 0.3, 18, -32 - capeWhip * 0.1, 28);
    ctx.quadraticCurveTo(0, 14, 34 + capeWhip * 0.15, 24);
    ctx.quadraticCurveTo(56 + capeWhip * 0.25, 16, 62 + capeWhip * 0.3, -10);
    ctx.bezierCurveTo(46, -40, 34, -56, 24, -74);
    ctx.closePath();
  };
  traceCape();
  ctx.fillStyle = '#1B4385';
  ctx.fill();
  ctx.save();
  traceCape();
  ctx.clip();
  ctx.fillStyle = '#10244D';
  ctx.fillRect(-88, -12, 176, 48);
  ctx.fillStyle = '#53A8DB';
  ctx.beginPath();
  ctx.moveTo(-26, -74);
  ctx.bezierCurveTo(-50, -44, -66 - capeWhip * 0.4, -4, -68 - capeWhip * 0.5, 20);
  ctx.lineTo(-44 - capeWhip * 0.25, 18);
  ctx.quadraticCurveTo(-36, -32, -12, -70);
  ctx.closePath();
  ctx.fill();
  // Frost-cyan glowing cloak edge hem
  ctx.strokeStyle = '#92D9F5';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(-74 - capeWhip * 0.5, 16);
  ctx.quadraticCurveTo(-50 - capeWhip * 0.25, 12, -30, 22);
  ctx.quadraticCurveTo(0, 8, 32, 18);
  ctx.stroke();
  ctx.restore();
  traceCape();
  ctx.lineWidth = 4.4;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // ── 3. Sculpted Glacial Robe with Gold Trim & Sapphire Stole ──
  const traceRobe = () => {
    ctx.beginPath();
    ctx.moveTo(-26, -72);
    ctx.quadraticCurveTo(0, -82, 26, -72);
    ctx.bezierCurveTo(32, -38, 42, -6, 40, 18);
    ctx.quadraticCurveTo(0, 26, -40, 18);
    ctx.bezierCurveTo(-42, -6, -32, -38, -26, -72);
    ctx.closePath();
  };
  traceRobe();
  ctx.fillStyle = '#2B67B2';
  ctx.fill();
  ctx.save();
  traceRobe();
  ctx.clip();
  ctx.fillStyle = '#85C7E8';
  ctx.fillRect(-44, -84, 30, 114);
  ctx.fillStyle = '#16356B';
  ctx.fillRect(14, -84, 32, 114);
  // Gold embroidered chevron hem
  ctx.strokeStyle = '#EBC45B';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-42, 8);
  ctx.quadraticCurveTo(0, 16, 42, 8);
  ctx.stroke();
  ctx.restore();
  traceRobe();
  ctx.lineWidth = 4.8;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Center cream-ice stole sash + gold trim + core crystal
  fillStrokeRRect(ctx, -10, -64, 20, 82, 5, linGrad(ctx, -10, -64, 10, 18, [
    [0, '#EAF4FC'],
    [0.55, '#BFE6FA'],
    [1, '#75B8DE'],
  ]), INK, 2.8);
  ctx.strokeStyle = '#D7A540';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-10, -2);
  ctx.lineTo(0, 8);
  ctx.lineTo(10, -2);
  ctx.stroke();

  // Sculpted Leather/Gold Mage Belt with sapphire gem
  fillStrokeRRect(ctx, -30, -28, 60, 10, 4, '#244A82', INK, 3.2);
  fillStrokeRRect(ctx, -9, -31, 18, 16, 4, linGrad(ctx, -9, -31, 9, -15, [
    [0, '#F5DFA0'],
    [0.5, '#D79F38'],
    [1, '#824E12'],
  ]), INK, 2.8);
  fillStrokeCircle(ctx, 0, -23, 3.8, '#5CE8FF', INK, 1.5);

  // Lush Organic Royal Arctic Fur Mantle Collar (cloud-puff contour with painted tufts)
  const traceFur = () => {
    ctx.beginPath();
    ctx.moveTo(-36, -68);
    ctx.quadraticCurveTo(-40, -82, -24, -79);
    ctx.quadraticCurveTo(-12, -88, 0, -80);
    ctx.quadraticCurveTo(12, -88, 24, -79);
    ctx.quadraticCurveTo(40, -82, 36, -68);
    ctx.quadraticCurveTo(36, -54, 18, -56);
    ctx.quadraticCurveTo(0, -48, -18, -56);
    ctx.quadraticCurveTo(-36, -54, -36, -68);
    ctx.closePath();
  };
  traceFur();
  ctx.fillStyle = linGrad(ctx, -36, -84, 36, -52, [
    [0, '#EDF6FC'],
    [0.55, '#D4EAF7'],
    [1, '#A5CEE9'],
  ]);
  ctx.fill();
  ctx.save();
  traceFur();
  ctx.clip();
  ctx.fillStyle = 'rgba(130, 182, 222, 0.48)';
  ctx.fillRect(-42, -62, 84, 22);
  ctx.restore();
  traceFur();
  ctx.lineWidth = 4.2;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Crescent gold brooch holding glowing faceted sapphire crystal
  fillStrokeCircle(ctx, 0, -61, 10.5, linGrad(ctx, -8, -69, 8, -53, [
    [0, '#FFF7B5'],
    [0.5, '#F0AE24'],
    [1, '#945208'],
  ]), INK, 2.8);
  drawSmoothCrystal(ctx, 0, -61, 6.5, 8.5, '#4CE8FF', '#FFFFFF', '#1666BD', 2.2);

  // ── 4. Expressive 3/4 Chibi Face, Silver Locks & Curved Archmage Hat ──
  ctx.save();
  ctx.translate(0, -78);
  ctx.rotate(sway * 0.02);

  // Flowing silver-ice side hair locks framing cheeks
  for (const s of [-1, 1] as const) {
    fillStrokePoly(
      ctx,
      [
        [s * 22, -32],
        [s * 36, -12],
        [s * 28, 12],
        [s * 18, -4],
      ],
      s < 0 ? '#EBF7FF' : '#B5D9F5',
      INK,
      3.4,
    );
  }

  // Head
  fillStrokeEllipse(ctx, 0, -24, 28, 27, radGrad(ctx, -7, -34, 4, 30, [
    [0, '#FFF2E0'],
    [0.62, '#F5C69B'],
    [1, '#CC8E64'],
  ]), INK, 4.4);
  fillStrokeEllipse(ctx, 18, -16, 6, 3.5, 'rgba(120, 198, 255, 0.36)', undefined, 0);
  fillStrokeEllipse(ctx, -16, -16, 5, 3, 'rgba(120, 198, 255, 0.25)', undefined, 0);

  // Glowing Arctic-Cyan Eyes & Cool Determined Brows
  drawCartoonEye(ctx, -7, -24, 6.4, 7.4, '#1EA8FF', '#FFFFFF', 0.1);
  drawCartoonEye(ctx, 13, -24, 6.4, 7.4, '#1EA8FF', '#FFFFFF', -0.1);
  drawHeroBrow(ctx, -15, -34, 0, -30.5, 3.8, '#284C7A');
  drawHeroBrow(ctx, 21, -34, 6, -30.5, 3.8, '#284C7A');
  // Calm confident smile
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(4, -13, 5, 0.2, Math.PI * 0.72);
  ctx.stroke();

  // Iconic Curved Frost Archmage Hat (wide sculpted brim + curled wizard apex!)
  const traceBrim = () => {
    ctx.beginPath();
    ctx.moveTo(-50, -36);
    ctx.quadraticCurveTo(0, -54, 50, -36);
    ctx.quadraticCurveTo(0, -26, -50, -36);
    ctx.closePath();
  };
  traceBrim();
  ctx.fillStyle = '#194587';
  ctx.fill();
  ctx.lineWidth = 4.4;
  ctx.strokeStyle = INK;
  ctx.stroke();

  const traceHat = () => {
    ctx.beginPath();
    ctx.moveTo(-48, -36);
    ctx.quadraticCurveTo(0, -48, 48, -36);
    ctx.bezierCurveTo(28, -56, 20, -76, 18, -96);
    ctx.quadraticCurveTo(4, -84, -10, -74);
    ctx.bezierCurveTo(-24, -64, -36, -52, -48, -36);
    ctx.closePath();
  };
  traceHat();
  ctx.fillStyle = '#2B67B2';
  ctx.fill();
  ctx.save();
  traceHat();
  ctx.clip();
  ctx.fillStyle = '#96D5ED';
  ctx.beginPath();
  ctx.ellipse(-12, -62, 26, 24, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#153366';
  ctx.fillRect(8, -98, 44, 68);
  ctx.restore();
  traceHat();
  ctx.lineWidth = 4.6;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Golden Hat Band + Moon-Ice Emblem Crystal
  fillStrokeRRect(ctx, -28, -46, 56, 10, 4, linGrad(ctx, -28, -46, 28, -36, [
    [0, '#F5DFA0'],
    [0.5, '#D79F38'],
    [1, '#824E12'],
  ]), INK, 2.8);
  drawSmoothCrystal(ctx, 0, -43, 8.5, 11.5, '#6AC6E8', '#F2FBFF', '#1C5B9E', 2.6);
  ctx.restore(); // end head/hat

  // ── 5. Orbiting Floating Faceted Ice Shards ──
  drawSmoothCrystal(ctx, -56, -86 - hover * 0.65, 11, 19, '#53BBE3', '#E8F7FC', '#19589E', 3.2);
  drawSmoothCrystal(ctx, -46, -42 + hover * 0.45, 7, 12, '#7CD2F0', '#FFFFFF', '#1F63AD', 2.6);

  // ── 6. Articulated Casting Arm & Ornate Curved Glacial Staff ──
  const castPulse = isAtk && atkP >= 0.36 && atkP <= 0.8;
  const staffTilt = isAtk ? (atkP < 0.36 ? -0.18 : 0.14) : 0.08 + Math.sin(idleT) * 0.03;

  ctx.save();
  ctx.translate(38, -48);
  ctx.rotate(staffTilt);

  // Robed right sleeve & gloved hand holding staff
  fillStrokeRRect(ctx, -18, -6, 24, 15, 6, '#2B67B2', INK, 3.4);
  fillStrokeRRect(ctx, 4, -5, 14, 13, 5, '#E4F2FC', INK, 3);

  // Sculpted twisted silver-wood staff shaft
  fillStrokeRRect(ctx, 6, -68, 9, 122, 4.5, linGrad(ctx, 6, -68, 15, -68, [
    [0, '#EBF6FC'],
    [0.5, '#72A5CF'],
    [1, '#2D4C73'],
  ]), INK, 3.6);
  // Gold crescent cradle framing diamond blizzard crystal
  ctx.strokeStyle = INK;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(10.5, -80, 17, Math.PI * 0.18, Math.PI * 0.82);
  ctx.stroke();
  ctx.strokeStyle = '#EBC45B';
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.arc(10.5, -80, 17, Math.PI * 0.18, Math.PI * 0.82);
  ctx.stroke();

  // Blizzard Core Crystal + Radiant Frost Nova Burst on cast!
  drawGlow(
    ctx,
    10.5,
    -84,
    castPulse ? 60 : 32,
    castPulse ? 'rgba(116, 212, 245, 0.92)' : 'rgba(84, 192, 232, 0.75)',
    'rgba(84, 192, 232, 0)',
  );
  drawSmoothCrystal(
    ctx,
    10.5,
    -84,
    castPulse ? 18 : 13.5,
    castPulse ? 25 : 19,
    '#52BCE8',
    '#F5FCFF',
    '#1A5AA3',
    3.6,
  );
  if (castPulse) {
    drawSparkleStar(ctx, 10.5, -84, 34, '#FFFFFF');
    drawSparkleStar(ctx, -12, -104, 13, '#A8F4FF');
    drawSparkleStar(ctx, 32, -98, 11, '#FFE885');
  } else {
    drawSparkleStar(ctx, 10.5, -106, 9, '#EBFDFF');
  }
  ctx.restore(); // end staff arm

  ctx.restore(); // end outer
}

export function renderVectorHero256(
  heroId: HeroId,
  state: HeroAnimState,
  frameIdx: number,
  flashWhite = false,
): HTMLCanvasElement {
  const [c, ctx] = makeVectorCanvas(VECTOR_SIZE);
  const f = Math.max(0, Math.round(frameIdx));
  if (heroId === 'knight') drawHeroKnight(ctx, state, f);
  else if (heroId === 'ranger') drawHeroRanger(ctx, state, f);
  else drawHeroFrostMage(ctx, state, f);
  return flashWhite ? applyHitFlash(c, '#fff6d6') : c;
}
