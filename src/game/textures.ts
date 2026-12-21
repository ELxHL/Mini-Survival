import * as THREE from 'three';

export interface PbrTexturePair {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

export interface TextureLibrary {
  grassTop: PbrTexturePair;
  grassSide: PbrTexturePair;
  dirt: PbrTexturePair;
  stone: PbrTexturePair;
  basalt: PbrTexturePair;
  bark: PbrTexturePair;
  woodEnd: PbrTexturePair;
  plank: PbrTexturePair;
  brick: PbrTexturePair;
  leaves: PbrTexturePair;
  sand: PbrTexturePair;
  snowTop: PbrTexturePair;
  snowSide: PbrTexturePair;
  craftingTop: PbrTexturePair;
  craftingSide: PbrTexturePair;
  furnaceTop: PbrTexturePair;
  cobblestone: PbrTexturePair;
  birchBark: PbrTexturePair;
  birchEnd: PbrTexturePair;
  redBrick: PbrTexturePair;
  bookshelfSide: PbrTexturePair;
  tntSide: PbrTexturePair;
  tntTop: PbrTexturePair;
  pumpkinSide: PbrTexturePair;
  pumpkinTop: PbrTexturePair;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

const NOISE_SIZE = 192;
let activeNoiseSize = NOISE_SIZE;
const HERO_SIZE = 512;
const STD_SIZE = 256;

function hash2D(ix: number, iy: number, period: number, seed: number): number {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  let n = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  n = (n ^ (n >>> 16)) >>> 0;
  return n / 4294967295;
}

function smoothNoise(u: number, v: number, period: number, seed: number): number {
  const x = u * period;
  const y = v * period;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);

  const n00 = hash2D(ix, iy, period, seed);
  const n10 = hash2D(ix + 1, iy, period, seed);
  const n01 = hash2D(ix, iy + 1, period, seed);
  const n11 = hash2D(ix + 1, iy + 1, period, seed);

  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function fbm(
  u: number,
  v: number,
  basePeriod: number,
  octaves: number,
  seed: number,
): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let period = basePeriod;
  for (let i = 0; i < octaves; i++) {
    sum += smoothNoise(u, v, period, seed + i * 97) * amp;
    norm += amp;
    amp *= 0.5;
    period *= 2;
  }
  return sum / norm;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp01(t: number): number {
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

type Rgb = [number, number, number];

function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  const k = clamp01(t);
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
}

function makeCanvas(size: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  clampEdge = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = clampEdge ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clampEdge ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = anisotropy;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Generates a fast smooth fBM base at `NOISE_SIZE`, smoothly upscales it to `outSize`,
 * then paints crisp high-resolution vector overlays for unmistakably readable, non-pixel detail.
 */
function buildHybridPair(
  outSize: number,
  anisotropy: number,
  sampler: (u: number, v: number) => { color: Rgb; height: number },
  overlay?: (
    colorCtx: CanvasRenderingContext2D,
    bumpCtx: CanvasRenderingContext2D,
    size: number,
  ) => void,
  clampEdge = false,
): { pair: PbrTexturePair; colorCanvas: HTMLCanvasElement; bumpCanvas: HTMLCanvasElement } {
  const ns = activeNoiseSize;
  const baseC = makeCanvas(ns);
  const baseB = makeCanvas(ns);
  const bcCtx = baseC.getContext('2d')!;
  const bbCtx = baseB.getContext('2d')!;

  const cImg = bcCtx.createImageData(ns, ns);
  const bImg = bbCtx.createImageData(ns, ns);
  const cData = cImg.data;
  const bData = bImg.data;

  for (let y = 0; y < ns; y++) {
    const v = y / ns;
    for (let x = 0; x < ns; x++) {
      const u = x / ns;
      const { color, height } = sampler(u, v);
      const idx = (y * ns + x) * 4;
      cData[idx] = Math.max(0, Math.min(255, Math.round(color[0])));
      cData[idx + 1] = Math.max(0, Math.min(255, Math.round(color[1])));
      cData[idx + 2] = Math.max(0, Math.min(255, Math.round(color[2])));
      cData[idx + 3] = 255;

      const h = Math.max(0, Math.min(255, Math.round(clamp01(height) * 255)));
      bData[idx] = h;
      bData[idx + 1] = h;
      bData[idx + 2] = h;
      bData[idx + 3] = 255;
    }
  }
  bcCtx.putImageData(cImg, 0, 0);
  bbCtx.putImageData(bImg, 0, 0);

  const colorCanvas = makeCanvas(outSize);
  const bumpCanvas = makeCanvas(outSize);
  const cCtx = colorCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;
  cCtx.imageSmoothingEnabled = true;
  cCtx.imageSmoothingQuality = 'high';
  bCtx.imageSmoothingEnabled = true;
  bCtx.imageSmoothingQuality = 'high';
  cCtx.drawImage(baseC, 0, 0, outSize, outSize);
  bCtx.drawImage(baseB, 0, 0, outSize, outSize);

  if (overlay) {
    overlay(cCtx, bCtx, outSize);
  }

  return {
    pair: {
      map: configureTexture(colorCanvas, true, anisotropy, clampEdge),
      bumpMap: configureTexture(bumpCanvas, false, anisotropy, clampEdge),
    },
    colorCanvas,
    bumpCanvas,
  };
}

function drawDirtOverlay(
  cCtx: CanvasRenderingContext2D,
  bCtx: CanvasRenderingContext2D,
  s: number,
  seed: number,
): void {
  const rnd = seededRand(seed);

  // Sculpted dark moist soil crevices / clod shadows
  for (let i = 0; i < 110; i++) {
    const x = rnd() * s;
    const y = rnd() * s;
    const rx = 8 + rnd() * 24;
    const ry = rx * (0.48 + rnd() * 0.42);
    const rot = rnd() * Math.PI;
    cCtx.fillStyle = `rgba(38, 22, 12, ${0.18 + rnd() * 0.16})`;
    cCtx.beginPath();
    cCtx.ellipse(x + 2, y + 3, rx, ry, rot, 0, Math.PI * 2);
    cCtx.fill();

    // Raised warm soil clod highlight
    const tone = rnd();
    cCtx.fillStyle =
      tone > 0.5
        ? `rgba(132, 88, 54, ${0.26 + rnd() * 0.2})`
        : `rgba(102, 65, 38, ${0.28 + rnd() * 0.2})`;
    cCtx.beginPath();
    cCtx.ellipse(x, y, rx * 0.88, ry * 0.85, rot, 0, Math.PI * 2);
    cCtx.fill();

    bCtx.fillStyle = 'rgba(45,45,45,0.28)';
    bCtx.beginPath();
    bCtx.ellipse(x + 2, y + 3, rx, ry, rot, 0, Math.PI * 2);
    bCtx.fill();
    bCtx.fillStyle = `rgba(${165 + Math.round(tone * 55)},${165 + Math.round(tone * 55)},${165 + Math.round(tone * 55)},0.3)`;
    bCtx.beginPath();
    bCtx.ellipse(x, y, rx * 0.82, ry * 0.8, rot, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Subtle smooth embedded earth pebbles (muted warm taupe & earthy slate-brown)
  for (let i = 0; i < 26; i++) {
    const x = rnd() * s;
    const y = rnd() * s;
    const rx = 3.5 + rnd() * 7.5;
    const ry = rx * (0.62 + rnd() * 0.34);
    const rot = rnd() * Math.PI;
    const isGray = rnd() > 0.52;

    cCtx.fillStyle = 'rgba(26, 15, 8, 0.38)';
    cCtx.beginPath();
    cCtx.ellipse(x + 1.5, y + 2, rx + 0.8, ry + 0.8, rot, 0, Math.PI * 2);
    cCtx.fill();

    cCtx.fillStyle = isGray ? '#6f6962' : '#8c7055';
    cCtx.beginPath();
    cCtx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    cCtx.fill();

    cCtx.fillStyle = 'rgba(235, 220, 198, 0.14)';
    cCtx.beginPath();
    cCtx.ellipse(x - rx * 0.25, y - ry * 0.25, rx * 0.42, ry * 0.32, rot, 0, Math.PI * 2);
    cCtx.fill();

    bCtx.fillStyle = 'rgba(240,240,240,0.65)';
    bCtx.beginPath();
    bCtx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Fine pale-tan organic root filaments
  cCtx.lineCap = 'round';
  for (let i = 0; i < 42; i++) {
    const x = rnd() * s;
    const y = rnd() * s;
    const dx1 = (rnd() - 0.5) * 48;
    const dy1 = 12 + rnd() * 28;
    const dx2 = dx1 + (rnd() - 0.5) * 44;
    const dy2 = dy1 + 12 + rnd() * 28;
    cCtx.strokeStyle = `rgba(176, 138, 96, ${0.28 + rnd() * 0.22})`;
    cCtx.lineWidth = 1.1 + rnd() * 1.3;
    cCtx.beginPath();
    cCtx.moveTo(x, y);
    cCtx.quadraticCurveTo(x + dx1, y + dy1, x + dx2, y + dy2);
    cCtx.stroke();
  }
}

function createContactShadow(): THREE.CanvasTexture {
  const c = makeCanvas(128);
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(10, 14, 18, 0.52)');
  grad.addColorStop(0.58, 'rgba(10, 14, 18, 0.2)');
  grad.addColorStop(1, 'rgba(10, 14, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function maybeDownsamplePair(
  pair: PbrTexturePair,
  maxDim: number,
): void {
  const shrink = (tex: THREE.CanvasTexture) => {
    const img = tex.image as HTMLCanvasElement | undefined;
    if (!img || img.width <= maxDim) return;
    const dst = makeCanvas(maxDim);
    const ctx = dst.getContext('2d')!;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, maxDim, maxDim);
    tex.image = dst;
    tex.needsUpdate = true;
  };
  shrink(pair.map);
  shrink(pair.bumpMap);
}

export function createTextureLibrary(
  maxAnisotropy: number,
  lowMem = false,
  ultraLowMem = false,
): TextureLibrary {
  activeNoiseSize = ultraLowMem ? 64 : lowMem ? 96 : NOISE_SIZE;
  const aniso = Math.max(1, Math.min(maxAnisotropy, ultraLowMem ? 1 : lowMem ? 2 : 8));

  // 1. Rich recognizable DIRT (512x512)
  const dirtBuilt = buildHybridPair(
    HERO_SIZE,
    aniso,
    (u, v) => {
      const n1 = fbm(u, v, 5, 4, 41);
      const n2 = fbm(u, v, 14, 3, 53);
      const base = mixRgb([100, 66, 40], [152, 106, 68], n1);
      const speck = mixRgb(base, [176, 126, 84], clamp01((n2 - 0.52) * 1.5));
      return { color: speck, height: 0.28 + n1 * 0.38 + n2 * 0.34 };
    },
    (cCtx, bCtx, s) => drawDirtOverlay(cCtx, bCtx, s, 202),
  );

  // 2. Lush recognizable GRASS TOP (512x512) with hundreds of crisp curved blades & clover
  const grassTopBuilt = buildHybridPair(
    HERO_SIZE,
    aniso,
    (u, v) => {
      const n1 = fbm(u, v, 5, 4, 11);
      const n2 = fbm(u + n1 * 0.08, v - n1 * 0.08, 12, 3, 29);
      const base = mixRgb([68, 148, 48], [112, 194, 62], n1);
      const col = mixRgb(base, [148, 218, 78], clamp01((n2 - 0.48) * 1.45));
      return { color: col, height: 0.3 + n2 * 0.5 };
    },
    (cCtx, bCtx, s) => {
      const rnd = seededRand(101);
      cCtx.lineCap = 'round';
      bCtx.lineCap = 'round';

      // Crisp curved layered grass blades
      for (let i = 0; i < 950; i++) {
        const x = rnd() * s;
        const y = rnd() * s;
        const len = 10 + rnd() * 20;
        const ang = -Math.PI / 2 + (rnd() - 0.5) * 2.2;
        const bend = (rnd() - 0.5) * 10;
        const ex = x + Math.cos(ang) * len;
        const ey = y + Math.sin(ang) * len;
        const cx = (x + ex) * 0.5 + bend;
        const cy = (y + ey) * 0.5 - 3;

        const shade = rnd();
        cCtx.strokeStyle =
          shade < 0.32
            ? `rgba(48, 118, 36, ${0.4 + rnd() * 0.24})`
            : shade < 0.72
              ? `rgba(114, 194, 62, ${0.44 + rnd() * 0.28})`
              : `rgba(176, 232, 96, ${0.46 + rnd() * 0.26})`;
        cCtx.lineWidth = 1.6 + rnd() * 2.0;
        cCtx.beginPath();
        cCtx.moveTo(x, y);
        cCtx.quadraticCurveTo(cx, cy, ex, ey);
        cCtx.stroke();

        const bv = Math.round(90 + shade * 155);
        bCtx.strokeStyle = `rgba(${bv},${bv},${bv},0.34)`;
        bCtx.lineWidth = 1.8;
        bCtx.beginPath();
        bCtx.moveTo(x, y);
        bCtx.quadraticCurveTo(cx, cy, ex, ey);
        bCtx.stroke();
      }
    },
  );

  // 3. Iconic GRASS SIDE (512x512): Dirt base + vivid scalloped overhanging grass cap + cast shadow
  const gsColor = makeCanvas(HERO_SIZE);
  const gsBump = makeCanvas(HERO_SIZE);
  const gsc = gsColor.getContext('2d')!;
  const gsb = gsBump.getContext('2d')!;
  gsc.drawImage(dirtBuilt.colorCanvas, 0, 0);
  gsb.drawImage(dirtBuilt.bumpCanvas, 0, 0);

  // Compute organic periodic wavy overhang edge height (in px from top)
  const edgeY = (u: number): number => {
    const a = u * Math.PI * 2;
    return (
      HERO_SIZE * 0.28 +
      Math.sin(a * 3 + 0.4) * 26 +
      Math.sin(a * 6 - 1.1) * 14 +
      Math.cos(a * 11 + 0.7) * 7
    );
  };

  // Soft dark contact shadow right under the overhanging grass lip
  gsc.save();
  gsc.beginPath();
  gsc.moveTo(0, 0);
  gsc.lineTo(HERO_SIZE, 0);
  for (let x = HERO_SIZE; x >= 0; x -= 4) {
    gsc.lineTo(x, edgeY(x / HERO_SIZE) + 18);
  }
  gsc.closePath();
  gsc.fillStyle = 'rgba(18, 10, 5, 0.48)';
  gsc.fill();
  gsc.restore();

  // Clipped vivid grass turf overhang band
  const traceGrassBand = (ctx: CanvasRenderingContext2D, extraY = 0) => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(HERO_SIZE, 0);
    for (let x = HERO_SIZE; x >= 0; x -= 3) {
      ctx.lineTo(x, edgeY(x / HERO_SIZE) + extraY);
    }
    ctx.closePath();
  };

  gsc.save();
  traceGrassBand(gsc, 0);
  gsc.clip();
  gsc.drawImage(grassTopBuilt.colorCanvas, 0, 0);
  // Subtle sunlit top to rich shaded bottom gradient along overhang
  const overhangGrad = gsc.createLinearGradient(0, 0, 0, HERO_SIZE * 0.42);
  overhangGrad.addColorStop(0, 'rgba(176, 224, 96, 0.22)');
  overhangGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0)');
  overhangGrad.addColorStop(1, 'rgba(16, 48, 14, 0.36)');
  gsc.fillStyle = overhangGrad;
  gsc.fillRect(0, 0, HERO_SIZE, HERO_SIZE * 0.45);
  gsc.restore();

  // Crisp overhanging bump lift
  gsb.save();
  traceGrassBand(gsb, 8);
  gsb.fillStyle = 'rgba(20,20,20,0.65)';
  gsb.fill();
  traceGrassBand(gsb, 0);
  gsb.fillStyle = 'rgb(218,218,218)';
  gsb.fill();
  gsb.restore();

  // Individual crisp downward-pointing grass tips along the rim
  const rndSide = seededRand(303);
  for (let x = 2; x < HERO_SIZE; x += 5) {
    const by = edgeY(x / HERO_SIZE);
    const tipLen = 8 + rndSide() * 16;
    const tilt = (rndSide() - 0.5) * 6;
    const bright = rndSide();
    gsc.fillStyle = bright > 0.45 ? '#4c9c3a' : '#317328';
    gsc.beginPath();
    gsc.moveTo(x - 3.5, by - 4);
    gsc.lineTo(x + 3.5, by - 4);
    gsc.lineTo(x + tilt, by + tipLen);
    gsc.closePath();
    gsc.fill();
  }

  const grassSide: PbrTexturePair = {
    map: configureTexture(gsColor, true, aniso, true),
    bumpMap: configureTexture(gsBump, false, aniso, true),
  };

  // 4. Iconic OAK WOOD BARK (512x512): Bold vertical bark plates & deep dark fissures
  const barkBuilt = buildHybridPair(
    HERO_SIZE,
    aniso,
    (u, v) => {
      const warp = fbm(u, v, 4, 3, 191) * 0.08;
      const ridge = Math.sin((u + warp) * Math.PI * 18) * 0.5 + 0.5;
      const grain = fbm((u + warp + 1) % 1, v, 10, 4, 199);
      const t = clamp01(ridge * 0.65 + grain * 0.35);
      const col = mixRgb([58, 36, 21], [126, 84, 52], t);
      return { color: col, height: 0.25 + t * 0.65 };
    },
    (cCtx, bCtx, s) => {
      const rnd = seededRand(404);
      cCtx.lineCap = 'round';
      bCtx.lineCap = 'round';

      // Bold flowing vertical dark bark fissures
      const furrowCount = 16;
      for (let i = 0; i < furrowCount; i++) {
        const baseX = (i / furrowCount) * s + (rnd() - 0.5) * 14;
        const pts: Array<[number, number]> = [];
        let cx = baseX;
        for (let y = 0; y <= s; y += 32) {
          pts.push([cx, y]);
          cx += (rnd() - 0.5) * 18;
        }

        // Deep dark shadow groove
        cCtx.strokeStyle = 'rgba(30, 17, 9, 0.85)';
        cCtx.lineWidth = 5 + rnd() * 5.5;
        cCtx.beginPath();
        pts.forEach(([px, py], idx) => (idx === 0 ? cCtx.moveTo(px, py) : cCtx.lineTo(px, py)));
        cCtx.stroke();

        // Warm sunlit bark ridge highlight immediately next to groove
        cCtx.strokeStyle = 'rgba(164, 114, 72, 0.52)';
        cCtx.lineWidth = 3 + rnd() * 3;
        cCtx.beginPath();
        pts.forEach(([px, py], idx) =>
          idx === 0 ? cCtx.moveTo(px + 6, py) : cCtx.lineTo(px + 6, py),
        );
        cCtx.stroke();

        // Bump groove
        bCtx.strokeStyle = 'rgba(18, 18, 18, 0.9)';
        bCtx.lineWidth = 6 + rnd() * 4;
        bCtx.beginPath();
        pts.forEach(([px, py], idx) => (idx === 0 ? bCtx.moveTo(px, py) : bCtx.lineTo(px, py)));
        bCtx.stroke();
      }

      // Fine vertical wood fibers
      for (let i = 0; i < 240; i++) {
        const x = rnd() * s;
        const y = rnd() * s;
        const h = 22 + rnd() * 64;
        cCtx.strokeStyle =
          rnd() > 0.5 ? 'rgba(42, 25, 14, 0.35)' : 'rgba(156, 108, 68, 0.3)';
        cCtx.lineWidth = 1.2 + rnd() * 1.4;
        cCtx.beginPath();
        cCtx.moveTo(x, y);
        cCtx.lineTo(x + (rnd() - 0.5) * 6, y + h);
        cCtx.stroke();
      }
    },
  );

  // 5. Iconic CUT OAK END-GRAIN (512x512): Square dark bark rim + creamy wood + bold concentric rings
  const woodEndBuilt = buildHybridPair(
    HERO_SIZE,
    aniso,
    (u, v) => {
      const dx = u - 0.5;
      const dy = v - 0.5;
      const wobble = (fbm(u, v, 5, 3, 211) - 0.5) * 0.04;
      const dist = Math.hypot(dx, dy) + wobble;
      const ring = Math.sin(dist * Math.PI * 26) * 0.5 + 0.5;
      const heart = clamp01(1 - dist * 2.1);
      let col = mixRgb([178, 126, 74], [228, 184, 130], ring);
      col = mixRgb(col, [142, 92, 50], heart * 0.45);
      return { color: col, height: 0.45 + ring * 0.25 };
    },
    (cCtx, bCtx, s) => {
      const cx = s * 0.5;
      const cy = s * 0.5;

      // Crisp hand-drawn wobbly concentric growth rings
      const rings = 9;
      for (let r = 1; r <= rings; r++) {
        const radius = (r / (rings + 1)) * s * 0.46;
        cCtx.strokeStyle =
          r % 2 === 0 ? 'rgba(98, 60, 28, 0.58)' : 'rgba(132, 86, 46, 0.42)';
        cCtx.lineWidth = r % 3 === 0 ? 3.4 : 2.0;
        bCtx.strokeStyle = 'rgba(70, 70, 70, 0.45)';
        bCtx.lineWidth = 2.4;

        cCtx.beginPath();
        bCtx.beginPath();
        for (let a = 0; a <= 64; a++) {
          const ang = (a / 64) * Math.PI * 2;
          const wob =
            Math.sin(ang * 3 + r * 1.1) * 4.5 + Math.cos(ang * 5 - r * 0.7) * 2.2;
          const px = cx + Math.cos(ang) * (radius + wob);
          const py = cy + Math.sin(ang) * (radius + wob);
          if (a === 0) {
            cCtx.moveTo(px, py);
            bCtx.moveTo(px, py);
          } else {
            cCtx.lineTo(px, py);
            bCtx.lineTo(px, py);
          }
        }
        cCtx.closePath();
        bCtx.closePath();
        cCtx.stroke();
        bCtx.stroke();
      }

      // Dark center pith & thin natural radial drying checks
      cCtx.fillStyle = '#5c361a';
      cCtx.beginPath();
      cCtx.arc(cx, cy, 8, 0, Math.PI * 2);
      cCtx.fill();

      const cracks = [0.4, 2.3, 4.1, 5.4];
      for (const ang of cracks) {
        const len = s * (0.14 + ((ang * 13) % 1) * 0.14);
        cCtx.strokeStyle = 'rgba(62, 36, 16, 0.62)';
        cCtx.lineWidth = 2.2;
        cCtx.beginPath();
        cCtx.moveTo(cx, cy);
        cCtx.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
        cCtx.stroke();
      }

      // Thick unmistakable dark-brown square bark outer ring framing the cut wood
      const border = s * 0.11;
      cCtx.strokeStyle = '#4a2e1a';
      cCtx.lineWidth = border * 2;
      cCtx.strokeRect(0, 0, s, s);

      cCtx.strokeStyle = '#2d1a0d';
      cCtx.lineWidth = 5;
      cCtx.strokeRect(border, border, s - border * 2, s - border * 2);

      // Pale inner cambium ring accent
      cCtx.strokeStyle = 'rgba(244, 212, 168, 0.55)';
      cCtx.lineWidth = 3;
      cCtx.strokeRect(border + 4, border + 4, s - (border + 4) * 2, s - (border + 4) * 2);

      bCtx.strokeStyle = 'rgb(210,210,210)';
      bCtx.lineWidth = border * 2;
      bCtx.strokeRect(0, 0, s, s);
      bCtx.strokeStyle = 'rgb(30,30,30)';
      bCtx.lineWidth = 6;
      bCtx.strokeRect(border, border, s - border * 2, s - border * 2);
    },
    true,
  );

  // 6. Iconic LEAVES (512x512): ~240 crisp layered smooth pointed leaves with veins & deep gaps
  const leavesBuilt = buildHybridPair(
    HERO_SIZE,
    aniso,
    (u, v) => {
      const n = fbm(u, v, 8, 3, 263);
      return { color: mixRgb([28, 74, 30], [46, 102, 38], n), height: 0.1 + n * 0.12 };
    },
    (cCtx, bCtx, s) => {
      const rnd = seededRand(505);
      const drawLeaf = (
        ctx: CanvasRenderingContext2D,
        x: number,
        y: number,
        len: number,
        wid: number,
        ang: number,
        fill: string,
        stroke: string,
        vein: string | null,
      ) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(-len * 0.5, 0);
        ctx.quadraticCurveTo(0, -wid, len * 0.5, 0);
        ctx.quadraticCurveTo(0, wid, -len * 0.5, 0);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2.0;
        ctx.stroke();

        if (vein) {
          ctx.strokeStyle = vein;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-len * 0.42, 0);
          ctx.lineTo(len * 0.36, 0);
          ctx.moveTo(-len * 0.1, 0);
          ctx.lineTo(len * 0.08, -wid * 0.42);
          ctx.moveTo(-len * 0.1, 0);
          ctx.lineTo(len * 0.08, wid * 0.42);
          ctx.stroke();
        }
        ctx.restore();
      };

      const palette = [
        { fill: '#2f7c34', stroke: '#1d5122', vein: null, bump: 95 },
        { fill: '#439c3e', stroke: '#276428', vein: 'rgba(168, 226, 108, 0.38)', bump: 145 },
        { fill: '#60bc4a', stroke: '#32782c', vein: 'rgba(198, 244, 126, 0.48)', bump: 195 },
        { fill: '#88d658', stroke: '#448c34', vein: 'rgba(226, 255, 168, 0.62)', bump: 242 },
      ];

      // Paint 4 depth layers back-to-front with seamless wrapping across tile borders
      for (let layer = 0; layer < 4; layer++) {
        const p = palette[layer];
        const count = layer === 0 ? 78 : layer === 1 ? 74 : layer === 2 ? 64 : 44;
        for (let i = 0; i < count; i++) {
          const x = rnd() * s;
          const y = rnd() * s;
          const len = (50 + rnd() * 34) * (1 - layer * 0.06);
          const wid = len * (0.46 + rnd() * 0.14);
          const ang = rnd() * Math.PI * 2;
          const bv = `rgb(${p.bump},${p.bump},${p.bump})`;

          for (let ox = -1; ox <= 1; ox++) {
            for (let oy = -1; oy <= 1; oy++) {
              const px = x + ox * s;
              const py = y + oy * s;
              if (px < -len || px > s + len || py < -len || py > s + len) continue;
              // Soft dark drop shadow beneath brighter upper leaves
              if (layer >= 2) {
                drawLeaf(cCtx, px + 3, py + 4, len, wid, ang, 'rgba(8, 24, 10, 0.42)', 'rgba(8,24,10,0.2)', null);
              }
              drawLeaf(cCtx, px, py, len, wid, ang, p.fill, p.stroke, p.vein);
              drawLeaf(bCtx, px, py, len, wid, ang, bv, 'rgb(30,30,30)', null);
            }
          }
        }
      }
    },
  );

  // 7. Crisp sunlit sculpted highland limestone (256x256)
  const stoneBuilt = buildHybridPair(STD_SIZE, aniso, (u, v) => {
    const warp = fbm(u, v, 4, 3, 71) * 0.12;
    const strata = fbm(u + warp, v * 0.7 + warp * 0.6, 5, 4, 83);
    const fine = fbm(u, v, 16, 3, 97);
    const vein = Math.abs(fbm(u + warp * 1.4, v + warp, 6, 3, 109) - 0.5);
    const crack = clamp01(1 - vein * 20);
    const quartz = clamp01((fine - 0.68) * 2.4);
    let col = mixRgb([128, 136, 144], [182, 188, 194], strata);
    col = mixRgb(col, [212, 218, 224], quartz * 0.65);
    col = mixRgb(col, [86, 94, 102], crack * 0.34);
    const h = 0.5 + (strata - 0.5) * 0.42 + (fine - 0.5) * 0.24 - crack * 0.28;
    return { color: col, height: h };
  });

  // 8. Crisp sculpted charcoal-slate basalt (for basalt highlands & gold ore, 256x256)
  const basaltBuilt = buildHybridPair(STD_SIZE, aniso, (u, v) => {
    const warp = fbm(u, v, 4, 3, 131) * 0.1;
    const strata = fbm(u * 1.4 + warp, v * 0.55 + warp, 6, 4, 149);
    const fine = fbm(u, v, 18, 3, 163);
    const vein = Math.abs(fbm(u + warp, v - warp, 7, 3, 173) - 0.5);
    const crack = clamp01(1 - vein * 20);
    let col = mixRgb([52, 58, 68], [92, 100, 114], strata);
    col = mixRgb(col, [28, 32, 39], crack * 0.58);
    return {
      color: col,
      height: 0.45 + (strata - 0.5) * 0.5 + (fine - 0.5) * 0.22 - crack * 0.42,
    };
  });

  // 9. Silky oiled oak plank (256x256)
  const plankBuilt = buildHybridPair(STD_SIZE, aniso, (u, v) => {
    const warp = fbm(u, v, 4, 3, 223) * 0.06;
    const streaks = Math.sin((v + warp * 1.4) * Math.PI * 20) * 0.5 + 0.5;
    const detail = fbm(u, (v + warp + 1) % 1, 8, 4, 229);
    const t = clamp01(streaks * 0.55 + detail * 0.45);
    const col = mixRgb([178, 122, 68], [226, 170, 104], t);
    return { color: col, height: 0.35 + t * 0.45 };
  });

  // 10. Dressed warm travertine limestone brick (256x256)
  const brickBuilt = buildHybridPair(STD_SIZE, aniso, (u, v) => {
    const n1 = fbm(u, v, 6, 4, 241);
    const n2 = fbm(u, v, 18, 3, 251);
    const col = mixRgb([118, 112, 103], [164, 156, 144], n1 * 0.75 + n2 * 0.25);
    return { color: col, height: 0.35 + n1 * 0.38 + n2 * 0.25 };
  });

  // 11. Warm wind-rippled golden SAND (256x256)
  const sandBuilt = buildHybridPair(
    STD_SIZE,
    aniso,
    (u, v) => {
      const ripple = Math.sin((v * 8 + fbm(u, v, 3, 2, 307) * 0.9) * Math.PI * 2) * 0.5 + 0.5;
      const grain = fbm(u, v, 24, 3, 311);
      let col = mixRgb([196, 168, 112], [228, 204, 150], ripple * 0.65 + grain * 0.35);
      col = mixRgb(col, [162, 132, 82], clamp01((0.36 - grain) * 1.4));
      return { color: col, height: 0.35 + ripple * 0.4 + grain * 0.25 };
    },
    (cCtx, _bCtx, s) => {
      const rnd = seededRand(313);
      for (let i = 0; i < 180; i++) {
        cCtx.fillStyle = rnd() > 0.5 ? 'rgba(255,248,224,0.32)' : 'rgba(138,108,64,0.28)';
        cCtx.fillRect(rnd() * s, rnd() * s, 2, 2);
      }
    },
  );

  // 12. Soft crisp SNOW TOP (256x256)
  const snowTopBuilt = buildHybridPair(
    STD_SIZE,
    aniso,
    (u, v) => {
      const drift = fbm(u, v, 5, 3, 331);
      const fine = fbm(u, v, 18, 2, 337);
      const col = mixRgb([204, 222, 238], [244, 249, 255], drift * 0.72 + fine * 0.28);
      return { color: col, height: 0.5 + (drift - 0.5) * 0.45 + (fine - 0.5) * 0.2 };
    },
  );

  // 13. SNOW SIDE (256x256): cold dirt + scalloped overhanging white snow cap
  const ssColor = makeCanvas(STD_SIZE);
  const ssBump = makeCanvas(STD_SIZE);
  const ssc = ssColor.getContext('2d')!;
  const ssb = ssBump.getContext('2d')!;
  ssc.drawImage(dirtBuilt.colorCanvas, 0, 0, STD_SIZE, STD_SIZE);
  ssb.drawImage(dirtBuilt.bumpCanvas, 0, 0, STD_SIZE, STD_SIZE);
  // Cool slight frost tint over dirt base
  ssc.fillStyle = 'rgba(42, 58, 78, 0.2)';
  ssc.fillRect(0, 0, STD_SIZE, STD_SIZE);
  const snowEdge = (x: number) =>
    STD_SIZE * 0.3 +
    Math.sin((x / STD_SIZE) * Math.PI * 6) * STD_SIZE * 0.05 +
    Math.cos((x / STD_SIZE) * Math.PI * 10 + 1.1) * STD_SIZE * 0.025;
  ssc.fillStyle = 'rgba(22, 34, 48, 0.36)';
  ssc.beginPath();
  ssc.moveTo(0, 0);
  ssc.lineTo(STD_SIZE, 0);
  for (let x = STD_SIZE; x >= 0; x -= 4) ssc.lineTo(x, snowEdge(x) + 7);
  ssc.closePath();
  ssc.fill();
  const sGrad = ssc.createLinearGradient(0, 0, 0, STD_SIZE * 0.38);
  sGrad.addColorStop(0, '#f4f9ff');
  sGrad.addColorStop(0.75, '#dceaf6');
  sGrad.addColorStop(1, '#bdd3e8');
  ssc.fillStyle = sGrad;
  ssc.beginPath();
  ssc.moveTo(0, 0);
  ssc.lineTo(STD_SIZE, 0);
  for (let x = STD_SIZE; x >= 0; x -= 4) ssc.lineTo(x, snowEdge(x));
  ssc.closePath();
  ssc.fill();
  ssb.fillStyle = 'rgb(240,240,240)';
  ssb.beginPath();
  ssb.moveTo(0, 0);
  ssb.lineTo(STD_SIZE, 0);
  for (let x = STD_SIZE; x >= 0; x -= 4) ssb.lineTo(x, snowEdge(x));
  ssb.closePath();
  ssb.fill();
  const snowSide: PbrTexturePair = {
    map: configureTexture(ssColor, true, aniso, true),
    bumpMap: configureTexture(ssBump, false, aniso, true),
  };

  // 14. CRAFTING TABLE TOP (256x256): rich oak border + crisp 3x3 beveled crafting grid
  const ctColor = makeCanvas(STD_SIZE);
  const ctBump = makeCanvas(STD_SIZE);
  const ctc = ctColor.getContext('2d')!;
  const ctb = ctBump.getContext('2d')!;
  ctc.drawImage(plankBuilt.colorCanvas, 0, 0, STD_SIZE, STD_SIZE);
  ctb.drawImage(plankBuilt.bumpCanvas, 0, 0, STD_SIZE, STD_SIZE);
  // Dark outer walnut frame
  ctc.strokeStyle = '#4e2f19';
  ctc.lineWidth = 24;
  ctc.strokeRect(12, 12, STD_SIZE - 24, STD_SIZE - 24);
  ctb.strokeStyle = 'rgb(220,220,220)';
  ctb.lineWidth = 20;
  ctb.strokeRect(12, 12, STD_SIZE - 24, STD_SIZE - 24);
  // 3x3 recessed squares
  const pad = 28;
  const inner = STD_SIZE - pad * 2;
  const cell = inner / 3;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const x = pad + c * cell;
      const y = pad + r * cell;
      ctc.fillStyle = (r + c) % 2 === 0 ? 'rgba(222,174,114,0.55)' : 'rgba(196,144,86,0.55)';
      ctc.fillRect(x + 4, y + 4, cell - 8, cell - 8);
      ctc.strokeStyle = '#3b2211';
      ctc.lineWidth = 5;
      ctc.strokeRect(x + 2, y + 2, cell - 4, cell - 4);
      ctb.strokeStyle = 'rgb(30,30,30)';
      ctb.lineWidth = 6;
      ctb.strokeRect(x + 2, y + 2, cell - 4, cell - 4);
    }
  }
  const craftingTop: PbrTexturePair = {
    map: configureTexture(ctColor, true, aniso, true),
    bumpMap: configureTexture(ctBump, false, aniso, true),
  };

  // 15. CRAFTING TABLE SIDE (256x256): framed oak planks + hanging iron saw & hammer silhouettes
  const csColor = makeCanvas(STD_SIZE);
  const csBump = makeCanvas(STD_SIZE);
  const csc = csColor.getContext('2d')!;
  const csb = csBump.getContext('2d')!;
  csc.drawImage(plankBuilt.colorCanvas, 0, 0, STD_SIZE, STD_SIZE);
  csb.drawImage(plankBuilt.bumpCanvas, 0, 0, STD_SIZE, STD_SIZE);
  // Horizontal top & bottom rail + vertical plank seams
  csc.fillStyle = '#5a381f';
  csc.fillRect(0, 0, STD_SIZE, 28);
  csc.fillRect(0, STD_SIZE - 22, STD_SIZE, 22);
  csc.fillRect(0, 0, 18, STD_SIZE);
  csc.fillRect(STD_SIZE - 18, 0, 18, STD_SIZE);
  csc.strokeStyle = '#3e2513';
  csc.lineWidth = 4;
  for (const x of [68, 128, 188]) {
    csc.beginPath();
    csc.moveTo(x, 28);
    csc.lineTo(x, STD_SIZE - 22);
    csc.stroke();
  }
  // Hanging steel hand saw (left)
  csc.fillStyle = '#2d241c';
  csc.fillRect(46, 48, 30, 16);
  csc.fillStyle = '#aeb6be';
  csc.fillRect(52, 64, 18, 108);
  csc.strokeStyle = '#3e444b';
  csc.lineWidth = 3;
  csc.strokeRect(52, 64, 18, 108);
  // Hanging iron hammer (right)
  csc.fillStyle = '#6f4827';
  csc.fillRect(164, 72, 14, 106);
  csc.fillStyle = '#4f565e';
  csc.fillRect(142, 48, 58, 26);
  csc.strokeStyle = '#282d32';
  csc.lineWidth = 3;
  csc.strokeRect(142, 48, 58, 26);
  // Peg strip
  csc.fillStyle = '#2b1b10';
  csc.fillRect(36, 40, STD_SIZE - 72, 8);
  csb.fillStyle = 'rgb(215,215,215)';
  csb.fillRect(52, 64, 18, 108);
  csb.fillRect(142, 48, 58, 26);
  csb.fillRect(164, 72, 14, 106);
  const craftingSide: PbrTexturePair = {
    map: configureTexture(csColor, true, aniso, true),
    bumpMap: configureTexture(csBump, false, aniso, true),
  };

  // 16. FURNACE TOP (256x256): dressed stone + dark recessed chimney grate
  const ftColor = makeCanvas(STD_SIZE);
  const ftBump = makeCanvas(STD_SIZE);
  const ftc = ftColor.getContext('2d')!;
  const ftb = ftBump.getContext('2d')!;
  ftc.drawImage(stoneBuilt.colorCanvas, 0, 0, STD_SIZE, STD_SIZE);
  ftb.drawImage(stoneBuilt.bumpCanvas, 0, 0, STD_SIZE, STD_SIZE);
  ftc.strokeStyle = '#4c5258';
  ftc.lineWidth = 14;
  ftc.strokeRect(7, 7, STD_SIZE - 14, STD_SIZE - 14);
  ftc.fillStyle = '#25292e';
  ftc.fillRect(68, 68, 120, 120);
  ftb.fillStyle = 'rgb(24,24,24)';
  ftb.fillRect(68, 68, 120, 120);
  ftc.strokeStyle = '#5a6169';
  ftc.lineWidth = 8;
  for (const x of [98, 128, 158]) {
    ftc.beginPath();
    ftc.moveTo(x, 68);
    ftc.lineTo(x, 188);
    ftc.stroke();
  }
  const furnaceTop: PbrTexturePair = {
    map: configureTexture(ftColor, true, aniso, true),
    bumpMap: configureTexture(ftBump, false, aniso, true),
  };

  // 17. COBBLESTONE (256x256): tight interlocking fitted polygonal masonry stones with crisp mortar
  const cobbleBuilt = buildHybridPair(
    STD_SIZE,
    aniso,
    (u, v) => {
      const n = fbm(u, v, 8, 3, 401);
      return { color: mixRgb([56, 61, 68], [80, 86, 94], n), height: 0.08 + n * 0.08 };
    },
    (cCtx, bCtx, s) => {
      const rnd = seededRand(409);
      const palettes: Array<[Rgb, Rgb, Rgb]> = [
        [[112, 118, 126], [150, 156, 164], [192, 198, 204]],
        [[102, 108, 116], [136, 142, 150], [176, 182, 188]],
        [[124, 122, 116], [160, 158, 150], [198, 196, 188]],
        [[94, 102, 108], [126, 134, 140], [168, 176, 182]],
      ];
      // Build 4 staggered fitted masonry rows with varied stone widths
      const rows = 4;
      const rowH = s / rows;
      const mortar = Math.max(3, Math.round(s * 0.022));
      for (let r = 0; r < rows; r++) {
        const y0 = r * rowH;
        const count = r % 2 === 0 ? 3 : 4;
        const widths: number[] = [];
        let sum = 0;
        for (let c = 0; c < count; c++) {
          const w = 0.72 + rnd() * 0.56;
          widths.push(w);
          sum += w;
        }
        let cursor = (r % 2 === 1 ? 0.14 : 0) * s;
        for (let c = 0; c < count; c++) {
          const sw = (widths[c] / sum) * s;
          const pal = palettes[Math.floor(rnd() * palettes.length)];
          const bump = Math.round(165 + rnd() * 72);
          const x0 = cursor;
          const pad = mortar * 0.65;
          const j1 = (rnd() - 0.5) * 4;
          const j2 = (rnd() - 0.5) * 4;
          const j3 = (rnd() - 0.5) * 4;
          const j4 = (rnd() - 0.5) * 4;
          const pts: Array<[number, number]> = [
            [pad + 4, pad + j1],
            [sw - pad - 4, pad + j2],
            [sw - pad, pad + 6],
            [sw - pad + j3, rowH - pad - 6],
            [sw - pad - 6, rowH - pad + j4],
            [pad + 6, rowH - pad - j1 * 0.5],
            [pad, rowH - pad - 6],
            [pad - j2 * 0.5, pad + 6],
          ];
          const tracePoly = (ctx: CanvasRenderingContext2D) => {
            ctx.beginPath();
            ctx.moveTo(pts[0][0], pts[0][1]);
            for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
            ctx.closePath();
          };
          for (const ox of [-s, 0, s]) {
            const px = x0 + ox;
            if (px > s + 10 || px + sw < -10) continue;
            cCtx.save();
            cCtx.translate(px, y0);
            tracePoly(cCtx);
            const grad = cCtx.createLinearGradient(0, 0, sw * 0.5, rowH);
            grad.addColorStop(0, `rgb(${pal[2][0]},${pal[2][1]},${pal[2][2]})`);
            grad.addColorStop(0.32, `rgb(${pal[1][0]},${pal[1][1]},${pal[1][2]})`);
            grad.addColorStop(1, `rgb(${pal[0][0]},${pal[0][1]},${pal[0][2]})`);
            cCtx.fillStyle = grad;
            cCtx.fill();
            cCtx.strokeStyle = 'rgba(26, 30, 35, 0.78)';
            cCtx.lineWidth = Math.max(1.5, s * 0.01);
            cCtx.stroke();
            // Subtle sunlit upper bevel highlight
            cCtx.strokeStyle = 'rgba(236, 240, 244, 0.34)';
            cCtx.lineWidth = Math.max(1, s * 0.008);
            cCtx.beginPath();
            cCtx.moveTo(pts[0][0], pts[0][1] + 2);
            cCtx.lineTo(pts[1][0], pts[1][1] + 2);
            cCtx.stroke();
            cCtx.restore();

            bCtx.save();
            bCtx.translate(px, y0);
            tracePoly(bCtx);
            bCtx.fillStyle = `rgb(${bump},${bump},${bump})`;
            bCtx.fill();
            bCtx.strokeStyle = 'rgb(24,24,24)';
            bCtx.lineWidth = Math.max(2, s * 0.012);
            bCtx.stroke();
            bCtx.restore();
          }
          cursor += sw;
        }
      }
      // Sparse faint moss peeking into a few mortar seams
      for (let i = 0; i < 8; i++) {
        cCtx.fillStyle = 'rgba(68, 114, 52, 0.28)';
        const mr = Math.round(rnd() * rows) * rowH;
        cCtx.beginPath();
        cCtx.ellipse(rnd() * s, mr, 8 + rnd() * 12, 3 + rnd() * 4, 0, 0, Math.PI * 2);
        cCtx.fill();
      }
    },
  );

  // 18. BIRCH BARK (256x256): creamy-white papery bark with horizontal charcoal lenticels
  const birchBarkBuilt = buildHybridPair(
    STD_SIZE,
    aniso,
    (u, v) => {
      const fine = fbm(u * 2.5, v * 0.8, 6, 3, 431);
      const band = fbm(u * 0.5, v * 3.5, 4, 2, 439);
      const col = mixRgb([214, 207, 194], [244, 240, 231], clamp01(fine * 0.6 + band * 0.4));
      return { color: col, height: 0.62 + (fine - 0.5) * 0.16 };
    },
    (cCtx, bCtx, s) => {
      const rnd = seededRand(443);
      for (let i = 0; i < 42; i++) {
        const y = rnd() * s;
        const x = rnd() * s;
        const w = 18 + rnd() * 58;
        const h = 3 + rnd() * 7;
        const dark = rnd() > 0.25 ? '#2d2b28' : '#52493f';
        for (let ox = -1; ox <= 1; ox++) {
          const px = x + ox * s;
          if (px + w < 0 || px > s) continue;
          cCtx.fillStyle = dark;
          cCtx.beginPath();
          cCtx.ellipse(px + w * 0.5, y, w * 0.5, h * 0.5, (rnd() - 0.5) * 0.06, 0, Math.PI * 2);
          cCtx.fill();
          cCtx.fillStyle = 'rgba(138, 126, 108, 0.35)';
          cCtx.fillRect(px + 2, y + h * 0.35, w - 4, 2.2);
          bCtx.fillStyle = 'rgb(70,70,70)';
          bCtx.fillRect(px, y - h * 0.4, w, h * 0.8);
        }
      }
      // Two slightly thicker dark birch bark knots
      for (const [kx, ky, kw, kh] of [
        [72, 92, 42, 14],
        [182, 178, 48, 16],
      ]) {
        cCtx.fillStyle = '#24221f';
        cCtx.beginPath();
        cCtx.ellipse(kx, ky, kw * 0.5, kh * 0.5, -0.05, 0, Math.PI * 2);
        cCtx.fill();
        cCtx.fillStyle = '#6f5f4c';
        cCtx.beginPath();
        cCtx.ellipse(kx, ky, kw * 0.24, kh * 0.22, 0, 0, Math.PI * 2);
        cCtx.fill();
        bCtx.fillStyle = 'rgb(36,36,36)';
        bCtx.beginPath();
        bCtx.ellipse(kx, ky, kw * 0.5, kh * 0.5, 0, 0, Math.PI * 2);
        bCtx.fill();
      }
    },
  );

  // 19. BIRCH END (256x256): pale cream concentric wood rings inside a crisp white bark rim
  const birchEndBuilt = buildHybridPair(
    STD_SIZE,
    aniso,
    (u, v) => {
      const dx = u - 0.5;
      const dy = v - 0.5;
      const dist = Math.hypot(dx, dy);
      const edge = Math.max(Math.abs(dx), Math.abs(dy));
      if (edge > 0.435) {
        const b = fbm(u, v, 10, 2, 457);
        return { color: mixRgb([216, 211, 200], [244, 241, 234], b), height: 0.72 };
      }
      const warp = fbm(u, v, 5, 3, 461) * 0.045;
      const rings = Math.sin((dist + warp) * Math.PI * 26) * 0.5 + 0.5;
      const col = mixRgb([198, 174, 134], [240, 224, 188], rings);
      return { color: col, height: 0.42 + rings * 0.28 };
    },
    (cCtx, bCtx, s) => {
      cCtx.strokeStyle = '#38342f';
      cCtx.lineWidth = 4;
      cCtx.strokeRect(16, 16, s - 32, s - 32);
      bCtx.strokeStyle = 'rgb(40,40,40)';
      bCtx.lineWidth = 5;
      bCtx.strokeRect(16, 16, s - 32, s - 32);
    },
    true,
  );

  // 20. RED TERRACOTTA BRICK (256x256)
  const redBrickBuilt = buildHybridPair(STD_SIZE, aniso, (u, v) => {
    const n1 = fbm(u, v, 6, 4, 479);
    const n2 = fbm(u, v, 18, 3, 487);
    const col = mixRgb([148, 56, 42], [202, 86, 66], n1 * 0.72 + n2 * 0.28);
    return { color: col, height: 0.38 + n1 * 0.35 + n2 * 0.24 };
  });

  // 21. BOOKSHELF SIDE (256x256): framed oak cabinet with 2 rows of colorful leather-bound books
  const bsColor = makeCanvas(STD_SIZE);
  const bsBump = makeCanvas(STD_SIZE);
  const bsc = bsColor.getContext('2d')!;
  const bsb = bsBump.getContext('2d')!;
  bsc.drawImage(plankBuilt.colorCanvas, 0, 0, STD_SIZE, STD_SIZE);
  bsb.drawImage(plankBuilt.bumpCanvas, 0, 0, STD_SIZE, STD_SIZE);
  // Dark outer walnut trim
  bsc.strokeStyle = '#4e2f19';
  bsc.lineWidth = 10;
  bsc.strokeRect(5, 5, STD_SIZE - 10, STD_SIZE - 10);
  const bookColors = [
    ['#a82e28', '#d95348'],
    ['#2b5d8f', '#4e8bc4'],
    ['#2f7344', '#4fa367'],
    ['#b88224', '#e3b14d'],
    ['#6e3b7a', '#9e62ab'],
    ['#2e7a78', '#52aba8'],
    ['#c9bba3', '#e8decb'],
    ['#8f4226', '#c26944'],
  ];
  const shelfRows = [
    { y: 26, h: 90 },
    { y: 140, h: 90 },
  ];
  const bRnd = seededRand(521);
  for (const row of shelfRows) {
    // Deep dark recessed cavity
    bsc.fillStyle = '#1b120c';
    bsc.fillRect(14, row.y, STD_SIZE - 28, row.h);
    bsb.fillStyle = 'rgb(20,20,20)';
    bsb.fillRect(14, row.y, STD_SIZE - 28, row.h);

    let bx = 17;
    while (bx < STD_SIZE - 28) {
      const bw = Math.min(18 + Math.floor(bRnd() * 14), STD_SIZE - 17 - bx);
      if (bw < 13) break;
      const bh = row.h - 10 - Math.floor(bRnd() * 14);
      const by = row.y + row.h - bh;
      const [darkC, lightC] = bookColors[Math.floor(bRnd() * bookColors.length)];
      const bg = bsc.createLinearGradient(bx, 0, bx + bw, 0);
      bg.addColorStop(0, darkC);
      bg.addColorStop(0.35, lightC);
      bg.addColorStop(1, darkC);
      bsc.fillStyle = bg;
      bsc.fillRect(bx, by, bw - 1.5, bh);
      // Spine gold band accents
      bsc.fillStyle = '#e8c468';
      bsc.fillRect(bx + 2, by + 11, bw - 5.5, 3);
      bsc.fillRect(bx + 2, by + bh - 15, bw - 5.5, 3);
      if (bw >= 23) {
        bsc.fillStyle = 'rgba(255,244,214,0.65)';
        bsc.fillRect(bx + 4, by + 24, bw - 9.5, 16);
      }
      // Subtle top page edges & outline
      bsc.fillStyle = '#efe5cf';
      bsc.fillRect(bx + 1, by, bw - 3.5, 3.5);
      bsc.strokeStyle = 'rgba(18,12,8,0.65)';
      bsc.lineWidth = 1.6;
      bsc.strokeRect(bx, by, bw - 1.5, bh);

      bsb.fillStyle = 'rgb(205,205,205)';
      bsb.fillRect(bx + 1, by, bw - 3, bh);
      bx += bw + 1;
    }
    // Cast shadow from shelf board directly above
    const sh = bsc.createLinearGradient(0, row.y, 0, row.y + 18);
    sh.addColorStop(0, 'rgba(12,7,4,0.68)');
    sh.addColorStop(1, 'rgba(12,7,4,0)');
    bsc.fillStyle = sh;
    bsc.fillRect(14, row.y, STD_SIZE - 28, 18);
  }
  const bookshelfSide: PbrTexturePair = {
    map: configureTexture(bsColor, true, aniso, true),
    bumpMap: configureTexture(bsBump, false, aniso, true),
  };

  // 22. TNT SIDE (256x256): bundled vibrant red dynamite sticks + crisp white band + bold TNT text
  const tntSColor = makeCanvas(STD_SIZE);
  const tntSBump = makeCanvas(STD_SIZE);
  const tsc = tntSColor.getContext('2d')!;
  const tsb = tntSBump.getContext('2d')!;
  const sticks = 8;
  const sw = STD_SIZE / sticks;
  for (let i = 0; i < sticks; i++) {
    const x = i * sw;
    const g = tsc.createLinearGradient(x, 0, x + sw, 0);
    g.addColorStop(0, '#8f1b15');
    g.addColorStop(0.28, '#df372c');
    g.addColorStop(0.5, '#f05042');
    g.addColorStop(0.82, '#c92a21');
    g.addColorStop(1, '#75140f');
    tsc.fillStyle = g;
    tsc.fillRect(x, 0, sw, STD_SIZE);

    const bg = tsb.createLinearGradient(x, 0, x + sw, 0);
    bg.addColorStop(0, 'rgb(40,40,40)');
    bg.addColorStop(0.5, 'rgb(240,240,240)');
    bg.addColorStop(1, 'rgb(40,40,40)');
    tsb.fillStyle = bg;
    tsb.fillRect(x, 0, sw, STD_SIZE);
  }
  // Top & bottom binding rope straps
  for (const ry of [18, 226]) {
    tsc.fillStyle = '#3a2b20';
    tsc.fillRect(0, ry, STD_SIZE, 12);
    tsc.fillStyle = '#5c4635';
    tsc.fillRect(0, ry + 3, STD_SIZE, 4);
    tsb.fillStyle = 'rgb(250,250,250)';
    tsb.fillRect(0, ry, STD_SIZE, 12);
  }
  // Crisp white wrap label band
  tsc.fillStyle = 'rgba(20, 10, 8, 0.35)';
  tsc.fillRect(0, 168, STD_SIZE, 7);
  tsc.fillStyle = '#f3eee4';
  tsc.fillRect(0, 86, STD_SIZE, 82);
  tsc.fillStyle = '#d9d1c3';
  tsc.fillRect(0, 86, STD_SIZE, 6);
  tsc.fillRect(0, 162, STD_SIZE, 6);
  tsb.fillStyle = 'rgb(252,252,252)';
  tsb.fillRect(0, 86, STD_SIZE, 82);
  // Bold dark TNT lettering
  tsc.fillStyle = '#181818';
  tsc.font = '900 58px system-ui, -apple-system, "Segoe UI", sans-serif';
  tsc.textAlign = 'center';
  tsc.textBaseline = 'middle';
  tsc.fillText('TNT', STD_SIZE * 0.5, 129);
  const tntSide: PbrTexturePair = {
    map: configureTexture(tntSColor, true, aniso, true),
    bumpMap: configureTexture(tntSBump, false, aniso, true),
  };

  // 23. TNT TOP (256x256): bundled red dynamite stick ends + dark fuse cords
  const tntTColor = makeCanvas(STD_SIZE);
  const tntTBump = makeCanvas(STD_SIZE);
  const ttc = tntTColor.getContext('2d')!;
  const ttb = tntTBump.getContext('2d')!;
  ttc.fillStyle = '#2d1c16';
  ttc.fillRect(0, 0, STD_SIZE, STD_SIZE);
  ttb.fillStyle = 'rgb(28,28,28)';
  ttb.fillRect(0, 0, STD_SIZE, STD_SIZE);
  const rN = 4;
  const stepT = STD_SIZE / rN;
  for (let ry = 0; ry < rN; ry++) {
    for (let rx = 0; rx < rN; rx++) {
      const cx = (rx + 0.5) * stepT;
      const cy = (ry + 0.5) * stepT;
      ttc.fillStyle = '#d9352b';
      ttc.beginPath();
      ttc.arc(cx, cy, stepT * 0.44, 0, Math.PI * 2);
      ttc.fill();
      ttc.fillStyle = '#b5241c';
      ttc.beginPath();
      ttc.arc(cx, cy, stepT * 0.3, 0, Math.PI * 2);
      ttc.fill();
      ttc.fillStyle = '#e8dcc4';
      ttc.beginPath();
      ttc.arc(cx, cy, stepT * 0.14, 0, Math.PI * 2);
      ttc.fill();
      ttb.fillStyle = 'rgb(215,215,215)';
      ttb.beginPath();
      ttb.arc(cx, cy, stepT * 0.42, 0, Math.PI * 2);
      ttb.fill();
      // Fuse wire toward center
      ttc.strokeStyle = '#1b1a18';
      ttc.lineWidth = 3.2;
      ttc.beginPath();
      ttc.moveTo(cx, cy);
      ttc.quadraticCurveTo((cx + 128) * 0.5, cy, 128, 128);
      ttc.stroke();
    }
  }
  ttc.fillStyle = '#1d1b18';
  ttc.beginPath();
  ttc.arc(128, 128, 22, 0, Math.PI * 2);
  ttc.fill();
  const tntTop: PbrTexturePair = {
    map: configureTexture(tntTColor, true, aniso, true),
    bumpMap: configureTexture(tntTBump, false, aniso, true),
  };

  // 24. PUMPKIN SIDE (256x256): rich autumn-orange smooth vertical sculpted ribs
  const pumpkinSideBuilt = buildHybridPair(STD_SIZE, aniso, (u, v) => {
    const rib = Math.pow(Math.abs(Math.sin(u * Math.PI * 4)), 0.55);
    const fine = fbm(u, v, 8, 3, 541);
    const col = mixRgb([158, 66, 12], [238, 128, 28], clamp01(rib * 0.8 + fine * 0.2));
    return { color: col, height: 0.22 + rib * 0.68 + fine * 0.08 };
  });

  // 25. PUMPKIN TOP (256x256): radial pumpkin ribs converging into green-brown stem socket
  const pumpkinTopBuilt = buildHybridPair(
    STD_SIZE,
    aniso,
    (u, v) => {
      const dx = u - 0.5;
      const dy = v - 0.5;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.14) {
        return { color: [72, 92, 42], height: 0.85 };
      }
      const ang = Math.atan2(dy, dx);
      const rib = Math.pow(Math.abs(Math.sin(ang * 4)), 0.55);
      const fine = fbm(u, v, 8, 2, 547);
      const col = mixRgb([156, 66, 12], [236, 126, 26], clamp01(rib * 0.78 + fine * 0.22));
      return { color: col, height: 0.25 + rib * 0.65 };
    },
    undefined,
    true,
  );

  const pairs: PbrTexturePair[] = [
    grassTopBuilt.pair,
    grassSide,
    dirtBuilt.pair,
    stoneBuilt.pair,
    basaltBuilt.pair,
    barkBuilt.pair,
    woodEndBuilt.pair,
    plankBuilt.pair,
    brickBuilt.pair,
    leavesBuilt.pair,
    sandBuilt.pair,
    snowTopBuilt.pair,
    snowSide,
    craftingTop,
    craftingSide,
    furnaceTop,
    cobbleBuilt.pair,
    birchBarkBuilt.pair,
    birchEndBuilt.pair,
    redBrickBuilt.pair,
    bookshelfSide,
    tntSide,
    tntTop,
    pumpkinSideBuilt.pair,
    pumpkinTopBuilt.pair,
  ];

  // Keep crisp 256px procedural textures across mobile, TV, and PC (only 1 shared atlas binds them)
  if (lowMem && !ultraLowMem) {
    for (const p of pairs) {
      maybeDownsamplePair(p, 256);
    }
  } else if (ultraLowMem) {
    for (const p of pairs) {
      maybeDownsamplePair(p, 256);
    }
  }
  activeNoiseSize = NOISE_SIZE;

  const contactShadow = createContactShadow();
  const all: THREE.Texture[] = [];
  for (let i = 0; i < pairs.length; i++) {
    all.push(pairs[i].map, pairs[i].bumpMap);
  }
  all.push(contactShadow);

  return {
    grassTop: grassTopBuilt.pair,
    grassSide,
    dirt: dirtBuilt.pair,
    stone: stoneBuilt.pair,
    basalt: basaltBuilt.pair,
    bark: barkBuilt.pair,
    woodEnd: woodEndBuilt.pair,
    plank: plankBuilt.pair,
    brick: brickBuilt.pair,
    leaves: leavesBuilt.pair,
    sand: sandBuilt.pair,
    snowTop: snowTopBuilt.pair,
    snowSide,
    craftingTop,
    craftingSide,
    furnaceTop,
    cobblestone: cobbleBuilt.pair,
    birchBark: birchBarkBuilt.pair,
    birchEnd: birchEndBuilt.pair,
    redBrick: redBrickBuilt.pair,
    bookshelfSide,
    tntSide,
    tntTop,
    pumpkinSide: pumpkinSideBuilt.pair,
    pumpkinTop: pumpkinTopBuilt.pair,
    contactShadow,
    dispose: () => {
      for (const t of all) t.dispose();
    },
  };
}
