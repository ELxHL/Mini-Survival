import * as THREE from 'three';
import type { PbrTexturePair, TextureLibrary } from './textures';
import {
  BLOCK_TO_VOXEL,
  VOXEL_BED,
  VOXEL_BEDROCK,
  VOXEL_COUNT,
  VOXEL_WATER,
} from './worldGen';

export const ATLAS_GRID = 8;
export const ATLAS_CELL_PX = 256;
export const ATLAS_PAD_PX = 8;

export function computeAtlasCellUV(
  slotIndex: number,
  grid = ATLAS_GRID,
  cellPx = ATLAS_CELL_PX,
  padPx = ATLAS_PAD_PX,
): [number, number, number, number] {
  const col = slotIndex % grid;
  const row = Math.floor(slotIndex / grid);
  const atlasSize = grid * cellPx;
  const inner = cellPx - padPx * 2;
  const u0 = (col * cellPx + padPx + 0.5) / atlasSize;
  const u1 = (col * cellPx + padPx + inner - 0.5) / atlasSize;
  // CanvasTexture uses flipY = true: canvas top (row * cellPx) maps to V near 1.0
  const vTop = 1 - (row * cellPx + padPx + 0.5) / atlasSize;
  const vBot = 1 - (row * cellPx + padPx + inner - 0.5) / atlasSize;
  return [u0, vBot, u1, vTop];
}

export interface WorldMaterialLibrary {
  /** Indexed by voxel ID 1..28. Used for held 1P viewmodel cubes. */
  materials: Array<THREE.Material | THREE.Material[] | null>;
  /** Single shared PBR material for all opaque terrain chunks (vertexColors AO + atlas). */
  atlasOpaqueMat: THREE.MeshStandardMaterial;
  /** Single shared material for water faces. */
  waterMat: THREE.MeshStandardMaterial;
  /** Single shared material for glass faces. */
  glassMat: THREE.MeshStandardMaterial;
  /** Flat array [v * 6 + face] -> atlas slot index (-1 if transparent/non-atlas). */
  voxelAtlasSlots: Int16Array;
  /** Flat array [slot * 4 + 0..3] = [u0, vBot, u1, vTop] in atlas UV space. */
  atlasSlotUVs: Float32Array;
  /** Toggle bumpMap relief cleanly for 'high' vs 'low' graphics settings. */
  setBumpEnabled: (enabled: boolean) => void;
  torchWood: THREE.Material;
  torchCoal: THREE.Material;
  torchFlameOuter: THREE.MeshBasicMaterial;
  torchFlameInner: THREE.MeshBasicMaterial;
  soulTorchFlameOuter: THREE.MeshBasicMaterial;
  soulTorchFlameInner: THREE.MeshBasicMaterial;
  redTorchFlameOuter: THREE.MeshBasicMaterial;
  redTorchFlameInner: THREE.MeshBasicMaterial;
  ocean: THREE.Material;
  cloud: THREE.MeshBasicMaterial;
  arrowShaft: THREE.Material;
  arrowTip: THREE.MeshBasicMaterial;
  flashMat: THREE.MeshBasicMaterial;
  dispose: () => void;
}

function makeCanvas(size: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Adds a subtle smooth beveled-edge AO & specular rim on a tile so 1x1x1 cubes read
 * with tactile non-pixel 3D depth against neighboring voxels without looking pixelated.
 * Uses only basic Canvas2D calls (no roundRect) for iOS 15 Safari (iPhone 6s) safety.
 */
function paintSoftBevel(
  ctx: CanvasRenderingContext2D,
  size: number,
  strength = 1.0,
): void {
  const w = Math.max(3, Math.round(size * 0.032));

  // Top warm highlight
  const topG = ctx.createLinearGradient(0, 0, 0, w * 2.2);
  topG.addColorStop(0, `rgba(255, 250, 236, ${0.14 * strength})`);
  topG.addColorStop(1, 'rgba(255, 250, 236, 0)');
  ctx.fillStyle = topG;
  ctx.fillRect(0, 0, size, w * 2.2);

  // Left soft highlight
  const leftG = ctx.createLinearGradient(0, 0, w * 1.8, 0);
  leftG.addColorStop(0, `rgba(255, 250, 236, ${0.08 * strength})`);
  leftG.addColorStop(1, 'rgba(255, 250, 236, 0)');
  ctx.fillStyle = leftG;
  ctx.fillRect(0, 0, w * 1.8, size);

  // Bottom shaded crease (subtle so sunlit blocks never look grid-heavy or dark)
  const botG = ctx.createLinearGradient(0, size - w * 2.4, 0, size);
  botG.addColorStop(0, 'rgba(12, 18, 16, 0)');
  botG.addColorStop(1, `rgba(12, 18, 16, ${0.12 * strength})`);
  ctx.fillStyle = botG;
  ctx.fillRect(0, size - w * 2.4, size, w * 2.4);

  // Right shaded crease
  const rightG = ctx.createLinearGradient(size - w * 2.0, 0, size, 0);
  rightG.addColorStop(0, 'rgba(12, 18, 16, 0)');
  rightG.addColorStop(1, `rgba(12, 18, 16, ${0.09 * strength})`);
  ctx.fillStyle = rightG;
  ctx.fillRect(size - w * 2.0, 0, w * 2.0, size);

  // Crisp subtle hairline border
  ctx.strokeStyle = `rgba(18, 24, 22, ${0.09 * strength})`;
  ctx.lineWidth = Math.max(1, size * 0.008);
  ctx.strokeRect(0.5, 0.5, size - 1, size - 1);
}

function makeTex(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  owned: THREE.Texture[],
  repeat = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = anisotropy;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  owned.push(tex);
  return tex;
}

function drawPaddedAtlasTile(
  ctx: CanvasRenderingContext2D,
  src: CanvasImageSource,
  slot: number,
  cellPx: number,
  padPx: number,
  alphaScale = 1,
): void {
  const col = slot % ATLAS_GRID;
  const row = Math.floor(slot / ATLAS_GRID);
  const dx = col * cellPx;
  const dy = row * cellPx;
  const inner = cellPx - padPx * 2;
  const sw = 'width' in src ? Number(src.width) : cellPx;
  const sh = 'height' in src ? Number(src.height) : cellPx;

  ctx.save();
  ctx.globalAlpha = alphaScale;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Extrude 4 borders & 4 corners into gutter padding so mipmapping never bleeds neighbor tiles
  const ix = dx + padPx;
  const iy = dy + padPx;
  ctx.drawImage(src, 0, 0, 2, 2, dx, dy, padPx, padPx);
  ctx.drawImage(src, Math.max(0, sw - 2), 0, 2, 2, ix + inner, dy, padPx, padPx);
  ctx.drawImage(src, 0, Math.max(0, sh - 2), 2, 2, dx, iy + inner, padPx, padPx);
  ctx.drawImage(src, Math.max(0, sw - 2), Math.max(0, sh - 2), 2, 2, ix + inner, iy + inner, padPx, padPx);

  ctx.drawImage(src, 0, 0, sw, 2, ix, dy, inner, padPx);
  ctx.drawImage(src, 0, Math.max(0, sh - 2), sw, 2, ix, iy + inner, inner, padPx);
  ctx.drawImage(src, 0, 0, 2, sh, dx, iy, padPx, inner);
  ctx.drawImage(src, Math.max(0, sw - 2), 0, 2, sh, ix + inner, iy, padPx, inner);

  // Center tile artwork
  ctx.drawImage(src, 0, 0, sw, sh, ix, iy, inner, inner);
  ctx.restore();
}

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  pts: Array<[number, number]>,
): void {
  if (pts.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.closePath();
}

function clonePairWithOverlay(
  pair: PbrTexturePair,
  size: number,
  bevelStrength: number,
  overlay?: (ctx: CanvasRenderingContext2D, s: number) => void,
): HTMLCanvasElement {
  const c = makeCanvas(size);
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(pair.map.image as CanvasImageSource, 0, 0, size, size);
  if (overlay) overlay(ctx, size);
  if (bevelStrength > 0) paintSoftBevel(ctx, size, bevelStrength);
  return c;
}

function paintBrickCourses(
  ctx: CanvasRenderingContext2D,
  s: number,
  mortarColor: string,
  shadeColor: string,
  hiColor: string,
  rows: number,
  cols: number,
  seed: number,
): void {
  const rnd = seededRand(seed);
  const rowH = s / rows;
  const colW = s / cols;
  const gap = Math.max(3, Math.round(s * 0.022));

  // Slight organic per-brick tint variation for depth
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 1 ? colW * 0.5 : 0;
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + offset;
      const by = r * rowH;
      const v = rnd();
      ctx.fillStyle = v > 0.52 ? hiColor : shadeColor;
      ctx.globalAlpha = 0.1 + Math.abs(v - 0.5) * 0.24;
      ctx.fillRect(bx + gap * 0.5, by + gap * 0.5, colW - gap, rowH - gap);
    }
  }
  ctx.globalAlpha = 1;

  // Recessed mortar seams
  ctx.fillStyle = mortarColor;
  for (let r = 0; r <= rows; r++) {
    const y = Math.round(r * rowH - gap * 0.5);
    ctx.fillRect(0, y, s, gap);
  }
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 1 ? colW * 0.5 : 0;
    const by = r * rowH;
    for (let c = 0; c <= cols; c++) {
      const x = Math.round(c * colW + offset - gap * 0.5);
      ctx.fillRect(x, by, gap, rowH);
    }
  }

  // Crisp top highlight & bottom lip on each brick course
  for (let r = 0; r < rows; r++) {
    const by = r * rowH;
    ctx.fillStyle = 'rgba(255, 248, 232, 0.16)';
    ctx.fillRect(0, by + gap * 0.5, s, 2.5);
    ctx.fillStyle = 'rgba(14, 12, 10, 0.24)';
    ctx.fillRect(0, by + rowH - gap * 0.5 - 2.5, s, 2.5);
  }
}

function paintOreTexture(
  basePair: PbrTexturePair,
  size: number,
  seed: number,
  darkC: string,
  midC: string,
  hiC: string,
  glowC: string | null,
): { color: HTMLCanvasElement; emissive: HTMLCanvasElement | null } {
  const color = makeCanvas(size);
  const ctx = color.getContext('2d')!;
  ctx.drawImage(basePair.map.image as CanvasImageSource, 0, 0, size, size);

  let emissive: HTMLCanvasElement | null = null;
  let eCtx: CanvasRenderingContext2D | null = null;
  if (glowC) {
    emissive = makeCanvas(size);
    eCtx = emissive.getContext('2d')!;
    eCtx.fillStyle = '#000000';
    eCtx.fillRect(0, 0, size, size);
  }

  const rnd = seededRand(seed);
  const clusters: Array<[number, number, number]> = [
    [0.24, 0.26, 0.135],
    [0.72, 0.22, 0.115],
    [0.48, 0.48, 0.125],
    [0.22, 0.72, 0.12],
    [0.74, 0.68, 0.14],
    [0.52, 0.82, 0.095],
  ];

  for (const [ux, uy, ur] of clusters) {
    const cx = (ux + (rnd() - 0.5) * 0.09) * size;
    const cy = (uy + (rnd() - 0.5) * 0.09) * size;
    const rad = ur * size * (0.86 + rnd() * 0.26);
    const sides = 5 + Math.floor(rnd() * 3);
    const rot = rnd() * Math.PI * 2;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i < sides; i++) {
      const a = rot + (i / sides) * Math.PI * 2;
      const rr = rad * (0.68 + rnd() * 0.36);
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
    }

    // Dark recessed rock socket around crystal
    ctx.save();
    ctx.translate(2, 3);
    drawPolygon(ctx, pts);
    ctx.fillStyle = 'rgba(8, 10, 14, 0.62)';
    ctx.fill();
    ctx.restore();

    // Base crystal silhouette
    drawPolygon(ctx, pts);
    ctx.fillStyle = darkC;
    ctx.fill();
    ctx.strokeStyle = 'rgba(10, 12, 16, 0.72)';
    ctx.lineWidth = Math.max(2, size * 0.012);
    ctx.stroke();

    // Mid body facet
    const midPts: Array<[number, number]> = pts.map(([px, py]) => [
      cx + (px - cx) * 0.82 - 1.5,
      cy + (py - cy) * 0.82 - 1.5,
    ]);
    drawPolygon(ctx, midPts);
    ctx.fillStyle = midC;
    ctx.fill();

    // Bright upper-left specular facet
    const hiPts: Array<[number, number]> = [
      [cx - rad * 0.12, cy - rad * 0.14],
      pts[0],
      pts[1],
      pts[2 % pts.length],
    ];
    drawPolygon(ctx, hiPts);
    ctx.fillStyle = hiC;
    ctx.fill();

    // Crisp pinpoint glint
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.arc(cx - rad * 0.24, cy - rad * 0.24, Math.max(2, rad * 0.15), 0, Math.PI * 2);
    ctx.fill();

    if (eCtx && glowC) {
      drawPolygon(eCtx, midPts);
      eCtx.fillStyle = glowC;
      eCtx.fill();
      eCtx.fillStyle = '#ffffff';
      eCtx.beginPath();
      eCtx.arc(cx - rad * 0.2, cy - rad * 0.2, Math.max(2, rad * 0.16), 0, Math.PI * 2);
      eCtx.fill();
    }
  }

  paintSoftBevel(ctx, size, 1.0);
  return { color, emissive };
}

function paintFurnaceFront(
  stonePair: PbrTexturePair,
  size: number,
): { color: HTMLCanvasElement; emissive: HTMLCanvasElement } {
  const c = clonePairWithOverlay(stonePair, size, 1.0);
  const ctx = c.getContext('2d')!;
  const e = makeCanvas(size);
  const eCtx = e.getContext('2d')!;
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  const s = size / 256;

  // Dressed sculpted stone border trim
  ctx.strokeStyle = '#5c646d';
  ctx.lineWidth = 10 * s;
  ctx.strokeRect(5 * s, 5 * s, 246 * s, 246 * s);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 3 * s;
  ctx.strokeRect(11 * s, 11 * s, 234 * s, 234 * s);

  // Upper cast-iron oven vent slot
  ctx.fillStyle = '#20242a';
  ctx.fillRect(46 * s, 42 * s, 164 * s, 44 * s);
  ctx.strokeStyle = '#8b949e';
  ctx.lineWidth = 6 * s;
  ctx.strokeRect(46 * s, 42 * s, 164 * s, 44 * s);
  ctx.fillStyle = '#5d6670';
  for (const x of [86, 128, 170]) {
    ctx.fillRect((x - 4.5) * s, 46 * s, 9 * s, 36 * s);
  }

  // Lower arched firebox cavity
  const drawArch = (g: CanvasRenderingContext2D) => {
    g.beginPath();
    g.moveTo(50 * s, 224 * s);
    g.lineTo(50 * s, 162 * s);
    g.arc(128 * s, 162 * s, 78 * s, Math.PI, 0, false);
    g.lineTo(206 * s, 224 * s);
    g.closePath();
  };

  drawArch(ctx);
  ctx.fillStyle = '#16110e';
  ctx.fill();
  ctx.strokeStyle = '#3e444b';
  ctx.lineWidth = 8 * s;
  ctx.stroke();

  // Warm glowing amber coal bed & tongues of fire
  const glow = ctx.createRadialGradient(128 * s, 210 * s, 12 * s, 128 * s, 198 * s, 82 * s);
  glow.addColorStop(0, '#fff099');
  glow.addColorStop(0.4, '#ff8c24');
  glow.addColorStop(0.8, '#b82e0e');
  glow.addColorStop(1, 'rgba(30, 10, 4, 0)');
  ctx.save();
  drawArch(ctx);
  ctx.clip();
  ctx.fillStyle = glow;
  ctx.fillRect(46 * s, 130 * s, 164 * s, 98 * s);
  ctx.restore();

  // Emissive map for real warm glow inside cabins
  eCtx.save();
  drawArch(eCtx);
  eCtx.clip();
  const eg = eCtx.createRadialGradient(128 * s, 208 * s, 8 * s, 128 * s, 196 * s, 78 * s);
  eg.addColorStop(0, '#fff4b8');
  eg.addColorStop(0.45, '#ff8a1f');
  eg.addColorStop(0.85, '#8c2208');
  eg.addColorStop(1, '#000000');
  eCtx.fillStyle = eg;
  eCtx.fillRect(46 * s, 130 * s, 164 * s, 98 * s);
  eCtx.restore();

  return { color: c, emissive: e };
}

function paintChestFace(
  plankPair: PbrTexturePair,
  size: number,
  kind: 'front' | 'side' | 'top',
): HTMLCanvasElement {
  const c = makeCanvas(size);
  const ctx = c.getContext('2d')!;
  ctx.drawImage(plankPair.map.image as CanvasImageSource, 0, 0, size, size);
  const s = size / 256;

  // Slightly richer warm chestnut tint
  ctx.fillStyle = 'rgba(116, 62, 18, 0.24)';
  ctx.fillRect(0, 0, size, size);

  // Horizontal plank seams
  ctx.fillStyle = 'rgba(42, 22, 8, 0.5)';
  for (const y of [64, 128, 192]) {
    ctx.fillRect(0, y * s, size, 3.5 * s);
  }

  // Brushed forged steel outer framing bands (brighter so chest reads cleanly in daylight & caves!)
  ctx.fillStyle = '#4a535e';
  ctx.fillRect(0, 0, size, 18 * s);
  ctx.fillRect(0, size - 18 * s, size, 18 * s);
  ctx.fillRect(0, 0, 18 * s, size);
  ctx.fillRect(size - 18 * s, 0, 18 * s, size);
  ctx.fillStyle = 'rgba(232, 242, 255, 0.28)';
  ctx.fillRect(0, 0, size, 3.5 * s);

  // Crisp steel rivets on iron frame
  ctx.fillStyle = '#9aa6b4';
  for (const [rx, ry] of [
    [9, 9],
    [247, 9],
    [9, 247],
    [247, 247],
    [128, 9],
    [128, 247],
  ]) {
    ctx.beginPath();
    ctx.arc(rx * s, ry * s, 3.8 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  if (kind === 'top') {
    // Two vertical brushed-steel cross-straps
    ctx.fillStyle = '#4a535e';
    ctx.fillRect(58 * s, 0, 20 * s, size);
    ctx.fillRect(178 * s, 0, 20 * s, size);
    ctx.fillStyle = 'rgba(232,242,255,0.25)';
    ctx.fillRect(58 * s, 0, 4 * s, size);
    ctx.fillRect(178 * s, 0, 4 * s, size);
  } else {
    // Lid seam belt across upper third
    ctx.fillStyle = '#25292e';
    ctx.fillRect(0, 86 * s, size, 14 * s);
    ctx.fillStyle = '#6c7785';
    ctx.fillRect(0, 86 * s, size, 3.5 * s);
    // Vertical steel reinforcement straps
    ctx.fillStyle = '#4a535e';
    ctx.fillRect(58 * s, 0, 18 * s, size);
    ctx.fillRect(180 * s, 0, 18 * s, size);
    ctx.fillStyle = 'rgba(232,242,255,0.22)';
    ctx.fillRect(58 * s, 0, 3.5 * s, size);
    ctx.fillRect(180 * s, 0, 3.5 * s, size);

    if (kind === 'front') {
      // Gleaming golden lock latch
      ctx.fillStyle = '#1c1408';
      ctx.fillRect(104 * s, 68 * s, 48 * s, 64 * s);
      const lg = ctx.createLinearGradient(108 * s, 72 * s, 148 * s, 128 * s);
      lg.addColorStop(0, '#ffe88a');
      lg.addColorStop(0.5, '#e8b230');
      lg.addColorStop(1, '#9e6c12');
      ctx.fillStyle = lg;
      ctx.fillRect(108 * s, 72 * s, 40 * s, 56 * s);
      // Keyhole
      ctx.fillStyle = '#261a08';
      ctx.beginPath();
      ctx.arc(128 * s, 96 * s, 6.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(124.5 * s, 98 * s, 7 * s, 16 * s);
    }
  }

  paintSoftBevel(ctx, size, 0.85);
  return c;
}

function paintPumpkinFront(
  pumpkinPair: PbrTexturePair,
  size: number,
): { color: HTMLCanvasElement; emissive: HTMLCanvasElement } {
  const c = clonePairWithOverlay(pumpkinPair, size, 0.9);
  const ctx = c.getContext('2d')!;
  const e = makeCanvas(size);
  const eCtx = e.getContext('2d')!;
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);
  const s = size / 256;

  const drawFace = (g: CanvasRenderingContext2D, fill: string, stroke?: string) => {
    g.fillStyle = fill;
    // Left eye
    drawPolygon(g, [
      [52 * s, 114 * s],
      [98 * s, 114 * s],
      [78 * s, 68 * s],
    ]);
    g.fill();
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = 4 * s;
      g.stroke();
    }
    // Right eye
    drawPolygon(g, [
      [158 * s, 114 * s],
      [204 * s, 114 * s],
      [178 * s, 68 * s],
    ]);
    g.fill();
    if (stroke) g.stroke();
    // Nose triangle
    drawPolygon(g, [
      [116 * s, 146 * s],
      [140 * s, 146 * s],
      [128 * s, 124 * s],
    ]);
    g.fill();
    if (stroke) g.stroke();
    // Carved smiling mouth with teeth
    drawPolygon(g, [
      [52 * s, 166 * s],
      [82 * s, 178 * s],
      [96 * s, 166 * s],
      [116 * s, 178 * s],
      [140 * s, 178 * s],
      [160 * s, 166 * s],
      [174 * s, 178 * s],
      [204 * s, 166 * s],
      [188 * s, 206 * s],
      [158 * s, 202 * s],
      [144 * s, 214 * s],
      [112 * s, 214 * s],
      [98 * s, 202 * s],
      [68 * s, 206 * s],
    ]);
    g.fill();
    if (stroke) g.stroke();
  };

  drawFace(ctx, '#ffe27a', '#6e2806');
  drawFace(eCtx, '#ffcf54');
  return { color: c, emissive: e };
}

function paintGlass(size: number): HTMLCanvasElement {
  const c = makeCanvas(size);
  const ctx = c.getContext('2d')!;
  const s = size / 256;

  // Soft aqua crystal fill
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, 'rgba(182, 232, 248, 0.56)');
  g.addColorStop(0.5, 'rgba(128, 204, 232, 0.32)');
  g.addColorStop(1, 'rgba(164, 224, 246, 0.52)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Diagonal glossy specular reflection streaks
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  drawPolygon(ctx, [
    [38 * s, 18 * s],
    [76 * s, 18 * s],
    [18 * s, 134 * s],
    [18 * s, 92 * s],
  ]);
  ctx.fill();
  drawPolygon(ctx, [
    [102 * s, 18 * s],
    [120 * s, 18 * s],
    [18 * s, 202 * s],
    [18 * s, 182 * s],
  ]);
  ctx.fill();

  // Crisp framed dark-bronze window rim
  ctx.strokeStyle = 'rgba(72, 56, 40, 0.92)';
  ctx.lineWidth = 18 * s;
  ctx.strokeRect(9 * s, 9 * s, 238 * s, 238 * s);
  ctx.strokeStyle = 'rgba(198, 234, 248, 0.65)';
  ctx.lineWidth = 3 * s;
  ctx.strokeRect(20 * s, 20 * s, 216 * s, 216 * s);

  return c;
}

function paintWater(size: number): HTMLCanvasElement {
  const c = makeCanvas(size);
  const ctx = c.getContext('2d')!;
  const s = size / 256;

  // Seamless rich cerulean water base (no horizontal banding across adjacent tiles)
  ctx.fillStyle = '#2587ba';
  ctx.fillRect(0, 0, size, size);

  const rnd = seededRand(3141);
  // Soft overlapping cellular caustic shimmer spots wrapped cleanly across edges
  for (let i = 0; i < 24; i++) {
    const cx = rnd() * size;
    const cy = rnd() * size;
    const r = (26 + rnd() * 34) * s;
    const bright = i % 3 !== 0;
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const px = cx + ox * size;
        const py = cy + oy * size;
        if (px < -r || px > size + r || py < -r || py > size + r) continue;
        const g = ctx.createRadialGradient(px, py, r * 0.08, px, py, r);
        if (bright) {
          g.addColorStop(0, 'rgba(130, 224, 255, 0.24)');
          g.addColorStop(0.55, 'rgba(72, 188, 232, 0.14)');
          g.addColorStop(1, 'rgba(37, 135, 186, 0)');
        } else {
          g.addColorStop(0, 'rgba(14, 78, 120, 0.24)');
          g.addColorStop(1, 'rgba(14, 78, 120, 0)');
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Crisp subtle interlaced Voronoi-like sunlit ripple arcs (wrapped seamlessly)
  ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const cx = rnd() * size;
    const cy = rnd() * size;
    const rx = (20 + rnd() * 26) * s;
    const ry = rx * (0.55 + rnd() * 0.35);
    const a0 = rnd() * Math.PI * 2;
    const a1 = a0 + 0.9 + rnd() * 1.1;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(196, 245, 255, 0.32)' : 'rgba(160, 232, 252, 0.2)';
    ctx.lineWidth = (2.2 + rnd() * 1.8) * s;
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const px = cx + ox * size;
        const py = cy + oy * size;
        if (px < -rx - 8 || px > size + rx + 8 || py < -ry - 8 || py > size + ry + 8) continue;
        ctx.beginPath();
        ctx.ellipse(px, py, rx, ry, 0.35, a0, a1);
        ctx.stroke();
      }
    }
  }

  return c;
}

function paintBedrock(size: number): HTMLCanvasElement {
  const c = makeCanvas(size);
  const ctx = c.getContext('2d')!;
  const s = size / 256;
  ctx.fillStyle = '#1b1f26';
  ctx.fillRect(0, 0, size, size);

  const rnd = seededRand(909);
  // Fractured angular volcanic basalt/slate plates (no polka-dot ovals)
  for (let i = 0; i < 34; i++) {
    const cx = rnd() * size;
    const cy = rnd() * size;
    const sides = 4 + Math.floor(rnd() * 3);
    const r = (18 + rnd() * 34) * s;
    const pts: Array<[number, number]> = [];
    for (let k = 0; k < sides; k++) {
      const ang = (k / sides) * Math.PI * 2 + rnd() * 0.5;
      const rad = r * (0.55 + rnd() * 0.55);
      pts.push([cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad * 0.72]);
    }
    const tone = rnd();
    ctx.fillStyle = tone < 0.35 ? '#101318' : tone < 0.72 ? '#292f39' : '#3d4554';
    drawPolygon(ctx, pts);
    ctx.fill();
    ctx.strokeStyle = tone < 0.45 ? 'rgba(6, 7, 10, 0.65)' : 'rgba(92, 104, 122, 0.28)';
    ctx.lineWidth = Math.max(1.2, 2.2 * s);
    ctx.stroke();
  }
  // Sharp jagged tectonic fissures
  ctx.strokeStyle = 'rgba(7, 8, 12, 0.8)';
  ctx.lineWidth = Math.max(1.5, 3 * s);
  for (let i = 0; i < 10; i++) {
    let x = rnd() * size;
    let y = rnd() * size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let step = 0; step < 4; step++) {
      x += (rnd() - 0.5) * 56 * s;
      y += (rnd() - 0.5) * 44 * s;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  paintSoftBevel(ctx, size, 0.85);
  return c;
}

function paintBedTop(size: number): HTMLCanvasElement {
  const c = makeCanvas(size);
  const ctx = c.getContext('2d')!;
  const s = size / 256;
  // Crisp white sheet base (head area)
  ctx.fillStyle = '#f5f2ea';
  ctx.fillRect(0, 0, size, size);
  // Warm oak thin outer frame
  ctx.fillStyle = '#8b5830';
  ctx.fillRect(0, 0, size, 12 * s);
  ctx.fillRect(0, size - 10 * s, size, 10 * s);
  ctx.fillRect(0, 0, 10 * s, size);
  ctx.fillRect(size - 10 * s, 0, 10 * s, size);
  // Cozy quilted red blanket covering lower 64%
  ctx.fillStyle = '#d43c35';
  ctx.fillRect(10 * s, 94 * s, size - 20 * s, size - 104 * s);
  // Folded cream sheet lip at blanket edge
  ctx.fillStyle = '#ebe5d8';
  ctx.fillRect(10 * s, 86 * s, size - 20 * s, 14 * s);
  // Subtle quilted diamond/stripe shading on blanket
  ctx.fillStyle = 'rgba(255, 185, 175, 0.14)';
  for (let y = 112 * s; y < size - 16 * s; y += 28 * s) {
    ctx.fillRect(14 * s, y, size - 28 * s, 10 * s);
  }
  // Soft white pillow near head edge
  ctx.fillStyle = '#dcd5c7';
  ctx.fillRect(32 * s, 22 * s, size - 64 * s, 54 * s);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(36 * s, 25 * s, size - 72 * s, 46 * s);
  ctx.fillStyle = 'rgba(180, 172, 158, 0.25)';
  ctx.fillRect(36 * s, 62 * s, size - 72 * s, 9 * s);
  paintSoftBevel(ctx, size, 0.7);
  return c;
}

function paintBedSide(size: number, isHead: boolean): HTMLCanvasElement {
  const c = makeCanvas(size);
  const ctx = c.getContext('2d')!;
  const s = size / 256;
  // Upper mattress/blanket band
  ctx.fillStyle = isHead ? '#f2eee4' : '#cc3730';
  ctx.fillRect(0, 0, size, 128 * s);
  if (!isHead) {
    ctx.fillStyle = '#b02b25';
    ctx.fillRect(0, 102 * s, size, 26 * s);
  } else {
    ctx.fillStyle = '#ded8ca';
    ctx.fillRect(0, 102 * s, size, 26 * s);
  }
  // Lower oak wooden frame
  ctx.fillStyle = '#966136';
  ctx.fillRect(0, 128 * s, size, 78 * s);
  ctx.fillStyle = '#734724';
  ctx.fillRect(0, 206 * s, size, 50 * s);
  // Corner wooden legs with slight darker recessed center
  ctx.fillStyle = '#472a13';
  ctx.fillRect(42 * s, 206 * s, size - 84 * s, 50 * s);
  paintSoftBevel(ctx, size, 0.7);
  return c;
}

export function createWorldMaterials(
  textures: TextureLibrary,
  maxAnisotropy: number,
  lowMem: boolean,
  enableBump = true,
): WorldMaterialLibrary {
  const size = 256;
  const auxSize = 128;
  const aniso = Math.max(1, Math.min(maxAnisotropy, lowMem ? 2 : 4));
  const ownedTextures: THREE.Texture[] = [];
  const ownedMaterials: THREE.Material[] = [];

  const reg = <T extends THREE.Material>(m: T): T => {
    ownedMaterials.push(m);
    return m;
  };

  // Shared 2048x2048 Color Atlas + 1024x1024 Bump & Emissive Atlases (1 bind per frame across all devices!)
  const atlasColorCanvas = makeCanvas(ATLAS_GRID * ATLAS_CELL_PX);
  const atlasColorCtx = atlasColorCanvas.getContext('2d')!;
  const atlasBumpCanvas = makeCanvas(ATLAS_GRID * auxSize);
  const atlasBumpCtx = atlasBumpCanvas.getContext('2d')!;
  atlasBumpCtx.fillStyle = '#808080';
  atlasBumpCtx.fillRect(0, 0, atlasBumpCanvas.width, atlasBumpCanvas.height);
  const atlasEmissiveCanvas = makeCanvas(ATLAS_GRID * auxSize);
  const atlasEmissiveCtx = atlasEmissiveCanvas.getContext('2d')!;
  atlasEmissiveCtx.fillStyle = '#000000';
  atlasEmissiveCtx.fillRect(0, 0, atlasEmissiveCanvas.width, atlasEmissiveCanvas.height);

  const registerAtlasSlot = (
    slot: number,
    colorSrc: CanvasImageSource,
    bumpSrc?: CanvasImageSource | null,
    emissiveSrc?: CanvasImageSource | null,
    emissiveStrength = 1.0,
  ) => {
    drawPaddedAtlasTile(atlasColorCtx, colorSrc, slot, ATLAS_CELL_PX, ATLAS_PAD_PX, 1);
    const auxPad = Math.round((ATLAS_PAD_PX * auxSize) / ATLAS_CELL_PX);
    if (bumpSrc) {
      drawPaddedAtlasTile(atlasBumpCtx, bumpSrc, slot, auxSize, auxPad, 1);
    }
    if (emissiveSrc) {
      drawPaddedAtlasTile(atlasEmissiveCtx, emissiveSrc, slot, auxSize, auxPad, emissiveStrength);
    }
  };

  const makeLitMat = (params: {
    map?: THREE.Texture;
    bumpMap?: THREE.Texture;
    bumpScale?: number;
    roughness?: number;
    metalness?: number;
    color?: number;
    transparent?: boolean;
    opacity?: number;
    depthWrite?: boolean;
    emissive?: THREE.Color;
    emissiveMap?: THREE.Texture;
    emissiveIntensity?: number;
  }): THREE.MeshStandardMaterial => {
    const sp: THREE.MeshStandardMaterialParameters = {
      roughness: params.roughness ?? 0.88,
      metalness: params.metalness ?? 0.04,
    };
    if (params.map) sp.map = params.map;
    if (params.bumpMap && enableBump) {
      sp.bumpMap = params.bumpMap;
      sp.bumpScale = params.bumpScale ?? 0.022;
    }
    if (params.color !== undefined) sp.color = params.color;
    if (params.transparent) sp.transparent = params.transparent;
    if (params.opacity !== undefined) sp.opacity = params.opacity;
    if (params.depthWrite !== undefined) sp.depthWrite = params.depthWrite;
    if (params.emissive) sp.emissive = params.emissive;
    if (params.emissiveMap) sp.emissiveMap = params.emissiveMap;
    if (params.emissiveIntensity !== undefined) sp.emissiveIntensity = params.emissiveIntensity;
    return reg(new THREE.MeshStandardMaterial(sp));
  };

  const makeStdFromPair = (
    slot: number,
    pair: PbrTexturePair,
    opts: {
      roughness?: number;
      metalness?: number;
      bevel?: number;
      bumpScale?: number;
      overlay?: (ctx: CanvasRenderingContext2D, s: number) => void;
    } = {},
  ): THREE.MeshStandardMaterial => {
    const canvas = clonePairWithOverlay(pair, size, opts.bevel ?? 0.85, opts.overlay);
    registerAtlasSlot(slot, canvas, pair.bumpMap.image as CanvasImageSource);
    const map = makeTex(canvas, true, aniso, ownedTextures);
    return makeLitMat({
      map,
      bumpMap: pair.bumpMap,
      bumpScale: opts.bumpScale ?? 0.022,
      roughness: opts.roughness ?? 0.88,
      metalness: opts.metalness ?? 0.04,
    });
  };

  const makeOreMat = (
    slot: number,
    base: PbrTexturePair,
    seed: number,
    darkC: string,
    midC: string,
    hiC: string,
    glowC: string | null,
    emissiveIntensity: number,
    metalness: number,
    roughness: number,
  ): THREE.MeshStandardMaterial => {
    const built = paintOreTexture(base, size, seed, darkC, midC, hiC, glowC);
    registerAtlasSlot(
      slot,
      built.color,
      base.bumpMap.image as CanvasImageSource,
      built.emissive,
      Math.min(1, emissiveIntensity),
    );
    const map = makeTex(built.color, true, aniso, ownedTextures);
    const emissiveMap = built.emissive
      ? makeTex(built.emissive, true, 1, ownedTextures)
      : undefined;
    return makeLitMat({
      map,
      bumpMap: base.bumpMap,
      bumpScale: 0.028,
      roughness,
      metalness,
      emissive: glowC ? new THREE.Color(0xffffff) : undefined,
      emissiveMap,
      emissiveIntensity: glowC ? emissiveIntensity : 0,
    });
  };

  const grassTop = makeStdFromPair(0, textures.grassTop, { roughness: 0.9, bevel: 0.55 });
  const grassSide = makeStdFromPair(1, textures.grassSide, { roughness: 0.9, bevel: 0.8 });
  const dirt = makeStdFromPair(2, textures.dirt, { roughness: 0.94, bevel: 0.72 });
  const stone = makeStdFromPair(3, textures.stone, { roughness: 0.86, bevel: 0.78 });
  const cobble = makeStdFromPair(4, textures.cobblestone, { roughness: 0.9, bevel: 0.9, bumpScale: 0.032 });
  const sand = makeStdFromPair(5, textures.sand, { roughness: 0.92, bevel: 0.45 });
  const snowTop = makeStdFromPair(6, textures.snowTop, { roughness: 0.82, bevel: 0.4 });
  const snowSide = makeStdFromPair(7, textures.snowSide, { roughness: 0.86, bevel: 0.72 });
  const bark = makeStdFromPair(8, textures.bark, { roughness: 0.88, bevel: 0.75, bumpScale: 0.032 });
  const woodEnd = makeStdFromPair(9, textures.woodEnd, { roughness: 0.84, bevel: 0.9 });
  const birchBark = makeStdFromPair(10, textures.birchBark, { roughness: 0.82, bevel: 0.75 });
  const birchEnd = makeStdFromPair(11, textures.birchEnd, { roughness: 0.82, bevel: 0.9 });
  const leaves = makeStdFromPair(12, textures.leaves, { roughness: 0.92, bevel: 0.85, bumpScale: 0.034 });

  const oakPlank = makeStdFromPair(13, textures.plank, {
    roughness: 0.72,
    bevel: 0.9,
    overlay: (ctx, s) => {
      const rows = 4;
      const rh = s / rows;
      for (let r = 0; r < rows; r++) {
        const y = r * rh;
        ctx.fillStyle = r % 2 === 0 ? 'rgba(255,236,198,0.06)' : 'rgba(28,14,4,0.08)';
        ctx.fillRect(0, y, s, rh);
        ctx.fillStyle = 'rgba(32, 18, 8, 0.52)';
        ctx.fillRect(0, y, s, Math.max(2, s * 0.012));
        ctx.fillStyle = 'rgba(255, 240, 210, 0.14)';
        ctx.fillRect(0, y + Math.max(2, s * 0.012), s, 2);
        // Subtle vertical butt-joint & tiny iron nails
        const jx = ((r * 0.37 + 0.25) % 0.75 + 0.12) * s;
        ctx.fillStyle = 'rgba(32, 18, 8, 0.45)';
        ctx.fillRect(jx, y, Math.max(2, s * 0.01), rh);
        ctx.fillStyle = 'rgba(42, 46, 52, 0.65)';
        ctx.beginPath();
        ctx.arc(jx - 6, y + rh * 0.32, 1.8, 0, Math.PI * 2);
        ctx.arc(jx + 8, y + rh * 0.68, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    },
  });

  const stoneBrick = makeStdFromPair(14, textures.brick, {
    roughness: 0.84,
    bevel: 0.85,
    overlay: (ctx, s) =>
      paintBrickCourses(ctx, s, '#4c4944', '#2e2b27', '#f0eadc', 4, 2, 701),
  });

  const redBrick = makeStdFromPair(15, textures.redBrick, {
    roughness: 0.86,
    bevel: 0.85,
    overlay: (ctx, s) =>
      paintBrickCourses(ctx, s, '#cfc5b4', '#4a1812', '#f0927a', 4, 2, 733),
  });

  const craftingTop = makeStdFromPair(16, textures.craftingTop, { roughness: 0.76, bevel: 0.9 });
  const craftingSide = makeStdFromPair(17, textures.craftingSide, { roughness: 0.78, bevel: 0.9 });
  const furnaceTop = makeStdFromPair(18, textures.furnaceTop, { roughness: 0.84, bevel: 0.9 });
  const furnaceFrontBuilt = paintFurnaceFront(textures.stone, size);
  registerAtlasSlot(
    19,
    furnaceFrontBuilt.color,
    textures.stone.bumpMap.image as CanvasImageSource,
    furnaceFrontBuilt.emissive,
    1.0,
  );
  const furnaceFront = makeLitMat({
    map: makeTex(furnaceFrontBuilt.color, true, aniso, ownedTextures),
    emissive: new THREE.Color(0xffffff),
    emissiveMap: makeTex(furnaceFrontBuilt.emissive, true, 1, ownedTextures),
    emissiveIntensity: 1.35,
    roughness: 0.82,
  });

  const chestFrontCanvas = paintChestFace(textures.plank, size, 'front');
  const chestSideCanvas = paintChestFace(textures.plank, size, 'side');
  const chestTopCanvas = paintChestFace(textures.plank, size, 'top');
  registerAtlasSlot(20, chestFrontCanvas, textures.plank.bumpMap.image as CanvasImageSource);
  registerAtlasSlot(21, chestSideCanvas, textures.plank.bumpMap.image as CanvasImageSource);
  registerAtlasSlot(22, chestTopCanvas, textures.plank.bumpMap.image as CanvasImageSource);

  const chestFront = makeLitMat({
    map: makeTex(chestFrontCanvas, true, aniso, ownedTextures),
    roughness: 0.64,
    metalness: 0.14,
  });
  const chestSide = makeLitMat({
    map: makeTex(chestSideCanvas, true, aniso, ownedTextures),
    roughness: 0.66,
    metalness: 0.12,
  });
  const chestTop = makeLitMat({
    map: makeTex(chestTopCanvas, true, aniso, ownedTextures),
    roughness: 0.64,
    metalness: 0.14,
  });

  const bookshelfSide = makeStdFromPair(23, textures.bookshelfSide, { roughness: 0.78, bevel: 0.9 });
  const tntSide = makeStdFromPair(24, textures.tntSide, { roughness: 0.78, bevel: 0.85 });
  const tntTop = makeStdFromPair(25, textures.tntTop, { roughness: 0.82, bevel: 0.9 });
  const pumpkinSide = makeStdFromPair(26, textures.pumpkinSide, { roughness: 0.74, bevel: 0.8 });
  const pumpkinTop = makeStdFromPair(27, textures.pumpkinTop, { roughness: 0.78, bevel: 0.8 });
  const pumpkinFrontBuilt = paintPumpkinFront(textures.pumpkinSide, size);
  registerAtlasSlot(
    28,
    pumpkinFrontBuilt.color,
    textures.pumpkinSide.bumpMap.image as CanvasImageSource,
    pumpkinFrontBuilt.emissive,
    0.95,
  );
  const pumpkinFront = makeLitMat({
    map: makeTex(pumpkinFrontBuilt.color, true, aniso, ownedTextures),
    emissive: new THREE.Color(0xffffff),
    emissiveMap: makeTex(pumpkinFrontBuilt.emissive, true, 1, ownedTextures),
    emissiveIntensity: 1.15,
    roughness: 0.72,
  });

  const coalOre = makeOreMat(
    29, textures.stone, 811, '#111317', '#23272e', '#4c535e', null, 0, 0.18, 0.72,
  );
  const ironOre = makeOreMat(
    30, textures.stone, 823, '#7a5942', '#d2a988', '#f5dec8', null, 0, 0.45, 0.56,
  );
  const goldOre = makeOreMat(
    31, textures.stone, 839, '#8c5d0c', '#f0b92b', '#fff0a6', '#d69614', 0.46, 0.72, 0.34,
  );
  const diamondOre = makeOreMat(
    32, textures.stone, 853, '#0e788a', '#35def0', '#c8fcff', '#2cd8ec', 0.85, 0.28, 0.24,
  );
  const emeraldOre = makeOreMat(
    33, textures.stone, 863, '#0c6b36', '#24d96f', '#b8ffd4', '#1ecf66', 0.72, 0.25, 0.28,
  );

  const glass = makeLitMat({
    map: makeTex(paintGlass(size), true, aniso, ownedTextures),
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
    roughness: 0.16,
    metalness: 0.18,
  });

  const waterTex = makeTex(paintWater(size), true, aniso, ownedTextures, true);
  const water = makeLitMat({
    map: waterTex,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    roughness: 0.18,
    metalness: 0.12,
  });

  const oceanTex = makeTex(paintWater(size), true, 1, ownedTextures, true);
  oceanTex.repeat.set(36, 36);
  const ocean = makeLitMat({
    map: oceanTex,
    color: 0x3b9ec9,
    roughness: 0.28,
    metalness: 0.1,
  });

  const bedrockCanvas = paintBedrock(size);
  registerAtlasSlot(39, bedrockCanvas, textures.stone.bumpMap.image as CanvasImageSource);
  const bedrock = makeLitMat({
    map: makeTex(bedrockCanvas, true, 1, ownedTextures),
    roughness: 0.94,
    metalness: 0.06,
  });

  const basaltMat = makeStdFromPair(34, textures.basalt, {
    roughness: 0.86,
    metalness: 0.1,
    bevel: 0.8,
    bumpScale: 0.036,
    overlay: (ctx, s) => {
      const rnd = seededRand(5209);
      const cols = 4;
      const cw = s / cols;
      for (let c = 0; c < cols; c++) {
        const x = c * cw;
        const g = ctx.createLinearGradient(x, 0, x + cw, 0);
        g.addColorStop(0, 'rgba(12, 15, 20, 0.42)');
        g.addColorStop(0.28, 'rgba(116, 128, 146, 0.18)');
        g.addColorStop(0.75, 'rgba(66, 74, 88, 0.1)');
        g.addColorStop(1, 'rgba(10, 12, 16, 0.48)');
        ctx.fillStyle = g;
        ctx.fillRect(x, 0, cw, s);
        ctx.fillStyle = 'rgba(8, 10, 14, 0.58)';
        ctx.fillRect(x, 0, Math.max(2, s * 0.012), s);
        ctx.fillStyle = 'rgba(148, 162, 184, 0.22)';
        ctx.fillRect(x + Math.max(2, s * 0.012), 0, Math.max(1.2, s * 0.008), s);
      }
      for (let i = 0; i < 6; i++) {
        const y = (0.14 + rnd() * 0.72) * s;
        const x0 = Math.floor(rnd() * cols) * cw;
        ctx.strokeStyle = 'rgba(8, 10, 14, 0.52)';
        ctx.lineWidth = Math.max(1.5, s * 0.012);
        ctx.beginPath();
        ctx.moveTo(x0, y);
        ctx.lineTo(x0 + cw, y + (rnd() - 0.5) * 14);
        ctx.stroke();
      }
    },
  });
  const mossyBrickMat = makeStdFromPair(35, textures.brick, {
    roughness: 0.88,
    bevel: 0.84,
    overlay: (ctx, s) => {
      paintBrickCourses(ctx, s, '#474c42', '#262b22', '#dde4d5', 4, 2, 719);
      const rand = seededRand(9941);
      const rowH = s / 4;
      for (let r = 0; r <= 4; r++) {
        const sy = r * rowH;
        const tufts = 12 + Math.floor(rand() * 8);
        for (let t = 0; t < tufts; t++) {
          const tx = rand() * s;
          const tw = (0.04 + rand() * 0.07) * s;
          const th = (0.02 + rand() * 0.055) * s * (r === 4 ? 1.5 : 1);
          const creep = rand() > 0.45 ? 1 : -0.6;
          ctx.fillStyle = rand() > 0.4 ? 'rgba(66, 128, 48, 0.82)' : 'rgba(96, 158, 62, 0.74)';
          ctx.beginPath();
          ctx.ellipse(tx, sy + th * 0.4 * creep, tw, th, (rand() - 0.5) * 0.25, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      for (let r = 0; r < 4; r++) {
        const offset = r % 2 === 1 ? s * 0.25 : 0;
        for (let c = 0; c <= 2; c++) {
          if (rand() < 0.35) continue;
          const vx = (c * s * 0.5 + offset) % s;
          ctx.fillStyle = 'rgba(58, 114, 42, 0.65)';
          ctx.fillRect(vx - s * 0.015, r * rowH + rand() * rowH * 0.3, s * 0.03, rowH * (0.35 + rand() * 0.45));
        }
      }
    },
  });
  const mudMat = makeStdFromPair(36, textures.dirt, {
    roughness: 0.78,
    bevel: 0.72,
    overlay: (ctx, s) => {
      const g = ctx.createLinearGradient(0, 0, 0, s);
      g.addColorStop(0, 'rgba(68, 52, 34, 0.55)');
      g.addColorStop(1, 'rgba(42, 31, 20, 0.62)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
      const rand = seededRand(6173);
      for (let i = 0; i < 28; i++) {
        const mx = rand() * s;
        const my = rand() * s;
        const rx = (0.04 + rand() * 0.09) * s;
        const ry = rx * (0.38 + rand() * 0.35);
        ctx.fillStyle =
          i % 4 === 0
            ? 'rgba(118, 98, 70, 0.34)'
            : i % 5 === 0
              ? 'rgba(72, 112, 54, 0.32)'
              : 'rgba(28, 20, 13, 0.32)';
        ctx.beginPath();
        ctx.ellipse(mx, my, rx, ry, (rand() - 0.5) * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(116, 92, 62, 0.35)';
      ctx.lineWidth = Math.max(1, s * 0.008);
      for (let i = 0; i < 6; i++) {
        const x = rand() * s;
        const y = rand() * s;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + (rand() - 0.5) * 32, y + 12, x + (rand() - 0.5) * 40, y + 26);
        ctx.stroke();
      }
    },
  });
  const spruceBarkMat = makeStdFromPair(37, textures.bark, {
    roughness: 0.9,
    bevel: 0.78,
    bumpScale: 0.04,
    overlay: (ctx, s) => {
      ctx.fillStyle = 'rgba(66, 36, 22, 0.62)';
      ctx.fillRect(0, 0, s, s);
      const rnd = seededRand(8831);
      const strips = 6;
      const sw = s / strips;
      for (let i = 0; i < strips; i++) {
        const x = i * sw;
        let y = -rnd() * 24;
        while (y < s) {
          const ph = (0.18 + rnd() * 0.22) * s;
          ctx.fillStyle = rnd() > 0.45 ? 'rgba(98, 56, 34, 0.58)' : 'rgba(54, 29, 17, 0.65)';
          ctx.fillRect(x + 2, y + 2, sw - 4, ph - 4);
          ctx.fillStyle = 'rgba(156, 98, 62, 0.24)';
          ctx.fillRect(x + 2, y + 2, Math.max(2, sw * 0.16), ph - 4);
          ctx.fillStyle = 'rgba(20, 10, 6, 0.68)';
          ctx.fillRect(x, y, Math.max(2, s * 0.014), ph);
          y += ph;
        }
      }
    },
  });
  const spruceEndMat = makeStdFromPair(38, textures.woodEnd, {
    roughness: 0.86,
    bevel: 0.9,
    overlay: (ctx, s) => {
      const cx = s * 0.5;
      const cy = s * 0.5;
      ctx.strokeStyle = 'rgba(48, 26, 15, 0.92)';
      ctx.lineWidth = s * 0.13;
      ctx.strokeRect(0, 0, s, s);
      ctx.fillStyle = 'rgba(120, 74, 42, 0.26)';
      ctx.fillRect(s * 0.06, s * 0.06, s * 0.88, s * 0.88);
      for (const r of [0.36, 0.26, 0.16, 0.08]) {
        ctx.strokeStyle = 'rgba(66, 36, 18, 0.42)';
        ctx.lineWidth = Math.max(1.5, s * 0.014);
        ctx.beginPath();
        ctx.arc(cx, cy, s * r, 0, Math.PI * 2);
        ctx.stroke();
      }
    },
  });

  const bedTopCanvas = paintBedTop(size);
  const bedSideCanvas = paintBedSide(size, false);
  const bedHeadCanvas = paintBedSide(size, true);
  registerAtlasSlot(40, bedTopCanvas);
  registerAtlasSlot(41, bedSideCanvas);
  registerAtlasSlot(42, bedHeadCanvas);

  const bedTop = makeLitMat({
    map: makeTex(bedTopCanvas, true, aniso, ownedTextures),
    roughness: 0.86,
    metalness: 0.0,
  });
  const bedSide = makeLitMat({
    map: makeTex(bedSideCanvas, true, aniso, ownedTextures),
    roughness: 0.84,
    metalness: 0.0,
  });
  const bedHead = makeLitMat({
    map: makeTex(bedHeadCanvas, true, aniso, ownedTextures),
    roughness: 0.84,
    metalness: 0.0,
  });

  const materials: Array<THREE.Material | THREE.Material[] | null> = new Array(
    VOXEL_COUNT,
  ).fill(null);

  // BoxGeometry face order: [+X, -X, +Y, -Y, +Z, -Z]
  materials[BLOCK_TO_VOXEL.grass] = [grassSide, grassSide, grassTop, dirt, grassSide, grassSide];
  materials[BLOCK_TO_VOXEL.dirt] = dirt;
  materials[BLOCK_TO_VOXEL.oak_log] = [bark, bark, woodEnd, woodEnd, bark, bark];
  materials[BLOCK_TO_VOXEL.leaves] = leaves;
  materials[BLOCK_TO_VOXEL.oak_plank] = oakPlank;
  materials[BLOCK_TO_VOXEL.stone] = stone;
  materials[BLOCK_TO_VOXEL.stone_brick] = stoneBrick;
  materials[BLOCK_TO_VOXEL.gold_ore] = goldOre;
  materials[BLOCK_TO_VOXEL.glass] = glass;
  materials[BLOCK_TO_VOXEL.sand] = sand;
  materials[BLOCK_TO_VOXEL.snow] = [snowSide, snowSide, snowTop, dirt, snowSide, snowSide];
  materials[BLOCK_TO_VOXEL.diamond_ore] = diamondOre;
  materials[BLOCK_TO_VOXEL.crafting_table] = [
    craftingSide, craftingSide, craftingTop, oakPlank, craftingSide, craftingSide,
  ];
  materials[BLOCK_TO_VOXEL.furnace] = [
    stone, stone, furnaceTop, stone, furnaceFront, stone,
  ];
  materials[BLOCK_TO_VOXEL.chest] = [
    chestSide, chestSide, chestTop, oakPlank, chestFront, chestSide,
  ];
  materials[BLOCK_TO_VOXEL.cobblestone] = cobble;
  materials[BLOCK_TO_VOXEL.coal_ore] = coalOre;
  materials[BLOCK_TO_VOXEL.iron_ore] = ironOre;
  materials[BLOCK_TO_VOXEL.emerald_ore] = emeraldOre;
  materials[BLOCK_TO_VOXEL.birch_log] = [
    birchBark, birchBark, birchEnd, birchEnd, birchBark, birchBark,
  ];
  materials[BLOCK_TO_VOXEL.brick] = redBrick;
  materials[BLOCK_TO_VOXEL.bookshelf] = [
    bookshelfSide, bookshelfSide, oakPlank, oakPlank, bookshelfSide, bookshelfSide,
  ];
  materials[BLOCK_TO_VOXEL.pumpkin] = [
    pumpkinSide, pumpkinSide, pumpkinTop, pumpkinSide, pumpkinFront, pumpkinSide,
  ];
  materials[BLOCK_TO_VOXEL.tnt] = [
    tntSide, tntSide, tntTop, tntTop, tntSide, tntSide,
  ];
  materials[BLOCK_TO_VOXEL.basalt] = basaltMat;
  materials[BLOCK_TO_VOXEL.mossy_stone_brick] = mossyBrickMat;
  materials[BLOCK_TO_VOXEL.mud] = mudMat;
  materials[BLOCK_TO_VOXEL.spruce_log] = [
    spruceBarkMat, spruceBarkMat, spruceEndMat, spruceEndMat, spruceBarkMat, spruceBarkMat,
  ];
  materials[VOXEL_WATER] = water;
  materials[VOXEL_BEDROCK] = bedrock;
  materials[VOXEL_BED] = [bedSide, bedSide, bedTop, oakPlank, bedSide, bedHead];

  // Map every opaque voxel x 6 faces -> atlas cell slot ([-1] for transparent water/glass)
  const voxelAtlasSlots = new Int16Array(VOXEL_COUNT * 6).fill(-1);
  const setSlots = (v: number, s6: [number, number, number, number, number, number]) => {
    const base = v * 6;
    for (let f = 0; f < 6; f++) voxelAtlasSlots[base + f] = s6[f];
  };
  const setUniformSlot = (v: number, s: number) => setSlots(v, [s, s, s, s, s, s]);

  setSlots(BLOCK_TO_VOXEL.grass, [1, 1, 0, 2, 1, 1]);
  setUniformSlot(BLOCK_TO_VOXEL.dirt, 2);
  setSlots(BLOCK_TO_VOXEL.oak_log, [8, 8, 9, 9, 8, 8]);
  setUniformSlot(BLOCK_TO_VOXEL.leaves, 12);
  setUniformSlot(BLOCK_TO_VOXEL.oak_plank, 13);
  setUniformSlot(BLOCK_TO_VOXEL.stone, 3);
  setUniformSlot(BLOCK_TO_VOXEL.stone_brick, 14);
  setUniformSlot(BLOCK_TO_VOXEL.gold_ore, 31);
  setUniformSlot(BLOCK_TO_VOXEL.sand, 5);
  setSlots(BLOCK_TO_VOXEL.snow, [7, 7, 6, 2, 7, 7]);
  setUniformSlot(BLOCK_TO_VOXEL.diamond_ore, 32);
  setSlots(BLOCK_TO_VOXEL.crafting_table, [17, 17, 16, 13, 17, 17]);
  setSlots(BLOCK_TO_VOXEL.furnace, [3, 3, 18, 3, 19, 3]);
  setSlots(BLOCK_TO_VOXEL.chest, [21, 21, 22, 13, 20, 21]);
  setUniformSlot(BLOCK_TO_VOXEL.cobblestone, 4);
  setUniformSlot(BLOCK_TO_VOXEL.coal_ore, 29);
  setUniformSlot(BLOCK_TO_VOXEL.iron_ore, 30);
  setUniformSlot(BLOCK_TO_VOXEL.emerald_ore, 33);
  setSlots(BLOCK_TO_VOXEL.birch_log, [10, 10, 11, 11, 10, 10]);
  setUniformSlot(BLOCK_TO_VOXEL.brick, 15);
  setSlots(BLOCK_TO_VOXEL.bookshelf, [23, 23, 13, 13, 23, 23]);
  setSlots(BLOCK_TO_VOXEL.pumpkin, [26, 26, 27, 26, 28, 26]);
  setSlots(BLOCK_TO_VOXEL.tnt, [24, 24, 25, 25, 24, 24]);
  setUniformSlot(BLOCK_TO_VOXEL.basalt, 34);
  setUniformSlot(BLOCK_TO_VOXEL.mossy_stone_brick, 35);
  setUniformSlot(BLOCK_TO_VOXEL.mud, 36);
  setSlots(BLOCK_TO_VOXEL.spruce_log, [37, 37, 38, 38, 37, 37]);
  setUniformSlot(VOXEL_BEDROCK, 39);
  setSlots(VOXEL_BED, [41, 41, 40, 13, 41, 42]);

  const TOTAL_SLOTS = 43;
  const atlasSlotUVs = new Float32Array(TOTAL_SLOTS * 4);
  for (let s = 0; s < TOTAL_SLOTS; s++) {
    const [u0, vBot, u1, vTop] = computeAtlasCellUV(s);
    atlasSlotUVs[s * 4 + 0] = u0;
    atlasSlotUVs[s * 4 + 1] = vBot;
    atlasSlotUVs[s * 4 + 2] = u1;
    atlasSlotUVs[s * 4 + 3] = vTop;
  }

  const atlasMap = makeTex(atlasColorCanvas, true, aniso, ownedTextures);
  const atlasBumpMap = makeTex(atlasBumpCanvas, false, 1, ownedTextures);
  const atlasEmissiveMap = makeTex(atlasEmissiveCanvas, true, 1, ownedTextures);

  const atlasOpaqueMat = reg(
    new THREE.MeshStandardMaterial({
      map: atlasMap,
      bumpMap: enableBump ? atlasBumpMap : null,
      bumpScale: 0.026,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: atlasEmissiveMap,
      emissiveIntensity: 1.05,
      roughness: 0.86,
      metalness: 0.05,
      vertexColors: true,
    }),
  );

  const setBumpEnabled = (enabled: boolean) => {
    const next = enabled ? atlasBumpMap : null;
    if (atlasOpaqueMat.bumpMap !== next) {
      atlasOpaqueMat.bumpMap = next;
      atlasOpaqueMat.needsUpdate = true;
    }
  };

  const torchWood = makeLitMat({ color: 0x7c4e2a, roughness: 0.78 });
  const torchCoal = makeLitMat({ color: 0x26201c, roughness: 0.92 });
  const torchFlameOuter = reg(new THREE.MeshBasicMaterial({ color: 0xff8f24 }));
  const torchFlameInner = reg(new THREE.MeshBasicMaterial({ color: 0xfff3ad }));
  const soulTorchFlameOuter = reg(new THREE.MeshBasicMaterial({ color: 0x2ec7ff }));
  const soulTorchFlameInner = reg(new THREE.MeshBasicMaterial({ color: 0xd1f7ff }));
  const redTorchFlameOuter = reg(new THREE.MeshBasicMaterial({ color: 0xff3b3b }));
  const redTorchFlameInner = reg(new THREE.MeshBasicMaterial({ color: 0xffb8a8 }));
  const cloud = reg(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    }),
  );
  const arrowShaft = makeLitMat({ color: 0x6e4728, roughness: 0.8 });
  const arrowTip = reg(new THREE.MeshBasicMaterial({ color: 0xfff2c6 }));
  const flashMat = reg(new THREE.MeshBasicMaterial({ color: 0xffebe6 }));

  return {
    materials,
    atlasOpaqueMat,
    waterMat: water,
    glassMat: glass,
    voxelAtlasSlots,
    atlasSlotUVs,
    setBumpEnabled,
    torchWood,
    torchCoal,
    torchFlameOuter,
    torchFlameInner,
    soulTorchFlameOuter,
    soulTorchFlameInner,
    redTorchFlameOuter,
    redTorchFlameInner,
    ocean,
    cloud,
    arrowShaft,
    arrowTip,
    flashMat,
    dispose: () => {
      for (const m of ownedMaterials) m.dispose();
      for (const t of ownedTextures) t.dispose();
    },
  };
}
