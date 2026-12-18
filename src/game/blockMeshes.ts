import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { BlockId } from './blocks';
import type { TextureLibrary } from './textures';

/**
 * Creates a crisp 1x1x1 beveled cube partitioned into 3 clean material groups:
 *   group 0 -> 4 vertical sides (+X, -X, +Z, -Z)
 *   group 1 -> top face (+Y)
 *   group 2 -> bottom face (-Y)
 * with distortion-free planar box UVs so grass-over-dirt and wood rings map sharply.
 */
function createTriGroupBeveledCube(
  size: number,
  radius: number,
  segments: number,
): THREE.BufferGeometry {
  const src = new RoundedBoxGeometry(size, size, size, segments, radius);
  const posAttr = src.attributes.position as THREE.BufferAttribute;
  const normAttr = src.attributes.normal as THREE.BufferAttribute;

  const buckets: Array<{ pos: number[]; norm: number[]; uv: number[] }> = [
    { pos: [], norm: [], uv: [] }, // 0: sides
    { pos: [], norm: [], uv: [] }, // 1: top
    { pos: [], norm: [], uv: [] }, // 2: bottom
  ];

  const triCount = posAttr.count / 3;
  const half = size * 0.5;

  for (let t = 0; t < triCount; t++) {
    const i0 = t * 3;
    const i1 = i0 + 1;
    const i2 = i0 + 2;

    const nx = (normAttr.getX(i0) + normAttr.getX(i1) + normAttr.getX(i2)) / 3;
    const ny = (normAttr.getY(i0) + normAttr.getY(i1) + normAttr.getY(i2)) / 3;
    const nz = (normAttr.getZ(i0) + normAttr.getZ(i1) + normAttr.getZ(i2)) / 3;

    const ax = Math.abs(nx);
    const ay = Math.abs(ny);
    const az = Math.abs(nz);

    let groupIdx = 0;
    if (ay >= ax && ay >= az) {
      groupIdx = ny >= 0 ? 1 : 2;
    }

    const b = buckets[groupIdx];
    const indices = [i0, i1, i2];
    for (const idx of indices) {
      const x = posAttr.getX(idx);
      const y = posAttr.getY(idx);
      const z = posAttr.getZ(idx);
      b.pos.push(x, y, z);
      b.norm.push(normAttr.getX(idx), normAttr.getY(idx), normAttr.getZ(idx));

      let u = 0;
      let v = 0;
      if (groupIdx === 1) {
        u = (x + half) / size;
        v = 1 - (z + half) / size;
      } else if (groupIdx === 2) {
        u = (x + half) / size;
        v = (z + half) / size;
      } else if (ax >= az) {
        u = ((nx >= 0 ? -z : z) + half) / size;
        v = (y + half) / size;
      } else {
        u = ((nz >= 0 ? x : -x) + half) / size;
        v = (y + half) / size;
      }
      b.uv.push(Math.max(0, Math.min(1, u)), Math.max(0, Math.min(1, v)));
    }
  }

  src.dispose();

  const totalVerts =
    (buckets[0].pos.length + buckets[1].pos.length + buckets[2].pos.length) / 3;
  const outPos = new Float32Array(totalVerts * 3);
  const outNorm = new Float32Array(totalVerts * 3);
  const outUv = new Float32Array(totalVerts * 2);

  const out = new THREE.BufferGeometry();
  let vertOffset = 0;

  for (let g = 0; g < 3; g++) {
    const b = buckets[g];
    const count = b.pos.length / 3;
    outPos.set(b.pos, vertOffset * 3);
    outNorm.set(b.norm, vertOffset * 3);
    outUv.set(b.uv, vertOffset * 2);
    out.addGroup(vertOffset, count, g);
    vertOffset += count;
  }

  out.setAttribute('position', new THREE.BufferAttribute(outPos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(outNorm, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(outUv, 2));
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}

export interface BlockResources {
  geometries: {
    cubeTri: THREE.BufferGeometry;
    cubeSingle: RoundedBoxGeometry;
    turfRimCap: RoundedBoxGeometry;
    leafPad: RoundedBoxGeometry;
    leafSprig: THREE.SphereGeometry;
    woodCore: RoundedBoxGeometry;
    barkRidge: RoundedBoxGeometry;
    stoneSlab: RoundedBoxGeometry;
    plankCore: RoundedBoxGeometry;
    plankSlat: RoundedBoxGeometry;
    nail: THREE.CylinderGeometry;
    oreCrystal: THREE.DodecahedronGeometry;
    quartzRim: THREE.IcosahedronGeometry;
    mortarCore: RoundedBoxGeometry;
    brickLong: RoundedBoxGeometry;
    brickShort: RoundedBoxGeometry;
    brickCap: RoundedBoxGeometry;
    glassPane: RoundedBoxGeometry;
    frameBar: RoundedBoxGeometry;
    lanternCore: THREE.OctahedronGeometry;
    furnaceFrame: RoundedBoxGeometry;
    furnaceCavity: RoundedBoxGeometry;
    furnaceCoal: RoundedBoxGeometry;
    furnaceSlot: RoundedBoxGeometry;
    chestBase: RoundedBoxGeometry;
    chestLid: RoundedBoxGeometry;
    chestBandV: RoundedBoxGeometry;
    chestBandH: RoundedBoxGeometry;
    chestLatch: RoundedBoxGeometry;
    pumpkinStem: THREE.CylinderGeometry;
    pumpkinEye: THREE.ConeGeometry;
    pumpkinMouth: RoundedBoxGeometry;
    pumpkinTooth: RoundedBoxGeometry;
    tntFuse: THREE.CylinderGeometry;
    tntSpark: THREE.SphereGeometry;
    pebble: THREE.DodecahedronGeometry;
    grassBlade: THREE.ConeGeometry;
    blossom: THREE.SphereGeometry;
    hitBox: THREE.BoxGeometry;
    particle: THREE.DodecahedronGeometry;
  };
  materials: {
    grassTop: THREE.MeshStandardMaterial;
    grassSide: THREE.MeshStandardMaterial;
    grassBright: THREE.MeshStandardMaterial;
    dirt: THREE.MeshStandardMaterial;
    pebble: THREE.MeshStandardMaterial;
    pebbleWarm: THREE.MeshStandardMaterial;
    flower: THREE.MeshStandardMaterial;
    stone: THREE.MeshStandardMaterial;
    stoneLight: THREE.MeshStandardMaterial;
    moss: THREE.MeshStandardMaterial;
    basalt: THREE.MeshStandardMaterial;
    gold: THREE.MeshPhysicalMaterial;
    quartz: THREE.MeshStandardMaterial;
    bark: THREE.MeshStandardMaterial;
    barkDark: THREE.MeshStandardMaterial;
    woodEnd: THREE.MeshStandardMaterial;
    plankA: THREE.MeshPhysicalMaterial;
    plankB: THREE.MeshPhysicalMaterial;
    plankCore: THREE.MeshStandardMaterial;
    iron: THREE.MeshStandardMaterial;
    mortar: THREE.MeshStandardMaterial;
    brickA: THREE.MeshStandardMaterial;
    brickB: THREE.MeshStandardMaterial;
    leaves: THREE.MeshStandardMaterial;
    leavesBright: THREE.MeshStandardMaterial;
    leafSprigLight: THREE.MeshStandardMaterial;
    leafSprigDark: THREE.MeshStandardMaterial;
    sand: THREE.MeshStandardMaterial;
    snowTop: THREE.MeshStandardMaterial;
    snowSide: THREE.MeshStandardMaterial;
    diamond: THREE.MeshPhysicalMaterial;
    craftingTop: THREE.MeshStandardMaterial;
    craftingSide: THREE.MeshStandardMaterial;
    furnaceTop: THREE.MeshStandardMaterial;
    fireboxDark: THREE.MeshStandardMaterial;
    emberGlow: THREE.MeshStandardMaterial;
    chestWood: THREE.MeshPhysicalMaterial;
    glass: THREE.MeshPhysicalMaterial;
    bronze: THREE.MeshStandardMaterial;
    lanternGlow: THREE.MeshStandardMaterial;
    cobblestone: THREE.MeshStandardMaterial;
    coal: THREE.MeshStandardMaterial;
    rawIron: THREE.MeshPhysicalMaterial;
    emerald: THREE.MeshPhysicalMaterial;
    birchBark: THREE.MeshStandardMaterial;
    birchEnd: THREE.MeshStandardMaterial;
    mortarLight: THREE.MeshStandardMaterial;
    redBrickA: THREE.MeshStandardMaterial;
    redBrickB: THREE.MeshStandardMaterial;
    bookshelfSide: THREE.MeshStandardMaterial;
    tntSide: THREE.MeshStandardMaterial;
    tntTop: THREE.MeshStandardMaterial;
    tntSparkMat: THREE.MeshStandardMaterial;
    pumpkinSide: THREE.MeshStandardMaterial;
    pumpkinTop: THREE.MeshStandardMaterial;
    pumpkinGlow: THREE.MeshStandardMaterial;
    vineGreen: THREE.MeshStandardMaterial;
    hitProxy: THREE.MeshBasicMaterial;
    wireOverlay: THREE.MeshBasicMaterial;
  };
  grassTriMats: THREE.MeshStandardMaterial[];
  snowTriMats: THREE.MeshStandardMaterial[];
  woodTriMats: THREE.MeshStandardMaterial[];
  craftingTriMats: THREE.MeshStandardMaterial[];
  furnaceTriMats: THREE.MeshStandardMaterial[];
  birchTriMats: THREE.MeshStandardMaterial[];
  bookshelfTriMats: THREE.Material[];
  tntTriMats: THREE.MeshStandardMaterial[];
  pumpkinTriMats: THREE.MeshStandardMaterial[];
  allMaterials: THREE.Material[];
  dispose: () => void;
}

export function createBlockResources(
  textures: TextureLibrary,
  isSoftwareGl: boolean,
): BlockResources {
  const stoneSlabGeo = new RoundedBoxGeometry(0.46, 0.34, 0.036, 2, 0.016);
  // Scale relief slab UVs to 1:1 world units so the stone grain matches the main cube seamlessly
  {
    const uv = stoneSlabGeo.getAttribute('uv');
    const pos = stoneSlabGeo.getAttribute('position');
    const norm = stoneSlabGeo.getAttribute('normal');
    for (let i = 0; i < uv.count; i++) {
      const ax = Math.abs(norm.getX(i));
      const ay = Math.abs(norm.getY(i));
      const az = Math.abs(norm.getZ(i));
      if (az >= ax && az >= ay) {
        uv.setXY(i, pos.getX(i) + 0.5, pos.getY(i) + 0.5);
      } else if (ax >= ay) {
        uv.setXY(i, pos.getZ(i) + 0.5, pos.getY(i) + 0.5);
      } else {
        uv.setXY(i, pos.getX(i) + 0.5, pos.getZ(i) + 0.5);
      }
    }
    uv.needsUpdate = true;
  }

  const geometries = {
    cubeTri: createTriGroupBeveledCube(0.996, 0.048, 2),
    cubeSingle: new RoundedBoxGeometry(0.996, 0.996, 0.996, 2, 0.048),
    turfRimCap: new RoundedBoxGeometry(1.006, 0.052, 1.006, 2, 0.022),
    leafPad: new RoundedBoxGeometry(0.56, 0.44, 0.036, 2, 0.016),
    leafSprig: new THREE.SphereGeometry(0.085, 8, 6),
    woodCore: new RoundedBoxGeometry(0.76, 0.88, 0.76, 2, 0.06),
    barkRidge: new RoundedBoxGeometry(0.11, 0.88, 0.034, 2, 0.015),
    stoneSlab: stoneSlabGeo,
    plankCore: new RoundedBoxGeometry(0.92, 0.92, 0.92, 2, 0.04),
    plankSlat: new RoundedBoxGeometry(0.996, 0.225, 0.055, 2, 0.02),
    nail: new THREE.CylinderGeometry(0.018, 0.018, 0.025, 6),
    oreCrystal: new THREE.DodecahedronGeometry(0.14, 0),
    quartzRim: new THREE.IcosahedronGeometry(0.16, 0),
    mortarCore: new RoundedBoxGeometry(0.92, 0.94, 0.92, 2, 0.04),
    brickLong: new RoundedBoxGeometry(0.47, 0.215, 0.065, 2, 0.022),
    brickShort: new RoundedBoxGeometry(0.23, 0.215, 0.065, 2, 0.022),
    brickCap: new RoundedBoxGeometry(0.985, 0.12, 0.985, 2, 0.038),
    glassPane: new RoundedBoxGeometry(0.88, 0.88, 0.88, 2, 0.045),
    frameBar: new RoundedBoxGeometry(0.995, 0.072, 0.072, 1, 0.018),
    lanternCore: new THREE.OctahedronGeometry(0.17, 0),
    furnaceFrame: new RoundedBoxGeometry(0.68, 0.42, 0.06, 2, 0.025),
    furnaceCavity: new RoundedBoxGeometry(0.56, 0.3, 0.05, 1, 0.02),
    furnaceCoal: new RoundedBoxGeometry(0.48, 0.14, 0.06, 1, 0.02),
    furnaceSlot: new RoundedBoxGeometry(0.54, 0.11, 0.05, 1, 0.018),
    chestBase: new RoundedBoxGeometry(0.92, 0.58, 0.92, 2, 0.04),
    chestLid: new RoundedBoxGeometry(0.94, 0.32, 0.94, 2, 0.045),
    chestBandV: new RoundedBoxGeometry(0.1, 0.93, 0.955, 1, 0.016),
    chestBandH: new RoundedBoxGeometry(0.955, 0.07, 0.955, 1, 0.015),
    chestLatch: new RoundedBoxGeometry(0.18, 0.22, 0.09, 1, 0.025),
    pumpkinStem: new THREE.CylinderGeometry(0.055, 0.095, 0.16, 7),
    pumpkinEye: new THREE.ConeGeometry(0.105, 0.16, 3),
    pumpkinMouth: new RoundedBoxGeometry(0.54, 0.15, 0.045, 1, 0.018),
    pumpkinTooth: new RoundedBoxGeometry(0.085, 0.08, 0.055, 1, 0.012),
    tntFuse: new THREE.CylinderGeometry(0.028, 0.036, 0.17, 7),
    tntSpark: new THREE.SphereGeometry(0.042, 8, 6),
    pebble: new THREE.DodecahedronGeometry(0.058, 0),
    grassBlade: new THREE.ConeGeometry(0.028, 0.15, 5),
    blossom: new THREE.SphereGeometry(0.055, 8, 8),
    hitBox: new THREE.BoxGeometry(1, 1, 1),
    particle: new THREE.DodecahedronGeometry(0.075, 0),
  };

  geometries.grassBlade.translate(0, 0.075, 0);

  const materials = {
    grassTop: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.grassTop.map,
      bumpMap: textures.grassTop.bumpMap,
      bumpScale: 0.038,
      roughness: 0.8,
      metalness: 0.0,
    }),
    grassSide: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.grassSide.map,
      bumpMap: textures.grassSide.bumpMap,
      bumpScale: 0.048,
      roughness: 0.88,
      metalness: 0.0,
    }),
    grassBright: new THREE.MeshStandardMaterial({
      color: 0x6cb844,
      roughness: 0.62,
      metalness: 0.0,
    }),
    dirt: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.dirt.map,
      bumpMap: textures.dirt.bumpMap,
      bumpScale: 0.055,
      roughness: 0.92,
      metalness: 0.0,
    }),
    pebble: new THREE.MeshStandardMaterial({
      color: 0x767069,
      roughness: 0.62,
      metalness: 0.02,
      envMapIntensity: 0.45,
    }),
    pebbleWarm: new THREE.MeshStandardMaterial({
      color: 0x8c7054,
      roughness: 0.68,
      metalness: 0.0,
    }),
    flower: new THREE.MeshStandardMaterial({
      color: 0xfff3c4,
      roughness: 0.38,
      metalness: 0.0,
    }),
    stone: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.stone.map,
      bumpMap: textures.stone.bumpMap,
      bumpScale: 0.04,
      roughness: 0.82,
      metalness: 0.04,
    }),
    stoneLight: new THREE.MeshStandardMaterial({
      color: 0xe6e3dc,
      map: textures.stone.map,
      bumpMap: textures.stone.bumpMap,
      bumpScale: 0.03,
      roughness: 0.64,
      metalness: 0.06,
    }),
    moss: new THREE.MeshStandardMaterial({
      color: 0x4b8736,
      roughness: 0.88,
      metalness: 0.0,
    }),
    basalt: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.basalt.map,
      bumpMap: textures.basalt.bumpMap,
      bumpScale: 0.045,
      roughness: 0.86,
      metalness: 0.08,
    }),
    gold: new THREE.MeshPhysicalMaterial({
      color: 0xf4be37,
      roughness: 0.14,
      metalness: 0.96,
      clearcoat: 0.4,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.75,
      emissive: 0x6b4500,
      emissiveIntensity: 0.16,
    }),
    quartz: new THREE.MeshStandardMaterial({
      color: 0xa99679,
      roughness: 0.36,
      metalness: 0.12,
      envMapIntensity: 1.0,
    }),
    bark: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.bark.map,
      bumpMap: textures.bark.bumpMap,
      bumpScale: 0.065,
      roughness: 0.88,
      metalness: 0.0,
    }),
    barkDark: new THREE.MeshStandardMaterial({
      color: 0xd4baa0,
      map: textures.bark.map,
      bumpMap: textures.bark.bumpMap,
      bumpScale: 0.055,
      roughness: 0.9,
      metalness: 0.0,
    }),
    woodEnd: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.woodEnd.map,
      bumpMap: textures.woodEnd.bumpMap,
      bumpScale: 0.025,
      roughness: 0.56,
      metalness: 0.0,
    }),
    plankA: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.plank.map,
      bumpMap: textures.plank.bumpMap,
      bumpScale: 0.02,
      roughness: 0.52,
      metalness: 0.0,
      clearcoat: 0.14,
      clearcoatRoughness: 0.4,
    }),
    plankB: new THREE.MeshPhysicalMaterial({
      color: 0xeed9c2,
      map: textures.plank.map,
      bumpMap: textures.plank.bumpMap,
      bumpScale: 0.02,
      roughness: 0.58,
      metalness: 0.0,
      clearcoat: 0.1,
      clearcoatRoughness: 0.45,
    }),
    plankCore: new THREE.MeshStandardMaterial({
      color: 0x5d3d24,
      roughness: 0.9,
      metalness: 0.0,
    }),
    iron: new THREE.MeshStandardMaterial({
      color: 0x3b4046,
      roughness: 0.34,
      metalness: 0.86,
      envMapIntensity: 1.35,
    }),
    mortar: new THREE.MeshStandardMaterial({
      color: 0x6f6a61,
      roughness: 0.94,
      metalness: 0.0,
    }),
    brickA: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.brick.map,
      bumpMap: textures.brick.bumpMap,
      bumpScale: 0.024,
      roughness: 0.68,
      metalness: 0.02,
    }),
    brickB: new THREE.MeshStandardMaterial({
      color: 0xe7dfd1,
      map: textures.brick.map,
      bumpMap: textures.brick.bumpMap,
      bumpScale: 0.024,
      roughness: 0.72,
      metalness: 0.02,
    }),
    leaves: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.leaves.map,
      bumpMap: textures.leaves.bumpMap,
      bumpScale: 0.062,
      roughness: 0.78,
      metalness: 0.0,
    }),
    leavesBright: new THREE.MeshStandardMaterial({
      color: 0xdcf2be,
      map: textures.leaves.map,
      bumpMap: textures.leaves.bumpMap,
      bumpScale: 0.05,
      roughness: 0.72,
      metalness: 0.0,
    }),
    leafSprigLight: new THREE.MeshStandardMaterial({
      color: 0x62b044,
      roughness: 0.68,
      metalness: 0.0,
    }),
    leafSprigDark: new THREE.MeshStandardMaterial({
      color: 0x3b8032,
      roughness: 0.76,
      metalness: 0.0,
    }),
    sand: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.sand.map,
      bumpMap: textures.sand.bumpMap,
      bumpScale: 0.032,
      roughness: 0.88,
      metalness: 0.0,
    }),
    snowTop: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.snowTop.map,
      bumpMap: textures.snowTop.bumpMap,
      bumpScale: 0.025,
      roughness: 0.62,
      metalness: 0.02,
    }),
    snowSide: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.snowSide.map,
      bumpMap: textures.snowSide.bumpMap,
      bumpScale: 0.04,
      roughness: 0.78,
      metalness: 0.0,
    }),
    diamond: new THREE.MeshPhysicalMaterial({
      color: 0x45e5f5,
      roughness: 0.1,
      metalness: 0.35,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.85,
      emissive: 0x1094b0,
      emissiveIntensity: 0.48,
    }),
    craftingTop: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.craftingTop.map,
      bumpMap: textures.craftingTop.bumpMap,
      bumpScale: 0.035,
      roughness: 0.64,
      metalness: 0.0,
    }),
    craftingSide: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.craftingSide.map,
      bumpMap: textures.craftingSide.bumpMap,
      bumpScale: 0.03,
      roughness: 0.7,
      metalness: 0.04,
    }),
    furnaceTop: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.furnaceTop.map,
      bumpMap: textures.furnaceTop.bumpMap,
      bumpScale: 0.04,
      roughness: 0.76,
      metalness: 0.1,
    }),
    fireboxDark: new THREE.MeshStandardMaterial({
      color: 0x1c1918,
      roughness: 0.96,
      metalness: 0.05,
    }),
    emberGlow: new THREE.MeshStandardMaterial({
      color: 0xffb347,
      emissive: 0xff6b1a,
      emissiveIntensity: 1.65,
      roughness: 0.35,
      metalness: 0.0,
    }),
    chestWood: new THREE.MeshPhysicalMaterial({
      color: 0xd99e5e,
      map: textures.plank.map,
      bumpMap: textures.plank.bumpMap,
      bumpScale: 0.025,
      roughness: 0.5,
      metalness: 0.0,
      clearcoat: 0.18,
      clearcoatRoughness: 0.38,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0x9fdcf0,
      roughness: 0.06,
      metalness: 0.06,
      transmission: isSoftwareGl ? 0 : 0.86,
      transparent: true,
      opacity: isSoftwareGl ? 0.46 : 0.92,
      ior: 1.48,
      thickness: 0.6,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.6,
      depthWrite: false,
    }),
    bronze: new THREE.MeshStandardMaterial({
      color: 0x3b322a,
      roughness: 0.3,
      metalness: 0.86,
      envMapIntensity: 1.45,
    }),
    lanternGlow: new THREE.MeshStandardMaterial({
      color: 0xffe3a1,
      emissive: 0xffb84d,
      emissiveIntensity: 0.65,
      roughness: 0.2,
      metalness: 0.1,
    }),
    cobblestone: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.cobblestone.map,
      bumpMap: textures.cobblestone.bumpMap,
      bumpScale: 0.068,
      roughness: 0.86,
      metalness: 0.04,
    }),
    coal: new THREE.MeshStandardMaterial({
      color: 0x202328,
      roughness: 0.44,
      metalness: 0.28,
      envMapIntensity: 0.95,
    }),
    rawIron: new THREE.MeshPhysicalMaterial({
      color: 0xd6b092,
      roughness: 0.3,
      metalness: 0.78,
      clearcoat: 0.25,
      envMapIntensity: 1.45,
    }),
    emerald: new THREE.MeshPhysicalMaterial({
      color: 0x22d66e,
      roughness: 0.12,
      metalness: 0.26,
      clearcoat: isSoftwareGl ? 0.3 : 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.8,
      emissive: 0x0b803d,
      emissiveIntensity: 0.42,
    }),
    birchBark: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.birchBark.map,
      bumpMap: textures.birchBark.bumpMap,
      bumpScale: 0.036,
      roughness: 0.82,
      metalness: 0.0,
    }),
    birchEnd: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.birchEnd.map,
      bumpMap: textures.birchEnd.bumpMap,
      bumpScale: 0.022,
      roughness: 0.56,
      metalness: 0.0,
    }),
    mortarLight: new THREE.MeshStandardMaterial({
      color: 0xc2b9a8,
      roughness: 0.94,
      metalness: 0.0,
    }),
    redBrickA: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.redBrick.map,
      bumpMap: textures.redBrick.bumpMap,
      bumpScale: 0.026,
      roughness: 0.74,
      metalness: 0.0,
    }),
    redBrickB: new THREE.MeshStandardMaterial({
      color: 0xe6c8be,
      map: textures.redBrick.map,
      bumpMap: textures.redBrick.bumpMap,
      bumpScale: 0.026,
      roughness: 0.78,
      metalness: 0.0,
    }),
    bookshelfSide: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.bookshelfSide.map,
      bumpMap: textures.bookshelfSide.bumpMap,
      bumpScale: 0.045,
      roughness: 0.68,
      metalness: 0.04,
    }),
    tntSide: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.tntSide.map,
      bumpMap: textures.tntSide.bumpMap,
      bumpScale: 0.042,
      roughness: 0.62,
      metalness: 0.02,
    }),
    tntTop: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.tntTop.map,
      bumpMap: textures.tntTop.bumpMap,
      bumpScale: 0.042,
      roughness: 0.72,
      metalness: 0.0,
    }),
    tntSparkMat: new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xff5a1f,
      emissiveIntensity: 1.8,
      roughness: 0.25,
    }),
    pumpkinSide: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.pumpkinSide.map,
      bumpMap: textures.pumpkinSide.bumpMap,
      bumpScale: 0.056,
      roughness: 0.64,
      metalness: 0.0,
    }),
    pumpkinTop: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.pumpkinTop.map,
      bumpMap: textures.pumpkinTop.bumpMap,
      bumpScale: 0.048,
      roughness: 0.66,
      metalness: 0.0,
    }),
    pumpkinGlow: new THREE.MeshStandardMaterial({
      color: 0xffe484,
      emissive: 0xff9a1f,
      emissiveIntensity: 1.75,
      roughness: 0.22,
    }),
    vineGreen: new THREE.MeshStandardMaterial({
      color: 0x4c6e2f,
      roughness: 0.84,
      metalness: 0.0,
    }),
    hitProxy: new THREE.MeshBasicMaterial({ visible: false }),
    wireOverlay: new THREE.MeshBasicMaterial({
      color: 0xffe6a6,
      wireframe: true,
      transparent: true,
      opacity: 0.28,
      depthTest: true,
    }),
  };

  const grassTriMats = [materials.grassSide, materials.grassTop, materials.dirt];
  const snowTriMats = [materials.snowSide, materials.snowTop, materials.dirt];
  const woodTriMats = [materials.bark, materials.woodEnd, materials.woodEnd];
  const craftingTriMats = [materials.craftingSide, materials.craftingTop, materials.plankA];
  const furnaceTriMats = [materials.stone, materials.furnaceTop, materials.stone];
  const birchTriMats = [materials.birchBark, materials.birchEnd, materials.birchEnd];
  const bookshelfTriMats: THREE.Material[] = [materials.bookshelfSide, materials.plankA, materials.plankA];
  const tntTriMats = [materials.tntSide, materials.tntTop, materials.tntTop];
  const pumpkinTriMats = [materials.pumpkinSide, materials.pumpkinTop, materials.pumpkinTop];

  const allMaterials = Object.values(materials);
  const allGeos = Object.values(geometries);

  return {
    geometries,
    materials,
    grassTriMats,
    snowTriMats,
    woodTriMats,
    craftingTriMats,
    furnaceTriMats,
    birchTriMats,
    bookshelfTriMats,
    tntTriMats,
    pumpkinTriMats,
    allMaterials,
    dispose: () => {
      for (const g of allGeos) g.dispose();
      for (const m of allMaterials) m.dispose();
    },
  };
}

function addPart(
  group: THREE.Group,
  geo: THREE.BufferGeometry,
  mat: THREE.Material | THREE.Material[],
  pos: [number, number, number],
  explode: [number, number, number],
  rot?: [number, number, number],
  scale?: [number, number, number],
  shadow = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
  if (scale) mesh.scale.set(scale[0], scale[1], scale[2]);
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  mesh.userData.basePos = new THREE.Vector3(pos[0], pos[1], pos[2]);
  mesh.userData.explodeVec = new THREE.Vector3(explode[0], explode[1], explode[2]);
  group.add(mesh);
  return mesh;
}

/**
 * Constructs a crisp, immediately recognizable cubic non-pixel 3D block.
 * Every block preserves a clean 1x1x1 square beveled silhouette (no round cylinders or puff-balls)
 * while showcasing smooth PBR 512px textures and tight sculpted 3D surface reliefs.
 */
export function createBlockGroup(
  id: BlockId,
  res: BlockResources,
  detailed = false,
): THREE.Group {
  const g = new THREE.Group();
  const { geometries: geo, materials: mat } = res;

  switch (id) {
    case 'grass': {
      // Crisp 3-group beveled cube: grass-over-dirt sides, lush grass top, dirt bottom
      addPart(g, geo.cubeTri, res.grassTriMats, [0, 0, 0], [0, -0.18, 0]);
      // Thin flush square top turf crown so the wavy overhang flows seamlessly down the sides
      addPart(g, geo.turfRimCap, mat.grassTop, [0, 0.474, 0], [0, 0.48, 0], undefined, undefined, false);

      if (detailed) {
        addPart(g, geo.pebble, mat.pebble, [0.28, -0.18, 0.485], [0.2, -0.25, 0.58], [0.3, 0.5, 0], [1.0, 0.65, 0.45], false);
        addPart(g, geo.pebble, mat.pebbleWarm, [-0.24, -0.32, 0.485], [-0.18, -0.4, 0.56], [0.6, 0.2, 0.2], [0.85, 0.55, 0.4], false);
        addPart(g, geo.pebble, mat.pebble, [0.485, -0.22, 0.16], [0.56, -0.28, 0.12], [0.2, 0.9, 0.4], [0.42, 0.6, 0.95], false);

        const blades: Array<[number, number, number, number]> = [
          [-0.24, 0.18, 0.18, 0.12],
          [-0.18, 0.22, -0.15, 0.2],
          [-0.21, 0.13, 0.08, -0.22],
          [0.24, -0.18, -0.2, -0.1],
          [0.18, -0.22, 0.14, 0.18],
          [0.05, 0.27, -0.08, 0.18],
        ];
        for (const [bx, bz, rx, rz] of blades) {
          addPart(
            g,
            geo.grassBlade,
            mat.grassBright,
            [bx, 0.5, bz],
            [bx * 0.85, 0.86, bz * 0.85],
            [rx, bx * 4, rz],
            [1, 0.88 + Math.abs(bx) * 0.7, 1],
            false,
          );
        }
        addPart(g, geo.blossom, mat.flower, [-0.2, 0.63, 0.2], [-0.2, 1.05, 0.2], undefined, [0.68, 0.5, 0.68], false);
      }
      break;
    }

    case 'dirt': {
      addPart(g, geo.cubeSingle, mat.dirt, [0, 0, 0], [0, -0.06, 0]);
      // Subtle flush pebbles seated snugly inside the cubic soil silhouette
      const pebbles: Array<{ p: [number, number, number]; s: [number, number, number]; warm?: boolean }> = [
        { p: [-0.26, 0.16, 0.488], s: [1.05, 0.72, 0.4] },
        { p: [0.22, -0.2, 0.488], s: [0.9, 0.65, 0.38], warm: true },
        { p: [0.488, 0.1, -0.18], s: [0.38, 0.7, 1.0] },
        { p: [0.488, -0.24, 0.22], s: [0.36, 0.58, 0.82], warm: true },
        { p: [0.14, 0.488, 0.2], s: [0.95, 0.35, 0.72] },
        { p: [-0.22, 0.488, -0.16], s: [0.78, 0.32, 0.65], warm: true },
        { p: [-0.488, -0.08, 0.18], s: [0.38, 0.68, 0.92] },
      ];
      const count = detailed ? pebbles.length : 3;
      for (let i = 0; i < count; i++) {
        const pb = pebbles[i];
        addPart(
          g,
          geo.pebble,
          pb.warm ? mat.pebbleWarm : mat.pebble,
          pb.p,
          [pb.p[0] * 1.18, pb.p[1] * 1.18, pb.p[2] * 1.18],
          [i * 0.5, i * 0.8, 0.2],
          pb.s,
          false,
        );
      }
      break;
    }

    case 'oak_log': {
      // Crisp SQUARE beveled wood cube: vertical oak bark sides, cut concentric rings top & bottom
      addPart(g, geo.cubeTri, res.woodTriMats, [0, 0, 0], [0, -0.06, 0]);
      if (detailed) {
        // Seated inner heartwood core that lifts cleanly when inspecting with "Tách lớp"
        addPart(g, geo.woodCore, mat.woodEnd, [0, 0.02, 0], [0, 0.68, 0], undefined, undefined, false);
      }
      break;
    }

    case 'leaves': {
      // Crisp SQUARE beveled leaf cube with 512px layered veined leaves texture (zero boxy UV stickers)
      addPart(g, geo.cubeSingle, mat.leaves, [0, 0, 0], [0, 0, 0]);
      // Tiny individual sculpted 3D leaf sprigs hugging the cube silhouette for subtle tactile depth
      const sprigs: Array<{
        p: [number, number, number];
        r: [number, number, number];
        s: [number, number, number];
        e: [number, number, number];
        light?: boolean;
      }> = [
        { p: [-0.22, 0.5, 0.16], r: [0.22, 0.5, 0.18], s: [1.35, 0.24, 0.72], e: [-0.24, 0.58, 0.18], light: true },
        { p: [0.24, 0.5, -0.14], r: [-0.18, 2.2, 0.15], s: [1.25, 0.24, 0.68], e: [0.26, 0.56, -0.16], light: true },
        { p: [0.06, 0.5, 0.28], r: [0.16, 1.3, -0.14], s: [1.15, 0.22, 0.64], e: [0.08, 0.54, 0.3] },
        { p: [-0.18, 0.2, 0.5], r: [1.35, 0.2, 0.45], s: [1.25, 0.22, 0.68], e: [-0.2, 0.22, 0.56], light: true },
        { p: [0.22, -0.16, 0.5], r: [1.45, -0.15, -0.6], s: [1.3, 0.22, 0.66], e: [0.24, -0.18, 0.54] },
        { p: [0.5, 0.18, 0.12], r: [0.5, 0.2, 1.38], s: [0.68, 0.22, 1.28], e: [0.56, 0.2, 0.14], light: true },
        { p: [0.5, -0.22, -0.18], r: [-0.45, -0.15, 1.48], s: [0.64, 0.22, 1.2], e: [0.54, -0.24, -0.2] },
        { p: [-0.5, 0.12, -0.16], r: [0.35, 0.1, -1.42], s: [0.66, 0.22, 1.22], e: [-0.56, 0.14, -0.18] },
        { p: [0.16, 0.22, -0.5], r: [-1.4, 0.15, 0.4], s: [1.2, 0.22, 0.65], e: [0.18, 0.24, -0.56], light: true },
      ];
      const count = detailed ? sprigs.length : 0;
      for (let i = 0; i < count; i++) {
        const sp = sprigs[i];
        addPart(
          g,
          geo.leafSprig,
          sp.light ? mat.leafSprigLight : mat.leafSprigDark,
          sp.p,
          sp.e,
          sp.r,
          sp.s,
          false,
        );
      }
      break;
    }

    case 'stone': {
      addPart(g, geo.cubeSingle, mat.stone, [0, 0, 0], [0, -0.06, 0]);
      // Clean tight beveled stone relief slabs (no odd floating green rectangle sticker)
      const slabs: Array<{ p: [number, number, number]; r: number; e: [number, number, number]; s: [number, number, number] }> = [
        { p: [-0.21, 0.14, 0.49], r: 0, e: [-0.15, 0.15, 0.55], s: [1.0, 1.0, 1] },
        { p: [0.22, -0.18, 0.49], r: 0, e: [0.18, -0.2, 0.52], s: [0.92, 0.95, 1] },
        { p: [0.49, 0.08, 0.18], r: Math.PI / 2, e: [0.55, 0.1, 0.15], s: [1.05, 0.95, 1] },
        { p: [-0.49, -0.12, -0.16], r: -Math.PI / 2, e: [-0.55, -0.14, -0.15], s: [0.96, 1.05, 1] },
        { p: [0.14, 0.16, -0.49], r: Math.PI, e: [0.12, 0.18, -0.55], s: [1.05, 0.92, 1] },
      ];
      const count = detailed ? slabs.length : 3;
      for (let i = 0; i < count; i++) {
        const sl = slabs[i];
        addPart(g, geo.stoneSlab, i % 2 === 0 ? mat.stoneLight : mat.stone, sl.p, sl.e, [0, sl.r, 0], sl.s, detailed);
      }
      if (detailed) {
        addPart(g, geo.pebble, mat.quartz, [0.18, 0.26, 0.492], [0.2, 0.3, 0.64], [0.2, 0.4, 0], [0.65, 0.5, 0.38], false);
      }
      break;
    }

    case 'oak_plank': {
      addPart(g, geo.plankCore, mat.plankCore, [0, 0, 0], [0, 0, 0]);
      const rows = detailed ? 4 : 3;
      const step = 0.94 / rows;
      const startY = -0.47 + step / 2;
      const sides: Array<{ pos: (y: number) => [number, number, number]; rot: number; exp: [number, number, number] }> = [
        { pos: (y) => [0, y, 0.475], rot: 0, exp: [0, 0, 0.52] },
        { pos: (y) => [0, y, -0.475], rot: Math.PI, exp: [0, 0, -0.52] },
        { pos: (y) => [0.475, y, 0], rot: Math.PI / 2, exp: [0.52, 0, 0] },
        { pos: (y) => [-0.475, y, 0], rot: -Math.PI / 2, exp: [-0.52, 0, 0] },
      ];
      for (const side of sides) {
        for (let r = 0; r < rows; r++) {
          const y = startY + r * step;
          addPart(
            g,
            geo.plankSlat,
            r % 2 === 0 ? mat.plankA : mat.plankB,
            side.pos(y),
            [side.exp[0], (r - (rows - 1) / 2) * 0.14, side.exp[2]],
            [0, side.rot, 0],
            [1, detailed ? 0.96 : 1.24, 1],
            detailed,
          );
        }
      }
      addPart(g, geo.brickCap, mat.plankA, [0, 0.445, 0], [0, 0.58, 0]);
      if (detailed) {
        const nailCoords: Array<[number, number, number, [number, number, number]]> = [
          [-0.41, 0.35, 0.505, [Math.PI / 2, 0, 0]],
          [0.41, 0.35, 0.505, [Math.PI / 2, 0, 0]],
          [-0.41, -0.35, 0.505, [Math.PI / 2, 0, 0]],
          [0.41, -0.35, 0.505, [Math.PI / 2, 0, 0]],
          [0.505, 0.35, -0.41, [0, 0, Math.PI / 2]],
          [0.505, 0.35, 0.41, [0, 0, Math.PI / 2]],
          [0.505, -0.35, -0.41, [0, 0, Math.PI / 2]],
          [0.505, -0.35, 0.41, [0, 0, Math.PI / 2]],
        ];
        for (const [nx, ny, nz, rot] of nailCoords) {
          addPart(g, geo.nail, mat.iron, [nx, ny, nz], [nx * 1.4, ny * 0.65, nz * 1.4], rot, undefined, false);
        }
      }
      break;
    }

    case 'gold_ore': {
      addPart(g, geo.cubeSingle, mat.basalt, [0, 0, 0], [0, -0.08, 0]);
      const nuggets: Array<{ p: [number, number, number]; s: [number, number, number]; r: [number, number, number] }> = [
        { p: [0.18, 0.12, 0.465], s: [1.15, 0.9, 0.72], r: [0.4, 0.3, 0.2] },
        { p: [-0.24, -0.14, 0.465], s: [0.95, 1.1, 0.68], r: [0.8, 0.1, 0.6] },
        { p: [0.465, 0.04, -0.12], s: [0.72, 1.05, 1.15], r: [0.2, 0.7, 0.5] },
        { p: [-0.08, 0.465, 0.14], s: [1.1, 0.68, 0.95], r: [0.5, 0.9, 0.1] },
        { p: [-0.465, 0.16, 0.12], s: [0.68, 0.95, 1.0], r: [0.3, 0.4, 0.9] },
        { p: [0.12, -0.12, -0.465], s: [1.0, 0.85, 0.7], r: [0.9, 0.2, 0.4] },
      ];
      const count = detailed ? nuggets.length : 4;
      for (let i = 0; i < count; i++) {
        const n = nuggets[i];
        addPart(g, geo.oreCrystal, mat.gold, n.p, [n.p[0] * 1.25, n.p[1] * 1.25, n.p[2] * 1.25], n.r, n.s, detailed);
      }
      if (detailed) {
        addPart(g, geo.quartzRim, mat.quartz, [0.18, 0.12, 0.445], [0.14, 0.1, 0.32], [0.2, 0.5, 0.1], [0.82, 0.62, 0.36], false);
        addPart(g, geo.quartzRim, mat.quartz, [-0.08, 0.445, 0.14], [-0.06, 0.32, 0.1], [0.6, 0.2, 0.4], [0.8, 0.36, 0.7], false);
      }
      break;
    }

    case 'stone_brick': {
      addPart(g, geo.mortarCore, mat.mortar, [0, -0.02, 0], [0, -0.1, 0]);
      addPart(g, geo.brickCap, mat.brickA, [0, 0.44, 0], [0, 0.55, 0]);
      const ys = [-0.31, -0.06, 0.19];
      const faces = [
        { ang: 0, nx: 0, nz: 1 },
        { ang: Math.PI / 2, nx: 1, nz: 0 },
        { ang: Math.PI, nx: 0, nz: -1 },
        { ang: -Math.PI / 2, nx: -1, nz: 0 },
      ];
      for (const f of faces) {
        for (let r = 0; r < ys.length; r++) {
          const y = ys[r];
          const offset = r % 2 === 0;
          const placeBrick = (along: number, isShort: boolean, alt: boolean) => {
            const px = f.nx * 0.47 + f.nz * along;
            const pz = f.nz * 0.47 - f.nx * along;
            addPart(
              g,
              isShort ? geo.brickShort : geo.brickLong,
              alt ? mat.brickB : mat.brickA,
              [px, y, pz],
              [f.nx * 0.52 + f.nz * along * 0.4, y * 0.6, f.nz * 0.52 - f.nx * along * 0.4],
              [0, f.ang, 0],
              undefined,
              detailed,
            );
          };
          if (offset) {
            placeBrick(-0.245, false, r === 2);
            placeBrick(0.245, false, r === 0);
          } else {
            placeBrick(-0.365, true, true);
            placeBrick(0, false, false);
            placeBrick(0.365, true, true);
          }
        }
      }
      break;
    }

    case 'glass': {
      const pane = addPart(g, geo.glassPane, mat.glass, [0, 0, 0], [0, 0.4, 0], undefined, undefined, false);
      pane.renderOrder = 2;
      const c = 0.468;
      const hBars: Array<[number, number, number, [number, number, number]]> = [
        [0, c, c, [0, 0, 0]],
        [0, c, -c, [0, 0, 0]],
        [0, -c, c, [0, 0, 0]],
        [0, -c, -c, [0, 0, 0]],
        [c, c, 0, [0, Math.PI / 2, 0]],
        [-c, c, 0, [0, Math.PI / 2, 0]],
        [c, -c, 0, [0, Math.PI / 2, 0]],
        [-c, -c, 0, [0, Math.PI / 2, 0]],
        [c, 0, c, [0, 0, Math.PI / 2]],
        [-c, 0, c, [0, 0, Math.PI / 2]],
        [c, 0, -c, [0, 0, Math.PI / 2]],
        [-c, 0, -c, [0, 0, Math.PI / 2]],
      ];
      for (const [bx, by, bz, rot] of hBars) {
        addPart(g, geo.frameBar, mat.bronze, [bx, by, bz], [bx * 1.12, by * 1.12, bz * 1.12], rot, undefined, false);
      }
      const core = addPart(g, geo.lanternCore, mat.lanternGlow, [0, 0, 0], [0, -0.42, 0], [0.25, 0.6, 0], undefined, false);
      core.renderOrder = 1;
      break;
    }

    case 'sand': {
      addPart(g, geo.cubeSingle, mat.sand, [0, 0, 0], [0, 0, 0]);
      if (detailed) {
        addPart(g, geo.pebble, mat.pebbleWarm, [0.24, 0.16, 0.49], [0.2, 0.16, 0.48], [0.2, 0.5, 0], [0.85, 0.55, 0.35], false);
        addPart(g, geo.pebble, mat.quartz, [-0.22, -0.2, 0.49], [-0.18, -0.2, 0.48], [0.4, 0.1, 0.3], [0.7, 0.48, 0.32], false);
        addPart(g, geo.pebble, mat.pebbleWarm, [0.49, -0.1, 0.18], [0.48, -0.1, 0.16], [0.3, 0.7, 0.1], [0.34, 0.52, 0.78], false);
      }
      break;
    }

    case 'snow': {
      addPart(g, geo.cubeTri, res.snowTriMats, [0, 0, 0], [0, -0.16, 0]);
      addPart(g, geo.turfRimCap, mat.snowTop, [0, 0.474, 0], [0, 0.46, 0], undefined, undefined, false);
      if (detailed) {
        addPart(g, geo.pebble, mat.snowTop, [-0.22, 0.5, 0.18], [-0.22, 0.68, 0.18], undefined, [1.2, 0.36, 1.0], false);
        addPart(g, geo.pebble, mat.snowTop, [0.2, 0.5, -0.14], [0.2, 0.66, -0.14], undefined, [1.0, 0.32, 0.9], false);
      }
      break;
    }

    case 'diamond_ore': {
      addPart(g, geo.cubeSingle, mat.basalt, [0, 0, 0], [0, -0.08, 0]);
      const gems: Array<{ p: [number, number, number]; s: [number, number, number]; r: [number, number, number] }> = [
        { p: [-0.2, 0.16, 0.468], s: [1.05, 0.88, 0.68], r: [0.3, 0.6, 0.2] },
        { p: [0.24, -0.14, 0.468], s: [0.92, 1.08, 0.65], r: [0.7, 0.2, 0.5] },
        { p: [0.468, 0.12, 0.1], s: [0.68, 1.0, 1.08], r: [0.2, 0.8, 0.4] },
        { p: [0.08, 0.468, -0.14], s: [1.05, 0.64, 0.92], r: [0.5, 0.4, 0.1] },
        { p: [-0.468, -0.08, 0.18], s: [0.66, 0.92, 0.98], r: [0.4, 0.3, 0.8] },
        { p: [-0.14, 0.1, -0.468], s: [0.95, 0.86, 0.68], r: [0.8, 0.1, 0.3] },
      ];
      const count = detailed ? gems.length : 4;
      for (let i = 0; i < count; i++) {
        const gm = gems[i];
        addPart(g, geo.oreCrystal, mat.diamond, gm.p, [gm.p[0] * 1.25, gm.p[1] * 1.25, gm.p[2] * 1.25], gm.r, gm.s, false);
      }
      break;
    }

    case 'crafting_table': {
      addPart(g, geo.cubeTri, res.craftingTriMats, [0, 0, 0], [0, -0.06, 0]);
      if (detailed) {
        addPart(g, geo.plankCore, mat.plankCore, [0, 0, 0], [0, 0.62, 0], undefined, [0.78, 0.78, 0.78], false);
      }
      break;
    }

    case 'furnace': {
      addPart(g, geo.cubeTri, res.furnaceTriMats, [0, 0, 0], [0, 0, 0]);
      // Sculpted stone firebox surround & glowing ember bed on front +Z face
      addPart(g, geo.furnaceFrame, mat.stoneLight, [0, -0.18, 0.482], [0, -0.18, 0.48], undefined, undefined, false);
      addPart(g, geo.furnaceCavity, mat.fireboxDark, [0, -0.18, 0.494], [0, -0.18, 0.54], undefined, undefined, false);
      addPart(g, geo.furnaceCoal, mat.emberGlow, [0, -0.25, 0.504], [0, -0.25, 0.62], undefined, undefined, false);
      addPart(g, geo.furnaceSlot, mat.fireboxDark, [0, 0.24, 0.492], [0, 0.24, 0.52], undefined, undefined, false);
      break;
    }

    case 'chest': {
      addPart(g, geo.chestBase, mat.chestWood, [0, -0.2, 0], [0, -0.28, 0]);
      addPart(g, geo.chestLid, mat.chestWood, [0, 0.26, 0], [0, 0.62, 0]);
      addPart(g, geo.chestBandH, mat.iron, [0, 0.08, 0], [0, 0.22, 0], undefined, undefined, false);
      addPart(g, geo.chestBandV, mat.iron, [-0.28, -0.02, 0], [-0.42, 0.04, 0], undefined, undefined, false);
      addPart(g, geo.chestBandV, mat.iron, [0.28, -0.02, 0], [0.42, 0.04, 0], undefined, undefined, false);
      addPart(g, geo.chestLatch, mat.gold, [0, 0.08, 0.475], [0, 0.22, 0.68], undefined, undefined, false);
      break;
    }

    case 'cobblestone': {
      addPart(g, geo.cubeSingle, mat.cobblestone, [0, 0, 0], [0, -0.05, 0]);
      if (detailed) {
        addPart(g, geo.pebble, mat.stoneLight, [-0.22, 0.18, 0.49], [-0.2, 0.2, 0.52], [0.2, 0.4, 0], [1.4, 0.9, 0.4], false);
        addPart(g, geo.pebble, mat.pebble, [0.24, -0.2, 0.49], [0.22, -0.22, 0.52], [0.5, 0.2, 0.3], [1.3, 0.85, 0.38], false);
        addPart(g, geo.pebble, mat.stoneLight, [0.49, 0.08, -0.14], [0.52, 0.08, -0.14], [0.1, 0.8, 0.2], [0.38, 0.88, 1.35], false);
        addPart(g, geo.pebble, mat.pebble, [-0.14, 0.49, 0.18], [-0.14, 0.52, 0.18], [0.3, 0.5, 0], [1.25, 0.36, 1.05], false);
      }
      break;
    }

    case 'coal_ore':
    case 'iron_ore':
    case 'emerald_ore': {
      const hostMat = id === 'emerald_ore' ? mat.basalt : mat.stone;
      const veinMat = id === 'coal_ore' ? mat.coal : id === 'iron_ore' ? mat.rawIron : mat.emerald;
      addPart(g, geo.cubeSingle, hostMat, [0, 0, 0], [0, -0.08, 0]);
      const veins: Array<{ p: [number, number, number]; s: [number, number, number]; r: [number, number, number] }> = [
        { p: [-0.2, 0.18, 0.468], s: [1.08, 0.86, 0.68], r: [0.35, 0.55, 0.2] },
        { p: [0.22, -0.16, 0.468], s: [0.95, 1.06, 0.66], r: [0.75, 0.15, 0.5] },
        { p: [0.468, 0.12, -0.12], s: [0.68, 1.0, 1.1], r: [0.2, 0.78, 0.42] },
        { p: [0.12, 0.468, 0.16], s: [1.06, 0.64, 0.92], r: [0.5, 0.35, 0.15] },
        { p: [-0.468, -0.1, 0.16], s: [0.66, 0.94, 1.0], r: [0.42, 0.3, 0.82] },
        { p: [-0.14, 0.08, -0.468], s: [0.96, 0.84, 0.68], r: [0.8, 0.12, 0.32] },
      ];
      const count = detailed ? veins.length : 4;
      for (let i = 0; i < count; i++) {
        const vn = veins[i];
        addPart(g, geo.oreCrystal, veinMat, vn.p, [vn.p[0] * 1.25, vn.p[1] * 1.25, vn.p[2] * 1.25], vn.r, vn.s, id !== 'emerald_ore' && detailed);
      }
      break;
    }

    case 'birch_log': {
      addPart(g, geo.cubeTri, res.birchTriMats, [0, 0, 0], [0, -0.06, 0]);
      if (detailed) {
        addPart(g, geo.woodCore, mat.birchEnd, [0, 0.02, 0], [0, 0.68, 0], undefined, undefined, false);
      }
      break;
    }

    case 'brick': {
      addPart(g, geo.mortarCore, mat.mortarLight, [0, -0.02, 0], [0, -0.1, 0]);
      addPart(g, geo.brickCap, mat.redBrickA, [0, 0.44, 0], [0, 0.55, 0]);
      const ys = [-0.31, -0.06, 0.19];
      const faces = [
        { ang: 0, nx: 0, nz: 1 },
        { ang: Math.PI / 2, nx: 1, nz: 0 },
        { ang: Math.PI, nx: 0, nz: -1 },
        { ang: -Math.PI / 2, nx: -1, nz: 0 },
      ];
      for (const f of faces) {
        for (let r = 0; r < ys.length; r++) {
          const y = ys[r];
          const offset = r % 2 === 0;
          const placeBrick = (along: number, isShort: boolean, alt: boolean) => {
            const px = f.nx * 0.47 + f.nz * along;
            const pz = f.nz * 0.47 - f.nx * along;
            addPart(
              g,
              isShort ? geo.brickShort : geo.brickLong,
              alt ? mat.redBrickB : mat.redBrickA,
              [px, y, pz],
              [f.nx * 0.52 + f.nz * along * 0.4, y * 0.6, f.nz * 0.52 - f.nx * along * 0.4],
              [0, f.ang, 0],
              undefined,
              detailed,
            );
          };
          if (offset) {
            placeBrick(-0.245, false, r === 2);
            placeBrick(0.245, false, r === 0);
          } else {
            placeBrick(-0.365, true, true);
            placeBrick(0, false, false);
            placeBrick(0.365, true, true);
          }
        }
      }
      break;
    }

    case 'bookshelf': {
      addPart(g, geo.cubeTri, res.bookshelfTriMats, [0, 0, 0], [0, -0.06, 0]);
      if (detailed) {
        addPart(g, geo.plankCore, mat.plankCore, [0, 0, 0], [0, 0.62, 0], undefined, [0.78, 0.78, 0.78], false);
      }
      break;
    }

    case 'pumpkin': {
      addPart(g, geo.cubeTri, res.pumpkinTriMats, [0, 0, 0], [0, -0.06, 0]);
      // Angled green vine stem on top +Y
      addPart(g, geo.pumpkinStem, mat.vineGreen, [0.02, 0.56, -0.02], [0.04, 0.92, -0.02], [0.16, 0.3, -0.22], undefined, detailed);
      // Glowing carved jack-o'-lantern face on front +Z (flattened 3-sided cones for crisp triangles)
      addPart(g, geo.pumpkinEye, mat.pumpkinGlow, [-0.2, 0.14, 0.495], [-0.24, 0.18, 0.78], [0, 0, 0.08], [1.15, 0.95, 0.24], false);
      addPart(g, geo.pumpkinEye, mat.pumpkinGlow, [0.2, 0.14, 0.495], [0.24, 0.18, 0.78], [0, 0, -0.08], [1.15, 0.95, 0.24], false);
      addPart(g, geo.pumpkinEye, mat.pumpkinGlow, [0, -0.02, 0.495], [0, 0.02, 0.82], [0, 0, 0], [0.58, 0.55, 0.24], false);
      addPart(g, geo.pumpkinMouth, mat.pumpkinGlow, [0, -0.23, 0.492], [0, -0.28, 0.82], undefined, undefined, false);
      addPart(g, geo.pumpkinTooth, mat.pumpkinSide, [-0.14, -0.19, 0.502], [-0.14, -0.16, 0.92], undefined, undefined, false);
      addPart(g, geo.pumpkinTooth, mat.pumpkinSide, [0.14, -0.27, 0.502], [0.14, -0.32, 0.92], undefined, undefined, false);
      break;
    }

    case 'tnt': {
      addPart(g, geo.cubeTri, res.tntTriMats, [0, 0, 0], [0, -0.06, 0]);
      addPart(g, geo.tntFuse, mat.fireboxDark, [0.02, 0.56, 0], [0.04, 0.92, 0], [0.2, 0, -0.26], undefined, false);
      addPart(g, geo.tntSpark, mat.tntSparkMat, [0.06, 0.64, 0.02], [0.08, 1.08, 0.02], undefined, undefined, false);
      break;
    }
  }

  return g;
}

export function applyExplodeAmount(group: THREE.Group, amount: number): void {
  for (const child of group.children) {
    const base = child.userData.basePos as THREE.Vector3 | undefined;
    const exp = child.userData.explodeVec as THREE.Vector3 | undefined;
    if (base && exp) {
      child.position.set(
        base.x + exp.x * amount,
        base.y + exp.y * amount,
        base.z + exp.z * amount,
      );
    }
    if (child instanceof THREE.Group && child.userData.explodeChildren) {
      applyExplodeAmount(child, amount);
    }
  }
}

export function attachWireframeOverlay(
  group: THREE.Group,
  wireMat: THREE.MeshBasicMaterial,
): THREE.Group {
  const overlay = new THREE.Group();
  const mirror = (src: THREE.Object3D, dst: THREE.Group) => {
    for (const child of src.children) {
      if (child instanceof THREE.Mesh) {
        const w = new THREE.Mesh(child.geometry, wireMat);
        w.position.copy(child.position);
        w.rotation.copy(child.rotation);
        w.scale.copy(child.scale).multiplyScalar(1.004);
        w.userData.source = child;
        dst.add(w);
      } else if (child instanceof THREE.Group) {
        const sub = new THREE.Group();
        sub.position.copy(child.position);
        sub.rotation.copy(child.rotation);
        sub.scale.copy(child.scale);
        sub.userData.source = child;
        mirror(child, sub);
        dst.add(sub);
      }
    }
  };
  mirror(group, overlay);
  overlay.visible = false;
  return overlay;
}

export function syncWireframeOverlay(overlay: THREE.Group): void {
  overlay.traverse((child) => {
    const src = child.userData.source as THREE.Object3D | undefined;
    if (src) {
      child.position.copy(src.position);
      child.rotation.copy(src.rotation);
      if (child instanceof THREE.Group && src.userData.animScale) {
        child.scale.copy(src.scale);
      }
    }
  });
}
