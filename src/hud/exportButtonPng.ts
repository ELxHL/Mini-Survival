import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { HudAccentTheme, HudButtonMeta } from './types';
import {
  START_SHIELD_VIEWBOX,
  SnowCapOverlay,
  StartShieldArtwork,
  WinterButtonIcon,
} from './icons/WinterIcons';

const ACCENT_GRADIENTS: Record<HudAccentTheme, [string, string]> = {
  gold: ['#3b6ea5', '#1b365d'],
  ice: ['#3174a8', '#17385c'],
  amber: ['#8f5521', '#42250e'],
  crimson: ['#8b2e3c', '#3c131d'],
  emerald: ['#26745b', '#12382c'],
  violet: ['#59438f', '#271c45'],
  slate: ['#455a75', '#1d2b3e'],
};

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}

/**
 * Renders any single modular winter HUD button into a standalone transparent
 * PNG sprite ready to import directly into Unity, Godot, Phaser, or Figma.
 */
export async function exportHudButtonAsPng(meta: HudButtonMeta): Promise<void> {
  const isShield = meta.variant === 'shield';
  const vbW = isShield ? START_SHIELD_VIEWBOX.width : 200;
  const vbH = isShield ? START_SHIELD_VIEWBOX.height : 220;
  const outW = isShield ? 528 : 400;
  const outH = isShield ? 436 : 440;
  const [topColor, botColor] = ACCENT_GRADIENTS[meta.accent];

  const svgRoot = isShield
    ? createElement(
        'svg',
        { xmlns: 'http://www.w3.org/2000/svg', viewBox: `0 0 ${vbW} ${vbH}`, width: outW, height: outH },
        createElement(StartShieldArtwork, { label: meta.label }),
      )
    : createElement(
        'svg',
        { xmlns: 'http://www.w3.org/2000/svg', viewBox: `0 0 ${vbW} ${vbH}`, width: outW, height: outH },
        createElement(
          'defs',
          null,
          createElement(
            'linearGradient',
            { id: `btn-bg-${meta.id}`, x1: '0', y1: '0', x2: '0', y2: '1' },
            createElement('stop', { offset: '0%', stopColor: topColor }),
            createElement('stop', { offset: '100%', stopColor: botColor }),
          ),
        ),
        meta.variant === 'dock'
          ? createElement('circle', {
              cx: 100,
              cy: 98,
              r: 68,
              fill: `url(#btn-bg-${meta.id})`,
              stroke: '#152236',
              strokeWidth: 9,
            })
          : createElement('rect', {
              x: 34,
              y: 34,
              width: 132,
              height: 132,
              rx: 28,
              fill: `url(#btn-bg-${meta.id})`,
              stroke: '#152236',
              strokeWidth: 9,
            }),
        meta.variant === 'dock'
          ? createElement('circle', {
              cx: 100,
              cy: 98,
              r: 58,
              fill: 'none',
              stroke: '#e0f2fe',
              strokeWidth: 3.5,
              opacity: 0.72,
            })
          : createElement('rect', {
              x: 44,
              y: 44,
              width: 112,
              height: 112,
              rx: 20,
              fill: 'none',
              stroke: '#e0f2fe',
              strokeWidth: 3.5,
              opacity: 0.72,
            }),
        createElement(
          'g',
          { transform: 'translate(54 52) scale(1.44)' },
          createElement(WinterButtonIcon, { id: meta.id, width: 64, height: 64 }),
        ),
        meta.hasSnowCap
          ? createElement(
              'g',
              { transform: 'translate(34 14) scale(1.32)' },
              createElement(SnowCapOverlay, { width: 100, height: 32 }),
            )
          : null,
        meta.variant === 'dock'
          ? createElement(
              'text',
              {
                x: 100,
                y: 196,
                textAnchor: 'middle',
                fill: '#ffffff',
                stroke: '#152236',
                strokeWidth: 8,
                paintOrder: 'stroke fill',
                strokeLinejoin: 'round',
                style: {
                  fontFamily: '"Be Vietnam Pro", system-ui, sans-serif',
                  fontSize: '26px',
                  fontWeight: 800,
                },
              },
              meta.label,
            )
          : null,
      );

  const svgStr = `<?xml version="1.0" encoding="UTF-8"?>\n${renderToStaticMarkup(svgRoot)}`;
  const blobSvg = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blobSvg);

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => {
      URL.revokeObjectURL(url);
      resolve(el);
    };
    el.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    el.src = url;
  });

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.clearRect(0, 0, outW, outH);
  ctx.drawImage(img, 0, 0, outW, outH);

  const pngBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!pngBlob) throw new Error('PNG export failed');
  triggerDownload(pngBlob, meta.exportFilename);
}
