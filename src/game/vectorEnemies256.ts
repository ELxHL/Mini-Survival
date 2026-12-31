/**
 * Modern Casual 2D Stylized / Cartoon Vector Enemy Art Engine (256×256).
 * Inspired by modern Gold Tower Defense / Kingdom Rush casual 2D art:
 *   - Bold warm rounded ink outlines, layered multi-stop cel gradients, rim highlights
 *   - Expressive faces (furrowed brows, fangs, snouts, tusks, glowing visors)
 *   - Sturdy limbs, armor plates, feathered headdresses, webbed dragon wings
 *
 * 10 distinct archetypes:
 *   coral (Jelly Slime), amber (Bandit Goblin), boar (Armored War-Boar),
 *   shaman (Tribal Tiki Shaman), lizard (Scale-Stalker), teal (Iron Brute Orc),
 *   troll (Mossy Boulder Giant), knight (Dark Horned Knight),
 *   violet (Floating Rune Golem), wyvern (Crimson Winged Dragon Boss)
 */

import type { PixelEnemyKey, SpriteAnimState } from './pixelSprites';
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

function drawBrow(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, w = 5.5, col = INK) {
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

function drawDieBurst(ctx: CanvasRenderingContext2D, f: number, col: string) {
  const t = Math.min(1, f / 4);
  ctx.save();
  ctx.globalAlpha = 1 - t * 0.85;
  drawGlow(ctx, 128, 168, 34 + t * 58, `${col}cc`, `${col}00`);
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI * 2) / 8 + t * 0.35;
    const dist = 16 + t * 66;
    fillStrokeCircle(ctx, 128 + Math.cos(ang) * dist, 168 + Math.sin(ang) * dist * 0.72, 13 * (1 - t * 0.55), col, INK, 2.5);
  }
  drawSparkleStar(ctx, 128, 168, 46 * (1 - t * 0.58), '#fff9db');
  ctx.restore();
}

function drawSlime(ctx: CanvasRenderingContext2D, state: SpriteAnimState, f: number) {
  const hop = state === 'walk' ? Math.abs(Math.sin((f / 15) * Math.PI * 2)) : Math.sin((f / 15) * Math.PI * 2) * 0.35;
  const sx = 1.09 - hop * 0.16;
  const sy = 0.91 + hop * 0.21;
  drawSoftShadow(ctx, 128, 218, 66 * sx, 16, 0.32);
  ctx.save();
  ctx.translate(128, 216 - hop * 28);
  ctx.scale(sx, sy);

  // Side gelatinous splash nubs
  fillStrokeEllipse(ctx, -56, -12, 16, 12, '#d93832', INK, 4.2, -0.3);
  fillStrokeEllipse(ctx, 56, -10, 14, 11, '#d93832', INK, 4.2, 0.3);

  // Main glossy coral jelly dome with crisp 3-band cel shading
  const traceDome = () => {
    ctx.beginPath();
    ctx.moveTo(-64, 0);
    ctx.bezierCurveTo(-72, -62, -46, -112, 0, -114);
    ctx.bezierCurveTo(46, -112, 72, -62, 64, 0);
    ctx.quadraticCurveTo(0, 14, -64, 0);
    ctx.closePath();
  };
  traceDome();
  ctx.fillStyle = radGrad(ctx, -20, -78, 8, 102, [
    [0, '#ffc7b8'],
    [0.4, '#ff5e4d'],
    [0.82, '#cc272c'],
    [1, '#6e101c'],
  ]);
  ctx.fill();
  ctx.save();
  traceDome();
  ctx.clip();
  // Hard cool plum-crimson lower belly cel shade
  ctx.fillStyle = 'rgba(110, 14, 34, 0.36)';
  ctx.beginPath();
  ctx.ellipse(12, 10, 74, 38, -0.1, 0, Math.PI * 2);
  ctx.fill();
  // Inner suspended floating bubbles + heart core
  fillStrokeCircle(ctx, -30, -28, 8.5, 'rgba(255,228,220,0.52)', undefined, 0);
  fillStrokeCircle(ctx, 26, -18, 6, 'rgba(255,228,220,0.48)', undefined, 0);
  fillStrokeCircle(ctx, 16, -68, 5, 'rgba(255,240,235,0.45)', undefined, 0);
  // Warm sunlit top-left rim arc + cool lower bounce light
  ctx.strokeStyle = 'rgba(255, 240, 214, 0.65)';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(-4, -56, 48, Math.PI * 1.08, Math.PI * 1.56); ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 196, 168, 0.42)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, -16, 52, 0.35, Math.PI - 0.35); ctx.stroke();
  ctx.restore();
  traceDome();
  ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();

  // Bold wet specular pill highlights
  fillStrokeEllipse(ctx, -24, -78, 22, 9.5, 'rgba(255,255,255,0.82)', undefined, 0, -0.46);
  fillStrokeCircle(ctx, -2, -94, 5.2, 'rgba(255,255,255,0.88)', undefined, 0);

  // Expressive angry-cute slime face
  drawCartoonEye(ctx, -18, -44, 11, 12.5, '#2b0d14');
  drawCartoonEye(ctx, 20, -44, 11, 12.5, '#2b0d14');
  drawBrow(ctx, -30, -61, -8, -55, 4.8);
  drawBrow(ctx, 32, -61, 10, -55, 4.8);
  // Wide cheeky mouth
  fillStrokeEllipse(ctx, 1, -22, 12, 7.5, '#590d14', INK, 3.2);
  fillStrokeEllipse(ctx, 1, -18, 7, 3.5, '#ff8585', undefined, 0);
  ctx.restore();
}

function drawGoblin(ctx: CanvasRenderingContext2D, state: SpriteAnimState, f: number) {
  const step = state === 'walk' ? Math.sin((f / 15) * Math.PI * 2) * 15 : 0;
  const bob = state === 'walk' ? Math.abs(Math.sin((f / 15) * Math.PI * 2)) * -10 : Math.sin((f / 15) * Math.PI * 2) * 3;
  drawSoftShadow(ctx, 128, 220, 50, 14, 0.34);
  ctx.save();
  ctx.translate(128, 194 + bob);

  // Leather boots
  fillStrokeRRect(ctx, -28 - step, 6, 22, 22, 9, linGrad(ctx, -28, 6, -6, 28, [[0, '#996234'], [1, '#472914']]), INK, 4.2, true);
  fillStrokeRRect(ctx, 6 + step, 6, 22, 22, 9, linGrad(ctx, 6, 6, 28, 28, [[0, '#996234'], [1, '#472914']]), INK, 4.2, true);

  // Fluttering red bandit scarf tail
  fillStrokePoly(ctx, [[-14, -40], [-56, -24], [-46, -6], [-12, -26]], linGrad(ctx, -56, -24, -12, -16, [[0, '#ff6b54'], [1, '#a61c14']]), INK, 3.8);

  // Chunky amber-gold tunic + belt buckle
  fillStrokePoly(ctx, [[-30, 8], [-24, -38], [24, -38], [30, 8]],
    linGrad(ctx, 0, -38, 0, 8, [[0, '#ffde6b'], [0.55, '#e0981f'], [1, '#8c5308']]), INK, 4.6);
  fillStrokeRRect(ctx, -28, -12, 56, 11, 4, '#5e381c', INK, 3.2);
  fillStrokeRRect(ctx, -8, -14, 16, 15, 4, '#ffe266', INK, 2.8);

  // Arms holding spiked wooden buckler & serrated dagger
  fillStrokeCircle(ctx, -38, -18, 16, linGrad(ctx, -50, -30, -26, -6, [[0, '#b57b47'], [1, '#613c1d']]), INK, 4);
  fillStrokeCircle(ctx, -38, -18, 6, '#dce6f5', INK, 2.5);
  fillStrokePoly(ctx, [[34, -14], [48, -28], [76, -54], [62, -24], [44, -4]],
    linGrad(ctx, 36, -52, 72, -10, [[0, '#f5fbff'], [0.5, '#a8b8cf'], [1, '#55657d']]), INK, 3.8);
  fillStrokeRRect(ctx, 28, -18, 16, 9, 4, '#7a4921', INK, 3);

  // Big pointy goblin ears with pink inner lobe
  fillStrokePoly(ctx, [[-30, -80], [-76, -96], [-36, -54]], '#60A842', INK, 4.4);
  fillStrokePoly(ctx, [[-36, -74], [-62, -84], [-38, -62]], '#EDA092', undefined, 0);
  fillStrokePoly(ctx, [[30, -80], [76, -96], [36, -54]], '#60A842', INK, 4.4);
  fillStrokePoly(ctx, [[36, -74], [62, -84], [38, -62]], '#EDA092', undefined, 0);

  // Expressive head + pointed nose + toothy grin
  fillStrokeEllipse(ctx, 0, -72, 40, 34, radGrad(ctx, -12, -86, 5, 42, [
    [0, '#9AD164'], [0.55, '#549E3B'], [1, '#265E1E'],
  ]), INK, 4.8);
  // Crimson bandit bandana
  fillStrokeRRect(ctx, -39, -98, 78, 20, 10, linGrad(ctx, -38, -98, 38, -78, [
    [0, '#ff7d47'], [0.5, '#d93821'], [1, '#7a1510'],
  ]), INK, 4.2, true);
  // Eyes & furrowed brows
  drawCartoonEye(ctx, -14, -70, 9.5, 10.5, '#ff4d2e', '#fffdf5', 0.16);
  drawCartoonEye(ctx, 14, -70, 9.5, 10.5, '#ff4d2e', '#fffdf5', -0.16);
  drawBrow(ctx, -26, -86, -4, -78, 5);
  drawBrow(ctx, 26, -86, 4, -78, 5);
  // Hooked cartoon nose
  fillStrokeEllipse(ctx, 0, -58, 8, 6.5, '#5cc242', INK, 3);
  // Mischievous toothy grin
  fillStrokePoly(ctx, [[-18, -50], [18, -50], [12, -40], [-12, -40]], '#3b1512', INK, 3);
  fillStrokePoly(ctx, [[-11, -50], [-7, -43], [-3, -50]], '#fffdf5', undefined, 0);
  fillStrokePoly(ctx, [[3, -50], [7, -43], [11, -50]], '#fffdf5', undefined, 0);
  ctx.restore();
}

function drawBoar(ctx: CanvasRenderingContext2D, state: SpriteAnimState, f: number) {
  const bob = state === 'walk' ? Math.abs(Math.sin((f / 15) * Math.PI * 2)) * -9 : Math.sin((f / 15) * Math.PI * 2) * 2.5;
  const stride = state === 'walk' ? Math.sin((f / 15) * Math.PI * 2) * 14 : 0;
  drawSoftShadow(ctx, 128, 220, 72, 16, 0.36);
  ctx.save();
  ctx.translate(128, 184 + bob);

  // Curly tail
  ctx.strokeStyle = INK; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(-64, -18); ctx.bezierCurveTo(-88, -30, -82, -52, -68, -42); ctx.stroke();
  ctx.strokeStyle = '#c47b5a'; ctx.lineWidth = 3.5; ctx.stroke();

  // Four stout armored legs & dark hooves
  for (const [lx, off, shade] of [[-46, -stride, '#522c1d'], [-22, stride * 0.7, '#75412c'], [16, stride, '#522c1d'], [38, -stride * 0.7, '#75412c']] as const) {
    fillStrokeRRect(ctx, lx, 2, 19, 32, 7, shade, INK, 4);
    fillStrokeRRect(ctx, lx - 1, 22, 21, 12, 4, '#291c18', INK, 3.2);
  }

  // Spiky bristle mohawk ridge
  fillStrokePoly(ctx, [[-44, -46], [-32, -74], [-18, -56], [-4, -80], [10, -56], [24, -76], [34, -48]],
    linGrad(ctx, 0, -80, 0, -48, [[0, '#593326'], [1, '#26140f']]), INK, 4.2);

  // Muscular furry barrel body
  fillStrokeEllipse(ctx, -4, -18, 66, 48, radGrad(ctx, -20, -38, 10, 72, [
    [0, '#d18e66'], [0.48, '#8a4f33'], [1, '#422014'],
  ]), INK, 5.2);

  // Sculpted riveted steel war-saddle plate + leather straps
  fillStrokeRRect(ctx, -44, -56, 62, 42, 14, linGrad(ctx, -44, -56, -44, -14, [
    [0, '#b8c7db'], [0.48, '#5f728c'], [1, '#2d394a'],
  ]), INK, 4.5, true);
  fillStrokeRRect(ctx, -38, -16, 12, 44, 5, '#59341d', INK, 3);
  fillStrokeRRect(ctx, -4, -16, 12, 44, 5, '#59341d', INK, 3);
  for (const [rx, ry] of [[-32, -44], [6, -44], [-32, -26], [6, -26]] as const) {
    fillStrokeCircle(ctx, rx, ry, 3.5, '#ffe066', INK, 1.8);
  }

  // Ear
  fillStrokePoly(ctx, [[12, -52], [22, -76], [36, -54]], '#99583b', INK, 4);
  // Fierce snout & big curved ivory tusks
  fillStrokeEllipse(ctx, 56, -4, 22, 18, linGrad(ctx, 40, -18, 74, 12, [[0, '#ffc4b8'], [1, '#ba6d5f']]), INK, 4.5);
  fillStrokeEllipse(ctx, 50, -6, 3.8, 6, '#361412', undefined, 0);
  fillStrokeEllipse(ctx, 64, -6, 3.8, 6, '#361412', undefined, 0);
  // Twin curved ivory war-tusks
  fillStrokePoly(ctx, [[32, 4], [74, -22], [58, -36], [42, 14]], '#fff9e6', INK, 4);
  fillStrokePoly(ctx, [[16, 8], [46, -12], [28, 16]], '#f2e8cc', INK, 3.5);
  // Fiery angry eye
  drawCartoonEye(ctx, 28, -26, 8.5, 9.5, '#ff4030', '#fff7d6', -0.26);
  drawBrow(ctx, 18, -42, 42, -32, 5.5);
  ctx.restore();
}

function drawShaman(ctx: CanvasRenderingContext2D, state: SpriteAnimState, f: number) {
  const bob = Math.sin((f / 15) * Math.PI * 2) * 5;
  drawSoftShadow(ctx, 128, 222, 54, 14, 0.34);
  ctx.save();
  ctx.translate(128, 194 + bob);

  // Bare feet under fringe
  fillStrokeEllipse(ctx, -18, 20, 14, 8, '#855336', INK, 3.8);
  fillStrokeEllipse(ctx, 18, 20, 14, 8, '#855336', INK, 3.8);

  // Layered tribal woven poncho with zigzag gold trim
  fillStrokePoly(ctx, [[-44, 16], [-32, -52], [32, -52], [44, 16]],
    linGrad(ctx, 0, -52, 0, 16, [[0, '#c472ed'], [0.55, '#6e2899'], [1, '#34114d']]), INK, 4.8);
  fillStrokePoly(ctx, [[-38, 2], [-22, -12], [-8, 2], [8, -12], [22, 2], [38, -12], [42, 14], [-42, 14]],
    '#ffcb3d', INK, 3);
  // Bone bead necklace
  for (let i = -2; i <= 2; i++) {
    fillStrokeEllipse(ctx, i * 10, -40 + Math.abs(i) * -3, 5, 7, '#fff6de', INK, 2.2);
  }

  // Dramatic multi-layered feathered headdress
  const feathers: ReadonlyArray<readonly [number, number, string, number]> = [
    [-40, -96, '#ff4d4d', -0.78],
    [-22, -108, '#ff9c33', -0.36],
    [0, -112, '#ffe852', 0],
    [22, -108, '#4BB87E', 0.36],
    [40, -96, '#48A6DF', 0.78],
  ];
  for (const [fx, fy, col, tilt] of feathers) {
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(tilt);
    fillStrokeEllipse(ctx, 0, -28, 12, 30, linGrad(ctx, 0, -56, 0, 0, [[0, '#ffffff'], [0.22, col], [1, '#4a211c']]), INK, 3.8);
    ctx.restore();
  }

  // Carved wooden tiki mask with paint stripes & horns
  fillStrokeRRect(ctx, -38, -110, 76, 68, 22, linGrad(ctx, -38, -110, 38, -42, [
    [0, '#f5d29c'], [0.5, '#b87639'], [1, '#5e3415'],
  ]), INK, 4.8, true);
  // Painted red war-stripes
  fillStrokeRRect(ctx, -28, -98, 56, 8, 4, '#e03e2d', undefined, 0);
  fillStrokeRRect(ctx, -20, -64, 40, 12, 4, '#241410', INK, 2.8);
  for (const tx of [-12, 0, 12]) {
    fillStrokeRRect(ctx, tx - 3.5, -62, 7, 8, 2, '#fff9e6', undefined, 0);
  }
  // Glowing hypnotic mask eyes
  drawGlow(ctx, -16, -82, 16, 'rgba(255, 228, 77, 0.55)');
  drawGlow(ctx, 16, -82, 16, 'rgba(255, 228, 77, 0.55)');
  drawCartoonEye(ctx, -16, -82, 9.5, 10, '#ffe047', '#ffffff', 0.2);
  drawCartoonEye(ctx, 16, -82, 9.5, 10, '#ffe047', '#ffffff', -0.2);

  // Totem staff with floating emerald spirit orb
  fillStrokeRRect(ctx, 48, -98, 12, 114, 6, linGrad(ctx, 48, -98, 60, -98, [[0, '#a66b3c'], [1, '#522f14']]), INK, 4);
  fillStrokeRRect(ctx, 42, -92, 24, 10, 4, '#ffd859', INK, 2.8);
  drawGlow(ctx, 54, -112, 34, 'rgba(72, 198, 134, 0.72)');
  drawSmoothCrystal(ctx, 54, -112, 15, 20, '#46B87E', '#E3FAEE', '#186640', 3.5);
  ctx.restore();
}

function drawLizard(ctx: CanvasRenderingContext2D, state: SpriteAnimState, f: number) {
  const step = state === 'walk' ? Math.sin((f / 15) * Math.PI * 2) * 14 : 0;
  const bob = state === 'walk' ? Math.abs(Math.sin((f / 15) * Math.PI * 2)) * -10 : 0;
  drawSoftShadow(ctx, 128, 220, 62, 14, 0.34);
  ctx.save();
  ctx.translate(128, 192 + bob);

  // Sweeping muscular curved tail with golden fin ridges
  ctx.beginPath();
  ctx.moveTo(-18, -12);
  ctx.bezierCurveTo(-68, -28, -96, -8, -88, 20);
  ctx.bezierCurveTo(-66, 26, -42, 22, -16, 16);
  ctx.closePath();
  ctx.fillStyle = linGrad(ctx, -88, -12, -16, 20, [[0, '#6be8ad'], [0.6, '#1f9968'], [1, '#104f38']]);
  ctx.fill(); ctx.lineWidth = 4.5; ctx.strokeStyle = INK; ctx.stroke();

  // Back clawed legs
  fillStrokeRRect(ctx, -28 - step, 2, 20, 26, 8, '#17754f', INK, 4);
  fillStrokeRRect(ctx, 8 + step, 2, 20, 26, 8, '#28a875', INK, 4);

  // Dorsal spine crest
  fillStrokePoly(ctx, [[-34, -52], [-48, -74], [-24, -64], [-30, -96], [-8, -78], [-6, -112], [12, -88], [18, -56]],
    linGrad(ctx, -30, -110, 14, -56, [[0, '#ffe866'], [1, '#d97a16']]), INK, 3.8);

  // Agile scaly torso + cream belly plate
  fillStrokeEllipse(ctx, 0, -24, 38, 38, radGrad(ctx, -10, -40, 4, 42, [
    [0, '#6BC498'], [0.5, '#258760'], [1, '#134A35'],
  ]), INK, 4.8);
  fillStrokeEllipse(ctx, 12, -18, 20, 26, linGrad(ctx, 12, -44, 12, 8, [[0, '#fff2ad'], [1, '#cfa451']]), INK, 3.2);

  // Fierce snouted reptilian head + fangs
  fillStrokeEllipse(ctx, 20, -70, 40, 26, radGrad(ctx, 10, -82, 4, 40, [
    [0, '#78CFA3'], [0.5, '#24855E'], [1, '#124733'],
  ]), INK, 4.8);
  // Jawline & sharp tooth
  fillStrokePoly(ctx, [[16, -54], [54, -58], [46, -46], [16, -46]], '#fff6d6', INK, 2.8);
  fillStrokeCircle(ctx, 48, -72, 3, '#103828', undefined, 0);
  drawCartoonEye(ctx, 20, -76, 9, 9.5, '#ffae29', '#ffffff', -0.18);
  drawBrow(ctx, 10, -90, 32, -82, 4.8);

  // Razor-tipped hunting spear
  fillStrokeRRect(ctx, 14, -22, 68, 8, 4, '#a66d38', INK, 3.5);
  fillStrokePoly(ctx, [[72, -32], [104, -18], [72, -4]],
    linGrad(ctx, 72, -32, 104, -18, [[0, '#ffffff'], [0.5, '#a8e3ff'], [1, '#3b73a6']]), INK, 3.8);
  ctx.restore();
}

function drawOrc(ctx: CanvasRenderingContext2D, state: SpriteAnimState, f: number) {
  const step = state === 'walk' ? Math.sin((f / 15) * Math.PI * 2) * 13 : 0;
  const bob = state === 'walk' ? Math.abs(Math.sin((f / 15) * Math.PI * 2)) * -9 : Math.sin((f / 15) * Math.PI * 2) * 2.5;
  drawSoftShadow(ctx, 128, 222, 66, 16, 0.38);
  ctx.save();
  ctx.translate(128, 190 + bob);

  // Heavy steel-plated boots
  fillStrokeRRect(ctx, -36 - step, 2, 26, 32, 9, linGrad(ctx, -36, 2, -10, 34, [[0, '#785038'], [1, '#362016']]), INK, 4.4, true);
  fillStrokeRRect(ctx, 10 + step, 2, 26, 32, 9, linGrad(ctx, 10, 2, 36, 34, [[0, '#785038'], [1, '#362016']]), INK, 4.4, true);

  // Broad muscular teal brute torso
  fillStrokeEllipse(ctx, 0, -34, 54, 48, radGrad(ctx, -18, -56, 8, 60, [
    [0, '#85f0e2'], [0.48, '#23948f'], [1, '#0e4747'],
  ]), INK, 5.2);
  // Spiked steel shoulder pauldrons
  for (const s of [-1, 1] as const) {
    fillStrokeEllipse(ctx, s * 46, -54, 22, 18, radGrad(ctx, s * 42, -60, 3, 24, [
      [0, '#c2cee0'], [0.55, '#5e6b82'], [1, '#292f3d'],
    ]), INK, 4.4);
    fillStrokePoly(ctx, [[s * 42, -68], [s * 58, -90], [s * 56, -62]], '#f2ece0', INK, 3.4);
  }
  // Cross leather chest harness & war belt
  fillStrokeRRect(ctx, -46, -18, 92, 15, 6, '#59341d', INK, 4);
  fillStrokeRRect(ctx, -14, -22, 28, 22, 6, linGrad(ctx, -14, -22, 14, 0, [[0, '#fff29e'], [1, '#a86b10']]), INK, 3.5);

  // Brute head, iron headband & upward lower tusks
  fillStrokeEllipse(ctx, 0, -84, 35, 31, radGrad(ctx, -10, -96, 4, 36, [
    [0, '#96f7e9'], [0.5, '#24948f'], [1, '#0f4747'],
  ]), INK, 4.8);
  fillStrokeRRect(ctx, -35, -104, 70, 11, 5, '#59341d', INK, 3.2);
  drawCartoonEye(ctx, -13, -84, 8.5, 9, '#ffdf4d', '#ffffff', 0.24);
  drawCartoonEye(ctx, 13, -84, 8.5, 9, '#ffdf4d', '#ffffff', -0.24);
  drawBrow(ctx, -26, -98, -4, -90, 5.2);
  drawBrow(ctx, 26, -98, 4, -90, 5.2);
  // Broad jaw + ivory tusks
  fillStrokeRRect(ctx, -22, -68, 44, 14, 6, '#361614', INK, 3.2);
  fillStrokePoly(ctx, [[-19, -60], [-25, -78], [-9, -62]], '#fff9e6', INK, 3.2);
  fillStrokePoly(ctx, [[19, -60], [25, -78], [9, -62]], '#fff9e6', INK, 3.2);

  // Massive double-headed war axe
  fillStrokeRRect(ctx, 50, -98, 12, 108, 6, '#784c28', INK, 4);
  fillStrokePoly(ctx, [[56, -96], [96, -116], [102, -56], [56, -62]],
    linGrad(ctx, 56, -116, 102, -56, [[0, '#ffffff'], [0.48, '#9eb1cc'], [1, '#435266']]), INK, 4.4);
  ctx.restore();
}

function drawTroll(ctx: CanvasRenderingContext2D, state: SpriteAnimState, f: number) {
  const step = state === 'walk' ? Math.sin((f / 15) * Math.PI * 2) * 10 : 0;
  const bob = state === 'walk' ? Math.abs(Math.sin((f / 15) * Math.PI * 2)) * -7 : 0;
  drawSoftShadow(ctx, 128, 224, 78, 18, 0.4);
  ctx.save();
  ctx.translate(128, 188 + bob);

  // Giant mossy boulder legs
  fillStrokeRRect(ctx, -44 - step, 2, 32, 34, 12, linGrad(ctx, -44, 2, -12, 36, [[0, '#8d9685'], [1, '#40473b']]), INK, 4.8, true);
  fillStrokeRRect(ctx, 12 + step, 2, 32, 34, 12, linGrad(ctx, 12, 2, 44, 36, [[0, '#8d9685'], [1, '#40473b']]), INK, 4.8, true);

  // Giant boulder torso with carved stone seams
  fillStrokeEllipse(ctx, 0, -40, 64, 58, radGrad(ctx, -20, -68, 10, 72, [
    [0, '#c4ccb8'], [0.5, '#737d6b'], [1, '#363d32'],
  ]), INK, 5.4);
  // Hanging loin-cloth
  fillStrokePoly(ctx, [[-34, -8], [34, -8], [26, 22], [0, 12], [-26, 22]], '#6b4728', INK, 4);

  // Lush moss & tiny sprout tufts on giant shoulders
  for (const [mx, my, rx, ry] of [[-42, -74, 26, 15], [40, -72, 26, 15], [0, -90, 44, 18]] as const) {
    fillStrokeEllipse(ctx, mx, my, rx, ry, linGrad(ctx, mx, my - ry, mx, my + ry, [[0, '#7EC258'], [1, '#2D662A']]), INK, 4.2);
  }
  // Furrowed stone head + lower tusk
  fillStrokeEllipse(ctx, 0, -78, 30, 26, '#8f9c86', INK, 4.8);
  drawCartoonEye(ctx, -11, -80, 8, 8.5, '#ffbe3d', '#ffffff', 0.28);
  drawCartoonEye(ctx, 11, -80, 8, 8.5, '#ffbe3d', '#ffffff', -0.28);
  drawBrow(ctx, -24, -92, 0, -84, 6);
  drawBrow(ctx, 24, -92, 0, -84, 6);
  fillStrokePoly(ctx, [[-12, -62], [-18, -74], [-4, -64]], '#fff5d9', INK, 3);
  fillStrokePoly(ctx, [[12, -62], [18, -74], [4, -64]], '#fff5d9', INK, 3);

  // Huge banded tree-trunk/stone club
  fillStrokePoly(ctx, [[48, 18], [62, -104], [96, -92], [68, 22]],
    linGrad(ctx, 50, -102, 92, 18, [[0, '#d9c5ab'], [0.55, '#8c6e51'], [1, '#473422']]), INK, 4.6);
  fillStrokeRRect(ctx, 56, -72, 34, 10, 4, '#596370', INK, 3.2);
  ctx.restore();
}

function drawDarkKnight(ctx: CanvasRenderingContext2D, state: SpriteAnimState, f: number) {
  const step = state === 'walk' ? Math.sin((f / 15) * Math.PI * 2) * 12 : 0;
  const bob = state === 'walk' ? Math.abs(Math.sin((f / 15) * Math.PI * 2)) * -7 : Math.sin((f / 15) * Math.PI * 2) * 2.5;
  const capeSway = Math.sin((f / 15) * Math.PI * 2) * 8;

  // Sinister crimson ground aura ring
  drawGlow(ctx, 128, 224, 72, 'rgba(255, 58, 58, 0.24)', 'rgba(255, 58, 58, 0)');
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 86, 86, 0.44)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(128, 224, 58, 14, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  drawSoftShadow(ctx, 128, 224, 66, 17, 0.44);

  ctx.save();
  ctx.translate(128, 192 + bob);

  // Flowing tattered crimson-obsidian cape with curved folds & shadow band
  const traceCape = () => {
    ctx.beginPath();
    ctx.moveTo(-26, -68);
    ctx.bezierCurveTo(-54, -38, -70 - capeSway * 0.4, -4, -74 - capeSway * 0.5, 22);
    ctx.quadraticCurveTo(-50, 12, -32, 22);
    ctx.quadraticCurveTo(-12, 8, 0, 24);
    ctx.quadraticCurveTo(16, 10, 32, 20);
    ctx.quadraticCurveTo(54 + capeSway * 0.3, 10, 68 + capeSway * 0.4, 18);
    ctx.bezierCurveTo(56, -20, 42, -52, 26, -68);
    ctx.closePath();
  };
  traceCape();
  ctx.fillStyle = '#8F1E2E';
  ctx.fill();
  ctx.save();
  traceCape();
  ctx.clip();
  ctx.fillStyle = '#2B0812';
  ctx.fillRect(-84, -8, 168, 42);
  ctx.fillStyle = '#D93B48';
  ctx.beginPath();
  ctx.moveTo(-26, -68);
  ctx.bezierCurveTo(-48, -36, -60, -2, -64, 16);
  ctx.lineTo(-42, 12);
  ctx.quadraticCurveTo(-30, -30, -10, -64);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  traceCape();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Armored greaves & crimson knee gems
  for (const [lx, off, front] of [[-32, -step, false], [8, step, true]] as const) {
    fillStrokeRRect(
      ctx,
      lx + off,
      0,
      24,
      34,
      8,
      linGrad(ctx, lx, 0, lx + 24, 34, [[0, front ? '#96A4C2' : '#6A758F'], [1, '#1E2230']]),
      INK,
      4.2,
      true,
    );
    fillStrokePoly(
      ctx,
      [[lx + off + 4, 2], [lx + off + 12, -5], [lx + off + 20, 2], [lx + off + 12, 9]],
      '#FFD147',
      INK,
      2.2,
    );
  }

  // Obsidian plate breastplate with 3-stop bevel shading & crimson rune core
  const traceCuirass = () => {
    ctx.beginPath();
    ctx.moveTo(-40, -68);
    ctx.quadraticCurveTo(0, -82, 40, -68);
    ctx.lineTo(34, -4);
    ctx.quadraticCurveTo(0, 6, -34, -4);
    ctx.closePath();
  };
  traceCuirass();
  ctx.fillStyle = '#4B5570';
  ctx.fill();
  ctx.save();
  traceCuirass();
  ctx.clip();
  ctx.fillStyle = '#9BA8C7';
  ctx.fillRect(-42, -82, 26, 92);
  ctx.fillStyle = '#1B1F2E';
  ctx.fillRect(14, -82, 30, 92);
  ctx.restore();
  traceCuirass();
  ctx.lineWidth = 4.8;
  ctx.strokeStyle = INK;
  ctx.stroke();

  fillStrokePoly(ctx, [[-22, -60], [22, -60], [14, -22], [0, -10], [-14, -22]], '#E62E35', INK, 3.2);
  drawGlow(ctx, 0, -36, 18, 'rgba(255, 72, 72, 0.55)', 'rgba(255, 72, 72, 0)');
  drawSparkleStar(ctx, 0, -38, 12, '#FFE0DC');

  // Heavy belt & spiked iron waist plate
  fillStrokeRRect(ctx, -36, -12, 72, 12, 4, '#292229', INK, 3.6);
  fillStrokeRRect(ctx, -11, -15, 22, 18, 4, '#F0B126', INK, 3);
  fillStrokeCircle(ctx, 0, -6, 3.5, '#FF3D3D', INK, 1.5);

  // Curved spiked pauldrons
  for (const s of [-1, 1] as const) {
    fillStrokeEllipse(ctx, s * 44, -58, 22, 18, linGrad(ctx, s * 44, -76, s * 44, -40, [[0, '#BFCDE6'], [0.5, '#555E78'], [1, '#202433']]), INK, 4.2);
    fillStrokePoly(ctx, [[s * 46, -70], [s * 66, -88], [s * 58, -60]], '#FFF2D6', INK, 3);
  }

  // Crested Greathelm + curved bull horns + glowing crimson visor
  fillStrokeEllipse(ctx, 0, -100, 35, 34, radGrad(ctx, -10, -114, 4, 38, [
    [0, '#B5C2DE'], [0.48, '#4A536D'], [1, '#181B26'],
  ]), INK, 4.8);
  fillStrokePoly(ctx, [[-24, -112], [-64, -154], [-42, -116], [-12, -124]], linGrad(ctx, -64, -154, -12, -112, [[0, '#FFFFFF'], [1, '#C4B395']]), INK, 4.2);
  fillStrokePoly(ctx, [[24, -112], [64, -154], [42, -116], [12, -124]], linGrad(ctx, 64, -154, 12, -112, [[0, '#FFFFFF'], [1, '#C4B395']]), INK, 4.2);
  fillStrokeRRect(ctx, -23, -106, 46, 15, 6, '#12090E', INK, 3.2);
  drawGlow(ctx, -10, -98, 15, 'rgba(255, 64, 64, 0.94)', 'rgba(255, 64, 64, 0)');
  drawGlow(ctx, 10, -98, 15, 'rgba(255, 64, 64, 0.94)', 'rgba(255, 64, 64, 0)');
  fillStrokeEllipse(ctx, -10, -98, 6.5, 4, '#FF5959', undefined, 0, 0.2);
  fillStrokeEllipse(ctx, 10, -98, 6.5, 4, '#FF5959', undefined, 0, -0.2);

  // Dark Tower Shield with brass rivets & glowing crimson cross
  fillStrokePoly(ctx, [[-76, -54], [-34, -54], [-34, -4], [-55, 20], [-76, -4]],
    linGrad(ctx, -76, -54, -34, 18, [[0, '#8A96B5'], [0.48, '#3B4257'], [1, '#191C26']]), INK, 4.6);
  fillStrokeRRect(ctx, -58, -44, 6, 48, 3, '#FF4D4D', INK, 1.4);
  fillStrokeRRect(ctx, -69, -28, 28, 6, 3, '#FF4D4D', INK, 1.4);

  // Beveled Jagged Crimson Greatsword with gold wing guard
  const traceBlade = () => {
    ctx.beginPath();
    ctx.moveTo(52, -26);
    ctx.lineTo(48, -106);
    ctx.lineTo(62, -134);
    ctx.lineTo(76, -106);
    ctx.lineTo(72, -26);
    ctx.closePath();
  };
  traceBlade();
  ctx.fillStyle = '#B82832';
  ctx.fill();
  ctx.save();
  traceBlade();
  ctx.clip();
  ctx.fillStyle = '#FF9C96';
  ctx.fillRect(46, -136, 16, 114);
  ctx.fillStyle = '#470E1A';
  ctx.fillRect(62, -136, 18, 114);
  ctx.restore();
  traceBlade();
  ctx.lineWidth = 4.2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  fillStrokeRRect(ctx, 42, -30, 40, 10, 4, '#FFD147', INK, 3);
  ctx.restore();
}

function drawGolem(ctx: CanvasRenderingContext2D, state: SpriteAnimState, f: number) {
  const float = Math.sin((f / 15) * Math.PI * 2) * 6;
  const orbitT = (f / 15) * Math.PI * 2;
  drawGlow(ctx, 128, 224, 78, 'rgba(186, 89, 255, 0.25)', 'rgba(186, 89, 255, 0)');
  drawSoftShadow(ctx, 128, 224, 76, 17, 0.38);
  drawGlow(ctx, 128, 124 + float, 96, 'rgba(186, 89, 255, 0.44)', 'rgba(186, 89, 255, 0)');
  ctx.save();
  ctx.translate(128, 184 + float);

  // Dual orbiting rune shard ring
  ctx.save();
  ctx.strokeStyle = 'rgba(232, 140, 255, 0.72)';
  ctx.lineWidth = 4.5;
  ctx.setLineDash([14, 10]);
  ctx.beginPath(); ctx.ellipse(0, -14, 78, 21, -0.1, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  const ox = Math.cos(orbitT) * 76;
  const oy = -14 + Math.sin(orbitT) * 20;
  drawSmoothCrystal(ctx, ox, oy, 7, 11, '#FF8BFF', '#FFFFFF', '#7D17A8', 2.4);

  // Chunky floating crystal-faceted gauntlets
  for (const s of [-1, 1] as const) {
    const gy = -24 + s * float * 0.75;
    fillStrokePoly(ctx, [[s * 54, gy - 22], [s * 86, gy - 14], [s * 90, gy + 16], [s * 60, gy + 28], [s * 48, gy + 4]],
      linGrad(ctx, s * 48, gy - 22, s * 90, gy + 28, [[0, '#C79BF0'], [0.48, '#59337D'], [1, '#220E36']]), INK, 4.6);
    drawSmoothCrystal(ctx, s * 68, gy - 2, 8, 13, '#F078FF', '#FFFFFF', '#6D129E', 2.4);
  }

  // Faceted floating stone-obsidian monolith torso with glowing fissures
  const traceBody = () => {
    ctx.beginPath();
    ctx.moveTo(-50, -70);
    ctx.lineTo(50, -70);
    ctx.lineTo(66, -12);
    ctx.lineTo(40, 28);
    ctx.lineTo(0, 38);
    ctx.lineTo(-40, 28);
    ctx.lineTo(-66, -12);
    ctx.closePath();
  };
  traceBody();
  ctx.fillStyle = '#533570';
  ctx.fill();
  ctx.save();
  traceBody();
  ctx.clip();
  ctx.fillStyle = '#B88FE0';
  ctx.fillRect(-70, -74, 52, 118);
  ctx.fillStyle = '#1E0E30';
  ctx.fillRect(16, -74, 56, 118);
  // Glowing arcane crack veins
  ctx.strokeStyle = '#F28CFF';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-42, -52); ctx.lineTo(-22, -26); ctx.lineTo(0, -24);
  ctx.moveTo(42, -48); ctx.lineTo(20, -18); ctx.lineTo(0, -24);
  ctx.moveTo(0, -12); ctx.lineTo(-16, 16);
  ctx.stroke();
  ctx.restore();
  traceBody();
  ctx.lineWidth = 5.2;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Pulsing heart crystal
  drawGlow(ctx, 0, -24, 36, 'rgba(240, 102, 255, 0.78)', 'rgba(240, 102, 255, 0)');
  drawSmoothCrystal(ctx, 0, -24, 21, 29, '#E666FF', '#FFFFFF', '#6D129E', 3.8);
  drawSparkleStar(ctx, -6, -34, 9, '#FFFFFF');

  // Floating crowned golem head + triple crystal horns
  fillStrokePoly(ctx, [[-30, -108], [30, -108], [36, -74], [-36, -74]],
    linGrad(ctx, -30, -108, 30, -74, [[0, '#D4B5F5'], [0.55, '#59337D'], [1, '#26123B']]), INK, 4.8);
  drawSmoothCrystal(ctx, -19, -120, 9, 16, '#E866FF', '#FFFFFF', '#681594', 3);
  drawSmoothCrystal(ctx, 0, -128, 12, 22, '#FF94FF', '#FFFFFF', '#75189E', 3.2);
  drawSmoothCrystal(ctx, 19, -120, 9, 16, '#E866FF', '#FFFFFF', '#681594', 3);
  fillStrokeEllipse(ctx, -12, -90, 8.5, 5, '#FFFFFF', '#E066FF', 2.4);
  fillStrokeEllipse(ctx, 12, -90, 8.5, 5, '#FFFFFF', '#E066FF', 2.4);
  ctx.restore();
}

function drawWyvern(ctx: CanvasRenderingContext2D, state: SpriteAnimState, f: number) {
  const flap = Math.sin((f / 15) * Math.PI * 2) * 30;
  const hover = Math.sin((f / 15) * Math.PI * 2) * 8;

  // Fiery crimson boss aura ring beneath dragon
  drawGlow(ctx, 128, 224, 88, 'rgba(255, 86, 40, 0.28)', 'rgba(255, 86, 40, 0)');
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 138, 66, 0.48)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(128, 224, 70, 15, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  drawSoftShadow(ctx, 128, 224, 88, 18, 0.4);
  drawGlow(ctx, 128, 128 + hover, 108, 'rgba(255, 92, 56, 0.4)', 'rgba(255, 92, 56, 0)');

  ctx.save();
  ctx.translate(128, 144 + hover);

  // Sweeping webbed bat-dragon wings with sunlit top membrane & bone-spur claws
  for (const side of [-1, 1] as const) {
    ctx.save();
    ctx.scale(side, 1);
    fillStrokePoly(
      ctx,
      [[18, -18], [96, -72 + flap], [118, -24 + flap * 0.72], [88, -4 + flap * 0.45], [84, 24 + flap * 0.3], [52, 28 + flap * 0.18], [22, 16]],
      linGrad(ctx, 18, -66, 108, 26, [[0, '#FF9E6B'], [0.42, '#C7242B'], [1, '#420A14']]),
      INK,
      4.8,
    );
    // Warm inner wing-membrane highlight rim
    ctx.strokeStyle = 'rgba(255, 222, 140, 0.42)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(24, -18);
    ctx.lineTo(90, -64 + flap);
    ctx.stroke();
    // Wing bone veins + claw tip
    ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(20, -14); ctx.lineTo(96, -70 + flap); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(56, -42 + flap * 0.55); ctx.lineTo(88, -4 + flap * 0.45); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(56, -42 + flap * 0.55); ctx.lineTo(52, 26 + flap * 0.18); ctx.stroke();
    fillStrokePoly(ctx, [[90, -70 + flap], [102, -88 + flap], [100, -64 + flap]], '#FFF5D4', INK, 2.8);
    ctx.restore();
  }

  // Sweeping dragon tail with golden spade arrow tip
  ctx.beginPath();
  ctx.moveTo(-12, 22);
  ctx.quadraticCurveTo(-56, 64, 6, 74);
  ctx.quadraticCurveTo(-24, 48, 14, 24);
  ctx.closePath();
  ctx.fillStyle = '#A8222A'; ctx.fill(); ctx.lineWidth = 4.4; ctx.strokeStyle = INK; ctx.stroke();
  fillStrokePoly(ctx, [[0, 72], [24, 62], [18, 88]], '#FFE066', INK, 3.2);

  // Muscular clawed legs
  fillStrokePoly(ctx, [[-34, 28], [-44, 58], [-22, 54]], '#991E24', INK, 3.8);
  fillStrokePoly(ctx, [[34, 28], [44, 58], [22, 54]], '#991E24', INK, 3.8);

  // Scaled crimson dragon chest + golden ribbed belly armor
  fillStrokeEllipse(ctx, 0, 6, 43, 46, radGrad(ctx, -12, -12, 6, 48, [
    [0, '#FF9E6E'], [0.45, '#C42727'], [1, '#4A0C15'],
  ]), INK, 5.2);
  fillStrokeEllipse(ctx, 0, 18, 25, 29, linGrad(ctx, 0, -10, 0, 46, [[0, '#FFF2AE'], [0.55, '#F0A824'], [1, '#A65F0E']]), INK, 3.5);
  for (const ry of [4, 18, 32]) {
    ctx.strokeStyle = '#7A4207'; ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.moveTo(-18, ry); ctx.quadraticCurveTo(0, ry + 7, 18, ry); ctx.stroke();
  }

  // Fierce horned dragon head with snout & glowing ember nostrils
  fillStrokePoly(ctx, [[-24, -66], [-58, -108], [-10, -78]], linGrad(ctx, -58, -108, -10, -74, [[0, '#FFFFFF'], [1, '#E8C478']]), INK, 4.2);
  fillStrokePoly(ctx, [[24, -66], [58, -108], [10, -78]], linGrad(ctx, 58, -108, 10, -74, [[0, '#FFFFFF'], [1, '#E8C478']]), INK, 4.2);
  fillStrokeEllipse(ctx, 0, -54, 37, 30, radGrad(ctx, -10, -68, 4, 38, [
    [0, '#FFAA7A'], [0.48, '#C92626'], [1, '#4F0E16'],
  ]), INK, 5);
  // Snout ridge + ember puff glow + sharp fangs
  drawGlow(ctx, 0, -34, 24, 'rgba(255, 198, 66, 0.36)', 'rgba(255, 198, 66, 0)');
  fillStrokeEllipse(ctx, 0, -40, 22, 12, '#E04238', INK, 3.5);
  fillStrokeCircle(ctx, -8, -40, 3.2, '#FFF28A', undefined, 0);
  fillStrokeCircle(ctx, 8, -40, 3.2, '#FFF28A', undefined, 0);
  fillStrokePoly(ctx, [[-14, -32], [-10, -19], [-6, -32]], '#FFFDF0', INK, 2.2);
  fillStrokePoly(ctx, [[6, -32], [10, -19], [14, -32]], '#FFFDF0', INK, 2.2);
  // Piercing golden eyes & brow crests
  drawCartoonEye(ctx, -13, -58, 9.5, 10, '#FFDF4D', '#FFFFFF', 0.25);
  drawCartoonEye(ctx, 13, -58, 9.5, 10, '#FFDF4D', '#FFFFFF', -0.25);
  drawBrow(ctx, -26, -72, -4, -64, 5.4);
  drawBrow(ctx, 26, -72, 4, -64, 5.4);
  ctx.restore();
}

const DIE_COLORS: Record<PixelEnemyKey, string> = {
  coral: '#ff6e5e',
  amber: '#8ce062',
  boar: '#b57b58',
  shaman: '#c26eff',
  lizard: '#4be89c',
  teal: '#38c7b9',
  troll: '#8ca380',
  knight: '#ff5252',
  violet: '#d95eff',
  wyvern: '#ff6a3b',
};

export function renderVectorEnemy256(
  enemyKey: PixelEnemyKey,
  state: SpriteAnimState,
  frameIdx: number,
  flashWhite = false,
): HTMLCanvasElement {
  const [c, ctx] = makeVectorCanvas(VECTOR_SIZE);
  const f = Math.max(0, Math.round(frameIdx));
  if (state === 'die') {
    drawDieBurst(ctx, f, DIE_COLORS[enemyKey]);
    return c;
  }
  switch (enemyKey) {
    case 'coral': drawSlime(ctx, state, f); break;
    case 'amber': drawGoblin(ctx, state, f); break;
    case 'boar': drawBoar(ctx, state, f); break;
    case 'shaman': drawShaman(ctx, state, f); break;
    case 'lizard': drawLizard(ctx, state, f); break;
    case 'teal': drawOrc(ctx, state, f); break;
    case 'troll': drawTroll(ctx, state, f); break;
    case 'knight': drawDarkKnight(ctx, state, f); break;
    case 'violet': drawGolem(ctx, state, f); break;
    case 'wyvern': drawWyvern(ctx, state, f); break;
  }
  return flashWhite ? applyHitFlash(c, '#fff9e6') : c;
}
