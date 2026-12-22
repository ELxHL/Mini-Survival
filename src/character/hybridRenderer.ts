import { drawUnifiedStickerRim } from './chromaKey';
import { getExplodedOffset, isLayerVisible } from './kinematics';
import type { HybridSpritePack } from './hybridAssets';
import type {
  CharacterFramePose,
  CharacterPalette,
  PaletteId,
  StudioConfig,
} from './types';

export interface RenderBufferPool {
  charCanvas: HTMLCanvasElement;
  tintCanvas: HTMLCanvasElement;
}

export function createRenderBufferPool(): RenderBufferPool {
  return {
    charCanvas: document.createElement('canvas'),
    tintCanvas: document.createElement('canvas'),
  };
}

/**
 * Subtle cohesive color grading so alternate palettes shift the hand-inked
 * sumi-e sprites harmoniously without turning them into garish neon filters.
 */
export function getSpriteFilterForPalette(paletteId: PaletteId): string {
  switch (paletteId) {
    case 'crimson':
      return 'sepia(0.24) hue-rotate(-14deg) saturate(1.24) brightness(0.99)';
    case 'jade':
      return 'hue-rotate(152deg) saturate(0.86) brightness(1.02)';
    case 'obsidian':
      return 'hue-rotate(258deg) saturate(0.92) brightness(0.96) contrast(1.05)';
    case 'orochi':
    default:
      return 'none';
  }
}

/**
 * Draws the top-down TD stage map filling the canvas while anchoring a chosen
 * normalized focus point (e.g. the wide open dirt road junction) to the center.
 */
function drawFocusedCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  targetW: number,
  targetH: number,
  focusX = 0.42,
  focusY = 0.56,
  extraZoom = 1.06,
): void {
  const iw = img.naturalWidth || 1;
  const ih = img.naturalHeight || 1;
  const scale = Math.max(targetW / iw, targetH / ih) * extraZoom;
  const dw = iw * scale;
  const dh = ih * scale;
  const minDx = Math.min(0, targetW - dw);
  const minDy = Math.min(0, targetH - dh);
  const dx = Math.max(minDx, Math.min(0, targetW * 0.5 - dw * focusX));
  const dy = Math.max(minDy, Math.min(0, targetH * 0.52 - dh * focusY));
  ctx.drawImage(img, dx, dy, dw, dh);
}

function drawCheckerboard(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  size = 20,
): void {
  ctx.fillStyle = '#f1f2ef';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#dfe1dc';
  for (let y = 0; y < height; y += size) {
    for (let x = 0; x < width; x += size) {
      if ((Math.floor(x / size) + Math.floor(y / size)) % 2 === 0) {
        ctx.fillRect(x, y, size, size);
      }
    }
  }
}

/**
 * Soft translucent ink core swirl + delicate wispy sumi-e wind arcs orbiting
 * tightly around the three wolf-dragons (matching classic veteran 2D VFX).
 */
function drawInkCoreAndWind(
  ctx: CanvasRenderingContext2D,
  palette: CharacterPalette,
  pose: CharacterFramePose,
  cx: number,
  cy: number,
  unit: number,
  exploded: boolean,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(unit * pose.auraPulse, unit * pose.auraPulse);

  // Rich warm sumi-e ink wash behind the dragon triad center for instant figure-ground pop
  const washGrad = ctx.createRadialGradient(0, -10, 14, 0, -10, 102);
  washGrad.addColorStop(0, palette.vortexCore);
  washGrad.addColorStop(0.58, palette.vortexCore);
  washGrad.addColorStop(0.82, palette.vortexMid);
  washGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = exploded ? 0.88 : 0.86;
  ctx.fillStyle = washGrad;
  ctx.beginPath();
  ctx.arc(0, -10, 102, 0, Math.PI * 2);
  ctx.fill();

  // Burst cast shockwave
  if (pose.burstFlash > 0.02) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, -4, 118 + pose.burstFlash * 98, 0, Math.PI * 2);
    ctx.strokeStyle = palette.rim;
    ctx.globalAlpha = pose.burstFlash * 0.72;
    ctx.lineWidth = 6 * (1 - pose.burstFlash * 0.55);
    ctx.stroke();
    ctx.restore();
  }

  // Delicate whisper-thin outer wind brushstrokes (no thick geometric rings)
  ctx.save();
  ctx.rotate((pose.windOuterAngle * Math.PI) / 180);
  ctx.strokeStyle = palette.windArc;
  ctx.lineCap = 'round';

  ctx.globalAlpha = 0.62;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, -4, 134, -Math.PI * 0.92, -Math.PI * 0.25);
  ctx.stroke();

  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(0, -4, 144, -Math.PI * 0.78, -Math.PI * 0.12);
  ctx.stroke();

  ctx.globalAlpha = 0.52;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(0, -4, 128, Math.PI * 0.18, Math.PI * 0.82);
  ctx.stroke();
  ctx.restore();

  // Counter-rotating airy inner breeze lines
  ctx.save();
  ctx.rotate((pose.windInnerAngle * Math.PI) / 180);
  ctx.strokeStyle = palette.windArc;
  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.36;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.arc(0, -4, 114, -Math.PI * 0.24, Math.PI * 0.36);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -4, 108, Math.PI * 0.72, Math.PI * 1.38);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

/**
 * Crisp top-down emerald dashed tactical placement square + soft oval contact
 * shadow anchoring the floating spirit summoner cleanly to the dirt road.
 */
function drawPlacementTileAndShadow(
  ctx: CanvasRenderingContext2D,
  palette: CharacterPalette,
  pose: CharacterFramePose,
  cx: number,
  cy: number,
  unit: number,
  showTile: boolean,
  exploded: boolean,
): void {
  ctx.save();
  ctx.translate(cx, cy);

  if (showTile && !exploded) {
    const tw = 128 * unit;
    const th = 86 * unit;
    ctx.save();
    // Soft green glow hugging the outer border on the dirt road
    ctx.strokeStyle = palette.tileGlow;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 10 * unit;
    ctx.strokeRect(-tw / 2, -th / 2, tw, th);

    ctx.fillStyle = palette.tileGlow;
    ctx.globalAlpha = 0.09;
    ctx.fillRect(-tw / 2, -th / 2, tw, th);

    ctx.globalAlpha = 0.78;
    ctx.lineWidth = 3.8 * unit;
    ctx.strokeRect(-tw / 2, -th / 2, tw, th);

    // Crisp dashed white inner tactical grid frame
    ctx.globalAlpha = 0.96;
    ctx.strokeStyle = palette.tileDash;
    ctx.lineWidth = 3.4 * unit;
    ctx.setLineDash([10 * unit, 8 * unit]);
    ctx.strokeRect(-tw / 2 + 1.5, -th / 2 + 1.5, tw - 3, th - 3);
    ctx.restore();
  }

  // Soft oval levitation shadow centered on the tile beneath the hovering tail
  ctx.save();
  ctx.fillStyle = '#241e16';
  ctx.globalAlpha = pose.shadowOpacity * 0.95;
  ctx.beginPath();
  ctx.ellipse(
    0,
    exploded ? 0 : -4 * unit,
    30 * unit * pose.shadowScale,
    9.5 * unit * pose.shadowScale,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function drawWisp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rot: number,
  s: number,
  palette: CharacterPalette,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(-5, -2);
  ctx.bezierCurveTo(-9, -11, 4, -13, 6, -3);
  ctx.bezierCurveTo(7, 5, 2, 13, -8, 17);
  ctx.bezierCurveTo(-2, 9, -2, 3, -5, -2);
  ctx.closePath();
  ctx.fillStyle = palette.wisp;
  ctx.globalAlpha = 0.84;
  ctx.fill();
  ctx.strokeStyle = palette.ink;
  ctx.globalAlpha = 0.22;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws the complete soulful sumi-e Hybrid Pro character onto any 2D context:
 *   1. Top-down TD map / backdrop
 *   2. Flat emerald placement square + floating shadow
 *   3. Subtle ink core wash + airy white wind sweeps
 *   4. Unified hand-inked 3-dragon vortex ring + aloft spirit summoner inside
 *      ONE crisp die-cut white sticker rim
 *   5. Flat soft vermilion hanko red sun stamp & delicate magatama wisps
 */
export function renderHybridScene(
  ctx: CanvasRenderingContext2D,
  pack: HybridSpritePack,
  pool: RenderBufferPool,
  width: number,
  height: number,
  config: StudioConfig,
  palette: CharacterPalette,
  pose: CharacterFramePose,
  options?: { transparent?: boolean; includeBackdrop?: boolean; includeTile?: boolean },
): void {
  const transparent = options?.transparent ?? false;
  const includeBackdrop = options?.includeBackdrop ?? true;
  const includeTile = options?.includeTile ?? true;

  ctx.clearRect(0, 0, width, height);

  // 1. Stage Backdrop (anchored cleanly to the straight open cream dirt junction)
  if (!transparent && includeBackdrop) {
    if (config.backdrop === 'td-stage' && !config.exploded) {
      drawFocusedCoverImage(ctx, pack.stage, width, height, 0.42, 0.45, 1.12);
      // Very gentle warm vignette so the hero reads immediately with natural depth
      const vGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.48,
        Math.min(width, height) * 0.24,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.72,
      );
      vGrad.addColorStop(0, 'rgba(255,252,240,0.02)');
      vGrad.addColorStop(1, 'rgba(38,34,16,0.16)');
      ctx.fillStyle = vGrad;
      ctx.fillRect(0, 0, width, height);
    } else if (config.backdrop === 'parchment') {
      ctx.fillStyle = '#f0ede4';
      ctx.fillRect(0, 0, width, height);
    } else if (config.backdrop === 'night') {
      ctx.fillStyle = '#171b22';
      ctx.fillRect(0, 0, width, height);
    } else if (config.backdrop === 'checker') {
      drawCheckerboard(ctx, width, height, 22);
    } else {
      ctx.fillStyle = '#8fa446';
      ctx.fillRect(0, 0, width, height);
    }
  }

  const baseUnit = config.exploded
    ? Math.min(width / 880, height / 510)
    : Math.min(width / 590, height / 490);
  const unit = baseUnit * (transparent ? 1 : config.zoom);

  const originX = width * 0.5;
  const originY = config.exploded ? height * 0.47 : height * 0.44;

  const showShadow = isLayerVisible('shadow', config.layers, config.buildStep);
  const showAura = isLayerVisible('aura', config.layers, config.buildStep);
  const showDragons = isLayerVisible('dragons', config.layers, config.buildStep);
  const showBody = isLayerVisible('body', config.layers, config.buildStep);
  const showHair = isLayerVisible('hairHorns', config.layers, config.buildStep);
  const showRim = isLayerVisible('rim', config.layers, config.buildStep) && config.rimWidth > 0.2;
  const showHighlights = isLayerVisible('highlights', config.layers, config.buildStep);

  const shOff = getExplodedOffset('shadow', config.exploded);
  const auOff = getExplodedOffset('aura', config.exploded);
  const drOff = getExplodedOffset('dragons', config.exploded);
  const bdOff = getExplodedOffset('body', config.exploded);

  // Subtle horizontal depth guide & labels in Exploded View
  if (config.exploded) {
    const labelColor =
      config.backdrop === 'parchment' || config.backdrop === 'checker'
        ? '#1c1917'
        : '#ffffff';
    ctx.save();
    ctx.strokeStyle = labelColor;
    ctx.globalAlpha = 0.42;
    ctx.setLineDash([5 * unit, 6 * unit]);
    ctx.lineWidth = Math.max(1, 1.4 * unit);
    ctx.beginPath();
    ctx.moveTo(originX - 365 * unit, originY + 144 * unit);
    ctx.lineTo(originX + 365 * unit, originY + 144 * unit);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.globalAlpha = 0.96;
    ctx.fillStyle = labelColor;
    ctx.font = `700 ${Math.max(10, Math.round(13 * unit))}px "Be Vietnam Pro", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    const labels: [number, string][] = [
      [-328, '1. Bóng đổ'],
      [-210, '2. Xoáy mực'],
      [-18, '3. Vòng 3 đầu rồng'],
      [176, '4. Nhân vật chính'],
      [318, '7. Mặt trời & khói'],
    ];
    for (const [lx, text] of labels) {
      ctx.fillText(text, originX + lx * unit, originY + 168 * unit);
    }
    ctx.restore();
  }

  // LAYER 1: Tactical Emerald Placement Tile & Soft Levitation Shadow
  if (showShadow) {
    drawPlacementTileAndShadow(
      ctx,
      palette,
      pose,
      originX + (config.exploded ? -328 * unit : shOff.x * unit),
      originY + (config.exploded ? 68 * unit : 122 * unit),
      unit,
      includeTile && config.showTile && !transparent,
      config.exploded,
    );
  }

  // LAYER 2: Ink Wash Core & Delicate Translucent Wind Ribbons
  if (showAura) {
    drawInkCoreAndWind(
      ctx,
      palette,
      pose,
      originX + (config.exploded ? -210 * unit : auOff.x * unit),
      originY + (config.exploded ? -4 * unit : -8 * unit),
      unit,
      config.exploded,
    );
  }

  // Fast tight-bounded character buffer so the unified white die-cut sticker rim
  // composites smoothly at high FPS on both desktop and mobile.
  const bufW = Math.max(
    64,
    Math.min(Math.round(width) + 24, Math.round((config.exploded ? 760 : 440) * unit)),
  );
  const bufH = Math.max(
    64,
    Math.min(Math.round(height) + 24, Math.round(420 * unit)),
  );
  const bufLeft = Math.round(originX - bufW / 2 + (config.exploded ? 56 * unit : 0));
  const bufTop = Math.round(originY - bufH / 2 - 4 * unit);

  if (pool.charCanvas.width !== bufW || pool.charCanvas.height !== bufH) {
    pool.charCanvas.width = bufW;
    pool.charCanvas.height = bufH;
  }

  const bCtx = pool.charCanvas.getContext('2d');
  if (bCtx) {
    bCtx.clearRect(0, 0, bufW, bufH);
    bCtx.save();
    bCtx.translate(-bufLeft, -bufTop);

    const paletteFilter = getSpriteFilterForPalette(config.paletteId);
    if (paletteFilter !== 'none') {
      bCtx.filter = paletteFilter;
    }

    const drawCentered = (
      asset: { canvas: HTMLCanvasElement; width: number; height: number },
      x: number,
      y: number,
      targetHeight: number,
      rotDeg: number,
      scaleX = 1,
      scaleY = 1,
    ) => {
      const ratio = asset.width / Math.max(1, asset.height);
      const dh = targetHeight * unit;
      const dw = dh * ratio;
      bCtx.save();
      bCtx.translate(x, y);
      bCtx.rotate((rotDeg * Math.PI) / 180);
      bCtx.scale(scaleX, scaleY);
      bCtx.drawImage(asset.canvas, -dw / 2, -dh / 2, dw, dh);
      bCtx.restore();
    };

    // LAYER 3: Unified Minimalist Sumi-e 3-Headed Spirit Wolf-Dragon Ring
    if (showDragons && config.dragonCount > 0) {
      const ringX = originX + (config.exploded ? -18 * unit : drOff.x * unit);
      const ringY = originY + (config.exploded ? -2 * unit : -12 * unit + pose.dragons.top.ty * 0.22 * unit);
      const ringSize = (config.exploded ? 236 : 276) * (1 + (pose.auraPulse - 1) * 0.45);
      // Gentle living sway — keeps all 3 wolf-dragons upright & menacing
      const swayDeg =
        config.animation === 'burst'
          ? Math.sin((pose.vortexAngle * Math.PI) / 60) * 11
          : config.animation === 'roar'
            ? Math.sin((pose.vortexAngle * Math.PI) / 70) * 8
            : Math.sin((pose.vortexAngle * Math.PI) / 90) * 4.2;

      bCtx.save();
      if (config.dragonCount < 3) {
        // Clean pie-sector reveal when user previews 1 or 2 dragons
        bCtx.beginPath();
        bCtx.moveTo(ringX, ringY);
        const startRad = (-168 * Math.PI) / 180;
        const endRad =
          config.dragonCount === 1
            ? (-8 * Math.PI) / 180
            : (148 * Math.PI) / 180;
        bCtx.arc(ringX, ringY, ringSize * unit * 0.72, startRad, endRad);
        bCtx.closePath();
        bCtx.clip();
      }
      drawCentered(pack.dragonRing, ringX, ringY, ringSize, swayDeg, 1, 1);
      bCtx.restore();
    }

    // LAYER 4 & 5: Aloof Floating Spirit Summoner (with tail, horns & lantern)
    if (showBody || showHair) {
      const heroX = originX + (config.exploded ? 176 * unit : bdOff.x * unit + 2 * unit);
      const heroY = originY + (config.exploded ? 12 * unit : 8 * unit + pose.heroY * unit * 0.9);
      bCtx.save();
      if (!showHair && showBody) {
        bCtx.beginPath();
        bCtx.rect(heroX - 110 * unit, heroY - 26 * unit, 220 * unit, 210 * unit);
        bCtx.clip();
      } else if (showHair && !showBody) {
        bCtx.beginPath();
        bCtx.rect(heroX - 110 * unit, heroY - 140 * unit, 220 * unit, 118 * unit);
        bCtx.clip();
      }
      drawCentered(
        pack.hero,
        heroX,
        heroY,
        172,
        pose.heroTilt * 0.75,
        pose.heroScaleX,
        pose.heroScaleY,
      );
      bCtx.restore();
    }

    bCtx.filter = 'none';
    bCtx.restore();

    // LAYER 6: Unified Crisp White Die-Cut Sticker Rim + Subtle Ink Shadow
    if (showRim) {
      const scaledRim = Math.max(1.6, config.rimWidth * unit * 0.74);
      ctx.save();
      ctx.globalAlpha = 0.22;
      drawUnifiedStickerRim(
        ctx,
        pool.charCanvas,
        pool.tintCanvas,
        scaledRim + 1.5 * unit,
        palette.ink,
        8,
        bufLeft,
        bufTop,
      );
      ctx.globalAlpha = 1;
      drawUnifiedStickerRim(
        ctx,
        pool.charCanvas,
        pool.tintCanvas,
        scaledRim,
        palette.rim,
        12,
        bufLeft,
        bufTop,
      );
      ctx.restore();
    }

    ctx.drawImage(pool.charCanvas, bufLeft, bufTop);
  }

  // LAYER 7: Flat Translucent Vermilion Hanko Sun Disc & Delicate Cloud Wisps
  if (showHighlights) {
    const orbRad = ((pose.orbAngle * 0.22 - 134) * Math.PI) / 180;
    const ox = config.exploded
      ? originX + 318 * unit
      : originX + Math.cos(orbRad) * 124 * unit;
    const oy = config.exploded
      ? originY - 34 * unit
      : originY + Math.sin(orbRad) * 116 * unit - 18 * unit;

    ctx.save();
    const r = 13.5 * unit * pose.orbScale;
    // Soft flat vermilion Japanese stamp — ZERO thick black icon border!
    ctx.globalAlpha = 0.88;
    ctx.fillStyle = palette.sunDisc;
    ctx.beginPath();
    ctx.arc(ox, oy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Subtle wispy white magatama smoke curls drifting around the outer wind
    const wBaseX = config.exploded ? originX + 318 * unit : originX;
    const wBaseY = config.exploded ? originY + 26 * unit : originY - 6 * unit;
    const wisps = [
      {
        x: config.exploded ? wBaseX - 18 * unit : wBaseX + Math.cos(pose.wispPhase) * 138 * unit,
        y: config.exploded ? wBaseY - 12 * unit : wBaseY + Math.sin(pose.wispPhase) * 108 * unit,
        s: unit * 0.85,
        r: pose.wispPhase + 1.1,
      },
      {
        x: config.exploded ? wBaseX + 20 * unit : wBaseX + Math.cos(pose.wispPhase + 2.2) * 144 * unit,
        y: config.exploded ? wBaseY + 18 * unit : wBaseY + Math.sin(pose.wispPhase + 2.2) * 112 * unit,
        s: unit * 0.72,
        r: pose.wispPhase + 3.1,
      },
    ];
    for (const w of wisps) {
      drawWisp(ctx, w.x, w.y, w.r, w.s, palette);
    }

    // Subtle ember accents during Roar / Burst modes
    if (config.animation === 'roar' || config.animation === 'burst') {
      ctx.save();
      ctx.globalAlpha = config.animation === 'burst' ? 0.85 : 0.6;
      ctx.fillStyle = palette.goldBright;
      ctx.beginPath();
      ctx.arc(originX - 96 * unit, originY - 100 * unit, 3.2 * unit, 0, Math.PI * 2);
      ctx.arc(originX + 122 * unit, originY + 60 * unit, 2.8 * unit, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = palette.sunDisc;
      ctx.beginPath();
      ctx.arc(originX + 108 * unit, originY - 88 * unit, 2.8 * unit, 0, Math.PI * 2);
      ctx.arc(originX - 126 * unit, originY + 62 * unit, 2.6 * unit, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
