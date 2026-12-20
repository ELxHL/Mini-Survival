import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { BLOCK_MAP, isBlockId, type BlockId } from './blocks';
import {
  applyExplodeAmount,
  attachWireframeOverlay,
  createBlockGroup,
  createBlockResources,
  syncWireframeOverlay,
  type BlockResources,
} from './blockMeshes';
import {
  ASSET_MAP,
  FEATURED_FOUR,
  FEATURED_NPC_ALT,
  isNpcId,
  isToolId,
  type AnimState,
  type AssetId,
  type CatalogCategory,
  type NpcId,
  type ToolTier,
} from './catalog';
import {
  animateEntity,
  createEntityGroup,
  createEntityResources,
  getShowcasePoseTime,
  type EntityResources,
} from './entityMeshes';
import { createTextureLibrary, type TextureLibrary } from './textures';
import { SoundEngine } from './audio';
import {
  coordKey,
  createInitialIsland,
  createInitialNpcs,
  getPlacementCoord,
  isWithinBuildBounds,
  MAX_WORLD_NPCS,
  parseCoordKey,
  placeBlock,
  removeBlock,
  type BuildTool,
  type GamePhase,
  type LightingPreset,
  type Vec3i,
  type ViewMode,
  type WorldGrid,
} from './worldLogic';

interface LightingConfig {
  sunColor: THREE.Color;
  sunIntensity: number;
  sunPos: THREE.Vector3;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  rimColor: THREE.Color;
  rimIntensity: number;
  skyTop: THREE.Color;
  skyHorizon: THREE.Color;
  skyBottom: THREE.Color;
  fogColor: THREE.Color;
  fogDensity: number;
  exposure: number;
  starOpacity: number;
  lanternIntensity: number;
  lanternEmissive: number;
  goldEmissive: number;
}

const LIGHTING_PRESETS: Record<LightingPreset, LightingConfig> = {
  day: {
    sunColor: new THREE.Color(0xfff1d6),
    sunIntensity: 2.15,
    sunPos: new THREE.Vector3(11, 16, 10),
    hemiSky: new THREE.Color(0x95c8f8),
    hemiGround: new THREE.Color(0x3f362a),
    hemiIntensity: 0.62,
    rimColor: new THREE.Color(0x7cbef5),
    rimIntensity: 0.45,
    skyTop: new THREE.Color(0x286cb2),
    skyHorizon: new THREE.Color(0xbce0f4),
    skyBottom: new THREE.Color(0x8cb8d6),
    fogColor: new THREE.Color(0xbce0f4),
    fogDensity: 0.011,
    exposure: 0.98,
    starOpacity: 0,
    lanternIntensity: 0.5,
    lanternEmissive: 0.65,
    goldEmissive: 0.16,
  },
  sunset: {
    sunColor: new THREE.Color(0xffb469),
    sunIntensity: 2.45,
    sunPos: new THREE.Vector3(14, 7.5, 10.5),
    hemiSky: new THREE.Color(0x7c90c4),
    hemiGround: new THREE.Color(0x472d28),
    hemiIntensity: 0.58,
    rimColor: new THREE.Color(0xff8e63),
    rimIntensity: 0.62,
    skyTop: new THREE.Color(0x23335e),
    skyHorizon: new THREE.Color(0xf09f67),
    skyBottom: new THREE.Color(0x4a3952),
    fogColor: new THREE.Color(0xd98f66),
    fogDensity: 0.013,
    exposure: 0.98,
    starOpacity: 0.25,
    lanternIntensity: 3.6,
    lanternEmissive: 1.55,
    goldEmissive: 0.28,
  },
  night: {
    sunColor: new THREE.Color(0x95bef5),
    sunIntensity: 1.2,
    sunPos: new THREE.Vector3(-10, 15, 9),
    hemiSky: new THREE.Color(0x2f4e7a),
    hemiGround: new THREE.Color(0x141922),
    hemiIntensity: 0.55,
    rimColor: new THREE.Color(0xf5b86c),
    rimIntensity: 0.48,
    skyTop: new THREE.Color(0x0a1424),
    skyHorizon: new THREE.Color(0x1b3252),
    skyBottom: new THREE.Color(0x0f1c30),
    fogColor: new THREE.Color(0x1b3252),
    fogDensity: 0.015,
    exposure: 1.0,
    starOpacity: 0.95,
    lanternIntensity: 9.5,
    lanternEmissive: 2.8,
    goldEmissive: 0.4,
  },
};

const POND_CELLS: readonly Vec3i[] = [
  { x: -1, y: 1, z: 1 },
  { x: 0, y: 1, z: 1 },
  { x: -1, y: 1, z: 2 },
];

const NEIGHBOR_DIRS: readonly Vec3i[] = [
  { x: 1, y: 0, z: 0 },
  { x: -1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: -1, z: 0 },
  { x: 0, y: 0, z: 1 },
  { x: 0, y: 0, z: -1 },
];

interface Particle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  vrx: number;
  vry: number;
  life: number;
  maxLife: number;
  scale: number;
}

interface PopAnim {
  group: THREE.Group;
  t: number;
}

export interface EngineCallbacks {
  onBlockCountChange: (count: number) => void;
  onWebglError: (message: string) => void;
  onLineupPick: (id: AssetId) => void;
}

interface DeviceProfile {
  isIos: boolean;
  isLowPowerMobile: boolean;
  isOldIos: boolean;
}

function detectDeviceProfile(): DeviceProfile {
  if (typeof navigator === 'undefined') {
    return { isIos: false, isLowPowerMobile: false, isOldIos: false };
  }
  const ua = navigator.userAgent || '';
  const isIos =
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);
  const isMobile = isIos || /Android|Mobile|iPod/i.test(ua);
  const minScreen =
    typeof window !== 'undefined' && window.screen
      ? Math.min(window.screen.width, window.screen.height)
      : 1024;
  // iPhone 6s / SE / 7 / 8 run 375x667 (or 320x568) logical screen with 2GB RAM & A9-class GPU
  const isOldIos = isIos && minScreen <= 375;
  const isLowPowerMobile = isOldIos || (isMobile && minScreen <= 430);
  return { isIos, isLowPowerMobile, isOldIos };
}

// Reusable scratch math objects (zero GC in render loop)
const _vec3 = new THREE.Vector3();
const _vec2 = new THREE.Vector2();
const _spherical = new THREE.Spherical();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl =
      probe.getContext('webgl2') ||
      (probe.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class TerraBlockEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private device: DeviceProfile;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private controls!: OrbitControls;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private textures!: TextureLibrary;
  private resources!: BlockResources;
  private entityResources!: EntityResources;
  private sound: SoundEngine;

  // Lighting & sky
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;
  private lanternLight!: THREE.PointLight;
  private fog!: THREE.FogExp2;
  private skyMat!: THREE.ShaderMaterial;
  private cloudsGroup!: THREE.Group;
  private starsPoints!: THREE.Points;
  private starsMat!: THREE.PointsMaterial;
  private waterTiles: Array<{ coord: Vec3i; mesh: THREE.Mesh }> = [];
  private waterMat!: THREE.MeshPhysicalMaterial;
  private tuftInstanced!: THREE.InstancedMesh;
  private extraDisposables: Array<{ dispose: () => void }> = [];

  // Scene roots
  private worldRoot = new THREE.Group();
  private blocksContainer = new THREE.Group();
  private npcsContainer = new THREE.Group();
  private worldNpcs: Array<{ id: NpcId; group: THREE.Group; offset: number }> = [];
  private lineupRoot = new THREE.Group();
  private lineupItemsGroup = new THREE.Group();
  private lineupAnimated: Array<{ group: THREE.Group; offset: number }> = [];
  private lineupHits: THREE.Mesh[] = [];
  private lineupShadowGeo!: THREE.CircleGeometry;
  private lineupShadowMat!: THREE.MeshBasicMaterial;
  private lineupHitGeo!: THREE.BoxGeometry;
  private inspectRoot = new THREE.Group();
  private heroMount = new THREE.Group();
  private heroGroup: THREE.Group | null = null;
  private heroWire: THREE.Group | null = null;
  private heroAssetId: AssetId | null = null;

  // Voxel data & lookup
  private grid: WorldGrid = new Map();
  private visualMap = new Map<string, THREE.Group>();
  private hitMap = new Map<string, THREE.Mesh>();
  private hitList: THREE.Mesh[] = [];
  private popAnims: PopAnim[] = [];

  // Hover preview & raycasting
  private raycaster = new THREE.Raycaster();
  private hoverPlaceMesh!: THREE.Group;
  private hoverBreakMesh!: THREE.LineSegments;
  private hoveredBase: Vec3i | null = null;
  private hoveredPlace: Vec3i | null = null;
  private lastRaycastMs = 0;
  private pointerDownPos = { x: 0, y: 0, button: 0, active: false };

  // Pooled debris particles
  private readonly maxParticles = 56;
  private particles: Particle[] = [];
  private particleMesh!: THREE.InstancedMesh;
  private activeParticleCount = 0;

  // State mirrors
  private phase: GamePhase = 'title';
  private mode: ViewMode = 'world';
  private tool: BuildTool = 'place';
  private activeCategory: CatalogCategory = 'block';
  private selectedAsset: AssetId = 'grass';
  private selectedBlock: BlockId = 'grass';
  private toolTier: ToolTier = 'diamond';
  private animState: AnimState = 'idle';
  private npcLineupPage: 0 | 1 = 0;
  private lighting: LightingPreset = 'day';
  private targetExplode = 0;
  private currentExplode = 0;
  private showWireframe = false;

  // Camera transition
  private camTransition: {
    pos: THREE.Vector3;
    target: THREE.Vector3;
  } | null = null;
  private keysHeld = new Set<string>();
  private titleOrbitAngle = 0.68;

  // Loop & software-GL pacing
  private frameId = 0;
  private renderBusy = false;
  private renderDirty = false;
  private disposed = false;
  private lastTimeMs = 0;
  private elapsed = 0;
  private lightingSettled = true;
  private wasNarrow = false;
  private resizeObserver: ResizeObserver | null = null;
  private canvasEl: HTMLCanvasElement | null = null;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.sound = new SoundEngine();
    this.isSoftwareGl = detectSoftwareGl();
    this.device = detectDeviceProfile();

    try {
      this.initRenderer();
      this.initScene();
      this.initLightingAndSky();
      this.initWorldStage();
      this.initLineupStage();
      this.initInspectStage();
      this.initParticles();
      this.initHoverIndicators();
      this.resetWorld(true);
      this.setHeroAsset('grass');
      this.wasNarrow = this.container.clientWidth < 768;
      this.applyCameraImmediate('title');
      this.bindEvents();

      if (!this.isSoftwareGl && !this.device.isOldIos) {
        this.renderer.compile(this.scene, this.camera);
      }

      this.lastTimeMs = performance.now();
      this.requestRender();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Không thể khởi tạo WebGL trên trình duyệt này.';
      this.callbacks.onWebglError(msg);
    }
  }

  private initRenderer(): void {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);

    const dpr = window.devicePixelRatio || 1;
    const pixelRatio = this.isSoftwareGl
      ? 1
      : this.device.isOldIos
        ? Math.min(dpr, 1.25)
        : this.device.isLowPowerMobile
          ? Math.min(dpr, 1.5)
          : Math.min(dpr, 2);

    const rendererOpts: THREE.WebGLRendererParameters = {
      antialias: !this.isSoftwareGl && !this.device.isOldIos,
      powerPreference: this.device.isIos ? 'default' : 'high-performance',
    };
    try {
      this.renderer = new THREE.WebGLRenderer(rendererOpts);
    } catch {
      this.renderer = new THREE.WebGL1Renderer(rendererOpts);
    }
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = LIGHTING_PRESETS.day.exposure;
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height, false);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && !this.device.isOldIos;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.setAttribute('data-testid', 'terrablock-canvas');
    this.canvasEl = canvas;
    this.container.appendChild(canvas);
  }

  private initScene(): void {
    this.scene = new THREE.Scene();
    this.fog = new THREE.FogExp2(
      LIGHTING_PRESETS.day.fogColor.getHex(),
      LIGHTING_PRESETS.day.fogDensity,
    );
    this.scene.fog = this.fog;
    this.scene.background = LIGHTING_PRESETS.day.skyHorizon.clone();

    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const roomEnv = new RoomEnvironment();
      this.envRenderTarget = pmrem.fromScene(roomEnv, 0.04);
      this.scene.environment = this.envRenderTarget.texture;
      (this.scene as THREE.Scene & { environmentIntensity?: number }).environmentIntensity = 0.42;
      roomEnv.dispose();
      pmrem.dispose();
    } catch {
      // Continue with direct & hemisphere lighting on WebGL 1 devices
    }

    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 180);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.autoRotate = false;
    this.controls.enablePan = false;
    this.controls.minDistance = 2.0;
    this.controls.maxDistance = 24;
    this.controls.minPolarAngle = 0.18;
    this.controls.maxPolarAngle = Math.PI * 0.62;
    this.controls.enabled = false; // Enabled once user enters 'playing'

    const isCompactGpu = this.isSoftwareGl || this.device.isLowPowerMobile;
    this.textures = createTextureLibrary(
      this.renderer.capabilities.getMaxAnisotropy(),
      this.device.isLowPowerMobile,
    );
    this.resources = createBlockResources(this.textures, isCompactGpu);
    this.entityResources = createEntityResources(this.resources, isCompactGpu);

    this.scene.add(this.worldRoot);
    this.worldRoot.add(this.blocksContainer);
    this.worldRoot.add(this.npcsContainer);
    this.scene.add(this.lineupRoot);
    this.lineupRoot.visible = false;
    this.scene.add(this.inspectRoot);
    this.inspectRoot.visible = false;
  }

  private initLightingAndSky(): void {
    const cfg = LIGHTING_PRESETS.day;

    this.sunLight = new THREE.DirectionalLight(cfg.sunColor, cfg.sunIntensity);
    this.sunLight.position.copy(cfg.sunPos);
    this.sunLight.castShadow = !this.isSoftwareGl && !this.device.isOldIos;
    const shadowSize = this.device.isLowPowerMobile ? 512 : 1024;
    this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 42;
    const d = 9.5;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);

    this.hemiLight = new THREE.HemisphereLight(
      cfg.hemiSky,
      cfg.hemiGround,
      cfg.hemiIntensity,
    );
    this.scene.add(this.hemiLight);

    this.rimLight = new THREE.DirectionalLight(cfg.rimColor, cfg.rimIntensity);
    this.rimLight.position.set(-10, 8, -11);
    this.scene.add(this.rimLight);

    this.lanternLight = new THREE.PointLight(
      0xffba63,
      cfg.lanternIntensity,
      11,
      1.6,
    );
    this.lanternLight.position.set(2, 2.25, 1);
    this.scene.add(this.lanternLight);

    // Smooth atmospheric vertical gradient sky dome
    const skyGeo = new THREE.SphereGeometry(120, 24, 16);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTop: { value: cfg.skyTop.clone() },
        uHorizon: { value: cfg.skyHorizon.clone() },
        uBottom: { value: cfg.skyBottom.clone() },
        uSunDir: { value: cfg.sunPos.clone().normalize() },
        uSunColor: { value: cfg.sunColor.clone() },
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uHorizon;
        uniform vec3 uBottom;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        varying vec3 vWorldDir;
        void main() {
          vec3 d = normalize(vWorldDir);
          // Shift horizon slightly lower so elevated 3/4 cameras still see the luminous horizon band
          float h = d.y + 0.22;
          vec3 upper = mix(uHorizon, uTop, smoothstep(0.0, 0.62, max(h, 0.0)));
          vec3 col = mix(uBottom, upper, smoothstep(-0.55, 0.02, h));
          float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
          col += uSunColor * pow(sunDot, 20.0) * 0.24;
          col += uSunColor * smoothstep(0.996, 0.999, sunDot) * 0.5;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const skyMesh = new THREE.Mesh(skyGeo, this.skyMat);
    skyMesh.frustumCulled = false;
    this.scene.add(skyMesh);
    this.extraDisposables.push(skyGeo, this.skyMat);

    // Distant soft stylized cloud clusters
    this.cloudsGroup = new THREE.Group();
    const puffGeo = new THREE.IcosahedronGeometry(1, 1);
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.96,
      metalness: 0,
      transparent: true,
      opacity: 0.86,
    });
    this.extraDisposables.push(puffGeo, cloudMat);

    const cloudSpecs = [
      { x: -24, y: 7.5, z: -28, s: 1.9 },
      { x: 22, y: 9.2, z: -32, s: 2.2 },
      { x: 28, y: 4.4, z: 4, s: 1.6 },
      { x: -28, y: 3.8, z: 12, s: 1.8 },
      { x: -12, y: 15.6, z: -46, s: 2.3 },
    ];
    for (const cs of cloudSpecs) {
      const cluster = new THREE.Group();
      const offsets: Array<[number, number, number, number]> = [
        [0, 0, 0, 1.4],
        [-1.2, -0.25, 0.15, 0.95],
        [1.25, -0.2, -0.1, 1.05],
        [0.45, 0.45, 0.2, 0.85],
      ];
      for (const [ox, oy, oz, r] of offsets) {
        const m = new THREE.Mesh(puffGeo, cloudMat);
        m.position.set(ox, oy, oz);
        m.scale.set(r * 1.25, r * 0.72, r * 0.95);
        cluster.add(m);
      }
      cluster.position.set(cs.x, cs.y, cs.z);
      cluster.scale.setScalar(cs.s);
      cluster.userData.baseX = cs.x;
      cluster.userData.speed = 0.08 + (cs.s - 1.5) * 0.04;
      this.cloudsGroup.add(cluster);
    }
    this.scene.add(this.cloudsGroup);

    // Gentle twinkling starfield for twilight/night preset
    const starCount = 160;
    const starPos = new Float32Array(starCount * 3);
    let seed = 4242;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < starCount; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(0.18 + rand() * 0.82);
      const r = 92;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starsMat = new THREE.PointsMaterial({
      color: 0xf4f7ff,
      size: 0.75,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
    });
    this.starsPoints = new THREE.Points(starGeo, this.starsMat);
    this.scene.add(this.starsPoints);
    this.extraDisposables.push(starGeo, this.starsMat);
  }

  private initWorldStage(): void {
    // Sculpted tapered rocky underside beneath the floating island (y < -0.5)
    const underside = new THREE.Group();
    const rockSpecs: Array<{
      rTop: number;
      rBot: number;
      h: number;
      segs: number;
      p: [number, number, number];
      rot: number;
      dark?: boolean;
    }> = [
      { rTop: 2.95, rBot: 1.55, h: 1.35, segs: 9, p: [0, -1.16, 0], rot: 0.2 },
      { rTop: 1.8, rBot: 0.65, h: 1.75, segs: 7, p: [-0.25, -2.25, 0.15], rot: 0.7, dark: true },
      { rTop: 1.15, rBot: 0.35, h: 1.4, segs: 6, p: [1.55, -1.25, 0.9], rot: 1.2 },
      { rTop: 1.2, rBot: 0.38, h: 1.5, segs: 6, p: [-1.6, -1.3, -0.8], rot: 0.4, dark: true },
      { rTop: 0.95, rBot: 0.28, h: 1.2, segs: 6, p: [1.25, -1.15, -1.45], rot: 2.1 },
      { rTop: 0.9, rBot: 0.24, h: 1.15, segs: 6, p: [-1.2, -1.15, 1.45], rot: 1.6 },
      { rTop: 0.62, rBot: 0.14, h: 1.1, segs: 5, p: [0.15, -3.35, -0.1], rot: 0.9, dark: true },
    ];
    for (const rs of rockSpecs) {
      const geo = new THREE.CylinderGeometry(rs.rTop, rs.rBot, rs.h, rs.segs);
      const mesh = new THREE.Mesh(
        geo,
        rs.dark ? this.resources.materials.basalt : this.resources.materials.stone,
      );
      mesh.position.set(rs.p[0], rs.p[1], rs.p[2]);
      mesh.rotation.y = rs.rot;
      mesh.receiveShadow = true;
      underside.add(mesh);
      this.extraDisposables.push(geo);
    }

    // Two tiny detached floating pebbles orbiting silently underneath
    const orbiterA = new THREE.Mesh(
      this.resources.geometries.pebble,
      this.resources.materials.stone,
    );
    orbiterA.position.set(2.55, -2.55, 1.2);
    orbiterA.scale.set(2.6, 2.0, 2.4);
    const orbiterB = new THREE.Mesh(
      this.resources.geometries.pebble,
      this.resources.materials.basalt,
    );
    orbiterB.position.set(-2.6, -2.85, 0.8);
    orbiterB.scale.set(2.2, 1.7, 2.0);
    underside.add(orbiterA, orbiterB);
    this.worldRoot.add(underside);

    // Sunken shimmering pond water tiles
    const waterGeo = new THREE.BoxGeometry(0.98, 0.56, 0.98);
    this.waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x3eaac4,
      roughness: 0.08,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    this.extraDisposables.push(waterGeo, this.waterMat);

    for (const cell of POND_CELLS) {
      const m = new THREE.Mesh(waterGeo, this.waterMat);
      m.position.set(cell.x, 0.88, cell.z);
      m.renderOrder = 2;
      this.worldRoot.add(m);
      this.waterTiles.push({ coord: cell, mesh: m });
    }

    // Single InstancedMesh for subtle ambient 3D grass tufts atop open meadow blocks
    const tuftCap = 96;
    this.tuftInstanced = new THREE.InstancedMesh(
      this.resources.geometries.grassBlade,
      this.resources.materials.grassBright,
      tuftCap,
    );
    this.tuftInstanced.count = 0;
    this.tuftInstanced.frustumCulled = false;
    this.worldRoot.add(this.tuftInstanced);
  }

  private initLineupStage(): void {
    // Sculpted floating stone shelf presenting the 4 core survival blocks side-by-side
    const tileBoxUv = (geo: THREE.BufferGeometry, scale = 0.72) => {
      const uv = geo.getAttribute('uv');
      const pos = geo.getAttribute('position');
      const norm = geo.getAttribute('normal');
      for (let i = 0; i < uv.count; i++) {
        const ax = Math.abs(norm.getX(i));
        const ay = Math.abs(norm.getY(i));
        const az = Math.abs(norm.getZ(i));
        if (ay >= ax && ay >= az) {
          uv.setXY(i, pos.getX(i) * scale, pos.getZ(i) * scale);
        } else if (az >= ax) {
          uv.setXY(i, pos.getX(i) * scale, pos.getY(i) * scale);
        } else {
          uv.setXY(i, pos.getZ(i) * scale, pos.getY(i) * scale);
        }
      }
      uv.needsUpdate = true;
    };

    const slabGeo = new RoundedBoxGeometry(6.7, 0.24, 1.95, 2, 0.08);
    tileBoxUv(slabGeo, 0.65);
    const slab = new THREE.Mesh(slabGeo, this.resources.materials.stoneLight);
    slab.position.set(0, -0.1, 0);
    slab.receiveShadow = true;

    const rimGeo = new RoundedBoxGeometry(6.82, 0.1, 2.06, 2, 0.04);
    tileBoxUv(rimGeo, 0.65);
    const rim = new THREE.Mesh(rimGeo, this.resources.materials.stone);
    rim.position.set(0, -0.22, 0);
    rim.receiveShadow = true;

    const baseGeo = new THREE.CylinderGeometry(2.45, 0.95, 0.88, 10);
    const base = new THREE.Mesh(baseGeo, this.resources.materials.basalt);
    base.position.set(0, -0.66, 0);
    base.scale.set(1.22, 1, 0.36);
    base.receiveShadow = true;

    this.lineupShadowGeo = new THREE.CircleGeometry(0.72, 20);
    this.lineupShadowMat = new THREE.MeshBasicMaterial({
      map: this.textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.56,
    });
    this.lineupHitGeo = new THREE.BoxGeometry(1.22, 1.48, 1.22);

    this.lineupRoot.add(slab, rim, base, this.lineupItemsGroup);
    this.extraDisposables.push(
      slabGeo,
      rimGeo,
      baseGeo,
      this.lineupShadowGeo,
      this.lineupShadowMat,
      this.lineupHitGeo,
    );

    this.rebuildLineup('block');
  }

  private rebuildLineup(category: CatalogCategory): void {
    this.lineupItemsGroup.clear();
    this.lineupHits = [];
    this.lineupAnimated = [];

    const xs = [-2.25, -0.75, 0.75, 2.25];
    const items =
      category === 'npc' && this.npcLineupPage === 1
        ? FEATURED_NPC_ALT
        : FEATURED_FOUR[category];

    items.forEach((id, idx) => {
      const x = xs[idx];
      if (isBlockId(id)) {
        const group = createBlockGroup(id, this.resources, true);
        group.position.set(x, 0.56, 0);
        group.scale.setScalar(1.06);
        this.lineupItemsGroup.add(group);
      } else {
        const group = createEntityGroup(id, this.entityResources, this.toolTier);
        const npc = isNpcId(id);
        group.position.set(x, npc ? 0.03 : 0.04, 0);
        group.scale.setScalar(npc ? 0.94 : 1.04);
        group.userData.baseYaw = 0;
        if (npc) {
          animateEntity(group, getShowcasePoseTime('idle'), idx * 0.9, false, 'idle');
        }
        this.lineupItemsGroup.add(group);
        this.lineupAnimated.push({ group, offset: idx * 1.15 });
      }

      const shadowPlane = new THREE.Mesh(this.lineupShadowGeo, this.lineupShadowMat);
      shadowPlane.rotation.x = -Math.PI / 2;
      shadowPlane.position.set(x, 0.03, 0);
      this.lineupItemsGroup.add(shadowPlane);

      const proxy = new THREE.Mesh(this.lineupHitGeo, this.resources.materials.hitProxy);
      proxy.position.set(x, 0.72, 0);
      proxy.userData.lineupAssetId = id;
      this.lineupItemsGroup.add(proxy);
      this.lineupHits.push(proxy);
    });
  }

  private initInspectStage(): void {
    // Sculpted floating stone & moss display pedestal for the Hero Block Inspector
    const topDiscGeo = new THREE.CylinderGeometry(1.44, 1.54, 0.24, 28);
    const topDisc = new THREE.Mesh(topDiscGeo, this.resources.materials.stone);
    topDisc.position.set(0, -0.14, 0);
    topDisc.receiveShadow = true;

    const rimGeo = new THREE.CylinderGeometry(1.38, 1.44, 0.08, 28);
    const rim = new THREE.Mesh(rimGeo, this.resources.materials.stoneLight);
    rim.position.set(0, -0.02, 0);
    rim.receiveShadow = true;

    const baseConeGeo = new THREE.CylinderGeometry(1.36, 0.42, 0.96, 10);
    const baseCone = new THREE.Mesh(baseConeGeo, this.resources.materials.basalt);
    baseCone.position.set(0, -0.72, 0);
    baseCone.receiveShadow = true;

    const shadowGeo = new THREE.CircleGeometry(1.08, 24);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.58,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, 0.03, 0);

    this.inspectRoot.add(topDisc, rim, baseCone, shadowPlane);
    this.extraDisposables.push(topDiscGeo, rimGeo, baseConeGeo, shadowGeo, shadowMat);

    // Subtle decorative smooth pebble flanking the pedestal
    const decPebble = new THREE.Mesh(
      this.resources.geometries.pebble,
      this.resources.materials.stone,
    );
    decPebble.position.set(1.08, 0.05, 0.58);
    decPebble.scale.set(1.45, 0.85, 1.2);
    this.inspectRoot.add(decPebble);

    // Hero block sits flush above pedestal top (y = 0.02)
    this.heroMount.position.set(0, 0.62, 0);
    this.heroMount.scale.setScalar(1.16);
    this.inspectRoot.add(this.heroMount);
  }

  private initParticles(): void {
    const pMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.75,
      metalness: 0.05,
    });
    this.extraDisposables.push(pMat);
    this.particleMesh = new THREE.InstancedMesh(
      this.resources.geometries.particle,
      pMat,
      this.maxParticles,
    );
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;

    for (let i = 0; i < this.maxParticles; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -100,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        vrx: 0,
        vry: 0,
        life: 0,
        maxLife: 0.5,
        scale: 1,
      });
      _dummy.position.set(0, -100, 0);
      _dummy.scale.setScalar(0.0001);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, _color.setHex(0xffffff));
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }
    this.worldRoot.add(this.particleMesh);
  }

  private initHoverIndicators(): void {
    // Placement preview ghost box
    this.hoverPlaceMesh = new THREE.Group();
    const ghostGeo = new RoundedBoxGeometry(0.98, 0.98, 0.98, 1, 0.07);
    const ghostMat = new THREE.MeshBasicMaterial({
      color: 0xe6c068,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    const ghostBox = new THREE.Mesh(ghostGeo, ghostMat);
    const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.015, 1.015, 1.015));
    const placeLineMat = new THREE.LineBasicMaterial({
      color: 0xffe49e,
      transparent: true,
      opacity: 0.9,
    });
    const placeLines = new THREE.LineSegments(edgeGeo, placeLineMat);
    this.hoverPlaceMesh.add(ghostBox, placeLines);
    this.hoverPlaceMesh.visible = false;
    this.hoverPlaceMesh.renderOrder = 4;
    this.worldRoot.add(this.hoverPlaceMesh);

    // Break target wireframe
    const breakLineMat = new THREE.LineBasicMaterial({
      color: 0xff7b5c,
      transparent: true,
      opacity: 0.95,
    });
    this.hoverBreakMesh = new THREE.LineSegments(edgeGeo, breakLineMat);
    this.hoverBreakMesh.visible = false;
    this.hoverBreakMesh.renderOrder = 4;
    this.worldRoot.add(this.hoverBreakMesh);

    this.extraDisposables.push(ghostGeo, ghostMat, edgeGeo, placeLineMat, breakLineMat);
  }

  private isOpaqueAt(x: number, y: number, z: number): boolean {
    const id = this.grid.get(coordKey(x, y, z));
    if (!id) return false;
    return id !== 'glass' && id !== 'chest';
  }

  private isExposed(coord: Vec3i): boolean {
    for (const d of NEIGHBOR_DIRS) {
      if (!this.isOpaqueAt(coord.x + d.x, coord.y + d.y, coord.z + d.z)) {
        return true;
      }
    }
    return false;
  }

  private syncBlockVisual(coord: Vec3i, animatePop = false): void {
    const key = coordKey(coord.x, coord.y, coord.z);
    const id = this.grid.get(key);
    const existing = this.visualMap.get(key);
    const shouldShow = Boolean(id) && this.isExposed(coord);

    if (!shouldShow) {
      if (existing) {
        this.blocksContainer.remove(existing);
        this.visualMap.delete(key);
      }
      return;
    }

    if (existing && existing.userData.blockId === id) {
      return;
    }
    if (existing) {
      this.blocksContainer.remove(existing);
    }

    const group = createBlockGroup(id!, this.resources, false);
    group.position.set(coord.x, coord.y, coord.z);
    group.userData.blockId = id;

    // Slight natural deterministic 90-degree yaw on organic blocks so neighbors feel handcrafted
    if (
      id === 'grass' ||
      id === 'dirt' ||
      id === 'stone' ||
      id === 'leaves' ||
      id === 'sand' ||
      id === 'snow' ||
      id === 'cobblestone' ||
      id === 'coal_ore' ||
      id === 'iron_ore' ||
      id === 'emerald_ore'
    ) {
      const h = Math.abs((coord.x * 73856093) ^ (coord.y * 19349663) ^ (coord.z * 83492791));
      group.rotation.y = (h % 4) * (Math.PI / 2);
    }

    if (animatePop) {
      group.scale.setScalar(0.18);
      this.popAnims.push({ group, t: 0 });
    }

    this.blocksContainer.add(group);
    this.visualMap.set(key, group);
  }

  private addHitProxy(coord: Vec3i): void {
    const key = coordKey(coord.x, coord.y, coord.z);
    if (this.hitMap.has(key)) return;
    const mesh = new THREE.Mesh(
      this.resources.geometries.hitBox,
      this.resources.materials.hitProxy,
    );
    mesh.position.set(coord.x, coord.y, coord.z);
    mesh.userData.coord = { ...coord };
    this.worldRoot.add(mesh);
    this.hitMap.set(key, mesh);
    this.hitList.push(mesh);
  }

  private removeHitProxy(coord: Vec3i): void {
    const key = coordKey(coord.x, coord.y, coord.z);
    const mesh = this.hitMap.get(key);
    if (!mesh) return;
    this.worldRoot.remove(mesh);
    this.hitMap.delete(key);
    const idx = this.hitList.indexOf(mesh);
    if (idx !== -1) this.hitList.splice(idx, 1);
  }

  private refreshSurfaceDetails(): void {
    // Update pond water visibility when user fills or clears a basin cell
    for (const wt of this.waterTiles) {
      const blocked = this.grid.has(coordKey(wt.coord.x, wt.coord.y, wt.coord.z));
      wt.mesh.visible = !blocked;
    }

    // Populate subtle 3D grass tufts atop exposed grass blocks
    let count = 0;
    const max = this.tuftInstanced.instanceMatrix.count;
    for (const [key, id] of this.grid.entries()) {
      if (id !== 'grass' || count >= max - 2) continue;
      const c = parseCoordKey(key);
      if (this.grid.has(coordKey(c.x, c.y + 1, c.z))) continue;
      const h = Math.abs((c.x * 9187 + c.z * 3571 + c.y * 541) % 1000);
      if (h % 3 === 0) continue; // Keep clear breathing room on some tiles

      const tufts = h % 2 === 0 ? 2 : 1;
      for (let i = 0; i < tufts && count < max; i++) {
        const ox = (((h + i * 313) % 100) / 100 - 0.5) * 0.56;
        const oz = (((h * 7 + i * 521) % 100) / 100 - 0.5) * 0.56;
        _dummy.position.set(c.x + ox, c.y + 0.5, c.z + oz);
        _dummy.rotation.set(
          (((h + i * 71) % 20) - 10) * 0.025,
          ((h + i * 197) % 360) * (Math.PI / 180),
          (((h + i * 43) % 20) - 10) * 0.025,
        );
        const s = 0.72 + ((h + i * 29) % 40) * 0.012;
        _dummy.scale.set(s, s * 1.05, s);
        _dummy.updateMatrix();
        this.tuftInstanced.setMatrixAt(count, _dummy.matrix);
        count++;
      }
    }
    this.tuftInstanced.count = count;
    this.tuftInstanced.instanceMatrix.needsUpdate = true;
  }

  private spawnBurst(coord: Vec3i, hex: number, count: number): void {
    let spawned = 0;
    for (let i = 0; i < this.maxParticles && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.x = coord.x + (Math.random() - 0.5) * 0.55;
      p.y = coord.y + (Math.random() - 0.5) * 0.55;
      p.z = coord.z + (Math.random() - 0.5) * 0.55;
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.1 + Math.random() * 2.1;
      p.vx = Math.cos(ang) * spd;
      p.vy = 1.8 + Math.random() * 2.4;
      p.vz = Math.sin(ang) * spd;
      p.rx = Math.random() * Math.PI;
      p.ry = Math.random() * Math.PI;
      p.vrx = (Math.random() - 0.5) * 9;
      p.vry = (Math.random() - 0.5) * 9;
      p.life = 0;
      p.maxLife = 0.36 + Math.random() * 0.24;
      p.scale = 0.65 + Math.random() * 0.75;
      this.particleMesh.setColorAt(i, _color.setHex(hex));
      spawned++;
      this.activeParticleCount++;
    }
    if (spawned > 0 && this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private getCameraPose(kind: 'title' | ViewMode): {
    pos: THREE.Vector3;
    target: THREE.Vector3;
  } {
    const isNarrow = this.container.clientWidth < 768;
    if (kind === 'title') {
      if (isNarrow) {
        return {
          pos: new THREE.Vector3(12.2, 10.2, 15.2),
          target: new THREE.Vector3(0, 0.8, 0),
        };
      }
      // Shift target left so the entire floating island frames cleanly on the right two-thirds
      // with full breathing room above the tree and below the tapered rocky underside.
      return {
        pos: new THREE.Vector3(10.8, 8.6, 13.8),
        target: new THREE.Vector3(-2.35, 1.35, 0.25),
      };
    }
    if (kind === 'lineup') {
      if (isNarrow) {
        return {
          pos: new THREE.Vector3(0.9, 3.8, 17.8),
          target: new THREE.Vector3(0, -0.35, 0),
        };
      }
      // Elevated 3/4 angle showing all 4 featured assets cleanly above the bottom dock
      return {
        pos: new THREE.Vector3(2.35, 2.75, 7.25),
        target: new THREE.Vector3(0, -0.04, 0),
      };
    }
    if (kind === 'inspect') {
      return {
        pos: new THREE.Vector3(
          isNarrow ? 4.8 : 3.9,
          isNarrow ? 2.7 : 2.35,
          isNarrow ? 5.5 : 4.45,
        ),
        target: new THREE.Vector3(0, isNarrow ? 0.08 : 0.24, 0),
      };
    }
    return {
      pos: new THREE.Vector3(
        isNarrow ? 13.8 : 10.6,
        isNarrow ? 10.2 : 8.9,
        isNarrow ? 16.0 : 14.8,
      ),
      target: new THREE.Vector3(0, isNarrow ? 0.2 : 0.25, 0),
    };
  }

  private applyCameraImmediate(kind: 'title' | ViewMode): void {
    const pose = this.getCameraPose(kind);
    this.camera.position.copy(pose.pos);
    this.controls.target.copy(pose.target);
    this.controls.update();
    this.camTransition = null;
  }

  private transitionCameraTo(kind: 'title' | ViewMode): void {
    const pose = this.getCameraPose(kind);
    if (this.isSoftwareGl) {
      this.applyCameraImmediate(kind);
    } else {
      this.camTransition = pose;
    }
    this.requestRender();
  }

  // --- Public API called from React UI ---

  public setPhase(next: GamePhase): void {
    if (this.disposed || this.phase === next) return;
    this.phase = next;
    this.keysHeld.clear();
    this.pointerDownPos.active = false;
    this.controls.enabled = next === 'playing';
    if (next === 'title') {
      this.hideHover();
      this.mode = 'world';
      this.worldRoot.visible = true;
      this.lineupRoot.visible = false;
      this.inspectRoot.visible = false;
      this.transitionCameraTo('title');
    } else if (next === 'playing') {
      this.transitionCameraTo(this.mode);
    } else if (next === 'paused') {
      this.hideHover();
    }
    this.requestRender();
  }

  public setMode(next: ViewMode): void {
    if (this.disposed || this.mode === next) return;
    this.mode = next;
    this.hideHover();
    this.worldRoot.visible = next === 'world';
    this.lineupRoot.visible = next === 'lineup';
    this.inspectRoot.visible = next === 'inspect';

    if (next === 'inspect') {
      this.setHeroAsset(this.selectedAsset);
      this.syncInspectLantern();
      this.controls.minDistance = 1.9;
      this.controls.maxDistance = 8.5;
    } else if (next === 'lineup') {
      this.lanternLight.position.set(0, 2.0, 1.8);
      this.lanternLight.intensity = LIGHTING_PRESETS[this.lighting].lanternIntensity;
      this.controls.minDistance = 3.6;
      this.controls.maxDistance = 24;
    } else {
      this.lanternLight.position.set(1.0, 2.1, 1.0);
      this.lanternLight.intensity = LIGHTING_PRESETS[this.lighting].lanternIntensity;
      this.controls.minDistance = 4.2;
      this.controls.maxDistance = 26;
    }

    if (this.phase === 'playing') {
      this.transitionCameraTo(next);
    }
    this.requestRender();
  }

  private syncInspectLantern(): void {
    const cfg = LIGHTING_PRESETS[this.lighting];
    if (
      this.selectedAsset === 'torch' ||
      this.selectedAsset === 'furnace' ||
      this.selectedAsset === 'pumpkin'
    ) {
      this.lanternLight.position.set(0.4, 1.35, 0.75);
      this.lanternLight.intensity = Math.max(cfg.lanternIntensity, 2.8);
    } else {
      this.lanternLight.position.set(1.1, 1.8, 1.1);
      this.lanternLight.intensity = cfg.lanternIntensity;
    }
  }

  public setCategory(cat: CatalogCategory): void {
    if (this.activeCategory === cat) return;
    this.activeCategory = cat;
    this.rebuildLineup(cat);
    this.requestRender();
  }

  public setNpcLineupPage(page: 0 | 1): void {
    if (this.npcLineupPage === page) return;
    this.npcLineupPage = page;
    if (this.activeCategory === 'npc') {
      this.rebuildLineup('npc');
      this.requestRender();
    }
  }

  public setToolTier(tier: ToolTier): void {
    if (this.toolTier === tier) return;
    this.toolTier = tier;
    if (this.activeCategory === 'tool') {
      this.rebuildLineup('tool');
    }
    if (this.heroAssetId && isToolId(this.heroAssetId)) {
      this.setHeroAsset(this.heroAssetId, true);
    }
    this.requestRender();
  }

  public setAnimState(state: AnimState): void {
    if (this.animState === state) return;
    this.animState = state;
    if (this.heroGroup && this.heroAssetId && isNpcId(this.heroAssetId)) {
      const t = this.isSoftwareGl ? getShowcasePoseTime(state) : this.elapsed;
      animateEntity(this.heroGroup, t, 0, this.currentExplode > 0.04, state);
      if (this.heroWire && this.showWireframe) {
        syncWireframeOverlay(this.heroWire);
      }
    }
    this.requestRender();
  }

  public setTool(next: BuildTool): void {
    this.tool = next;
    this.updateHoverVisuals();
    this.requestRender();
  }

  public setSelectedAsset(id: AssetId): void {
    if (this.selectedAsset === id) return;
    this.selectedAsset = id;
    if (isBlockId(id)) {
      this.selectedBlock = id;
    }
    this.setHeroAsset(id);
    if (this.mode === 'inspect') {
      this.syncInspectLantern();
    }
    this.updateHoverVisuals();
    this.requestRender();
  }

  private setHeroAsset(id: AssetId, forceRebuild = false): void {
    if (!forceRebuild && this.heroAssetId === id && this.heroGroup) return;
    this.heroAssetId = id;
    if (this.heroGroup) {
      this.heroMount.remove(this.heroGroup);
      this.heroGroup = null;
    }
    if (this.heroWire) {
      this.heroMount.remove(this.heroWire);
      this.heroWire = null;
    }
    let group: THREE.Group;
    if (isBlockId(id)) {
      group = createBlockGroup(id, this.resources, true);
      this.heroMount.position.set(0, 0.62, 0);
      this.heroMount.scale.setScalar(1.16);
    } else {
      group = createEntityGroup(id, this.entityResources, this.toolTier);
      group.userData.baseYaw = 0;
      const npc = isNpcId(id);
      this.heroMount.position.set(0, 0.04, 0);
      this.heroMount.scale.setScalar(npc ? 1.06 : 1.18);
      if (npc) {
        animateEntity(group, getShowcasePoseTime(this.animState), 0, this.currentExplode > 0.04, this.animState);
      }
    }
    applyExplodeAmount(group, this.currentExplode);
    const wire = attachWireframeOverlay(group, this.resources.materials.wireOverlay);
    wire.visible = this.showWireframe;
    this.heroMount.add(group, wire);
    this.heroGroup = group;
    this.heroWire = wire;
  }

  public setLighting(preset: LightingPreset): void {
    if (this.lighting === preset) return;
    this.lighting = preset;
    this.lightingSettled = false;
    if (this.isSoftwareGl) {
      this.applyLightingImmediate(preset);
    }
    this.requestRender();
  }

  private applyLightingImmediate(preset: LightingPreset): void {
    const cfg = LIGHTING_PRESETS[preset];
    this.sunLight.color.copy(cfg.sunColor);
    this.sunLight.intensity = cfg.sunIntensity;
    this.sunLight.position.copy(cfg.sunPos);
    this.hemiLight.color.copy(cfg.hemiSky);
    this.hemiLight.groundColor.copy(cfg.hemiGround);
    this.hemiLight.intensity = cfg.hemiIntensity;
    this.rimLight.color.copy(cfg.rimColor);
    this.rimLight.intensity = cfg.rimIntensity;
    this.skyMat.uniforms.uTop.value.copy(cfg.skyTop);
    this.skyMat.uniforms.uHorizon.value.copy(cfg.skyHorizon);
    this.skyMat.uniforms.uBottom.value.copy(cfg.skyBottom);
    this.skyMat.uniforms.uSunDir.value.copy(cfg.sunPos).normalize();
    this.skyMat.uniforms.uSunColor.value.copy(cfg.sunColor);
    this.fog.color.copy(cfg.fogColor);
    this.fog.density = cfg.fogDensity;
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.copy(cfg.skyHorizon);
    }
    this.renderer.toneMappingExposure = cfg.exposure;
    this.starsMat.opacity = cfg.starOpacity;
    this.lanternLight.intensity =
      this.mode === 'inspect' &&
      (this.selectedAsset === 'torch' ||
        this.selectedAsset === 'furnace' ||
        this.selectedAsset === 'pumpkin')
        ? Math.max(cfg.lanternIntensity, 2.8)
        : cfg.lanternIntensity;
    this.resources.materials.lanternGlow.emissiveIntensity = cfg.lanternEmissive;
    this.resources.materials.gold.emissiveIntensity = cfg.goldEmissive;
    this.lightingSettled = true;
  }

  public setExplode(amount: number): void {
    this.targetExplode = Math.max(0, Math.min(1, amount));
    if (this.isSoftwareGl) {
      this.currentExplode = this.targetExplode;
      if (this.heroGroup) applyExplodeAmount(this.heroGroup, this.currentExplode);
      if (this.heroWire) syncWireframeOverlay(this.heroWire);
    }
    this.requestRender();
  }

  public setWireframe(show: boolean): void {
    this.showWireframe = show;
    if (this.heroWire) {
      this.heroWire.visible = show;
    }
    this.requestRender();
  }

  public setMuted(mute: boolean): void {
    this.sound.setMuted(mute);
  }

  public playUiTick(): void {
    this.sound.playUiTick();
  }

  public resetCamera(): void {
    this.transitionCameraTo(this.phase === 'title' ? 'title' : this.mode);
  }

  private spawnWorldNpc(id: NpcId, x: number, y: number, z: number, yaw: number): void {
    while (this.worldNpcs.length >= MAX_WORLD_NPCS) {
      const oldest = this.worldNpcs.shift();
      if (oldest) this.npcsContainer.remove(oldest.group);
    }
    const group = createEntityGroup(id, this.entityResources, this.toolTier);
    group.position.set(x, y, z);
    group.rotation.y = yaw;
    group.scale.setScalar(0.84);
    group.userData.baseYaw = yaw;
    const offset = this.worldNpcs.length * 1.7 + Math.random() * 0.6;
    animateEntity(group, getShowcasePoseTime('idle'), offset, false, 'idle');
    const shadow = new THREE.Mesh(this.lineupShadowGeo, this.lineupShadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0, 0.015, 0);
    shadow.scale.setScalar(0.68);
    group.add(shadow);
    this.npcsContainer.add(group);
    this.worldNpcs.push({ id, group, offset });
  }

  public resetWorld(silent = false): void {
    for (const g of this.visualMap.values()) {
      this.blocksContainer.remove(g);
    }
    this.visualMap.clear();
    for (const m of this.hitMap.values()) {
      this.worldRoot.remove(m);
    }
    this.hitMap.clear();
    this.hitList = [];
    this.popAnims = [];
    this.npcsContainer.clear();
    this.worldNpcs = [];
    this.hideHover();

    this.grid = createInitialIsland();
    for (const key of this.grid.keys()) {
      const coord = parseCoordKey(key);
      this.addHitProxy(coord);
    }
    for (const key of this.grid.keys()) {
      const coord = parseCoordKey(key);
      this.syncBlockVisual(coord, false);
    }
    for (const npc of createInitialNpcs()) {
      this.spawnWorldNpc(npc.id, npc.x, npc.y, npc.z, npc.yaw);
    }
    this.refreshSurfaceDetails();
    this.callbacks.onBlockCountChange(this.grid.size);
    if (!silent) {
      this.sound.playUiTick();
    }
    this.requestRender();
  }

  // --- Input & Raycasting ---

  private bindEvents(): void {
    const canvas = this.renderer.domElement;

    this.controls.addEventListener('start', this.onControlsStart);
    this.controls.addEventListener('change', this.onControlsChange);

    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('pointerleave', this.onPointerLeave);
    canvas.addEventListener('touchstart', this.onTouchUnlock, { passive: true });
    canvas.addEventListener('contextmenu', this.onContextMenu);
    canvas.addEventListener('webglcontextlost', this.onContextLost);
    canvas.addEventListener('webglcontextrestored', this.onContextRestored);

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }
  }

  private onTouchUnlock = (): void => {
    this.sound.unlock();
  };

  private onControlsStart = (): void => {
    this.camTransition = null;
  };

  private onControlsChange = (): void => {
    this.requestRender();
  };

  private onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onWebglError('Ngữ cảnh đồ họa WebGL tạm thời bị ngắt.');
  };

  private onContextRestored = (): void => {
    this.requestRender();
  };

  private onWindowBlur = (): void => {
    this.keysHeld.clear();
    this.pointerDownPos.active = false;
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.keysHeld.clear();
      this.pointerDownPos.active = false;
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (this.phase !== 'playing' || document.body.dataset.modal === 'open') return;
    const code = e.code;
    if (
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'KeyQ' ||
      code === 'KeyE'
    ) {
      if (this.keysHeld.size === 0) {
        this.keysHeld.add(code);
        this.requestRender();
      } else {
        this.keysHeld.add(code);
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keysHeld.delete(e.code);
  };

  private performRaycast(clientX: number, clientY: number): boolean {
    if (this.phase !== 'playing' || this.mode !== 'world' || !this.canvasEl) {
      this.hideHover();
      return false;
    }
    const rect = this.canvasEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;

    _vec2.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _vec2.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(_vec2, this.camera);

    const hits = this.raycaster.intersectObjects(this.hitList, false);
    const hit = hits[0];
    const face = hit?.face;
    if (!hit || !face) {
      if (this.hoveredBase !== null) {
        this.hideHover();
        return true;
      }
      return false;
    }

    const base = hit.object.userData.coord as Vec3i;
    const normal = face.normal;
    const place = getPlacementCoord(base, normal);

    const changed =
      !this.hoveredBase ||
      this.hoveredBase.x !== base.x ||
      this.hoveredBase.y !== base.y ||
      this.hoveredBase.z !== base.z ||
      !this.hoveredPlace ||
      this.hoveredPlace.x !== place.x ||
      this.hoveredPlace.y !== place.y ||
      this.hoveredPlace.z !== place.z;

    this.hoveredBase = { ...base };
    this.hoveredPlace = isWithinBuildBounds(place) ? place : null;

    if (changed) {
      this.updateHoverVisuals();
      return true;
    }
    return false;
  }

  private updateHoverVisuals(): void {
    if (this.phase !== 'playing' || this.mode !== 'world' || !this.hoveredBase) {
      this.hoverPlaceMesh.visible = false;
      this.hoverBreakMesh.visible = false;
      return;
    }
    if (this.tool === 'break') {
      this.hoverPlaceMesh.visible = false;
      this.hoverBreakMesh.position.set(
        this.hoveredBase.x,
        this.hoveredBase.y,
        this.hoveredBase.z,
      );
      this.hoverBreakMesh.visible = true;
    } else if (this.hoveredPlace && !this.grid.has(coordKey(this.hoveredPlace.x, this.hoveredPlace.y, this.hoveredPlace.z))) {
      this.hoverBreakMesh.visible = false;
      this.hoverPlaceMesh.position.set(
        this.hoveredPlace.x,
        this.hoveredPlace.y,
        this.hoveredPlace.z,
      );
      this.hoverPlaceMesh.visible = true;
    } else {
      this.hoverPlaceMesh.visible = false;
      this.hoverBreakMesh.visible = false;
    }
  }

  private hideHover(): void {
    this.hoveredBase = null;
    this.hoveredPlace = null;
    this.hoverPlaceMesh.visible = false;
    this.hoverBreakMesh.visible = false;
  }

  private onPointerDown = (e: PointerEvent): void => {
    this.sound.unlock();
    if (this.phase !== 'playing') return;
    this.pointerDownPos = {
      x: e.clientX,
      y: e.clientY,
      button: e.button,
      active: true,
    };
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (this.phase !== 'playing' || this.mode !== 'world') return;
    const now = performance.now();
    if (now - this.lastRaycastMs < 40) return;
    this.lastRaycastMs = now;
    if (this.performRaycast(e.clientX, e.clientY)) {
      this.requestRender();
    }
  };

  private onPointerLeave = (): void => {
    if (this.hoveredBase) {
      this.hideHover();
      this.requestRender();
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (!this.pointerDownPos.active || this.phase !== 'playing') return;
    this.pointerDownPos.active = false;
    const dist = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y,
    );
    if (dist >= 6) return; // Was an orbit drag

    if (this.mode === 'lineup') {
      if (!this.canvasEl) return;
      const rect = this.canvasEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      _vec2.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _vec2.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(_vec2, this.camera);
      const hits = this.raycaster.intersectObjects(this.lineupHits, false);
      const picked = hits[0]?.object.userData.lineupAssetId as AssetId | undefined;
      if (picked) {
        this.callbacks.onLineupPick(picked);
      }
      return;
    }

    if (this.mode !== 'world') return;

    this.performRaycast(e.clientX, e.clientY);
    if (!this.hoveredBase) return;

    const isRightClick = this.pointerDownPos.button === 2 || e.button === 2;
    const wantBreak = isRightClick || this.tool === 'break' || e.shiftKey;

    if (isNpcId(this.selectedAsset)) {
      const topX = this.hoveredBase.x;
      const topY = this.hoveredBase.y + 0.5;
      const topZ = this.hoveredBase.z;
      if (wantBreak) {
        let nearestIdx = -1;
        let nearestDist = 0.85;
        for (let i = 0; i < this.worldNpcs.length; i++) {
          const p = this.worldNpcs[i].group.position;
          const d = Math.hypot(p.x - topX, p.y - topY, p.z - topZ);
          if (d < nearestDist) {
            nearestDist = d;
            nearestIdx = i;
          }
        }
        if (nearestIdx !== -1) {
          const [removed] = this.worldNpcs.splice(nearestIdx, 1);
          this.npcsContainer.remove(removed.group);
          const hex = parseInt(ASSET_MAP[removed.id].accentHex.replace('#', ''), 16);
          this.spawnBurst({ x: topX, y: topY + 0.4, z: topZ }, hex, 8);
          this.sound.playBlock('foliage', 'break');
          this.requestRender();
          return;
        }
      } else {
        const yaw = Math.atan2(this.camera.position.x - topX, this.camera.position.z - topZ);
        this.spawnWorldNpc(this.selectedAsset, topX, topY, topZ, yaw);
        const hex = parseInt(ASSET_MAP[this.selectedAsset].accentHex.replace('#', ''), 16);
        this.spawnBurst({ x: topX, y: topY + 0.4, z: topZ }, hex, 8);
        this.sound.playBlock('wood', 'place');
        this.requestRender();
        return;
      }
    }

    if (wantBreak) {
      const target = { ...this.hoveredBase };
      const res = removeBlock(this.grid, target);
      if (res.ok && res.removedId) {
        this.removeHitProxy(target);
        this.syncBlockVisual(target, false);
        for (const d of NEIGHBOR_DIRS) {
          this.syncBlockVisual({
            x: target.x + d.x,
            y: target.y + d.y,
            z: target.z + d.z,
          });
        }
        this.refreshSurfaceDetails();
        const def = BLOCK_MAP[res.removedId];
        this.spawnBurst(target, def.particleHex, 10);
        this.sound.playBlock(def.sound, 'break');
        this.callbacks.onBlockCountChange(this.grid.size);
        this.performRaycast(e.clientX, e.clientY);
        this.requestRender();
      }
    } else if (this.hoveredPlace) {
      const target = { ...this.hoveredPlace };
      const res = placeBlock(this.grid, target, this.selectedBlock);
      if (res.ok) {
        this.addHitProxy(target);
        this.syncBlockVisual(target, !this.isSoftwareGl);
        for (const d of NEIGHBOR_DIRS) {
          this.syncBlockVisual({
            x: target.x + d.x,
            y: target.y + d.y,
            z: target.z + d.z,
          });
        }
        this.refreshSurfaceDetails();
        const def = BLOCK_MAP[this.selectedBlock];
        this.spawnBurst(target, def.particleHex, 6);
        this.sound.playBlock(def.sound, 'place');
        this.callbacks.onBlockCountChange(this.grid.size);
        this.performRaycast(e.clientX, e.clientY);
        this.requestRender();
      }
    }
  };

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    const isNarrow = width < 768;
    if (isNarrow !== this.wasNarrow) {
      this.wasNarrow = isNarrow;
      this.applyCameraImmediate(this.phase === 'title' ? 'title' : this.mode);
    }
    this.requestRender();
  }

  // --- Frame Stepping & Software-WebGL Pacing ---

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext();
    if ('fenceSync' in gl && typeof gl.fenceSync === 'function') {
      const gl2 = gl as WebGL2RenderingContext;
      const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl2.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl2.deleteSync(sync);
          return;
        }
        const status = sync && gl2.getSyncParameter(sync, gl2.SYNC_STATUS);
        if (status === gl2.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl2.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  public requestRender(): void {
    if (this.disposed) return;
    if (this.renderBusy) {
      this.renderDirty = true;
      return;
    }
    this.renderBusy = true;
    this.frameId = requestAnimationFrame(() => {
      if (this.disposed) return;
      this.renderDirty = false;

      const now = performance.now();
      const dt = Math.min(Math.max((now - this.lastTimeMs) / 1000, 0.001), 0.05);
      this.lastTimeMs = now;

      const keepRunning = this.step(dt);
      this.renderer.render(this.scene, this.camera);

      const done = () => {
        if (this.disposed) return;
        this.renderBusy = false;
        if (this.renderDirty || keepRunning) {
          this.requestRender();
        }
      };

      if (this.isSoftwareGl) {
        this.afterDraw(done);
      } else {
        done();
      }
    });
  }

  private step(dt: number): boolean {
    let animating = false;
    this.elapsed += dt;

    // 1. Ambient motion on GPU only (keeps software WebGL idle & snappy while matching visual content)
    if (!this.isSoftwareGl) {
      animating = true;
      if (this.phase === 'title') {
        this.titleOrbitAngle += dt * 0.14;
        const isNarrow = this.container.clientWidth < 768;
        const radius = isNarrow ? 19.2 : 17.5;
        const tx = isNarrow ? 0 : -2.35;
        this.camera.position.set(
          tx + Math.sin(this.titleOrbitAngle) * radius,
          isNarrow ? 10.2 : 8.5 + Math.sin(this.elapsed * 0.45) * 0.25,
          Math.cos(this.titleOrbitAngle) * radius,
        );
        this.controls.target.set(tx, isNarrow ? 0.8 : 1.35, 0.25);
        this.camera.lookAt(this.controls.target);
      }

      // Gentle drifting clouds
      for (const child of this.cloudsGroup.children) {
        const speed = (child.userData.speed as number) || 0.08;
        child.position.x += speed * dt;
        if (child.position.x > 36) child.position.x = -36;
      }

      // Subtle hero breathing float for blocks; sculpted animation for entities
      if (this.mode === 'inspect' && this.phase === 'playing') {
        if (this.heroAssetId && isBlockId(this.heroAssetId)) {
          this.heroMount.position.y = 0.62 + Math.sin(this.elapsed * 1.8) * 0.03;
        } else if (this.heroGroup) {
          this.heroMount.position.y = 0.04;
          animateEntity(this.heroGroup, this.elapsed, 0, this.currentExplode > 0.04, this.animState);
          if (this.heroWire && this.showWireframe) {
            syncWireframeOverlay(this.heroWire);
          }
        }
      } else if (this.mode === 'lineup' && this.phase === 'playing') {
        for (const item of this.lineupAnimated) {
          animateEntity(item.group, this.elapsed, item.offset, false, 'idle');
        }
      } else if (this.mode === 'world' || this.phase === 'title') {
        for (const npc of this.worldNpcs) {
          animateEntity(npc.group, this.elapsed, npc.offset, false, 'idle');
        }
      }

      // Subtle water surface bob
      const wy = 0.88 + Math.sin(this.elapsed * 1.7) * 0.015;
      for (const wt of this.waterTiles) {
        wt.mesh.position.y = wy;
      }
    }

    // 2. Smooth keyboard camera orbit (WASD / Arrow / Q / E)
    if (this.phase === 'playing' && this.keysHeld.size > 0) {
      this.camTransition = null;
      const offset = _vec3.copy(this.camera.position).sub(this.controls.target);
      _spherical.setFromVector3(offset);
      const yawSpeed = 1.65 * dt;
      const pitchSpeed = 1.2 * dt;
      if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) {
        _spherical.theta -= yawSpeed;
      }
      if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) {
        _spherical.theta += yawSpeed;
      }
      if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) {
        _spherical.phi = Math.max(this.controls.minPolarAngle, _spherical.phi - pitchSpeed);
      }
      if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) {
        _spherical.phi = Math.min(this.controls.maxPolarAngle, _spherical.phi + pitchSpeed);
      }
      if (this.keysHeld.has('KeyE')) {
        _spherical.radius = Math.max(this.controls.minDistance, _spherical.radius - 6 * dt);
      }
      if (this.keysHeld.has('KeyQ')) {
        _spherical.radius = Math.min(this.controls.maxDistance, _spherical.radius + 6 * dt);
      }
      offset.setFromSpherical(_spherical);
      this.camera.position.copy(this.controls.target).add(offset);
      animating = true;
    }

    // 3. Smooth scripted camera transitions
    if (this.camTransition) {
      const k = 1 - Math.exp(-6.5 * dt);
      this.camera.position.lerp(this.camTransition.pos, k);
      this.controls.target.lerp(this.camTransition.target, k);
      if (
        this.camera.position.distanceToSquared(this.camTransition.pos) < 0.0008 &&
        this.controls.target.distanceToSquared(this.camTransition.target) < 0.0008
      ) {
        this.camera.position.copy(this.camTransition.pos);
        this.controls.target.copy(this.camTransition.target);
        this.camTransition = null;
      } else {
        animating = true;
      }
    }

    if (this.phase === 'playing') {
      const dampingMoved = this.controls.update();
      if (dampingMoved && !this.isSoftwareGl) animating = true;
    }

    // 4. Smooth exploded view interpolation
    if (Math.abs(this.currentExplode - this.targetExplode) > 0.002) {
      this.currentExplode = THREE.MathUtils.damp(
        this.currentExplode,
        this.targetExplode,
        9,
        dt,
      );
      if (this.heroGroup) applyExplodeAmount(this.heroGroup, this.currentExplode);
      if (this.heroWire) syncWireframeOverlay(this.heroWire);
      animating = true;
    }

    // 5. Smooth lighting preset transition
    if (!this.lightingSettled) {
      const cfg = LIGHTING_PRESETS[this.lighting];
      const k = 1 - Math.exp(-5.0 * dt);
      this.sunLight.color.lerp(cfg.sunColor, k);
      this.sunLight.intensity = THREE.MathUtils.lerp(this.sunLight.intensity, cfg.sunIntensity, k);
      this.sunLight.position.lerp(cfg.sunPos, k);
      this.hemiLight.color.lerp(cfg.hemiSky, k);
      this.hemiLight.groundColor.lerp(cfg.hemiGround, k);
      this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, cfg.hemiIntensity, k);
      this.rimLight.color.lerp(cfg.rimColor, k);
      this.rimLight.intensity = THREE.MathUtils.lerp(this.rimLight.intensity, cfg.rimIntensity, k);
      this.skyMat.uniforms.uTop.value.lerp(cfg.skyTop, k);
      this.skyMat.uniforms.uHorizon.value.lerp(cfg.skyHorizon, k);
      this.skyMat.uniforms.uBottom.value.lerp(cfg.skyBottom, k);
      this.skyMat.uniforms.uSunDir.value.copy(this.sunLight.position).normalize();
      this.skyMat.uniforms.uSunColor.value.copy(this.sunLight.color);
      this.fog.color.lerp(cfg.fogColor, k);
      this.fog.density = THREE.MathUtils.lerp(this.fog.density, cfg.fogDensity, k);
      if (this.scene.background instanceof THREE.Color) {
        this.scene.background.copy(this.skyMat.uniforms.uHorizon.value);
      }
      this.renderer.toneMappingExposure = THREE.MathUtils.lerp(
        this.renderer.toneMappingExposure,
        cfg.exposure,
        k,
      );
      this.starsMat.opacity = THREE.MathUtils.lerp(this.starsMat.opacity, cfg.starOpacity, k);
      this.lanternLight.intensity = THREE.MathUtils.lerp(
        this.lanternLight.intensity,
        cfg.lanternIntensity,
        k,
      );
      this.resources.materials.lanternGlow.emissiveIntensity = THREE.MathUtils.lerp(
        this.resources.materials.lanternGlow.emissiveIntensity,
        cfg.lanternEmissive,
        k,
      );
      this.resources.materials.gold.emissiveIntensity = THREE.MathUtils.lerp(
        this.resources.materials.gold.emissiveIntensity,
        cfg.goldEmissive,
        k,
      );

      if (Math.abs(this.sunLight.intensity - cfg.sunIntensity) < 0.008) {
        this.applyLightingImmediate(this.lighting);
      } else {
        animating = true;
      }
    }

    // 6. Block pop-in scale spring
    if (this.popAnims.length > 0) {
      for (let i = this.popAnims.length - 1; i >= 0; i--) {
        const a = this.popAnims[i];
        a.t += dt * 6.5;
        if (a.t >= 1) {
          a.group.scale.setScalar(1);
          this.popAnims.splice(i, 1);
        } else {
          // Slight crisp overshoot curve
          const s = 1 + Math.sin(a.t * Math.PI) * 0.14 * (1 - a.t) - Math.pow(1 - a.t, 3) * 0.82;
          a.group.scale.setScalar(Math.max(0.15, s));
        }
      }
      animating = true;
    }

    // 7. Pooled 3D debris particles
    if (this.activeParticleCount > 0) {
      let dirty = false;
      for (let i = 0; i < this.maxParticles; i++) {
        const p = this.particles[i];
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          this.activeParticleCount--;
          _dummy.position.set(0, -100, 0);
          _dummy.scale.setScalar(0.0001);
          _dummy.updateMatrix();
          this.particleMesh.setMatrixAt(i, _dummy.matrix);
          dirty = true;
          continue;
        }
        p.vy -= 11.5 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.rx += p.vrx * dt;
        p.ry += p.vry * dt;
        const remain = 1 - p.life / p.maxLife;
        _dummy.position.set(p.x, p.y, p.z);
        _dummy.rotation.set(p.rx, p.ry, 0);
        _dummy.scale.setScalar(p.scale * remain);
        _dummy.updateMatrix();
        this.particleMesh.setMatrixAt(i, _dummy.matrix);
        dirty = true;
      }
      if (dirty) {
        this.particleMesh.instanceMatrix.needsUpdate = true;
      }
      if (this.activeParticleCount > 0) animating = true;
    }

    return animating;
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    this.resizeObserver?.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);

    if (this.canvasEl) {
      this.canvasEl.removeEventListener('pointerdown', this.onPointerDown);
      this.canvasEl.removeEventListener('pointermove', this.onPointerMove);
      this.canvasEl.removeEventListener('pointerup', this.onPointerUp);
      this.canvasEl.removeEventListener('pointerleave', this.onPointerLeave);
      this.canvasEl.removeEventListener('touchstart', this.onTouchUnlock);
      this.canvasEl.removeEventListener('contextmenu', this.onContextMenu);
      this.canvasEl.removeEventListener('webglcontextlost', this.onContextLost);
      this.canvasEl.removeEventListener('webglcontextrestored', this.onContextRestored);
    }

    this.controls?.removeEventListener('start', this.onControlsStart);
    this.controls?.removeEventListener('change', this.onControlsChange);
    this.controls?.dispose();

    for (const d of this.extraDisposables) d.dispose();
    this.envRenderTarget?.dispose();
    this.entityResources?.dispose();
    this.resources?.dispose();
    this.textures?.dispose();
    this.sound.dispose();

    if (this.renderer) {
      this.renderer.dispose();
      if (this.canvasEl && this.canvasEl.parentElement === this.container) {
        this.container.removeChild(this.canvasEl);
      }
    }
  }
}
