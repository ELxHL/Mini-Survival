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

function drawHeroKnight(ctx: CanvasRenderingContext2D, state: HeroAnimState, f: number) {
  const bob =
    state === 'walk'
      ? Math.abs(Math.sin((f / 15) * Math.PI * 2)) * -10
      : state === 'attack'
        ? Math.sin((f / 30) * Math.PI) * -8
        : Math.sin((f / 10) * Math.PI * 2) * 3.5;
  const stride = state === 'walk' ? Math.sin((f / 15) * Math.PI * 2) * 14 : 0;
  const atkP = state === 'attack' ? f / 29 : 0;
  const swingAng =
    state === 'attack'
      ? atkP < 0.35
        ? -1.1 - atkP * 1.4
        : atkP < 0.65
          ? -1.55 + ((atkP - 0.35) / 0.3) * 2.85
          : 1.3 - ((atkP - 0.65) / 0.35) * 1.3
      : Math.sin((f / 10) * Math.PI * 2) * 0.08;

  const dieAlpha = state === 'die' ? Math.max(0.25, 1 - f * 0.16) : 1;
  ctx.save();
  ctx.globalAlpha = dieAlpha;
  drawSoftShadow(ctx, 128, 224, state === 'die' ? 76 : 60, 15, 0.36);
  ctx.translate(128, state === 'die' ? 206 : 196 + bob);
  if (state === 'die') {
    ctx.rotate(Math.min(Math.PI * 0.48, f * 0.42));
    ctx.translate(0, -18);
  }

  // Flowing royal crimson cape with golden hem
  const capeSway = Math.sin((f / 10) * Math.PI * 2) * 10 + (state === 'walk' ? 14 : 0);
  fillStrokePoly(
    ctx,
    [[-16, -68], [-62 - capeSway * 0.5, 14], [-24, 22], [8, -10]],
    linGrad(ctx, -60, -68, 4, 22, [[0, '#ff6e63'], [0.55, '#c92828'], [1, '#701010']]),
    INK,
    4.5,
  );
  // Gold cape trim line
  ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-54 - capeSway * 0.42, 8); ctx.lineTo(-22, 14); ctx.stroke();

  // Armored Greaves & Gold Knee Caps
  for (const [lx, off] of [[-29, -stride], [7, stride]] as const) {
    fillStrokeRRect(ctx, lx + off, -14, 22, 36, 9, linGrad(ctx, lx, -14, lx + 22, 22, [[0, '#f5f8ff'], [1, '#6f84a3']]), INK, 4.2, true);
    fillStrokeRRect(ctx, lx + off - 1, -2, 24, 9, 4, '#ffd447', INK, 2.8);
  }

  // Sun-forged White-Silver & Gold Chestplate
  fillStrokeRRect(ctx, -35, -78, 70, 70, 22, linGrad(ctx, -35, -78, 35, -8, [
    [0, '#ffffff'], [0.45, '#d5e0f0'], [1, '#7084a3'],
  ]), INK, 4.8, true);
  // Royal belt & buckle
  fillStrokeRRect(ctx, -35, -24, 70, 12, 5, '#663c1c', INK, 3.4);
  fillStrokeRRect(ctx, -10, -26, 20, 16, 4, '#ffd859', INK, 3);
  // Golden chest sun emblem
  fillStrokePoly(ctx, [[-26, -70], [26, -70], [16, -28], [0, -16], [-16, -28]],
    linGrad(ctx, 0, -70, 0, -16, [[0, '#fff7ad'], [0.5, '#f0b024'], [1, '#995c08']]), INK, 3.6);
  fillStrokeCircle(ctx, 0, -47, 9.5, radGrad(ctx, -3, -50, 2, 10, [[0, '#ffd4d1'], [0.45, '#ff4d42'], [1, '#911212']]), INK, 2.6);

  // Glossy Layered Pauldrons with Rivets
  for (const s of [-1, 1] as const) {
    fillStrokeEllipse(ctx, s * 40, -64, 22, 19, radGrad(ctx, s * 36, -70, 3, 24, [
      [0, '#fff9cc'], [0.5, '#f2b82e'], [1, '#995c08'],
    ]), INK, 4.4);
    fillStrokeCircle(ctx, s * 44, -58, 3.2, '#ffffff', INK, 1.8);
  }

  // Heroic Helm & Expressive Determined Eyes
  fillStrokeEllipse(ctx, 0, -106, 35, 33, radGrad(ctx, -10, -118, 4, 38, [
    [0, '#ffffff'], [0.5, '#dce5f2'], [1, '#7589a8'],
  ]), INK, 4.8);
  // Dramatic Crimson Plume
  ctx.beginPath();
  ctx.moveTo(-6, -136);
  ctx.bezierCurveTo(-52, -168, -62, -116, -28, -110);
  ctx.quadraticCurveTo(-20, -124, -6, -136);
  ctx.closePath();
  ctx.fillStyle = linGrad(ctx, -48, -160, -10, -114, [[0, '#ff948a'], [0.5, '#d9322c'], [1, '#781212']]);
  ctx.fill(); ctx.lineWidth = 4.2; ctx.strokeStyle = INK; ctx.stroke();
  // Golden visor brow & warm face slit
  fillStrokeRRect(ctx, -22, -112, 44, 22, 9, '#ffeed4', INK, 3.5);
  drawCartoonEye(ctx, -7, -101, 6.2, 7.2, '#2473d9', '#ffffff', 0.14);
  drawCartoonEye(ctx, 11, -101, 6.2, 7.2, '#2473d9', '#ffffff', -0.14);
  drawHeroBrow(ctx, -15, -109, -2, -106, 3.8);
  drawHeroBrow(ctx, 19, -109, 6, -106, 3.8);
  // Crown browband with ruby
  fillStrokeRRect(ctx, -30, -126, 60, 11, 5, linGrad(ctx, -30, -126, 30, -115, [
    [0, '#fff7b0'], [0.5, '#f0b024'], [1, '#9c6009'],
  ]), INK, 3.6);
  fillStrokeCircle(ctx, 0, -120, 4.5, '#ff4747', INK, 2);

  // Left Hand: Radiant Heater Shield
  fillStrokePoly(ctx, [[-66, -64], [-22, -64], [-22, -14], [-44, 10], [-66, -14]],
    linGrad(ctx, -66, -64, -22, 8, [[0, '#fff9cc'], [0.5, '#f0b228'], [1, '#9e6008']]), INK, 4.6);
  fillStrokePoly(ctx, [[-57, -55], [-31, -55], [-31, -19], [-44, -4], [-57, -19]],
    linGrad(ctx, -57, -55, -31, -4, [[0, '#ff736b'], [1, '#991818']]), INK, 2.8);
  drawSparkleStar(ctx, -44, -33, 11, '#fff7c4');

  // Right Hand: Sunburst Broadsword + Slash Crescent VFX
  ctx.save();
  ctx.translate(40, -42);
  ctx.rotate(swingAng);
  if (state === 'attack' && atkP >= 0.36 && atkP <= 0.72) {
    drawGlow(ctx, 22, -38, 60, 'rgba(255, 228, 102, 0.78)');
    ctx.strokeStyle = 'rgba(255, 245, 168, 0.94)';
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.arc(-10, 0, 76, -Math.PI * 0.65, Math.PI * 0.12);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  fillStrokePoly(ctx, [[-9, -14], [-7, -92], [0, -112], [7, -92], [9, -14]],
    linGrad(ctx, -9, -108, 9, -14, [[0, '#ffffff'], [0.5, '#cce8ff'], [1, '#6687b0']]), INK, 4.2);
  // Central fuller line
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(0, -96); ctx.lineTo(0, -22); ctx.stroke();
  fillStrokeRRect(ctx, -22, -18, 44, 11, 5, linGrad(ctx, -22, -18, 22, -7, [[0, '#fff5a6'], [1, '#c98812']]), INK, 3.8);
  fillStrokeRRect(ctx, -5, -7, 10, 22, 4, '#6b3e1c', INK, 3.2);
  fillStrokeCircle(ctx, 0, 17, 7.5, '#ffd147', INK, 3);
  ctx.restore();

  ctx.restore();
}

function drawHeroRanger(ctx: CanvasRenderingContext2D, state: HeroAnimState, f: number) {
  const bob =
    state === 'walk'
      ? Math.abs(Math.sin((f / 15) * Math.PI * 2)) * -10
      : state === 'attack'
        ? -4
        : Math.sin((f / 10) * Math.PI * 2) * 3.5;
  const stride = state === 'walk' ? Math.sin((f / 15) * Math.PI * 2) * 16 : 0;
  const atkP = state === 'attack' ? f / 29 : 0;
  const pull = state === 'attack' ? (atkP < 0.55 ? atkP * 40 : Math.max(0, (1 - atkP) * 36)) : 0;
  const dieAlpha = state === 'die' ? Math.max(0.25, 1 - f * 0.16) : 1;

  ctx.save();
  ctx.globalAlpha = dieAlpha;
  drawSoftShadow(ctx, 128, 224, state === 'die' ? 70 : 54, 14, 0.34);
  ctx.translate(128, state === 'die' ? 206 : 196 + bob);
  if (state === 'die') {
    ctx.rotate(Math.min(Math.PI * 0.48, f * 0.42));
    ctx.translate(0, -18);
  }

  // Quiver of feathered arrows peeking behind shoulder
  fillStrokeRRect(ctx, -38, -94, 18, 44, 6, '#754621', INK, 3.8);
  fillStrokePoly(ctx, [[-34, -94], [-42, -110], [-28, -98]], '#ffe066', INK, 2.5);
  fillStrokePoly(ctx, [[-26, -94], [-24, -112], [-18, -96]], '#80f593', INK, 2.5);

  // Fluttering golden scarf tail
  const sway = Math.sin((f / 10) * Math.PI * 2) * 10;
  fillStrokePoly(ctx, [[-12, -72], [-68, -56 + sway], [-56, -34 + sway], [-10, -56]],
    linGrad(ctx, -68, -56, -10, -38, [[0, '#ffe473'], [1, '#cf7d10']]), INK, 4.2);

  // Tall ranger leather boots with cuffs
  for (const [lx, off] of [[-25, -stride], [7, stride]] as const) {
    fillStrokeRRect(ctx, lx + off, -14, 19, 36, 8, linGrad(ctx, lx, -14, lx + 19, 22, [[0, '#9e6231'], [1, '#4a2a14']]), INK, 4.2, true);
    fillStrokeRRect(ctx, lx + off - 1, -14, 21, 9, 4, '#c7884a', INK, 2.8);
  }

  // Agile Emerald Tunic + leather shoulder guard
  fillStrokePoly(ctx, [[-34, -10], [-25, -76], [25, -76], [34, -10]],
    linGrad(ctx, 0, -76, 0, -10, [[0, '#80f287'], [0.5, '#30a145'], [1, '#195724']]), INK, 4.8);
  fillStrokeEllipse(ctx, -24, -64, 16, 13, '#8f5829', INK, 3.8);
  fillStrokeRRect(ctx, -30, -32, 60, 12, 5, '#7a4921', INK, 3.6);
  fillStrokeRRect(ctx, -9, -35, 18, 17, 4, '#ffd859', INK, 3);

  // Rounded Face, Hair Fringe, Rosy Cheeks, Determined Brows
  fillStrokeEllipse(ctx, 0, -102, 32, 30, radGrad(ctx, -8, -112, 4, 32, [
    [0, '#ffeed9'], [0.65, '#f5c79d'], [1, '#cc9064'],
  ]), INK, 4.8);
  fillStrokeEllipse(ctx, 18, -94, 7.5, 4.2, 'rgba(245, 110, 100, 0.38)', undefined, 0);
  drawCartoonEye(ctx, -3, -102, 6.2, 7.2, '#1d5428', '#ffffff', 0.1);
  drawCartoonEye(ctx, 16, -102, 6, 7.2, '#1d5428', '#ffffff', -0.1);
  drawHeroBrow(ctx, -11, -112, 2, -108, 3.8, '#3b2416');
  drawHeroBrow(ctx, 23, -112, 10, -108, 3.8, '#3b2416');
  // Confident smirk
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(8, -91, 6, 0.15, Math.PI * 0.72); ctx.stroke();

  // Swept Forest Hood + Golden Feather
  ctx.beginPath();
  ctx.moveTo(-38, -102);
  ctx.quadraticCurveTo(-18, -156, 38, -112);
  ctx.quadraticCurveTo(0, -124, -38, -102);
  ctx.closePath();
  ctx.fillStyle = linGrad(ctx, 0, -146, 0, -102, [[0, '#8ff595'], [0.5, '#309c44'], [1, '#195424']]);
  ctx.fill(); ctx.lineWidth = 4.6; ctx.strokeStyle = INK; ctx.stroke();
  fillStrokeEllipse(ctx, -26, -134, 18, 7.5, '#ffe066', INK, 3.2, -0.5);

  // Golden Greatbow + Energy Arrow
  const bx = 42;
  ctx.lineWidth = 13;
  ctx.strokeStyle = INK;
  ctx.beginPath(); ctx.arc(bx - 16, -48, 43, -Math.PI * 0.44, Math.PI * 0.44); ctx.stroke();
  ctx.lineWidth = 6.5;
  ctx.strokeStyle = '#ffd147';
  ctx.beginPath(); ctx.arc(bx - 16, -48, 43, -Math.PI * 0.44, Math.PI * 0.44); ctx.stroke();

  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#fff9eb';
  ctx.beginPath();
  ctx.moveTo(bx - 6, -89);
  ctx.lineTo(bx - 12 - pull, -48);
  ctx.lineTo(bx - 6, -7);
  ctx.stroke();

  if (state === 'attack' && atkP >= 0.48 && atkP <= 0.72) {
    drawGlow(ctx, bx + 48, -48, 44, 'rgba(130, 255, 148, 0.85)');
    drawSparkleStar(ctx, bx + 48, -48, 30, '#e8ffea');
  } else {
    fillStrokeRRect(ctx, bx - 12 - pull, -52, 58, 7, 3, '#f2d9b6', INK, 2.8);
    fillStrokePoly(ctx, [[bx + 42 - pull, -62], [bx + 62 - pull, -48], [bx + 42 - pull, -34]],
      '#78f582', INK, 3.2);
  }

  ctx.restore();
}

function drawHeroFrostMage(ctx: CanvasRenderingContext2D, state: HeroAnimState, f: number) {
  const hover = Math.sin((f / 10) * Math.PI * 2) * 6;
  const atkP = state === 'attack' ? f / 29 : 0;
  const dieAlpha = state === 'die' ? Math.max(0.25, 1 - f * 0.16) : 1;

  ctx.save();
  ctx.globalAlpha = dieAlpha;
  drawSoftShadow(ctx, 128, 224, state === 'die' ? 72 : 52, 14, 0.32);
  ctx.translate(128, state === 'die' ? 206 : 190 + hover);
  if (state === 'die') {
    ctx.rotate(Math.min(Math.PI * 0.48, f * 0.42));
    ctx.translate(0, -18);
  }

  // Soft glacial halo ring behind Mage
  if (state !== 'die') {
    drawGlow(ctx, 0, -68, 82, 'rgba(92, 224, 255, 0.32)');
    ctx.save();
    ctx.strokeStyle = 'rgba(155, 240, 255, 0.78)';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(0, -76, 58, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Floating Glacial Robe + Gold Hem Trim
  fillStrokePoly(ctx, [[-40, 18], [-25, -72], [25, -72], [40, 18]],
    linGrad(ctx, 0, -72, 0, 18, [[0, '#b5eeff'], [0.45, '#2b7de0'], [1, '#163a75']]), INK, 4.8);
  fillStrokeRRect(ctx, -36, 4, 72, 10, 4, '#ffd859', INK, 2.8);
  // White royal fur mantle & gold sash
  fillStrokeRRect(ctx, -34, -74, 68, 20, 10, linGrad(ctx, -34, -74, 34, -54, [
    [0, '#ffffff'], [1, '#c9e6ff'],
  ]), INK, 4, true);
  fillStrokeRRect(ctx, -9, -56, 18, 66, 6, '#e6faff', INK, 2.6);
  drawSmoothCrystal(ctx, 0, -60, 8, 10, '#4be8ff', '#ffffff', '#1969bf', 2.4);

  // Head + Expressive Glowing Ice Eyes
  fillStrokeEllipse(ctx, 0, -102, 31, 30, radGrad(ctx, -8, -112, 4, 32, [
    [0, '#ffeed9'], [0.65, '#f5c79d'], [1, '#cc9064'],
  ]), INK, 4.8);
  fillStrokeEllipse(ctx, 18, -94, 7, 4, 'rgba(130, 195, 255, 0.42)', undefined, 0);
  drawCartoonEye(ctx, -3, -102, 6.2, 7.2, '#24b3ff', '#ffffff', 0.08);
  drawCartoonEye(ctx, 15, -102, 6.2, 7.2, '#24b3ff', '#ffffff', -0.08);
  drawHeroBrow(ctx, -11, -112, 2, -109, 3.6, '#2e4e7a');
  drawHeroBrow(ctx, 22, -112, 10, -109, 3.6, '#2e4e7a');

  // Sweeping Frost Archmage Hat with Curved Tip & Gold Band
  ctx.beginPath();
  ctx.moveTo(-46, -114);
  ctx.quadraticCurveTo(0, -124, 46, -114);
  ctx.quadraticCurveTo(22, -140, 12, -172);
  ctx.quadraticCurveTo(-18, -148, -46, -114);
  ctx.closePath();
  ctx.fillStyle = linGrad(ctx, 0, -172, 0, -112, [[0, '#e6faff'], [0.45, '#3b94eb'], [1, '#1a4280']]);
  ctx.fill(); ctx.lineWidth = 4.6; ctx.strokeStyle = INK; ctx.stroke();
  fillStrokeRRect(ctx, -28, -125, 56, 10, 4, '#ffd859', INK, 2.8);
  drawSmoothCrystal(ctx, 0, -122, 9, 12, '#8cf0ff', '#ffffff', '#1969bf', 2.8);

  // Flanking floating ice shards
  drawSmoothCrystal(ctx, -56, -84 - hover * 0.6, 11, 19, '#5ad9ff', '#e8fcff', '#1666bd', 3.2);

  // Frost Staff + Casting Nova
  const sx = 46;
  fillStrokeRRect(ctx, sx - 5, -110, 10, 118, 5, linGrad(ctx, sx - 5, -110, sx + 5, -110, [
    [0, '#e6f7ff'], [0.5, '#78b0e0'], [1, '#315482'],
  ]), INK, 4);
  const castPulse = state === 'attack' && atkP >= 0.4 && atkP <= 0.78;
  drawGlow(ctx, sx, -122, castPulse ? 52 : 28, 'rgba(92, 224, 255, 0.88)');
  drawSmoothCrystal(ctx, sx, -122, castPulse ? 19 : 14, castPulse ? 26 : 20, '#54e0ff', '#ffffff', '#196bc2', 3.8);
  if (castPulse) {
    drawSparkleStar(ctx, sx, -122, 32, '#ffffff');
  }

  ctx.restore();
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
