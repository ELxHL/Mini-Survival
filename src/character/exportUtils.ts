import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { CharacterPalette, StudioConfig } from './types';
import { computeFramePose, getSpriteSheetTimestamps } from './kinematics';
import { SpiritHeroSVG } from '../components/SpiritHeroSVG';
import type { HybridSpritePack } from './hybridAssets';
import { createRenderBufferPool, renderHybridScene } from './hybridRenderer';

const EXPORT_VIEWBOX = '-210 -205 420 390';

/**
 * Serializes a standalone transparent vector SVG string of the character at the
 * specified animation timestamp — ready for Figma, Illustrator, Godot, or Unity.
 */
export function buildStandaloneSvgMarkup(
  config: StudioConfig,
  palette: CharacterPalette,
  timeSec: number,
  includeTile = false,
  idPrefix = 'exp',
): string {
  const pose = computeFramePose(timeSec, config.animation);
  const markup = renderToStaticMarkup(
    createElement(
      'svg',
      {
        xmlns: 'http://www.w3.org/2000/svg',
        viewBox: EXPORT_VIEWBOX,
        width: 840,
        height: 780,
      },
      createElement(SpiritHeroSVG, {
        config: { ...config, exploded: false },
        palette,
        pose,
        idPrefix,
        includeStageTile: includeTile,
      }),
    ),
  );

  return `<?xml version="1.0" encoding="UTF-8"?>\n${markup}`;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}

function loadSvgImage(svgMarkup: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

export function downloadCharacterSvg(
  config: StudioConfig,
  palette: CharacterPalette,
  timeSec: number,
): void {
  const svg = buildStandaloneSvgMarkup(config, palette, timeSec, false, 'svg');
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(blob, `thuy-mac-${palette.id}-${config.animation}.svg`);
}

export async function downloadCharacterPng(
  config: StudioConfig,
  palette: CharacterPalette,
  timeSec: number,
  scale = 2,
): Promise<void> {
  const width = 420 * scale;
  const height = 390 * scale;
  const svg = buildStandaloneSvgMarkup(config, palette, timeSec, false, 'png');
  const img = await loadSvgImage(svg);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Không thể khởi tạo Canvas 2D.');
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Không thể xuất ảnh PNG.');
  triggerDownload(blob, `thuy-mac-${palette.id}-${config.animation}-${width}x${height}.png`);
}

export async function downloadSpriteSheetPng(
  config: StudioConfig,
  palette: CharacterPalette,
  frameCount = 8,
): Promise<void> {
  const cellW = 320;
  const cellH = 300;
  const times = getSpriteSheetTimestamps(frameCount, config.animation);

  const canvas = document.createElement('canvas');
  canvas.width = cellW * times.length;
  canvas.height = cellH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Không thể khởi tạo Canvas 2D.');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < times.length; i += 1) {
    const svg = buildStandaloneSvgMarkup(config, palette, times[i], false, `sp${i}`);
    const img = await loadSvgImage(svg);
    ctx.drawImage(img, i * cellW, 0, cellW, cellH);
  }

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Không thể xuất Sprite Sheet.');
  triggerDownload(blob, `thuy-mac-spritesheet-${palette.id}-${config.animation}-${times.length}f.png`);
}

/**
 * Exports a crisp transparent high-res PNG of the Hybrid Pro hand-inked character.
 */
export async function downloadHybridPng(
  pack: HybridSpritePack,
  config: StudioConfig,
  palette: CharacterPalette,
  timeSec: number,
  scale = 2,
): Promise<void> {
  const width = 520 * scale;
  const height = 460 * scale;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Không thể khởi tạo Canvas 2D.');

  const pool = createRenderBufferPool();
  const pose = computeFramePose(timeSec, config.animation);
  renderHybridScene(
    ctx,
    pack,
    pool,
    width,
    height,
    { ...config, exploded: false },
    palette,
    pose,
    { transparent: true, includeBackdrop: false, includeTile: false },
  );

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Không thể xuất ảnh PNG.');
  triggerDownload(blob, `thuy-mac-pro-${palette.id}-${config.animation}-${width}x${height}.png`);
}

/**
 * Exports a seamless horizontal 8-frame transparent Sprite Sheet PNG of the
 * rigged Hybrid Pro hand-inked character for Unity / Godot / GameMaker.
 */
export async function downloadHybridSpriteSheetPng(
  pack: HybridSpritePack,
  config: StudioConfig,
  palette: CharacterPalette,
  frameCount = 8,
): Promise<void> {
  const cellW = 360;
  const cellH = 330;
  const times = getSpriteSheetTimestamps(frameCount, config.animation);

  const sheet = document.createElement('canvas');
  sheet.width = cellW * times.length;
  sheet.height = cellH;
  const sCtx = sheet.getContext('2d');
  if (!sCtx) throw new Error('Không thể khởi tạo Canvas 2D.');

  const cellCanvas = document.createElement('canvas');
  cellCanvas.width = cellW;
  cellCanvas.height = cellH;
  const cCtx = cellCanvas.getContext('2d');
  if (!cCtx) throw new Error('Không thể khởi tạo Canvas 2D.');

  const pool = createRenderBufferPool();
  for (let i = 0; i < times.length; i += 1) {
    const pose = computeFramePose(times[i], config.animation);
    renderHybridScene(
      cCtx,
      pack,
      pool,
      cellW,
      cellH,
      { ...config, exploded: false },
      palette,
      pose,
      { transparent: true, includeBackdrop: false, includeTile: false },
    );
    sCtx.drawImage(cellCanvas, i * cellW, 0);
  }

  const blob = await new Promise<Blob | null>((resolve) => sheet.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Không thể xuất Sprite Sheet.');
  triggerDownload(blob, `thuy-mac-pro-spritesheet-${palette.id}-${config.animation}-${times.length}f.png`);
}
