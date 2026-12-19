function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n * 255)));
}

function linearToSrgb(c: number): number {
  if (c <= 0.0031308) return 12.92 * c;
  return 1.055 * Math.pow(Math.max(0, c), 1 / 2.4) - 0.055;
}

export function oklabToRgba(lRaw: string, aRaw: string, bRaw: string, alphaRaw?: string): string {
  const L = lRaw.endsWith('%') ? parseFloat(lRaw) / 100 : parseFloat(lRaw);
  const a = aRaw.endsWith('%') ? (parseFloat(aRaw) / 100) * 0.4 : parseFloat(aRaw);
  const b = bRaw.endsWith('%') ? (parseFloat(bRaw) / 100) * 0.4 : parseFloat(bRaw);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;
  const r = clampByte(linearToSrgb(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s));
  const g = clampByte(linearToSrgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s));
  const bl = clampByte(linearToSrgb(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s));
  if (!alphaRaw) return `rgb(${r}, ${g}, ${bl})`;
  const t = alphaRaw.trim();
  const alpha = t.endsWith('%') ? parseFloat(t) / 100 : parseFloat(t);
  const cleanAlpha = Math.max(0, Math.min(1, alpha))
    .toFixed(3)
    .replace(/\.?0+$/, '');
  return `rgba(${r}, ${g}, ${bl}, ${cleanAlpha || '0'})`;
}

function findMatchingDelimiter(src: string, openIdx: number, openCh: string, closeCh: string): number {
  let depth = 0;
  let quote: string | null = null;
  for (let i = openIdx; i < src.length; i++) {
    const ch = src[i];
    const next = src[i + 1];
    if (quote) {
      if (ch === '\\') {
        i++;
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === '/' && next === '*') {
      const end = src.indexOf('*/', i + 2);
      if (end === -1) return -1;
      i = end + 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === openCh) depth++;
    else if (ch === closeCh) {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function unwrapAtLayers(css: string): string {
  let out = '';
  let i = 0;
  while (i < css.length) {
    const idx = css.indexOf('@layer', i);
    if (idx === -1) {
      out += css.slice(i);
      break;
    }
    const prev = idx > 0 ? css[idx - 1] : '';
    const after = css[idx + 6] || '';
    if (/[a-zA-Z0-9_-]/.test(prev) || /[a-zA-Z0-9_-]/.test(after)) {
      out += css.slice(i, idx + 6);
      i = idx + 6;
      continue;
    }
    out += css.slice(i, idx);
    let j = idx + 6;
    while (j < css.length && css[j] !== '{' && css[j] !== ';') j++;
    if (j >= css.length) {
      out += css.slice(idx);
      break;
    }
    if (css[j] === ';') {
      i = j + 1;
      continue;
    }
    const closeIdx = findMatchingDelimiter(css, j, '{', '}');
    if (closeIdx === -1) {
      out += css.slice(idx);
      break;
    }
    out += unwrapAtLayers(css.slice(j + 1, closeIdx));
    i = closeIdx + 1;
  }
  return out;
}

function stripAtProperty(css: string): string {
  let out = '';
  let i = 0;
  while (i < css.length) {
    const idx = css.indexOf('@property', i);
    if (idx === -1) {
      out += css.slice(i);
      break;
    }
    out += css.slice(i, idx);
    const openIdx = css.indexOf('{', idx + 9);
    if (openIdx === -1) break;
    const closeIdx = findMatchingDelimiter(css, openIdx, '{', '}');
    if (closeIdx === -1) break;
    i = closeIdx + 1;
  }
  return out;
}

function unwrapWhereSelectors(css: string): string {
  let out = '';
  let i = 0;
  while (i < css.length) {
    const idx = css.indexOf(':where(', i);
    if (idx === -1) {
      out += css.slice(i);
      break;
    }
    out += css.slice(i, idx);
    const openIdx = idx + 6;
    const closeIdx = findMatchingDelimiter(css, openIdx, '(', ')');
    if (closeIdx === -1) {
      out += css.slice(idx);
      break;
    }
    out += unwrapWhereSelectors(css.slice(openIdx + 1, closeIdx));
    i = closeIdx + 1;
  }
  return out;
}

function expandInset(_match: string, prefix: string, kind: string, rawVal: string): string {
  const val = rawVal.trim();
  const parts = val.split(/\s+/);
  if (kind === 'inset') {
    if (parts.length === 1) return `${prefix}top: ${val}; right: ${val}; bottom: ${val}; left: ${val}`;
    if (parts.length === 2) {
      return `${prefix}top: ${parts[0]}; right: ${parts[1]}; bottom: ${parts[0]}; left: ${parts[1]}`;
    }
    if (parts.length === 4) {
      return `${prefix}top: ${parts[0]}; right: ${parts[1]}; bottom: ${parts[2]}; left: ${parts[3]}`;
    }
    return `${prefix}inset: ${val}`;
  }
  if (kind === 'inset-block') {
    return `${prefix}top: ${parts[0]}; bottom: ${parts[1] || parts[0]}`;
  }
  return `${prefix}left: ${parts[0]}; right: ${parts[1] || parts[0]}`;
}

/**
 * Converts Tailwind v4 production CSS into a stylesheet compatible with older
 * Smart TV browsers (Chrome 61–110, Tizen, webOS) without affecting modern browsers.
 */
export function transformCssForLegacyTv(css: string): string {
  let out = unwrapAtLayers(css);
  out = stripAtProperty(out);
  out = unwrapWhereSelectors(out);

  // Convert oklab() colors (unsupported on Chrome < 111) to exact sRGB rgb()/rgba()
  out = out.replace(
    /oklab\(\s*([+-]?(?:\d+\.?\d*|\.\d+)%?)\s+([+-]?(?:\d+\.?\d*|\.\d+)%?)\s+([+-]?(?:\d+\.?\d*|\.\d+)%?)(?:\s*\/\s*([+-]?(?:\d+\.?\d*|\.\d+)%?))?\s*\)/g,
    (_m, l: string, a: string, b: string, alpha?: string) => oklabToRgba(l, a, b, alpha),
  );

  // Replace color-mix() declarations used in Tailwind v4 utility rules & @supports guards
  out = out.replace(
    /color-mix\(\s*in\s+oklab\s*,\s*var\(--color-black\)\s*40%\s*,\s*transparent\s*\)/gi,
    'rgba(0, 0, 0, 0.4)',
  );
  out = out.replace(
    /color-mix\(\s*in\s+oklab\s*,\s*currentcolor\s*50%\s*,\s*transparent\s*\)/gi,
    'rgba(246, 240, 226, 0.5)',
  );
  out = out.replace(/color-mix\([^)]*\)/gi, 'rgba(246, 240, 226, 0.5)');

  // Expand logical inset shorthands (unsupported on Chrome < 87)
  out = out.replace(/(^|[{;\s])(inset-block|inset-inline|inset)\s*:\s*([^;}{]+)/g, expandInset);

  // Convert standalone transform properties (unsupported on Chrome < 104)
  out = out.replace(
    /(^|[{;\s])translate\s*:\s*var\(--tw-translate-x\)\s+var\(--tw-translate-y\)/g,
    '$1transform: translate(var(--tw-translate-x, 0), var(--tw-translate-y, 0))',
  );
  out = out.replace(/(^|[{;\s])rotate\s*:\s*([^;}{]+)/g, '$1transform: rotate($2)');
  out = out.replace(/(^|[{;\s])scale\s*:\s*([^;}{]+)/g, '$1transform: scale($2)');

  return out;
}
