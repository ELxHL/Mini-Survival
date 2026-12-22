export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface CroppedSpriteAsset {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
}

/**
 * Pure color distance metric in RGB space used to separate flat cyan-blue
 * chroma key backgrounds from ivory, ink-black, crimson, and gold sprite art.
 */
export function colorDistance(a: RgbColor, b: RgbColor): number {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/**
 * Computes an alpha value (0..255) for a pixel given the sampled background
 * key color. Strongly preserves dark ink lines and warm/ivory/red/gold pigments.
 */
export function computeChromaAlpha(pixel: RgbColor, key: RgbColor): number {
  const dist = colorDistance(pixel, key);
  const blueDominance = pixel.b - Math.max(pixel.r, pixel.g * 0.92);

  // Dark ink outlines never get keyed out
  const lum = 0.299 * pixel.r + 0.587 * pixel.g + 0.114 * pixel.b;
  if (lum < 58 && blueDominance < 55) {
    return 255;
  }

  // Exact/near key match -> completely transparent
  if (dist < 58) {
    return 0;
  }

  // Soft anti-aliased edge feather zone when cyan still dominates
  if (dist < 118 && blueDominance > 18) {
    const t = (dist - 58) / (118 - 58);
    return Math.round(Math.min(1, Math.max(0, t)) * 255);
  }

  // Handle slightly shaded cyan pockets where B >> R
  if (pixel.b - pixel.r > 88 && pixel.g - pixel.r > 48 && pixel.r < 115) {
    const t = Math.max(0, (pixel.r - 45) / 70);
    return Math.round(t * 255);
  }

  return 255;
}

/**
 * Removes blue/cyan spill tint from edge pixels adjacent to a cyan chroma key
 * so ink outlines remain rich warm charcoal-black rather than glowing blue.
 */
export function despillCyan(pixel: RgbColor, key: RgbColor): RgbColor {
  if (pixel.b <= pixel.r && pixel.b <= pixel.g) {
    return pixel;
  }
  const dist = colorDistance(pixel, key);
  if (dist > 155) {
    return pixel;
  }
  const strength = Math.max(0, Math.min(1, (155 - dist) / 100));
  const targetB = Math.max(pixel.r, pixel.g * 0.85);
  const newB = Math.round(pixel.b * (1 - strength * 0.85) + targetB * (strength * 0.85));
  const newG =
    pixel.g > pixel.r + 25
      ? Math.round(pixel.g * (1 - strength * 0.35) + pixel.r * (strength * 0.35))
      : pixel.g;
  return { r: pixel.r, g: newG, b: newB };
}

/**
 * Estimates the flat background key RGB by averaging the four outer corners.
 */
export function sampleCornerKeyColor(
  data: Uint8ClampedArray,
  width: number,
  height: number,
): RgbColor {
  const sample = (x: number, y: number): RgbColor => {
    const i = (y * width + x) * 4;
    return { r: data[i], g: data[i + 1], b: data[i + 2] };
  };
  const pad = Math.min(6, Math.floor(Math.min(width, height) * 0.02));
  const points = [
    sample(pad, pad),
    sample(width - 1 - pad, pad),
    sample(pad, height - 1 - pad),
    sample(width - 1 - pad, height - 1 - pad),
  ];
  return {
    r: Math.round(points.reduce((s, p) => s + p.r, 0) / 4),
    g: Math.round(points.reduce((s, p) => s + p.g, 0) / 4),
    b: Math.round(points.reduce((s, p) => s + p.b, 0) / 4),
  };
}

/**
 * Loads an image URL, removes its flat cyan-blue chroma background cleanly with
 * edge despill, and crops to its tight transparent bounding box.
 */
export async function loadKeyedSprite(src: string, maxDim = 680): Promise<CroppedSpriteAsset> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.decoding = 'async';
    el.onload = () => resolve(el);
    el.onerror = (err) => reject(err);
    el.src = src;
  });

  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const ctx = work.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D unavailable');

  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const d = imageData.data;
  const key = sampleCornerKeyColor(d, w, h);

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const idx = (y * w + x) * 4;
      const px: RgbColor = { r: d[idx], g: d[idx + 1], b: d[idx + 2] };
      const alpha = computeChromaAlpha(px, key);
      d[idx + 3] = alpha;

      if (alpha > 0 && alpha < 255) {
        const clean = despillCyan(px, key);
        d[idx] = clean.r;
        d[idx + 1] = clean.g;
        d[idx + 2] = clean.b;
      } else if (alpha === 255) {
        const dist = colorDistance(px, key);
        if (dist < 145) {
          const clean = despillCyan(px, key);
          d[idx] = clean.r;
          d[idx + 1] = clean.g;
          d[idx + 2] = clean.b;
        }
      }

      if (alpha > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);

  if (maxX <= minX || maxY <= minY) {
    return { canvas: work, width: w, height: h };
  }

  const margin = 8;
  const cx = Math.max(0, minX - margin);
  const cy = Math.max(0, minY - margin);
  const cw = Math.min(w - cx, maxX - minX + margin * 2);
  const ch = Math.min(h - cy, maxY - minY + margin * 2);

  const cropped = document.createElement('canvas');
  cropped.width = cw;
  cropped.height = ch;
  const cCtx = cropped.getContext('2d');
  if (cCtx) {
    cCtx.drawImage(work, cx, cy, cw, ch, 0, 0, cw, ch);
  }
  return { canvas: cropped, width: cw, height: ch };
}

/**
 * Loads a standard opaque background image cleanly onto an HTMLImageElement.
 */
export function loadStageImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const el = new Image();
    el.decoding = 'async';
    el.onload = () => resolve(el);
    el.onerror = (err) => reject(err);
    el.src = src;
  });
}

/**
 * Generates a solid monochrome tinted silhouette of a source canvas, then
 * composites it in a ring of angles around the target to produce a crisp,
 * authentic 2D game die-cut white sticker outline without CSS blur artifacts.
 */
export function drawUnifiedStickerRim(
  targetCtx: CanvasRenderingContext2D,
  sourceCanvas: HTMLCanvasElement,
  tintCanvas: HTMLCanvasElement,
  rimWidth: number,
  color: string,
  steps = 12,
  destX = 0,
  destY = 0,
): void {
  if (rimWidth <= 0.2) return;
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  if (tintCanvas.width !== w || tintCanvas.height !== h) {
    tintCanvas.width = w;
    tintCanvas.height = h;
  }
  const tCtx = tintCanvas.getContext('2d');
  if (!tCtx) return;

  tCtx.globalCompositeOperation = 'source-over';
  tCtx.clearRect(0, 0, w, h);
  tCtx.drawImage(sourceCanvas, 0, 0);
  tCtx.globalCompositeOperation = 'source-in';
  tCtx.fillStyle = color;
  tCtx.fillRect(0, 0, w, h);
  tCtx.globalCompositeOperation = 'source-over';

  targetCtx.save();
  for (let i = 0; i < steps; i += 1) {
    const angle = (i / steps) * Math.PI * 2;
    targetCtx.drawImage(
      tintCanvas,
      destX + Math.cos(angle) * rimWidth,
      destY + Math.sin(angle) * rimWidth,
    );
  }
  targetCtx.restore();
}
