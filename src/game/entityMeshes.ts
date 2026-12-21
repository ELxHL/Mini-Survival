import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { AnimState, EntityId, NpcId, ToolId, ToolTier } from './catalog';
import type { BlockResources } from './blockMeshes';

export interface EntityResources {
  blockRes: BlockResources;
  mats: Record<string, THREE.Material>;
  geos: THREE.BufferGeometry[];
  geoCache: Map<string, THREE.BufferGeometry>;
  dispose: () => void;
}

interface CharacterRig {
  kind: NpcId;
  body: THREE.Group;
  torso?: THREE.Group;
  head?: THREE.Group;
  armL?: THREE.Group;
  armR?: THREE.Group;
  legL?: THREE.Group;
  legR?: THREE.Group;
  legFL?: THREE.Group;
  legFR?: THREE.Group;
  legBL?: THREE.Group;
  legBR?: THREE.Group;
  tail?: THREE.Group;
  earL?: THREE.Group;
  earR?: THREE.Group;
  slimeCore?: THREE.Object3D;
  abdomen?: THREE.Group;
}

interface TierMaterialSet {
  blade: THREE.Material;
  edge: THREE.Material;
  binding: THREE.Material;
}

function makePart(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  pos: [number, number, number],
  explode: [number, number, number] = [0, 0, 0],
  rot?: [number, number, number],
  scale?: [number, number, number],
  animRole?: string,
  castShadow = true,
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  if (scale) m.scale.set(scale[0], scale[1], scale[2]);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  m.userData.basePos = new THREE.Vector3(pos[0], pos[1], pos[2]);
  m.userData.explodeVec = new THREE.Vector3(explode[0], explode[1], explode[2]);
  if (animRole) m.userData.animRole = animRole;
  parent.add(m);
  return m;
}

function makePivot(
  parent: THREE.Object3D,
  pos: [number, number, number],
  explode: [number, number, number] = [0, 0, 0],
  explodeChildren = true,
): THREE.Group {
  const p = new THREE.Group();
  p.position.set(pos[0], pos[1], pos[2]);
  p.userData.basePos = new THREE.Vector3(pos[0], pos[1], pos[2]);
  p.userData.explodeVec = new THREE.Vector3(explode[0], explode[1], explode[2]);
  if (explodeChildren) p.userData.explodeChildren = true;
  parent.add(p);
  return p;
}

export function createEntityResources(
  blockRes: BlockResources,
  isCompactGpu: boolean,
  isTvFast = false,
): EntityResources {
  const geos: THREE.BufferGeometry[] = [];
  const rawMats: Record<string, THREE.Material> = {
    // Stylized human & character skins
    skin: new THREE.MeshStandardMaterial({ color: 0xf0c29e, roughness: 0.68, metalness: 0 }),
    skinWarm: new THREE.MeshStandardMaterial({ color: 0xe3ad86, roughness: 0.72, metalness: 0 }),
    skinBlush: new THREE.MeshStandardMaterial({ color: 0xe88a7d, roughness: 0.78, metalness: 0 }),
    skinDark: new THREE.MeshStandardMaterial({ color: 0x4f3d33, roughness: 0.8, metalness: 0 }),
    skinSnout: new THREE.MeshStandardMaterial({ color: 0x6b5447, roughness: 0.76, metalness: 0 }),
    mouthDark: new THREE.MeshStandardMaterial({ color: 0x4a2920, roughness: 0.82, metalness: 0 }),

    // Expressive eyes
    eye: new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.14, metalness: 0.08 }),
    eyeWhite: new THREE.MeshStandardMaterial({ color: 0xfaf8f2, roughness: 0.24, metalness: 0 }),
    eyeBlue: new THREE.MeshStandardMaterial({ color: 0x2d88bf, roughness: 0.2, metalness: 0.05 }),
    eyeGreen: new THREE.MeshStandardMaterial({ color: 0x3b8f56, roughness: 0.22, metalness: 0.05 }),
    eyeCatch: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    eyeAmberGlow: new THREE.MeshStandardMaterial({
      color: 0xffd15c,
      emissive: 0xff9a14,
      emissiveIntensity: 1.9,
      roughness: 0.2,
    }),
    eyeIceGlow: new THREE.MeshStandardMaterial({
      color: 0xc8f4ff,
      emissive: 0x6edbff,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    }),

    // Hair & fabrics (warm, clear, daylight-friendly palettes)
    hair: new THREE.MeshStandardMaterial({ color: 0x543420, roughness: 0.7, metalness: 0 }),
    hairLight: new THREE.MeshStandardMaterial({ color: 0x73492c, roughness: 0.66, metalness: 0 }),
    hairZombie: new THREE.MeshStandardMaterial({ color: 0x2c3c28, roughness: 0.86, metalness: 0 }),
    tunic: new THREE.MeshStandardMaterial({ color: 0x2b9bb5, roughness: 0.62, metalness: 0.04 }),
    tunicLight: new THREE.MeshStandardMaterial({ color: 0x42b6d1, roughness: 0.58, metalness: 0.04 }),
    tunicZombie: new THREE.MeshStandardMaterial({ color: 0x357d75, roughness: 0.82, metalness: 0 }),
    tunicTear: new THREE.MeshStandardMaterial({ color: 0x224f4b, roughness: 0.88, metalness: 0 }),
    scarfRed: new THREE.MeshStandardMaterial({ color: 0xe04a3c, roughness: 0.72, metalness: 0 }),
    pants: new THREE.MeshStandardMaterial({ color: 0x3e5880, roughness: 0.78, metalness: 0 }),
    pantsDark: new THREE.MeshStandardMaterial({ color: 0x374152, roughness: 0.82, metalness: 0 }),
    shirtCream: new THREE.MeshStandardMaterial({ color: 0xf7f1e4, roughness: 0.8, metalness: 0 }),
    robe: new THREE.MeshStandardMaterial({ color: 0x8d5a34, roughness: 0.8, metalness: 0 }),
    robeDark: new THREE.MeshStandardMaterial({ color: 0x633e24, roughness: 0.82, metalness: 0 }),
    robeApron: new THREE.MeshStandardMaterial({ color: 0xe8d9be, roughness: 0.82, metalness: 0 }),
    bedroll: new THREE.MeshStandardMaterial({ color: 0x629452, roughness: 0.8, metalness: 0 }),
    straw: new THREE.MeshStandardMaterial({ color: 0xf2d179, roughness: 0.78, metalness: 0 }),
    strawShade: new THREE.MeshStandardMaterial({ color: 0xdcb456, roughness: 0.82, metalness: 0 }),
    strawBand: new THREE.MeshStandardMaterial({ color: 0xc94234, roughness: 0.72, metalness: 0 }),
    leather: new THREE.MeshStandardMaterial({ color: 0x6b4024, roughness: 0.58, metalness: 0.04 }),
    leatherLight: new THREE.MeshStandardMaterial({ color: 0x945c36, roughness: 0.62, metalness: 0.03 }),
    bootSole: new THREE.MeshStandardMaterial({ color: 0x2e2016, roughness: 0.88, metalness: 0 }),
    rope: new THREE.MeshStandardMaterial({ color: 0xccb07c, roughness: 0.88, metalness: 0 }),

    // Animals
    wool: new THREE.MeshStandardMaterial({ color: 0xfcfaf4, roughness: 0.9, metalness: 0 }),
    woolShade: new THREE.MeshStandardMaterial({ color: 0xece6da, roughness: 0.92, metalness: 0 }),
    hoof: new THREE.MeshStandardMaterial({ color: 0x3b2f26, roughness: 0.8, metalness: 0.05 }),
    pigPink: new THREE.MeshStandardMaterial({ color: 0xf8b0be, roughness: 0.68, metalness: 0 }),
    pigBelly: new THREE.MeshStandardMaterial({ color: 0xfcd0d8, roughness: 0.72, metalness: 0 }),
    pigSnout: new THREE.MeshStandardMaterial({ color: 0xeb8d9f, roughness: 0.6, metalness: 0 }),
    pigHoof: new THREE.MeshStandardMaterial({ color: 0xb85f72, roughness: 0.76, metalness: 0 }),
    earPink: new THREE.MeshStandardMaterial({ color: 0xe895a4, roughness: 0.76, metalness: 0 }),
    cowCream: new THREE.MeshStandardMaterial({ color: 0xf8f3ea, roughness: 0.8, metalness: 0 }),
    cowSpot: new THREE.MeshStandardMaterial({ color: 0x573b29, roughness: 0.82, metalness: 0 }),
    cowMuzzle: new THREE.MeshStandardMaterial({ color: 0xf0bfb5, roughness: 0.7, metalness: 0 }),
    horn: new THREE.MeshStandardMaterial({ color: 0xe8dcc2, roughness: 0.48, metalness: 0.04 }),

    // Monsters
    zombieSkin: new THREE.MeshStandardMaterial({ color: 0x6ea858, roughness: 0.74, metalness: 0 }),
    zombieShade: new THREE.MeshStandardMaterial({ color: 0x518040, roughness: 0.8, metalness: 0 }),
    bone: new THREE.MeshStandardMaterial({ color: 0xe6dfd1, roughness: 0.58, metalness: 0.02 }),
    boneShade: new THREE.MeshStandardMaterial({ color: 0xc9c0ae, roughness: 0.66, metalness: 0.02 }),
    socketDark: new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.96, metalness: 0 }),
    bowWood: new THREE.MeshStandardMaterial({ color: 0x7d4c27, roughness: 0.66, metalness: 0 }),
    bowString: new THREE.MeshStandardMaterial({ color: 0xebe4d4, roughness: 0.7, metalness: 0 }),
    feather: new THREE.MeshStandardMaterial({ color: 0xd94b3d, roughness: 0.78, metalness: 0 }),

    slimeOuter: new THREE.MeshPhysicalMaterial({
      color: 0x52d650,
      roughness: 0.12,
      metalness: 0.02,
      clearcoat: isCompactGpu ? 0.35 : 0.95,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.74,
      depthWrite: false,
    }),
    slimeCore: new THREE.MeshStandardMaterial({
      color: 0x2d9c32,
      emissive: 0x26822c,
      emissiveIntensity: 0.42,
      roughness: 0.32,
    }),
    slimeBubble: new THREE.MeshStandardMaterial({
      color: 0xb9ffad,
      emissive: 0x6ce868,
      emissiveIntensity: 0.35,
      roughness: 0.15,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),

    // v0.2 creatures
    spiderBody: new THREE.MeshStandardMaterial({ color: 0x2a222b, roughness: 0.56, metalness: 0.14 }),
    spiderLeg: new THREE.MeshStandardMaterial({ color: 0x3b313d, roughness: 0.68, metalness: 0.08 }),
    eyeRedGlow: new THREE.MeshStandardMaterial({
      color: 0xff4a54,
      emissive: 0xff1f2d,
      emissiveIntensity: 2.1,
      roughness: 0.18,
    }),
    creeperGreen: new THREE.MeshStandardMaterial({ color: 0x4fb345, roughness: 0.76, metalness: 0.02 }),
    creeperDark: new THREE.MeshStandardMaterial({ color: 0x2f7d2a, roughness: 0.82, metalness: 0.02 }),
    wraithCloak: new THREE.MeshStandardMaterial({
      color: 0x203047,
      roughness: 0.88,
      metalness: 0.08,
      transparent: true,
      opacity: 0.86,
    }),
    wraithMist: new THREE.MeshStandardMaterial({
      color: 0x3c6991,
      emissive: 0x1d4d73,
      emissiveIntensity: 0.4,
      roughness: 0.6,
      transparent: true,
      opacity: 0.66,
    }),
    wraithEyeGlow: new THREE.MeshStandardMaterial({
      color: 0x9ef0ff,
      emissive: 0x4ad8ff,
      emissiveIntensity: 2.3,
      roughness: 0.12,
    }),
    golemStone: new THREE.MeshStandardMaterial({ color: 0x6f7572, roughness: 0.86, metalness: 0.08 }),
    golemMoss: new THREE.MeshStandardMaterial({ color: 0x527d4a, roughness: 0.9, metalness: 0.02 }),
    golemCore: new THREE.MeshStandardMaterial({
      color: 0x63ffcb,
      emissive: 0x24d694,
      emissiveIntensity: 1.9,
      roughness: 0.2,
    }),
    wolfFur: new THREE.MeshStandardMaterial({ color: 0xadb5bd, roughness: 0.84, metalness: 0 }),
    wolfShade: new THREE.MeshStandardMaterial({ color: 0x6c757d, roughness: 0.86, metalness: 0 }),
    wolfBelly: new THREE.MeshStandardMaterial({ color: 0xe9ecef, roughness: 0.86, metalness: 0 }),
    wolfCollar: new THREE.MeshStandardMaterial({ color: 0xc94234, roughness: 0.65, metalness: 0.05 }),

    // Metals & tool tier materials
    woodHandle: new THREE.MeshStandardMaterial({ color: 0x8a5832, roughness: 0.66, metalness: 0 }),
    woodBlade: new THREE.MeshStandardMaterial({ color: 0xb8814a, roughness: 0.64, metalness: 0 }),
    woodEdge: new THREE.MeshStandardMaterial({ color: 0xd9a871, roughness: 0.54, metalness: 0 }),
    stoneBlade: new THREE.MeshStandardMaterial({ color: 0x7d848b, roughness: 0.74, metalness: 0.08 }),
    stoneEdge: new THREE.MeshStandardMaterial({ color: 0xb5bcc4, roughness: 0.48, metalness: 0.14 }),
    steel: new THREE.MeshPhysicalMaterial({
      color: 0xcbd3dc,
      roughness: 0.2,
      metalness: 0.92,
      clearcoat: isCompactGpu ? 0.15 : 0.35,
      envMapIntensity: 1.65,
    }),
    steelEdge: new THREE.MeshPhysicalMaterial({
      color: 0xf2f6fa,
      roughness: 0.12,
      metalness: 0.96,
      envMapIntensity: 1.9,
    }),
    goldEdge: new THREE.MeshPhysicalMaterial({
      color: 0xffe896,
      roughness: 0.1,
      metalness: 0.98,
      envMapIntensity: 1.95,
      emissive: 0x8a5c00,
      emissiveIntensity: 0.22,
    }),
    diamondEdge: new THREE.MeshPhysicalMaterial({
      color: 0xb8fbff,
      roughness: 0.08,
      metalness: 0.3,
      clearcoat: isCompactGpu ? 0.3 : 1.0,
      envMapIntensity: 2.0,
      emissive: 0x2ec8db,
      emissiveIntensity: 0.58,
    }),
    diamondCollar: new THREE.MeshStandardMaterial({
      color: 0x1b6878,
      roughness: 0.28,
      metalness: 0.82,
      envMapIntensity: 1.4,
    }),

    // Items
    charcoal: new THREE.MeshStandardMaterial({ color: 0x26201e, roughness: 0.92 }),
    flameOuter: new THREE.MeshStandardMaterial({
      color: 0xff8a24,
      emissive: 0xff6200,
      emissiveIntensity: 1.85,
      roughness: 0.25,
    }),
    flameInner: new THREE.MeshStandardMaterial({
      color: 0xfff0a3,
      emissive: 0xffd152,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    }),
    appleRed: new THREE.MeshPhysicalMaterial({
      color: 0xd9342b,
      roughness: 0.2,
      metalness: 0.02,
      clearcoat: isCompactGpu ? 0.4 : 0.95,
      clearcoatRoughness: 0.1,
    }),
    potionLiquid: new THREE.MeshStandardMaterial({
      color: 0xb80f38,
      emissive: 0x8a0626,
      emissiveIntensity: 0.65,
      roughness: 0.16,
    }),
    cork: new THREE.MeshStandardMaterial({ color: 0xb08254, roughness: 0.88 }),
    ivory: new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.52 }),
    needleRed: new THREE.MeshStandardMaterial({ color: 0xd62d26, roughness: 0.32, metalness: 0.25 }),
    breadCrust: new THREE.MeshStandardMaterial({ color: 0xc98236, roughness: 0.72 }),
    breadScore: new THREE.MeshStandardMaterial({ color: 0xf0d5a4, roughness: 0.88 }),
  };

  // Smart TV high-quality optimization: keep full MeshStandardMaterial PBR, simplify only dual-lobe clearcoat
  const mats: Record<string, THREE.Material> = {};
  if (isTvFast) {
    for (const [key, m] of Object.entries(rawMats)) {
      if (m instanceof THREE.MeshPhysicalMaterial) {
        const sp: THREE.MeshStandardMaterialParameters = {
          color: m.color.getHex(),
          roughness: m.roughness,
          metalness: m.metalness,
          envMapIntensity: m.envMapIntensity,
        };
        if (m.transparent) sp.transparent = true;
        if (m.opacity < 1) sp.opacity = m.opacity;
        if (!m.depthWrite) sp.depthWrite = false;
        if (m.emissiveIntensity > 0) {
          sp.emissive = m.emissive.getHex();
          sp.emissiveIntensity = m.emissiveIntensity;
        }
        mats[key] = new THREE.MeshStandardMaterial(sp);
        m.dispose();
      } else {
        mats[key] = m;
      }
    }
  } else {
    Object.assign(mats, rawMats);
  }

  const geoCache = new Map<string, THREE.BufferGeometry>();

  return {
    blockRes,
    mats,
    geos,
    geoCache,
    dispose: () => {
      for (const g of geos) g.dispose();
      geoCache.clear();
      for (const m of Object.values(mats)) m.dispose();
    },
  };
}

function cached<T extends THREE.BufferGeometry>(
  res: EntityResources,
  key: string,
  factory: () => T,
): T {
  const hit = res.geoCache.get(key) as T | undefined;
  if (hit) return hit;
  const g = factory();
  res.geos.push(g);
  res.geoCache.set(key, g);
  return g;
}

function getTierMaterials(tier: ToolTier, res: EntityResources): TierMaterialSet {
  const { mats, blockRes } = res;
  const bm = blockRes.materials;
  switch (tier) {
    case 'wood':
      return { blade: mats.woodBlade, edge: mats.woodEdge, binding: mats.leather };
    case 'stone':
      return { blade: mats.stoneBlade, edge: mats.stoneEdge, binding: mats.rope };
    case 'iron':
      return { blade: mats.steel, edge: mats.steelEdge, binding: bm.iron };
    case 'gold':
      return { blade: bm.gold, edge: mats.goldEdge, binding: bm.bronze };
    case 'diamond':
      return { blade: bm.diamond, edge: mats.diamondEdge, binding: mats.diamondCollar };
  }
}

/**
 * Returns a readable showcase pose timestamp (seconds) for on-demand / software-WebGL rendering
 * so switching animation states visibly demonstrates walk stride or action pose immediately.
 */
export function getShowcasePoseTime(animState: AnimState): number {
  if (animState === 'walk') return 0.72;
  if (animState === 'action') return 0.56;
  return 0.25;
}

/**
 * Builds a clean, expressive, smooth-beveled 3D character (with hierarchical joint rig),
 * sculpted 5-tier tool, or survival item.
 * - Characters stand with feet/hooves/base flush at y = 0.
 * - Tools and items sit poised cleanly above y = 0.05 in a hero presentation angle.
 */
export function createEntityGroup(
  id: EntityId,
  res: EntityResources,
  toolTier: ToolTier = 'diamond',
): THREE.Group {
  const g = new THREE.Group();
  g.userData.explodeChildren = true;
  const { mats, blockRes } = res;
  const bm = blockRes.materials;

  const box = (w: number, h: number, d: number, r = 0.03) =>
    cached(res, `b:${w}:${h}:${d}:${r}`, () => new RoundedBoxGeometry(w, h, d, 2, r));
  const cyl = (rt: number, rb: number, h: number, segs = 12) =>
    cached(res, `c:${rt}:${rb}:${h}:${segs}`, () => new THREE.CylinderGeometry(rt, rb, h, segs));
  const sph = (r: number, w = 12, h = 10) =>
    cached(res, `s:${r}:${w}:${h}`, () => new THREE.SphereGeometry(r, w, h));
  const cone = (r: number, h: number, segs = 8) =>
    cached(res, `co:${r}:${h}:${segs}`, () => new THREE.ConeGeometry(r, h, segs));
  const torus = (r: number, tube: number, rs = 8, ts = 16) =>
    cached(res, `to:${r}:${tube}:${rs}:${ts}`, () => new THREE.TorusGeometry(r, tube, rs, ts));

  // Helper: adds a lively stylized eye with sclera, optional iris, dark pupil & bright specular catchlight
  const addStylizedEye = (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    irisMat: THREE.Material | null,
    scale = 1,
    inward = 0,
  ) => {
    const s = scale;
    makePart(parent, box(0.088 * s, 0.078 * s, 0.022 * s, 0.014 * s), mats.eyeWhite, [x, y, z], [0, 0, 0], undefined, undefined, undefined, false);
    if (irisMat) {
      makePart(parent, box(0.056 * s, 0.064 * s, 0.02 * s, 0.012 * s), irisMat, [x + inward * 0.008 * s, y - 0.002 * s, z + 0.007 * s], [0, 0, 0], undefined, undefined, undefined, false);
      makePart(parent, sph(0.021 * s, 8, 6), mats.eye, [x + inward * 0.01 * s, y - 0.002 * s, z + 0.014 * s], [0, 0, 0], undefined, [1, 1.12, 0.55], undefined, false);
    } else {
      makePart(parent, sph(0.03 * s, 8, 6), mats.eye, [x + inward * 0.008 * s, y - 0.002 * s, z + 0.009 * s], [0, 0, 0], undefined, [1, 1.08, 0.6], undefined, false);
    }
    makePart(parent, sph(0.012 * s, 6, 5), mats.eyeCatch, [x - 0.014 * s, y + 0.017 * s, z + 0.022 * s], [0, 0, 0], undefined, [1, 1, 0.55], undefined, false);
  };

  switch (id) {
    // =========================================================================
    // 1. PLAYER — Hero Adventurer
    // =========================================================================
    case 'player': {
      const body = makePivot(g, [0, 0.46, 0], [0, 0, 0]);
      const torso = makePivot(body, [0, 0, 0], [0, 0.05, 0]);

      // Tunic, V-neck shirt collar, belt, golden buckle & red scarf
      makePart(torso, box(0.42, 0.44, 0.24, 0.055), mats.tunic, [0, 0.22, 0], [0, 0, 0]);
      makePart(torso, box(0.18, 0.11, 0.04, 0.015), mats.shirtCream, [0, 0.38, 0.11], [0, 0.05, 0.18], undefined, undefined, undefined, false);
      makePart(torso, box(0.44, 0.075, 0.265, 0.022), mats.leather, [0, 0.065, 0], [0, -0.04, 0.16]);
      makePart(torso, box(0.105, 0.09, 0.045, 0.016), bm.gold, [0, 0.065, 0.132], [0, -0.04, 0.32]);
      // Diagonal chest strap
      makePart(torso, box(0.055, 0.42, 0.26, 0.015), mats.leather, [0.02, 0.24, 0], [0, 0.02, 0.2], [0, 0, -0.58]);
      // Warm crimson-amber collar scarf + trailing tail
      makePart(torso, box(0.39, 0.09, 0.29, 0.04), mats.scarfRed, [0, 0.43, 0.005], [0, 0.2, 0.08]);
      makePart(torso, box(0.11, 0.2, 0.045, 0.018), mats.scarfRed, [0.11, 0.31, -0.13], [0.16, 0.08, -0.26], [0.22, 0, -0.14], undefined, undefined, false);

      // Leather adventure backpack + rolled olive bedroll
      const pack = makePivot(torso, [0, 0.23, -0.19], [0, 0.08, -0.45], false);
      makePart(pack, box(0.32, 0.33, 0.16, 0.045), mats.leather, [0, 0, 0]);
      makePart(pack, box(0.33, 0.11, 0.175, 0.035), mats.leatherLight, [0, 0.09, -0.005]);
      makePart(pack, box(0.075, 0.07, 0.03, 0.01), bm.gold, [0, 0.035, -0.088], [0, 0, 0], undefined, undefined, undefined, false);
      makePart(pack, cyl(0.068, 0.068, 0.34, 10), mats.bedroll, [0, 0.19, 0], [0, 0, 0], [0, 0, Math.PI / 2]);
      makePart(pack, cyl(0.074, 0.074, 0.035, 10), mats.leather, [-0.1, 0.19, 0], [0, 0, 0], [0, 0, Math.PI / 2], undefined, undefined, false);
      makePart(pack, cyl(0.074, 0.074, 0.035, 10), mats.leather, [0.1, 0.19, 0], [0, 0, 0], [0, 0, Math.PI / 2], undefined, undefined, false);

      // Articulated Legs (hip pivot at y=0.46 -> soles at y=0)
      const makeHeroLeg = (side: -1 | 1) => {
        const leg = makePivot(body, [side * 0.105, 0, 0], [side * 0.2, -0.22, 0], false);
        makePart(leg, box(0.165, 0.27, 0.185, 0.042), mats.pants, [0, -0.135, 0]);
        makePart(leg, box(0.182, 0.06, 0.2, 0.022), mats.leatherLight, [0, -0.275, 0.005]);
        makePart(leg, box(0.175, 0.14, 0.22, 0.038), mats.leather, [0, -0.355, 0.018]);
        makePart(leg, box(0.18, 0.04, 0.23, 0.015), mats.bootSole, [0, -0.44, 0.02]);
        return leg;
      };
      const legL = makeHeroLeg(-1);
      const legR = makeHeroLeg(1);

      // Articulated Arms (shoulder pivot inside torso)
      const makeHeroArm = (side: -1 | 1) => {
        const arm = makePivot(torso, [side * 0.285, 0.39, 0], [side * 0.42, 0.08, 0], false);
        makePart(arm, sph(0.088, 10, 8), mats.tunicLight, [0, 0, 0]);
        makePart(arm, box(0.16, 0.16, 0.175, 0.042), mats.tunicLight, [side * 0.005, -0.075, 0]);
        makePart(arm, box(0.17, 0.048, 0.182, 0.018), mats.shirtCream, [side * 0.005, -0.15, 0], [0, 0, 0], undefined, undefined, undefined, false);
        makePart(arm, box(0.132, 0.13, 0.142, 0.036), mats.skin, [side * 0.005, -0.225, 0]);
        makePart(arm, box(0.152, 0.1, 0.16, 0.03), mats.leather, [side * 0.005, -0.31, 0]);
        makePart(arm, box(0.132, 0.09, 0.138, 0.036), mats.skin, [side * 0.005, -0.375, 0]);
        return arm;
      };
      const armL = makeHeroArm(-1);
      const armR = makeHeroArm(1);

      // Sleek miniature adventure blade gripped in right hand
      const handSword = new THREE.Group();
      handSword.position.set(0.01, -0.38, 0.06);
      handSword.rotation.set(Math.PI * 0.42, 0.35, -0.08);
      makePart(handSword, cyl(0.022, 0.024, 0.14, 8), mats.leather, [0, -0.04, 0], [0, 0, 0], undefined, undefined, undefined, false);
      makePart(handSword, sph(0.038, 8, 6), bm.gold, [0, -0.115, 0], [0, 0, 0], undefined, undefined, undefined, false);
      makePart(handSword, box(0.2, 0.046, 0.058, 0.015), bm.gold, [0, 0.04, 0], [0, 0, 0], undefined, undefined, undefined, false);
      makePart(handSword, box(0.088, 0.36, 0.032, 0.012), mats.steel, [0, 0.24, 0]);
      makePart(handSword, box(0.028, 0.34, 0.038, 0.008), mats.steelEdge, [0, 0.24, 0], [0, 0, 0], undefined, undefined, undefined, false);
      makePart(handSword, cone(0.062, 0.13, 4), mats.steelEdge, [0, 0.472, 0], [0, 0, 0], undefined, [0.72, 1, 0.28], undefined, false);
      armR.add(handSword);

      // Expressive Head + Layered Chestnut Hair
      const head = makePivot(torso, [0, 0.47, 0], [0, 0.46, 0], false);
      makePart(head, box(0.38, 0.36, 0.36, 0.08), mats.skin, [0, 0.175, 0]);
      // Subtle ears, nose, rosy cheeks & friendly smile
      makePart(head, box(0.05, 0.095, 0.06, 0.02), mats.skinWarm, [-0.195, 0.165, -0.01], [0, 0, 0], undefined, undefined, undefined, false);
      makePart(head, box(0.05, 0.095, 0.06, 0.02), mats.skinWarm, [0.195, 0.165, -0.01], [0, 0, 0], undefined, undefined, undefined, false);
      makePart(head, box(0.048, 0.042, 0.035, 0.015), mats.skinWarm, [0, 0.135, 0.184], [0, 0, 0], undefined, undefined, undefined, false);
      makePart(head, sph(0.026, 8, 6), mats.skinBlush, [-0.12, 0.125, 0.172], [0, 0, 0], undefined, [1.2, 0.72, 0.4], undefined, false);
      makePart(head, sph(0.026, 8, 6), mats.skinBlush, [0.12, 0.125, 0.172], [0, 0, 0], undefined, [1.2, 0.72, 0.4], undefined, false);
      makePart(head, box(0.082, 0.02, 0.018, 0.008), mats.mouthDark, [0, 0.088, 0.176], [0, 0, 0], undefined, undefined, undefined, false);
      // Eyes & sculpted eyebrows
      addStylizedEye(head, -0.086, 0.178, 0.176, mats.eyeBlue, 1.0, 1);
      addStylizedEye(head, 0.086, 0.178, 0.176, mats.eyeBlue, 1.0, -1);
      makePart(head, box(0.092, 0.026, 0.024, 0.01), mats.hair, [-0.088, 0.238, 0.178], [0, 0, 0], [0, 0, 0.08], undefined, undefined, false);
      makePart(head, box(0.092, 0.026, 0.024, 0.01), mats.hair, [0.088, 0.238, 0.178], [0, 0, 0], [0, 0, -0.08], undefined, undefined, false);
      // Layered hair cap, back, sideburns & dynamic swept front tufts
      makePart(head, box(0.425, 0.14, 0.415, 0.06), mats.hair, [0, 0.315, -0.01]);
      makePart(head, box(0.42, 0.24, 0.17, 0.05), mats.hair, [0, 0.2, -0.135]);
      makePart(head, box(0.07, 0.14, 0.14, 0.025), mats.hair, [-0.18, 0.245, -0.01], [0, 0, 0], undefined, undefined, undefined, false);
      makePart(head, box(0.07, 0.14, 0.14, 0.025), mats.hair, [0.18, 0.245, -0.01], [0, 0, 0], undefined, undefined, undefined, false);
      makePart(head, box(0.18, 0.095, 0.09, 0.032), mats.hairLight, [-0.07, 0.32, 0.175], [0, 0, 0], [0.18, 0, 0.22]);
      makePart(head, box(0.15, 0.085, 0.085, 0.03), mats.hair, [0.095, 0.32, 0.17], [0, 0, 0], [0.15, 0, -0.2]);
      makePart(head, box(0.14, 0.08, 0.16, 0.032), mats.hairLight, [-0.02, 0.39, 0.04], [0, 0, 0], [-0.18, 0.2, 0.12]);

      g.userData.rig = { kind: 'player', body, torso, head, armL, armR, legL, legR } satisfies CharacterRig;
      break;
    }

    // =========================================================================
    // 2. VILLAGER — Friendly Stylized Farmer
    // =========================================================================
    case 'villager': {
      const body = makePivot(g, [0, 0.4, 0], [0, 0, 0]);
      const torso = makePivot(body, [0, 0, 0], [0, 0.04, 0]);

      // Layered cream shirt + warm brown farmer vest + flared cream apron + satchel
      makePart(torso, box(0.42, 0.46, 0.26, 0.06), mats.shirtCream, [0, 0.23, 0]);
      makePart(torso, box(0.45, 0.41, 0.28, 0.055), mats.robe, [0, 0.21, -0.01]);
      makePart(torso, box(0.28, 0.44, 0.05, 0.02), mats.robeApron, [0, 0.19, 0.122], [0, 0, 0.24]);
      makePart(torso, box(0.16, 0.095, 0.032, 0.014), mats.strawShade, [0, 0.058, 0.145], [0, 0, 0.28], undefined, undefined, undefined, false);
      makePart(torso, box(0.465, 0.068, 0.33, 0.022), mats.leather, [0, 0.15, 0], [0, -0.02, 0.16]);
      makePart(torso, box(0.095, 0.08, 0.04, 0.014), bm.bronze, [0, 0.15, 0.166], [0, -0.02, 0.26]);
      makePart(torso, box(0.14, 0.19, 0.17, 0.038), mats.leatherLight, [-0.26, 0.07, 0.04], [-0.46, 0.04, 0.1], [0, 0, 0.1]);

      // Articulated Legs (pivot y=0.40 -> soles y=0)
      const makeVilLeg = (side: -1 | 1) => {
        const leg = makePivot(body, [side * 0.105, 0, 0], [side * 0.18, -0.2, 0], false);
        makePart(leg, box(0.17, 0.23, 0.19, 0.042), mats.robeDark, [0, -0.115, 0]);
        makePart(leg, box(0.175, 0.13, 0.215, 0.038), mats.leather, [0, -0.295, 0.015]);
        makePart(leg, box(0.18, 0.04, 0.225, 0.015), mats.bootSole, [0, -0.38, 0.018]);
        return leg;
      };
      const legL = makeVilLeg(-1);
      const legR = makeVilLeg(1);

      // Articulated Arms (cream linen sleeves + brown cuffs + warm hands)
      const makeVilArm = (side: -1 | 1) => {
        const arm = makePivot(torso, [side * 0.295, 0.39, 0], [side * 0.42, 0.06, 0], false);
        makePart(arm, sph(0.088, 10, 8), mats.shirtCream, [0, 0, 0]);
        makePart(arm, box(0.155, 0.22, 0.165, 0.042), mats.shirtCream, [side * 0.005, -0.1, 0]);
        makePart(arm, box(0.165, 0.055, 0.175, 0.02), mats.robe, [side * 0.005, -0.22, 0]);
        makePart(arm, box(0.135, 0.125, 0.14, 0.04), mats.skin, [side * 0.005, -0.31, 0]);
        return arm;
      };
      const armL = makeVilArm(-1);
      const armR = makeVilArm(1);

      // Friendly Head + Wide-Brim Woven Straw Hat (moves cleanly with head)
      const head = makePivot(torso, [0, 0.48, 0], [0, 0.44, 0]);
      makePart(head, box(0.38, 0.37, 0.37, 0.085), mats.skin, [0, 0.18, 0]);
      makePart(head, box(0.05, 0.09, 0.055, 0.02), mats.skinWarm, [-0.195, 0.17, -0.01], [0, 0, 0], undefined, undefined, undefined, false);
      makePart(head, box(0.05, 0.09, 0.055, 0.02), mats.skinWarm, [0.195, 0.17, -0.01], [0, 0, 0], undefined, undefined, undefined, false);
      // Warm soft rounded nose, rosy cheeks, separate friendly eyebrows & smile
      makePart(head, box(0.078, 0.095, 0.075, 0.032), mats.skinWarm, [0, 0.135, 0.2], [0, 0, 0], undefined, undefined, undefined, false);
      makePart(head, sph(0.03, 8, 6), mats.skinBlush, [-0.12, 0.125, 0.178], [0, 0, 0], undefined, [1.2, 0.72, 0.4], undefined, false);
      makePart(head, sph(0.03, 8, 6), mats.skinBlush, [0.12, 0.125, 0.178], [0, 0, 0], undefined, [1.2, 0.72, 0.4], undefined, false);
      makePart(head, box(0.078, 0.02, 0.018, 0.008), mats.mouthDark, [0, 0.072, 0.18], [0, 0, 0], undefined, undefined, undefined, false);
      addStylizedEye(head, -0.088, 0.19, 0.18, mats.eyeGreen, 1.0, 1);
      addStylizedEye(head, 0.088, 0.19, 0.18, mats.eyeGreen, 1.0, -1);
      makePart(head, box(0.09, 0.026, 0.024, 0.01), mats.hairLight, [-0.09, 0.252, 0.182], [0, 0, 0], [0, 0, 0.12], undefined, undefined, false);
      makePart(head, box(0.09, 0.026, 0.024, 0.01), mats.hairLight, [0.09, 0.252, 0.182], [0, 0, 0], [0, 0, -0.12], undefined, undefined, false);
      // Wide-brim straw hat with terracotta ribbon & tilted jaunty angle
      const hat = makePivot(head, [0, 0.34, -0.01], [0, 0.42, 0], false);
      hat.rotation.x = -0.08;
      makePart(hat, cyl(0.42, 0.47, 0.044, 20), mats.straw, [0, 0, 0]);
      makePart(hat, cyl(0.28, 0.31, 0.02, 18), mats.strawShade, [0, 0.02, 0], [0, 0, 0], undefined, undefined, undefined, false);
      makePart(hat, cyl(0.205, 0.265, 0.17, 18), mats.straw, [0, 0.105, 0]);
      makePart(hat, cyl(0.255, 0.27, 0.048, 18), mats.strawBand, [0, 0.052, 0]);
      makePart(hat, box(0.075, 0.06, 0.05, 0.02), mats.strawBand, [0.255, 0.052, 0.03], [0, 0, 0], undefined, undefined, undefined, false);

      g.userData.rig = { kind: 'villager', body, torso, head, armL, armR, legL, legR } satisfies CharacterRig;
      break;
    }

    // =========================================================================
    // 3. SHEEP — Fluffy Multi-Puff Fleece Sheep
    // =========================================================================
    case 'sheep': {
      const body = makePivot(g, [0, 0.34, 0], [0, 0, 0]);
      const torso = makePivot(body, [0, 0, 0], [0, 0.08, 0]);

      // Plump rounded core fleece + layered cloud puffs
      makePart(torso, box(0.56, 0.44, 0.74, 0.16), mats.wool, [0, 0.24, 0]);
      const puffs: Array<[number, number, number, number, boolean?]> = [
        [0, 0.43, 0.04, 0.24],
        [0, 0.4, -0.22, 0.21, true],
        [0, 0.28, 0.3, 0.22],
        [-0.23, 0.25, 0.14, 0.2, true],
        [0.23, 0.25, 0.14, 0.2],
        [-0.22, 0.24, -0.16, 0.2],
        [0.22, 0.24, -0.16, 0.2, true],
        [0, 0.24, -0.34, 0.19, true],
      ];
      for (const [px, py, pz, r, shade] of puffs) {
        makePart(torso, sph(r, 12, 10), shade ? mats.woolShade : mats.wool, [px, py, pz], [px * 0.5, (py - 0.2) * 0.6, pz * 0.5]);
      }

      // Fluffy wagging bobtail
      const tail = makePivot(torso, [0, 0.24, -0.45], [0, 0.1, -0.48], false);
      makePart(tail, sph(0.115, 10, 8), mats.wool, [0, -0.02, -0.05]);

      // 4 jointed legs with wool ankle-cuffs & hooves flush at y=0
      const makeSheepLeg = (x: number, z: number) => {
        const leg = makePivot(body, [x, 0.02, z], [x * 1.1, -0.2, z * 0.7], false);
        makePart(leg, sph(0.095, 8, 6), mats.woolShade, [0, -0.02, 0]);
        makePart(leg, box(0.13, 0.23, 0.13, 0.04), mats.skinDark, [0, -0.175, 0]);
        makePart(leg, box(0.138, 0.08, 0.145, 0.03), mats.hoof, [0, -0.32, 0.008]);
        return leg;
      };
      const legFL = makeSheepLeg(-0.17, 0.23);
      const legFR = makeSheepLeg(0.17, 0.23);
      const legBL = makeSheepLeg(-0.17, -0.23);
      const legBR = makeSheepLeg(0.17, -0.23);

      // Cute dark-cocoa head + wool crown + articulated pink-lined floppy ears
      const head = makePivot(torso, [0, 0.3, 0.4], [0, 0.22, 0.48], false);
      makePart(head, box(0.32, 0.3, 0.35, 0.095), mats.skinDark, [0, -0.01, 0.12]);
      makePart(head, box(0.19, 0.11, 0.09, 0.042), mats.skinSnout, [0, -0.075, 0.28], [0, 0, 0], undefined, undefined, undefined, false);
      makePart(head, box(0.052, 0.028, 0.02, 0.01), mats.hoof, [0, -0.06, 0.325], [0, 0, 0], undefined, undefined, undefined, false);
      // Top fleece puff tuft
      makePart(head, sph(0.13, 10, 8), mats.wool, [0, 0.145, 0.09]);
      makePart(head, sph(0.105, 8, 6), mats.wool, [-0.095, 0.125, 0.08]);
      makePart(head, sph(0.105, 8, 6), mats.wool, [0.095, 0.125, 0.08]);
      // Expressive eyes
      addStylizedEye(head, -0.088, 0.015, 0.288, null, 0.92, 0);
      addStylizedEye(head, 0.088, 0.015, 0.288, null, 0.92, 0);
      // Articulated floppy ears
      const earL = makePivot(head, [-0.155, 0.05, 0.08], [-0.18, 0, 0], false);
      makePart(earL, box(0.12, 0.15, 0.055, 0.026), mats.skinDark, [-0.05, -0.045, 0], [0, 0, 0], [0, 0.18, 0.45]);
      makePart(earL, box(0.072, 0.095, 0.02, 0.012), mats.earPink, [-0.048, -0.045, 0.024], [0, 0, 0], [0, 0.18, 0.45], undefined, undefined, false);
      const earR = makePivot(head, [0.155, 0.05, 0.08], [0.18, 0, 0], false);
      makePart(earR, box(0.12, 0.15, 0.055, 0.026), mats.skinDark, [0.05, -0.045, 0], [0, 0, 0], [0, -0.18, -0.45]);
      makePart(earR, box(0.072, 0.095, 0.02, 0.012), mats.earPink, [0.048, -0.045, 0.024], [0, 0, 0], [0, -0.18, -0.45], undefined, undefined, false);

      g.userData.rig = { kind: 'sheep', body, torso, head, legFL, legFR, legBL, legBR, tail, earL, earR } satisfies CharacterRig;
      break;
    }

    // =========================================================================
    // 4. PIG — Plump Cozy Peach-Pink Pig
    // =========================================================================
    case 'pig': {
      const body = makePivot(g, [0, 0.28, 0], [0, 0, 0]);
      const torso = makePivot(body, [0, 0, 0], [0, 0.08, 0]);

      makePart(torso, box(0.56, 0.44, 0.78, 0.165), mats.pigPink, [0, 0.22, 0]);
      makePart(torso, box(0.44, 0.12, 0.64, 0.055), mats.pigBelly, [0, 0.045, 0], [0, -0.08, 0]);

      // Cute curly tail
      const tail = makePivot(torso, [0, 0.26, -0.39], [0, 0.1, -0.45], false);
      makePart(tail, torus(0.055, 0.022, 6, 12), mats.pigSnout, [0, 0, -0.04], [0, 0, 0], [0, Math.PI * 0.35, 0]);

      // 4 jointed trotting legs flush at y=0
      const makePigLeg = (x: number, z: number) => {
        const leg = makePivot(body, [x, 0.02, z], [x * 1.1, -0.18, z * 0.7], false);
        makePart(leg, box(0.145, 0.21, 0.145, 0.045), mats.pigPink, [0, -0.125, 0]);
        makePart(leg, box(0.15, 0.075, 0.155, 0.03), mats.pigHoof, [0, -0.262, 0.008]);
        return leg;
      };
      const legFL = makePigLeg(-0.17, 0.24);
      const legFR = makePigLeg(0.17, 0.24);
      const legBL = makePigLeg(-0.17, -0.24);
      const legBR = makePigLeg(0.17, -0.24);

      // Plump head + iconic beveled snout + nostrils + floppy angled ears
      const head = makePivot(torso, [0, 0.25, 0.36], [0, 0.18, 0.48], false);
      makePart(head, box(0.38, 0.35, 0.38, 0.115), mats.pigPink, [0, 0, 0.14]);
      makePart(head, box(0.21, 0.135, 0.11, 0.05), mats.pigSnout, [0, -0.055, 0.335]);
      makePart(head, sph(0.022, 6, 5), mats.mouthDark, [-0.048, -0.055, 0.388], [0, 0, 0], undefined, [0.85, 1.25, 0.5], undefined, false);
      makePart(head, sph(0.022, 6, 5), mats.mouthDark, [0.048, -0.055, 0.388], [0, 0, 0], undefined, [0.85, 1.25, 0.5], undefined, false);
      makePart(head, sph(0.03, 8, 6), mats.skinBlush, [-0.14, -0.04, 0.305], [0, 0, 0], undefined, [1.15, 0.75, 0.45], undefined, false);
      makePart(head, sph(0.03, 8, 6), mats.skinBlush, [0.14, -0.04, 0.305], [0, 0, 0], undefined, [1.15, 0.75, 0.45], undefined, false);
      addStylizedEye(head, -0.105, 0.042, 0.322, null, 0.92, 0);
      addStylizedEye(head, 0.105, 0.042, 0.322, null, 0.92, 0);

      const earL = makePivot(head, [-0.145, 0.135, 0.1], [-0.16, 0.12, 0], false);
      makePart(earL, box(0.115, 0.12, 0.05, 0.025), mats.pigPink, [-0.03, 0.02, 0.02], [0, 0, 0], [0.55, 0.2, 0.5]);
      makePart(earL, box(0.068, 0.072, 0.02, 0.012), mats.pigSnout, [-0.03, 0.018, 0.042], [0, 0, 0], [0.55, 0.2, 0.5], undefined, undefined, false);
      const earR = makePivot(head, [0.145, 0.135, 0.1], [0.16, 0.12, 0], false);
      makePart(earR, box(0.115, 0.12, 0.05, 0.025), mats.pigPink, [0.03, 0.02, 0.02], [0, 0, 0], [0.55, -0.2, -0.5]);
      makePart(earR, box(0.068, 0.072, 0.02, 0.012), mats.pigSnout, [0.03, 0.018, 0.042], [0, 0, 0], [0.55, -0.2, -0.5], undefined, undefined, false);

      g.userData.rig = { kind: 'pig', body, torso, head, legFL, legFR, legBL, legBR, tail, earL, earR } satisfies CharacterRig;
      break;
    }

    // =========================================================================
    // 5. COW — Charming Spotted Dairy Cow
    // =========================================================================
    case 'cow': {
      const body = makePivot(g, [0, 0.38, 0], [0, 0, 0]);
      const torso = makePivot(body, [0, 0, 0], [0, 0.08, 0]);

      makePart(torso, box(0.58, 0.46, 0.88, 0.14), mats.cowCream, [0, 0.24, 0]);
      // Organic espresso-brown dairy patches flush on flanks & back
      makePart(torso, box(0.06, 0.24, 0.32, 0.028), mats.cowSpot, [0.275, 0.28, 0.08], [0.3, 0.05, 0]);
      makePart(torso, box(0.06, 0.18, 0.22, 0.028), mats.cowSpot, [-0.275, 0.3, -0.18], [-0.3, 0.05, 0]);
      makePart(torso, box(0.06, 0.16, 0.18, 0.026), mats.cowSpot, [-0.275, 0.18, 0.22], [-0.3, 0, 0]);
      makePart(torso, box(0.32, 0.055, 0.28, 0.025), mats.cowSpot, [0.08, 0.455, -0.06], [0, 0.25, 0]);
      makePart(torso, box(0.24, 0.05, 0.2, 0.022), mats.cowSpot, [-0.1, 0.455, 0.26], [0, 0.25, 0]);
      // Pink udder underneath
      makePart(torso, box(0.24, 0.1, 0.22, 0.045), mats.pigBelly, [0, 0.015, -0.18], [0, -0.18, 0]);
      // Leather collar + golden brass cowbell
      makePart(torso, box(0.46, 0.065, 0.08, 0.025), mats.scarfRed, [0, 0.25, 0.42]);
      makePart(torso, cone(0.055, 0.09, 6), bm.gold, [0, 0.16, 0.46], [0, -0.1, 0.3]);

      // Swinging tufted tail
      const tail = makePivot(torso, [0, 0.36, -0.44], [0, 0.1, -0.48], false);
      makePart(tail, cyl(0.024, 0.02, 0.26, 7), mats.cowCream, [0, -0.13, -0.02], [0, 0, 0], [0.16, 0, 0]);
      makePart(tail, sph(0.052, 8, 6), mats.cowSpot, [0, -0.27, -0.045], [0, 0, 0], undefined, [0.85, 1.3, 0.85]);

      // 4 jointed legs with hooves flush at y=0
      const makeCowLeg = (x: number, z: number, spotted: boolean) => {
        const leg = makePivot(body, [x, 0.02, z], [x * 1.1, -0.2, z * 0.7], false);
        makePart(leg, box(0.145, 0.28, 0.145, 0.04), spotted ? mats.cowSpot : mats.cowCream, [0, -0.16, 0]);
        makePart(leg, box(0.152, 0.09, 0.158, 0.03), mats.hoof, [0, -0.355, 0.008]);
        return leg;
      };
      const legFL = makeCowLeg(-0.18, 0.29, false);
      const legFR = makeCowLeg(0.18, 0.29, true);
      const legBL = makeCowLeg(-0.18, -0.29, true);
      const legBR = makeCowLeg(0.18, -0.29, false);

      // Head + eye patch + wide pink muzzle + curved ivory horns + floppy ears
      const head = makePivot(torso, [0, 0.34, 0.42], [0, 0.22, 0.5], false);
      makePart(head, box(0.36, 0.34, 0.39, 0.095), mats.cowCream, [0, 0.02, 0.15]);
      makePart(head, box(0.16, 0.18, 0.04, 0.018), mats.cowSpot, [-0.09, 0.06, 0.335], [0, 0, 0], undefined, undefined, undefined, false);
      makePart(head, box(0.3, 0.155, 0.15, 0.065), mats.cowMuzzle, [0, -0.075, 0.33]);
      makePart(head, sph(0.024, 6, 5), mats.mouthDark, [-0.068, -0.068, 0.402], [0, 0, 0], undefined, [0.9, 1.2, 0.5], undefined, false);
      makePart(head, sph(0.024, 6, 5), mats.mouthDark, [0.068, -0.068, 0.402], [0, 0, 0], undefined, [0.9, 1.2, 0.5], undefined, false);
      addStylizedEye(head, -0.095, 0.055, 0.348, null, 0.9, 0);
      addStylizedEye(head, 0.095, 0.055, 0.348, null, 0.9, 0);
      // Curved pale ivory horns
      makePart(head, cone(0.038, 0.15, 8), mats.horn, [-0.155, 0.21, 0.11], [-0.1, 0.15, 0], [0.18, 0, 0.52]);
      makePart(head, cone(0.038, 0.15, 8), mats.horn, [0.155, 0.21, 0.11], [0.1, 0.15, 0], [0.18, 0, -0.52]);
      // Floppy ears
      const earL = makePivot(head, [-0.185, 0.08, 0.09], [-0.16, 0, 0], false);
      makePart(earL, box(0.14, 0.1, 0.05, 0.022), mats.cowSpot, [-0.055, -0.02, 0], [0, 0, 0], [0, 0.15, 0.35]);
      makePart(earL, box(0.085, 0.06, 0.02, 0.01), mats.cowMuzzle, [-0.055, -0.02, 0.022], [0, 0, 0], [0, 0.15, 0.35], undefined, undefined, false);
      const earR = makePivot(head, [0.185, 0.08, 0.09], [0.16, 0, 0], false);
      makePart(earR, box(0.14, 0.1, 0.05, 0.022), mats.cowCream, [0.055, -0.02, 0], [0, 0, 0], [0, -0.15, -0.35]);
      makePart(earR, box(0.085, 0.06, 0.02, 0.01), mats.cowMuzzle, [0.055, -0.02, 0.022], [0, 0, 0], [0, -0.15, -0.35], undefined, undefined, false);

      g.userData.rig = { kind: 'cow', body, torso, head, legFL, legFR, legBL, legBR, tail, earL, earR } satisfies CharacterRig;
      break;
    }

    // =========================================================================
    // 6. ZOMBIE — Stylized Moss-Green Shambling Zombie
    // =========================================================================
    case 'zombie': {
      const body = makePivot(g, [0, 0.46, 0], [0, 0, 0]);
      const torso = makePivot(body, [0, 0, 0], [0, 0.05, 0]);

      // Tattered teal tunic + exposed moss-green patches + rope belt
      makePart(torso, box(0.42, 0.44, 0.24, 0.05), mats.tunicZombie, [0, 0.22, 0]);
      makePart(torso, box(0.16, 0.14, 0.035, 0.012), mats.tunicTear, [-0.1, 0.18, 0.112], [0, 0, 0.18], [0, 0, 0.18], undefined, undefined, false);
      makePart(torso, box(0.12, 0.09, 0.035, 0.012), mats.zombieSkin, [0.1, 0.29, 0.112], [0, 0, 0.2], [0, 0, -0.14], undefined, undefined, false);
      makePart(torso, box(0.435, 0.065, 0.258, 0.02), mats.rope, [0, 0.055, 0], [0, -0.04, 0.16]);

      // Worn jeans legs flush at y=0
      const makeZomLeg = (side: -1 | 1) => {
        const leg = makePivot(body, [side * 0.105, 0, 0], [side * 0.2, -0.22, 0], false);
        makePart(leg, box(0.162, 0.3, 0.18, 0.04), mats.pantsDark, [0, -0.15, 0]);
        makePart(leg, box(0.172, 0.12, 0.21, 0.035), mats.bootSole, [0, -0.36, 0.015]);
        makePart(leg, box(0.175, 0.04, 0.22, 0.015), mats.hoof, [0, -0.44, 0.018]);
        return leg;
      };
      const legL = makeZomLeg(-1);
      const legR = makeZomLeg(1);

      // Outstretched zombie arms
      const makeZomArm = (side: -1 | 1) => {
        const arm = makePivot(torso, [side * 0.285, 0.39, 0], [side * 0.44, 0.08, 0.2], false);
        makePart(arm, sph(0.085, 10, 8), mats.tunicZombie, [0, 0, 0]);
        makePart(arm, box(0.155, 0.16, 0.17, 0.04), mats.tunicZombie, [side * 0.005, -0.075, 0]);
        makePart(arm, box(0.138, 0.22, 0.145, 0.036), mats.zombieSkin, [side * 0.005, -0.25, 0]);
        makePart(arm, box(0.135, 0.095, 0.145, 0.035), mats.zombieShade, [side * 0.005, -0.385, 0.01]);
        return arm;
      };
      const armL = makeZomArm(-1);
      const armR = makeZomArm(1);

      // Moss-green head + sunken sockets + glowing amber eyes + toothy grimace
      const head = makePivot(torso, [0, 0.47, 0], [0, 0.46, 0], false);
      makePart(head, box(0.38, 0.36, 0.36, 0.075), mats.zombieSkin, [0, 0.175, 0]);
      makePart(head, box(0.045, 0.08, 0.05, 0.018), mats.zombieShade, [-0.195, 0.16, -0.01], [0, 0, 0], undefined, undefined, undefined, false);
      makePart(head, box(0.045, 0.08, 0.05, 0.018), mats.zombieShade, [0.195, 0.16, -0.01], [0, 0, 0], undefined, undefined, undefined, false);
      // Sunken eye sockets + glowing amber eyes
      makePart(head, box(0.105, 0.082, 0.03, 0.018), mats.socketDark, [-0.088, 0.18, 0.176], [0, 0, 0], undefined, undefined, undefined, false);
      makePart(head, box(0.105, 0.082, 0.03, 0.018), mats.socketDark, [0.088, 0.18, 0.176], [0, 0, 0], undefined, undefined, undefined, false);
      makePart(head, sph(0.025, 8, 6), mats.eyeAmberGlow, [-0.086, 0.182, 0.192], [0, 0, 0], undefined, undefined, undefined, false);
      makePart(head, sph(0.025, 8, 6), mats.eyeAmberGlow, [0.086, 0.182, 0.192], [0, 0, 0], undefined, undefined, undefined, false);
      // Furrowed brows & grimace mouth with tiny teeth
      makePart(head, box(0.11, 0.032, 0.03, 0.01), mats.zombieShade, [-0.088, 0.236, 0.18], [0, 0, 0], [0, 0, -0.2], undefined, undefined, false);
      makePart(head, box(0.11, 0.032, 0.03, 0.01), mats.zombieShade, [0.088, 0.236, 0.18], [0, 0, 0], [0, 0, 0.2], undefined, undefined, false);
      makePart(head, box(0.14, 0.048, 0.024, 0.012), mats.socketDark, [0.005, 0.088, 0.176], [0, 0, 0], [0, 0, 0.06], undefined, undefined, false);
      makePart(head, box(0.028, 0.024, 0.026, 0.006), mats.bone, [-0.03, 0.098, 0.182], [0, 0, 0], undefined, undefined, undefined, false);
      makePart(head, box(0.026, 0.024, 0.026, 0.006), mats.bone, [0.035, 0.078, 0.182], [0, 0, 0], undefined, undefined, undefined, false);
      // Scruffy tousled dark hair patch
      makePart(head, box(0.405, 0.085, 0.385, 0.045), mats.hairZombie, [0, 0.332, -0.015]);
      makePart(head, box(0.14, 0.07, 0.1, 0.026), mats.hairZombie, [-0.1, 0.36, 0.1], [0, 0, 0], [0.2, 0, 0.25]);
      makePart(head, box(0.12, 0.06, 0.085, 0.024), mats.hairZombie, [0.09, 0.34, 0.15], [0, 0, 0], [0.16, 0, -0.22]);

      g.userData.rig = { kind: 'zombie', body, torso, head, armL, armR, legL, legR } satisfies CharacterRig;
      break;
    }

    // =========================================================================
    // 7. SKELETON — Sleek Ivory-Bone Archer
    // =========================================================================
    case 'skeleton': {
      const body = makePivot(g, [0, 0.48, 0], [0, 0, 0]);
      const torso = makePivot(body, [0, 0, 0], [0, 0.05, 0]);

      // Pelvis, spine, 3 sculpted ribs & collarbone
      makePart(torso, box(0.32, 0.1, 0.18, 0.04), mats.bone, [0, 0.04, 0]);
      makePart(torso, cyl(0.042, 0.045, 0.42, 8), mats.boneShade, [0, 0.26, -0.02]);
      makePart(torso, box(0.44, 0.07, 0.11, 0.03), mats.bone, [0, 0.43, 0]);
      // Subtle dark inner rib hollow + 3 ivory ribcage hoops
      makePart(torso, box(0.24, 0.24, 0.12, 0.04), mats.socketDark, [0, 0.27, 0.005], [0, 0, 0], undefined, undefined, undefined, false);
      for (const ry of [0.18, 0.27, 0.355]) {
        const w = ry === 0.18 ? 0.29 : 0.34;
        makePart(torso, box(w, 0.048, 0.195, 0.022), mats.bone, [0, ry, 0.015], [0, (ry - 0.27) * 0.4, 0.18]);
      }
      makePart(torso, box(0.068, 0.21, 0.045, 0.018), mats.bone, [0, 0.28, 0.1], [0, 0, 0.26]);

      // Leather arrow quiver on back with feathered fletchings
      const quiver = makePivot(torso, [0.06, 0.28, -0.17], [0.14, 0.1, -0.42], false);
      quiver.rotation.set(0.12, 0, -0.35);
      makePart(quiver, cyl(0.075, 0.056, 0.38, 10), mats.leather, [0, 0, 0]);
      makePart(quiver, cyl(0.082, 0.082, 0.05, 10), mats.leatherLight, [0, 0.18, 0]);
      for (const [ax, az] of [[-0.025, 0.01], [0.025, 0.01], [0, -0.025]]) {
        makePart(quiver, cyl(0.009, 0.009, 0.12, 5), mats.woodHandle, [ax, 0.23, az], [0, 0, 0], undefined, undefined, undefined, false);
        makePart(quiver, box(0.036, 0.055, 0.012, 0.004), mats.feather, [ax, 0.29, az], [0, 0, 0], undefined, undefined, undefined, false);
      }

      // Slender ivory bone legs flush at y=0
      const makeSkelLeg = (side: -1 | 1) => {
        const leg = makePivot(body, [side * 0.095, 0, 0], [side * 0.2, -0.22, 0], false);
        makePart(leg, sph(0.055, 8, 6), mats.boneShade, [0, -0.02, 0]);
        makePart(leg, cyl(0.042, 0.038, 0.2, 8), mats.bone, [0, -0.13, 0]);
        makePart(leg, sph(0.05, 8, 6), mats.boneShade, [0, -0.24, 0.008]);
        makePart(leg, cyl(0.036, 0.034, 0.19, 8), mats.bone, [0, -0.345, 0]);
        makePart(leg, box(0.11, 0.055, 0.175, 0.022), mats.bone, [0, -0.452, 0.03]);
        return leg;
      };
      const legL = makeSkelLeg(-1);
      const legR = makeSkelLeg(1);

      // Slender ivory bone arms
      const makeSkelArm = (side: -1 | 1) => {
        const arm = makePivot(torso, [side * 0.255, 0.42, 0], [side * 0.42, 0.08, 0], false);
        makePart(arm, sph(0.058, 8, 6), mats.boneShade, [0, 0, 0]);
        makePart(arm, cyl(0.036, 0.032, 0.18, 8), mats.bone, [side * 0.01, -0.1, 0]);
        makePart(arm, sph(0.044, 8, 6), mats.boneShade, [side * 0.01, -0.2, 0]);
        makePart(arm, cyl(0.032, 0.028, 0.18, 8), mats.bone, [side * 0.01, -0.3, 0]);
        makePart(arm, box(0.08, 0.075, 0.08, 0.025), mats.bone, [side * 0.01, -0.4, 0]);
        return arm;
      };
      const armL = makeSkelArm(-1);
      const armR = makeSkelArm(1);

      // Curved wooden archer bow held in left hand
      const bow = new THREE.Group();
      bow.position.set(-0.02, -0.39, 0.04);
      bow.rotation.set(Math.PI * 0.5, 0, 0);
      makePart(bow, cyl(0.024, 0.024, 0.2, 7), mats.leather, [0, 0, 0], [0, 0, 0], undefined, undefined, undefined, false);
      makePart(bow, cyl(0.022, 0.016, 0.28, 7), mats.bowWood, [0, 0.2, -0.07], [0, 0, 0], [-0.52, 0, 0]);
      makePart(bow, cyl(0.016, 0.022, 0.28, 7), mats.bowWood, [0, -0.2, -0.07], [0, 0, 0], [0.52, 0, 0]);
      makePart(bow, cyl(0.006, 0.006, 0.62, 5), mats.bowString, [0, 0, -0.14], [0, 0, 0], undefined, undefined, undefined, false);
      armL.add(bow);

      // Crisp ivory skull + deep hollow sockets + faint ice-pale glints + jaw
      const head = makePivot(torso, [0, 0.49, 0], [0, 0.46, 0], false);
      makePart(head, box(0.37, 0.31, 0.36, 0.09), mats.bone, [0, 0.21, 0]);
      makePart(head, box(0.26, 0.12, 0.23, 0.042), mats.boneShade, [0, 0.06, 0.04]);
      makePart(head, box(0.11, 0.095, 0.036, 0.022), mats.socketDark, [-0.088, 0.2, 0.172], [0, 0, 0], undefined, undefined, undefined, false);
      makePart(head, box(0.11, 0.095, 0.036, 0.022), mats.socketDark, [0.088, 0.2, 0.172], [0, 0, 0], undefined, undefined, undefined, false);
      makePart(head, sph(0.018, 6, 5), mats.eyeIceGlow, [-0.086, 0.202, 0.19], [0, 0, 0], undefined, undefined, undefined, false);
      makePart(head, sph(0.018, 6, 5), mats.eyeIceGlow, [0.086, 0.202, 0.19], [0, 0, 0], undefined, undefined, undefined, false);
      // Nasal cavity & sculpted teeth
      makePart(head, cone(0.028, 0.055, 3), mats.socketDark, [0, 0.13, 0.18], [0, 0, 0], undefined, [1, 1, 0.3], undefined, false);
      for (const tx of [-0.06, -0.02, 0.02, 0.06]) {
        makePart(head, box(0.016, 0.065, 0.022, 0.005), mats.socketDark, [tx, 0.065, 0.152], [0, 0, 0], undefined, undefined, undefined, false);
      }

      g.userData.rig = { kind: 'skeleton', body, torso, head, armL, armR, legL, legR } satisfies CharacterRig;
      break;
    }

    // =========================================================================
    // 8. SLIME — Juicy Translucent Gelatin Cube with Floating Bubbles
    // =========================================================================
    case 'slime': {
      const body = makePivot(g, [0, 0, 0], [0, 0, 0]);
      body.userData.animScale = true;

      const core = makePart(body, box(0.42, 0.36, 0.42, 0.11), mats.slimeCore, [0, 0.33, 0], [0, -0.1, 0], undefined, undefined, undefined, false);
      core.renderOrder = 1;

      const bubbles: Array<[number, number, number, number]> = [
        [-0.2, 0.5, -0.14, 0.055],
        [0.22, 0.46, 0.12, 0.048],
        [-0.18, 0.2, 0.18, 0.042],
        [0.16, 0.22, -0.2, 0.052],
        [0.02, 0.56, 0.08, 0.036],
      ];
      for (const [bx, by, bz, r] of bubbles) {
        const b = makePart(body, sph(r, 8, 6), mats.slimeBubble, [bx, by, bz], [bx * 1.1, by * 0.4, bz * 1.1], undefined, undefined, undefined, false);
        b.renderOrder = 2;
      }

      const outer = makePart(body, box(0.76, 0.7, 0.76, 0.175), mats.slimeOuter, [0, 0.35, 0], [0, 0.3, 0], undefined, undefined, undefined, false);
      outer.renderOrder = 3;

      // Expressive glossy eyes with catchlights + cute mouth
      for (const sx of [-0.155, 0.155]) {
        const em = makePart(body, sph(0.068, 10, 8), mats.eye, [sx, 0.42, 0.335], [sx * 0.8, 0.24, 0.5], undefined, [0.95, 1.05, 0.58], undefined, false);
        em.renderOrder = 4;
        const ec = makePart(body, sph(0.022, 6, 5), mats.eyeCatch, [sx - 0.018, 0.442, 0.372], [sx * 0.8, 0.26, 0.54], undefined, [1, 1, 0.5], undefined, false);
        ec.renderOrder = 5;
      }
      const mouth = makePart(body, box(0.11, 0.052, 0.04, 0.022), mats.eye, [0, 0.265, 0.34], [0, 0.1, 0.48], undefined, undefined, undefined, false);
      mouth.renderOrder = 4;

      g.userData.rig = { kind: 'slime', body, slimeCore: core } satisfies CharacterRig;
      break;
    }

    // =========================================================================
    // 9. SPIDER — Articulated 8-Legged Cave Hunter with Fangs & Bulbous Abdomen
    // =========================================================================
    case 'spider': {
      const body = makePivot(g, [0, 0, 0], [0, 0, 0]);
      // Armored cephalothorax + slight neck waist
      makePart(body, box(0.42, 0.24, 0.36, 0.08), mats.spiderBody, [0, 0.35, 0.17], [0, 0.06, 0.12]);
      makePart(body, box(0.36, 0.09, 0.26, 0.04), mats.spiderLeg, [0, 0.455, 0.15], [0, 0.14, 0.1], undefined, undefined, undefined, false);
      // Curved venomous fangs / pedipalps
      for (const s of [-1, 1] as const) {
        makePart(body, cone(0.036, 0.14, 5), mats.spiderLeg, [s * 0.11, 0.28, 0.39], [s * 0.08, 0.02, 0.3], [1.95, 0, -s * 0.25], undefined, undefined, false);
        makePart(body, cone(0.02, 0.07, 4), mats.boneShade, [s * 0.09, 0.24, 0.435], [s * 0.08, 0, 0.34], [2.45, 0, -s * 0.32], undefined, undefined, false);
      }

      // Bulbous breathing abdomen with subtle dark-crimson chevron markings
      const abdomen = makePivot(body, [0, 0.38, -0.06], [0, 0.14, -0.2], false);
      makePart(abdomen, sph(0.31, 12, 10), mats.spiderBody, [0, 0.02, -0.32], [0, 0.12, -0.22], undefined, [1.14, 0.86, 1.3]);
      makePart(abdomen, box(0.18, 0.06, 0.22, 0.02), mats.eyeRedGlow, [0, 0.255, -0.28], [0, 0.24, -0.2], undefined, undefined, undefined, false);
      makePart(abdomen, box(0.12, 0.05, 0.16, 0.02), mats.eyeRedGlow, [0, 0.235, -0.48], [0, 0.22, -0.36], undefined, undefined, undefined, false);

      // Glowing crimson 6-eye cluster with dark socket rings
      for (const [ex, ey, ez, er] of [
        [-0.11, 0.385, 0.345, 0.044], [0.11, 0.385, 0.345, 0.044],
        [-0.038, 0.355, 0.358, 0.028], [0.038, 0.355, 0.358, 0.028],
        [-0.175, 0.34, 0.315, 0.026], [0.175, 0.34, 0.315, 0.026],
      ] as Array<[number, number, number, number]>) {
        makePart(body, sph(er * 1.18, 6, 5), mats.socketDark, [ex, ey, ez - 0.012], [ex, 0.08, 0.28], undefined, undefined, undefined, false);
        makePart(body, sph(er, 7, 6), mats.eyeRedGlow, [ex, ey, ez], [ex, 0.08, 0.3], undefined, undefined, undefined, false);
      }

      // 8 sculpted jointed legs (upper femur -> knee sphere -> tapered tibia touching floor)
      const makeLegPair = (side: -1 | 1, zOffs: number[], splay: number): THREE.Group => {
        const lg = makePivot(body, [side * 0.19, 0.34, zOffs.reduce((a, b) => a + b, 0) / zOffs.length], [side * 0.24, -0.05, 0], false);
        for (const zOff of zOffs) {
          const rz = zOff - lg.position.z;
          const legTiltY = (zOff - 0.05) * 0.55;
          // Femur rising upward and outward
          makePart(lg, cyl(0.032, 0.042, 0.38, 6), mats.spiderLeg, [side * 0.16, 0.12, rz + legTiltY * 0.08], [0, 0, 0], [0, -side * legTiltY, -side * 0.92]);
          // Knee joint bulb
          makePart(lg, sph(0.042, 6, 5), mats.spiderBody, [side * 0.31, 0.22, rz + legTiltY * 0.16], [0, 0, 0], undefined, undefined, undefined, false);
          // Tapered tibia reaching down firmly to y=0
          makePart(lg, cyl(0.036, 0.018, 0.56 * splay, 6), mats.spiderBody, [side * 0.45, -0.06, rz + legTiltY * 0.24], [0, 0, 0], [0, -side * legTiltY, side * 0.46]);
        }
        return lg;
      };
      const legFL = makeLegPair(-1, [0.24, 0.08], 1.05);
      const legFR = makeLegPair(1, [0.24, 0.08], 1.05);
      const legBL = makeLegPair(-1, [-0.08, -0.24], 1.08);
      const legBR = makeLegPair(1, [-0.08, -0.24], 1.08);
      g.userData.rig = { kind: 'spider', body, abdomen, legFL, legFR, legBL, legBR } satisfies CharacterRig;
      break;
    }

    // =========================================================================
    // 10. CREEPER — Moss-Mottled Silent Stalker with Recessed Iconic Face
    // =========================================================================
    case 'creeper': {
      const body = makePivot(g, [0, 0, 0], [0, 0, 0]);
      const torso = makePivot(body, [0, 0.72, 0], [0, 0.08, 0]);
      makePart(torso, box(0.45, 0.76, 0.29, 0.045), mats.creeperGreen, [0, 0.02, 0], [0, 0, 0]);
      // Organic mottled leaf-camo patches on torso & sides
      makePart(torso, box(0.2, 0.22, 0.305, 0.022), mats.creeperDark, [-0.1, 0.16, 0], [0, 0, 0], undefined, undefined, undefined, false);
      makePart(torso, box(0.18, 0.16, 0.305, 0.02), mats.creeperDark, [0.11, -0.14, 0], [0, 0, 0], undefined, undefined, undefined, false);
      makePart(torso, box(0.465, 0.12, 0.14, 0.02), mats.creeperDark, [0, -0.02, -0.04], [0, 0, 0], undefined, undefined, undefined, false);
      // Dark neck recess seam separating head & torso
      makePart(torso, box(0.32, 0.07, 0.24, 0.02), mats.creeperDark, [0, 0.4, 0], [0, 0.14, 0], undefined, undefined, undefined, false);

      const head = makePivot(torso, [0, 0.65, 0], [0, 0.28, 0]);
      makePart(head, box(0.51, 0.51, 0.51, 0.06), mats.creeperGreen, [0, 0, 0], [0, 0, 0]);
      // Camo crown patch
      makePart(head, box(0.22, 0.08, 0.24, 0.02), mats.creeperDark, [0.12, 0.23, -0.1], [0, 0.16, 0], undefined, undefined, undefined, false);
      makePart(head, box(0.18, 0.07, 0.22, 0.02), mats.creeperDark, [-0.13, 0.235, 0.1], [0, 0.16, 0], undefined, undefined, undefined, false);
      // Iconic sad Creeper face with crisp deep bevel
      makePart(head, box(0.125, 0.125, 0.042, 0.012), mats.socketDark, [-0.12, 0.075, 0.246], [0, 0, 0.1], undefined, undefined, undefined, false);
      makePart(head, box(0.125, 0.125, 0.042, 0.012), mats.socketDark, [0.12, 0.075, 0.246], [0, 0, 0.1], undefined, undefined, undefined, false);
      makePart(head, box(0.115, 0.14, 0.042, 0.012), mats.socketDark, [0, -0.04, 0.246], [0, 0, 0.1], undefined, undefined, undefined, false);
      makePart(head, box(0.065, 0.16, 0.042, 0.01), mats.socketDark, [-0.088, -0.115, 0.246], [0, 0, 0.1], undefined, undefined, undefined, false);
      makePart(head, box(0.065, 0.16, 0.042, 0.01), mats.socketDark, [0.088, -0.115, 0.246], [0, 0, 0.1], undefined, undefined, undefined, false);

      const mkFoot = (x: number, z: number): THREE.Group => {
        const lp = makePivot(body, [x, 0.34, z], [x * 0.6, -0.18, z * 0.6], false);
        makePart(lp, box(0.22, 0.28, 0.22, 0.04), mats.creeperGreen, [0, -0.14, 0], [0, 0, 0]);
        makePart(lp, box(0.235, 0.09, 0.24, 0.025), mats.creeperDark, [0, -0.295, 0.008], [0, 0, 0]);
        return lp;
      };
      const legFL = mkFoot(-0.14, 0.16);
      const legFR = mkFoot(0.14, 0.16);
      const legBL = mkFoot(-0.14, -0.16);
      const legBR = mkFoot(0.14, -0.16);
      g.userData.rig = { kind: 'creeper', body, torso, head, legFL, legFR, legBL, legBR } satisfies CharacterRig;
      break;
    }

    // =========================================================================
    // 11. WRAITH — Hooded Nocturnal Spirit with Soul Core & Tattered Fronds
    // =========================================================================
    case 'wraith': {
      const body = makePivot(g, [0, 0.34, 0], [0, 0.15, 0]);
      const torso = makePivot(body, [0, 0.72, 0], [0, 0.12, 0]);
      // Layered ghostly cloak shoulders & sweeping robe skirt
      makePart(torso, box(0.56, 0.22, 0.36, 0.08), mats.wraithCloak, [0, 0.22, 0], [0, 0, 0]);
      makePart(torso, cone(0.4, 0.86, 10), mats.wraithCloak, [0, -0.16, 0], [0, 0, 0], [Math.PI, 0, 0]);
      // Glowing cyan soul-core trapped inside tattered chest
      makePart(torso, sph(0.11, 8, 6), mats.wraithEyeGlow, [0, 0.06, 0.16], [0, 0, 0.24], undefined, [0.9, 1.35, 0.65], undefined, false);
      // 4 flowing tattered spectral tail fronds orbiting the lower hem
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + 0.4;
        const fx = Math.cos(ang) * 0.18;
        const fz = Math.sin(ang) * 0.16;
        makePart(torso, cone(0.11, 0.56, 6), mats.wraithMist, [fx, -0.62, fz], [fx * 0.5, -0.16, fz * 0.5], [Math.PI + Math.sin(ang) * 0.15, ang, Math.cos(ang) * 0.12], undefined, undefined, false);
      }
      // Deep hooded cowl framing abyssal hollow + piercing cyan slit eyes
      const head = makePivot(torso, [0, 0.56, 0.04], [0, 0.32, 0]);
      makePart(head, sph(0.28, 12, 10), mats.wraithCloak, [0, 0.02, -0.02], [0, 0, 0], undefined, [1.05, 1.08, 1.12]);
      makePart(head, cone(0.22, 0.36, 7), mats.wraithCloak, [0, 0.18, -0.22], [0, 0.14, -0.2], [-0.95, 0, 0], undefined, undefined, false);
      makePart(head, sph(0.21, 10, 8), mats.socketDark, [0, 0, 0.1], [0, 0, 0.05], undefined, [0.95, 0.96, 0.8], undefined, false);
      for (const sx of [-0.088, 0.088]) {
        makePart(head, box(0.088, 0.036, 0.036, 0.014), mats.wraithEyeGlow, [sx, 0.025, 0.255], [sx * 0.5, 0, 0.2], [0, 0, sx < 0 ? -0.18 : 0.18], undefined, undefined, false);
      }
      // Tapered draped sleeves + spectral claw tips
      const makeWraithArm = (side: -1 | 1): THREE.Group => {
        const arm = makePivot(torso, [side * 0.36, 0.24, 0.06], [side * 0.36, 0.05, 0], false);
        makePart(arm, cone(0.14, 0.52, 7), mats.wraithCloak, [0, -0.2, 0.04], [0, 0, 0], [-0.62, 0, -side * 0.18], undefined, undefined, false);
        makePart(arm, cone(0.065, 0.24, 5), mats.wraithMist, [0, -0.42, 0.18], [0, 0, 0], [-1.2, 0, -side * 0.12], undefined, undefined, false);
        return arm;
      };
      const armL = makeWraithArm(-1);
      const armR = makeWraithArm(1);
      g.userData.rig = { kind: 'wraith', body, torso, head, armL, armR } satisfies CharacterRig;
      break;
    }

    // =========================================================================
    // 12. GOLEM — Towering Chiseled Moss-Stone Guardian with Runic Emerald Heart
    // =========================================================================
    case 'golem': {
      const body = makePivot(g, [0, 0, 0], [0, 0, 0]);
      const torso = makePivot(body, [0, 1.06, 0], [0, 0.12, 0]);
      // Sculpted granite chest, waist core, and heavy iron harness band
      makePart(torso, box(0.96, 0.72, 0.58, 0.07), mats.golemStone, [0, 0.16, 0], [0, 0, 0]);
      makePart(torso, box(0.58, 0.36, 0.44, 0.06), mats.golemMoss, [0, -0.26, 0], [0, 0, 0]);
      makePart(torso, box(1.0, 0.1, 0.62, 0.025), mats.spiderLeg, [0, 0.02, 0], [0, 0, 0.06], undefined, undefined, undefined, false);
      // Recessed glowing emerald crystal heart + diamond frame
      makePart(torso, box(0.32, 0.32, 0.08, 0.03), mats.socketDark, [0, 0.16, 0.275], [0, 0, 0.18], [0, 0, Math.PI / 4], undefined, undefined, false);
      makePart(torso, box(0.22, 0.22, 0.12, 0.035), mats.golemCore, [0, 0.16, 0.29], [0, 0, 0.22], [0, 0, Math.PI / 4], undefined, undefined, false);
      // Asymmetric overgrown mossy shoulder pauldrons
      for (const s of [-1, 1] as const) {
        makePart(torso, box(0.38, 0.22, 0.54, 0.06), mats.golemStone, [s * 0.46, 0.48, 0], [s * 0.2, 0.16, 0], [0, 0, -s * 0.12]);
        makePart(torso, box(0.4, 0.11, 0.56, 0.04), mats.golemMoss, [s * 0.46, 0.56, 0], [s * 0.2, 0.22, 0], [0, 0, -s * 0.12]);
      }

      // Chiseled stone head with heavy brow, nose ridge & glowing emerald eyes
      const head = makePivot(torso, [0, 0.7, 0.05], [0, 0.34, 0]);
      makePart(head, box(0.48, 0.46, 0.46, 0.055), mats.golemStone, [0, 0.06, 0], [0, 0, 0]);
      makePart(head, box(0.5, 0.12, 0.48, 0.035), mats.golemMoss, [0, 0.27, -0.01], [0, 0.12, 0]);
      makePart(head, box(0.42, 0.08, 0.1, 0.025), mats.golemStone, [0, 0.15, 0.22], [0, 0, 0.08], undefined, undefined, undefined, false);
      makePart(head, box(0.11, 0.18, 0.11, 0.03), mats.golemStone, [0, 0.02, 0.235], [0, 0, 0.12], undefined, undefined, undefined, false);
      for (const sx of [-0.12, 0.12]) {
        makePart(head, box(0.095, 0.055, 0.04, 0.012), mats.golemCore, [sx, 0.08, 0.225], [0, 0, 0.1], undefined, undefined, undefined, false);
      }

      // Massive articulated piston arms with stone gauntlets
      const makeGolemArm = (side: -1 | 1): THREE.Group => {
        const arm = makePivot(torso, [side * 0.68, 0.38, 0], [side * 0.44, 0, 0], false);
        makePart(arm, sph(0.16, 8, 6), mats.golemMoss, [0, 0, 0]);
        makePart(arm, box(0.28, 0.48, 0.3, 0.055), mats.golemStone, [0, -0.26, 0]);
        makePart(arm, box(0.32, 0.12, 0.34, 0.03), mats.spiderLeg, [0, -0.5, 0], [0, 0, 0], undefined, undefined, undefined, false);
        makePart(arm, box(0.36, 0.44, 0.38, 0.06), mats.golemStone, [0, -0.76, 0.03]);
        makePart(arm, box(0.38, 0.14, 0.4, 0.04), mats.golemMoss, [0, -0.94, 0.03]);
        return arm;
      };
      const armL = makeGolemArm(-1);
      const armR = makeGolemArm(1);

      // Sturdy pillar legs with stone knee-plates & boots flush at y=0
      const makeGolemLeg = (side: -1 | 1): THREE.Group => {
        const leg = makePivot(body, [side * 0.25, 0.64, 0], [side * 0.18, -0.2, 0], false);
        makePart(leg, box(0.28, 0.48, 0.32, 0.05), mats.golemStone, [0, -0.24, 0]);
        makePart(leg, box(0.32, 0.16, 0.38, 0.04), mats.spiderLeg, [0, -0.56, 0.03]);
        return leg;
      };
      const legL = makeGolemLeg(-1);
      const legR = makeGolemLeg(1);

      g.userData.rig = { kind: 'golem', body, torso, head, armL, armR, legL, legR } satisfies CharacterRig;
      break;
    }

    // =========================================================================
    // 13. WOLF — Sleek Timber Wolf with Ruff Mane, Pointed Ears & Bushy Tail
    // =========================================================================
    case 'wolf': {
      const body = makePivot(g, [0, 0, 0], [0, 0, 0]);
      // Sleek torso + saddle stripe + thick winter chest ruff
      makePart(body, box(0.36, 0.32, 0.66, 0.08), mats.wolfFur, [0, 0.54, -0.04], [0, 0, 0]);
      makePart(body, box(0.24, 0.08, 0.58, 0.035), mats.wolfShade, [0, 0.68, -0.06], [0, 0.04, 0], undefined, undefined, undefined, false);
      makePart(body, box(0.46, 0.42, 0.34, 0.095), mats.wolfFur, [0, 0.56, 0.22], [0, 0.06, 0.12]);
      makePart(body, box(0.28, 0.11, 0.56, 0.045), mats.wolfBelly, [0, 0.39, -0.02], [0, -0.08, 0]);
      makePart(body, box(0.48, 0.085, 0.35, 0.03), mats.wolfCollar, [0, 0.57, 0.34], [0, 0.05, 0.18]);
      makePart(body, sph(0.042, 7, 6), bm.gold, [0, 0.44, 0.44], [0, 0, 0.22], undefined, undefined, undefined, false);

      // Sculpted lupine head + tapered muzzle + glistening eyes + pink-lined pointed ears
      const head = makePivot(body, [0, 0.65, 0.41], [0, 0.18, 0.26], false);
      makePart(head, box(0.35, 0.3, 0.34, 0.075), mats.wolfFur, [0, 0, 0], [0, 0, 0]);
      makePart(head, box(0.22, 0.13, 0.24, 0.045), mats.wolfBelly, [0, -0.06, 0.22], [0, 0, 0.12]);
      makePart(head, box(0.16, 0.06, 0.2, 0.025), mats.wolfShade, [0, -0.005, 0.21], [0, 0, 0.12], undefined, undefined, undefined, false);
      makePart(head, box(0.085, 0.058, 0.055, 0.022), mats.socketDark, [0, -0.03, 0.335], [0, 0, 0.14], undefined, undefined, undefined, false);
      for (const sx of [-0.092, 0.092]) {
        makePart(head, sph(0.042, 7, 6), mats.eyeWhite, [sx, 0.05, 0.162], [0, 0, 0.08], undefined, undefined, undefined, false);
        makePart(head, sph(0.028, 7, 6), mats.eye, [sx, 0.05, 0.182], [0, 0, 0.09], undefined, undefined, undefined, false);
        makePart(head, sph(0.012, 5, 4), mats.eyeCatch, [sx - 0.01, 0.06, 0.205], [0, 0, 0.1], undefined, undefined, undefined, false);
      }
      const earL = makePivot(head, [-0.115, 0.15, -0.01], [-0.06, 0.1, 0], false);
      makePart(earL, cone(0.068, 0.175, 4), mats.wolfShade, [0, 0.075, 0], [0, 0, 0], [0.06, 0, 0.12]);
      makePart(earL, cone(0.036, 0.11, 4), mats.earPink, [0, 0.065, 0.024], [0, 0, 0], [0.06, 0, 0.12], undefined, undefined, false);
      const earR = makePivot(head, [0.115, 0.15, -0.01], [0.06, 0.1, 0], false);
      makePart(earR, cone(0.068, 0.175, 4), mats.wolfShade, [0, 0.075, 0], [0, 0, 0], [0.06, 0, -0.12]);
      makePart(earR, cone(0.036, 0.11, 4), mats.earPink, [0, 0.065, 0.024], [0, 0, 0], [0.06, 0, -0.12], undefined, undefined, false);

      // Bushy plumed tail with cream tip
      const tail = makePivot(body, [0, 0.57, -0.35], [0, 0.1, -0.24], false);
      makePart(tail, box(0.13, 0.13, 0.36, 0.05), mats.wolfShade, [0, 0.05, -0.16], [0, 0, 0], [0.46, 0, 0]);
      makePart(tail, sph(0.085, 8, 6), mats.wolfBelly, [0, 0.14, -0.33], [0, 0, 0], undefined, [0.85, 0.9, 1.3], undefined, false);

      const mkWolfLeg = (x: number, z: number): THREE.Group => {
        const lp = makePivot(body, [x, 0.38, z], [x * 0.5, -0.15, z * 0.4], false);
        makePart(lp, box(0.11, 0.32, 0.11, 0.032), mats.wolfFur, [0, -0.16, 0], [0, 0, 0]);
        makePart(lp, box(0.12, 0.09, 0.15, 0.032), mats.wolfBelly, [0, -0.335, 0.02], [0, 0, 0]);
        return lp;
      };
      const legFL = mkWolfLeg(-0.13, 0.22);
      const legFR = mkWolfLeg(0.13, 0.22);
      const legBL = mkWolfLeg(-0.13, -0.26);
      const legBR = mkWolfLeg(0.13, -0.26);

      g.userData.rig = { kind: 'wolf', body, head, legFL, legFR, legBL, legBR, tail, earL, earR } satisfies CharacterRig;
      break;
    }

    // =========================================================================
    // TOOLS — 4 Sculpted Types × 5 Material Tiers (wood/stone/iron/gold/diamond)
    // =========================================================================
    case 'pickaxe':
    case 'axe':
    case 'sword':
    case 'shovel': {
      g.userData.animRole = 'float';
      const tm = getTierMaterials(toolTier, res);
      buildSculptedTool(id, g, tm, mats, bm, box, cyl, sph, cone);
      break;
    }

    // =========================================================================
    // ITEMS — 5 Survival Items
    // =========================================================================
    case 'torch': {
      makePart(g, box(0.16, 0.72, 0.16, 0.03), mats.woodHandle, [0, 0.38, 0], [0, -0.24, 0]);
      makePart(g, box(0.19, 0.1, 0.19, 0.02), bm.iron, [0, 0.7, 0], [0, 0.12, 0]);
      makePart(g, box(0.19, 0.16, 0.19, 0.035), mats.charcoal, [0, 0.81, 0], [0, 0.32, 0]);
      makePart(g, cone(0.15, 0.34, 8), mats.flameOuter, [0, 1.02, 0], [0, 0.65, 0], undefined, undefined, 'flame', false);
      makePart(g, cone(0.09, 0.22, 8), mats.flameInner, [0, 0.99, 0], [0, 0.78, 0], undefined, undefined, 'flame', false);
      break;
    }

    case 'apple': {
      g.userData.animRole = 'float';
      makePart(g, sph(0.36, 14, 12), mats.appleRed, [0, 0.44, 0], [0, 0, 0], undefined, [1.06, 0.94, 1.04]);
      makePart(g, cyl(0.028, 0.036, 0.2, 8), mats.woodHandle, [0.02, 0.8, 0], [0.04, 0.44, 0], [0, 0, -0.24]);
      makePart(g, sph(0.13, 10, 8), bm.leafSprigLight, [0.16, 0.82, 0.04], [0.36, 0.56, 0.1], [0.2, 0.3, -0.45], [1.25, 0.24, 0.65], undefined, false);
      break;
    }

    case 'potion': {
      g.userData.animRole = 'float';
      const liquid = makePart(g, sph(0.28, 12, 10), mats.potionLiquid, [0, 0.38, 0], [0, -0.05, 0], undefined, [1, 0.88, 1], undefined, false);
      liquid.renderOrder = 1;
      const bulb = makePart(g, sph(0.35, 14, 12), bm.glass, [0, 0.42, 0], [0, 0.08, 0], undefined, undefined, undefined, false);
      bulb.renderOrder = 2;
      makePart(g, cyl(0.14, 0.16, 0.22, 12), bm.glass, [0, 0.78, 0], [0, 0.38, 0], undefined, undefined, undefined, false);
      makePart(g, cyl(0.17, 0.17, 0.07, 12), bm.bronze, [0, 0.72, 0], [0, 0.3, 0]);
      makePart(g, cyl(0.11, 0.13, 0.16, 10), mats.cork, [0, 0.94, 0], [0, 0.68, 0]);
      break;
    }

    case 'compass': {
      g.userData.animRole = 'float';
      makePart(g, cyl(0.38, 0.38, 0.12, 20), bm.gold, [0, 0.52, 0], [0, -0.1, -0.25], [0.95, 0, 0]);
      makePart(g, cyl(0.31, 0.31, 0.13, 18), mats.ivory, [0, 0.53, 0.01], [0, 0.05, 0.05], [0.95, 0, 0]);
      makePart(g, box(0.06, 0.04, 0.44, 0.015), mats.needleRed, [0, 0.58, 0.05], [0, 0.22, 0.32], [0.95, 0.4, 0], undefined, 'needle', false);
      makePart(g, torus(0.11, 0.028, 8, 16), bm.gold, [0, 0.82, -0.26], [0, 0.52, -0.45], [0.95, 0, 0]);
      break;
    }

    case 'bread': {
      g.userData.animRole = 'float';
      makePart(g, box(0.76, 0.34, 0.42, 0.15), mats.breadCrust, [0, 0.36, 0], [0, 0, 0], [0, 0.18, 0]);
      for (const sx of [-0.18, 0, 0.18]) {
        makePart(g, box(0.08, 0.04, 0.26, 0.018), mats.breadScore, [sx, 0.525, 0], [sx * 0.4, 0.38, 0], [0, 0.62, 0], undefined, undefined, false);
      }
      break;
    }

    case 'bed': {
      g.userData.animRole = 'float';
      // Warm oak frame + 4 corner legs
      makePart(g, box(0.86, 0.14, 0.96, 0.025), mats.woodHandle, [0, 0.2, 0], [0, -0.1, 0]);
      for (const lx of [-0.36, 0.36]) {
        for (const lz of [-0.41, 0.41]) {
          makePart(g, box(0.1, 0.14, 0.1, 0.02), mats.woodHandle, [lx, 0.08, lz], [lx * 0.3, -0.25, lz * 0.3]);
        }
      }
      // Cozy red wool blanket & white mattress base
      makePart(g, box(0.82, 0.2, 0.92, 0.04), mats.appleRed, [0, 0.36, 0.08], [0, 0.12, 0.1]);
      makePart(g, box(0.82, 0.19, 0.28, 0.04), mats.ivory, [0, 0.36, -0.32], [0, 0.14, -0.2]);
      // Soft pillow
      makePart(g, box(0.62, 0.14, 0.26, 0.06), mats.ivory, [0, 0.5, -0.31], [0, 0.34, -0.24]);
      break;
    }

    case 'bow': {
      g.userData.animRole = 'float';
      const bow = makePivot(g, [0, 0.56, 0], [0, 0, 0], true);
      bow.rotation.z = -0.38;
      // Curved wooden stave
      makePart(bow, box(0.1, 0.44, 0.1, 0.03), mats.leather, [0.06, 0, 0], [0.04, 0, 0]);
      makePart(bow, box(0.085, 0.34, 0.085, 0.025), mats.bowWood, [-0.03, 0.32, 0], [-0.04, 0.12, 0], [0, 0, 0.48]);
      makePart(bow, box(0.085, 0.34, 0.085, 0.025), mats.bowWood, [-0.03, -0.32, 0], [-0.04, -0.12, 0], [0, 0, -0.48]);
      makePart(bow, box(0.07, 0.24, 0.07, 0.02), mats.bowWood, [-0.21, 0.48, 0], [-0.14, 0.22, 0], [0, 0, 0.96]);
      makePart(bow, box(0.07, 0.24, 0.07, 0.02), mats.bowWood, [-0.21, -0.48, 0], [-0.14, -0.22, 0], [0, 0, -0.96]);
      // Taut bowstring
      makePart(bow, cyl(0.014, 0.014, 1.06, 6), mats.bowString, [-0.29, 0, 0], [-0.24, 0, 0]);
      // Nocked arrow
      makePart(bow, cyl(0.018, 0.018, 0.72, 6), mats.woodHandle, [0.04, 0, 0], [0.18, 0, 0], [0, 0, Math.PI / 2]);
      makePart(bow, cone(0.055, 0.14, 4), mats.steelEdge, [0.43, 0, 0], [0.34, 0, 0], [0, 0, -Math.PI / 2]);
      makePart(bow, box(0.11, 0.06, 0.02, 0.008), mats.feather, [-0.28, 0.02, 0], [-0.26, 0, 0]);
      break;
    }

    case 'shield': {
      g.userData.animRole = 'float';
      const sh = makePivot(g, [0, 0.56, 0], [0, 0, 0], true);
      sh.rotation.y = 0.22;
      // Solid oak body + forged steel rim + central boss
      makePart(sh, box(0.64, 0.86, 0.1, 0.04), mats.woodBlade, [0, 0, 0], [0, 0, 0]);
      makePart(sh, box(0.7, 0.08, 0.12, 0.025), mats.steel, [0, 0.42, 0], [0, 0.16, 0]);
      makePart(sh, box(0.7, 0.08, 0.12, 0.025), mats.steel, [0, -0.42, 0], [0, -0.16, 0]);
      makePart(sh, box(0.08, 0.9, 0.12, 0.025), mats.steel, [-0.31, 0, 0], [-0.14, 0, 0]);
      makePart(sh, box(0.08, 0.9, 0.12, 0.025), mats.steel, [0.31, 0, 0], [0.14, 0, 0]);
      makePart(sh, cyl(0.12, 0.15, 0.08, 12), mats.steelEdge, [0, 0.04, 0.06], [0, 0, 0.18], [Math.PI / 2, 0, 0]);
      makePart(sh, box(0.22, 0.08, 0.12, 0.03), mats.leather, [0, 0.04, -0.1], [0, 0, -0.18]);
      break;
    }
  }

  return g;
}

function buildSculptedTool(
  id: ToolId,
  g: THREE.Group,
  tm: TierMaterialSet,
  mats: Record<string, THREE.Material>,
  bm: BlockResources['materials'],
  box: (w: number, h: number, d: number, r?: number) => THREE.BufferGeometry,
  cyl: (rt: number, rb: number, h: number, segs?: number) => THREE.BufferGeometry,
  sph: (r: number, w?: number, h?: number) => THREE.BufferGeometry,
  cone: (r: number, h: number, segs?: number) => THREE.BufferGeometry,
): void {
  // Build each tool upright in local +Y inside a tilted pivot so every bevel & tip aligns cleanly in the XY plane
  const tilt = makePivot(g, [0, 0.68, 0], [0, 0, 0], true);

  if (id === 'pickaxe') {
    tilt.rotation.z = -0.34;
    // Tapered ash shaft + pommel + leather grip wrap
    makePart(tilt, cyl(0.046, 0.056, 1.06, 10), mats.woodHandle, [0, -0.04, 0], [0, -0.26, 0]);
    makePart(tilt, cyl(0.068, 0.068, 0.28, 10), mats.leather, [0, -0.36, 0], [0, -0.44, 0]);
    makePart(tilt, cyl(0.066, 0.06, 0.07, 10), tm.binding, [0, -0.53, 0], [0, -0.56, 0]);
    // Reinforced socket collar + decorative top crown bolt
    makePart(tilt, box(0.19, 0.17, 0.17, 0.035), tm.binding, [0, 0.37, 0], [0, 0.18, 0]);
    makePart(tilt, box(0.14, 0.07, 0.14, 0.024), tm.binding, [0, 0.49, 0], [0, 0.44, 0]);
    // Gracefully arched 5-segment twin-blade pick head with lighter bevel ridge
    makePart(tilt, box(0.36, 0.16, 0.11, 0.036), tm.blade, [0, 0.42, 0], [0, 0.42, 0]);
    makePart(tilt, box(0.32, 0.044, 0.12, 0.015), tm.edge, [0, 0.475, 0], [0, 0.52, 0], undefined, undefined, undefined, false);
    for (const s of [-1, 1] as const) {
      makePart(tilt, box(0.26, 0.13, 0.092, 0.03), tm.blade, [s * 0.25, 0.368, 0], [s * 0.36, 0.42, 0], [0, 0, -s * 0.34]);
      makePart(tilt, box(0.22, 0.038, 0.1, 0.012), tm.edge, [s * 0.26, 0.41, 0], [s * 0.4, 0.52, 0], [0, 0, -s * 0.34], undefined, undefined, false);
      // Tapered pointed pick tip (4-sided pyramid, no Y-rotation so it stays strictly in XY plane)
      makePart(tilt, cone(0.076, 0.26, 4), tm.edge, [s * 0.43, 0.235, 0], [s * 0.65, 0.32, 0], [0, 0, -s * 2.25], [0.84, 1.0, 0.42]);
    }
    return;
  }

  if (id === 'axe') {
    tilt.position.set(-0.04, 0.66, 0);
    tilt.rotation.z = -0.28;
    makePart(tilt, cyl(0.048, 0.058, 1.06, 10), mats.woodHandle, [0, -0.04, 0], [0, -0.26, 0]);
    makePart(tilt, cyl(0.07, 0.07, 0.26, 10), mats.leather, [0, -0.36, 0], [0, -0.44, 0]);
    makePart(tilt, cyl(0.068, 0.062, 0.07, 10), tm.binding, [0, -0.52, 0], [0, -0.56, 0]);
    // Forged ferrule collar & balanced back poll
    makePart(tilt, box(0.18, 0.2, 0.17, 0.034), tm.binding, [0, 0.35, 0], [0, 0.18, 0]);
    makePart(tilt, box(0.14, 0.17, 0.125, 0.028), tm.blade, [-0.14, 0.36, 0], [-0.36, 0.26, 0]);
    // Broad flared crescent bearded axe blade + bright cutting-edge bevel
    makePart(tilt, box(0.28, 0.26, 0.088, 0.032), tm.blade, [0.19, 0.32, 0], [0.38, 0.22, 0]);
    makePart(tilt, box(0.18, 0.18, 0.072, 0.026), tm.blade, [0.27, 0.43, 0], [0.54, 0.38, 0], [0, 0, 0.36]);
    makePart(tilt, box(0.19, 0.22, 0.072, 0.026), tm.blade, [0.28, 0.18, 0], [0.56, 0.08, 0], [0, 0, -0.34]);
    makePart(tilt, box(0.075, 0.42, 0.054, 0.022), tm.edge, [0.36, 0.3, 0], [0.72, 0.22, 0], [0, 0, -0.02]);
    return;
  }

  if (id === 'sword') {
    tilt.position.set(0.02, 0.68, 0);
    tilt.rotation.z = -0.5;
    // Faceted pommel + ribbed leather grip + winged crossguard with central jewel/boss
    makePart(tilt, sph(0.082, 8, 6), tm.binding, [0, -0.54, 0], [0, -0.56, 0]);
    makePart(tilt, cyl(0.046, 0.052, 0.3, 10), mats.leather, [0, -0.36, 0], [0, -0.36, 0]);
    makePart(tilt, cyl(0.058, 0.058, 0.04, 10), tm.binding, [0, -0.36, 0], [0, -0.36, 0], undefined, undefined, undefined, false);
    makePart(tilt, box(0.24, 0.11, 0.145, 0.032), tm.binding, [0, -0.18, 0], [0, -0.06, 0.24]);
    makePart(tilt, box(0.18, 0.085, 0.115, 0.026), tm.binding, [-0.18, -0.145, 0], [-0.36, -0.02, 0.24], [0, 0, -0.38]);
    makePart(tilt, box(0.18, 0.085, 0.115, 0.026), tm.binding, [0.18, -0.145, 0], [0.36, -0.02, 0.24], [0, 0, 0.38]);
    makePart(tilt, sph(0.048, 8, 6), tm.edge, [0, -0.18, 0.068], [0, -0.06, 0.42], undefined, [1, 1, 0.55], undefined, false);
    // Tapered fullered blade + radiant central fuller ridge + razor-clean diamond tip
    makePart(tilt, box(0.175, 0.72, 0.058, 0.02), tm.blade, [0, 0.22, 0], [0, 0.36, 0]);
    makePart(tilt, box(0.058, 0.68, 0.072, 0.014), tm.edge, [0, 0.21, 0], [0, 0.46, 0.16], undefined, undefined, undefined, false);
    makePart(tilt, cone(0.122, 0.27, 4), tm.edge, [0, 0.705, 0], [0, 0.78, 0], [0, 0, 0], [0.72, 1.0, 0.26]);
    return;
  }

  // Shovel
  tilt.position.set(-0.02, 0.72, 0);
  tilt.rotation.z = -0.26;
  makePart(tilt, cyl(0.044, 0.048, 0.88, 10), mats.woodHandle, [0, -0.08, 0], [0, -0.24, 0]);
  // Ergonomic T-grip handle at bottom
  makePart(tilt, box(0.24, 0.075, 0.075, 0.03), mats.leather, [0, -0.52, 0], [0, -0.5, 0]);
  makePart(tilt, cyl(0.055, 0.055, 0.07, 8), bm.iron, [0, -0.47, 0], [0, -0.42, 0]);
  // Conical socket collar + contoured spade blade + rounded bevel digging tip
  makePart(tilt, cyl(0.078, 0.06, 0.18, 10), tm.binding, [0, 0.34, 0], [0, 0.2, 0]);
  makePart(tilt, box(0.32, 0.18, 0.068, 0.028), tm.blade, [0, 0.47, 0], [0, 0.42, 0]);
  makePart(tilt, box(0.29, 0.18, 0.058, 0.032), tm.blade, [0, 0.6, 0], [0, 0.56, 0]);
  makePart(tilt, box(0.06, 0.28, 0.076, 0.018), tm.binding, [0, 0.49, 0], [0, 0.46, 0.16], undefined, undefined, undefined, false);
  makePart(tilt, cyl(0.142, 0.142, 0.05, 14), tm.edge, [0, 0.66, 0], [0, 0.72, 0], [Math.PI / 2, 0, 0], [0.96, 1, 0.62]);
}

/**
 * Applies expressive hierarchical joint-pivot animation (idle / walk / action)
 * to any character, floating tool, or survival item without mutating base coordinates.
 */
export function animateEntity(
  group: THREE.Group,
  elapsed: number,
  offset = 0,
  isExploded = false,
  animState: AnimState = 'idle',
): void {
  const t = elapsed + offset;

  if (group.userData.animRole === 'float') {
    const baseY = (group.userData.floatBaseY as number | undefined) ?? group.position.y;
    group.userData.floatBaseY = baseY;
    group.position.y = baseY + Math.sin(t * 2.2) * 0.05;
    group.rotation.y = ((group.userData.baseYaw as number) || 0) + Math.sin(t * 1.1) * 0.24;
  }

  const rig = group.userData.rig as CharacterRig | undefined;
  if (rig) {
    animateCharacterRig(rig, t, isExploded, animState);
    return;
  }

  if (isExploded) return;

  for (const child of group.children) {
    const role = child.userData.animRole as string | undefined;
    if (!role) continue;
    if (role === 'flame') {
      const flick = 0.9 + Math.sin(t * 11) * 0.12 + Math.cos(t * 7.3) * 0.06;
      child.scale.set(0.95 + Math.sin(t * 9) * 0.08, flick, 0.95 + Math.cos(t * 8) * 0.08);
    } else if (role === 'needle') {
      child.rotation.y = Math.sin(t * 2.4) * 0.9;
    }
  }
}

function resetPivot(p?: THREE.Group): void {
  if (!p) return;
  p.rotation.set(0, 0, 0);
  p.scale.set(1, 1, 1);
}

function animateCharacterRig(
  rig: CharacterRig,
  t: number,
  isExploded: boolean,
  state: AnimState,
): void {
  const { kind, body, torso, head, armL, armR, legL, legR, legFL, legFR, legBL, legBR, tail, earL, earR, abdomen } = rig;

  if (isExploded) {
    resetPivot(body);
    resetPivot(torso);
    resetPivot(head);
    resetPivot(armL);
    resetPivot(armR);
    resetPivot(legL);
    resetPivot(legR);
    resetPivot(legFL);
    resetPivot(legFR);
    resetPivot(legBL);
    resetPivot(legBR);
    resetPivot(tail);
    resetPivot(earL);
    resetPivot(earR);
    resetPivot(abdomen);
    return;
  }

  const bodyBase = body.userData.basePos as THREE.Vector3;

  // --- Slime squash-and-stretch ---
  if (kind === 'slime') {
    const speed = state === 'action' ? 4.8 : state === 'walk' ? 4.2 : 2.5;
    const raw = Math.abs(Math.sin(t * speed));
    const amp = state === 'action' ? 0.42 : state === 'walk' ? 0.24 : 0.09;
    const hop = Math.pow(raw, 0.85) * amp;
    body.position.set(bodyBase.x, bodyBase.y + hop, bodyBase.z);
    const stretch = state === 'action' ? 0.28 : state === 'walk' ? 0.18 : 0.08;
    const sy = 1 + (raw - 0.35) * stretch;
    const sx = 1 / Math.sqrt(Math.max(0.65, sy));
    body.scale.set(sx, sy, sx);
    body.rotation.y = state === 'action' ? Math.sin(t * 2.4) * 0.45 : Math.sin(t * 1.1) * 0.08;
    body.rotation.x = state === 'walk' ? Math.sin(t * speed) * 0.08 : 0;
    return;
  }

  // --- Spider rapid multi-leg scuttle & abdomen breathing pulse ---
  if (kind === 'spider') {
    const freq = state === 'action' ? 13 : state === 'walk' ? 10 : 2.8;
    const stride = state === 'idle' ? 0.08 : 0.38;
    const sw = Math.sin(t * freq) * stride;
    const lift = state === 'action' ? Math.abs(Math.sin(t * 7.5)) * 0.2 : Math.abs(Math.sin(t * freq)) * (state === 'walk' ? 0.035 : 0.01);
    body.position.set(bodyBase.x, bodyBase.y + lift, bodyBase.z);
    body.rotation.x = state === 'action' ? -0.22 + Math.sin(t * 9) * 0.08 : Math.sin(t * freq * 0.5) * 0.03;
    if (abdomen) {
      const pulse = 1 + Math.sin(t * 3.8) * 0.045;
      abdomen.scale.set(pulse, 1 + Math.sin(t * 3.8 + 0.6) * 0.04, pulse);
      abdomen.rotation.x = Math.sin(t * freq * 0.5) * 0.06;
    }
    if (legFL) { legFL.rotation.y = sw; legFL.rotation.z = Math.abs(sw) * 0.3; }
    if (legBR) { legBR.rotation.y = sw; legBR.rotation.z = -Math.abs(sw) * 0.25; }
    if (legFR) { legFR.rotation.y = -sw; legFR.rotation.z = -Math.abs(sw) * 0.3; }
    if (legBL) { legBL.rotation.y = -sw; legBL.rotation.z = Math.abs(sw) * 0.25; }
    return;
  }

  // --- Creeper menacing stalk & trembling fuse swell ---
  if (kind === 'creeper') {
    const sw = Math.sin(t * (state === 'walk' ? 6.6 : 2.2)) * (state === 'walk' ? 0.52 : 0.03);
    const breath = 1 + Math.sin(t * 2.4) * 0.02;
    const pulse = state === 'action' ? 1 + Math.abs(Math.sin(t * 16)) * 0.22 : breath;
    body.position.set(bodyBase.x, bodyBase.y + (state === 'walk' ? Math.abs(sw) * 0.055 : Math.sin(t * 2.2) * 0.015), bodyBase.z);
    body.scale.set(pulse, 1 / Math.sqrt(pulse), pulse);
    if (legFL) legFL.rotation.x = sw;
    if (legBR) legBR.rotation.x = sw;
    if (legFR) legFR.rotation.x = -sw;
    if (legBL) legBL.rotation.x = -sw;
    if (head) {
      head.rotation.y = state === 'idle' ? Math.sin(t * 1.15) * 0.28 : Math.sin(t * 3.1) * 0.08;
      head.rotation.x = state === 'action' ? Math.sin(t * 22) * 0.14 : Math.sin(t * 2.4) * 0.04;
      head.rotation.z = state === 'action' ? Math.sin(t * 27) * 0.08 : 0;
    }
    return;
  }

  // --- Wraith ethereal figure-8 hover & beckoning reach ---
  if (kind === 'wraith') {
    const hover = Math.sin(t * 2.6) * 0.18;
    const sway = Math.cos(t * 1.3) * 0.08;
    body.position.set(bodyBase.x + sway * 0.4, bodyBase.y + hover, bodyBase.z);
    body.rotation.z = sway * 0.85;
    if (torso) torso.rotation.x = state === 'walk' ? 0.24 : state === 'action' ? 0.38 : 0.08 + Math.sin(t * 1.8) * 0.06;
    if (armL) {
      armL.rotation.x = state === 'action' ? -1.05 + Math.sin(t * 7) * 0.15 : -0.22 + Math.sin(t * 3.1) * 0.18;
      armL.rotation.z = 0.16 + Math.cos(t * 2.4) * 0.08;
    }
    if (armR) {
      armR.rotation.x = state === 'action' ? -1.05 - Math.sin(t * 7) * 0.15 : -0.22 - Math.sin(t * 3.1) * 0.18;
      armR.rotation.z = -0.16 - Math.cos(t * 2.4) * 0.08;
    }
    if (head) {
      head.rotation.y = Math.sin(t * 1.5) * 0.28;
      head.rotation.x = Math.sin(t * 2.2) * 0.08;
    }
    return;
  }

  // --- Golem heavy mini-boss stomp, breathing shoulders & ground slam ---
  if (kind === 'golem') {
    const freq = 3.2;
    const sw = Math.sin(t * freq);
    const breath = Math.sin(t * 1.8);
    body.position.set(bodyBase.x, bodyBase.y + (state === 'walk' ? Math.abs(sw) * 0.05 : breath * 0.02), bodyBase.z);
    if (state === 'action') {
      const slam = Math.sin(t * 5.6);
      if (torso) torso.rotation.set(0.22 + slam * 0.22, Math.sin(t * 2.8) * 0.06, 0);
      if (head) head.rotation.x = -0.14 + slam * 0.14;
      if (armL) armL.rotation.x = -1.65 + slam * 0.95;
      if (armR) armR.rotation.x = -1.65 + slam * 0.95;
    } else {
      if (torso) torso.rotation.set(state === 'walk' ? 0.08 : breath * 0.025, sw * (state === 'walk' ? 0.09 : 0), state === 'walk' ? sw * 0.03 : 0);
      if (head) head.rotation.set(breath * 0.04, Math.sin(t * 0.95) * 0.24, 0);
      if (armL) armL.rotation.x = state === 'walk' ? -sw * 0.58 : -0.06 + breath * 0.08;
      if (armR) armR.rotation.x = state === 'walk' ? sw * 0.58 : -0.06 - breath * 0.08;
      if (legL) legL.rotation.x = state === 'walk' ? sw * 0.5 : 0;
      if (legR) legR.rotation.x = state === 'walk' ? -sw * 0.5 : 0;
    }
    return;
  }

  // --- Quadrupeds (sheep, pig, cow, wolf) ---
  if (kind === 'sheep' || kind === 'pig' || kind === 'cow' || kind === 'wolf') {
    const walkFreq = kind === 'cow' ? 4.2 : kind === 'wolf' ? 6.8 : 5.2;
    const stride = state === 'walk' ? 0.5 : state === 'action' ? 0.28 : 0;
    const phase = t * walkFreq;
    const sw = Math.sin(phase) * stride;
    const swCos = Math.cos(phase) * stride;
    const bob =
      state === 'walk'
        ? Math.abs(Math.sin(phase)) * 0.032
        : state === 'action'
          ? Math.max(0, Math.sin(t * 5.0)) * 0.11
          : Math.sin(t * 2.0) * 0.01;

    body.position.set(bodyBase.x, bodyBase.y + bob, bodyBase.z);
    body.rotation.set(
      state === 'action' ? -Math.sin(t * 5.0) * 0.14 : state === 'walk' ? Math.cos(phase * 2) * 0.022 : 0,
      state === 'walk' ? Math.sin(phase) * 0.025 : 0,
      state === 'walk' ? Math.cos(phase) * 0.03 : 0,
    );
    // Natural diagonal gait cycle (FL+BR paired, FR+BL paired, subtle phase lag)
    if (legFL) legFL.rotation.x = state === 'action' ? -0.35 * Math.max(0, Math.sin(t * 5.0)) : sw;
    if (legBR) legBR.rotation.x = sw * 0.92 + swCos * 0.08;
    if (legFR) legFR.rotation.x = state === 'action' ? -0.35 * Math.max(0, Math.sin(t * 5.0)) : -sw;
    if (legBL) legBL.rotation.x = -sw * 0.92 - swCos * 0.08;
    if (head) {
      head.rotation.y = state === 'idle' ? Math.sin(t * 1.15) * 0.22 : Math.sin(phase * 0.5) * 0.1;
      head.rotation.x =
        state === 'action'
          ? 0.2 + Math.sin(t * 6.0) * 0.14
          : state === 'idle'
            ? 0.08 + Math.sin(t * 1.9) * 0.07
            : 0.06 - Math.abs(Math.sin(phase)) * 0.05;
      head.rotation.z = state === 'walk' ? -Math.cos(phase) * 0.035 : 0;
    }
    if (tail) {
      tail.rotation.y = Math.sin(t * (state === 'action' ? 10 : 4.2)) * (state === 'action' ? 0.48 : 0.24);
      tail.rotation.x = kind === 'cow' ? Math.sin(t * 2.6) * 0.1 : 0;
    }
    if (earL) earL.rotation.z = Math.sin(t * 3.4) * 0.08;
    if (earR) earR.rotation.z = -Math.sin(t * 3.4 + 0.5) * 0.08;
    return;
  }

  // --- Humanoids (player, villager, zombie, skeleton) ---
  const freq = kind === 'zombie' ? 3.6 : 4.8;
  const breath = Math.sin(t * 2.1);
  const sw = Math.sin(t * freq);
  const sw2 = Math.sin(t * freq * 2);

  const bob =
    state === 'walk'
      ? (1 - Math.abs(Math.cos(t * freq))) * (kind === 'zombie' ? 0.045 : 0.038)
      : state === 'action'
        ? Math.sin(t * 5.8) * 0.025
        : breath * 0.011;
  body.position.set(bodyBase.x, bodyBase.y + bob, bodyBase.z);

  if (kind === 'player') {
    if (state === 'idle') {
      if (torso) torso.rotation.set(0.015 + breath * 0.018, Math.sin(t * 0.8) * 0.04, 0);
      if (head) head.rotation.set(breath * 0.025, Math.sin(t * 1.1) * 0.18, 0);
      if (armL) armL.rotation.set(-0.05 + breath * 0.035, 0, 0.08);
      if (armR) armR.rotation.set(-0.14 - breath * 0.035, 0, -0.09);
      if (legL) legL.rotation.set(0, 0, 0);
      if (legR) legR.rotation.set(0, 0, 0);
    } else if (state === 'walk') {
      if (torso) torso.rotation.set(0.09 + sw2 * 0.02, sw * 0.08, sw * 0.025);
      if (head) head.rotation.set(-0.06, -sw * 0.07, -sw * 0.018);
      if (armL) armL.rotation.set(-sw * 0.58, 0, 0.07);
      if (armR) armR.rotation.set(sw * 0.52 - 0.12, 0, -0.08);
      if (legL) legL.rotation.set(sw * 0.56, 0, 0);
      if (legR) legR.rotation.set(-sw * 0.56, 0, 0);
    } else {
      // Heroic forward sword slash
      const slash = Math.sin(t * 6.4);
      if (torso) torso.rotation.set(0.2, -0.22 + slash * 0.32, 0);
      if (head) head.rotation.set(-0.1, 0.18 - slash * 0.18, 0);
      if (armR) armR.rotation.set(-1.32 + slash * 0.98, -0.18, -0.24 - slash * 0.2);
      if (armL) armL.rotation.set(0.32 - slash * 0.26, 0, 0.34);
      if (legL) legL.rotation.set(-0.28, 0, 0);
      if (legR) legR.rotation.set(0.28, 0, 0);
    }
    return;
  }

  if (kind === 'villager') {
    if (state === 'idle') {
      if (torso) torso.rotation.set(breath * 0.018, 0, 0);
      if (head) head.rotation.set(breath * 0.03, Math.sin(t * 1.0) * 0.22, Math.sin(t * 0.72) * 0.03);
      if (armL) armL.rotation.set(-0.18 + breath * 0.028, 0, 0.09);
      if (armR) armR.rotation.set(-0.18 + breath * 0.028, 0, -0.09);
      if (legL) legL.rotation.set(0, 0, 0);
      if (legR) legR.rotation.set(0, 0, 0);
    } else if (state === 'walk') {
      if (torso) torso.rotation.set(0.06, sw * 0.06, sw * 0.028);
      if (head) head.rotation.set(-0.03, -sw * 0.05, -sw * 0.018);
      if (armL) armL.rotation.set(-sw * 0.44, 0, 0.09);
      if (armR) armR.rotation.set(sw * 0.44, 0, -0.09);
      if (legL) legL.rotation.set(sw * 0.46, 0, 0);
      if (legR) legR.rotation.set(-sw * 0.46, 0, 0);
    } else {
      // Friendly cheerful wave
      const wave = Math.sin(t * 8.5);
      if (torso) torso.rotation.set(-0.05, 0.08, -0.04);
      if (head) head.rotation.set(-0.06, 0.12, 0.07);
      if (armR) armR.rotation.set(-2.3, 0, -0.32 + wave * 0.24);
      if (armL) armL.rotation.set(-0.16, 0, 0.2);
      if (legL) legL.rotation.set(-0.08, 0, 0);
      if (legR) legR.rotation.set(0.08, 0, 0);
    }
    return;
  }

  if (kind === 'zombie') {
    if (state === 'idle') {
      if (torso) torso.rotation.set(0.12 + breath * 0.03, 0, Math.sin(t * 1.1) * 0.04);
      if (head) head.rotation.set(-0.06 + breath * 0.04, Math.sin(t * 1.0) * 0.18, 0.12);
      if (armL) armL.rotation.set(-1.12 + breath * 0.08, 0.08, 0.2);
      if (armR) armR.rotation.set(-1.05 - breath * 0.08, -0.08, -0.2);
      if (legL) legL.rotation.set(0, 0, 0);
      if (legR) legR.rotation.set(0, 0, 0);
    } else if (state === 'walk') {
      if (torso) torso.rotation.set(0.22, sw * 0.14, sw * 0.1);
      if (head) head.rotation.set(-0.12, -sw * 0.12, 0.14 + sw * 0.06);
      if (armL) armL.rotation.set(-1.26 - sw * 0.18, 0, 0.1);
      if (armR) armR.rotation.set(-1.26 + sw * 0.18, 0, -0.1);
      if (legL) legL.rotation.set(sw * 0.62, 0, 0);
      if (legR) legR.rotation.set(-sw * 0.62, 0, 0);
    } else {
      // Double-arm lunge strike
      const lunge = Math.sin(t * 5.8);
      if (torso) torso.rotation.set(0.34 + lunge * 0.14, 0, 0);
      if (head) head.rotation.set(-0.2, 0, 0.08);
      if (armL) armL.rotation.set(-1.75 + lunge * 0.65, 0.18, 0.24);
      if (armR) armR.rotation.set(-1.75 + lunge * 0.65, -0.18, -0.24);
      if (legL) legL.rotation.set(-0.32, 0, 0);
      if (legR) legR.rotation.set(0.28, 0, 0);
    }
    return;
  }

  // Skeleton archer
  if (state === 'idle') {
    if (torso) torso.rotation.set(0.02 + breath * 0.02, 0, 0);
    if (head) head.rotation.set(breath * 0.03, Math.sin(t * 1.4) * 0.3, 0);
    if (armL) armL.rotation.set(-0.42 + breath * 0.04, 0, 0.1);
    if (armR) armR.rotation.set(-0.1 - breath * 0.03, 0, -0.08);
    if (legL) legL.rotation.set(0, 0, 0);
    if (legR) legR.rotation.set(0, 0, 0);
  } else if (state === 'walk') {
    if (torso) torso.rotation.set(0.08, sw * 0.1, 0);
    if (head) head.rotation.set(-0.04, -sw * 0.08, 0);
    if (armL) armL.rotation.set(-0.62 - sw * 0.25, 0, 0.08);
    if (armR) armR.rotation.set(sw * 0.62, 0, -0.08);
    if (legL) legL.rotation.set(sw * 0.66, 0, 0);
    if (legR) legR.rotation.set(-sw * 0.66, 0, 0);
  } else {
    // Classic bow-draw aim pose
    if (torso) torso.rotation.set(0.06, -0.35, 0);
    if (head) head.rotation.set(-0.04, 0.35, 0);
    if (armL) armL.rotation.set(-1.42, 0.28, 0.08);
    if (armR) armR.rotation.set(-1.38, -0.58, -0.18);
    if (legL) legL.rotation.set(-0.28, 0, 0);
    if (legR) legR.rotation.set(0.28, 0, 0);
  }
}
