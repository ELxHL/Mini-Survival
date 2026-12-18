import type { AssetId, ToolTier } from './catalog';
import { ASSET_MAP, TOOL_TIER_MAP } from './catalog';

/**
 * Generates a complete, self-contained single-file HTML demo connecting Three.js 0.160.0
 * with es-module-shims so it works smoothly even on iPhone 6s (iOS 15.8 Safari),
 * including TerraBlock 1.0: 24 blocks, 8 articulated animated characters,
 * 4 sculpted tools across 5 material tiers (20 tools), and 5 items.
 */
export function generateStandaloneHtml(
  initialAsset: AssetId = 'grass',
  initialTier: ToolTier = 'diamond',
): string {
  const safeAsset: AssetId = initialAsset in ASSET_MAP ? initialAsset : 'grass';
  const safeCategory = ASSET_MAP[safeAsset].category;
  const safeTier: ToolTier = initialTier in TOOL_TIER_MAP ? initialTier : 'diamond';

  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="format-detection" content="telephone=no" />
  <title>TerraBlock 1.0 — Mẫu 3D Không Pixel (Three.js · iOS 15)</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
    html, body {
      width: 100%; height: 100%; overflow: hidden;
      font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
      background: linear-gradient(180deg, #286cb2 0%, #bce0f4 100%);
      color: #f6f0e2;
      -webkit-user-select: none; user-select: none;
      -webkit-touch-callout: none;
      touch-action: none;
    }
    #app { width: 100%; height: 100%; }
    .hud-top {
      position: fixed;
      top: max(12px, env(safe-area-inset-top));
      left: max(12px, env(safe-area-inset-left));
      right: max(12px, env(safe-area-inset-right));
      max-width: 440px;
      pointer-events: none;
      padding: 9px 13px; border-radius: 12px;
      background: rgba(22, 27, 24, 0.9);
      border: 1px solid rgba(242, 232, 210, 0.18);
      box-shadow: 0 8px 22px rgba(0, 0, 0, 0.28);
    }
    .hud-top h1 { font-size: 15px; font-weight: 700; letter-spacing: -0.02em; }
    .hud-top p { font-size: 11px; color: #cfc7b4; margin-top: 2px; line-height: 1.3; }
    .dock {
      position: fixed;
      bottom: max(10px, env(safe-area-inset-bottom));
      left: 50%; transform: translateX(-50%);
      display: flex; flex-direction: column; align-items: center; gap: 7px;
      padding: 9px 10px; border-radius: 14px;
      background: rgba(22, 27, 24, 0.93);
      border: 1px solid rgba(242, 232, 210, 0.18);
      box-shadow: 0 12px 30px rgba(0, 0, 0, 0.42);
      max-width: 96vw; width: max-content;
    }
    .row {
      display: flex; align-items: center; justify-content: center;
      gap: 6px; flex-wrap: wrap; max-width: 92vw;
    }
    .tabs {
      display: flex; gap: 3px; padding: 3px; border-radius: 9px;
      background: rgba(12, 16, 14, 0.85);
      border: 1px solid rgba(242, 232, 210, 0.12);
    }
    .strip {
      display: flex; align-items: center; gap: 5px;
      overflow-x: auto; -webkit-overflow-scrolling: touch;
      scrollbar-width: none; max-width: 90vw; padding: 1px 2px;
      touch-action: pan-x;
    }
    .strip::-webkit-scrollbar { display: none; }
    button {
      border: 1px solid rgba(242, 232, 210, 0.16);
      background: rgba(255, 255, 255, 0.06);
      color: #f6f0e2; font-size: 12px; font-weight: 500;
      padding: 7px 10px; border-radius: 8px; cursor: pointer;
      white-space: nowrap; flex-shrink: 0;
      min-height: 36px;
      transition: background 140ms ease, border-color 140ms ease;
    }
    .tabs button {
      border-color: transparent; background: transparent;
      padding: 5px 10px; min-height: 30px; font-size: 11px; color: #cfc7b4;
    }
    .tabs button.active {
      background: #2b352c; color: #f8e7be; border-color: rgba(230, 168, 58, 0.65);
    }
    .strip button.active {
      background: #e6a83a; color: #191c18;
      border-color: #f5ca73; font-weight: 600;
    }
    .subbar {
      display: none; align-items: center; justify-content: center;
      gap: 4px; padding: 3px; border-radius: 9px;
      background: rgba(12, 16, 14, 0.85);
      border: 1px solid rgba(242, 232, 210, 0.12);
      max-width: 90vw; overflow-x: auto; scrollbar-width: none;
    }
    .subbar::-webkit-scrollbar { display: none; }
    .subbar.show { display: flex; }
    .subbar button {
      border-color: transparent; background: transparent;
      padding: 4px 9px; min-height: 28px; font-size: 11px; color: #cfc7b4;
      display: inline-flex; align-items: center; gap: 5px;
    }
    .subbar button.active {
      background: #2b352c; color: #faf4e6; border-color: rgba(230, 168, 58, 0.7); font-weight: 600;
    }
    .dot {
      width: 9px; height: 9px; border-radius: 50%; border: 1px solid rgba(0,0,0,0.45);
      display: inline-block; flex-shrink: 0;
    }
    .slider-wrap {
      display: flex; align-items: center; gap: 6px;
      font-size: 11px; color: #d8d0be; padding: 0 4px;
    }
    .slider-wrap input { width: 84px; accent-color: #e6a83a; }
    @media (min-width: 640px) {
      .hud-top h1 { font-size: 17px; }
      .hud-top p { font-size: 12px; }
      button { font-size: 13px; padding: 7px 12px; }
      .tabs button { font-size: 12px; padding: 6px 12px; }
      .slider-wrap input { width: 112px; }
    }
  </style>

  <!-- Polyfill importmap cho iPhone 6s (iOS 15.8 Safari chưa hỗ trợ importmap gốc) -->
  <script async src="https://ga.jspm.io/npm:es-module-shims@1.10.0/dist/es-module-shims.js"></script>
  <script type="importmap">
    {
      "imports": {
        "three": "https://unpkg.com/three@0.160.0/build/three.module.js",
        "three/addons/": "https://unpkg.com/three@0.160.0/examples/jsm/"
      }
    }
  </script>
</head>
<body>
  <div id="app"></div>

  <div class="hud-top">
    <h1 id="block-title">TerraBlock 1.0 — Khối Cỏ</h1>
    <p>24 khối · 8 nhân vật có hoạt ảnh · 20 công cụ (5 chất liệu) · 5 vật phẩm — Kéo để xoay</p>
  </div>

  <div class="dock">
    <div class="row">
      <div class="tabs" id="cat-tabs">
        <button data-cat="block">Khối (24)</button>
        <button data-cat="npc">Nhân vật (8)</button>
        <button data-cat="tool">Công cụ (20)</button>
        <button data-cat="item">Vật phẩm (5)</button>
      </div>
      <label class="slider-wrap">
        Tách lớp
        <input id="explode" type="range" min="0" max="1" step="0.01" value="0" />
      </label>
    </div>
    <div class="subbar" id="anim-bar">
      <button data-anim="idle" class="active">Đứng</button>
      <button data-anim="walk">Đi</button>
      <button data-anim="action">Hành động</button>
    </div>
    <div class="subbar" id="tier-bar">
      <button data-tier="wood"><span class="dot" style="background:#b8824c"></span>Gỗ</button>
      <button data-tier="stone"><span class="dot" style="background:#8d9399"></span>Đá</button>
      <button data-tier="iron"><span class="dot" style="background:#d2d9e0"></span>Sắt</button>
      <button data-tier="gold"><span class="dot" style="background:#f5c443"></span>Vàng</button>
      <button data-tier="diamond"><span class="dot" style="background:#3de0f2"></span>Kim cương</button>
    </div>
    <div class="strip" id="item-strip"></div>
  </div>

  <script type="module">
    import * as THREE from 'three';
    import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
    import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
    import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

    // Tự động tối ưu cho iPhone 6s / iOS đời cũ (RAM 2GB, màn hình 375x667)
    const ua = navigator.userAgent || '';
    const isIos = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const minSide = Math.min(window.screen.width || 1024, window.screen.height || 1024);
    const isOldIos = isIos && minSide <= 375;
    const isCompact = isOldIos || (isIos || /Android|Mobile/i.test(ua)) && minSide <= 430;
    const texSize = isCompact ? 256 : 384;

    const TIER_LABELS = {
      wood: 'Gỗ',
      stone: 'Đá',
      iron: 'Sắt',
      gold: 'Vàng',
      diamond: 'Kim Cương',
    };

    const CATALOG = {
      block: [
        ['grass', 'Khối Cỏ'],
        ['dirt', 'Khối Đất'],
        ['oak_log', 'Khối Gỗ'],
        ['leaves', 'Khối Lá Cây'],
        ['oak_plank', 'Ván Gỗ'],
        ['stone', 'Khối Đá'],
        ['stone_brick', 'Gạch Đá'],
        ['gold_ore', 'Quặng Vàng'],
        ['glass', 'Kính Khung'],
        ['sand', 'Khối Cát'],
        ['snow', 'Khối Tuyết'],
        ['diamond_ore', 'Kim Cương'],
        ['crafting_table', 'Bàn Chế Tạo'],
        ['furnace', 'Lò Nung'],
        ['chest', 'Rương Đồ'],
        ['cobblestone', 'Đá Cuội'],
        ['coal_ore', 'Quặng Than'],
        ['iron_ore', 'Quặng Sắt'],
        ['emerald_ore', 'Ngọc Lục Bảo'],
        ['birch_log', 'Gỗ Bạch Dương'],
        ['brick', 'Gạch Đỏ'],
        ['bookshelf', 'Kệ Sách'],
        ['pumpkin', 'Bí Ngô Đèn'],
        ['tnt', 'Thuốc Nổ TNT'],
      ],
      npc: [
        ['player', 'Người Chơi'],
        ['villager', 'Dân Làng'],
        ['sheep', 'Cừu Trắng'],
        ['pig', 'Heo Hồng'],
        ['cow', 'Bò Sữa'],
        ['zombie', 'Thây Ma'],
        ['skeleton', 'Xương Khô'],
        ['slime', 'Slime Xanh'],
      ],
      tool: [
        ['pickaxe', 'Cúp'],
        ['axe', 'Rìu'],
        ['sword', 'Kiếm'],
        ['shovel', 'Xẻng'],
      ],
      item: [
        ['torch', 'Đuốc Sáng'],
        ['apple', 'Táo Đỏ'],
        ['potion', 'Bình Máu'],
        ['compass', 'La Bàn'],
        ['bread', 'Bánh Mì'],
      ],
    };

    const NAMES = {};
    const CAT_OF = {};
    for (const [cat, list] of Object.entries(CATALOG)) {
      for (const [id, name] of list) { NAMES[id] = name; CAT_OF[id] = cat; }
    }
    const displayName = (id) => CAT_OF[id] === 'tool' ? NAMES[id] + ' ' + TIER_LABELS[currentTier] : NAMES[id];

    const container = document.getElementById('app');
    const renderer = new THREE.WebGLRenderer({
      antialias: !isOldIos,
      powerPreference: isIos ? 'default' : 'high-performance',
    });
    const dpr = window.devicePixelRatio || 1;
    renderer.setPixelRatio(isOldIos ? Math.min(dpr, 1.25) : isCompact ? Math.min(dpr, 1.5) : Math.min(dpr, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.shadowMap.enabled = !isOldIos;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xbce0f4);
    scene.fog = new THREE.FogExp2(0xbce0f4, 0.02);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
    const isNarrow = () => window.innerWidth < 640;
    camera.position.set(isNarrow() ? 4.4 : 3.6, isNarrow() ? 2.6 : 2.25, isNarrow() ? 5.1 : 4.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 2.0;
    controls.maxDistance = 9.5;
    controls.target.set(0, 0.35, 0);

    const sun = new THREE.DirectionalLight(0xfff1d6, 2.05);
    sun.position.set(6, 10, 7);
    sun.castShadow = !isOldIos;
    const sSize = isCompact ? 512 : 1024;
    sun.shadow.mapSize.set(sSize, sSize);
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    scene.add(sun);

    scene.add(new THREE.HemisphereLight(0x95c8f8, 0x3f362a, 0.65));
    const rim = new THREE.DirectionalLight(0x7cbef5, 0.45);
    rim.position.set(-6, 5, -7);
    scene.add(rim);

    const warmLight = new THREE.PointLight(0xffae4d, 0, 8, 1.5);
    warmLight.position.set(0.5, 1.4, 0.7);
    scene.add(warmLight);

    // Tạo khối vuông vát cạnh 3 nhóm vật liệu (0: bên, 1: trên, 2: dưới)
    function createTriCube(size = 1.0, radius = 0.048, segments = 2) {
      const base = new RoundedBoxGeometry(size, size, size, segments, radius);
      const geo = base.index ? base.toNonIndexed() : base.clone();
      base.dispose();
      const pos = geo.getAttribute('position');
      const norm = geo.getAttribute('normal');
      const uv = geo.getAttribute('uv');
      const half = size * 0.5;
      const buckets = [[], [], []];
      for (let t = 0; t < pos.count / 3; t++) {
        const i0 = t * 3;
        const ny = (norm.getY(i0) + norm.getY(i0 + 1) + norm.getY(i0 + 2)) / 3;
        const nx = (norm.getX(i0) + norm.getX(i0 + 1) + norm.getX(i0 + 2)) / 3;
        const nz = (norm.getZ(i0) + norm.getZ(i0 + 1) + norm.getZ(i0 + 2)) / 3;
        const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
        const gi = ay > 0.62 ? (ny >= 0 ? 1 : 2) : 0;
        for (let k = 0; k < 3; k++) {
          const vi = i0 + k;
          const x = pos.getX(vi), y = pos.getY(vi), z = pos.getZ(vi);
          let u = 0, v = 0;
          if (ay >= ax && ay >= az) {
            u = (x + half) / size;
            v = ny >= 0 ? 1 - (z + half) / size : (z + half) / size;
          } else if (ax >= az) {
            u = nx >= 0 ? 1 - (z + half) / size : (z + half) / size;
            v = (y + half) / size;
          } else {
            u = nz >= 0 ? (x + half) / size : 1 - (x + half) / size;
            v = (y + half) / size;
          }
          uv.setXY(vi, THREE.MathUtils.clamp(u, 0, 1), THREE.MathUtils.clamp(v, 0, 1));
          buckets[gi].push(vi);
        }
      }
      const oP = new Float32Array(pos.count * 3);
      const oN = new Float32Array(norm.count * 3);
      const oU = new Float32Array(uv.count * 2);
      geo.clearGroups();
      let cur = 0;
      buckets.forEach((idxs, mi) => {
        if (!idxs.length) return;
        geo.addGroup(cur, idxs.length, mi);
        for (const vi of idxs) {
          oP.set([pos.getX(vi), pos.getY(vi), pos.getZ(vi)], cur * 3);
          oN.set([norm.getX(vi), norm.getY(vi), norm.getZ(vi)], cur * 3);
          oU.set([uv.getX(vi), uv.getY(vi)], cur * 2);
          cur++;
        }
      });
      geo.setAttribute('position', new THREE.BufferAttribute(oP, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(oN, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(oU, 2));
      return geo;
    }

    function rng(seed) {
      let a = seed >>> 0;
      return () => {
        a |= 0; a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    const maxAniso = isCompact ? Math.min(2, renderer.capabilities.getMaxAnisotropy()) : renderer.capabilities.getMaxAnisotropy();
    function makeTex(size, drawFn, clampY = false) {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const ctx = c.getContext('2d');
      drawFn(ctx, size);
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = clampY ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
      tex.wrapT = clampY ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      return tex;
    }

    function drawDirt(ctx, s, seed = 11) {
      const r = rng(seed);
      ctx.fillStyle = '#734b30'; ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 140; i++) {
        const x = r() * s, y = r() * s, rad = s * (0.015 + r() * 0.045);
        ctx.fillStyle = r() > 0.48 ? 'rgba(136,92,60,0.42)' : 'rgba(72,44,26,0.45)';
        ctx.beginPath(); ctx.ellipse(x, y, rad, rad * (0.65 + r() * 0.4), r() * 3, 0, Math.PI * 2); ctx.fill();
      }
      for (let i = 0; i < 20; i++) {
        const x = r() * s, y = r() * s, rad = s * (0.008 + r() * 0.014);
        ctx.fillStyle = r() > 0.5 ? '#6f6962' : '#8c7055';
        ctx.beginPath(); ctx.ellipse(x, y, rad * 1.15, rad * 0.8, r() * 3, 0, Math.PI * 2); ctx.fill();
      }
    }

    const dirtTex = makeTex(texSize, (ctx, s) => drawDirt(ctx, s, 17));
    const grassTopTex = makeTex(texSize, (ctx, s) => {
      const r = rng(23);
      ctx.fillStyle = '#53993b'; ctx.fillRect(0, 0, s, s);
      const cols = ['#3e7d2d', '#5fa942', '#7ec252', '#95d464'];
      for (let i = 0; i < 520; i++) {
        const x = r() * s, y = r() * s, len = s * (0.025 + r() * 0.05), a = r() * Math.PI * 2;
        ctx.strokeStyle = cols[Math.floor(r() * cols.length)];
        ctx.lineWidth = s * (0.005 + r() * 0.005); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); ctx.stroke();
      }
    });
    const grassSideTex = makeTex(texSize, (ctx, s) => {
      drawDirt(ctx, s, 31);
      const edge = (x) => s * 0.28 + Math.sin((x / s) * Math.PI * 6) * s * 0.045 + Math.cos((x / s) * Math.PI * 10 + 0.8) * s * 0.025;
      ctx.fillStyle = 'rgba(26,18,12,0.4)';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s, 0);
      for (let x = s; x >= 0; x -= 6) ctx.lineTo(x, edge(x) + s * 0.025);
      ctx.closePath(); ctx.fill();
      const g = ctx.createLinearGradient(0, 0, 0, s * 0.36);
      g.addColorStop(0, '#78be4c'); g.addColorStop(1, '#4b8f36');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s, 0);
      for (let x = s; x >= 0; x -= 6) ctx.lineTo(x, edge(x));
      ctx.closePath(); ctx.fill();
    }, true);
    const snowTopTex = makeTex(256, (ctx, s) => {
      const r = rng(109);
      ctx.fillStyle = '#eef5fc'; ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 120; i++) {
        ctx.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.65)' : 'rgba(186,210,235,0.28)';
        ctx.beginPath(); ctx.arc(r() * s, r() * s, 4 + r() * 14, 0, Math.PI * 2); ctx.fill();
      }
    });
    const snowSideTex = makeTex(256, (ctx, s) => {
      ctx.fillStyle = '#60493c'; ctx.fillRect(0, 0, s, s);
      const edge = (x) => s * 0.32 + Math.sin((x / s) * Math.PI * 4) * s * 0.055;
      const g = ctx.createLinearGradient(0, 0, 0, s * 0.4);
      g.addColorStop(0, '#f4f9ff'); g.addColorStop(1, '#d3e4f5');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s, 0);
      for (let x = s; x >= 0; x -= 6) ctx.lineTo(x, edge(x));
      ctx.closePath(); ctx.fill();
    }, true);
    const sandTex = makeTex(256, (ctx, s) => {
      const r = rng(113);
      ctx.fillStyle = '#e2cb91'; ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 16) {
        ctx.strokeStyle = 'rgba(188,158,98,0.4)'; ctx.lineWidth = 5;
        ctx.beginPath();
        for (let x = 0; x <= s; x += 16) {
          const yy = y + Math.sin((x / s) * Math.PI * 4) * 5;
          if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
        }
        ctx.stroke();
      }
      for (let i = 0; i < 240; i++) {
        ctx.fillStyle = r() > 0.5 ? 'rgba(255,248,220,0.5)' : 'rgba(162,132,76,0.38)';
        ctx.fillRect(r() * s, r() * s, 2.5, 2.5);
      }
    });
    const barkTex = makeTex(texSize, (ctx, s) => {
      const r = rng(43);
      ctx.fillStyle = '#6c482d'; ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 40; i++) {
        const bx = r() * s;
        ctx.strokeStyle = r() > 0.4 ? '#362011' : '#8d613e';
        ctx.lineWidth = s * (0.012 + r() * 0.022);
        ctx.beginPath(); ctx.moveTo(bx, 0);
        for (let y = 0; y <= s; y += 32) ctx.lineTo(bx + Math.sin(y * 0.03 + i) * 6, y);
        ctx.stroke();
      }
    });
    const woodEndTex = makeTex(texSize, (ctx, s) => {
      ctx.fillStyle = '#53351f'; ctx.fillRect(0, 0, s, s);
      const pad = s * 0.1;
      ctx.fillStyle = '#d9ae7a'; ctx.fillRect(pad, pad, s - pad * 2, s - pad * 2);
      const cx = s / 2, cy = s / 2;
      for (let rad = s * 0.04; rad < s * 0.42; rad += s * 0.038) {
        ctx.strokeStyle = '#a26e3c'; ctx.lineWidth = s * 0.008;
        ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = '#6b4221'; ctx.beginPath(); ctx.arc(cx, cy, s * 0.025, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4a2e1a'; ctx.lineWidth = pad * 2; ctx.strokeRect(0, 0, s, s);
    }, true);
    const leavesTex = makeTex(texSize, (ctx, s) => {
      const r = rng(59);
      ctx.fillStyle = '#173818'; ctx.fillRect(0, 0, s, s);
      const pal = ['#215122', '#2e6e2c', '#3f8c36', '#58ab42', '#74c250'];
      for (let l = 0; l < 5; l++) {
        for (let i = 0; i < 36; i++) {
          const x = r() * s, y = r() * s, a = r() * Math.PI * 2, lw = s * (0.048 + r() * 0.034), lh = lw * 0.56;
          for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) {
            ctx.save(); ctx.translate(x + ox, y + oy); ctx.rotate(a);
            ctx.fillStyle = pal[l]; ctx.strokeStyle = '#122c13'; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.moveTo(-lw, 0); ctx.quadraticCurveTo(0, -lh, lw, 0); ctx.quadraticCurveTo(0, lh, -lw, 0);
            ctx.fill(); ctx.stroke(); ctx.restore();
          }
        }
      }
    });
    const craftTopTex = makeTex(256, (ctx, s) => {
      ctx.fillStyle = '#7c4c28'; ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#c8925a'; ctx.fillRect(14, 14, s - 28, s - 28);
      ctx.strokeStyle = '#533018'; ctx.lineWidth = 5;
      const cell = (s - 28) / 3;
      for (let i = 1; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(14 + i * cell, 14); ctx.lineTo(14 + i * cell, s - 14); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(14, 14 + i * cell); ctx.lineTo(s - 14, 14 + i * cell); ctx.stroke();
      }
      ctx.strokeStyle = '#472814'; ctx.lineWidth = 14; ctx.strokeRect(7, 7, s - 14, s - 14);
    }, true);
    const craftSideTex = makeTex(256, (ctx, s) => {
      ctx.fillStyle = '#9c673a'; ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#6c4222'; ctx.fillRect(0, 0, s, 32);
      ctx.fillStyle = '#b9c2c9'; ctx.fillRect(52, 72, 26, 98);
      ctx.fillStyle = '#593318'; ctx.fillRect(48, 54, 34, 22);
      ctx.fillStyle = '#c8d0d8'; ctx.fillRect(146, 66, 56, 26);
      ctx.fillStyle = '#6a3e1f'; ctx.fillRect(168, 92, 14, 86);
    }, true);
    const stoneTex = makeTex(256, (ctx, s) => {
      const r = rng(71);
      ctx.fillStyle = '#8b9196'; ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 110; i++) {
        ctx.fillStyle = r() > 0.5 ? 'rgba(180,186,190,0.3)' : 'rgba(92,98,104,0.32)';
        ctx.fillRect(r() * s - 16, r() * s - 16, 18 + r() * 34, 14 + r() * 28);
      }
    });
    const basaltTex = makeTex(256, (ctx, s) => {
      const r = rng(83);
      ctx.fillStyle = '#404650'; ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 90; i++) {
        ctx.fillStyle = r() > 0.5 ? 'rgba(88,96,108,0.32)' : 'rgba(34,38,44,0.38)';
        ctx.fillRect(r() * s - 14, r() * s - 14, 16 + r() * 28, 14 + r() * 24);
      }
    });
    const plankTex = makeTex(256, (ctx, s) => {
      const r = rng(97);
      ctx.fillStyle = '#c48f58'; ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 100; i++) {
        ctx.strokeStyle = r() > 0.5 ? 'rgba(142,96,52,0.3)' : 'rgba(226,178,122,0.3)';
        ctx.lineWidth = 2; const y = r() * s;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(s, y + (r() - 0.5) * 6); ctx.stroke();
      }
    });

    function rrect(ctx, x, y, w, h, rad) {
      const rr = Math.min(rad, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }
    const cobbleTex = makeTex(256, (ctx, s) => {
      const r = rng(131);
      ctx.fillStyle = '#3f444a'; ctx.fillRect(0, 0, s, s);
      const stones = [
        [24, 24, 48, 36], [88, 22, 54, 40], [156, 26, 66, 38], [232, 22, 42, 38],
        [18, 80, 56, 42], [92, 82, 50, 38], [160, 82, 52, 42], [228, 78, 48, 44],
        [28, 138, 60, 40], [104, 140, 56, 42], [176, 138, 56, 38], [242, 138, 36, 42],
        [20, 200, 52, 44], [88, 202, 62, 42], [166, 198, 58, 44], [234, 200, 42, 40],
      ];
      for (const [cx, cy, w, h] of stones) {
        const shade = 122 + Math.floor(r() * 44);
        ctx.fillStyle = 'rgb(' + shade + ',' + (shade + 3) + ',' + (shade + 6) + ')';
        rrect(ctx, cx - w / 2, cy - h / 2, w - 4, h - 4, 11); ctx.fill();
        ctx.strokeStyle = 'rgba(218,224,230,0.34)'; ctx.lineWidth = 2; ctx.stroke();
      }
    });
    const birchBarkTex = makeTex(256, (ctx, s) => {
      const r = rng(137);
      ctx.fillStyle = '#ece7dc'; ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 42; i++) {
        ctx.fillStyle = r() > 0.35 ? '#35312c' : '#6e685e';
        const w = 18 + r() * 58, h = 4 + r() * 8;
        rrect(ctx, r() * (s - w), r() * (s - h), w, h, 3); ctx.fill();
      }
    });
    const birchEndTex = makeTex(256, (ctx, s) => {
      ctx.fillStyle = '#e8e2d5'; ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#e7cfa8'; ctx.fillRect(22, 22, s - 44, s - 44);
      for (let rad = 10; rad < 98; rad += 10) {
        ctx.strokeStyle = '#c29d6c'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(s / 2, s / 2, rad, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.strokeStyle = '#403b34'; ctx.lineWidth = 4; ctx.strokeRect(18, 18, s - 36, s - 36);
    }, true);
    const bookshelfTex = makeTex(256, (ctx, s) => {
      ctx.fillStyle = '#8f5d32'; ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#2d1c10';
      ctx.fillRect(18, 22, s - 36, 94);
      ctx.fillRect(18, 140, s - 36, 94);
      const cols = ['#b53830', '#2f6a9e', '#3c8549', '#c9932e', '#7c438a', '#9e5430', '#2f827c'];
      const r = rng(149);
      for (const base of [116, 234]) {
        let x = 22;
        while (x < s - 38) {
          const bw = 18 + Math.floor(r() * 14), bh = 68 + Math.floor(r() * 22);
          ctx.fillStyle = cols[Math.floor(r() * cols.length)];
          rrect(ctx, x, base - bh, bw - 2, bh, 3); ctx.fill();
          ctx.fillStyle = '#e8c468'; ctx.fillRect(x + 2, base - bh + 12, bw - 6, 4);
          ctx.fillRect(x + 2, base - 16, bw - 6, 3);
          x += bw;
        }
      }
      ctx.strokeStyle = '#5e391b'; ctx.lineWidth = 8; ctx.strokeRect(4, 4, s - 8, s - 8);
    }, true);
    const tntSideTex = makeTex(256, (ctx, s) => {
      ctx.fillStyle = '#c92e24'; ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#de3c31' : '#b2241b';
        ctx.fillRect(i * (s / 6) + 2, 0, s / 6 - 4, s);
      }
      ctx.fillStyle = '#f2eadb'; ctx.fillRect(0, s * 0.3, s, s * 0.4);
      ctx.fillStyle = '#201e1c'; ctx.fillRect(0, s * 0.3, s, 6); ctx.fillRect(0, s * 0.7 - 6, s, 6);
      ctx.fillStyle = '#1b1918'; ctx.font = '900 72px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('TNT', s / 2, s / 2 + 4);
    }, true);
    const tntTopTex = makeTex(256, (ctx, s) => {
      ctx.fillStyle = '#8f2018'; ctx.fillRect(0, 0, s, s);
      for (let gx = 0; gx < 4; gx++) for (let gy = 0; gy < 4; gy++) {
        const cx = 34 + gx * 62, cy = 34 + gy * 62;
        ctx.fillStyle = '#d9382d'; ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#2b2420'; ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = '#332b26'; ctx.lineWidth = 10; ctx.strokeRect(5, 5, s - 10, s - 10);
    }, true);
    const pumpkinSideTex = makeTex(256, (ctx, s) => {
      ctx.fillStyle = '#de711b'; ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 6; i++) {
        const x = i * (s / 6);
        const g = ctx.createLinearGradient(x, 0, x + s / 6, 0);
        g.addColorStop(0, '#a84b0f'); g.addColorStop(0.5, '#f28c2c'); g.addColorStop(1, '#a84b0f');
        ctx.fillStyle = g; ctx.fillRect(x, 0, s / 6, s);
      }
    }, true);
    const pumpkinTopTex = makeTex(256, (ctx, s) => {
      ctx.fillStyle = '#df761e'; ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#a3480d'; ctx.lineWidth = 6;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(s / 2, s / 2);
        ctx.lineTo(s / 2 + Math.cos(a) * s * 0.72, s / 2 + Math.sin(a) * s * 0.72); ctx.stroke();
      }
    }, true);

    const std = (o) => new THREE.MeshStandardMaterial({ envMapIntensity: 0.45, ...o });
    const mat = {
      grassTop: std({ map: grassTopTex, roughness: 0.84 }),
      grassSide: std({ map: grassSideTex, roughness: 0.88 }),
      dirt: std({ map: dirtTex, roughness: 0.94 }),
      sand: std({ map: sandTex, roughness: 0.92 }),
      snowTop: std({ map: snowTopTex, roughness: 0.82 }),
      snowSide: std({ map: snowSideTex, roughness: 0.86 }),
      bark: std({ map: barkTex, roughness: 0.9 }),
      woodEnd: std({ map: woodEndTex, roughness: 0.62 }),
      birchBark: std({ map: birchBarkTex, roughness: 0.82 }),
      birchEnd: std({ map: birchEndTex, roughness: 0.56 }),
      leaves: std({ map: leavesTex, roughness: 0.78 }),
      craftTop: std({ map: craftTopTex, roughness: 0.7 }),
      craftSide: std({ map: craftSideTex, roughness: 0.76 }),
      bookshelf: std({ map: bookshelfTex, roughness: 0.68 }),
      tntSide: std({ map: tntSideTex, roughness: 0.62 }),
      tntTop: std({ map: tntTopTex, roughness: 0.72 }),
      pumpkinSide: std({ map: pumpkinSideTex, roughness: 0.64 }),
      pumpkinTop: std({ map: pumpkinTopTex, roughness: 0.66 }),
      pumpkinGlow: std({ color: 0xffe484, emissive: 0xff9a1f, emissiveIntensity: 1.75, roughness: 0.22 }),
      vine: std({ color: 0x4c6e2f, roughness: 0.84 }),
      stone: std({ map: stoneTex, roughness: 0.8 }),
      cobble: std({ map: cobbleTex, roughness: 0.86 }),
      stoneLight: std({ color: 0xadb3b8, roughness: 0.76 }),
      basalt: std({ map: basaltTex, roughness: 0.88 }),
      plank: std({ map: plankTex, roughness: 0.56 }),
      chestWood: std({ color: 0x9b6534, roughness: 0.66 }),
      brick: std({ color: 0xaca598, roughness: 0.72 }),
      redBrickA: std({ color: 0xb84e3c, roughness: 0.74 }),
      redBrickB: std({ color: 0x9c3f30, roughness: 0.78 }),
      mortarLight: std({ color: 0xc4bba9, roughness: 0.94 }),
      coal: std({ color: 0x202328, roughness: 0.44, metalness: 0.28, envMapIntensity: 0.95 }),
      rawIron: std({ color: 0xd6b092, roughness: 0.3, metalness: 0.78, envMapIntensity: 1.25 }),
      emerald: std({ color: 0x22d66e, metalness: 0.26, roughness: 0.14, emissive: 0x0b803d, emissiveIntensity: 0.42, envMapIntensity: 1.3 }),
      iron: std({ color: 0x4b5158, metalness: 0.82, roughness: 0.34, envMapIntensity: 1.1 }),
      bronze: std({ color: 0x4b4036, metalness: 0.84, roughness: 0.32, envMapIntensity: 1.1 }),
      steel: std({ color: 0xcbd3dc, metalness: 0.9, roughness: 0.2, envMapIntensity: 1.35 }),
      steelEdge: std({ color: 0xf2f6fa, metalness: 0.94, roughness: 0.12, envMapIntensity: 1.5 }),
      gold: std({ color: 0xf5c443, metalness: 0.92, roughness: 0.16, envMapIntensity: 1.4 }),
      goldEdge: std({ color: 0xffe896, metalness: 0.96, roughness: 0.1, emissive: 0x8a5c00, emissiveIntensity: 0.22, envMapIntensity: 1.55 }),
      diamond: std({ color: 0x46dff0, metalness: 0.35, roughness: 0.12, emissive: 0x1698b0, emissiveIntensity: 0.45, envMapIntensity: 1.3 }),
      diamondEdge: std({ color: 0xb8fbff, metalness: 0.3, roughness: 0.08, emissive: 0x2ec8db, emissiveIntensity: 0.56, envMapIntensity: 1.5 }),
      diamondCollar: std({ color: 0x1b6878, metalness: 0.8, roughness: 0.28, envMapIntensity: 1.2 }),
      woodBlade: std({ color: 0xb8814a, roughness: 0.64 }),
      woodEdge: std({ color: 0xd9a871, roughness: 0.54 }),
      stoneBlade: std({ color: 0x7d848b, roughness: 0.74, metalness: 0.08 }),
      stoneEdge: std({ color: 0xb5bcc4, roughness: 0.48, metalness: 0.14 }),
      rope: std({ color: 0xb89b6e, roughness: 0.92 }),
      // Dùng transparent nhẹ thay cho transmission để iPhone 6s mượt & không tốn bộ nhớ GPU
      glass: new THREE.MeshPhysicalMaterial({ color: 0xbceaf8, roughness: 0.08, transparent: true, opacity: 0.48, clearcoat: isCompact ? 0.3 : 1.0, depthWrite: false, envMapIntensity: 1.2 }),
      glow: std({ color: 0xffe3a1, emissive: 0xffb84d, emissiveIntensity: 1.2 }),
      fireDark: std({ color: 0x1e1815, roughness: 0.95 }),
      ember: std({ color: 0xff8a24, emissive: 0xff5a00, emissiveIntensity: 1.9 }),
      skin: std({ color: 0xf0c29e, roughness: 0.68 }),
      skinWarm: std({ color: 0xe3ad86, roughness: 0.72 }),
      blush: std({ color: 0xe88a7d, roughness: 0.78 }),
      skinDark: std({ color: 0x4f3d33, roughness: 0.8 }),
      skinSnout: std({ color: 0x6b5447, roughness: 0.76 }),
      mouthDark: std({ color: 0x4a2920, roughness: 0.82 }),
      eye: std({ color: 0x14171c, roughness: 0.14 }),
      eyeWhite: std({ color: 0xfaf8f2, roughness: 0.24 }),
      eyeBlue: std({ color: 0x2d88bf, roughness: 0.2 }),
      eyeGreen: std({ color: 0x3b8f56, roughness: 0.22 }),
      eyeCatch: new THREE.MeshBasicMaterial({ color: 0xffffff }),
      eyeAmber: std({ color: 0xffd15c, emissive: 0xff9a14, emissiveIntensity: 1.9, roughness: 0.2 }),
      eyeIce: std({ color: 0xc8f4ff, emissive: 0x6edbff, emissiveIntensity: 1.2, roughness: 0.2 }),
      robe: std({ color: 0x734a2e, roughness: 0.84 }),
      robeDark: std({ color: 0x52341f, roughness: 0.86 }),
      shirtCream: std({ color: 0xefe6d5, roughness: 0.84 }),
      apron: std({ color: 0xd9c7a7, roughness: 0.86 }),
      straw: std({ color: 0xe6c46e, roughness: 0.82 }),
      strawShade: std({ color: 0xcfa94e, roughness: 0.86 }),
      strawBand: std({ color: 0xb03a2e, roughness: 0.74 }),
      leather: std({ color: 0x52321d, roughness: 0.62 }),
      leatherLight: std({ color: 0x784b2c, roughness: 0.66 }),
      bootSole: std({ color: 0x261a12, roughness: 0.9 }),
      tunic: std({ color: 0x257d94, roughness: 0.68 }),
      tunicLight: std({ color: 0x369cb5, roughness: 0.64 }),
      tunicZombie: std({ color: 0x2e6661, roughness: 0.84 }),
      tunicTear: std({ color: 0x1d3f3d, roughness: 0.9 }),
      pants: std({ color: 0x344663, roughness: 0.82 }),
      pantsDark: std({ color: 0x2b323d, roughness: 0.86 }),
      scarf: std({ color: 0xc24034, roughness: 0.76 }),
      bedroll: std({ color: 0x527a46, roughness: 0.84 }),
      hair: std({ color: 0x462b1a, roughness: 0.74 }),
      hairLight: std({ color: 0x5e3b24, roughness: 0.7 }),
      hairZombie: std({ color: 0x253021, roughness: 0.88 }),
      wool: std({ color: 0xf6f2e8, roughness: 0.94 }),
      woolShade: std({ color: 0xe5dfd1, roughness: 0.96 }),
      hoof: std({ color: 0x2d241e, roughness: 0.82 }),
      pigPink: std({ color: 0xf2a0ad, roughness: 0.72 }),
      pigBelly: std({ color: 0xfac2cb, roughness: 0.76 }),
      pigSnout: std({ color: 0xe37f91, roughness: 0.64 }),
      pigHoof: std({ color: 0xa65263, roughness: 0.78 }),
      earPink: std({ color: 0xd98794, roughness: 0.8 }),
      cowCream: std({ color: 0xf2ece1, roughness: 0.84 }),
      cowSpot: std({ color: 0x452f22, roughness: 0.86 }),
      cowMuzzle: std({ color: 0xe6b5ab, roughness: 0.74 }),
      horn: std({ color: 0xd9ccb2, roughness: 0.52 }),
      zombieSkin: std({ color: 0x62964f, roughness: 0.76 }),
      zombieShade: std({ color: 0x487039, roughness: 0.82 }),
      bone: std({ color: 0xe6dfd1, roughness: 0.58 }),
      boneShade: std({ color: 0xc9c0ae, roughness: 0.66 }),
      socketDark: std({ color: 0x17181b, roughness: 0.96 }),
      bowWood: std({ color: 0x7d4c27, roughness: 0.66 }),
      bowString: std({ color: 0xebe4d4, roughness: 0.7 }),
      feather: std({ color: 0xd94b3d, roughness: 0.78 }),
      slimeOut: std({ color: 0x52d650, roughness: 0.14, transparent: true, opacity: 0.74, depthWrite: false }),
      slimeIn: std({ color: 0x2d9c32, emissive: 0x26822c, emissiveIntensity: 0.42, roughness: 0.32 }),
      slimeBubble: std({ color: 0xb9ffad, emissive: 0x6ce868, emissiveIntensity: 0.35, roughness: 0.15, transparent: true, opacity: 0.72, depthWrite: false }),
      handle: std({ color: 0x8a5832, roughness: 0.66 }),
      charcoal: std({ color: 0x26201e, roughness: 0.92 }),
      flameIn: std({ color: 0xfff0a3, emissive: 0xffd152, emissiveIntensity: 2.2 }),
      apple: std({ color: 0xd9342b, roughness: 0.2 }),
      leaf: std({ color: 0x5ab846, roughness: 0.65 }),
      potion: std({ color: 0xb80f38, emissive: 0x8a0626, emissiveIntensity: 0.65, roughness: 0.16 }),
      cork: std({ color: 0xb08254, roughness: 0.88 }),
      ivory: std({ color: 0xf4ecd8, roughness: 0.52 }),
      needle: std({ color: 0xd62d26, roughness: 0.3 }),
      bread: std({ color: 0xc98236, roughness: 0.72 }),
      breadScore: std({ color: 0xf0d5a4, roughness: 0.88 }),
    };

    const gCache = new Map();
    const cached = (k, fn) => {
      if (gCache.has(k)) return gCache.get(k);
      const g = fn(); gCache.set(k, g); return g;
    };
    const box = (w, h, d, r = 0.03) => cached('b:' + w + ':' + h + ':' + d + ':' + r, () => new RoundedBoxGeometry(w, h, d, 2, r));
    const cyl = (rt, rb, h, s = 12) => cached('c:' + rt + ':' + rb + ':' + h + ':' + s, () => new THREE.CylinderGeometry(rt, rb, h, s));
    const sph = (r, w = 12, h = 10) => cached('s:' + r + ':' + w + ':' + h, () => new THREE.SphereGeometry(r, w, h));
    const cone = (r, h, s = 8) => cached('co:' + r + ':' + h + ':' + s, () => new THREE.ConeGeometry(r, h, s));
    const dode = (r) => cached('d:' + r, () => new THREE.DodecahedronGeometry(r, 0));
    const torus = (r, t) => cached('t:' + r + ':' + t, () => new THREE.TorusGeometry(r, t, 8, 16));
    const cubeTri = createTriCube(1.0, 0.048, 2);
    const cubeSingle = box(1.0, 1.0, 1.0, 0.048);

    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 0.45, 0.96, 18), mat.stoneLight);
    pedestal.position.y = -0.49;
    pedestal.receiveShadow = true;
    scene.add(pedestal);

    const mount = new THREE.Group();
    scene.add(mount);

    function part(parent, geo, material, pos, exp = [0, 0, 0], rot, sc, role, cast = true) {
      const m = new THREE.Mesh(geo, material);
      m.position.set(...pos);
      if (rot) m.rotation.set(...rot);
      if (sc) m.scale.set(...sc);
      m.castShadow = cast && !isOldIos;
      m.receiveShadow = !isOldIos;
      m.userData.base = new THREE.Vector3(...pos);
      m.userData.exp = new THREE.Vector3(...exp);
      if (role) m.userData.role = role;
      parent.add(m);
      return m;
    }

    function pivot(parent, pos, exp = [0, 0, 0], expChildren = true) {
      const p = new THREE.Group();
      p.position.set(...pos);
      p.userData.base = new THREE.Vector3(...pos);
      p.userData.exp = new THREE.Vector3(...exp);
      if (expChildren) p.userData.expChildren = true;
      parent.add(p);
      return p;
    }

    function addEye(parent, x, y, z, irisMat, s = 1, inward = 0) {
      part(parent, box(0.088 * s, 0.078 * s, 0.022 * s, 0.014 * s), mat.eyeWhite, [x, y, z], [0, 0, 0], null, null, null, false);
      if (irisMat) {
        part(parent, box(0.056 * s, 0.064 * s, 0.02 * s, 0.012 * s), irisMat, [x + inward * 0.008 * s, y - 0.002 * s, z + 0.007 * s], [0, 0, 0], null, null, null, false);
        part(parent, sph(0.021 * s, 8, 6), mat.eye, [x + inward * 0.01 * s, y - 0.002 * s, z + 0.014 * s], [0, 0, 0], null, [1, 1.12, 0.55], null, false);
      } else {
        part(parent, sph(0.03 * s, 8, 6), mat.eye, [x + inward * 0.008 * s, y - 0.002 * s, z + 0.009 * s], [0, 0, 0], null, [1, 1.08, 0.6], null, false);
      }
      part(parent, sph(0.012 * s, 6, 5), mat.eyeCatch, [x - 0.014 * s, y + 0.017 * s, z + 0.022 * s], [0, 0, 0], null, [1, 1, 0.55], null, false);
    }

    function tierMats(tier) {
      if (tier === 'wood') return { blade: mat.woodBlade, edge: mat.woodEdge, bind: mat.leather };
      if (tier === 'stone') return { blade: mat.stoneBlade, edge: mat.stoneEdge, bind: mat.rope };
      if (tier === 'iron') return { blade: mat.steel, edge: mat.steelEdge, bind: mat.iron };
      if (tier === 'gold') return { blade: mat.gold, edge: mat.goldEdge, bind: mat.bronze };
      return { blade: mat.diamond, edge: mat.diamondEdge, bind: mat.diamondCollar };
    }

    let currentGroup = null;
    let currentId = '${safeAsset}';
    let currentCat = '${safeCategory}';
    let currentTier = '${safeTier}';
    let currentAnim = 'idle';

    function buildAsset(type) {
      if (currentGroup) mount.remove(currentGroup);
      currentId = type;
      const cat = CAT_OF[type] || 'block';
      const g = new THREE.Group();

      if (type === 'grass') {
        part(g, cubeTri, [mat.grassSide, mat.grassTop, mat.dirt], [0, 0, 0], [0, -0.1, 0]);
        part(g, box(0.99, 0.04, 0.99, 0.015), mat.grassTop, [0, 0.48, 0], [0, 0.46, 0]);
      } else if (type === 'dirt') {
        part(g, cubeSingle, mat.dirt, [0, 0, 0], [0, 0, 0]);
        part(g, dode(0.05), mat.stone, [-0.22, 0.12, 0.49], [-0.2, 0.12, 0.45]);
      } else if (type === 'oak_log') {
        part(g, cubeTri, [mat.bark, mat.woodEnd, mat.woodEnd], [0, 0, 0], [0, -0.06, 0]);
        part(g, box(0.76, 0.88, 0.76, 0.05), mat.woodEnd, [0, 0.02, 0], [0, 0.65, 0]);
      } else if (type === 'leaves') {
        part(g, cubeSingle, mat.leaves, [0, 0, 0], [0, 0, 0]);
      } else if (type === 'oak_plank') {
        part(g, box(0.92, 0.92, 0.92, 0.04), mat.bark, [0, 0, 0], [0, 0, 0]);
        for (let r = 0; r < 4; r++) {
          const y = -0.35 + r * 0.235;
          part(g, box(0.99, 0.215, 0.06, 0.02), mat.plank, [0, y, 0.47], [0, (r - 1.5) * 0.1, 0.46]);
          part(g, box(0.99, 0.215, 0.06, 0.02), mat.plank, [0, y, -0.47], [0, (r - 1.5) * 0.1, -0.46]);
          part(g, box(0.99, 0.215, 0.06, 0.02), mat.plank, [0.47, y, 0], [0.46, (r - 1.5) * 0.1, 0], [0, Math.PI / 2, 0]);
          part(g, box(0.99, 0.215, 0.06, 0.02), mat.plank, [-0.47, y, 0], [-0.46, (r - 1.5) * 0.1, 0], [0, Math.PI / 2, 0]);
        }
        part(g, box(0.98, 0.1, 0.98, 0.03), mat.plank, [0, 0.45, 0], [0, 0.48, 0]);
      } else if (type === 'stone') {
        part(g, cubeSingle, mat.stone, [0, 0, 0], [0, 0, 0]);
        part(g, box(0.44, 0.32, 0.04, 0.015), mat.stone, [-0.18, 0.14, 0.49], [-0.14, 0.14, 0.44]);
      } else if (type === 'stone_brick') {
        part(g, box(0.92, 0.94, 0.92, 0.04), mat.stone, [0, -0.02, 0], [0, -0.08, 0]);
        part(g, box(0.98, 0.12, 0.98, 0.03), mat.brick, [0, 0.44, 0], [0, 0.48, 0]);
        [-0.3, -0.05, 0.2].forEach((y, r) => {
          const xs = r % 2 === 0 ? [-0.24, 0.24] : [-0.36, 0, 0.36];
          xs.forEach((x) => {
            const w = r % 2 === 1 && x !== 0 ? 0.22 : 0.46;
            part(g, box(w, 0.21, 0.065, 0.02), mat.brick, [x, y, 0.465], [x * 0.35, y * 0.45, 0.46]);
            part(g, box(w, 0.21, 0.065, 0.02), mat.brick, [x, y, -0.465], [x * 0.35, y * 0.45, -0.46]);
            part(g, box(w, 0.21, 0.065, 0.02), mat.brick, [0.465, y, -x], [0.46, y * 0.45, -x * 0.35], [0, Math.PI / 2, 0]);
            part(g, box(w, 0.21, 0.065, 0.02), mat.brick, [-0.465, y, x], [-0.46, y * 0.45, x * 0.35], [0, Math.PI / 2, 0]);
          });
        });
      } else if (type === 'gold_ore' || type === 'diamond_ore') {
        const oreMat = type === 'gold_ore' ? mat.gold : mat.diamond;
        part(g, cubeSingle, mat.basalt, [0, 0, 0], [0, -0.06, 0]);
        [[0.18, 0.12, 0.46], [-0.24, -0.14, 0.46], [0.46, 0.05, -0.1], [-0.08, 0.46, 0.14], [-0.46, 0.12, 0.1]].forEach((p, i) => {
          part(g, dode(0.13), oreMat, p, [p[0] * 1.15, p[1] * 1.15, p[2] * 1.15], [i, i * 0.7, 0.3]);
        });
      } else if (type === 'glass') {
        part(g, box(0.88, 0.88, 0.88, 0.045), mat.glass, [0, 0, 0], [0, 0.36, 0], null, null, null, false);
        part(g, cached('oct', () => new THREE.OctahedronGeometry(0.16, 0)), mat.glow, [0, 0, 0], [0, -0.36, 0], null, null, null, false);
        const c = 0.465, bar = box(0.99, 0.072, 0.072, 0.018);
        [[0, c, c, [0, 0, 0]], [0, c, -c, [0, 0, 0]], [0, -c, c, [0, 0, 0]], [0, -c, -c, [0, 0, 0]],
         [c, c, 0, [0, 1.57, 0]], [-c, c, 0, [0, 1.57, 0]], [c, -c, 0, [0, 1.57, 0]], [-c, -c, 0, [0, 1.57, 0]],
         [c, 0, c, [0, 0, 1.57]], [-c, 0, c, [0, 0, 1.57]], [c, 0, -c, [0, 0, 1.57]], [-c, 0, -c, [0, 0, 1.57]]]
          .forEach(([x, y, z, r]) => part(g, bar, mat.bronze, [x, y, z], [x, y, z], r));
      } else if (type === 'sand') {
        part(g, cubeSingle, mat.sand, [0, 0, 0], [0, 0, 0]);
        part(g, dode(0.045), mat.stoneLight, [0.22, 0.14, 0.49], [0.2, 0.14, 0.46]);
      } else if (type === 'snow') {
        part(g, cubeTri, [mat.snowSide, mat.snowTop, mat.dirt], [0, 0, 0], [0, -0.1, 0]);
        part(g, box(0.99, 0.04, 0.99, 0.015), mat.snowTop, [0, 0.48, 0], [0, 0.46, 0]);
      } else if (type === 'crafting_table') {
        part(g, cubeTri, [mat.craftSide, mat.craftTop, mat.plank], [0, 0, 0], [0, -0.06, 0]);
        part(g, box(0.74, 0.74, 0.74, 0.04), mat.plank, [0, 0, 0], [0, 0.62, 0]);
      } else if (type === 'furnace') {
        part(g, cubeSingle, mat.stone, [0, 0, 0], [0, 0, 0]);
        part(g, box(0.62, 0.42, 0.06, 0.02), mat.stoneLight, [0, -0.18, 0.482], [0, -0.18, 0.48]);
        part(g, box(0.46, 0.28, 0.05, 0.02), mat.fireDark, [0, -0.18, 0.494], [0, -0.18, 0.54]);
        part(g, box(0.36, 0.12, 0.05, 0.02), mat.ember, [0, -0.25, 0.504], [0, -0.25, 0.62], null, null, null, false);
        part(g, box(0.56, 0.1, 0.04, 0.015), mat.fireDark, [0, 0.24, 0.492], [0, 0.24, 0.52]);
      } else if (type === 'chest') {
        part(g, box(0.9, 0.56, 0.9, 0.04), mat.chestWood, [0, -0.2, 0], [0, -0.28, 0]);
        part(g, box(0.92, 0.34, 0.92, 0.04), mat.chestWood, [0, 0.26, 0], [0, 0.62, 0]);
        part(g, box(0.94, 0.08, 0.94, 0.015), mat.iron, [0, 0.08, 0], [0, 0.22, 0]);
        part(g, box(0.08, 0.88, 0.94, 0.015), mat.iron, [-0.28, -0.02, 0], [-0.42, 0.04, 0]);
        part(g, box(0.08, 0.88, 0.94, 0.015), mat.iron, [0.28, -0.02, 0], [0.42, 0.04, 0]);
        part(g, box(0.16, 0.22, 0.08, 0.02), mat.gold, [0, 0.08, 0.475], [0, 0.22, 0.68]);
      } else if (type === 'cobblestone') {
        part(g, cubeSingle, mat.cobble, [0, 0, 0], [0, -0.05, 0]);
        part(g, dode(0.065), mat.stoneLight, [-0.22, 0.18, 0.49], [-0.2, 0.2, 0.52], [0.2, 0.4, 0], [1.3, 0.85, 0.36], null, false);
        part(g, dode(0.065), mat.stone, [0.24, -0.2, 0.49], [0.22, -0.22, 0.52], [0.5, 0.2, 0.3], [1.2, 0.8, 0.36], null, false);
      } else if (type === 'coal_ore' || type === 'iron_ore' || type === 'emerald_ore') {
        const host = type === 'emerald_ore' ? mat.basalt : mat.stone;
        const ore = type === 'coal_ore' ? mat.coal : type === 'iron_ore' ? mat.rawIron : mat.emerald;
        part(g, cubeSingle, host, [0, 0, 0], [0, -0.06, 0]);
        [[-0.2, 0.18, 0.465], [0.22, -0.16, 0.465], [0.465, 0.1, -0.12], [0.12, 0.465, 0.16], [-0.465, -0.1, 0.16]].forEach((p, i) => {
          part(g, dode(0.125), ore, p, [p[0] * 1.15, p[1] * 1.15, p[2] * 1.15], [i * 0.7, i * 0.4, 0.2]);
        });
      } else if (type === 'birch_log') {
        part(g, cubeTri, [mat.birchBark, mat.birchEnd, mat.birchEnd], [0, 0, 0], [0, -0.06, 0]);
        part(g, box(0.76, 0.88, 0.76, 0.05), mat.birchEnd, [0, 0.02, 0], [0, 0.65, 0]);
      } else if (type === 'brick') {
        part(g, box(0.92, 0.94, 0.92, 0.04), mat.mortarLight, [0, -0.02, 0], [0, -0.08, 0]);
        part(g, box(0.98, 0.12, 0.98, 0.03), mat.redBrickA, [0, 0.44, 0], [0, 0.48, 0]);
        [-0.3, -0.05, 0.2].forEach((y, r) => {
          const xs = r % 2 === 0 ? [-0.24, 0.24] : [-0.36, 0, 0.36];
          xs.forEach((x, idx) => {
            const w = r % 2 === 1 && x !== 0 ? 0.22 : 0.46;
            const bm = (r + idx) % 2 === 0 ? mat.redBrickA : mat.redBrickB;
            part(g, box(w, 0.21, 0.065, 0.02), bm, [x, y, 0.465], [x * 0.35, y * 0.45, 0.46]);
            part(g, box(w, 0.21, 0.065, 0.02), bm, [x, y, -0.465], [x * 0.35, y * 0.45, -0.46]);
            part(g, box(w, 0.21, 0.065, 0.02), bm, [0.465, y, -x], [0.46, y * 0.45, -x * 0.35], [0, Math.PI / 2, 0]);
            part(g, box(w, 0.21, 0.065, 0.02), bm, [-0.465, y, x], [-0.46, y * 0.45, x * 0.35], [0, Math.PI / 2, 0]);
          });
        });
      } else if (type === 'bookshelf') {
        part(g, cubeTri, [mat.bookshelf, mat.plank, mat.plank], [0, 0, 0], [0, -0.06, 0]);
        part(g, box(0.74, 0.74, 0.74, 0.04), mat.plank, [0, 0, 0], [0, 0.62, 0]);
      } else if (type === 'pumpkin') {
        part(g, cubeTri, [mat.pumpkinSide, mat.pumpkinTop, mat.pumpkinTop], [0, 0, 0], [0, -0.06, 0]);
        part(g, cyl(0.055, 0.095, 0.16, 7), mat.vine, [0.02, 0.56, -0.02], [0.04, 0.9, -0.02], [0.16, 0.3, -0.22]);
        part(g, cone(0.105, 0.16, 3), mat.pumpkinGlow, [-0.2, 0.14, 0.495], [-0.24, 0.18, 0.76], [0, 0, 0.08], [1.15, 0.95, 0.24], null, false);
        part(g, cone(0.105, 0.16, 3), mat.pumpkinGlow, [0.2, 0.14, 0.495], [0.24, 0.18, 0.76], [0, 0, -0.08], [1.15, 0.95, 0.24], null, false);
        part(g, box(0.54, 0.15, 0.045, 0.018), mat.pumpkinGlow, [0, -0.23, 0.492], [0, -0.28, 0.78], null, null, null, false);
        part(g, box(0.085, 0.08, 0.055, 0.012), mat.pumpkinSide, [-0.14, -0.19, 0.502], [-0.14, -0.16, 0.88], null, null, null, false);
        part(g, box(0.085, 0.08, 0.055, 0.012), mat.pumpkinSide, [0.14, -0.27, 0.502], [0.14, -0.32, 0.88], null, null, null, false);
      } else if (type === 'tnt') {
        part(g, cubeTri, [mat.tntSide, mat.tntTop, mat.tntTop], [0, 0, 0], [0, -0.06, 0]);
        part(g, cyl(0.028, 0.036, 0.17, 7), mat.fireDark, [0.02, 0.56, 0], [0.04, 0.9, 0], [0.2, 0, -0.26], null, null, false);
        part(g, sph(0.042, 8, 6), mat.ember, [0.05, 0.64, 0.02], [0.07, 1.04, 0.02], null, null, null, false);
      } else if (type === 'player') {
        g.userData.expChildren = true;
        const body = pivot(g, [0, 0.46, 0]);
        const torso = pivot(body, [0, 0, 0], [0, 0.05, 0]);
        part(torso, box(0.42, 0.44, 0.24, 0.055), mat.tunic, [0, 0.22, 0]);
        part(torso, box(0.18, 0.11, 0.04, 0.015), mat.shirtCream, [0, 0.38, 0.11], [0, 0.05, 0.18], null, null, null, false);
        part(torso, box(0.44, 0.075, 0.265, 0.022), mat.leather, [0, 0.065, 0], [0, -0.04, 0.16]);
        part(torso, box(0.105, 0.09, 0.045, 0.016), mat.gold, [0, 0.065, 0.132], [0, -0.04, 0.32]);
        part(torso, box(0.39, 0.09, 0.29, 0.04), mat.scarf, [0, 0.43, 0.005], [0, 0.2, 0.08]);
        const pack = pivot(torso, [0, 0.23, -0.19], [0, 0.08, -0.45], false);
        part(pack, box(0.32, 0.33, 0.16, 0.045), mat.leather, [0, 0, 0]);
        part(pack, box(0.33, 0.11, 0.175, 0.035), mat.leatherLight, [0, 0.09, -0.005]);
        part(pack, cyl(0.068, 0.068, 0.34, 10), mat.bedroll, [0, 0.19, 0], [0, 0, 0], [0, 0, Math.PI / 2]);
        const mkLeg = (s) => {
          const l = pivot(body, [s * 0.105, 0, 0], [s * 0.2, -0.22, 0], false);
          part(l, box(0.165, 0.27, 0.185, 0.042), mat.pants, [0, -0.135, 0]);
          part(l, box(0.175, 0.14, 0.22, 0.038), mat.leather, [0, -0.355, 0.018]);
          part(l, box(0.18, 0.04, 0.23, 0.015), mat.bootSole, [0, -0.44, 0.02]);
          return l;
        };
        const legL = mkLeg(-1), legR = mkLeg(1);
        const mkArm = (s) => {
          const a = pivot(torso, [s * 0.285, 0.39, 0], [s * 0.42, 0.08, 0], false);
          part(a, sph(0.088, 10, 8), mat.tunicLight, [0, 0, 0]);
          part(a, box(0.16, 0.16, 0.175, 0.042), mat.tunicLight, [s * 0.005, -0.075, 0]);
          part(a, box(0.132, 0.13, 0.142, 0.036), mat.skin, [s * 0.005, -0.225, 0]);
          part(a, box(0.152, 0.1, 0.16, 0.03), mat.leather, [s * 0.005, -0.31, 0]);
          part(a, box(0.132, 0.09, 0.138, 0.036), mat.skin, [s * 0.005, -0.375, 0]);
          return a;
        };
        const armL = mkArm(-1), armR = mkArm(1);
        const sw = new THREE.Group(); sw.position.set(0.01, -0.38, 0.06); sw.rotation.set(Math.PI * 0.42, 0.35, -0.08);
        part(sw, cyl(0.022, 0.024, 0.14, 8), mat.leather, [0, -0.04, 0], [0, 0, 0], null, null, null, false);
        part(sw, box(0.2, 0.046, 0.058, 0.015), mat.gold, [0, 0.04, 0], [0, 0, 0], null, null, null, false);
        part(sw, box(0.088, 0.36, 0.032, 0.012), mat.steel, [0, 0.24, 0]);
        part(sw, cone(0.062, 0.13, 4), mat.steelEdge, [0, 0.472, 0], [0, 0, 0], null, [0.72, 1, 0.28], null, false);
        armR.add(sw);
        const head = pivot(torso, [0, 0.47, 0], [0, 0.46, 0], false);
        part(head, box(0.38, 0.36, 0.36, 0.08), mat.skin, [0, 0.175, 0]);
        part(head, box(0.048, 0.042, 0.035, 0.015), mat.skinWarm, [0, 0.135, 0.184], [0, 0, 0], null, null, null, false);
        part(head, box(0.082, 0.02, 0.018, 0.008), mat.mouthDark, [0, 0.088, 0.176], [0, 0, 0], null, null, null, false);
        addEye(head, -0.086, 0.178, 0.176, mat.eyeBlue, 1, 1);
        addEye(head, 0.086, 0.178, 0.176, mat.eyeBlue, 1, -1);
        part(head, box(0.425, 0.14, 0.415, 0.06), mat.hair, [0, 0.315, -0.01]);
        part(head, box(0.42, 0.24, 0.17, 0.05), mat.hair, [0, 0.2, -0.135]);
        part(head, box(0.18, 0.095, 0.09, 0.032), mat.hairLight, [-0.07, 0.32, 0.175], [0, 0, 0], [0.18, 0, 0.22]);
        part(head, box(0.15, 0.085, 0.085, 0.03), mat.hair, [0.095, 0.32, 0.17], [0, 0, 0], [0.15, 0, -0.2]);
        g.userData.rig = { kind: 'player', body, torso, head, armL, armR, legL, legR };
      } else if (type === 'villager') {
        g.userData.expChildren = true;
        const body = pivot(g, [0, 0.4, 0]);
        const torso = pivot(body, [0, 0, 0], [0, 0.04, 0]);
        part(torso, box(0.42, 0.46, 0.26, 0.06), mat.shirtCream, [0, 0.23, 0]);
        part(torso, box(0.45, 0.41, 0.28, 0.055), mat.robe, [0, 0.21, -0.01]);
        part(torso, box(0.28, 0.44, 0.05, 0.02), mat.apron, [0, 0.19, 0.122], [0, 0, 0.24]);
        part(torso, box(0.465, 0.068, 0.33, 0.022), mat.leather, [0, 0.15, 0], [0, -0.02, 0.16]);
        part(torso, box(0.095, 0.08, 0.04, 0.014), mat.gold, [0, 0.15, 0.166], [0, -0.02, 0.26]);
        part(torso, box(0.14, 0.19, 0.17, 0.038), mat.leatherLight, [-0.26, 0.07, 0.04], [-0.46, 0.04, 0.1], [0, 0, 0.1]);
        const mkLeg = (s) => {
          const l = pivot(body, [s * 0.105, 0, 0], [s * 0.18, -0.2, 0], false);
          part(l, box(0.17, 0.23, 0.19, 0.042), mat.robeDark, [0, -0.115, 0]);
          part(l, box(0.175, 0.13, 0.215, 0.038), mat.leather, [0, -0.295, 0.015]);
          part(l, box(0.18, 0.04, 0.225, 0.015), mat.bootSole, [0, -0.38, 0.018]);
          return l;
        };
        const legL = mkLeg(-1), legR = mkLeg(1);
        const mkArm = (s) => {
          const a = pivot(torso, [s * 0.295, 0.39, 0], [s * 0.42, 0.06, 0], false);
          part(a, sph(0.088, 10, 8), mat.shirtCream, [0, 0, 0]);
          part(a, box(0.155, 0.22, 0.165, 0.042), mat.shirtCream, [s * 0.005, -0.1, 0]);
          part(a, box(0.165, 0.055, 0.175, 0.02), mat.robe, [s * 0.005, -0.22, 0]);
          part(a, box(0.135, 0.125, 0.14, 0.04), mat.skin, [s * 0.005, -0.31, 0]);
          return a;
        };
        const armL = mkArm(-1), armR = mkArm(1);
        const head = pivot(torso, [0, 0.48, 0], [0, 0.44, 0]);
        part(head, box(0.38, 0.37, 0.37, 0.085), mat.skin, [0, 0.18, 0]);
        part(head, box(0.078, 0.095, 0.075, 0.032), mat.skinWarm, [0, 0.135, 0.2], [0, 0, 0], null, null, null, false);
        part(head, box(0.078, 0.02, 0.018, 0.008), mat.mouthDark, [0, 0.072, 0.18], [0, 0, 0], null, null, null, false);
        addEye(head, -0.088, 0.19, 0.18, mat.eyeGreen, 1, 1);
        addEye(head, 0.088, 0.19, 0.18, mat.eyeGreen, 1, -1);
        const hat = pivot(head, [0, 0.34, -0.01], [0, 0.42, 0], false); hat.rotation.x = -0.08;
        part(hat, cyl(0.42, 0.47, 0.044, 20), mat.straw, [0, 0, 0]);
        part(hat, cyl(0.205, 0.265, 0.17, 18), mat.straw, [0, 0.105, 0]);
        part(hat, cyl(0.255, 0.27, 0.048, 18), mat.strawBand, [0, 0.052, 0]);
        g.userData.rig = { kind: 'villager', body, torso, head, armL, armR, legL, legR };
      } else if (type === 'sheep') {
        g.userData.expChildren = true;
        const body = pivot(g, [0, 0.34, 0]);
        const torso = pivot(body, [0, 0, 0], [0, 0.08, 0]);
        part(torso, box(0.56, 0.44, 0.74, 0.16), mat.wool, [0, 0.24, 0]);
        [[0, 0.43, 0.04, 0.24, 0], [0, 0.4, -0.22, 0.21, 1], [-0.23, 0.25, 0.14, 0.2, 1], [0.23, 0.25, 0.14, 0.2, 0], [-0.22, 0.24, -0.16, 0.2, 0], [0.22, 0.24, -0.16, 0.2, 1]].forEach(([x, y, z, r, sh]) => {
          part(torso, sph(r, 10, 8), sh ? mat.woolShade : mat.wool, [x, y, z], [x * 0.4, (y - 0.2) * 0.5, z * 0.4]);
        });
        const tail = pivot(torso, [0, 0.24, -0.45], [0, 0.1, -0.48], false);
        part(tail, sph(0.115, 8, 6), mat.wool, [0, -0.02, -0.05]);
        const mkLeg = (x, z) => {
          const l = pivot(body, [x, 0.02, z], [x * 1.1, -0.2, z * 0.7], false);
          part(l, box(0.13, 0.23, 0.13, 0.04), mat.skinDark, [0, -0.175, 0]);
          part(l, box(0.138, 0.08, 0.145, 0.03), mat.hoof, [0, -0.32, 0.008]);
          return l;
        };
        const legFL = mkLeg(-0.17, 0.23), legFR = mkLeg(0.17, 0.23), legBL = mkLeg(-0.17, -0.23), legBR = mkLeg(0.17, -0.23);
        const head = pivot(torso, [0, 0.3, 0.4], [0, 0.22, 0.48], false);
        part(head, box(0.32, 0.3, 0.35, 0.095), mat.skinDark, [0, -0.01, 0.12]);
        part(head, box(0.19, 0.11, 0.09, 0.042), mat.skinSnout, [0, -0.075, 0.28], [0, 0, 0], null, null, null, false);
        part(head, sph(0.13, 10, 8), mat.wool, [0, 0.145, 0.09]);
        addEye(head, -0.088, 0.015, 0.288, null, 0.92, 0);
        addEye(head, 0.088, 0.015, 0.288, null, 0.92, 0);
        const earL = pivot(head, [-0.155, 0.05, 0.08], [-0.18, 0, 0], false);
        part(earL, box(0.12, 0.15, 0.055, 0.026), mat.skinDark, [-0.05, -0.045, 0], [0, 0, 0], [0, 0.18, 0.45]);
        const earR = pivot(head, [0.155, 0.05, 0.08], [0.18, 0, 0], false);
        part(earR, box(0.12, 0.15, 0.055, 0.026), mat.skinDark, [0.05, -0.045, 0], [0, 0, 0], [0, -0.18, -0.45]);
        g.userData.rig = { kind: 'sheep', body, torso, head, legFL, legFR, legBL, legBR, tail, earL, earR };
      } else if (type === 'pig') {
        g.userData.expChildren = true;
        const body = pivot(g, [0, 0.28, 0]);
        const torso = pivot(body, [0, 0, 0], [0, 0.08, 0]);
        part(torso, box(0.56, 0.44, 0.78, 0.165), mat.pigPink, [0, 0.22, 0]);
        part(torso, box(0.44, 0.12, 0.64, 0.055), mat.pigBelly, [0, 0.045, 0], [0, -0.08, 0]);
        const tail = pivot(torso, [0, 0.26, -0.39], [0, 0.1, -0.45], false);
        part(tail, torus(0.055, 0.022), mat.pigSnout, [0, 0, -0.04], [0, 0, 0], [0, Math.PI * 0.35, 0]);
        const mkLeg = (x, z) => {
          const l = pivot(body, [x, 0.02, z], [x * 1.1, -0.18, z * 0.7], false);
          part(l, box(0.145, 0.21, 0.145, 0.045), mat.pigPink, [0, -0.125, 0]);
          part(l, box(0.15, 0.075, 0.155, 0.03), mat.pigHoof, [0, -0.262, 0.008]);
          return l;
        };
        const legFL = mkLeg(-0.17, 0.24), legFR = mkLeg(0.17, 0.24), legBL = mkLeg(-0.17, -0.24), legBR = mkLeg(0.17, -0.24);
        const head = pivot(torso, [0, 0.25, 0.36], [0, 0.18, 0.48], false);
        part(head, box(0.38, 0.35, 0.38, 0.115), mat.pigPink, [0, 0, 0.14]);
        part(head, box(0.21, 0.135, 0.11, 0.05), mat.pigSnout, [0, -0.055, 0.335]);
        part(head, sph(0.022, 6, 5), mat.mouthDark, [-0.048, -0.055, 0.388], [0, 0, 0], null, [0.85, 1.25, 0.5], null, false);
        part(head, sph(0.022, 6, 5), mat.mouthDark, [0.048, -0.055, 0.388], [0, 0, 0], null, [0.85, 1.25, 0.5], null, false);
        addEye(head, -0.105, 0.042, 0.322, null, 0.92, 0);
        addEye(head, 0.105, 0.042, 0.322, null, 0.92, 0);
        const earL = pivot(head, [-0.145, 0.135, 0.1], [-0.16, 0.12, 0], false);
        part(earL, box(0.115, 0.12, 0.05, 0.025), mat.pigPink, [-0.03, 0.02, 0.02], [0, 0, 0], [0.55, 0.2, 0.5]);
        const earR = pivot(head, [0.145, 0.135, 0.1], [0.16, 0.12, 0], false);
        part(earR, box(0.115, 0.12, 0.05, 0.025), mat.pigPink, [0.03, 0.02, 0.02], [0, 0, 0], [0.55, -0.2, -0.5]);
        g.userData.rig = { kind: 'pig', body, torso, head, legFL, legFR, legBL, legBR, tail, earL, earR };
      } else if (type === 'cow') {
        g.userData.expChildren = true;
        const body = pivot(g, [0, 0.38, 0]);
        const torso = pivot(body, [0, 0, 0], [0, 0.08, 0]);
        part(torso, box(0.58, 0.46, 0.88, 0.14), mat.cowCream, [0, 0.24, 0]);
        part(torso, box(0.06, 0.24, 0.32, 0.028), mat.cowSpot, [0.275, 0.28, 0.08], [0.3, 0.05, 0]);
        part(torso, box(0.06, 0.18, 0.22, 0.028), mat.cowSpot, [-0.275, 0.3, -0.18], [-0.3, 0.05, 0]);
        part(torso, box(0.32, 0.055, 0.28, 0.025), mat.cowSpot, [0.08, 0.455, -0.06], [0, 0.25, 0]);
        part(torso, box(0.24, 0.1, 0.22, 0.045), mat.pigBelly, [0, 0.015, -0.18], [0, -0.18, 0]);
        part(torso, box(0.46, 0.065, 0.08, 0.025), mat.scarf, [0, 0.25, 0.42]);
        part(torso, cone(0.055, 0.09, 6), mat.gold, [0, 0.16, 0.46], [0, -0.1, 0.3]);
        const tail = pivot(torso, [0, 0.36, -0.44], [0, 0.1, -0.48], false);
        part(tail, cyl(0.024, 0.02, 0.26, 7), mat.cowCream, [0, -0.13, -0.02], [0, 0, 0], [0.16, 0, 0]);
        part(tail, sph(0.052, 8, 6), mat.cowSpot, [0, -0.27, -0.045], [0, 0, 0], null, [0.85, 1.3, 0.85]);
        const mkLeg = (x, z, sp) => {
          const l = pivot(body, [x, 0.02, z], [x * 1.1, -0.2, z * 0.7], false);
          part(l, box(0.145, 0.28, 0.145, 0.04), sp ? mat.cowSpot : mat.cowCream, [0, -0.16, 0]);
          part(l, box(0.152, 0.09, 0.158, 0.03), mat.hoof, [0, -0.355, 0.008]);
          return l;
        };
        const legFL = mkLeg(-0.18, 0.29, false), legFR = mkLeg(0.18, 0.29, true), legBL = mkLeg(-0.18, -0.29, true), legBR = mkLeg(0.18, -0.29, false);
        const head = pivot(torso, [0, 0.34, 0.42], [0, 0.22, 0.5], false);
        part(head, box(0.36, 0.34, 0.39, 0.095), mat.cowCream, [0, 0.02, 0.15]);
        part(head, box(0.16, 0.18, 0.04, 0.018), mat.cowSpot, [-0.09, 0.06, 0.335], [0, 0, 0], null, null, null, false);
        part(head, box(0.3, 0.155, 0.15, 0.065), mat.cowMuzzle, [0, -0.075, 0.33]);
        part(head, sph(0.024, 6, 5), mat.mouthDark, [-0.068, -0.068, 0.402], [0, 0, 0], null, [0.9, 1.2, 0.5], null, false);
        part(head, sph(0.024, 6, 5), mat.mouthDark, [0.068, -0.068, 0.402], [0, 0, 0], null, [0.9, 1.2, 0.5], null, false);
        addEye(head, -0.095, 0.055, 0.348, null, 0.9, 0);
        addEye(head, 0.095, 0.055, 0.348, null, 0.9, 0);
        part(head, cone(0.038, 0.15, 8), mat.horn, [-0.155, 0.21, 0.11], [-0.1, 0.15, 0], [0.18, 0, 0.52]);
        part(head, cone(0.038, 0.15, 8), mat.horn, [0.155, 0.21, 0.11], [0.1, 0.15, 0], [0.18, 0, -0.52]);
        const earL = pivot(head, [-0.185, 0.08, 0.09], [-0.16, 0, 0], false);
        part(earL, box(0.14, 0.1, 0.05, 0.022), mat.cowSpot, [-0.055, -0.02, 0], [0, 0, 0], [0, 0.15, 0.35]);
        const earR = pivot(head, [0.185, 0.08, 0.09], [0.16, 0, 0], false);
        part(earR, box(0.14, 0.1, 0.05, 0.022), mat.cowCream, [0.055, -0.02, 0], [0, 0, 0], [0, -0.15, -0.35]);
        g.userData.rig = { kind: 'cow', body, torso, head, legFL, legFR, legBL, legBR, tail, earL, earR };
      } else if (type === 'zombie') {
        g.userData.expChildren = true;
        const body = pivot(g, [0, 0.46, 0]);
        const torso = pivot(body, [0, 0, 0], [0, 0.05, 0]);
        part(torso, box(0.42, 0.44, 0.24, 0.05), mat.tunicZombie, [0, 0.22, 0]);
        part(torso, box(0.16, 0.14, 0.035, 0.012), mat.tunicTear, [-0.1, 0.18, 0.112], [0, 0, 0.18], [0, 0, 0.18], null, null, false);
        part(torso, box(0.435, 0.065, 0.258, 0.02), mat.rope, [0, 0.055, 0], [0, -0.04, 0.16]);
        const mkLeg = (s) => {
          const l = pivot(body, [s * 0.105, 0, 0], [s * 0.2, -0.22, 0], false);
          part(l, box(0.162, 0.3, 0.18, 0.04), mat.pantsDark, [0, -0.15, 0]);
          part(l, box(0.172, 0.16, 0.21, 0.035), mat.bootSole, [0, -0.38, 0.015]);
          return l;
        };
        const legL = mkLeg(-1), legR = mkLeg(1);
        const mkArm = (s) => {
          const a = pivot(torso, [s * 0.285, 0.39, 0], [s * 0.44, 0.08, 0.2], false);
          part(a, sph(0.085, 10, 8), mat.tunicZombie, [0, 0, 0]);
          part(a, box(0.155, 0.16, 0.17, 0.04), mat.tunicZombie, [s * 0.005, -0.075, 0]);
          part(a, box(0.138, 0.28, 0.145, 0.036), mat.zombieSkin, [s * 0.005, -0.29, 0]);
          return a;
        };
        const armL = mkArm(-1), armR = mkArm(1);
        const head = pivot(torso, [0, 0.47, 0], [0, 0.46, 0], false);
        part(head, box(0.38, 0.36, 0.36, 0.075), mat.zombieSkin, [0, 0.175, 0]);
        part(head, box(0.105, 0.082, 0.03, 0.018), mat.socketDark, [-0.088, 0.18, 0.176], [0, 0, 0], null, null, null, false);
        part(head, box(0.105, 0.082, 0.03, 0.018), mat.socketDark, [0.088, 0.18, 0.176], [0, 0, 0], null, null, null, false);
        part(head, sph(0.025, 8, 6), mat.eyeAmber, [-0.086, 0.182, 0.192], [0, 0, 0], null, null, null, false);
        part(head, sph(0.025, 8, 6), mat.eyeAmber, [0.086, 0.182, 0.192], [0, 0, 0], null, null, null, false);
        part(head, box(0.14, 0.048, 0.024, 0.012), mat.socketDark, [0.005, 0.088, 0.176], [0, 0, 0], [0, 0, 0.06], null, null, false);
        part(head, box(0.405, 0.085, 0.385, 0.045), mat.hairZombie, [0, 0.332, -0.015]);
        part(head, box(0.14, 0.07, 0.1, 0.026), mat.hairZombie, [-0.1, 0.36, 0.1], [0, 0, 0], [0.2, 0, 0.25]);
        part(head, box(0.12, 0.06, 0.085, 0.024), mat.hairZombie, [0.09, 0.34, 0.15], [0, 0, 0], [0.16, 0, -0.22]);
        g.userData.rig = { kind: 'zombie', body, torso, head, armL, armR, legL, legR };
      } else if (type === 'skeleton') {
        g.userData.expChildren = true;
        const body = pivot(g, [0, 0.48, 0]);
        const torso = pivot(body, [0, 0, 0], [0, 0.05, 0]);
        part(torso, box(0.32, 0.1, 0.18, 0.04), mat.bone, [0, 0.04, 0]);
        part(torso, cyl(0.042, 0.045, 0.42, 8), mat.boneShade, [0, 0.26, -0.02]);
        part(torso, box(0.44, 0.07, 0.11, 0.03), mat.bone, [0, 0.43, 0]);
        part(torso, box(0.24, 0.24, 0.12, 0.04), mat.socketDark, [0, 0.27, 0.005], [0, 0, 0], null, null, null, false);
        [0.18, 0.27, 0.355].forEach((ry) => part(torso, box(ry === 0.18 ? 0.29 : 0.34, 0.048, 0.195, 0.022), mat.bone, [0, ry, 0.015], [0, (ry - 0.27) * 0.4, 0.18]));
        const q = pivot(torso, [0.06, 0.28, -0.17], [0.14, 0.1, -0.42], false); q.rotation.set(0.12, 0, -0.35);
        part(q, cyl(0.075, 0.056, 0.38, 10), mat.leather, [0, 0, 0]);
        part(q, box(0.036, 0.055, 0.012, 0.004), mat.feather, [-0.02, 0.27, 0], [0, 0, 0], null, null, null, false);
        part(q, box(0.036, 0.055, 0.012, 0.004), mat.feather, [0.02, 0.27, 0], [0, 0, 0], null, null, null, false);
        const mkLeg = (s) => {
          const l = pivot(body, [s * 0.095, 0, 0], [s * 0.2, -0.22, 0], false);
          part(l, cyl(0.04, 0.034, 0.42, 8), mat.bone, [0, -0.22, 0]);
          part(l, box(0.11, 0.055, 0.175, 0.022), mat.bone, [0, -0.452, 0.03]);
          return l;
        };
        const legL = mkLeg(-1), legR = mkLeg(1);
        const mkArm = (s) => {
          const a = pivot(torso, [s * 0.255, 0.42, 0], [s * 0.42, 0.08, 0], false);
          part(a, sph(0.058, 8, 6), mat.boneShade, [0, 0, 0]);
          part(a, cyl(0.034, 0.028, 0.38, 8), mat.bone, [s * 0.01, -0.2, 0]);
          part(a, box(0.08, 0.075, 0.08, 0.025), mat.bone, [s * 0.01, -0.4, 0]);
          return a;
        };
        const armL = mkArm(-1), armR = mkArm(1);
        const bow = new THREE.Group(); bow.position.set(-0.02, -0.39, 0.04); bow.rotation.set(Math.PI * 0.5, 0, 0);
        part(bow, cyl(0.024, 0.024, 0.2, 7), mat.leather, [0, 0, 0], [0, 0, 0], null, null, null, false);
        part(bow, cyl(0.022, 0.016, 0.28, 7), mat.bowWood, [0, 0.2, -0.07], [0, 0, 0], [-0.52, 0, 0]);
        part(bow, cyl(0.016, 0.022, 0.28, 7), mat.bowWood, [0, -0.2, -0.07], [0, 0, 0], [0.52, 0, 0]);
        part(bow, cyl(0.006, 0.006, 0.62, 5), mat.bowString, [0, 0, -0.14], [0, 0, 0], null, null, null, false);
        armL.add(bow);
        const head = pivot(torso, [0, 0.49, 0], [0, 0.46, 0], false);
        part(head, box(0.37, 0.31, 0.36, 0.09), mat.bone, [0, 0.21, 0]);
        part(head, box(0.26, 0.12, 0.23, 0.042), mat.boneShade, [0, 0.06, 0.04]);
        part(head, box(0.11, 0.095, 0.036, 0.022), mat.socketDark, [-0.088, 0.2, 0.172], [0, 0, 0], null, null, null, false);
        part(head, box(0.11, 0.095, 0.036, 0.022), mat.socketDark, [0.088, 0.2, 0.172], [0, 0, 0], null, null, null, false);
        part(head, sph(0.018, 6, 5), mat.eyeIce, [-0.086, 0.202, 0.19], [0, 0, 0], null, null, null, false);
        part(head, sph(0.018, 6, 5), mat.eyeIce, [0.086, 0.202, 0.19], [0, 0, 0], null, null, null, false);
        g.userData.rig = { kind: 'skeleton', body, torso, head, armL, armR, legL, legR };
      } else if (type === 'slime') {
        g.userData.expChildren = true;
        const body = pivot(g, [0, 0, 0]);
        const core = part(body, box(0.42, 0.36, 0.42, 0.11), mat.slimeIn, [0, 0.33, 0], [0, -0.1, 0], null, null, null, false);
        core.renderOrder = 1;
        [[-0.2, 0.5, -0.14, 0.055], [0.22, 0.46, 0.12, 0.048], [-0.18, 0.2, 0.18, 0.042], [0.16, 0.22, -0.2, 0.052]].forEach(([x, y, z, r]) => {
          const b = part(body, sph(r, 8, 6), mat.slimeBubble, [x, y, z], [x, y * 0.4, z], null, null, null, false);
          b.renderOrder = 2;
        });
        const outer = part(body, box(0.76, 0.7, 0.76, 0.175), mat.slimeOut, [0, 0.35, 0], [0, 0.3, 0], null, null, null, false);
        outer.renderOrder = 3;
        [-0.155, 0.155].forEach((sx) => {
          const em = part(body, sph(0.068, 10, 8), mat.eye, [sx, 0.42, 0.335], [sx * 0.8, 0.24, 0.5], null, [0.95, 1.05, 0.58], null, false);
          em.renderOrder = 4;
          const ec = part(body, sph(0.022, 6, 5), mat.eyeCatch, [sx - 0.018, 0.442, 0.372], [sx * 0.8, 0.26, 0.54], null, [1, 1, 0.5], null, false);
          ec.renderOrder = 5;
        });
        const mouth = part(body, box(0.11, 0.052, 0.04, 0.022), mat.eye, [0, 0.265, 0.34], [0, 0.1, 0.48], null, null, null, false);
        mouth.renderOrder = 4;
        g.userData.rig = { kind: 'slime', body };
      } else if (type === 'pickaxe' || type === 'axe' || type === 'sword' || type === 'shovel') {
        g.userData.float = true;
        g.userData.expChildren = true;
        const tm = tierMats(currentTier);
        const tilt = pivot(g, [0, 0.68, 0]);
        if (type === 'pickaxe') {
          tilt.rotation.z = -0.34;
          part(tilt, cyl(0.046, 0.056, 1.06, 10), mat.handle, [0, -0.04, 0], [0, -0.26, 0]);
          part(tilt, cyl(0.068, 0.068, 0.28, 10), mat.leather, [0, -0.36, 0], [0, -0.44, 0]);
          part(tilt, cyl(0.066, 0.06, 0.07, 10), tm.bind, [0, -0.53, 0], [0, -0.56, 0]);
          part(tilt, box(0.19, 0.17, 0.17, 0.035), tm.bind, [0, 0.37, 0], [0, 0.18, 0]);
          part(tilt, box(0.36, 0.16, 0.11, 0.036), tm.blade, [0, 0.42, 0], [0, 0.42, 0]);
          part(tilt, box(0.32, 0.044, 0.12, 0.015), tm.edge, [0, 0.475, 0], [0, 0.52, 0], null, null, null, false);
          [-1, 1].forEach((s) => {
            part(tilt, box(0.26, 0.13, 0.092, 0.03), tm.blade, [s * 0.25, 0.368, 0], [s * 0.36, 0.42, 0], [0, 0, -s * 0.34]);
            part(tilt, cone(0.076, 0.26, 4), tm.edge, [s * 0.43, 0.235, 0], [s * 0.65, 0.32, 0], [0, 0, -s * 2.25], [0.84, 1, 0.42]);
          });
        } else if (type === 'axe') {
          tilt.position.set(-0.04, 0.66, 0); tilt.rotation.z = -0.28;
          part(tilt, cyl(0.048, 0.058, 1.06, 10), mat.handle, [0, -0.04, 0], [0, -0.26, 0]);
          part(tilt, cyl(0.07, 0.07, 0.26, 10), mat.leather, [0, -0.36, 0], [0, -0.44, 0]);
          part(tilt, box(0.18, 0.2, 0.17, 0.034), tm.bind, [0, 0.35, 0], [0, 0.18, 0]);
          part(tilt, box(0.14, 0.17, 0.125, 0.028), tm.blade, [-0.14, 0.36, 0], [-0.36, 0.26, 0]);
          part(tilt, box(0.28, 0.26, 0.088, 0.032), tm.blade, [0.19, 0.32, 0], [0.38, 0.22, 0]);
          part(tilt, box(0.18, 0.18, 0.072, 0.026), tm.blade, [0.27, 0.43, 0], [0.54, 0.38, 0], [0, 0, 0.36]);
          part(tilt, box(0.19, 0.22, 0.072, 0.026), tm.blade, [0.28, 0.18, 0], [0.56, 0.08, 0], [0, 0, -0.34]);
          part(tilt, box(0.075, 0.42, 0.054, 0.022), tm.edge, [0.36, 0.3, 0], [0.72, 0.22, 0]);
        } else if (type === 'sword') {
          tilt.position.set(0.02, 0.68, 0); tilt.rotation.z = -0.5;
          part(tilt, sph(0.082, 8, 6), tm.bind, [0, -0.54, 0], [0, -0.56, 0]);
          part(tilt, cyl(0.046, 0.052, 0.3, 10), mat.leather, [0, -0.36, 0], [0, -0.36, 0]);
          part(tilt, box(0.24, 0.11, 0.145, 0.032), tm.bind, [0, -0.18, 0], [0, -0.06, 0.24]);
          part(tilt, box(0.18, 0.085, 0.115, 0.026), tm.bind, [-0.18, -0.145, 0], [-0.36, -0.02, 0.24], [0, 0, -0.38]);
          part(tilt, box(0.18, 0.085, 0.115, 0.026), tm.bind, [0.18, -0.145, 0], [0.36, -0.02, 0.24], [0, 0, 0.38]);
          part(tilt, box(0.175, 0.72, 0.058, 0.02), tm.blade, [0, 0.22, 0], [0, 0.36, 0]);
          part(tilt, box(0.058, 0.68, 0.072, 0.014), tm.edge, [0, 0.21, 0], [0, 0.46, 0.16], null, null, null, false);
          part(tilt, cone(0.122, 0.27, 4), tm.edge, [0, 0.705, 0], [0, 0.78, 0], [0, 0, 0], [0.72, 1, 0.26]);
        } else {
          tilt.position.set(-0.02, 0.72, 0); tilt.rotation.z = -0.26;
          part(tilt, cyl(0.044, 0.048, 0.88, 10), mat.handle, [0, -0.08, 0], [0, -0.24, 0]);
          part(tilt, box(0.24, 0.075, 0.075, 0.03), mat.leather, [0, -0.52, 0], [0, -0.5, 0]);
          part(tilt, cyl(0.078, 0.06, 0.18, 10), tm.bind, [0, 0.34, 0], [0, 0.2, 0]);
          part(tilt, box(0.32, 0.18, 0.068, 0.028), tm.blade, [0, 0.47, 0], [0, 0.42, 0]);
          part(tilt, box(0.29, 0.18, 0.058, 0.032), tm.blade, [0, 0.6, 0], [0, 0.56, 0]);
          part(tilt, cyl(0.142, 0.142, 0.05, 14), tm.edge, [0, 0.66, 0], [0, 0.72, 0], [Math.PI / 2, 0, 0], [0.96, 1, 0.62]);
        }
      } else if (type === 'torch') {
        part(g, box(0.16, 0.72, 0.16, 0.03), mat.handle, [0, 0.38, 0], [0, -0.24, 0]);
        part(g, box(0.19, 0.1, 0.19, 0.02), mat.iron, [0, 0.7, 0], [0, 0.12, 0]);
        part(g, box(0.19, 0.16, 0.19, 0.035), mat.charcoal, [0, 0.81, 0], [0, 0.32, 0]);
        part(g, cone(0.15, 0.34, 8), mat.ember, [0, 1.02, 0], [0, 0.65, 0], null, null, 'flame', false);
        part(g, cone(0.09, 0.22, 8), mat.flameIn, [0, 0.99, 0], [0, 0.78, 0], null, null, 'flame', false);
      } else if (type === 'apple') {
        g.userData.float = true;
        part(g, sph(0.36, 14, 12), mat.apple, [0, 0.44, 0], [0, 0, 0], null, [1.06, 0.94, 1.04]);
        part(g, cyl(0.028, 0.036, 0.2, 8), mat.handle, [0.02, 0.8, 0], [0.04, 0.44, 0], [0, 0, -0.24]);
        part(g, sph(0.13, 10, 8), mat.leaf, [0.16, 0.82, 0.04], [0.36, 0.56, 0.1], [0.2, 0.3, -0.45], [1.25, 0.24, 0.65]);
      } else if (type === 'potion') {
        g.userData.float = true;
        part(g, sph(0.28, 12, 10), mat.potion, [0, 0.38, 0], [0, -0.05, 0], null, [1, 0.88, 1], null, false);
        part(g, sph(0.35, 14, 12), mat.glass, [0, 0.42, 0], [0, 0.08, 0], null, null, null, false);
        part(g, cyl(0.14, 0.16, 0.22, 12), mat.glass, [0, 0.78, 0], [0, 0.38, 0], null, null, null, false);
        part(g, cyl(0.17, 0.17, 0.07, 12), mat.bronze, [0, 0.72, 0], [0, 0.3, 0]);
        part(g, cyl(0.11, 0.13, 0.16, 10), mat.cork, [0, 0.94, 0], [0, 0.68, 0]);
      } else if (type === 'compass') {
        g.userData.float = true;
        part(g, cyl(0.38, 0.38, 0.12, 20), mat.gold, [0, 0.52, 0], [0, -0.1, -0.25], [0.95, 0, 0]);
        part(g, cyl(0.31, 0.31, 0.13, 18), mat.ivory, [0, 0.53, 0.01], [0, 0.05, 0.05], [0.95, 0, 0]);
        part(g, box(0.06, 0.04, 0.44, 0.015), mat.needle, [0, 0.58, 0.05], [0, 0.22, 0.32], [0.95, 0.4, 0], null, 'needle', false);
        part(g, torus(0.11, 0.028), mat.gold, [0, 0.82, -0.26], [0, 0.52, -0.45], [0.95, 0, 0]);
      } else if (type === 'bread') {
        g.userData.float = true;
        part(g, box(0.76, 0.34, 0.42, 0.15), mat.bread, [0, 0.36, 0], [0, 0, 0], [0, 0.18, 0]);
        [-0.18, 0, 0.18].forEach((sx) => {
          part(g, box(0.08, 0.04, 0.26, 0.018), mat.breadScore, [sx, 0.525, 0], [sx * 0.4, 0.38, 0], [0, 0.62, 0]);
        });
      }

      if (cat === 'block') {
        mount.position.set(0, 0.6, 0);
        mount.scale.setScalar(1.2);
      } else {
        mount.position.set(0, 0.02, 0);
        mount.scale.setScalar(cat === 'npc' ? 1.08 : 1.18);
      }

      warmLight.intensity = (type === 'torch' || type === 'furnace' || type === 'pumpkin') ? 3.2 : 0;
      currentGroup = g;
      mount.add(g);
      applyExplode(Number(explodeInput.value));
      document.getElementById('block-title').textContent = 'TerraBlock 1.0 — ' + displayName(type);
      document.querySelectorAll('#item-strip button').forEach((b) => b.classList.toggle('active', b.dataset.id === type));
    }

    const explodeInput = document.getElementById('explode');
    function explodeNode(node, val) {
      for (const ch of node.children) {
        if (ch.userData.base && ch.userData.exp) {
          ch.position.copy(ch.userData.base).addScaledVector(ch.userData.exp, val);
        }
        if (ch.isGroup && ch.userData.expChildren) explodeNode(ch, val);
      }
    }
    function applyExplode(val) {
      if (!currentGroup) return;
      explodeNode(currentGroup, val);
    }
    explodeInput.addEventListener('input', () => applyExplode(Number(explodeInput.value)));

    const stripEl = document.getElementById('item-strip');
    const animBar = document.getElementById('anim-bar');
    const tierBar = document.getElementById('tier-bar');

    function syncSubbars() {
      animBar.classList.toggle('show', currentCat === 'npc');
      tierBar.classList.toggle('show', currentCat === 'tool');
      animBar.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.anim === currentAnim));
      tierBar.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.tier === currentTier));
    }

    function renderCategory(cat, pickId) {
      currentCat = cat;
      document.querySelectorAll('#cat-tabs button').forEach((b) => b.classList.toggle('active', b.dataset.cat === cat));
      syncSubbars();
      stripEl.innerHTML = '';
      for (const [id] of CATALOG[cat]) {
        const btn = document.createElement('button');
        btn.textContent = displayName(id);
        btn.dataset.id = id;
        btn.addEventListener('click', () => buildAsset(id));
        stripEl.appendChild(btn);
      }
      buildAsset(pickId || CATALOG[cat][0][0]);
    }

    document.querySelectorAll('#cat-tabs button').forEach((b) => {
      b.addEventListener('click', () => renderCategory(b.dataset.cat));
    });
    animBar.querySelectorAll('button').forEach((b) => {
      b.addEventListener('click', () => { currentAnim = b.dataset.anim; syncSubbars(); });
    });
    tierBar.querySelectorAll('button').forEach((b) => {
      b.addEventListener('click', () => {
        currentTier = b.dataset.tier;
        syncSubbars();
        stripEl.querySelectorAll('button').forEach((sb) => { sb.textContent = displayName(sb.dataset.id); });
        if (currentCat === 'tool') buildAsset(currentId);
      });
    });

    function animateRig(rig, t, exp) {
      const { kind, body, torso, head, armL, armR, legL, legR, legFL, legFR, legBL, legBR, tail, earL, earR } = rig;
      const all = [body, torso, head, armL, armR, legL, legR, legFL, legFR, legBL, legBR, tail, earL, earR];
      if (exp) { all.forEach((p) => { if (p) { p.rotation.set(0, 0, 0); p.scale.set(1, 1, 1); } }); return; }
      const st = currentAnim;
      const bb = body.userData.base;
      if (kind === 'slime') {
        const sp = st === 'action' ? 4.8 : st === 'walk' ? 4.2 : 2.5;
        const raw = Math.abs(Math.sin(t * sp));
        body.position.set(bb.x, bb.y + Math.pow(raw, 0.85) * (st === 'action' ? 0.42 : st === 'walk' ? 0.24 : 0.09), bb.z);
        const sy = 1 + (raw - 0.35) * (st === 'action' ? 0.28 : st === 'walk' ? 0.18 : 0.08);
        const sx = 1 / Math.sqrt(Math.max(0.65, sy));
        body.scale.set(sx, sy, sx);
        body.rotation.y = st === 'action' ? Math.sin(t * 2.4) * 0.45 : Math.sin(t * 1.1) * 0.08;
        return;
      }
      if (kind === 'sheep' || kind === 'pig' || kind === 'cow') {
        const wf = kind === 'cow' ? 4.6 : 5.8;
        const sw = Math.sin(t * wf) * (st === 'walk' ? 0.62 : st === 'action' ? 0.32 : 0);
        const bob = st === 'walk' ? Math.abs(Math.cos(t * wf)) * 0.045 : st === 'action' ? Math.max(0, Math.sin(t * 5.2)) * 0.16 : Math.sin(t * 2.2) * 0.012;
        body.position.set(bb.x, bb.y + bob, bb.z);
        body.rotation.set(st === 'action' ? -Math.sin(t * 5.2) * 0.2 : 0, 0, st === 'walk' ? Math.sin(t * wf) * 0.04 : 0);
        if (legFL) legFL.rotation.x = st === 'action' ? -0.45 * Math.max(0, Math.sin(t * 5.2)) : sw;
        if (legBR) legBR.rotation.x = sw * 0.9;
        if (legFR) legFR.rotation.x = st === 'action' ? -0.45 * Math.max(0, Math.sin(t * 5.2)) : -sw;
        if (legBL) legBL.rotation.x = -sw * 0.9;
        if (head) { head.rotation.y = Math.sin(t * 1.4) * 0.24; head.rotation.x = st === 'action' ? 0.22 + Math.sin(t * 6.5) * 0.18 : 0.06 + Math.sin(t * 2.2) * 0.08; }
        if (tail) tail.rotation.y = Math.sin(t * (st === 'action' ? 12 : 5.5)) * (st === 'action' ? 0.55 : 0.28);
        if (earL) earL.rotation.z = Math.sin(t * 4.2) * 0.09;
        if (earR) earR.rotation.z = -Math.sin(t * 4.2 + 0.4) * 0.09;
        return;
      }
      const f = kind === 'zombie' ? 3.8 : 5.4, br = Math.sin(t * 2.3), sw = Math.sin(t * f);
      body.position.set(bb.x, bb.y + (st === 'walk' ? Math.abs(Math.cos(t * f)) * 0.05 : st === 'action' ? Math.sin(t * 6.2) * 0.03 : br * 0.012), bb.z);
      if (kind === 'player') {
        if (st === 'idle') { torso.rotation.set(0.02 + br * 0.02, Math.sin(t * 0.9) * 0.05, 0); head.rotation.set(br * 0.03, Math.sin(t * 1.25) * 0.24, 0); armL.rotation.set(-0.06 + br * 0.04, 0, 0.1); armR.rotation.set(-0.18 - br * 0.04, 0, -0.12); legL.rotation.set(0, 0, 0); legR.rotation.set(0, 0, 0); }
        else if (st === 'walk') { torso.rotation.set(0.12, sw * 0.1, sw * 0.03); head.rotation.set(-0.08, -sw * 0.08, 0); armL.rotation.set(-sw * 0.72, 0, 0.08); armR.rotation.set(sw * 0.65 - 0.18, 0, -0.1); legL.rotation.set(sw * 0.68, 0, 0); legR.rotation.set(-sw * 0.68, 0, 0); }
        else { const sl = Math.sin(t * 6.4); torso.rotation.set(0.22, -0.25 + sl * 0.35, 0); head.rotation.set(-0.12, 0.2 - sl * 0.2, 0); armR.rotation.set(-1.35 + sl * 1.05, -0.2, -0.28 - sl * 0.22); armL.rotation.set(0.35 - sl * 0.3, 0, 0.38); legL.rotation.set(-0.34, 0, 0); legR.rotation.set(0.32, 0, 0); }
      } else if (kind === 'villager') {
        if (st === 'idle') { torso.rotation.set(br * 0.02, 0, 0); head.rotation.set(br * 0.04, Math.sin(t * 1.15) * 0.28, 0); armL.rotation.set(-0.22, 0, 0.1); armR.rotation.set(-0.22, 0, -0.1); legL.rotation.set(0, 0, 0); legR.rotation.set(0, 0, 0); }
        else if (st === 'walk') { torso.rotation.set(0.08, sw * 0.08, sw * 0.035); head.rotation.set(-0.04, -sw * 0.06, 0); armL.rotation.set(-sw * 0.56, 0, 0.1); armR.rotation.set(sw * 0.56, 0, -0.1); legL.rotation.set(sw * 0.58, 0, 0); legR.rotation.set(-sw * 0.58, 0, 0); }
        else { torso.rotation.set(-0.06, 0.1, -0.05); head.rotation.set(-0.08, 0.15, 0.08); armR.rotation.set(-2.35, 0, -0.35 + Math.sin(t * 9.5) * 0.28); armL.rotation.set(-0.18, 0, 0.22); legL.rotation.set(-0.1, 0, 0); legR.rotation.set(0.1, 0, 0); }
      } else if (kind === 'zombie') {
        if (st === 'idle') { torso.rotation.set(0.12 + br * 0.03, 0, 0); head.rotation.set(-0.06, Math.sin(t) * 0.18, 0.12); armL.rotation.set(-1.12 + br * 0.08, 0.08, 0.2); armR.rotation.set(-1.05 - br * 0.08, -0.08, -0.2); legL.rotation.set(0, 0, 0); legR.rotation.set(0, 0, 0); }
        else if (st === 'walk') { torso.rotation.set(0.22, sw * 0.14, sw * 0.1); head.rotation.set(-0.12, -sw * 0.12, 0.14); armL.rotation.set(-1.26 - sw * 0.18, 0, 0.1); armR.rotation.set(-1.26 + sw * 0.18, 0, -0.1); legL.rotation.set(sw * 0.62, 0, 0); legR.rotation.set(-sw * 0.62, 0, 0); }
        else { const lu = Math.sin(t * 5.8); torso.rotation.set(0.34 + lu * 0.14, 0, 0); head.rotation.set(-0.2, 0, 0.08); armL.rotation.set(-1.75 + lu * 0.65, 0.18, 0.24); armR.rotation.set(-1.75 + lu * 0.65, -0.18, -0.24); legL.rotation.set(-0.32, 0, 0); legR.rotation.set(0.28, 0, 0); }
      } else {
        if (st === 'idle') { torso.rotation.set(0.02 + br * 0.02, 0, 0); head.rotation.set(br * 0.03, Math.sin(t * 1.4) * 0.3, 0); armL.rotation.set(-0.42, 0, 0.1); armR.rotation.set(-0.1, 0, -0.08); legL.rotation.set(0, 0, 0); legR.rotation.set(0, 0, 0); }
        else if (st === 'walk') { torso.rotation.set(0.08, sw * 0.1, 0); head.rotation.set(-0.04, -sw * 0.08, 0); armL.rotation.set(-0.62 - sw * 0.25, 0, 0.08); armR.rotation.set(sw * 0.62, 0, -0.08); legL.rotation.set(sw * 0.66, 0, 0); legR.rotation.set(-sw * 0.66, 0, 0); }
        else { torso.rotation.set(0.06, -0.35, 0); head.rotation.set(-0.04, 0.35, 0); armL.rotation.set(-1.42, 0.28, 0.08); armR.rotation.set(-1.38, -0.58, -0.18); legL.rotation.set(-0.28, 0, 0); legR.rotation.set(0.28, 0, 0); }
      }
    }

    renderCategory('${safeCategory}', '${safeAsset}');

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    const clock = new THREE.Clock();
    renderer.setAnimationLoop(() => {
      const t = clock.getElapsedTime();
      const exp = Number(explodeInput.value) >= 0.04;
      if (currentGroup) {
        if (currentGroup.userData.float) {
          currentGroup.position.y = Math.sin(t * 2.2) * 0.05;
          currentGroup.rotation.y = Math.sin(t * 1.1) * 0.25;
        }
        if (currentGroup.userData.rig) {
          animateRig(currentGroup.userData.rig, t, exp);
        } else if (!exp) {
          for (const ch of currentGroup.children) {
            if (ch.userData.role === 'flame') {
              ch.scale.set(0.95 + Math.sin(t * 10) * 0.08, 0.9 + Math.sin(t * 12) * 0.14, 0.95 + Math.cos(t * 9) * 0.08);
            } else if (ch.userData.role === 'needle') {
              ch.rotation.y = Math.sin(t * 2.4) * 0.9;
            }
          }
        }
      }
      controls.update();
      renderer.render(scene, camera);
    });
  </script>
</body>
</html>
`;
}

export function downloadStandaloneHtml(
  initialAsset: AssetId = 'grass',
  initialTier: ToolTier = 'diamond',
): void {
  const html = generateStandaloneHtml(initialAsset, initialTier);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'terrablock-demo.html';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
