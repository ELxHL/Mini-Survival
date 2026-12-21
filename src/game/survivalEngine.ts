import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoundEngine } from './audio';
import { BLOCK_MAP, isBlockId } from './blocks';
import { createBlockResources, type BlockResources } from './blockMeshes';
import {
  ASSET_MAP,
  isEntityId,
  type AnimState,
  type AssetId,
  type NpcId,
  type ToolTier,
} from './catalog';
import {
  animateEntity,
  createEntityGroup,
  createEntityResources,
  type EntityResources,
} from './entityMeshes';
import {
  addItemToInventory,
  BIOME_LABELS,
  clampChunkDistance,
  cloneFurnaceState,
  consumeItemFromInventory,
  CRAFT_RECIPES,
  craftRecipe,
  createInitialFurnaceState,
  damageToolSlot,
  depositSlotToChest,
  detectTvDevice,
  dropItemFromBag,
  dropItemFromHotbar,
  FUEL_VALUES,
  generateChestLoot,
  getAttackDamage,
  getBlockBreakTime,
  getFoodRestore,
  getSlotDisplayName,
  HOTBAR_SIZE,
  isPlaceableItem,
  normalizeFpsLimit,
  normalizeKeybinds,
  normalizeSlotDurability,
  resolveDeviceProfile,
  SMELT_RECIPES,
  stepFurnace,
  voxelDropItem,
  withdrawSlotFromChest,
  type ActiveChestModalState,
  type FurnaceState,
  type GameSettings,
  type InventorySlot,
  type SavedWorldRecord,
} from './survivalState';
import { createTextureLibrary, type TextureLibrary } from './textures';
import {
  BIOME_SPAWN_CONFIG,
  CREEPER_CONFIG,
  EQUIPMENT_STATS,
  MOB_STATS,
  pickWeightedMob,
} from './v02Config';
import {
  applyWorldEdits,
  BLOCK_TO_VOXEL,
  CHUNK_SIZE,
  chunkKey,
  collidesAt,
  computeLightLevel,
  editKey,
  ensureChunksAround,
  evictFarChunks,
  findSurfaceY,
  generateWorld,
  getBiomeAtWorld,
  getChestStructureKind,
  getVoxel,
  inWorldBounds,
  isBreakableVoxel,
  isNaturalGroundVoxel,
  isSolidVoxel,
  isTorchVoxel,
  localIndex,
  moveWithCollisions,
  raycastVoxel,
  rebuildTorchAndChestLists,
  setVoxel,
  VOXEL_AIR,
  VOXEL_BED,
  VOXEL_BEDROCK,
  VOXEL_COUNT,
  VOXEL_RED_TORCH,
  VOXEL_SOUL_TORCH,
  VOXEL_TO_BLOCK,
  VOXEL_TORCH,
  VOXEL_WATER,
  worldToChunk,
  type BiomeId,
  type SurvivalMode,
  type VoxelRayHit,
  type VoxelWorld,
  type WorldChunk,
  type WorldMobSpawn,
} from './worldGen';
import { createWorldMaterials, type WorldMaterialLibrary } from './worldMaterials';

export type EnginePhase = 'menu' | 'playing' | 'paused' | 'gameover';
export type CameraView = 'first' | 'third';

export interface HudSnapshot {
  worldName: string;
  seedText: string;
  mode: SurvivalMode;
  hp: number;
  maxHp: number;
  hunger: number;
  maxHunger: number;
  dayCount: number;
  timeOfDay: number;
  timeLabel: string;
  isNight: boolean;
  lightLevel: number;
  hostilesNearby: number;
  fps: number;
  biomeName: string;
  compassLabel: string;
  coords: { x: number; y: number; z: number };
  selectedSlot: number;
  hotbar: Array<InventorySlot | null>;
  bag: InventorySlot[];
  furnace: FurnaceState;
  activeItemName: string;
  aimLabel: string;
  cameraView: CameraView;
  flying: boolean;
  sprinting: boolean;
  mineProgress: number;
  blocksMined: number;
  mobsDefeated: number;
  hurtAlpha: number;
  toast: { id: number; text: string } | null;
  pointerLocked: boolean;
}

export interface SurvivalEngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onPauseRequest: () => void;
  onOpenBag: (mode?: 'bag' | 'crafting') => void;
  onOpenFurnace: () => void;
  onOpenChest: (chest: ActiveChestModalState) => void;
  onGameOver: (stats: { dayCount: number; blocksMined: number; mobsDefeated: number }) => void;
  onWebglError: (message: string) => void;
}

interface MobActor {
  id: NpcId;
  hostile: boolean;
  mesh: THREE.Group;
  shadow: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  hp: number;
  maxHp: number;
  halfW: number;
  height: number;
  baseScale: number;
  grounded: boolean;
  stateTimer: number;
  wanderYaw: number;
  moving: boolean;
  attackCooldown: number;
  windupTimer: number;
  windupKind: 'none' | 'lunge' | 'shoot' | 'hop';
  aggro: boolean;
  hitFlash: number;
  flashed: boolean;
  koTimer: number;
  alive: boolean;
  animOffset: number;
  strafeDir: 1 | -1;
  creeperFuse?: number;
  tamed?: boolean;
}

interface ArrowProjectile {
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  active: boolean;
  fromPlayer: boolean;
  damage: number;
}

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  color: THREE.Color;
  active: boolean;
}

interface CloudItem {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  speed: number;
}

const PLAYER_HALF_W = 0.29;
const PLAYER_HEIGHT = 1.72;
const EYE_HEIGHT = 1.54;
const GRAVITY = 22.5;
const JUMP_VEL = 8.4;
const DAY_DURATION_SEC = 600; // Exact 5-minute day + 5-minute night cycle
const MAX_PARTICLES = 140;
const MAX_ARROWS = 8;
const MAX_TORCH_LIGHTS = 3;
const MAX_POOLED_TORCHES = 256;
const MAX_ACTIVE_MOBS = 28;

const SKY_NIGHT = new THREE.Color(0x162742);
const SKY_DAWN = new THREE.Color(0xffd09c);
const SKY_MORNING = new THREE.Color(0x7accff);
const SKY_NOON = new THREE.Color(0x5abaff);
const SKY_DUSK = new THREE.Color(0xf2a478);
const CLOUD_DAY = new THREE.Color(0xffffff);
const CLOUD_TWILIGHT = new THREE.Color(0xffe0c4);
const CLOUD_NIGHT = new THREE.Color(0x546c8a);
const FOG_TMP = new THREE.Color();
const FOG_BIOME_TMP = new THREE.Color();
const SUN_DAY = new THREE.Color(0xfff8e6);
const SUN_DAWN = new THREE.Color(0xffc992);
const SUN_MOON = new THREE.Color(0xaecbff);
const HEMI_SKY_DAY = new THREE.Color(0xdcf2ff);
const HEMI_SKY_NIGHT = new THREE.Color(0x3a5885);
const HEMI_GND_DAY = new THREE.Color(0x94a872);
const HEMI_GND_NIGHT = new THREE.Color(0x1e2836);
const NEIGHBOR_DIRS: ReadonlyArray<[number, number, number]> = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];

function isSoftwareRendererString(renderer: string): boolean {
  return /SwiftShader|llvmpipe|softpipe|Software|Mesa OffScreen|Basic Render/i.test(renderer);
}

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const renderer = String(gl.getParameter(param) || '');
    if (isSoftwareRendererString(renderer)) return true;
    const fallback = String(gl.getParameter(gl.RENDERER) || '');
    return isSoftwareRendererString(fallback);
  } catch {
    return false;
  }
}

function probeSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl2') || canvas.getContext('webgl')) as
      | WebGLRenderingContext
      | WebGL2RenderingContext
      | null;
    if (!gl) return false;
    const sw = detectSoftwareGl(gl);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return sw;
  } catch {
    return false;
  }
}

function detectCompactDevice(): boolean {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /iPhone|iPad|iPod|Android|Mobile/i.test(ua) || Math.min(window.innerWidth, window.innerHeight) <= 500;
}

function normalizeKeyCode(e: KeyboardEvent): string {
  if (e.code) return e.code;
  const kc = e.keyCode || 0;
  if (kc === 37 || e.key === 'ArrowLeft' || e.key === 'Left') return 'ArrowLeft';
  if (kc === 38 || e.key === 'ArrowUp' || e.key === 'Up') return 'ArrowUp';
  if (kc === 39 || e.key === 'ArrowRight' || e.key === 'Right') return 'ArrowRight';
  if (kc === 40 || e.key === 'ArrowDown' || e.key === 'Down') return 'ArrowDown';
  if (kc === 13 || kc === 23 || e.key === 'Enter' || e.key === 'Select') return 'Enter';
  if (kc === 27 || kc === 461 || kc === 10009 || e.key === 'Escape' || e.key === 'GoBack' || e.key === 'BrowserBack') {
    return 'Escape';
  }
  if (kc === 8 || e.key === 'Backspace') return 'Backspace';
  if (kc === 32 || e.key === ' ') return 'Space';
  if (kc >= 48 && kc <= 57) return 'Digit' + String(kc - 48);
  return e.key || '';
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function wrapAngle(a: number): number {
  let r = (a + Math.PI) % (Math.PI * 2);
  if (r < 0) r += Math.PI * 2;
  return r - Math.PI;
}

function cloneSlots(slots: Array<InventorySlot | null>): Array<InventorySlot | null> {
  return slots.map((s) =>
    s
      ? {
          id: s.id,
          tier: s.tier,
          count: s.count,
          durability: s.durability,
          maxDurability: s.maxDurability,
        }
      : null,
  );
}

function cloneBag(bag: InventorySlot[]): InventorySlot[] {
  return bag.map((s) => ({
    id: s.id,
    tier: s.tier,
    count: s.count,
    durability: s.durability,
    maxDurability: s.maxDurability,
  }));
}

function formatCompass(yaw: number): string {
  // yaw = 0 faces North (-Z); positive yaw turns West (-X)
  const deg = (((-yaw * 180) / Math.PI) % 360 + 360) % 360;
  const dirs = ['Bắc', 'ĐB', 'Đông', 'ĐN', 'Nam', 'TN', 'Tây', 'TB'];
  return dirs[Math.round(deg / 45) % 8];
}

function formatTimeLabel(t: number): string {
  if (t >= 0.25 && t < 0.4) return 'Sáng';
  if (t >= 0.4 && t < 0.6) return 'Trưa';
  if (t >= 0.6 && t < 0.75) return 'Chiều';
  return 'Đêm';
}

function isNightTime(t: number): boolean {
  return t < 0.25 || t >= 0.75;
}

// Exact unit face templates extracted once from BoxGeometry(1,1,1) in [+X,-X,+Y,-Y,+Z,-Z] order
// Includes opposite-diagonal indices and per-vertex tangent signs for artifact-free Voxel Corner AO.
interface VoxelFaceTemplate {
  dx: number;
  dy: number;
  dz: number;
  nx: number;
  ny: number;
  nz: number;
  pos: Float32Array;   // 12 floats (4 vertices x 3)
  uv: Float32Array;    // 8 floats (4 vertices x 2)
  idx: number[];       // 6 indices (standard diagonal d0-d1)
  idxFlip: number[];   // 6 indices (flipped diagonal o0-o1 for smooth AO)
  diagA0: number;
  diagA1: number;
  diagB0: number;
  diagB1: number;
  t1x: Int8Array;
  t1y: Int8Array;
  t1z: Int8Array;
  t2x: Int8Array;
  t2y: Int8Array;
  t2z: Int8Array;
}

class MeshScratch {
  public pos: Float32Array;
  public nrm: Float32Array;
  public uv: Float32Array;
  public col: Float32Array;
  public idx: Uint32Array;
  public capacityFaces: number;
  public faceCount = 0;

  constructor(initialFaces: number) {
    this.capacityFaces = initialFaces;
    this.pos = new Float32Array(initialFaces * 12);
    this.nrm = new Float32Array(initialFaces * 12);
    this.uv = new Float32Array(initialFaces * 8);
    this.col = new Float32Array(initialFaces * 12);
    this.idx = new Uint32Array(initialFaces * 6);
  }

  public reset(): void {
    this.faceCount = 0;
  }

  public ensure(facesNeeded: number): void {
    if (facesNeeded <= this.capacityFaces) return;
    let nextCap = this.capacityFaces;
    while (nextCap < facesNeeded) nextCap *= 2;
    const nextPos = new Float32Array(nextCap * 12);
    nextPos.set(this.pos.subarray(0, this.faceCount * 12));
    const nextNrm = new Float32Array(nextCap * 12);
    nextNrm.set(this.nrm.subarray(0, this.faceCount * 12));
    const nextUv = new Float32Array(nextCap * 8);
    nextUv.set(this.uv.subarray(0, this.faceCount * 8));
    const nextCol = new Float32Array(nextCap * 12);
    nextCol.set(this.col.subarray(0, this.faceCount * 12));
    const nextIdx = new Uint32Array(nextCap * 6);
    nextIdx.set(this.idx.subarray(0, this.faceCount * 6));
    this.pos = nextPos;
    this.nrm = nextNrm;
    this.uv = nextUv;
    this.col = nextCol;
    this.idx = nextIdx;
    this.capacityFaces = nextCap;
  }
}

const FACE_SHADE = [0.95, 0.93, 1.0, 0.78, 0.92, 0.90] as const;
const AO_LEVELS = [0.64, 0.77, 0.89, 1.0] as const;

const VOXEL_FACES: VoxelFaceTemplate[] = (() => {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const posAttr = geo.attributes.position;
  const nrmAttr = geo.attributes.normal;
  const uvAttr = geo.attributes.uv;
  const index = geo.index!;
  const dirs: Array<[number, number, number]> = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ];

  const orientTriCcw = (
    p: Float32Array,
    nx: number,
    ny: number,
    nz: number,
    a: number,
    b: number,
    c: number,
  ): [number, number, number] => {
    const ux = p[b * 3] - p[a * 3];
    const uy = p[b * 3 + 1] - p[a * 3 + 1];
    const uz = p[b * 3 + 2] - p[a * 3 + 2];
    const vx = p[c * 3] - p[a * 3];
    const vy = p[c * 3 + 1] - p[a * 3 + 1];
    const vz = p[c * 3 + 2] - p[a * 3 + 2];
    const cx = uy * vz - uz * vy;
    const cy = uz * vx - ux * vz;
    const cz = ux * vy - uy * vx;
    return cx * nx + cy * ny + cz * nz >= 0 ? [a, b, c] : [a, c, b];
  };

  const out: VoxelFaceTemplate[] = [];
  for (let f = 0; f < 6; f++) {
    const grp = geo.groups[f];
    const seen = new Map<number, number>();
    const posArr: number[] = [];
    const uvArr: number[] = [];
    const localIdx: number[] = [];
    for (let k = grp.start; k < grp.start + grp.count; k++) {
      const vi = index.getX(k);
      let li = seen.get(vi);
      if (li === undefined) {
        li = posArr.length / 3;
        seen.set(vi, li);
        posArr.push(posAttr.getX(vi), posAttr.getY(vi), posAttr.getZ(vi));
        uvArr.push(uvAttr.getX(vi), uvAttr.getY(vi));
      }
      localIdx.push(li);
    }
    const firstV = index.getX(grp.start);
    const nx = nrmAttr.getX(firstV);
    const ny = nrmAttr.getY(firstV);
    const nz = nrmAttr.getZ(firstV);
    const fp = new Float32Array(posArr);

    // Determine diagonal (appears twice) vs opposite corners (appear once)
    const counts = [0, 0, 0, 0];
    for (let i = 0; i < localIdx.length; i++) counts[localIdx[i]]++;
    const diag: number[] = [];
    const opp: number[] = [];
    for (let v = 0; v < 4; v++) {
      if (counts[v] === 2) diag.push(v);
      else opp.push(v);
    }
    const d0 = diag[0] ?? 1;
    const d1 = diag[1] ?? 2;
    const o0 = opp[0] ?? 0;
    const o1 = opp[1] ?? 3;
    const tA = orientTriCcw(fp, nx, ny, nz, o0, o1, d0);
    const tB = orientTriCcw(fp, nx, ny, nz, o0, o1, d1);
    const idxFlip = [tA[0], tA[1], tA[2], tB[0], tB[1], tB[2]];

    const [dx, dy, dz] = dirs[f];
    const t1x = new Int8Array(4);
    const t1y = new Int8Array(4);
    const t1z = new Int8Array(4);
    const t2x = new Int8Array(4);
    const t2y = new Int8Array(4);
    const t2z = new Int8Array(4);
    for (let v = 0; v < 4; v++) {
      const sx = fp[v * 3] > 0 ? 1 : -1;
      const sy = fp[v * 3 + 1] > 0 ? 1 : -1;
      const sz = fp[v * 3 + 2] > 0 ? 1 : -1;
      if (dx !== 0) {
        t1y[v] = sy;
        t2z[v] = sz;
      } else if (dy !== 0) {
        t1x[v] = sx;
        t2z[v] = sz;
      } else {
        t1x[v] = sx;
        t2y[v] = sy;
      }
    }

    out.push({
      dx,
      dy,
      dz,
      nx,
      ny,
      nz,
      pos: fp,
      uv: new Float32Array(uvArr),
      idx: localIdx,
      idxFlip,
      diagA0: d0,
      diagA1: d1,
      diagB0: o0,
      diagB1: o1,
      t1x,
      t1y,
      t1z,
      t2x,
      t2y,
      t2z,
    });
  }
  geo.dispose();
  return out;
})();

function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    g.addColorStop(0, 'rgba(10, 16, 12, 0.56)');
    g.addColorStop(0.55, 'rgba(10, 16, 12, 0.26)');
    g.addColorStop(1, 'rgba(10, 16, 12, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export class SurvivalEngine {
  private readonly container: HTMLElement;
  private readonly callbacks: SurvivalEngineCallbacks;
  private readonly audio = new SoundEngine();
  private readonly isSoftwareGl: boolean;
  private readonly autoIsCompact: boolean;
  private readonly autoIsTv: boolean;
  private isCompact: boolean;
  private isTv: boolean;
  private readonly maxActiveMobs: number;
  private tvEnterDownMs = 0;

  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envRT: THREE.WebGLRenderTarget | null = null;

  private textures: TextureLibrary | null = null;
  private worldMats: WorldMaterialLibrary | null = null;
  private blockRes: BlockResources | null = null;
  private entityRes: EntityResources | null = null;

  // Lights & sky
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private ambientFill: THREE.AmbientLight;
  private playerLight: THREE.PointLight;
  private torchLights: THREE.PointLight[] = [];
  private sunMesh: THREE.Mesh;
  private moonMesh: THREE.Mesh;
  private skyMat: THREE.MeshBasicMaterial;
  private moonMat: THREE.MeshBasicMaterial;

  // World groups & chunk-local atlas meshes (1 draw call per chunk + true frustum culling)
  private worldGroup = new THREE.Group();
  private oceanGroup = new THREE.Group();
  private unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  private chunkMeshes = new Map<
    string,
    { opaque: THREE.Mesh | null; alpha: THREE.Mesh | null; cx: number; cz: number; dirty: boolean }
  >();
  private readonly opaqueScratch = new MeshScratch(16384);
  private readonly waterScratch = new MeshScratch(1024);
  private readonly glassScratch = new MeshScratch(512);
  private streamRadius = 2;
  private lastChunkX = Number.NaN;
  private lastChunkZ = Number.NaN;
  private chunkRingComplete = false;
  private mobSeq = 0;

  private torchStickGeo = new THREE.BoxGeometry(0.14, 0.56, 0.14);
  private torchCoalGeo = new THREE.BoxGeometry(0.16, 0.1, 0.16);
  private torchFlameOuterGeo = new THREE.ConeGeometry(0.11, 0.24, 6);
  private torchFlameInnerGeo = new THREE.ConeGeometry(0.06, 0.14, 5);
  private torchStickMesh: THREE.InstancedMesh | null = null;
  private torchCoalMesh: THREE.InstancedMesh | null = null;
  private torchFlameOuterMesh: THREE.InstancedMesh | null = null;
  private torchFlameInnerMesh: THREE.InstancedMesh | null = null;
  private torchSoulOuterMesh: THREE.InstancedMesh | null = null;
  private torchSoulInnerMesh: THREE.InstancedMesh | null = null;
  private torchRedOuterMesh: THREE.InstancedMesh | null = null;
  private torchRedInnerMesh: THREE.InstancedMesh | null = null;
  private torchWarmIndices: number[] = [];
  private torchSoulIndices: number[] = [];
  private torchRedIndices: number[] = [];
  private torchOffsets: Array<{ ox: number; oz: number }> = [];
  private torchLightTimer = 0;
  private lastTorchCamX = Number.NaN;
  private lastTorchCamY = Number.NaN;
  private lastTorchCamZ = Number.NaN;
  private cachedBiomeX = Number.NaN;
  private cachedBiomeZ = Number.NaN;
  private cachedBiomeId: BiomeId = 'plains';
  private cachedSurfX = Number.NaN;
  private cachedSurfZ = Number.NaN;
  private cachedSurfY = 30;

  private cloudGeo = new THREE.BoxGeometry(1, 1, 1);
  private cloudMesh: THREE.InstancedMesh | null = null;
  private clouds: CloudItem[] = [];

  // Aim outline & mining crack overlay
  private aimOutline: THREE.LineSegments;
  private crackMesh: THREE.Mesh;
  private crackMat: THREE.MeshBasicMaterial;

  // Player visuals (1P viewmodel + 3P rig)
  private viewmodelRoot = new THREE.Group();
  private viewmodelChild: THREE.Object3D | null = null;
  private viewmodelKey = '';
  private playerMesh: THREE.Group | null = null;
  private contactShadowGeo = new THREE.CircleGeometry(0.46, 16);
  private contactShadowTex: THREE.CanvasTexture | null = null;
  private contactShadowMat: THREE.MeshBasicMaterial | null = null;
  private playerShadow: THREE.Mesh | null = null;

  // Mobs, arrows, particles
  private mobs: MobActor[] = [];
  private mobGroup = new THREE.Group();
  private arrows: ArrowProjectile[] = [];
  private arrowGroup = new THREE.Group();
  private particles: Particle[] = [];
  private particleGeo = new THREE.BoxGeometry(1, 1, 1);
  private particleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  private particleMesh: THREE.InstancedMesh;
  private particleCursor = 0;
  private readonly dummy = new THREE.Object3D();
  private readonly tmpVec = new THREE.Vector3();

  // State
  private settings: GameSettings;
  private phase: EnginePhase = 'menu';
  private record: SavedWorldRecord;
  private world!: VoxelWorld;
  private edits: Record<string, number> = {};
  private openedChests = new Set<string>();
  private playerChests: Record<string, InventorySlot[]> = {};
  private hotbar: Array<InventorySlot | null> = new Array(HOTBAR_SIZE).fill(null);
  private bag: InventorySlot[] = [];
  private selectedSlot = 0;
  private cameraView: CameraView = 'first';
  private dayCount = 1;
  private timeOfDay = 0.36;
  private blocksMined = 0;
  private mobsDefeated = 0;
  private minedHungerAccum = 0;
  private elapsed = 0;
  private playGraceTimer = 12;
  private hostileSpawnTimer = 9;
  private dawnBurnTimer = 1.6;
  private lastIsNight = false;
  private furnace: FurnaceState = createInitialFurnaceState();
  private hitstopTimer = 0;
  private trauma = 0;
  private toastSeq = 0;
  private toast: { id: number; text: string; timer: number } | null = null;
  private hudDirty = true;
  private hudAccum = 0;
  private lastHudSig = '';
  private currentFps = 60;
  private fpsFrameCount = 0;
  private fpsWindowStart = 0;
  private fxThrottleTick = 0;
  private shadowFrameTick = 0;

  // Player physics
  private px = 0.5;
  private py = 31;
  private pz = 0.5;
  private vy = 0;
  private yaw = 0.08;
  private bowCooldown = 0;
  private pitch = -0.05;
  private stepSmoothY = 0;
  private bedSpawn: { x: number; y: number; z: number } | null = null;
  private hp = 20;
  private hunger = 20;
  private grounded = false;
  private inWater = false;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private flying = false;
  private sprintToggle = false;
  private lastSpaceTapMs = 0;
  private hurtAlpha = 0;
  private invulnTimer = 0;
  private stepDist = 0;
  private bobPhase = 0;
  private swingTimer = 0;
  private attackCooldown = 0;
  private hungerTimer = 0;
  private regenTimer = 0;
  private starveTimer = 0;
  private fallPeakY = 0;
  private wasGrounded = true;

  // Mining & direct touch raycast
  private aimHit: VoxelRayHit | null = null;
  private mineTargetKey = '';
  private mineProgress = 0;
  private mineSwingAccum = 0;
  private touchAimActive = false;
  private touchAimX = 0;
  private touchAimY = 0;
  private readonly pointerRaycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2();

  // Input
  private keys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchTurnX = 0;
  private touchTurnY = 0;
  private mineHeld = false;
  private mouseMineHeld = false;
  private dragActive = false;
  private dragMoved = false;
  private dragLastX = 0;
  private dragLastY = 0;
  private pointerLocked = false;
  private prevGpButtons: boolean[] = [];

  // Loop
  private disposed = false;
  private rafId = 0;
  private timerId = 0;
  private lastFrameMs = 0;
  private lastRenderMs = 0;
  private chunkBuildTick = 0;
  private resizeObserver: ResizeObserver | null = null;

  constructor(
    container: HTMLElement,
    initialRecord: SavedWorldRecord,
    settings: GameSettings,
    callbacks: SurvivalEngineCallbacks,
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.settings = {
      ...settings,
      fpsLimit: normalizeFpsLimit(settings.fpsLimit),
      chunkDistance: clampChunkDistance(settings.chunkDistance, 3),
      keybinds: normalizeKeybinds(settings.keybinds),
    };
    this.record = initialRecord;
    this.audio.setMuted(settings.muted);
    this.autoIsCompact = detectCompactDevice();
    this.autoIsTv = detectTvDevice();
    const profile = resolveDeviceProfile(this.settings.deviceMode, this.autoIsCompact, this.autoIsTv);
    this.isCompact = profile.isMobile;
    this.isTv = profile.isTv;
    const isLowPower = this.isCompact || this.isTv;
    this.maxActiveMobs = this.isTv ? 14 : this.isCompact ? 20 : MAX_ACTIVE_MOBS;

    this.scene = new THREE.Scene();
    this.scene.background = SKY_MORNING.clone();
    this.scene.fog = new THREE.Fog(SKY_MORNING.getHex(), 42, 124);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(66, w / h, 0.1, 220);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    this.viewmodelRoot.position.set(0.42, -0.34, -0.66);
    this.camera.add(this.viewmodelRoot);

    const probedSw = isLowPower ? false : probeSoftwareGl();
    const rendererOpts: THREE.WebGLRendererParameters = {
      antialias: !isLowPower && !probedSw,
      powerPreference: isLowPower ? 'default' : 'high-performance',
      stencil: false,
    };
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer(rendererOpts);
    } catch {
      try {
        renderer = new THREE.WebGL1Renderer(rendererOpts);
      } catch {
        this.isSoftwareGl = probedSw;
        this.sunLight = new THREE.DirectionalLight();
        this.hemiLight = new THREE.HemisphereLight();
        this.ambientFill = new THREE.AmbientLight();
        this.playerLight = new THREE.PointLight();
        this.skyMat = new THREE.MeshBasicMaterial();
        this.moonMat = new THREE.MeshBasicMaterial();
        this.sunMesh = new THREE.Mesh();
        this.moonMesh = new THREE.Mesh();
        this.aimOutline = new THREE.LineSegments();
        this.crackMat = new THREE.MeshBasicMaterial();
        this.crackMesh = new THREE.Mesh();
        this.particleMesh = new THREE.InstancedMesh(this.particleGeo, this.particleMat, 1);
        callbacks.onWebglError('Trình duyệt của bạn không hỗ trợ WebGL 3D.');
        return;
      }
    }

    this.renderer = renderer;
    const gl = renderer.getContext();
    this.isSoftwareGl = probedSw || detectSoftwareGl(gl);
    renderer.setPixelRatio(this.computePixelRatio(w, h));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    renderer.shadowMap.enabled = settings.graphics === 'high' && !this.isSoftwareGl;
    renderer.shadowMap.type = this.isTv || this.isCompact ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = !this.isTv;
    if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = true;
    renderer.domElement.className = 'block w-full h-full';
    container.appendChild(renderer.domElement);

    // Subtle PBR environment on desktop GPUs (skip on mobile/TV/software GL for fast, safe boot)
    if (!isLowPower && !this.isSoftwareGl) {
      try {
        const pmrem = new THREE.PMREMGenerator(renderer);
        const room = new RoomEnvironment();
        this.envRT = pmrem.fromScene(room, 0.04);
        this.scene.environment = this.envRT.texture;
        (this.scene as THREE.Scene & { environmentIntensity?: number }).environmentIntensity = 0.48;
        room.dispose();
        pmrem.dispose();
      } catch {
        // Continue safely with hemisphere + directional lighting
      }
    }

    // Shared procedural 256px texture atlas & PBR material library across all devices
    const lowMem = isLowPower || this.isSoftwareGl;
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    this.textures = createTextureLibrary(maxAniso, lowMem, false);
    this.worldMats = createWorldMaterials(this.textures, maxAniso, lowMem, settings.graphics === 'high');
    this.blockRes = createBlockResources(this.textures, lowMem);
    this.entityRes = createEntityResources(this.blockRes, lowMem, this.isTv);

    // Lights — crisp bright daylight + soft ambient fill so mobile & TV shine cleanly too!
    this.ambientFill = new THREE.AmbientLight(0xffffff, 0.24);
    this.scene.add(this.ambientFill);

    this.hemiLight = new THREE.HemisphereLight(0xdcf2ff, 0x94a872, 1.45);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff8e6, 2.35);
    this.sunLight.castShadow = settings.graphics === 'high' && !this.isSoftwareGl;
    const shadowSize = this.isTv || this.isCompact ? 768 : 1024;
    this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.sunLight.shadow.camera.near = 4;
    this.sunLight.shadow.camera.far = 110;
    const d = this.isTv ? 24 : 32;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0008;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.playerLight = new THREE.PointLight(0xffcf86, 0.35, 11, 1.7);
    this.scene.add(this.playerLight);

    for (let i = 0; i < MAX_TORCH_LIGHTS; i++) {
      const tl = new THREE.PointLight(0xff9c42, 0, 11, 1.8);
      this.scene.add(tl);
      this.torchLights.push(tl);
    }

    // Sun & moon orbs (fog-free so they stay luminous)
    this.skyMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4, fog: false });
    this.moonMat = new THREE.MeshBasicMaterial({ color: 0xdbe9ff, fog: false });
    this.sunMesh = new THREE.Mesh(new THREE.SphereGeometry(5.2, 14, 12), this.skyMat);
    this.moonMesh = new THREE.Mesh(new THREE.SphereGeometry(3.8, 14, 12), this.moonMat);
    this.scene.add(this.sunMesh);
    this.scene.add(this.moonMesh);

    // Aim block wireframe & mining progress overlay
    const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.008, 1.008, 1.008));
    this.aimOutline = new THREE.LineSegments(
      edgeGeo,
      new THREE.LineBasicMaterial({ color: 0x161a14, transparent: true, opacity: 0.78 }),
    );
    this.aimOutline.visible = false;
    this.scene.add(this.aimOutline);

    this.crackMat = new THREE.MeshBasicMaterial({
      color: 0x121512,
      transparent: true,
      opacity: 0,
      wireframe: true,
      depthWrite: false,
    });
    this.crackMesh = new THREE.Mesh(new THREE.BoxGeometry(1.016, 1.016, 1.016), this.crackMat);
    this.crackMesh.visible = false;
    this.scene.add(this.crackMesh);

    // Scene groups
    this.scene.add(this.oceanGroup);
    this.scene.add(this.worldGroup);
    this.scene.add(this.mobGroup);
    this.scene.add(this.arrowGroup);

    // Pooled instanced particles
    this.particleMesh = new THREE.InstancedMesh(this.particleGeo, this.particleMat, MAX_PARTICLES);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;
    this.particleMesh.count = MAX_PARTICLES;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0,
        life: 0, maxLife: 1, size: 0.12, color: new THREE.Color(0xffffff), active: false,
      });
      this.dummy.position.set(0, -999, 0);
      this.dummy.scale.set(0, 0, 0);
      this.dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, this.dummy.matrix);
      this.particleMesh.setColorAt(i, new THREE.Color(0xffffff));
    }
    this.scene.add(this.particleMesh);

    // Pooled skeleton arrows
    const shaftGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.72, 6);
    shaftGeo.rotateX(Math.PI / 2);
    const tipGeo = new THREE.ConeGeometry(0.06, 0.16, 6);
    tipGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < MAX_ARROWS; i++) {
      const g = new THREE.Group();
      const shaft = new THREE.Mesh(shaftGeo, this.worldMats.arrowShaft);
      const tip = new THREE.Mesh(tipGeo, this.worldMats.arrowTip);
      tip.position.z = 0.4;
      g.add(shaft, tip);
      g.visible = false;
      this.arrowGroup.add(g);
      this.arrows.push({ mesh: g, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, life: 0, active: false, fromPlayer: false, damage: 2 });
    }

    // Shared soft radial contact shadow disc for 3P player & mobs (grounds actors without GPU shadow maps)
    this.contactShadowGeo.rotateX(-Math.PI / 2);
    this.contactShadowTex = createContactShadowTexture();
    this.contactShadowMat = new THREE.MeshBasicMaterial({
      map: this.contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.9,
    });
    this.playerShadow = new THREE.Mesh(this.contactShadowGeo, this.contactShadowMat);
    this.playerShadow.scale.setScalar(1.1);
    this.playerShadow.visible = false;
    this.playerShadow.renderOrder = 1;
    this.scene.add(this.playerShadow);

    // 3rd-person player rig
    this.playerMesh = createEntityGroup('player', this.entityRes, 'diamond');
    this.playerMesh.scale.setScalar(1.28);
    this.playerMesh.visible = false;
    this.scene.add(this.playerMesh);

    // Allocate pooled torch InstancedMeshes once (zero per-chunk disposal/recreation)
    this.initTorchPools();

    // Load initial world & pre-warm WebGL shader programs once before starting loop
    this.loadWorld(initialRecord, false);
    this.bindEvents();
    this.lastFrameMs = performance.now();
    this.updateSkyAndLights(0);
    this.updateCamera(0);
    if (!this.isSoftwareGl) {
      try {
        renderer.compile(this.scene, this.camera);
      } catch {
        // Ignore optional shader pre-warm failure
      }
    }
    renderer.render(this.scene, this.camera);
    this.emitHud();
    this.scheduleNextFrame();
  }

  public loadWorld(record: SavedWorldRecord, renderNow = true): void {
    this.record = record;
    this.edits = { ...record.edits };
    this.openedChests = new Set(record.openedChests);
    this.playerChests = {};
    if (record.playerChests && typeof record.playerChests === 'object') {
      for (const [k, items] of Object.entries(record.playerChests)) {
        if (Array.isArray(items)) {
          this.playerChests[k] = items.map((s) => normalizeSlotDurability({ ...s }));
        }
      }
    }
    this.hotbar = cloneSlots(record.hotbar);
    while (this.hotbar.length < HOTBAR_SIZE) this.hotbar.push(null);
    this.bag = cloneBag(record.bag);
    this.selectedSlot = 0;
    this.dayCount = Math.max(1, record.dayCount || 1);
    this.timeOfDay = typeof record.timeOfDay === 'number' ? record.timeOfDay : 0.27;
    this.lastIsNight = isNightTime(this.timeOfDay);
    this.hostileSpawnTimer = 10;
    this.dawnBurnTimer = 1.6;
    this.furnace = record.furnace ? cloneFurnaceState(record.furnace) : createInitialFurnaceState();
    this.bedSpawn = record.bedSpawn ? { ...record.bedSpawn } : null;
    this.stepSmoothY = 0;
    this.blocksMined = record.blocksMined || 0;
    this.mobsDefeated = record.mobsDefeated || 0;
    this.flying = false;
    this.sprintToggle = false;
    this.hurtAlpha = 0;
    this.invulnTimer = 0;
    this.playGraceTimer = 12;
    this.toast = null;
    this.mineTargetKey = '';
    this.mineProgress = 0;
    this.cameraView = 'first';
    this.cachedBiomeX = Number.NaN;
    this.cachedSurfX = Number.NaN;
    this.lastTorchCamX = Number.NaN;
    this.streamRadius = this.isSoftwareGl
      ? Math.min(2, clampChunkDistance(this.settings.chunkDistance, 2))
      : clampChunkDistance(this.settings.chunkDistance, this.isCompact || this.isTv ? 2 : 3);
    this.lastChunkX = Number.NaN;
    this.lastChunkZ = Number.NaN;
    this.chunkRingComplete = false;

    this.world = generateWorld(
      {
        seed: record.seed,
        biome: record.biome,
        size: record.size,
        caves: record.caves,
        structures: record.structures,
      },
      this.streamRadius,
    );
    applyWorldEdits(this.world, this.edits);

    // Restore saved player position (supports negative world coords) or place safely at spawn
    if (
      record.player &&
      record.player.y >= 1 &&
      inWorldBounds(
        this.world,
        Math.floor(record.player.x),
        Math.min(this.world.sizeY - 1, Math.floor(record.player.y)),
        Math.floor(record.player.z),
      )
    ) {
      this.px = record.player.x;
      this.py = record.player.y;
      this.pz = record.player.z;
      this.yaw = record.player.yaw ?? this.world.spawn.yaw;
      this.pitch = clamp(record.player.pitch ?? -0.05, -1.42, 1.42);
      this.hp = clamp(record.player.hp ?? 20, 1, 20);
      this.hunger = clamp(record.player.hunger ?? 20, 0, 20);
      ensureChunksAround(this.world, this.px, this.pz, this.streamRadius);
      evictFarChunks(this.world, this.px, this.pz, this.streamRadius + 1);
      if (collidesAt(this.world, this.px, this.py, this.pz, PLAYER_HALF_W, PLAYER_HEIGHT)) {
        this.py = findSurfaceY(this.world, this.px, this.pz) + 1.05;
      }
      this.world.panoramaCenter = {
        x: this.px,
        y: Math.max(this.world.waterLevel + 1, this.py + 0.5),
        z: this.pz,
      };
    } else {
      this.px = this.world.spawn.x;
      this.py = this.world.spawn.y;
      this.pz = this.world.spawn.z;
      let bestYaw = this.world.spawn.yaw;
      let bestClear = -1;
      for (let i = 0; i < 8; i++) {
        const yaw = wrapAngle(this.world.spawn.yaw + (i * Math.PI) / 4);
        const fx = -Math.sin(yaw);
        const fz = -Math.cos(yaw);
        let clear = 0;
        for (let d = 1; d <= 8; d++) {
          if (collidesAt(this.world, this.px + fx * d, this.py + 0.15, this.pz + fz * d, 0.28, 1.45)) {
            break;
          }
          clear = d;
        }
        if (clear > bestClear) {
          bestClear = clear;
          bestYaw = yaw;
        }
        if (bestClear >= 6) break;
      }
      this.yaw = bestYaw;
      this.pitch = -0.04;
      this.hp = 20;
      this.hunger = 20;
    }
    this.lastChunkX = worldToChunk(this.px);
    this.lastChunkZ = worldToChunk(this.pz);
    this.chunkRingComplete = true;
    this.vy = 0;
    this.fallPeakY = this.py;

    this.applyStreamDistanceFog();

    this.clearAllChunkMeshes();
    this.syncAllChunkMeshes();
    this.rebuildTorches();
    this.rebuildOceanBorder();
    this.rebuildClouds();
    this.spawnInitialMobs();
    this.syncViewmodel();
    this.updateSkyAndLights(0);
    this.updateCamera(0);
    if (renderNow) {
      if (this.renderer && this.renderer.shadowMap.enabled) {
        this.renderer.shadowMap.needsUpdate = true;
      }
      this.renderer?.render(this.scene, this.camera);
    }
    this.hudDirty = true;
    this.emitHud();
  }

  public setPhase(phase: EnginePhase): void {
    this.phase = phase;
    if (phase !== 'playing') {
      this.clearInputs();
      if (document.pointerLockElement === this.renderer?.domElement) {
        document.exitPointerLock?.();
      }
    } else {
      this.playGraceTimer = Math.max(this.playGraceTimer, 6);
    }
    this.aimOutline.visible = false;
    this.crackMesh.visible = false;
    if (this.world && this.renderer) {
      this.updateSkyAndLights(0);
      this.updateCamera(0);
      this.renderer.render(this.scene, this.camera);
      this.hudDirty = true;
      this.emitHud();
    }
  }

  private applyStreamDistanceFog(): void {
    const horizon = this.streamRadius * CHUNK_SIZE;
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.near = Math.max(10, horizon * 0.55);
      this.scene.fog.far = Math.max(20, horizon * 1.05);
    }
    const desiredFar = Math.max(220, horizon * 1.45 + 64);
    if (Math.abs(this.camera.far - desiredFar) > 4) {
      this.camera.far = desiredFar;
      this.camera.updateProjectionMatrix();
    }
  }

  public updateSettings(next: GameSettings): void {
    const normalized: GameSettings = {
      ...next,
      fpsLimit: normalizeFpsLimit(next.fpsLimit),
      chunkDistance: clampChunkDistance(next.chunkDistance, this.streamRadius),
      keybinds: normalizeKeybinds(next.keybinds),
    };
    const gfxChanged = normalized.graphics !== this.settings.graphics;
    const prevRadius = this.streamRadius;
    const prevTv = this.isTv;
    this.settings = normalized;
    this.audio.setMuted(normalized.muted);

    const profile = resolveDeviceProfile(normalized.deviceMode, this.autoIsCompact, this.autoIsTv);
    this.isCompact = profile.isMobile;
    this.isTv = profile.isTv;
    if (prevTv !== this.isTv && this.renderer) {
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.24;
      this.renderer.shadowMap.type = this.isTv || this.isCompact ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
      this.renderer.shadowMap.autoUpdate = !this.isTv;
      const shadowSize = this.isTv || this.isCompact ? 768 : 1024;
      if (this.sunLight.shadow.mapSize.x !== shadowSize) {
        this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
        this.sunLight.shadow.map?.dispose();
        this.sunLight.shadow.map = null;
      }
      const d = this.isTv ? 24 : 32;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.camera.updateProjectionMatrix();
      const w = Math.max(1, this.container.clientWidth);
      const h = Math.max(1, this.container.clientHeight);
      this.renderer.setPixelRatio(this.computePixelRatio(w, h));
      this.renderer.setSize(w, h);
      if (this.renderer.shadowMap.enabled) this.renderer.shadowMap.needsUpdate = true;
    }

    const targetRadius = this.isSoftwareGl
      ? Math.min(2, normalized.chunkDistance)
      : normalized.chunkDistance;
    if (targetRadius !== prevRadius && this.world) {
      this.streamRadius = targetRadius;
      this.applyStreamDistanceFog();
      this.chunkRingComplete = false;
      if (targetRadius < prevRadius) {
        if (evictFarChunks(this.world, this.px, this.pz, this.streamRadius + 1)) {
          this.pruneEvictedChunkMeshes();
          this.rebuildTorches();
        }
      }
      this.hudDirty = true;
    }

    if (gfxChanged && this.renderer) {
      const enable = normalized.graphics === 'high' && !this.isSoftwareGl;
      this.renderer.shadowMap.enabled = enable;
      this.sunLight.castShadow = enable;
      this.worldMats?.setBumpEnabled(normalized.graphics === 'high');
      this.updateChunkShadowCasters();
      if (enable) this.renderer.shadowMap.needsUpdate = true;
    }
  }

  public exportSnapshot(): SavedWorldRecord {
    const savedChests: Record<string, InventorySlot[]> = {};
    for (const [k, items] of Object.entries(this.playerChests)) {
      savedChests[k] = cloneBag(items);
    }
    return {
      ...this.record,
      updatedAt: Date.now(),
      dayCount: this.dayCount,
      timeOfDay: Number(this.timeOfDay.toFixed(4)),
      blocksMined: this.blocksMined,
      mobsDefeated: this.mobsDefeated,
      player: {
        x: Number(this.px.toFixed(2)),
        y: Number(this.py.toFixed(2)),
        z: Number(this.pz.toFixed(2)),
        yaw: Number(this.yaw.toFixed(3)),
        pitch: Number(this.pitch.toFixed(3)),
        hp: Math.round(this.hp),
        hunger: Math.round(this.hunger),
      },
      hotbar: cloneSlots(this.hotbar),
      bag: cloneBag(this.bag),
      edits: { ...this.edits },
      openedChests: Array.from(this.openedChests),
      playerChests: savedChests,
      furnace: cloneFurnaceState(this.furnace),
      bedSpawn: this.bedSpawn ? { ...this.bedSpawn } : null,
    };
  }

  public respawn(): void {
    const useBed =
      this.bedSpawn !== null &&
      inWorldBounds(
        this.world,
        Math.floor(this.bedSpawn.x),
        Math.min(this.world.sizeY - 1, Math.max(1, Math.floor(this.bedSpawn.y))),
        Math.floor(this.bedSpawn.z),
      );
    const targetX = useBed ? this.bedSpawn!.x : this.world.spawn.x;
    const targetZ = useBed ? this.bedSpawn!.z : this.world.spawn.z;
    this.px = targetX;
    this.pz = targetZ;

    // Ensure destination chunks are loaded even if player died far across the 3000m world
    this.syncStreamedChunks(true);

    if (useBed && !collidesAt(this.world, targetX, this.bedSpawn!.y, targetZ, PLAYER_HALF_W, PLAYER_HEIGHT)) {
      this.py = this.bedSpawn!.y;
    } else {
      this.py = findSurfaceY(this.world, targetX, targetZ) + 1.05;
    }
    this.vy = 0;
    this.stepSmoothY = 0;
    this.yaw = this.world.spawn.yaw;
    this.pitch = -0.04;
    this.hp = 20;
    this.hunger = 20;
    this.hurtAlpha = 0;
    this.invulnTimer = 2.0;
    this.playGraceTimer = 10;
    this.fallPeakY = this.py;

    // Keep inventory completely intact on death; push nearby hostiles away safely
    for (const m of this.mobs) {
      if (m.alive && m.hostile && Math.hypot(m.x - this.px, m.z - this.pz) < 10) {
        m.aggro = false;
        m.x = clamp(m.x + (m.x >= this.px ? 9 : -9), this.world.minX + 4, this.world.maxX - 4);
        m.z = clamp(m.z + (m.z >= this.pz ? 9 : -9), this.world.minZ + 4, this.world.maxZ - 4);
        m.y = findSurfaceY(this.world, m.x, m.z) + 1;
      }
    }
    this.setPhase('playing');
    this.pushToast(
      useBed
        ? 'Đã hồi sinh tại giường · Giữ nguyên toàn bộ đồ'
        : 'Đã hồi sinh · Giữ nguyên toàn bộ đồ',
    );
  }

  public selectSlot(index: number): void {
    const clamped = ((index % HOTBAR_SIZE) + HOTBAR_SIZE) % HOTBAR_SIZE;
    if (clamped === this.selectedSlot) return;
    this.selectedSlot = clamped;
    this.mineProgress = 0;
    this.mineTargetKey = '';
    this.syncViewmodel();
    this.audio.playUiTick();
    this.hudDirty = true;
    this.emitHud();
  }

  public equipBagItem(bagIndex: number): void {
    const item = this.bag[bagIndex];
    if (!item) return;
    const current = this.hotbar[this.selectedSlot];
    this.hotbar[this.selectedSlot] = { ...item };
    if (current) {
      this.bag[bagIndex] = current;
    } else {
      this.bag.splice(bagIndex, 1);
    }
    this.syncViewmodel();
    this.audio.playUiTick();
    this.hudDirty = true;
    this.emitHud();
  }

  public equipCreativeAsset(id: AssetId, tier?: ToolTier): void {
    this.hotbar[this.selectedSlot] = {
      id,
      tier,
      count: tier ? 1 : 64,
    };
    this.syncViewmodel();
    this.audio.playUiTick();
    this.hudDirty = true;
    this.emitHud();
  }

  public dropHotbarItem(slotIdx: number, all = false): void {
    const dropped = dropItemFromHotbar(this.hotbar, slotIdx, all ? 'all' : 'one');
    if (!dropped) return;
    this.audio.playUiTick();
    this.spawnParticles(
      this.px - Math.sin(this.yaw) * 1.1,
      this.py + 1.1,
      this.pz - Math.cos(this.yaw) * 1.1,
      0xe6decb,
      5,
      1.8,
    );
    this.pushToast(`Đã vứt ${dropped.count} ${getSlotDisplayName(dropped)}`);
    this.syncViewmodel();
    this.hudDirty = true;
    this.emitHud();
  }

  public dropBagItem(bagIndex: number, all = false): void {
    const dropped = dropItemFromBag(this.bag, bagIndex, all ? 'all' : 'one');
    if (!dropped) return;
    this.audio.playUiTick();
    this.pushToast(`Đã vứt ${dropped.count} ${getSlotDisplayName(dropped)}`);
    this.syncViewmodel();
    this.hudDirty = true;
    this.emitHud();
  }

  public depositToChest(
    chestKey: string,
    source: 'hotbar' | 'bag',
    index: number,
    all = false,
  ): InventorySlot[] {
    if (!this.playerChests[chestKey]) {
      this.playerChests[chestKey] = [];
    }
    const list = this.playerChests[chestKey];
    const moved = depositSlotToChest(this.hotbar, this.bag, list, source, index, all ? 'all' : 'one');
    if (moved) {
      this.audio.playUiTick();
      this.syncViewmodel();
      this.hudDirty = true;
      this.emitHud();
    }
    return cloneBag(list);
  }

  public withdrawFromChest(
    chestKey: string,
    chestIndex: number,
    all = false,
  ): InventorySlot[] {
    if (!this.playerChests[chestKey]) {
      this.playerChests[chestKey] = [];
    }
    const list = this.playerChests[chestKey];
    const moved = withdrawSlotFromChest(this.hotbar, this.bag, list, chestIndex, all ? 'all' : 'one');
    if (moved) {
      this.audio.playUiTick();
      this.syncViewmodel();
      this.hudDirty = true;
      this.emitHud();
    }
    return cloneBag(list);
  }

  public toggleSprint(): void {
    this.sprintToggle = !this.sprintToggle;
    this.audio.playUiTick();
    this.hudDirty = true;
    this.emitHud();
  }

  public setSprint(active: boolean): void {
    if (this.sprintToggle === active) return;
    this.sprintToggle = active;
    this.hudDirty = true;
    this.emitHud();
  }

  public craftByKey(recipeKey: string): boolean {
    const recipe = CRAFT_RECIPES.find((r) => r.key === recipeKey);
    if (!recipe) return false;
    const ok = craftRecipe(recipe, this.hotbar, this.bag, this.record.mode);
    if (ok) {
      this.audio.playCraft();
      this.syncViewmodel();
      this.pushToast(`Đã chế tạo ${getSlotDisplayName({ ...recipe.out })}`);
      this.hudDirty = true;
      this.emitHud();
    }
    return ok;
  }

  public addFurnaceFuel(id: AssetId): boolean {
    const val = FUEL_VALUES[id];
    if (!val) return false;
    if (this.record.mode === 'survival') {
      if (!consumeItemFromInventory(this.hotbar, this.bag, id, 1)) return false;
    }
    this.furnace.fuelUnits += val;
    this.audio.playUiTick();
    this.syncViewmodel();
    this.hudDirty = true;
    this.emitHud();
    return true;
  }

  public startFurnaceSmelt(recipeKey: string): boolean {
    const recipe = SMELT_RECIPES.find((r) => r.key === recipeKey);
    if (!recipe) return false;
    if (this.furnace.outputId && this.furnace.outputId !== recipe.outputId && this.furnace.outputCount > 0) {
      this.pushToast('Nhận thành phẩm trong lò trước khi đổi món');
      this.emitHud();
      return false;
    }
    if (this.furnace.recipeKey && this.furnace.recipeKey !== recipeKey && this.furnace.queuedCount > 0) {
      this.pushToast('Lò đang nung món khác');
      this.emitHud();
      return false;
    }
    if (this.record.mode === 'survival') {
      if (!consumeItemFromInventory(this.hotbar, this.bag, recipe.inputId, 1)) return false;
    }
    this.furnace.recipeKey = recipeKey;
    this.furnace.queuedCount += 1;
    // Auto-add a little starter fuel if creative mode
    if (this.record.mode === 'creative' && this.furnace.fuelUnits <= 0) {
      this.furnace.fuelUnits = 8;
    }
    this.audio.playCraft();
    this.syncViewmodel();
    this.hudDirty = true;
    this.emitHud();
    return true;
  }

  public collectFurnaceOutput(): boolean {
    if (!this.furnace.outputId || this.furnace.outputCount <= 0) return false;
    addItemToInventory(this.hotbar, this.bag, this.furnace.outputId, this.furnace.outputCount);
    this.pushToast(`Nhận ${this.furnace.outputCount} ${ASSET_MAP[this.furnace.outputId].shortName}`);
    this.furnace.outputId = null;
    this.furnace.outputCount = 0;
    this.audio.playCraft();
    this.syncViewmodel();
    this.hudDirty = true;
    this.emitHud();
    return true;
  }

  public restUntilMorning(fromBed = false): void {
    if (!isNightTime(this.timeOfDay)) return;
    this.timeOfDay = 0.26;
    this.lastIsNight = false;
    this.dayCount += 1;
    if (this.record.mode === 'survival') {
      this.hp = fromBed ? 20 : Math.min(20, this.hp + 6);
    }
    // Clear surface night hostiles near player on morning rest
    for (const m of this.mobs) {
      if (!m.alive || !m.hostile) continue;
      const surf = findSurfaceY(this.world, m.x, m.z);
      if (m.y >= surf - 0.5 && Math.hypot(m.x - this.px, m.z - this.pz) < 28) {
        m.alive = false;
        m.koTimer = 0.1;
        m.mesh.visible = false;
        m.shadow.visible = false;
      }
    }
    this.audio.playCraft();
    this.pushToast(
      fromBed
        ? `Ngủ ngon qua đêm · Ngày ${this.dayCount} (đầy máu)`
        : `Đã chuyển sang sáng · Ngày ${this.dayCount}`,
    );
    this.hudDirty = true;
    this.emitHud();
  }

  public toggleCameraView(): void {
    this.cameraView = this.cameraView === 'first' ? 'third' : 'first';
    this.audio.playUiTick();
    this.hudDirty = true;
    this.emitHud();
  }

  public setMoveAxis(x: number, y: number): void {
    this.touchMoveX = clamp(x, -1, 1);
    this.touchMoveY = clamp(y, -1, 1);
  }

  public setTurnAxis(x: number, y: number): void {
    this.touchTurnX = clamp(x, -1, 1);
    this.touchTurnY = clamp(y, -1, 1);
  }

  public addLookDelta(dx: number, dy: number): void {
    if (this.phase !== 'playing') return;
    const sens = 0.0028 * this.settings.sensitivity;
    this.yaw = wrapAngle(this.yaw - dx * sens);
    this.pitch = clamp(this.pitch - dy * sens, -1.42, 1.42);
  }

  public setMineHeld(held: boolean): void {
    const was = this.mineHeld;
    this.mineHeld = held;
    if (held && !was && this.phase === 'playing') {
      this.audio.unlock();
      this.tryMeleeAttack();
    }
    if (!held && !this.mouseMineHeld) {
      this.mineProgress = 0;
      this.mineTargetKey = '';
      this.crackMesh.visible = false;
    }
  }

  public triggerUse(): void {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    this.performUseOrPlace();
  }

  private getRaycastOrigin(): { x: number; y: number; z: number } {
    if (this.cameraView === 'first') {
      return { x: this.px, y: this.py + this.stepSmoothY + EYE_HEIGHT, z: this.pz };
    }
    return {
      x: this.camera.position.x,
      y: this.camera.position.y,
      z: this.camera.position.z,
    };
  }

  private raycastFromScreen(clientX: number, clientY: number, maxDist = 6.5): VoxelRayHit | null {
    const canvas = this.renderer?.domElement;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    this.pointerNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.pointerRaycaster.setFromCamera(this.pointerNdc, this.camera);
    const o = this.pointerRaycaster.ray.origin;
    const d = this.pointerRaycaster.ray.direction;
    return raycastVoxel(this.world, o.x, o.y, o.z, d.x, d.y, d.z, this.cameraView === 'third' ? maxDist + 4.5 : maxDist);
  }

  private findMobAtScreen(clientX: number, clientY: number, maxDist = 4.6): MobActor | null {
    const canvas = this.renderer?.domElement;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    this.pointerNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.pointerRaycaster.setFromCamera(this.pointerNdc, this.camera);
    const ray = this.pointerRaycaster.ray;
    let best: MobActor | null = null;
    let bestDist = this.cameraView === 'third' ? maxDist + 4.2 : maxDist;
    const center = this.tmpVec;
    for (const m of this.mobs) {
      if (!m.alive) continue;
      center.set(m.x, m.y + m.height * 0.55, m.z);
      const dist = ray.origin.distanceTo(center);
      if (dist > bestDist) continue;
      const perp = ray.distanceToPoint(center);
      const hitRadius = Math.max(m.halfW + 0.42, m.height * 0.58);
      if (perp <= hitRadius) {
        best = m;
        bestDist = dist;
      }
    }
    return best;
  }

  /**
   * Smart direct tap on the 3D world (mobile touch / direct click):
   * - Tap mob → attack immediately
   * - Tap Chest / Crafting Table / Furnace / TNT → open / ignite immediately
   * - Tap holding food/potion → eat/drink
   * - Tap block face holding block/torch → place block directly where touched!
   */
  public handleCanvasTap(clientX: number, clientY: number): void {
    if (this.phase !== 'playing') return;
    this.audio.unlock();

    // 1. Direct tap on mob → feed wolf if holding apple/bread, otherwise attack!
    const tappedMob = this.findMobAtScreen(clientX, clientY);
    if (tappedMob) {
      const held = this.hotbar[this.selectedSlot];
      if (
        tappedMob.id === 'wolf' &&
        !tappedMob.tamed &&
        held &&
        (held.id === 'apple' || held.id === 'bread')
      ) {
        this.tameWolf(tappedMob, held);
        return;
      }
      if (this.attackCooldown <= 0) {
        const dmg = getAttackDamage(held);
        this.swingTimer = 0.28;
        this.attackCooldown = 0.34;
        this.hitstopTimer = 0.032;
        this.damageMob(tappedMob, dmg, tappedMob.x - this.px, tappedMob.z - this.pz);
        this.consumeToolDurability(1);
        return;
      }
    }

    // 2. If holding bow and aiming past close functional blocks, shoot arrow!
    const heldNow = this.hotbar[this.selectedSlot];
    const hit = this.raycastFromScreen(clientX, clientY);
    const isFunctionalBlock =
      hit &&
      (hit.voxel === BLOCK_TO_VOXEL.chest ||
        hit.voxel === BLOCK_TO_VOXEL.crafting_table ||
        hit.voxel === BLOCK_TO_VOXEL.furnace ||
        hit.voxel === VOXEL_BED ||
        hit.voxel === BLOCK_TO_VOXEL.tnt);
    if (heldNow && heldNow.id === 'bow' && !isFunctionalBlock) {
      this.firePlayerArrow(clientX, clientY);
      return;
    }

    // 3. Direct raycast hit from exact tap coordinate
    if (hit) {
      this.aimHit = hit;
      this.performUseOrPlace(hit);
      return;
    }

    // 4. Fallback: eat/drink if holding food
    this.performUseOrPlace(null);
  }

  public startTouchMine(clientX: number, clientY: number): void {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    this.touchAimActive = true;
    this.touchAimX = clientX;
    this.touchAimY = clientY;
    this.mineHeld = true;
    const hit = this.raycastFromScreen(clientX, clientY);
    if (hit) {
      const isBed = hit.voxel === VOXEL_BED;
      this.aimHit = hit;
      this.aimOutline.visible = true;
      this.aimOutline.position.set(hit.x + 0.5, isBed ? hit.y + 0.28 : hit.y + 0.5, hit.z + 0.5);
      this.aimOutline.scale.set(isBed ? 0.98 : 1, isBed ? 0.58 : 1, 1);
    }
  }

  public moveTouchMine(clientX: number, clientY: number): void {
    if (!this.touchAimActive) return;
    this.touchAimX = clientX;
    this.touchAimY = clientY;
  }

  public stopTouchMine(): void {
    this.touchAimActive = false;
    this.mineHeld = false;
    if (!this.mouseMineHeld) {
      this.mineProgress = 0;
      this.mineTargetKey = '';
      this.crackMesh.visible = false;
    }
  }

  private consumeToolDurability(amount = 1): void {
    if (this.record.mode !== 'survival') return;
    const held = this.hotbar[this.selectedSlot];
    if (!held) return;
    const isTool = held.id === 'pickaxe' || held.id === 'axe' || held.id === 'sword' || held.id === 'shovel';
    if (!isTool) return;
    const { broken } = damageToolSlot(held, amount);
    if (broken) {
      const brokenName = getSlotDisplayName(held);
      this.hotbar[this.selectedSlot] = null;
      this.audio.playBlock('wood', 'break');
      this.pushToast(`${brokenName} đã hỏng!`);
      this.syncViewmodel();
    }
    this.hudDirty = true;
  }

  public triggerJump(): void {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    this.jumpBufferTimer = 0.14;
    if (this.record.mode === 'creative') {
      const now = performance.now();
      if (now - this.lastSpaceTapMs < 290) {
        this.flying = !this.flying;
        this.vy = 0;
        this.hudDirty = true;
        this.emitHud();
      }
      this.lastSpaceTapMs = now;
    }
  }

  public toggleFly(): void {
    if (this.record.mode !== 'creative') return;
    this.flying = !this.flying;
    this.vy = 0;
    this.audio.playUiTick();
    this.hudDirty = true;
    this.emitHud();
  }

  public playUiTick(): void {
    this.audio.playUiTick();
  }

  public getHudSnapshot(): HudSnapshot {
    const held = this.hotbar[this.selectedSlot];
    let aimLabel = '';
    if (this.aimHit) {
      if (this.aimHit.voxel === VOXEL_TORCH) aimLabel = 'Đuốc Sáng';
      else if (this.aimHit.voxel === VOXEL_SOUL_TORCH) aimLabel = 'Đuốc Linh Hồn';
      else if (this.aimHit.voxel === VOXEL_RED_TORCH) aimLabel = 'Đuốc Hầm Ngục';
      else if (this.aimHit.voxel === VOXEL_BED) {
        aimLabel = isNightTime(this.timeOfDay) ? 'Giường Ngủ (Ngủ)' : 'Giường Ngủ (Lưu hồi sinh)';
      } else if (this.aimHit.voxel === VOXEL_BEDROCK) aimLabel = 'Đá Nền';
      else {
        const bid = VOXEL_TO_BLOCK[this.aimHit.voxel];
        if (bid) {
          aimLabel = BLOCK_MAP[bid].name;
          if (bid === 'chest') aimLabel += ' (Mở)';
          else if (bid === 'crafting_table') aimLabel += ' (Chế tạo)';
          else if (bid === 'furnace') aimLabel += ' (Lò nung)';
          else if (bid === 'tnt') aimLabel += ' (Kích nổ)';
        }
      }
    }

    let hostilesNearby = 0;
    for (const m of this.mobs) {
      if (m.alive && m.hostile && Math.hypot(m.x - this.px, m.z - this.pz) < 18) {
        hostilesNearby++;
      }
    }

    const playerLightLevel = computeLightLevel(this.world, this.px, this.py + 1, this.pz, isNightTime(this.timeOfDay));
    const biomeId = getBiomeAtWorld(this.world, this.px, this.pz);

    return {
      worldName: this.record.name,
      seedText: this.record.seedText,
      mode: this.record.mode,
      hp: Math.round(this.hp),
      maxHp: 20,
      hunger: Math.round(this.hunger),
      maxHunger: 20,
      dayCount: this.dayCount,
      timeOfDay: this.timeOfDay,
      timeLabel: formatTimeLabel(this.timeOfDay),
      isNight: isNightTime(this.timeOfDay),
      lightLevel: playerLightLevel,
      hostilesNearby,
      fps: this.currentFps,
      biomeName: BIOME_LABELS[biomeId].name,
      compassLabel: formatCompass(this.yaw),
      coords: { x: Math.floor(this.px), y: Math.floor(this.py), z: Math.floor(this.pz) },
      selectedSlot: this.selectedSlot,
      hotbar: cloneSlots(this.hotbar),
      bag: cloneBag(this.bag),
      furnace: cloneFurnaceState(this.furnace),
      activeItemName: getSlotDisplayName(held),
      aimLabel,
      cameraView: this.cameraView,
      flying: this.flying,
      sprinting: this.sprintToggle,
      mineProgress: this.mineProgress,
      blocksMined: this.blocksMined,
      mobsDefeated: this.mobsDefeated,
      hurtAlpha: this.hurtAlpha,
      toast: this.toast ? { id: this.toast.id, text: this.toast.text } : null,
      pointerLocked: this.pointerLocked,
    };
  }

  private pushToast(text: string): void {
    this.toast = { id: ++this.toastSeq, text, timer: 2.4 };
    this.hudDirty = true;
  }

  private emitHud(): void {
    this.hudDirty = false;
    this.hudAccum = 0;
    this.callbacks.onHudUpdate(this.getHudSnapshot());
  }

  // ===========================================================================
  // Chunk-Local Texture-Atlas Mesher (Zero GC + Frustum Culled + Corner AO)
  // ===========================================================================
  private isChunkShadowCaster(cx: number, cz: number): boolean {
    if (!this.sunLight.castShadow) return false;
    const pcx = Number.isNaN(this.lastChunkX) ? worldToChunk(this.px) : this.lastChunkX;
    const pcz = Number.isNaN(this.lastChunkZ) ? worldToChunk(this.pz) : this.lastChunkZ;
    return Math.abs(cx - pcx) <= 2 && Math.abs(cz - pcz) <= 2;
  }

  private updateChunkShadowCasters(): void {
    for (const entry of this.chunkMeshes.values()) {
      if (entry.opaque) {
        entry.opaque.castShadow = this.isChunkShadowCaster(entry.cx, entry.cz);
      }
    }
  }

  private clearAllChunkMeshes(): void {
    for (const entry of this.chunkMeshes.values()) {
      if (entry.opaque) {
        this.worldGroup.remove(entry.opaque);
        entry.opaque.geometry.dispose();
      }
      if (entry.alpha) {
        this.worldGroup.remove(entry.alpha);
        entry.alpha.geometry.dispose();
      }
    }
    this.chunkMeshes.clear();
  }

  private pruneEvictedChunkMeshes(): void {
    for (const [key, entry] of this.chunkMeshes) {
      if (!this.world.chunks.has(key)) {
        if (entry.opaque) {
          this.worldGroup.remove(entry.opaque);
          entry.opaque.geometry.dispose();
        }
        if (entry.alpha) {
          this.worldGroup.remove(entry.alpha);
          entry.alpha.geometry.dispose();
        }
        this.chunkMeshes.delete(key);
      }
    }
  }

  private markChunkDirty(cx: number, cz: number): void {
    const key = chunkKey(cx, cz);
    const entry = this.chunkMeshes.get(key);
    if (entry) {
      entry.dirty = true;
    }
  }

  private syncAllChunkMeshes(): void {
    for (const chunk of this.world.chunks.values()) {
      this.buildChunkMesh(chunk);
    }
    this.pruneEvictedChunkMeshes();
  }

  private buildChunkMesh(chunk: WorldChunk): void {
    if (!this.worldMats) return;
    const { cx, cz, key, data } = chunk;
    const { sizeY, chunks } = this.world;
    const glassV = BLOCK_TO_VOXEL.glass;
    const { voxelAtlasSlots, atlasSlotUVs, atlasOpaqueMat, waterMat, glassMat } = this.worldMats;

    // Cache 3x3 chunk data neighborhood once so voxel & corner-AO lookups stay zero-allocation
    const nbrs: Array<Uint8Array | null> = new Array(9).fill(null);
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        nbrs[(dz + 1) * 3 + (dx + 1)] =
          dx === 0 && dz === 0 ? data : chunks.get(chunkKey(cx + dx, cz + dz))?.data ?? null;
      }
    }

    const getV = (lx: number, y: number, lz: number): number => {
      if (y < 0) return VOXEL_BEDROCK;
      if (y >= sizeY) return VOXEL_AIR;
      let cxOff = 1;
      let czOff = 1;
      let rx = lx;
      let rz = lz;
      if (rx < 0) { cxOff = 0; rx += 16; }
      else if (rx >= 16) { cxOff = 2; rx -= 16; }
      if (rz < 0) { czOff = 0; rz += 16; }
      else if (rz >= 16) { czOff = 2; rz -= 16; }
      const d = nbrs[czOff * 3 + cxOff];
      return d ? d[(y * 16 + rz) * 16 + rx] : VOXEL_AIR;
    };

    const isOccluding = (lx: number, y: number, lz: number): number => {
      const nv = getV(lx, y, lz);
      return nv !== VOXEL_AIR &&
        nv !== VOXEL_WATER &&
        nv !== glassV &&
        nv !== VOXEL_BED &&
        !isTorchVoxel(nv)
        ? 1
        : 0;
    };

    const op = this.opaqueScratch;
    const wa = this.waterScratch;
    const gl = this.glassScratch;
    op.reset();
    wa.reset();
    gl.reset();

    const aoCorners = [1, 1, 1, 1];
    const aoVals = [3, 3, 3, 3];

    for (let y = 0; y < sizeY; y++) {
      const yOff = y * 256;
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const zOff = yOff + lz * 16;
        for (let lx = 0; lx < CHUNK_SIZE; lx++) {
          const v = data[zOff + lx];
          if (v === VOXEL_AIR || isTorchVoxel(v)) continue;

          const isWater = v === VOXEL_WATER;
          const isGlass = v === glassV;
          const isBed = v === VOXEL_BED;
          const scaleX = isBed ? 0.96 : 1;
          const scaleY = isWater ? 0.84 : isBed ? 0.56 : 1;
          const scaleZ = isBed ? 0.98 : 1;
          const offsetY = isWater ? 0.42 : isBed ? 0.28 : 0.5;
          const bcx = lx + 0.5;
          const bcy = y + offsetY;
          const bcz = lz + 0.5;
          const slotBase = v * 6;

          for (let f = 0; f < 6; f++) {
            const ft = VOXEL_FACES[f];
            const ny = y + ft.dy;
            if (!isBed && ny < 0) continue;

            const nx = lx + ft.dx;
            const nz = lz + ft.dz;
            if (!isBed) {
              const nv = getV(nx, ny, nz);
              if (nv !== VOXEL_AIR && !isTorchVoxel(nv) && nv !== VOXEL_BED) {
                if (isWater) {
                  if (nv === VOXEL_WATER || nv !== glassV) continue;
                } else if (isGlass) {
                  if (nv === glassV || nv !== VOXEL_WATER) continue;
                } else {
                  if (nv !== VOXEL_WATER && nv !== glassV) continue;
                }
              }
            }

            if (isWater || isGlass) {
              const target = isWater ? wa : gl;
              const fi = target.faceCount;
              target.ensure(fi + 1);
              const vBase = fi * 4;
              const fp = ft.pos;
              const fu = ft.uv;
              let pOff = vBase * 3;
              let uOff = vBase * 2;
              for (let vi = 0; vi < 4; vi++) {
                const p3 = vi * 3;
                const u2 = vi * 2;
                target.pos[pOff] = bcx + fp[p3] * scaleX;
                target.pos[pOff + 1] = bcy + fp[p3 + 1] * scaleY;
                target.pos[pOff + 2] = bcz + fp[p3 + 2] * scaleZ;
                target.nrm[pOff] = ft.nx;
                target.nrm[pOff + 1] = ft.ny;
                target.nrm[pOff + 2] = ft.nz;
                target.uv[uOff] = fu[u2];
                target.uv[uOff + 1] = fu[u2 + 1];
                pOff += 3;
                uOff += 2;
              }
              let iOff = fi * 6;
              const fiArr = ft.idx;
              for (let ii = 0; ii < 6; ii++) {
                target.idx[iOff++] = vBase + fiArr[ii];
              }
              target.faceCount = fi + 1;
              continue;
            }

            const slot = voxelAtlasSlots[slotBase + f];
            if (slot < 0) continue;
            const s4 = slot * 4;
            const u0 = atlasSlotUVs[s4];
            const vBot = atlasSlotUVs[s4 + 1];
            const u1 = atlasSlotUVs[s4 + 2];
            const vTop = atlasSlotUVs[s4 + 3];

            const fi = op.faceCount;
            op.ensure(fi + 1);
            const vBase = fi * 4;
            const fp = ft.pos;
            const fu = ft.uv;
            const shade = FACE_SHADE[f];
            let pOff = vBase * 3;
            let uOff = vBase * 2;

            for (let vi = 0; vi < 4; vi++) {
              const p3 = vi * 3;
              const u2 = vi * 2;
              op.pos[pOff] = bcx + fp[p3] * scaleX;
              op.pos[pOff + 1] = bcy + fp[p3 + 1] * scaleY;
              op.pos[pOff + 2] = bcz + fp[p3 + 2] * scaleZ;
              op.nrm[pOff] = ft.nx;
              op.nrm[pOff + 1] = ft.ny;
              op.nrm[pOff + 2] = ft.nz;
              op.uv[uOff] = fu[u2] > 0.5 ? u1 : u0;
              op.uv[uOff + 1] = fu[u2 + 1] > 0.5 ? vTop : vBot;

              let aoLevel = 3;
              if (!isBed) {
                const s1 = isOccluding(nx + ft.t1x[vi], ny + ft.t1y[vi], nz + ft.t1z[vi]);
                const s2 = isOccluding(nx + ft.t2x[vi], ny + ft.t2y[vi], nz + ft.t2z[vi]);
                if (s1 && s2) {
                  aoLevel = 0;
                } else {
                  const cr = isOccluding(
                    nx + ft.t1x[vi] + ft.t2x[vi],
                    ny + ft.t1y[vi] + ft.t2y[vi],
                    nz + ft.t1z[vi] + ft.t2z[vi],
                  );
                  aoLevel = 3 - (s1 + s2 + cr);
                }
              }
              aoVals[vi] = aoLevel;
              const cVal = shade * AO_LEVELS[aoLevel];
              aoCorners[vi] = cVal;
              op.col[pOff] = cVal;
              op.col[pOff + 1] = cVal;
              op.col[pOff + 2] = cVal;
              pOff += 3;
              uOff += 2;
            }

            // Flip quad diagonal when opposing corners are brighter to eliminate AO shading anisotropy
            const useFlip =
              aoVals[ft.diagA0] + aoVals[ft.diagA1] < aoVals[ft.diagB0] + aoVals[ft.diagB1];
            const fiArr = useFlip ? ft.idxFlip : ft.idx;
            let iOff = fi * 6;
            for (let ii = 0; ii < 6; ii++) {
              op.idx[iOff++] = vBase + fiArr[ii];
            }
            op.faceCount = fi + 1;
          }
        }
      }
    }

    const baseWx = cx * CHUNK_SIZE;
    const baseWz = cz * CHUNK_SIZE;
    let entry = this.chunkMeshes.get(key);
    if (!entry) {
      entry = { opaque: null, alpha: null, cx, cz, dirty: false };
      this.chunkMeshes.set(key, entry);
    } else {
      entry.dirty = false;
    }

    // Build / update chunk opaque mesh (1 draw call)
    if (op.faceCount === 0) {
      if (entry.opaque) {
        this.worldGroup.remove(entry.opaque);
        entry.opaque.geometry.dispose();
        entry.opaque = null;
      }
    } else {
      const vc = op.faceCount * 4;
      const ic = op.faceCount * 6;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(op.pos.slice(0, vc * 3), 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(op.nrm.slice(0, vc * 3), 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(op.uv.slice(0, vc * 2), 2));
      geo.setAttribute('color', new THREE.BufferAttribute(op.col.slice(0, vc * 3), 3));
      if (vc <= 65535) {
        const idx16 = new Uint16Array(ic);
        idx16.set(op.idx.subarray(0, ic));
        geo.setIndex(new THREE.BufferAttribute(idx16, 1));
      } else {
        geo.setIndex(new THREE.BufferAttribute(op.idx.slice(0, ic), 1));
      }
      geo.computeBoundingBox();
      geo.computeBoundingSphere();

      if (!entry.opaque) {
        const mesh = new THREE.Mesh(geo, atlasOpaqueMat);
        mesh.position.set(baseWx, 0, baseWz);
        mesh.frustumCulled = true;
        mesh.receiveShadow = true;
        mesh.castShadow = this.isChunkShadowCaster(cx, cz);
        this.worldGroup.add(mesh);
        entry.opaque = mesh;
      } else {
        entry.opaque.geometry.dispose();
        entry.opaque.geometry = geo;
        entry.opaque.material = atlasOpaqueMat;
        entry.opaque.castShadow = this.isChunkShadowCaster(cx, cz);
      }
    }

    // Build / update chunk transparent mesh (water + glass, only allocated if chunk has any)
    const alphaFaces = wa.faceCount + gl.faceCount;
    if (alphaFaces === 0) {
      if (entry.alpha) {
        this.worldGroup.remove(entry.alpha);
        entry.alpha.geometry.dispose();
        entry.alpha = null;
      }
    } else {
      const wVc = wa.faceCount * 4;
      const gVc = gl.faceCount * 4;
      const totalVc = wVc + gVc;
      const wIc = wa.faceCount * 6;
      const gIc = gl.faceCount * 6;
      const totalIc = wIc + gIc;

      const positions = new Float32Array(totalVc * 3);
      const normals = new Float32Array(totalVc * 3);
      const uvs = new Float32Array(totalVc * 2);
      const indices = totalVc <= 65535 ? new Uint16Array(totalIc) : new Uint32Array(totalIc);

      if (wa.faceCount > 0) {
        positions.set(wa.pos.subarray(0, wVc * 3), 0);
        normals.set(wa.nrm.subarray(0, wVc * 3), 0);
        uvs.set(wa.uv.subarray(0, wVc * 2), 0);
        indices.set(wa.idx.subarray(0, wIc), 0);
      }
      if (gl.faceCount > 0) {
        positions.set(gl.pos.subarray(0, gVc * 3), wVc * 3);
        normals.set(gl.nrm.subarray(0, gVc * 3), wVc * 3);
        uvs.set(gl.uv.subarray(0, gVc * 2), wVc * 2);
        for (let i = 0; i < gIc; i++) {
          indices[wIc + i] = gl.idx[i] + wVc;
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(new THREE.BufferAttribute(indices, 1));

      let alphaMat: THREE.Material | THREE.Material[];
      if (wa.faceCount > 0 && gl.faceCount > 0) {
        geo.addGroup(0, wIc, 0);
        geo.addGroup(wIc, gIc, 1);
        alphaMat = [waterMat, glassMat];
      } else {
        alphaMat = wa.faceCount > 0 ? waterMat : glassMat;
      }
      geo.computeBoundingBox();
      geo.computeBoundingSphere();

      if (!entry.alpha) {
        const mesh = new THREE.Mesh(geo, alphaMat);
        mesh.position.set(baseWx, 0, baseWz);
        mesh.frustumCulled = true;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        mesh.renderOrder = 2;
        this.worldGroup.add(mesh);
        entry.alpha = mesh;
      } else {
        entry.alpha.geometry.dispose();
        entry.alpha.geometry = geo;
        entry.alpha.material = alphaMat;
      }
    }

    chunk.dirtyExposed = false;
  }

  private findNextChunkToMesh(pcx: number, pcz: number): WorldChunk | null {
    let best: WorldChunk | null = null;
    let bestD2 = Number.POSITIVE_INFINITY;
    for (const chunk of this.world.chunks.values()) {
      const entry = this.chunkMeshes.get(chunk.key);
      if (!entry || entry.dirty || chunk.dirtyExposed) {
        const dx = chunk.cx - pcx;
        const dz = chunk.cz - pcz;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestD2) {
          bestD2 = d2;
          best = chunk;
        }
      }
    }
    return best;
  }

  private syncStreamedChunks(immediate = false): void {
    const pcx = worldToChunk(this.px);
    const pcz = worldToChunk(this.pz);
    const movedChunk = pcx !== this.lastChunkX || pcz !== this.lastChunkZ;
    if (!immediate && !movedChunk && this.chunkRingComplete) return;

    if (movedChunk || immediate) {
      this.chunkRingComplete = false;
      this.lastChunkX = pcx;
      this.lastChunkZ = pcz;
      this.updateChunkShadowCasters();
    }

    const removed =
      movedChunk || immediate ? evictFarChunks(this.world, this.px, this.pz, this.streamRadius + 1) : false;
    if (removed) {
      this.pruneEvictedChunkMeshes();
    }

    if (immediate) {
      ensureChunksAround(this.world, this.px, this.pz, this.streamRadius, Number.POSITIVE_INFINITY);
      this.syncAllChunkMeshes();
      this.chunkRingComplete = true;
      this.rebuildTorches();
      this.spawnMobsForLoadedChunks();
      return;
    }

    // Strict per-frame budget (zero GC / zero stutter): build 1 pending mesh OR generate 1 new chunk
    const pendingMesh = this.findNextChunkToMesh(pcx, pcz);
    if (pendingMesh) {
      this.buildChunkMesh(pendingMesh);
      if (this.findNextChunkToMesh(pcx, pcz) === null) {
        this.rebuildTorches();
      }
      return;
    }

    // Small pacing on huge stream radii (5..10) so CPU generation stays invisible
    if (!movedChunk && this.streamRadius >= 5) {
      this.chunkBuildTick = (this.chunkBuildTick + 1) & 1;
      if (this.chunkBuildTick === 1) return;
    }

    const created = ensureChunksAround(this.world, this.px, this.pz, this.streamRadius, 1);
    if (created.length === 0) {
      this.chunkRingComplete = true;
      if (removed) {
        this.rebuildTorches();
      }
      return;
    }

    for (const chunk of created) {
      // Queue neighboring already-meshed chunks to stitch seams cleanly on subsequent frames
      this.markChunkDirty(chunk.cx + 1, chunk.cz);
      this.markChunkDirty(chunk.cx - 1, chunk.cz);
      this.markChunkDirty(chunk.cx, chunk.cz + 1);
      this.markChunkDirty(chunk.cx, chunk.cz - 1);
      chunk.dirtyExposed = true;
    }
    if (created.length > 0 || removed) {
      this.spawnMobsForLoadedChunks();
    }
  }

  private mutateVoxel(x: number, y: number, z: number, nextV: number, recordEdit = true): boolean {
    if (!inWorldBounds(this.world, x, y, z) || y <= 0) return false;
    const prevV = getVoxel(this.world, x, y, z);
    if (prevV === nextV) return false;

    setVoxel(this.world, x, y, z, nextV);
    if (recordEdit) {
      const ek = editKey(x, y, z);
      this.edits[ek] = nextV;
      this.world.edits.set(ek, nextV);
    }

    if (prevV === VOXEL_BED && this.bedSpawn) {
      if (
        Math.floor(this.bedSpawn.x) === x &&
        Math.floor(this.bedSpawn.z) === z &&
        Math.abs(this.bedSpawn.y - (y + 1)) <= 1.2
      ) {
        this.bedSpawn = null;
      }
    }

    // Immediate local-only rebuild: 1 chunk (+ adjacent chunk only if editing a chunk border face)
    const cx = worldToChunk(x);
    const cz = worldToChunk(z);
    const lx = ((x % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((z % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const rebuildAt = (tcx: number, tcz: number) => {
      const ch = this.world.chunks.get(chunkKey(tcx, tcz));
      if (ch) this.buildChunkMesh(ch);
    };
    rebuildAt(cx, cz);
    if (lx === 0) rebuildAt(cx - 1, cz);
    else if (lx === CHUNK_SIZE - 1) rebuildAt(cx + 1, cz);
    if (lz === 0) rebuildAt(cx, cz - 1);
    else if (lz === CHUNK_SIZE - 1) rebuildAt(cx, cz + 1);

    if (isTorchVoxel(prevV) || isTorchVoxel(nextV) || prevV === BLOCK_TO_VOXEL.chest || nextV === BLOCK_TO_VOXEL.chest) {
      rebuildTorchAndChestLists(this.world);
      if (isTorchVoxel(prevV) || isTorchVoxel(nextV)) {
        this.rebuildTorches();
      }
    }
    return true;
  }

  private initTorchPools(): void {
    if (!this.worldMats) return;
    const makePool = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
      const m = new THREE.InstancedMesh(geo, mat, MAX_POOLED_TORCHES);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;
      m.count = 0;
      m.visible = false;
      this.worldGroup.add(m);
      return m;
    };
    this.torchStickMesh = makePool(this.torchStickGeo, this.worldMats.torchWood);
    this.torchCoalMesh = makePool(this.torchCoalGeo, this.worldMats.torchCoal);
    this.torchFlameOuterMesh = makePool(this.torchFlameOuterGeo, this.worldMats.torchFlameOuter);
    this.torchFlameInnerMesh = makePool(this.torchFlameInnerGeo, this.worldMats.torchFlameInner);
    this.torchSoulOuterMesh = makePool(this.torchFlameOuterGeo, this.worldMats.soulTorchFlameOuter);
    this.torchSoulInnerMesh = makePool(this.torchFlameInnerGeo, this.worldMats.soulTorchFlameInner);
    this.torchRedOuterMesh = makePool(this.torchFlameOuterGeo, this.worldMats.redTorchFlameOuter);
    this.torchRedInnerMesh = makePool(this.torchFlameInnerGeo, this.worldMats.redTorchFlameInner);
  }

  private rebuildTorches(): void {
    if (!this.worldMats || !this.torchStickMesh || !this.torchCoalMesh) return;
    this.torchWarmIndices = [];
    this.torchSoulIndices = [];
    this.torchRedIndices = [];
    this.torchOffsets = [];

    const list = this.world.torches;
    const total = Math.min(list.length, MAX_POOLED_TORCHES);
    this.torchStickMesh.count = total;
    this.torchStickMesh.visible = total > 0;
    this.torchCoalMesh.count = total;
    this.torchCoalMesh.visible = total > 0;

    if (total === 0) {
      if (this.torchFlameOuterMesh) this.torchFlameOuterMesh.visible = false;
      if (this.torchFlameInnerMesh) this.torchFlameInnerMesh.visible = false;
      if (this.torchSoulOuterMesh) this.torchSoulOuterMesh.visible = false;
      if (this.torchSoulInnerMesh) this.torchSoulInnerMesh.visible = false;
      if (this.torchRedOuterMesh) this.torchRedOuterMesh.visible = false;
      if (this.torchRedInnerMesh) this.torchRedInnerMesh.visible = false;
      return;
    }

    for (let i = 0; i < total; i++) {
      const t = list[i];
      const tv = getVoxel(this.world, t.x, t.y, t.z);
      if (tv === VOXEL_SOUL_TORCH) this.torchSoulIndices.push(i);
      else if (tv === VOXEL_RED_TORCH) this.torchRedIndices.push(i);
      else this.torchWarmIndices.push(i);

      const cx = t.x + 0.5;
      const cz = t.z + 0.5;
      let tiltX = 0;
      let tiltZ = 0;
      let ox = 0;
      let oz = 0;
      let flameOx = 0;
      let flameOz = 0;
      if (isSolidVoxel(getVoxel(this.world, t.x - 1, t.y, t.z))) { tiltZ = -0.28; ox = -0.22; flameOx = -0.14; }
      else if (isSolidVoxel(getVoxel(this.world, t.x + 1, t.y, t.z))) { tiltZ = 0.28; ox = 0.22; flameOx = 0.14; }
      else if (isSolidVoxel(getVoxel(this.world, t.x, t.y, t.z - 1))) { tiltX = 0.28; oz = -0.22; flameOz = -0.14; }
      else if (isSolidVoxel(getVoxel(this.world, t.x, t.y, t.z + 1))) { tiltX = -0.28; oz = 0.22; flameOz = 0.14; }
      this.torchOffsets.push({ ox: flameOx, oz: flameOz });

      this.dummy.rotation.set(tiltX, 0, tiltZ);
      this.dummy.scale.set(1, 1, 1);
      this.dummy.position.set(cx + ox, t.y + 0.28, cz + oz);
      this.dummy.updateMatrix();
      this.torchStickMesh.setMatrixAt(i, this.dummy.matrix);

      this.dummy.position.set(cx + ox * 0.68, t.y + 0.58, cz + oz * 0.68);
      this.dummy.updateMatrix();
      this.torchCoalMesh.setMatrixAt(i, this.dummy.matrix);
    }

    this.torchStickMesh.instanceMatrix.needsUpdate = true;
    this.torchCoalMesh.instanceMatrix.needsUpdate = true;

    const setVis = (outer: THREE.InstancedMesh | null, inner: THREE.InstancedMesh | null, len: number) => {
      if (outer) { outer.count = len; outer.visible = len > 0; }
      if (inner) { inner.count = len; inner.visible = len > 0; }
    };
    setVis(this.torchFlameOuterMesh, this.torchFlameInnerMesh, this.torchWarmIndices.length);
    setVis(this.torchSoulOuterMesh, this.torchSoulInnerMesh, this.torchSoulIndices.length);
    setVis(this.torchRedOuterMesh, this.torchRedInnerMesh, this.torchRedIndices.length);
    this.animateTorchFlames();
  }

  private animateFlamePair(
    indices: number[],
    outer: THREE.InstancedMesh | null,
    inner: THREE.InstancedMesh | null,
  ): void {
    if (!outer || !inner || indices.length === 0) return;
    const list = this.world.torches;
    for (let k = 0; k < indices.length; k++) {
      const i = indices[k];
      const t = list[i];
      if (!t) continue;
      const off = this.torchOffsets[i];
      const ox = off ? off.ox : 0;
      const oz = off ? off.oz : 0;
      const flick = 0.88 + Math.sin(this.elapsed * 9.5 + i * 2.1) * 0.14;
      this.dummy.rotation.set(0, this.elapsed * 1.4 + i, 0);
      this.dummy.position.set(t.x + 0.5 + ox, t.y + 0.72, t.z + 0.5 + oz);
      this.dummy.scale.set(0.95, flick, 0.95);
      this.dummy.updateMatrix();
      outer.setMatrixAt(k, this.dummy.matrix);

      this.dummy.position.set(t.x + 0.5 + ox, t.y + 0.69, t.z + 0.5 + oz);
      this.dummy.scale.set(0.9, flick * 1.08, 0.9);
      this.dummy.updateMatrix();
      inner.setMatrixAt(k, this.dummy.matrix);
    }
    outer.instanceMatrix.needsUpdate = true;
    inner.instanceMatrix.needsUpdate = true;
  }

  private animateTorchFlames(): void {
    this.animateFlamePair(this.torchWarmIndices, this.torchFlameOuterMesh, this.torchFlameInnerMesh);
    this.animateFlamePair(this.torchSoulIndices, this.torchSoulOuterMesh, this.torchSoulInnerMesh);
    this.animateFlamePair(this.torchRedIndices, this.torchRedOuterMesh, this.torchRedInnerMesh);
  }

  private rebuildOceanBorder(): void {
    // Smooth horizon fog wraps the chunk-streaming boundary across the 1536-3072m world
    while (this.oceanGroup.children.length > 0) {
      const c = this.oceanGroup.children.pop() as THREE.Mesh;
      c.geometry.dispose();
    }
  }

  private rebuildClouds(): void {
    if (!this.worldMats) return;
    if (this.cloudMesh) {
      this.scene.remove(this.cloudMesh);
      this.cloudMesh.dispose();
    }
    const count = 16;
    this.clouds = [];
    for (let i = 0; i < count; i++) {
      const a = (i * 1.6180339) % 1;
      const b = (i * 2.71828 + 0.37) % 1;
      this.clouds.push({
        x: (a - 0.5) * 140,
        y: this.world.sizeY + 6 + (i % 3) * 1.8,
        z: (b - 0.5) * 140,
        sx: 7 + (i % 4) * 3.2,
        sy: 1.3 + (i % 2) * 0.5,
        sz: 4.5 + ((i * 3) % 4) * 1.8,
        speed: 0.45 + (i % 3) * 0.18,
      });
    }
    this.cloudMesh = new THREE.InstancedMesh(this.cloudGeo, this.worldMats.cloud, count);
    this.cloudMesh.frustumCulled = false;
    this.scene.add(this.cloudMesh);
    this.updateClouds(0);
  }

  private updateClouds(dt: number): void {
    if (!this.cloudMesh) return;
    const anchorX = this.phase === 'menu' ? this.world.panoramaCenter.x : this.px;
    const anchorZ = this.phase === 'menu' ? this.world.panoramaCenter.z : this.pz;
    const span = 150;
    const half = span * 0.5;
    for (let i = 0; i < this.clouds.length; i++) {
      const c = this.clouds[i];
      c.x += c.speed * dt;
      const rx = ((((c.x - anchorX + half) % span) + span) % span) - half + anchorX;
      const rz = ((((c.z - anchorZ + half) % span) + span) % span) - half + anchorZ;
      this.dummy.position.set(rx, c.y, rz);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(c.sx, c.sy, c.sz);
      this.dummy.updateMatrix();
      this.cloudMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.cloudMesh.instanceMatrix.needsUpdate = true;
  }

  // ===========================================================================
  // Mobs & Held Viewmodel
  // ===========================================================================
  private spawnMobFromDef(sp: WorldMobSpawn): void {
    if (!this.entityRes) return;
    const stat = MOB_STATS[sp.id];
    const spec = { scale: stat.scale, hp: stat.hp, halfW: stat.halfW, h: stat.h };
    const ix = Math.floor(sp.x);
    const iz = Math.floor(sp.z);
    let sy = sp.y;

    // Ensure cave/surface mob actually stands in open air on top of solid ground
    if (
      isSolidVoxel(getVoxel(this.world, ix, Math.floor(sy), iz)) ||
      isSolidVoxel(getVoxel(this.world, ix, Math.floor(sy + 1), iz))
    ) {
      let found = -1;
      for (let y = 2; y < this.world.sizeY - 3; y++) {
        if (
          isSolidVoxel(getVoxel(this.world, ix, y - 1, iz)) &&
          !isSolidVoxel(getVoxel(this.world, ix, y, iz)) &&
          !isSolidVoxel(getVoxel(this.world, ix, y + 1, iz))
        ) {
          found = y;
          break;
        }
      }
      if (found === -1) return;
      sy = found;
    }

    const i = this.mobSeq++;
    const mesh = createEntityGroup(sp.id, this.entityRes, 'diamond');
    mesh.scale.setScalar(spec.scale);
    mesh.position.set(sp.x, sy, sp.z);
    mesh.rotation.y = sp.yaw + Math.PI;
    this.mobGroup.add(mesh);

    const shadow = new THREE.Mesh(
      this.contactShadowGeo,
      this.contactShadowMat ?? new THREE.MeshBasicMaterial({ visible: false }),
    );
    shadow.scale.setScalar(spec.halfW * 2.55);
    shadow.position.set(sp.x, sy + 0.018, sp.z);
    shadow.renderOrder = 1;
    this.mobGroup.add(shadow);

    this.mobs.push({
      id: sp.id,
      hostile: sp.hostile,
      mesh,
      shadow,
      x: sp.x,
      y: sy,
      z: sp.z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: sp.yaw,
      hp: spec.hp,
      maxHp: spec.hp,
      halfW: spec.halfW,
      height: spec.h,
      baseScale: spec.scale,
      grounded: true,
      stateTimer: 1 + (i % 4) * 0.9,
      wanderYaw: sp.yaw,
      moving: false,
      attackCooldown: 0.6,
      windupTimer: 0,
      windupKind: 'none',
      aggro: false,
      hitFlash: 0,
      flashed: false,
      koTimer: 0,
      alive: true,
      animOffset: i * 1.37,
      strafeDir: i % 2 === 0 ? 1 : -1,
    });
  }

  private spawnMobsForLoadedChunks(): void {
    if (!this.entityRes) return;
    let aliveCount = 0;
    for (const m of this.mobs) {
      if (m.alive) aliveCount++;
    }
    for (const chunk of this.world.chunks.values()) {
      if (chunk.mobsSpawned) continue;
      chunk.mobsSpawned = true;
      for (const sp of chunk.mobSpawns) {
        if (aliveCount >= this.maxActiveMobs) return;
        this.spawnMobFromDef(sp);
        aliveCount++;
      }
    }
  }

  private spawnInitialMobs(): void {
    while (this.mobGroup.children.length > 0) {
      this.mobGroup.remove(this.mobGroup.children[0]);
    }
    this.mobs = [];
    this.mobSeq = 0;
    for (const chunk of this.world.chunks.values()) {
      chunk.mobsSpawned = false;
    }
    this.spawnMobsForLoadedChunks();
  }

  private spawnNightHostile(): void {
    if (!this.entityRes || this.record.mode !== 'survival') return;
    const aliveHostiles = this.mobs.filter((m) => m.alive && m.hostile).length;
    if (aliveHostiles >= 6) return;
    const nightNow = isNightTime(this.timeOfDay);

    for (let attempt = 0; attempt < 22; attempt++) {
      const a = Math.random() * Math.PI * 2;
      const dist = 10 + Math.random() * 12;
      const ix = Math.round(this.px + Math.cos(a) * dist);
      const iz = Math.round(this.pz + Math.sin(a) * dist);
      if (
        ix < this.world.minX + 4 ||
        ix > this.world.maxX - 4 ||
        iz < this.world.minZ + 4 ||
        iz > this.world.maxZ - 4
      ) {
        continue;
      }
      const sy = findSurfaceY(this.world, ix, iz);
      if (sy <= this.world.waterLevel) continue;
      if (!isNaturalGroundVoxel(getVoxel(this.world, ix, sy, iz))) continue;
      if (getVoxel(this.world, ix, sy + 1, iz) !== VOXEL_AIR) continue;
      if (getVoxel(this.world, ix, sy + 2, iz) !== VOXEL_AIR) continue;
      // STRICT LIGHT-LEVEL RULE: Hostiles ONLY spawn where effective light level === 0!
      if (computeLightLevel(this.world, ix, sy + 1, iz, nightNow) !== 0) continue;

      const biome = getBiomeAtWorld(this.world, ix, iz);
      const id = pickWeightedMob(BIOME_SPAWN_CONFIG[biome].nightMobWeights, Math.random());
      const stat = MOB_STATS[id];
      const spec = { scale: stat.scale, hp: stat.hp, halfW: stat.halfW, h: stat.h };

      const mesh = createEntityGroup(id, this.entityRes, 'diamond');
      mesh.scale.setScalar(spec.scale);
      mesh.position.set(ix + 0.5, sy + 1, iz + 0.5);
      this.mobGroup.add(mesh);

      const shadow = new THREE.Mesh(
        this.contactShadowGeo,
        this.contactShadowMat ?? new THREE.MeshBasicMaterial({ visible: false }),
      );
      shadow.scale.setScalar(spec.halfW * 2.55);
      shadow.position.set(ix + 0.5, sy + 1.018, iz + 0.5);
      shadow.renderOrder = 1;
      this.mobGroup.add(shadow);

      this.mobs.push({
        id,
        hostile: true,
        mesh,
        shadow,
        x: ix + 0.5,
        y: sy + 1,
        z: iz + 0.5,
        vx: 0,
        vy: 0,
        vz: 0,
        yaw: Math.random() * Math.PI * 2,
        hp: spec.hp,
        maxHp: spec.hp,
        halfW: spec.halfW,
        height: spec.h,
        baseScale: spec.scale,
        grounded: true,
        stateTimer: 1.5,
        wanderYaw: Math.random() * Math.PI * 2,
        moving: false,
        attackCooldown: 1.0,
        windupTimer: 0,
        windupKind: 'none',
        aggro: false,
        hitFlash: 0,
        flashed: false,
        koTimer: 0,
        alive: true,
        animOffset: Math.random() * 6,
        strafeDir: Math.random() < 0.5 ? 1 : -1,
      });
      this.spawnParticles(ix + 0.5, sy + 1.6, iz + 0.5, 0x7b52c9, 8, 2.8);
      break;
    }
  }

  private setMobFlash(mob: MobActor, on: boolean): void {
    if (mob.flashed === on || !this.worldMats) return;
    mob.flashed = on;
    mob.mesh.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        if (on) {
          if (!obj.userData.origMat) obj.userData.origMat = obj.material;
          obj.material = this.worldMats!.flashMat;
        } else if (obj.userData.origMat) {
          obj.material = obj.userData.origMat as THREE.Material;
        }
      }
    });
  }

  private syncViewmodel(): void {
    const slot = this.hotbar[this.selectedSlot];
    const key = slot ? `${slot.id}:${slot.tier ?? ''}` : 'empty';
    if (key === this.viewmodelKey) return;
    this.viewmodelKey = key;

    if (this.viewmodelChild) {
      this.viewmodelRoot.remove(this.viewmodelChild);
      this.viewmodelChild = null;
    }
    if (!slot || !this.entityRes || !this.worldMats) return;

    if (isBlockId(slot.id)) {
      const v = BLOCK_TO_VOXEL[slot.id];
      const mat = this.worldMats.materials[v];
      if (!mat) return;
      const cube = new THREE.Mesh(this.unitBoxGeo, mat);
      cube.scale.setScalar(0.21);
      cube.rotation.set(0.22, -0.58, 0.08);
      this.viewmodelChild = cube;
      this.viewmodelRoot.add(cube);
      return;
    }

    if (isEntityId(slot.id)) {
      const g = createEntityGroup(slot.id, this.entityRes, slot.tier ?? 'wood');
      g.userData.animRole = undefined;
      g.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.castShadow = false;
          obj.receiveShadow = false;
        }
      });
      if (slot.id === 'pickaxe' || slot.id === 'axe' || slot.id === 'sword' || slot.id === 'shovel') {
        g.scale.setScalar(0.26);
        g.position.set(0.0, -0.13, 0.0);
        g.rotation.set(0.12, -1.02, -0.18);
      } else if (slot.id === 'bow') {
        g.scale.setScalar(0.32);
        g.position.set(0.02, -0.08, -0.04);
        g.rotation.set(0.08, -0.42, 0.14);
      } else if (slot.id === 'shield') {
        g.scale.setScalar(0.34);
        g.position.set(-0.04, -0.06, -0.02);
        g.rotation.set(0.08, 0.25, 0.0);
      } else {
        g.scale.setScalar(0.24);
        g.position.set(0.0, -0.09, 0.0);
        g.rotation.set(0.14, -0.45, 0.05);
      }
      this.viewmodelChild = g;
      this.viewmodelRoot.add(g);
    }
  }

  // ===========================================================================
  // Particles & Explosions
  // ===========================================================================
  private spawnParticles(x: number, y: number, z: number, hex: number, count: number, speed = 3.8): void {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 0.45;
      p.y = y + (Math.random() - 0.5) * 0.45;
      p.z = z + (Math.random() - 0.5) * 0.45;
      const a = Math.random() * Math.PI * 2;
      const r = (0.35 + Math.random() * 0.75) * speed;
      p.vx = Math.cos(a) * r;
      p.vy = (0.4 + Math.random() * 0.9) * speed;
      p.vz = Math.sin(a) * r;
      p.maxLife = 0.35 + Math.random() * 0.35;
      p.life = p.maxLife;
      p.size = 0.08 + Math.random() * 0.1;
      p.color.setHex(hex);
      this.particleMesh.setColorAt(
        (this.particleCursor + MAX_PARTICLES - 1) % MAX_PARTICLES,
        p.color,
      );
    }
    if (this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private updateParticles(dt: number): void {
    let any = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      any = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        this.dummy.position.set(0, -999, 0);
        this.dummy.scale.set(0, 0, 0);
        this.dummy.updateMatrix();
        this.particleMesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      p.vy -= 14 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const sc = p.size * clamp(p.life / p.maxLife, 0, 1);
      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.rotation.set(p.life * 6, p.life * 4, 0);
      this.dummy.scale.setScalar(sc);
      this.dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, this.dummy.matrix);
    }
    if (any) this.particleMesh.instanceMatrix.needsUpdate = true;
  }

  private explodeAt(
    cx: number,
    cy: number,
    cz: number,
    opts?: { radius?: number; maxBlocksBroken?: number; maxDmg?: number; label?: string; protectContainers?: boolean },
  ): void {
    const r = opts?.radius ?? 2.8;
    const maxBlocks = opts?.maxBlocksBroken ?? 64;
    const maxDmg = opts?.maxDmg ?? 9;
    const protectContainers = opts?.protectContainers ?? false;
    const ir = Math.ceil(r);
    const chestV = BLOCK_TO_VOXEL.chest;
    const candidates: Array<{ bx: number; by: number; bz: number; d: number }> = [];
    for (let dy = -ir; dy <= ir; dy++) {
      for (let dz = -ir; dz <= ir; dz++) {
        for (let dx = -ir; dx <= ir; dx++) {
          const d = Math.hypot(dx, dy, dz);
          if (d > r) continue;
          const bx = cx + dx;
          const by = cy + dy;
          const bz = cz + dz;
          const v = getVoxel(this.world, bx, by, bz);
          if (!isBreakableVoxel(v)) continue;
          if (protectContainers && (v === chestV || v === VOXEL_BED || v === VOXEL_BEDROCK)) continue;
          candidates.push({ bx, by, bz, d });
        }
      }
    }
    candidates.sort((a, b) => a.d - b.d);
    let broken = 0;
    for (const c of candidates) {
      if (broken >= maxBlocks) break;
      if (this.mutateVoxel(c.bx, c.by, c.bz, VOXEL_AIR)) broken++;
    }

    this.spawnParticles(cx + 0.5, cy + 0.5, cz + 0.5, 0xff7a22, 18, 7.2);
    this.spawnParticles(cx + 0.5, cy + 0.5, cz + 0.5, 0xffe484, 12, 5.5);
    this.audio.playExplosion();
    this.trauma = Math.min(1, this.trauma + 0.68);
    this.pushToast(opts?.label ?? 'Bùm! Đã kích nổ TNT');

    for (const m of this.mobs) {
      if (!m.alive) continue;
      const dist = Math.hypot(m.x - (cx + 0.5), m.y - (cy + 0.5), m.z - (cz + 0.5));
      if (dist < 4.8) {
        this.damageMob(m, Math.round(14 * (1 - dist / 5.2)), m.x - cx, m.z - cz);
      }
    }

    if (this.record.mode === 'survival') {
      const pd = Math.hypot(this.px - (cx + 0.5), this.py - (cy + 0.5), this.pz - (cz + 0.5));
      if (pd < r + 1.5) {
        const raw = Math.max(1, Math.min(maxDmg, Math.round((maxDmg + 1) * (1 - pd / (r + 1.9)))));
        this.damagePlayer(raw, true);
      }
    }
  }

  // ===========================================================================
  // Combat, Mining & Interaction
  // ===========================================================================
  private getLookDir(): { x: number; y: number; z: number } {
    const cp = Math.cos(this.pitch);
    return {
      x: -Math.sin(this.yaw) * cp,
      y: Math.sin(this.pitch),
      z: -Math.cos(this.yaw) * cp,
    };
  }

  private tryMeleeAttack(): boolean {
    if (this.attackCooldown > 0) return false;
    const dir = this.getLookDir();
    const eyeY = this.py + EYE_HEIGHT;
    let best: MobActor | null = null;
    let bestDist = 3.7;

    for (const m of this.mobs) {
      if (!m.alive) continue;
      const dx = m.x - this.px;
      const dy = m.y + m.height * 0.55 - eyeY;
      const dz = m.z - this.pz;
      const dist = Math.hypot(dx, dy, dz);
      if (dist > bestDist || dist < 0.05) continue;
      const dot = (dx * dir.x + dy * dir.y + dz * dir.z) / dist;
      if (dot > 0.72) {
        best = m;
        bestDist = dist;
      }
    }

    if (!best) return false;
    const held = this.hotbar[this.selectedSlot];
    const dmg = getAttackDamage(held);
    this.swingTimer = 0.28;
    this.attackCooldown = 0.34;
    this.hitstopTimer = 0.032;
    this.damageMob(best, dmg, dir.x, dir.z);
    this.consumeToolDurability(1);
    return true;
  }

  private damageMob(mob: MobActor, amount: number, kx: number, kz: number): void {
    mob.hp -= amount;
    mob.hitFlash = 0.16;
    if (mob.hostile) mob.aggro = true;
    const kl = Math.hypot(kx, kz) || 1;
    const kbScale = mob.id === 'golem' ? 0.35 : 1;
    mob.vx = (kx / kl) * 4.8 * kbScale;
    mob.vz = (kz / kl) * 4.8 * kbScale;
    mob.vy = 4.2 * (mob.id === 'golem' ? 0.55 : 1);
    mob.grounded = false;
    this.audio.playHit();
    this.spawnParticles(mob.x, mob.y + mob.height * 0.6, mob.z, mob.hostile ? 0x9ce870 : 0xffd5b8, 8, 3.6);

    if (mob.hp <= 0) {
      mob.alive = false;
      mob.koTimer = 0.55;
      this.mobsDefeated++;
      this.spawnParticles(mob.x, mob.y + mob.height * 0.5, mob.z, 0xf7f2e4, mob.id === 'golem' ? 24 : 14, 4.6);
      const drops = MOB_STATS[mob.id].drops;
      const gained: string[] = [];
      for (const d of drops) {
        if (d.chance !== undefined && Math.random() > d.chance) continue;
        addItemToInventory(this.hotbar, this.bag, d.id, d.count);
        gained.push(`+${d.count} ${ASSET_MAP[d.id].shortName}`);
      }
      if (gained.length > 0 && (mob.hostile || MOB_STATS[mob.id].boss)) {
        this.pushToast(`Hạ ${ASSET_MAP[mob.id].name} · ${gained.join(', ')}`);
      }
      this.hudDirty = true;
    }
  }

  private getShieldReduction(isBlast: boolean): number {
    const held = this.hotbar[this.selectedSlot];
    if (held && held.id === 'shield') {
      return isBlast ? EQUIPMENT_STATS.shield.blastReduction : EQUIPMENT_STATS.shield.activeMeleeReduction;
    }
    const carriesShield = this.hotbar.some((s) => s && s.id === 'shield');
    if (carriesShield) {
      return isBlast ? EQUIPMENT_STATS.shield.blastReduction * 0.72 : EQUIPMENT_STATS.shield.passiveMeleeReduction;
    }
    return 0;
  }

  private damagePlayer(amount: number, isBlast = false): void {
    if (this.record.mode !== 'survival' || this.invulnTimer > 0 || this.phase !== 'playing') return;
    const red = this.getShieldReduction(isBlast);
    const finalDmg = Math.max(1, Math.round(amount * (1 - red)));
    this.hp = Math.max(0, this.hp - finalDmg);
    this.hurtAlpha = red > 0 ? 0.45 : 0.85;
    this.invulnTimer = 0.65;
    this.trauma = Math.min(1, this.trauma + (red > 0 ? 0.16 : 0.34));
    if (red > 0 && (isBlast || amount >= 3)) {
      this.pushToast(isBlast ? 'Khiên đỡ sát thương nổ!' : 'Khiên đỡ đòn!');
    }
    this.audio.playHurt();
    this.hudDirty = true;

    if (this.hp <= 0) {
      this.setPhase('gameover');
      this.callbacks.onGameOver({
        dayCount: this.dayCount,
        blocksMined: this.blocksMined,
        mobsDefeated: this.mobsDefeated,
      });
    }
  }

  private updateMining(dt: number): void {
    if (this.touchAimActive) {
      this.aimHit = this.raycastFromScreen(this.touchAimX, this.touchAimY);
    } else {
      const dir = this.getLookDir();
      const orig = this.getRaycastOrigin();
      this.aimHit = raycastVoxel(this.world, orig.x, orig.y, orig.z, dir.x, dir.y, dir.z, 5.8);
    }

    if (!this.aimHit || this.phase !== 'playing') {
      this.aimOutline.visible = false;
      this.crackMesh.visible = false;
      this.mineProgress = 0;
      this.mineTargetKey = '';
      return;
    }

    const { x, y, z, voxel } = this.aimHit;
    const isBed = voxel === VOXEL_BED;
    this.aimOutline.visible = true;
    this.aimOutline.position.set(x + 0.5, isBed ? y + 0.28 : y + 0.5, z + 0.5);
    this.aimOutline.scale.set(isBed ? 0.98 : 1, isBed ? 0.58 : 1, 1);

    const active = (this.mineHeld || this.mouseMineHeld) && isBreakableVoxel(voxel);
    if (!active) {
      this.mineProgress = 0;
      this.mineTargetKey = '';
      this.crackMesh.visible = false;
      return;
    }

    const key = editKey(x, y, z);
    if (key !== this.mineTargetKey) {
      this.mineTargetKey = key;
      this.mineProgress = 0;
    }

    this.mineSwingAccum += dt;
    if (this.mineSwingAccum >= 0.24) {
      this.mineSwingAccum = 0;
      this.swingTimer = 0.22;
      this.audio.playSwing();
    }

    const held = this.hotbar[this.selectedSlot];
    const breakTime = getBlockBreakTime(voxel, held, this.record.mode);
    this.mineProgress += dt / breakTime;

    this.crackMesh.visible = true;
    this.crackMesh.position.set(x + 0.5, isBed ? y + 0.28 : y + 0.5, z + 0.5);
    const pulse = 1 + Math.sin(this.mineProgress * Math.PI * 6) * 0.014;
    this.crackMesh.scale.set(pulse * (isBed ? 0.98 : 1), pulse * (isBed ? 0.58 : 1), pulse);
    this.crackMat.opacity = clamp(this.mineProgress * 0.85, 0.12, 0.9);

    if (this.mineProgress >= 1) {
      this.mineProgress = 0;
      this.mineTargetKey = '';
      this.crackMesh.visible = false;

      if (voxel === BLOCK_TO_VOXEL.tnt) {
        this.mutateVoxel(x, y, z, VOXEL_AIR);
        this.explodeAt(x, y, z);
        return;
      }

      const bid = VOXEL_TO_BLOCK[voxel];
      const soundFam = bid ? BLOCK_MAP[bid].sound : 'wood';
      const pHex = voxel === VOXEL_BED ? 0xd9423a : bid ? BLOCK_MAP[bid].particleHex : 0xff9d3b;
      if (voxel === BLOCK_TO_VOXEL.chest) {
        const stored = this.playerChests[key];
        if (stored && stored.length > 0) {
          let returned = 0;
          for (const stSlot of stored) {
            addItemToInventory(this.hotbar, this.bag, stSlot.id, stSlot.count, stSlot.tier);
            returned += stSlot.count;
          }
          this.pushToast(`Đã thu lại ${returned} món đồ từ rương`);
        }
        delete this.playerChests[key];
      }
      this.mutateVoxel(x, y, z, VOXEL_AIR);
      this.audio.playBlock(soundFam, 'break');
      this.spawnParticles(x + 0.5, y + 0.5, z + 0.5, pHex, 11, 3.8);
      this.blocksMined++;

      if (this.record.mode === 'survival') {
        const drop = voxelDropItem(voxel);
        if (drop) addItemToInventory(this.hotbar, this.bag, drop, 1);
        // Leaves occasionally drop apples so bare-handed survivalists can forage food
        if (voxel === BLOCK_TO_VOXEL.leaves && Math.random() < 0.22) {
          addItemToInventory(this.hotbar, this.bag, 'apple', 1);
          this.pushToast('+1 Táo Đỏ');
        }
        this.consumeToolDurability(1);
        this.minedHungerAccum++;
        if (this.minedHungerAccum >= 18) {
          this.minedHungerAccum = 0;
          this.hunger = Math.max(0, this.hunger - 1);
        }
      }
      this.syncViewmodel();
      this.hudDirty = true;
    }
  }

  private performUseOrPlace(explicitHit?: VoxelRayHit | null): void {
    const held = this.hotbar[this.selectedSlot];
    const hit = explicitHit !== undefined ? explicitHit : this.aimHit;

    // 1. Interact with targeted functional block first
    if (hit) {
      const { x, y, z, voxel } = hit;
      if (voxel === BLOCK_TO_VOXEL.chest) {
        const key = editKey(x, y, z);
        const isPlayerPlaced =
          Object.prototype.hasOwnProperty.call(this.playerChests, key) ||
          this.edits[key] === BLOCK_TO_VOXEL.chest;
        if (isPlayerPlaced || this.openedChests.has(key)) {
          if (!this.playerChests[key]) {
            this.playerChests[key] = [];
          }
          this.audio.playUiTick();
          this.callbacks.onOpenChest({
            key,
            items: [],
            autoCollected: false,
            isStorage: true,
            isPlayerChest: isPlayerPlaced,
            storageItems: cloneBag(this.playerChests[key]),
          });
        } else {
          this.openedChests.add(key);
          this.playerChests[key] = [];
          const structKind = getChestStructureKind(this.world, x, y, z);
          const loot = generateChestLoot(x * 31 + z * 17 + this.world.config.seed, structKind);
          for (const item of loot) {
            addItemToInventory(this.hotbar, this.bag, item.id, item.count);
          }
          const summary = loot.map((l) => `+${l.count} ${ASSET_MAP[l.id].shortName}`).join(', ');
          this.audio.playCraft();
          this.spawnParticles(x + 0.5, y + 0.9, z + 0.5, 0xf5c443, 16, 4.0);
          this.pushToast(`Đã tự thu: ${summary}`);
          this.callbacks.onOpenChest({
            key,
            items: loot,
            autoCollected: true,
            isStorage: false,
            isPlayerChest: false,
            storageItems: [],
          });
        }
        this.syncViewmodel();
        this.hudDirty = true;
        this.emitHud();
        return;
      }
      if (voxel === BLOCK_TO_VOXEL.crafting_table) {
        this.audio.playUiTick();
        this.callbacks.onOpenBag('crafting');
        return;
      }
      if (voxel === BLOCK_TO_VOXEL.furnace) {
        this.audio.playUiTick();
        this.callbacks.onOpenFurnace();
        return;
      }
      if (voxel === VOXEL_BED) {
        this.bedSpawn = { x: x + 0.5, y: y + 1.05, z: z + 0.5 };
        if (isNightTime(this.timeOfDay)) {
          this.restUntilMorning(true);
        } else {
          this.audio.playUiTick();
          this.spawnParticles(x + 0.5, y + 0.7, z + 0.5, 0xf7e3a8, 10, 2.4);
          this.pushToast('Đã lưu điểm hồi sinh · Chỉ ngủ được khi trời tối');
          this.hudDirty = true;
          this.emitHud();
        }
        return;
      }
      if (voxel === BLOCK_TO_VOXEL.tnt) {
        this.mutateVoxel(x, y, z, VOXEL_AIR);
        this.explodeAt(x, y, z);
        return;
      }
    }

    if (!held) return;

    // 2. Shoot player bow
    if (held.id === 'bow') {
      this.firePlayerArrow();
      return;
    }

    // 3. Eat food / drink potion
    const food = getFoodRestore(held.id);
    if (food && (this.hp < 20 || this.hunger < 20 || this.record.mode === 'creative')) {
      this.hp = Math.min(20, this.hp + food.hp);
      this.hunger = Math.min(20, this.hunger + food.hunger);
      if (this.record.mode === 'survival') {
        held.count -= 1;
        if (held.count <= 0) this.hotbar[this.selectedSlot] = null;
      }
      this.swingTimer = 0.24;
      this.audio.playEat();
      this.syncViewmodel();
      this.pushToast(`Đã dùng ${ASSET_MAP[held.id].name}`);
      this.hudDirty = true;
      return;
    }

    // 3. Place block, torch, or bed on adjacent outward face
    const heldId = held.id;
    const isTorch = heldId === 'torch';
    const isBed = heldId === 'bed';
    if (!hit || !isPlaceableItem(heldId) || (!isTorch && !isBed && !isBlockId(heldId))) return;
    const tx = hit.x + hit.nx;
    const ty = hit.y + hit.ny;
    const tz = hit.z + hit.nz;
    if (!inWorldBounds(this.world, tx, ty, tz) || ty <= 0) return;

    const existing = getVoxel(this.world, tx, ty, tz);
    if (existing !== VOXEL_AIR && existing !== VOXEL_WATER) return;

    const placeV = isTorch ? VOXEL_TORCH : isBed ? VOXEL_BED : BLOCK_TO_VOXEL[heldId];
    if (!isTorch) {
      // Prevent trapping player inside their own placed solid block
      const overlapX = tx + 1 > this.px - PLAYER_HALF_W && tx < this.px + PLAYER_HALF_W;
      const overlapY = ty + 1 > this.py && ty < this.py + PLAYER_HEIGHT;
      const overlapZ = tz + 1 > this.pz - PLAYER_HALF_W && tz < this.pz + PLAYER_HALF_W;
      if (overlapX && overlapY && overlapZ) return;
    }

    if (this.mutateVoxel(tx, ty, tz, placeV)) {
      if (heldId === 'chest') {
        const chestKey = editKey(tx, ty, tz);
        this.playerChests[chestKey] = [];
        this.openedChests.add(chestKey);
      }
      if (this.record.mode === 'survival') {
        held.count -= 1;
        if (held.count <= 0) this.hotbar[this.selectedSlot] = null;
      }
      const soundFam = isTorch || isBed ? 'wood' : BLOCK_MAP[heldId].sound;
      const pHex = isTorch ? 0xffa03b : isBed ? 0xd9423a : BLOCK_MAP[heldId].particleHex;
      this.swingTimer = 0.22;
      this.audio.playBlock(soundFam, 'place');
      this.spawnParticles(tx + 0.5, ty + 0.5, tz + 0.5, pHex, 6, 2.2);
      if (isBed) {
        this.pushToast('Đã đặt giường · Chạm vào giường khi tối để ngủ');
      } else if (heldId === 'chest') {
        this.pushToast('Đã đặt rương · Chạm vào để cất / lấy đồ');
      }
      this.syncViewmodel();
      this.hudDirty = true;
    }
  }

  // ===========================================================================
  // Mob AI, Wolf Taming & Projectiles (v0.2 Roster)
  // ===========================================================================
  private tameWolf(wolf: MobActor, held: InventorySlot): void {
    wolf.tamed = true;
    wolf.aggro = false;
    if (this.record.mode === 'survival') {
      held.count -= 1;
      if (held.count <= 0) this.hotbar[this.selectedSlot] = null;
    }
    this.audio.playEat();
    this.spawnParticles(wolf.x, wolf.y + 0.9, wolf.z, 0xff7b8a, 10, 2.8);
    this.pushToast('Sói Hoang đã đi theo bảo vệ bạn!');
    this.syncViewmodel();
    this.hudDirty = true;
  }

  private firePlayerArrow(screenX?: number, screenY?: number): void {
    if (this.bowCooldown > 0) return;
    const slot = this.arrows.find((a) => !a.active);
    if (!slot) return;
    let ox = this.px;
    let oy = this.py + EYE_HEIGHT - 0.1;
    let oz = this.pz;
    let dir = this.getLookDir();
    if (screenX !== undefined && screenY !== undefined && this.renderer?.domElement) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        this.pointerNdc.set(
          ((screenX - rect.left) / rect.width) * 2 - 1,
          -((screenY - rect.top) / rect.height) * 2 + 1,
        );
        this.pointerRaycaster.setFromCamera(this.pointerNdc, this.camera);
        ox = this.pointerRaycaster.ray.origin.x;
        oy = this.pointerRaycaster.ray.origin.y;
        oz = this.pointerRaycaster.ray.origin.z;
        dir = {
          x: this.pointerRaycaster.ray.direction.x,
          y: this.pointerRaycaster.ray.direction.y,
          z: this.pointerRaycaster.ray.direction.z,
        };
      }
    }
    const speed = EQUIPMENT_STATS.bow.speed;
    slot.active = true;
    slot.fromPlayer = true;
    slot.damage = EQUIPMENT_STATS.bow.damage;
    slot.x = ox + dir.x * 0.45;
    slot.y = oy + dir.y * 0.45;
    slot.z = oz + dir.z * 0.45;
    slot.vx = dir.x * speed;
    slot.vy = dir.y * speed + 1.1;
    slot.vz = dir.z * speed;
    slot.life = EQUIPMENT_STATS.bow.maxLifeSec;
    slot.mesh.position.set(slot.x, slot.y, slot.z);
    slot.mesh.lookAt(slot.x + slot.vx, slot.y + slot.vy, slot.z + slot.vz);
    slot.mesh.visible = true;
    this.bowCooldown = EQUIPMENT_STATS.bow.cooldownSec;
    this.swingTimer = 0.22;
    this.audio.playSwing();
  }

  private fireArrow(mob: MobActor, tx: number, ty: number, tz: number): void {
    const slot = this.arrows.find((a) => !a.active);
    if (!slot) return;
    const ox = mob.x;
    const oy = mob.y + 1.25;
    const oz = mob.z;
    const dx = tx - ox;
    const dy = ty - oy + 0.45;
    const dz = tz - oz;
    const len = Math.hypot(dx, dy, dz) || 1;
    const speed = 11.5;
    slot.active = true;
    slot.fromPlayer = false;
    slot.damage = 2;
    slot.x = ox;
    slot.y = oy;
    slot.z = oz;
    slot.vx = (dx / len) * speed;
    slot.vy = (dy / len) * speed;
    slot.vz = (dz / len) * speed;
    slot.life = 2.6;
    slot.mesh.position.set(ox, oy, oz);
    slot.mesh.lookAt(ox + slot.vx, oy + slot.vy, oz + slot.vz);
    slot.mesh.visible = true;
    this.audio.playSwing();
  }

  private updateArrows(dt: number): void {
    for (const a of this.arrows) {
      if (!a.active) continue;
      a.life -= dt;
      a.vy -= (a.fromPlayer ? EQUIPMENT_STATS.bow.gravity : 5.2) * dt;
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.z += a.vz * dt;
      a.mesh.position.set(a.x, a.y, a.z);
      a.mesh.lookAt(a.x + a.vx, a.y + a.vy, a.z + a.vz);

      const hitBlock = isSolidVoxel(getVoxel(this.world, Math.floor(a.x), Math.floor(a.y), Math.floor(a.z)));
      let hitEntity = false;
      if (a.fromPlayer) {
        for (const m of this.mobs) {
          if (!m.alive) continue;
          if (
            Math.hypot(a.x - m.x, a.z - m.z) < m.halfW + 0.42 &&
            a.y >= m.y - 0.1 &&
            a.y <= m.y + m.height + 0.2
          ) {
            this.damageMob(m, a.damage, a.vx, a.vz);
            hitEntity = true;
            break;
          }
        }
      } else {
        const hitPlayer =
          this.phase === 'playing' &&
          Math.hypot(a.x - this.px, a.z - this.pz) < 0.55 &&
          a.y >= this.py &&
          a.y <= this.py + PLAYER_HEIGHT;
        if (hitPlayer) {
          this.damagePlayer(a.damage);
          hitEntity = true;
        }
      }
      if (a.life <= 0 || hitBlock || hitEntity) {
        a.active = false;
        a.mesh.visible = false;
      }
    }
  }

  private updateMobs(dt: number): void {
    const canHostileAttack = this.phase === 'playing' && this.record.mode === 'survival' && this.playGraceTimer <= 0;
    const despawnDist = this.streamRadius * CHUNK_SIZE + 14;
    let needsPrune = false;

    for (const m of this.mobs) {
      if (!m.alive) {
        m.shadow.visible = false;
        if (m.koTimer > 0) {
          m.koTimer = Math.max(0, m.koTimer - dt);
          const p = 1 - m.koTimer / 0.55;
          m.mesh.rotation.z = p * (Math.PI * 0.48);
          m.mesh.scale.setScalar(m.baseScale * (1 - p * 0.35));
          if (m.koTimer <= 0) {
            m.mesh.visible = false;
            needsPrune = true;
          }
        } else {
          needsPrune = true;
        }
        continue;
      }

      if (Math.hypot(m.x - this.px, m.z - this.pz) > despawnDist) {
        m.alive = false;
        m.koTimer = 0;
        m.mesh.visible = false;
        m.shadow.visible = false;
        needsPrune = true;
        continue;
      }

      if (m.hitFlash > 0) {
        m.hitFlash = Math.max(0, m.hitFlash - dt);
        this.setMobFlash(m, m.hitFlash > 0);
        const squash = 1 + Math.sin((m.hitFlash / 0.16) * Math.PI) * 0.14;
        m.mesh.scale.set(m.baseScale * squash, m.baseScale / squash, m.baseScale * squash);
      } else if (m.flashed && !(m.id === 'creeper' && m.creeperFuse && m.creeperFuse > 0)) {
        this.setMobFlash(m, false);
        m.mesh.scale.setScalar(m.baseScale);
      }

      if (m.attackCooldown > 0) m.attackCooldown = Math.max(0, m.attackCooldown - dt);

      const dxP = this.px - m.x;
      const dyP = this.py - m.y;
      const dzP = this.pz - m.z;
      const distP = Math.hypot(dxP, dzP);
      const yawToP = Math.atan2(-dxP, -dzP);
      const stat = MOB_STATS[m.id];

      let moveX = 0;
      let moveZ = 0;
      let anim: AnimState = 'idle';

      // Tamed wolf follows player and attacks nearby hostiles
      if (m.id === 'wolf' && m.tamed && this.phase === 'playing') {
        let prey: MobActor | null = null;
        let preyDist = 11.5;
        for (const other of this.mobs) {
          if (!other.alive || !other.hostile) continue;
          const d = Math.hypot(other.x - m.x, other.z - m.z);
          if (d < preyDist) {
            preyDist = d;
            prey = other;
          }
        }
        if (prey) {
          const pdx = prey.x - m.x;
          const pdz = prey.z - m.z;
          m.yaw = Math.atan2(-pdx, -pdz);
          if (preyDist < 1.6 && m.attackCooldown <= 0) {
            this.damageMob(prey, stat.damage, pdx, pdz);
            m.attackCooldown = 1.05;
            anim = 'action';
          } else {
            moveX = -Math.sin(m.yaw) * stat.speed;
            moveZ = -Math.cos(m.yaw) * stat.speed;
            anim = 'walk';
          }
        } else if (distP > 3.6) {
          m.yaw = yawToP;
          moveX = -Math.sin(m.yaw) * (stat.speed * 0.92);
          moveZ = -Math.cos(m.yaw) * (stat.speed * 0.92);
          anim = 'walk';
        }
      } else if (m.hostile && canHostileAttack && (m.aggro || (distP < stat.aggroRange && Math.abs(dyP) < 5.5))) {
        m.aggro = true;
        if (distP > stat.aggroRange + 7) {
          m.aggro = false;
          if (m.id === 'creeper') m.creeperFuse = 0;
        }
        m.yaw = yawToP;

        if (m.id === 'zombie') {
          if (m.windupTimer > 0) {
            m.windupTimer -= dt;
            anim = 'action';
            if (m.windupTimer <= 0) {
              m.vx = -Math.sin(m.yaw) * 4.2;
              m.vz = -Math.cos(m.yaw) * 4.2;
              if (distP < 2.25 && Math.abs(dyP) < 1.8) this.damagePlayer(stat.damage);
              m.attackCooldown = 1.25;
            }
          } else if (distP < 1.9 && m.attackCooldown <= 0) {
            m.windupTimer = 0.42;
            anim = 'action';
          } else {
            moveX = -Math.sin(m.yaw) * stat.speed;
            moveZ = -Math.cos(m.yaw) * stat.speed;
            anim = 'walk';
          }
        } else if (m.id === 'skeleton') {
          if (m.windupTimer > 0) {
            m.windupTimer -= dt;
            anim = 'action';
            if (m.windupTimer <= 0) {
              this.fireArrow(m, this.px, this.py + 1.0, this.pz);
              m.attackCooldown = 2.1;
              m.strafeDir = Math.random() < 0.5 ? 1 : -1;
            }
          } else if (distP < 12 && distP > 3.2 && m.attackCooldown <= 0) {
            m.windupTimer = 0.85;
            anim = 'action';
          } else {
            const fwd = distP < 5.2 ? -1 : distP > 9.5 ? 1 : 0;
            moveX = (-Math.sin(m.yaw) * fwd + Math.cos(m.yaw) * m.strafeDir * 0.65) * stat.speed;
            moveZ = (-Math.cos(m.yaw) * fwd - Math.sin(m.yaw) * m.strafeDir * 0.65) * stat.speed;
            anim = 'walk';
          }
        } else if (m.id === 'spider') {
          if (m.windupTimer > 0) {
            m.windupTimer -= dt;
            anim = 'action';
            if (m.windupTimer <= 0 && m.grounded) {
              m.vy = 5.2;
              m.vx = -Math.sin(m.yaw) * 6.0;
              m.vz = -Math.cos(m.yaw) * 6.0;
              m.grounded = false;
              m.attackCooldown = 1.1;
              if (distP < 2.2 && Math.abs(dyP) < 1.6) this.damagePlayer(stat.damage);
            }
          } else if (distP < 3.4 && m.grounded && m.attackCooldown <= 0) {
            m.windupTimer = 0.24;
            anim = 'action';
          } else {
            moveX = -Math.sin(m.yaw) * stat.speed;
            moveZ = -Math.cos(m.yaw) * stat.speed;
            anim = 'walk';
          }
        } else if (m.id === 'creeper') {
          const fuse = m.creeperFuse ?? 0;
          if (fuse > 0) {
            if (distP > CREEPER_CONFIG.cancelDist) {
              m.creeperFuse = 0;
              this.setMobFlash(m, false);
              m.mesh.scale.setScalar(m.baseScale);
            } else {
              const nextFuse = fuse - dt;
              m.creeperFuse = nextFuse;
              const prog = 1 - Math.max(0, nextFuse) / CREEPER_CONFIG.fuseSec;
              const blinkOn = Math.sin(this.elapsed * (16 + prog * 28)) > 0;
              this.setMobFlash(m, blinkOn);
              const swell = 1 + prog * 0.22;
              m.mesh.scale.set(m.baseScale * swell, m.baseScale * (1 + prog * 0.08), m.baseScale * swell);
              anim = 'action';
              if (nextFuse <= 0) {
                m.alive = false;
                m.koTimer = 0;
                m.mesh.visible = false;
                m.shadow.visible = false;
                needsPrune = true;
                this.explodeAt(Math.floor(m.x), Math.floor(m.y + 0.5), Math.floor(m.z), {
                  radius: CREEPER_CONFIG.blastRadius,
                  maxBlocksBroken: CREEPER_CONFIG.maxBlocksBroken,
                  maxDmg: CREEPER_CONFIG.playerMaxDmg,
                  label: 'Bùm! Creeper phát nổ!',
                  protectContainers: true,
                });
                continue;
              }
            }
          } else if (distP < CREEPER_CONFIG.triggerDist && Math.abs(dyP) < 2.4) {
            m.creeperFuse = CREEPER_CONFIG.fuseSec;
            this.pushToast('⚠ Creeper đang nạp nổ!');
            this.audio.playUiTick();
            anim = 'action';
          } else {
            moveX = -Math.sin(m.yaw) * stat.speed;
            moveZ = -Math.cos(m.yaw) * stat.speed;
            anim = 'walk';
          }
        } else if (m.id === 'wraith') {
          moveX = -Math.sin(m.yaw) * stat.speed;
          moveZ = -Math.cos(m.yaw) * stat.speed;
          anim = 'walk';
          if (distP < 1.85 && Math.abs(dyP) < 2.1 && m.attackCooldown <= 0) {
            this.damagePlayer(stat.damage);
            m.attackCooldown = 1.65;
            anim = 'action';
          }
        } else if (m.id === 'golem') {
          if (m.windupTimer > 0) {
            m.windupTimer -= dt;
            anim = 'action';
            if (m.windupTimer <= 0) {
              this.spawnParticles(m.x, m.y + 0.25, m.z, 0x9aa4ab, 16, 4.8);
              this.trauma = Math.min(1, this.trauma + 0.28);
              if (distP < 3.1 && Math.abs(dyP) < 2.2) {
                this.damagePlayer(stat.damage);
              }
              m.attackCooldown = 1.9;
            }
          } else if (distP < 2.55 && m.attackCooldown <= 0) {
            m.windupTimer = 0.58;
            anim = 'action';
          } else {
            moveX = -Math.sin(m.yaw) * stat.speed;
            moveZ = -Math.cos(m.yaw) * stat.speed;
            anim = 'walk';
          }
        } else {
          // Slime: periodic telegraphed bouncy hopper
          if (m.windupTimer > 0) {
            m.windupTimer -= dt;
            anim = 'action';
            if (m.windupTimer <= 0 && m.grounded) {
              m.vy = 6.4;
              m.vx = -Math.sin(m.yaw) * 4.4;
              m.vz = -Math.cos(m.yaw) * 4.4;
              m.grounded = false;
              m.attackCooldown = 1.45;
            }
          } else if (m.grounded && m.attackCooldown <= 0) {
            m.windupTimer = 0.48;
            anim = 'action';
          } else if (!m.grounded) {
            anim = 'walk';
            if (distP < 1.5 && Math.abs(dyP) < 1.3) this.damagePlayer(stat.damage);
          }
        }
      } else {
        if (m.id === 'creeper' && m.creeperFuse && m.creeperFuse > 0) {
          m.creeperFuse = 0;
          this.setMobFlash(m, false);
          m.mesh.scale.setScalar(m.baseScale);
        }
        // Peaceful wander & villager wave
        m.stateTimer -= dt;
        if (m.stateTimer <= 0) {
          m.moving = !m.moving;
          m.stateTimer = m.moving ? 1.8 + Math.random() * 2.6 : 1.5 + Math.random() * 3.0;
          m.wanderYaw = Math.random() * Math.PI * 2;
        }
        if (m.id === 'villager' && distP < 4.5 && this.phase === 'playing') {
          m.yaw = yawToP;
          anim = 'action';
        } else if (m.moving) {
          m.yaw = m.wanderYaw;
          const spd = m.id === 'cow' ? 1.05 : m.id === 'wolf' ? 1.9 : 1.35;
          moveX = -Math.sin(m.yaw) * spd;
          moveZ = -Math.cos(m.yaw) * spd;
          anim = 'walk';
        }
      }

      // Decay knockback/impulse velocity
      const drag = Math.exp(-6.5 * dt);
      m.vx *= drag;
      m.vz *= drag;
      m.vy -= GRAVITY * dt;

      const res = moveWithCollisions(
        this.world,
        m.x,
        m.y,
        m.z,
        (moveX + m.vx) * dt,
        m.vy * dt,
        (moveZ + m.vz) * dt,
        m.vy,
        m.halfW,
        m.height,
        true,
      );
      m.x = res.x;
      m.y = res.y;
      m.z = res.z;
      m.vy = res.vy;
      m.grounded = res.grounded;
      if (res.hitWall && !m.aggro) {
        m.wanderYaw = wrapAngle(m.wanderYaw + Math.PI * 0.75);
      }
      if (res.inWater) {
        m.vy = Math.max(m.vy, 3.2);
      }

      const hoverY = m.id === 'wraith' ? 0.36 + Math.sin(this.elapsed * 3.4 + m.animOffset) * 0.14 : 0;
      m.mesh.position.set(m.x, m.y + hoverY, m.z);
      m.mesh.rotation.y = m.yaw + Math.PI;
      m.shadow.visible = m.grounded;
      if (m.grounded) m.shadow.position.set(m.x, m.y + 0.018, m.z);
      animateEntity(m.mesh, this.elapsed, m.animOffset, false, anim);
    }

    if (needsPrune) {
      const kept: MobActor[] = [];
      for (const m of this.mobs) {
        if (m.alive || m.koTimer > 0) {
          kept.push(m);
        } else {
          this.mobGroup.remove(m.mesh);
          this.mobGroup.remove(m.shadow);
        }
      }
      this.mobs = kept;
    }
  }

  // ===========================================================================
  // Player Movement, Gamepad, Sky & Camera
  // ===========================================================================
  private pollGamepad(dt: number): { moveX: number; moveY: number; sprint: boolean } {
    let moveX = 0;
    let moveY = 0;
    let sprint = false;
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return { moveX, moveY, sprint };
    const pads = navigator.getGamepads();
    for (const gp of pads) {
      if (!gp) continue;
      const dead = (v: number) => (Math.abs(v) < 0.18 ? 0 : v);
      moveX += dead(gp.axes[0] ?? 0);
      moveY += dead(-(gp.axes[1] ?? 0));
      const rx = dead(gp.axes[2] ?? 0);
      const ry = dead(gp.axes[3] ?? 0);
      if (rx !== 0 || ry !== 0) {
        this.addLookDelta(rx * dt * 680, ry * dt * 520);
      }
      const btn = (i: number) => Boolean(gp.buttons[i]?.pressed);
      const just = (i: number) => btn(i) && !this.prevGpButtons[i];

      if (just(0)) this.triggerJump();
      if (just(1) || just(2)) this.triggerUse();
      if (just(4)) this.selectSlot(this.selectedSlot - 1);
      if (just(5)) this.selectSlot(this.selectedSlot + 1);
      if (just(9)) this.callbacks.onPauseRequest();
      if (btn(7)) {
        if (!this.prevGpButtons[7]) this.tryMeleeAttack();
        this.mineHeld = true;
      } else if (this.prevGpButtons[7]) {
        this.mineHeld = false;
      }
      if (btn(10)) sprint = true;
      this.prevGpButtons = gp.buttons.map((b) => b.pressed);
      break;
    }
    return { moveX, moveY, sprint };
  }

  private updatePlayer(dt: number): void {
    // Arrow keys: on Smart TV remote, Up/Down walk and Left/Right turn for 1-hand play;
    // on desktop keyboard, WASD walks and Arrows steer the camera.
    const kb = this.settings.keybinds;
    const lookSpd = 2.1 * this.settings.sensitivity;
    const customArrowBound =
      kb.forward.startsWith('Arrow') ||
      kb.backward.startsWith('Arrow') ||
      kb.left.startsWith('Arrow') ||
      kb.right.startsWith('Arrow');
    if (!customArrowBound) {
      if (this.keys.has('ArrowLeft')) this.yaw = wrapAngle(this.yaw + lookSpd * dt);
      if (this.keys.has('ArrowRight')) this.yaw = wrapAngle(this.yaw - lookSpd * dt);
      if (!this.isTv) {
        if (this.keys.has('ArrowUp')) this.pitch = clamp(this.pitch + lookSpd * 0.78 * dt, -1.42, 1.42);
        if (this.keys.has('ArrowDown')) this.pitch = clamp(this.pitch - lookSpd * 0.78 * dt, -1.42, 1.42);
      }
    }
    if (this.touchTurnX !== 0) {
      this.yaw = wrapAngle(this.yaw - this.touchTurnX * lookSpd * dt);
    }
    if (this.touchTurnY !== 0) {
      this.pitch = clamp(this.pitch + this.touchTurnY * lookSpd * 0.78 * dt, -1.42, 1.42);
    }

    const gp = this.pollGamepad(dt);

    let fwd = this.touchMoveY + gp.moveY;
    let strafe = this.touchMoveX + gp.moveX;
    if (this.keys.has(kb.forward) || (this.isTv && !customArrowBound && this.keys.has('ArrowUp'))) fwd += 1;
    if (this.keys.has(kb.backward) || (this.isTv && !customArrowBound && this.keys.has('ArrowDown'))) fwd -= 1;
    if (this.keys.has(kb.right)) strafe += 1;
    if (this.keys.has(kb.left)) strafe -= 1;

    const len = Math.hypot(fwd, strafe);
    if (len > 1) {
      fwd /= len;
      strafe /= len;
    }

    const sprintKeyDown =
      this.keys.has(kb.sprint) ||
      (kb.sprint === 'ShiftLeft' && this.keys.has('ShiftRight')) ||
      gp.sprint;
    const sprint = (sprintKeyDown || this.sprintToggle) && fwd > 0.2;
    const baseSpeed = this.flying ? 10.5 : this.inWater ? 3.4 : sprint ? 7.2 : 5.1;

    const fx = -Math.sin(this.yaw);
    const fz = -Math.cos(this.yaw);
    const rx = Math.cos(this.yaw);
    const rz = -Math.sin(this.yaw);

    const dx = (fx * fwd + rx * strafe) * baseSpeed * dt;
    const dz = (fz * fwd + rz * strafe) * baseSpeed * dt;

    if (this.flying) {
      let dy = 0;
      if (this.keys.has(kb.jump)) dy += 7.5 * dt;
      if (this.keys.has('KeyC') || this.keys.has('ControlLeft')) dy -= 7.5 * dt;
      const res = moveWithCollisions(
        this.world, this.px, this.py, this.pz, dx, dy, dz, 0, PLAYER_HALF_W, PLAYER_HEIGHT, false,
      );
      this.px = res.x;
      this.py = clamp(res.y, 1.05, this.world.sizeY + 12);
      this.pz = res.z;
      this.grounded = res.grounded;
      this.inWater = res.inWater;
      this.vy = 0;
    } else {
      if (this.grounded) {
        this.coyoteTimer = 0.11;
        this.fallPeakY = this.py;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
        this.fallPeakY = Math.max(this.fallPeakY, this.py);
      }

      if (this.jumpBufferTimer > 0) {
        this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      }

      if (this.inWater && (this.keys.has(kb.jump) || this.jumpBufferTimer > 0)) {
        this.vy = 4.6;
        this.jumpBufferTimer = 0;
      } else if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
        this.vy = JUMP_VEL;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.audio.playJump();
      }

      this.vy -= (this.inWater ? GRAVITY * 0.42 : GRAVITY) * dt;
      if (this.inWater) this.vy = Math.max(this.vy, -3.5);

      const prevPy = this.py;
      const res = moveWithCollisions(
        this.world,
        this.px,
        this.py,
        this.pz,
        dx,
        this.vy * dt,
        dz,
        this.vy,
        PLAYER_HALF_W,
        PLAYER_HEIGHT,
        this.settings.autoJump && this.grounded,
      );
      this.px = res.x;
      this.py = res.y;
      this.pz = res.z;
      this.vy = res.vy;
      if (res.steppedUp && this.py - prevPy > 0.2) {
        // Smooth vertical glide when stepping up 1 block instead of snapping
        this.stepSmoothY = clamp(this.stepSmoothY - (this.py - prevPy), -1.25, 0);
        this.audio.playStep(this.inWater);
      }
      this.wasGrounded = this.grounded;
      this.grounded = res.grounded;
      this.inWater = res.inWater;

      // Gentle fall damage (> 5.5 blocks drop)
      if (!this.wasGrounded && this.grounded && !this.inWater) {
        const drop = this.fallPeakY - this.py;
        if (drop > 5.5) {
          this.damagePlayer(Math.min(10, Math.floor((drop - 4.5) * 1.6)));
        }
        this.fallPeakY = this.py;
      }
    }

    // Footstep sound & subtle head/hand bob
    const moveMag = Math.hypot(dx, dz);
    if ((this.grounded || this.inWater) && moveMag > 0.005) {
      this.bobPhase += moveMag * 2.15;
      this.stepDist += moveMag;
      if (this.stepDist >= 1.95) {
        this.stepDist = 0;
        this.audio.playStep(this.inWater);
      }
    }

    // Survival hunger & gentle regen
    if (this.record.mode === 'survival') {
      this.hungerTimer += dt;
      if (this.hungerTimer >= (sprint ? 24 : 42)) {
        this.hungerTimer = 0;
        if (this.hunger > 0) {
          this.hunger -= 1;
          this.hudDirty = true;
        }
      }
      if (this.hunger >= 16 && this.hp < 20) {
        this.regenTimer += dt;
        if (this.regenTimer >= 4.5) {
          this.regenTimer = 0;
          this.hp = Math.min(20, this.hp + 1);
          this.hudDirty = true;
        }
      } else {
        this.regenTimer = 0;
      }
      if (this.hunger === 0) {
        this.starveTimer += dt;
        if (this.starveTimer >= 5.5) {
          this.starveTimer = 0;
          this.damagePlayer(1);
        }
      }
    }

    // Update 3rd-person mesh animation
    if (this.playerMesh) {
      this.playerMesh.visible = this.cameraView === 'third';
      if (this.playerMesh.visible) {
        this.playerMesh.position.set(this.px, this.py + this.stepSmoothY, this.pz);
        this.playerMesh.rotation.y = this.yaw + Math.PI;
        const pAnim: AnimState =
          this.swingTimer > 0 || this.mineHeld || this.mouseMineHeld
            ? 'action'
            : moveMag > 0.01
              ? 'walk'
              : 'idle';
        animateEntity(this.playerMesh, this.elapsed, 0, false, pAnim);
      }
    }

    // Dynamic sprint FOV boost
    const targetFov = sprint ? 72 : 66;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov += (targetFov - this.camera.fov) * clamp(dt * 8, 0, 1);
      this.camera.updateProjectionMatrix();
    }
  }

  private updateSkyAndLights(dt: number): void {
    if (this.phase === 'playing' && this.settings.dayCycle) {
      this.timeOfDay += dt / DAY_DURATION_SEC;
      if (this.timeOfDay >= 1) {
        this.timeOfDay -= 1;
      }
      const nightNow = isNightTime(this.timeOfDay);
      if (nightNow !== this.lastIsNight) {
        this.lastIsNight = nightNow;
        if (!nightNow) {
          this.dayCount += 1;
          this.pushToast(`Bình minh · Ngày ${this.dayCount}`);
        } else {
          this.pushToast('Đêm xuống — quái xuất hiện! Chạm giường để ngủ đến sáng');
        }
        this.hudDirty = true;
      }
      if (nightNow && this.record.mode === 'survival' && this.playGraceTimer <= 0) {
        this.hostileSpawnTimer -= dt;
        if (this.hostileSpawnTimer <= 0) {
          this.hostileSpawnTimer = 11.5;
          this.spawnNightHostile();
        }
      } else if (!nightNow && this.timeOfDay >= 0.25 && this.timeOfDay <= 0.72) {
        // Zombies & skeletons exposed to sunlight burn quickly so daytime stays peaceful & bright!
        this.dawnBurnTimer -= dt;
        if (this.dawnBurnTimer <= 0) {
          this.dawnBurnTimer = 1.25;
          for (const m of this.mobs) {
            if (!m.alive || !m.hostile || m.id === 'slime' || m.id === 'spider' || m.id === 'golem') continue;
            if (computeLightLevel(this.world, m.x, m.y + 1, m.z, false) >= 10) {
              m.hp -= 4;
              this.spawnParticles(m.x, m.y + m.height * 0.7, m.z, 0xff9338, 6, 2.4);
              if (m.hp <= 0) {
                m.alive = false;
                m.koTimer = 0.45;
                m.shadow.visible = false;
              }
            }
          }
        }
      }
    }

    const t = this.timeOfDay;
    const angle = (t - 0.25) * Math.PI * 2;
    const sinA = Math.sin(angle);
    const dayFactor = clamp(sinA * 2.4 + 0.52, 0, 1);
    const twilight = clamp(1 - Math.abs(sinA) * 4.2, 0, 1);

    // Symmetric 5-minute day (0.25..0.75) / 5-minute night (0.75..0.25) sky ramp
    if (t < 0.21 || t > 0.79) {
      FOG_TMP.copy(SKY_NIGHT);
    } else if (t < 0.26) {
      FOG_TMP.copy(SKY_DAWN).lerp(SKY_MORNING, (t - 0.21) / 0.05);
    } else if (t < 0.71) {
      FOG_TMP.copy(SKY_MORNING).lerp(SKY_NOON, clamp(1 - Math.abs((t - 0.5) / 0.24), 0, 1));
    } else if (t < 0.75) {
      FOG_TMP.copy(SKY_MORNING).lerp(SKY_DUSK, (t - 0.71) / 0.04);
    } else {
      FOG_TMP.copy(SKY_DUSK).lerp(SKY_NIGHT, (t - 0.75) / 0.04);
    }

    const bx = Math.floor((this.phase === 'menu' ? this.world.panoramaCenter.x : this.px) / 4);
    const bz = Math.floor((this.phase === 'menu' ? this.world.panoramaCenter.z : this.pz) / 4);
    if (bx !== this.cachedBiomeX || bz !== this.cachedBiomeZ) {
      this.cachedBiomeX = bx;
      this.cachedBiomeZ = bz;
      this.cachedBiomeId = getBiomeAtWorld(
        this.world,
        this.phase === 'menu' ? this.world.panoramaCenter.x : this.px,
        this.phase === 'menu' ? this.world.panoramaCenter.z : this.pz,
      );
    }
    const biomeCfg = BIOME_SPAWN_CONFIG[this.cachedBiomeId];
    if (biomeCfg.fogTintStrength > 0) {
      FOG_BIOME_TMP.setHex(biomeCfg.fogTintHex);
      FOG_TMP.lerp(FOG_BIOME_TMP, biomeCfg.fogTintStrength * (0.45 + dayFactor * 0.55));
    }

    (this.scene.background as THREE.Color).copy(FOG_TMP);
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.copy(FOG_TMP);
    }

    // Keep clouds fluffy white in daylight, warm peach at dawn/dusk, slate blue at night
    if (this.worldMats) {
      this.worldMats.cloud.color
        .copy(CLOUD_NIGHT)
        .lerp(CLOUD_DAY, dayFactor)
        .lerp(CLOUD_TWILIGHT, dayFactor > 0.15 ? twilight * 0.5 : 0);
    }

    const cx = this.phase === 'menu' ? this.world.panoramaCenter.x : this.px;
    const cz = this.phase === 'menu' ? this.world.panoramaCenter.z : this.pz;
    const orbitR = 115;
    const sx = cx + Math.cos(angle) * orbitR;
    const sy = 28 + sinA * orbitR;
    const sz = cz - 26;
    this.sunMesh.position.set(sx, sy, sz);
    this.moonMesh.position.set(cx - Math.cos(angle) * orbitR, 28 - sinA * orbitR, cz - 26);

    const isDay = sinA >= 0;
    const lx = isDay ? cx + Math.cos(angle) * 38 : cx - Math.cos(angle) * 38;
    const ly = 42 + Math.abs(sinA) * 42;
    this.sunLight.position.set(lx, Math.max(44, ly), cz - 14);
    this.sunLight.target.position.set(cx, this.world.waterLevel + 2, cz);
    this.sunLight.target.updateMatrixWorld();
    this.sunLight.color
      .copy(isDay ? SUN_DAY : SUN_MOON)
      .lerp(SUN_DAWN, isDay ? twilight * 0.3 : 0);
    this.sunLight.intensity = isDay ? 1.45 + dayFactor * 1.15 : 0.72;

    this.ambientFill.intensity = 0.12 + dayFactor * 0.24;

    this.hemiLight.color.copy(HEMI_SKY_NIGHT).lerp(HEMI_SKY_DAY, dayFactor);
    this.hemiLight.groundColor.copy(HEMI_GND_NIGHT).lerp(HEMI_GND_DAY, dayFactor);
    this.hemiLight.intensity = 0.58 + dayFactor * 1.18;

    // Player cave/torch lantern light (cached surface lookup avoids per-frame column scans)
    const sxI = Math.floor(this.px);
    const szI = Math.floor(this.pz);
    if (sxI !== this.cachedSurfX || szI !== this.cachedSurfZ) {
      this.cachedSurfX = sxI;
      this.cachedSurfZ = szI;
      this.cachedSurfY = findSurfaceY(this.world, this.px, this.pz);
    }
    const underground = this.py < this.cachedSurfY - 1.5;
    const holdingTorch = this.hotbar[this.selectedSlot]?.id === 'torch';
    this.playerLight.position.set(this.px, this.py + 1.35, this.pz);
    this.playerLight.intensity =
      this.phase === 'menu'
        ? 0
        : holdingTorch
          ? 2.4
          : underground
            ? 2.05
            : (1 - dayFactor) * 1.35 + 0.18;

    // Place up to 3 nearest torch point lights around camera (active across PC, Mobile & Smart TV!)
    const refX = this.camera.position.x;
    const refY = this.camera.position.y;
    const refZ = this.camera.position.z;
    const torches = this.world.torches;
    if (this.isSoftwareGl || torches.length === 0) {
      for (const tl of this.torchLights) tl.intensity = 0;
    } else {
      this.torchLightTimer -= dt;
      const moved =
        Math.abs(refX - this.lastTorchCamX) +
        Math.abs(refY - this.lastTorchCamY) +
        Math.abs(refZ - this.lastTorchCamZ);
      if (this.torchLightTimer <= 0 || moved > 0.75 || Number.isNaN(this.lastTorchCamX)) {
        this.torchLightTimer = 0.18;
        this.lastTorchCamX = refX;
        this.lastTorchCamY = refY;
        this.lastTorchCamZ = refZ;
        const bestIdx = [-1, -1, -1];
        const bestD2 = [360, 360, 360];
        for (let i = 0; i < torches.length; i++) {
          const to = torches[i];
          const dx = to.x + 0.5 - refX;
          const dy = to.y + 0.7 - refY;
          const dz = to.z + 0.5 - refZ;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 >= bestD2[2]) continue;
          if (d2 < bestD2[0]) {
            bestD2[2] = bestD2[1]; bestIdx[2] = bestIdx[1];
            bestD2[1] = bestD2[0]; bestIdx[1] = bestIdx[0];
            bestD2[0] = d2; bestIdx[0] = i;
          } else if (d2 < bestD2[1]) {
            bestD2[2] = bestD2[1]; bestIdx[2] = bestIdx[1];
            bestD2[1] = d2; bestIdx[1] = i;
          } else {
            bestD2[2] = d2; bestIdx[2] = i;
          }
        }
        for (let i = 0; i < MAX_TORCH_LIGHTS; i++) {
          const tl = this.torchLights[i];
          const idx = bestIdx[i];
          if (idx >= 0) {
            const to = torches[idx];
            tl.position.set(to.x + 0.5, to.y + 0.85, to.z + 0.5);
            tl.intensity = 1.85;
          } else {
            tl.intensity = 0;
          }
        }
      } else {
        for (let i = 0; i < MAX_TORCH_LIGHTS; i++) {
          const tl = this.torchLights[i];
          if (tl.intensity > 0) {
            tl.intensity = 1.85 + Math.sin(this.elapsed * 8.4 + i * 2.5) * 0.2;
          }
        }
      }
    }
  }

  private updateCamera(dt: number): void {
    if (this.phase === 'menu') {
      // Smooth panoramic orbit over the current spawn biome & nearby terrain
      const pc = this.world.panoramaCenter;
      const a = 0.42 + this.elapsed * 0.11;
      const r = this.streamRadius >= 3 ? 20 : 14.5;
      const camX = pc.x + Math.sin(a) * r;
      const camZ = pc.z + Math.cos(a) * r;
      let highestNearby = pc.y;
      const cx0 = Math.floor(camX);
      const cz0 = Math.floor(camZ);
      for (let dz = -2; dz <= 2; dz++) {
        for (let dx = -2; dx <= 2; dx++) {
          const sx = cx0 + dx;
          const sz = cz0 + dz;
          if (!inWorldBounds(this.world, sx, 1, sz)) continue;
          for (let sy = this.world.sizeY - 1; sy > highestNearby; sy--) {
            if (isSolidVoxel(getVoxel(this.world, sx, sy, sz))) {
              highestNearby = sy;
              break;
            }
          }
        }
      }
      const camY = Math.max(pc.y + 9.5, highestNearby + 4.2) + Math.sin(this.elapsed * 0.22) * 0.6;
      this.camera.position.set(camX, camY, camZ);
      this.camera.lookAt(pc.x, pc.y + 1.4, pc.z);
      this.viewmodelRoot.visible = false;
      if (this.playerMesh) this.playerMesh.visible = false;
      if (this.playerShadow) this.playerShadow.visible = false;
      return;
    }

    if (this.stepSmoothY !== 0) {
      this.stepSmoothY *= Math.exp(-13.5 * dt);
      if (Math.abs(this.stepSmoothY) < 0.002) this.stepSmoothY = 0;
    }
    const visualPy = this.py + this.stepSmoothY;

    this.trauma = Math.max(0, this.trauma - dt * 1.8);
    const shake = this.trauma * this.trauma;
    const sx = (Math.random() - 0.5) * shake * 0.18;
    const sy = (Math.random() - 0.5) * shake * 0.18;

    const bobX = this.grounded ? Math.cos(this.bobPhase) * 0.028 : 0;
    const bobY = this.grounded ? Math.abs(Math.sin(this.bobPhase)) * 0.042 : 0;

    if (this.cameraView === 'first') {
      this.camera.position.set(this.px + sx, visualPy + EYE_HEIGHT + bobY + sy, this.pz);
      this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
      this.viewmodelRoot.visible = true;
      if (this.playerShadow) this.playerShadow.visible = false;

      if (this.swingTimer > 0) this.swingTimer = Math.max(0, this.swingTimer - dt);
      const sw = Math.sin((this.swingTimer / 0.26) * Math.PI);
      this.viewmodelRoot.position.set(
        0.38 + bobX * 0.75 - sw * 0.14,
        -0.31 - bobY * 0.65 - sw * 0.1,
        -0.68 - sw * 0.16,
      );
      this.viewmodelRoot.rotation.set(-sw * 0.85, sw * 0.24, -sw * 0.25);
    } else {
      this.viewmodelRoot.visible = false;
      if (this.playerMesh) {
        this.playerMesh.position.y = visualPy;
      }
      if (this.playerShadow) {
        this.playerShadow.visible = this.grounded;
        if (this.grounded) this.playerShadow.position.set(this.px, visualPy + 0.018, this.pz);
      }
      const targetX = this.px;
      const targetY = visualPy + 1.68;
      const targetZ = this.pz;
      const dir = this.getLookDir();
      const maxDist = 4.4;
      const backHit = raycastVoxel(this.world, targetX, targetY, targetZ, -dir.x, -dir.y, -dir.z, maxDist);
      const dist = backHit ? Math.max(0.7, backHit.distance - 0.32) : maxDist;
      this.camera.position.set(
        targetX - dir.x * dist + sx,
        targetY - dir.y * dist + 0.84 + sy,
        targetZ - dir.z * dist,
      );
      this.tmpVec.set(targetX + dir.x * 6, targetY + 0.32 + dir.y * 6, targetZ + dir.z * 6);
      this.camera.lookAt(this.tmpVec);
    }
  }

  // ===========================================================================
  // Main Loop & Events
  // ===========================================================================
  private afterDraw(cb: () => void, pauseMs: number): void {
    if (this.disposed || !this.renderer) return;
    const gl = this.renderer.getContext();
    if ('fenceSync' in gl && typeof gl.fenceSync === 'function') {
      const gl2 = gl as WebGL2RenderingContext;
      const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl2.flush();
      if (!sync) {
        this.timerId = window.setTimeout(cb, pauseMs);
        return;
      }
      const poll = () => {
        if (this.disposed) {
          gl2.deleteSync(sync);
          return;
        }
        const status = gl2.getSyncParameter(sync, gl2.SYNC_STATUS);
        if (status === gl2.UNSIGNALED) {
          this.timerId = window.setTimeout(poll, 8);
        } else {
          gl2.deleteSync(sync);
          this.timerId = window.setTimeout(cb, pauseMs);
        }
      };
      this.timerId = window.setTimeout(poll, 8);
    } else {
      this.timerId = window.setTimeout(cb, pauseMs);
    }
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      const pauseMs = this.phase === 'playing' ? 80 : 180;
      this.afterDraw(() => this.tick(), pauseMs);
    } else {
      this.rafId = window.requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed || !this.renderer) return;
    const now = performance.now();
    // Respect user-selectable FPS limit (60 / 90 / 120 FPS) without reducing graphics quality
    if (!this.isSoftwareGl && this.lastRenderMs > 0) {
      const minFrameMs = 1000 / Math.max(30, this.settings.fpsLimit || 60);
      if (now - this.lastRenderMs < minFrameMs - 1.5) {
        this.scheduleNextFrame();
        return;
      }
    }
    this.lastRenderMs = now;
    const rawDt = (now - this.lastFrameMs) / 1000;
    this.lastFrameMs = now;
    const dt = this.isSoftwareGl ? Math.min(0.08, Math.max(0.025, rawDt)) : Math.min(0.05, Math.max(0.001, rawDt));

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
    } else if (this.phase !== 'paused') {
      this.elapsed += dt;
      if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);
      if (this.bowCooldown > 0) this.bowCooldown = Math.max(0, this.bowCooldown - dt);
      if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      if (this.hurtAlpha > 0) {
        this.hurtAlpha = Math.max(0, this.hurtAlpha - dt * 2.2);
      }
      if (this.toast) {
        this.toast.timer -= dt;
        if (this.toast.timer <= 0) {
          this.toast = null;
          this.hudDirty = true;
        }
      }

      if (this.phase === 'playing') {
        if (this.playGraceTimer > 0) this.playGraceTimer = Math.max(0, this.playGraceTimer - dt);
        this.updatePlayer(dt);
        this.syncStreamedChunks(false);
        this.updateMining(dt);
        this.updateMobs(dt);
        this.updateArrows(dt);
      } else {
        // Gentle idle life in menu panorama
        this.updateMobs(dt * 0.55);
      }

      this.fxThrottleTick = (this.fxThrottleTick + 1) & 1;
      if (!this.isTv || this.fxThrottleTick === 0) {
        this.animateTorchFlames();
      }
      this.updateClouds(dt);
      this.updateParticles(dt);
      this.updateSkyAndLights(dt);

      // Tick live furnace smelting so ores/food finish while exploring
      if (this.phase === 'playing' && this.furnace.recipeKey && this.furnace.fuelUnits > 0) {
        const res = stepFurnace(this.furnace, dt);
        if (res.completed && res.outputId) {
          this.audio.playCraft();
          this.pushToast(`Lò nung xong! +${res.outputCount} ${ASSET_MAP[res.outputId].shortName}`);
          this.hudDirty = true;
        }
      }
    }

    this.updateCamera(dt);
    if (this.renderer.shadowMap.enabled && !this.renderer.shadowMap.autoUpdate) {
      this.shadowFrameTick = (this.shadowFrameTick + 1) & 1;
      if (this.shadowFrameTick === 0) {
        this.renderer.shadowMap.needsUpdate = true;
      }
    }
    this.renderer.render(this.scene, this.camera);

    // Measure live smoothed FPS over 500ms windows (accurate at 120 FPS and on Smart TVs)
    if (this.fpsWindowStart === 0) this.fpsWindowStart = now;
    this.fpsFrameCount++;
    const fpsElapsed = now - this.fpsWindowStart;
    if (fpsElapsed >= 500) {
      const measured = Math.max(1, Math.round((this.fpsFrameCount * 1000) / fpsElapsed));
      this.currentFps = measured;
      this.fpsFrameCount = 0;
      this.fpsWindowStart = now;
      this.hudDirty = true;
    }

    this.hudAccum += dt;
    if (this.hudDirty || (this.phase === 'playing' && this.hudAccum >= 0.25)) {
      const aimKey = this.aimHit ? `${this.aimHit.x},${this.aimHit.y},${this.aimHit.z},${this.aimHit.voxel}` : '';
      const sig = `${Math.floor(this.px)},${Math.floor(this.py)},${Math.floor(this.pz)}|${formatCompass(this.yaw)}|${Math.floor(this.timeOfDay * 200)}|${aimKey}|${Math.round(this.hp)}|${Math.round(this.hunger)}|${this.currentFps}|${this.mineProgress.toFixed(2)}`;
      if (this.hudDirty || sig !== this.lastHudSig) {
        this.lastHudSig = sig;
        this.emitHud();
      } else {
        this.hudAccum = 0;
      }
    }

    this.scheduleNextFrame();
  }

  private clearInputs(): void {
    this.keys.clear();
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchTurnX = 0;
    this.touchTurnY = 0;
    this.mineHeld = false;
    this.mouseMineHeld = false;
    this.dragActive = false;
    this.dragMoved = false;
    this.mineProgress = 0;
    this.mineTargetKey = '';
    this.tvEnterDownMs = 0;
  }

  private computePixelRatio(w: number, h: number): number {
    if (this.isSoftwareGl) return 1;
    if (this.isTv) {
      // Static crisp HD cap on Smart TV (up to 1280x720, zero mid-game resolution rescaling stalls)
      const maxPx = 1280 * 720;
      const area = Math.max(1, w * h);
      return area > maxPx ? Math.max(0.33, Math.sqrt(maxPx / area)) : 1;
    }
    const maxDpr = this.isCompact ? 1.5 : 2;
    return Math.min(window.devicePixelRatio || 1, maxDpr);
  }

  private readonly handleResize = (): void => {
    if (!this.renderer || this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    const cur = new THREE.Vector2();
    this.renderer.getSize(cur);
    if (cur.x === w && cur.y === h) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(this.computePixelRatio(w, h));
    this.renderer.setSize(w, h);
    if (this.world) {
      this.renderer.render(this.scene, this.camera);
    }
  };

  private readonly handleKeyDown = (e: KeyboardEvent): void => {
    if (this.phase !== 'playing') return;
    const target = e.target;
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
    const code = normalizeKeyCode(e);
    const kc = e.keyCode || 0;
    if (code === 'Space' || code.startsWith('Arrow') || code === 'Enter' || code === 'NumpadEnter') {
      e.preventDefault();
    }

    this.audio.unlock();
    const isNew = !this.keys.has(code);
    this.keys.add(code);

    if (!isNew) return;
    const kb = this.settings.keybinds;
    if (code === kb.jump || (this.isTv && (code === 'Digit0' || kc === 403))) {
      this.triggerJump();
    } else if (code === kb.use || kc === 404) {
      this.triggerUse();
    } else if (code === kb.drop) {
      this.dropHotbarItem(this.selectedSlot, e.shiftKey);
    } else if (code === kb.camera || kc === 406) {
      this.toggleCameraView();
    } else if (code === kb.bag || kc === 405) {
      e.preventDefault();
      this.callbacks.onOpenBag('bag');
    } else if (
      code === kb.pause ||
      code === 'Escape' ||
      code === 'Backspace' ||
      e.key === 'GoBack' ||
      e.key === 'BrowserBack' ||
      kc === 461 ||
      kc === 10009
    ) {
      e.preventDefault();
      this.callbacks.onPauseRequest();
    } else if (this.isTv && (code === 'Enter' || code === 'NumpadEnter' || kc === 23)) {
      this.tvEnterDownMs = performance.now();
      this.mineHeld = true;
      this.tryMeleeAttack();
    } else if (code === 'PageUp' || code === 'ChannelUp' || kc === 427) {
      e.preventDefault();
      this.selectSlot((this.selectedSlot + 1) % HOTBAR_SIZE);
    } else if (code === 'PageDown' || code === 'ChannelDown' || kc === 428) {
      e.preventDefault();
      this.selectSlot((this.selectedSlot - 1 + HOTBAR_SIZE) % HOTBAR_SIZE);
    } else if (code.startsWith('Digit')) {
      const n = Number(code.slice(5));
      if (n >= 1 && n <= HOTBAR_SIZE) this.selectSlot(n - 1);
    }
  };

  private readonly handleKeyUp = (e: KeyboardEvent): void => {
    const code = normalizeKeyCode(e);
    const kc = e.keyCode || 0;
    this.keys.delete(code);
    if (e.code) this.keys.delete(e.code);
    if (this.isTv && (code === 'Enter' || code === 'NumpadEnter' || kc === 23)) {
      const heldMs = this.tvEnterDownMs > 0 ? performance.now() - this.tvEnterDownMs : 999;
      this.tvEnterDownMs = 0;
      this.mineHeld = false;
      this.mineProgress = 0;
      this.mineTargetKey = '';
      if (heldMs < 260 && this.phase === 'playing') {
        this.triggerUse();
      }
    }
  };

  private readonly handleBlur = (): void => {
    this.clearInputs();
  };

  private readonly handleVisibility = (): void => {
    if (document.hidden) this.clearInputs();
  };

  private readonly handlePointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.renderer?.domElement;
    if (!this.pointerLocked) {
      this.mouseMineHeld = false;
    }
    this.hudDirty = true;
  };

  private readonly handleMouseDown = (e: MouseEvent): void => {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    const canvas = this.renderer?.domElement;
    if (!canvas) return;

    if (e.button === 0) {
      if (this.pointerLocked) {
        this.mouseMineHeld = true;
        this.tryMeleeAttack();
      } else {
        this.dragActive = true;
        this.dragMoved = false;
        this.dragLastX = e.clientX;
        this.dragLastY = e.clientY;
        this.mouseMineHeld = true;
        this.tryMeleeAttack();
        if (this.settings.touchMode !== 'on' && !this.isCompact && !this.isTv && canvas.requestPointerLock) {
          try {
            const p = canvas.requestPointerLock() as unknown as Promise<void> | undefined;
            p?.catch?.(() => {});
          } catch {
            // Drag fallback stays active
          }
        }
      }
    } else if (e.button === 2) {
      e.preventDefault();
      this.performUseOrPlace();
    }
  };

  private readonly handleMouseMove = (e: MouseEvent): void => {
    if (this.phase !== 'playing') return;
    if (this.pointerLocked) {
      this.addLookDelta(e.movementX, e.movementY);
    } else if (this.dragActive) {
      const dx = e.clientX - this.dragLastX;
      const dy = e.clientY - this.dragLastY;
      this.dragLastX = e.clientX;
      this.dragLastY = e.clientY;
      if (Math.hypot(dx, dy) > 2) {
        this.dragMoved = true;
        this.mouseMineHeld = false;
        this.mineProgress = 0;
      }
      this.addLookDelta(dx * 1.45, dy * 1.45);
    }
  };

  private readonly handleMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) {
      this.mouseMineHeld = false;
      this.dragActive = false;
      if (this.dragMoved) {
        this.mineProgress = 0;
        this.mineTargetKey = '';
      }
      this.dragMoved = false;
    }
  };

  private readonly handleWheel = (e: WheelEvent): void => {
    if (this.phase !== 'playing') return;
    e.preventDefault();
    this.selectSlot(this.selectedSlot + (e.deltaY > 0 ? 1 : -1));
  };

  private readonly handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private readonly handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.clearInputs();
    this.callbacks.onWebglError('Mất kết nối đồ hoạ 3D (WebGL). Vui lòng tải lại trang.');
  };

  private bindEvents(): void {
    const canvas = this.renderer?.domElement;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('mousemove', this.handleMouseMove);
    window.addEventListener('mouseup', this.handleMouseUp);
    window.addEventListener('resize', this.handleResize);
    document.addEventListener('visibilitychange', this.handleVisibility);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    if (canvas) {
      canvas.addEventListener('mousedown', this.handleMouseDown);
      canvas.addEventListener('wheel', this.handleWheel, { passive: false });
      canvas.addEventListener('contextmenu', this.handleContextMenu);
      canvas.addEventListener('webglcontextlost', this.handleContextLost);
    }
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(this.handleResize);
      this.resizeObserver.observe(this.container);
    }
  }

  public dispose(): void {
    this.disposed = true;
    window.cancelAnimationFrame(this.rafId);
    window.clearTimeout(this.timerId);

    const canvas = this.renderer?.domElement;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('mousemove', this.handleMouseMove);
    window.removeEventListener('mouseup', this.handleMouseUp);
    window.removeEventListener('resize', this.handleResize);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    if (canvas) {
      canvas.removeEventListener('mousedown', this.handleMouseDown);
      canvas.removeEventListener('wheel', this.handleWheel);
      canvas.removeEventListener('contextmenu', this.handleContextMenu);
      canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    }
    this.resizeObserver?.disconnect();

    this.clearAllChunkMeshes();
    this.torchStickMesh?.dispose();
    this.torchCoalMesh?.dispose();
    this.torchFlameOuterMesh?.dispose();
    this.torchFlameInnerMesh?.dispose();
    this.torchSoulOuterMesh?.dispose();
    this.torchSoulInnerMesh?.dispose();
    this.torchRedOuterMesh?.dispose();
    this.torchRedInnerMesh?.dispose();
    this.cloudMesh?.dispose();
    this.particleMesh.dispose();

    this.unitBoxGeo.dispose();
    this.contactShadowGeo.dispose();
    this.contactShadowMat?.dispose();
    this.contactShadowTex?.dispose();
    this.torchStickGeo.dispose();
    this.torchCoalGeo.dispose();
    this.torchFlameOuterGeo.dispose();
    this.torchFlameInnerGeo.dispose();
    this.cloudGeo.dispose();
    this.particleGeo.dispose();
    this.particleMat.dispose();
    this.aimOutline.geometry.dispose();
    (this.aimOutline.material as THREE.Material).dispose();
    this.crackMesh.geometry.dispose();
    this.crackMat.dispose();
    this.sunMesh.geometry.dispose();
    this.moonMesh.geometry.dispose();
    this.skyMat.dispose();
    this.moonMat.dispose();

    while (this.oceanGroup.children.length > 0) {
      (this.oceanGroup.children.pop() as THREE.Mesh).geometry.dispose();
    }

    this.entityRes?.dispose();
    this.blockRes?.dispose();
    this.worldMats?.dispose();
    this.textures?.dispose();
    this.envRT?.dispose();
    this.audio.dispose();

    if (this.renderer) {
      if (canvas && canvas.parentElement === this.container) {
        this.container.removeChild(canvas);
      }
      this.renderer.dispose();
      this.renderer = null;
    }
  }
}
