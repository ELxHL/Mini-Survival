import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  ArrowLeft,
  Compass,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  GEO_ARENA_H,
  GEO_ARENA_W,
  GEO_PALETTES,
  GEO_TOWER_BASE_RADIUS,
  GEO_TOWER_POS,
  GEO_TRACK_POINTS,
  createGeoArcherState,
  evalBowStringVibration,
  getGeoTowerRange,
  setGeoLevel,
  spawnEnemyAtProgress,
  stepGeoArcher,
  triggerGeoBuildAnim,
  triggerGeoWave,
  type GeoArcherState,
  type GeoEnemy,
  type GeoThemeMode,
  type GeoThemePalette,
} from '../game/geoArcherEngine';
import { getArcherSpreadAngles } from '../game/roadMotion';
import { getTowerStatsAtLevel } from '../game/towerData';
import { playGeoBowSound, playHudClickSound } from '../hud/soundFx';

interface GeoArcherShowcaseProps {
  onOpenLegacyMap: () => void;
}

interface HudReadout {
  fired: number;
  kills: number;
  phase: 'idle' | 'lock' | 'draw' | 'release';
}

const PHASE_LABEL: Record<HudReadout['phase'], string> = {
  idle: 'Quét mục tiêu',
  lock: 'Đang khóa',
  draw: 'Kéo dây cung',
  release: 'Bắn tên',
};

/** Helper: draw a rounded regular polygon centered at (0, 0). */
function traceRoundedPolygon(
  ctx: CanvasRenderingContext2D,
  sides: number,
  radius: number,
  cornerRadius: number,
  rotation = 0,
): void {
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < sides; i++) {
    const a = rotation + (i * Math.PI * 2) / sides;
    pts.push({ x: Math.cos(a) * radius, y: Math.sin(a) * radius });
  }
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const prev = pts[(i - 1 + sides) % sides];
    const curr = pts[i];
    const next = pts[(i + 1) % sides];
    const v1x = prev.x - curr.x;
    const v1y = prev.y - curr.y;
    const l1 = Math.hypot(v1x, v1y) || 1;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const l2 = Math.hypot(v2x, v2y) || 1;
    const cr = Math.min(cornerRadius, l1 * 0.42, l2 * 0.42);
    const sx = curr.x + (v1x / l1) * cr;
    const sy = curr.y + (v1y / l1) * cr;
    const ex = curr.x + (v2x / l2) * cr;
    const ey = curr.y + (v2y / l2) * cr;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
    ctx.quadraticCurveTo(curr.x, curr.y, ex, ey);
  }
  ctx.closePath();
}

/** Trace a smooth rounded polyline path using quadratic vertex corners (Mini Metro style). */
function traceSmoothTrack(
  ctx: CanvasRenderingContext2D,
  points: readonly { x: number; y: number }[],
  cornerRadius = 38,
): void {
  if (points.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const next = points[i + 1];
    const v1x = prev.x - curr.x;
    const v1y = prev.y - curr.y;
    const l1 = Math.hypot(v1x, v1y) || 1;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const l2 = Math.hypot(v2x, v2y) || 1;
    const cr = Math.min(cornerRadius, l1 * 0.48, l2 * 0.48);
    ctx.lineTo(curr.x + (v1x / l1) * cr, curr.y + (v1y / l1) * cr);
    ctx.quadraticCurveTo(curr.x, curr.y, curr.x + (v2x / l2) * cr, curr.y + (v2y / l2) * cr);
  }
  const last = points[points.length - 1];
  ctx.lineTo(last.x, last.y);
}

function drawGeometricEnemy(
  ctx: CanvasRenderingContext2D,
  enemy: GeoEnemy,
  pal: GeoThemePalette,
  elapsed: number,
  isLocked: boolean,
): void {
  const baseColor = pal.enemyColors[enemy.colorKey];
  const bounce = 1 + enemy.scalePunch * 0.22;
  const squashX = 1 + enemy.scalePunch * 0.16;
  const squashY = 1 - enemy.scalePunch * 0.12;

  ctx.save();
  ctx.translate(enemy.x, enemy.y);

  // Soft elevation shadow
  ctx.save();
  ctx.translate(0, 6);
  ctx.fillStyle = pal.shadow;
  ctx.beginPath();
  ctx.ellipse(0, 0, enemy.radius * 0.92, enemy.radius * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Crisp rotating target-lock brackets around locked enemy
  if (isLocked) {
    ctx.save();
    ctx.rotate(elapsed * 1.45);
    const rr = enemy.radius + 9 + Math.sin(elapsed * 8) * 1.5;
    ctx.strokeStyle = pal.lockReticle;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const a0 = i * (Math.PI / 2) + 0.24;
      const a1 = (i + 1) * (Math.PI / 2) - 0.24;
      ctx.beginPath();
      ctx.arc(0, 0, rr, a0, a1);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Body geometry with crisp stroke & subtle rotation
  ctx.save();
  const hoverY = Math.sin(elapsed * 6.5 + enemy.wobblePhase) * 1.4;
  ctx.translate(0, hoverY);
  ctx.scale(squashX * bounce, squashY * bounce);
  const spin =
    enemy.shape === 'triangle'
      ? enemy.angle
      : enemy.shape === 'square'
        ? elapsed * 0.8 + enemy.wobblePhase
        : enemy.shape === 'hex'
          ? elapsed * 0.45
          : 0;
  ctx.rotate(spin);

  if (enemy.shape === 'circle') {
    ctx.beginPath();
    ctx.arc(0, 0, enemy.radius, 0, Math.PI * 2);
  } else if (enemy.shape === 'triangle') {
    traceRoundedPolygon(ctx, 3, enemy.radius * 1.15, 4.5, 0);
  } else if (enemy.shape === 'square') {
    traceRoundedPolygon(ctx, 4, enemy.radius * 1.08, 4.8, Math.PI / 4);
  } else {
    traceRoundedPolygon(ctx, 6, enemy.radius * 1.04, 4.2, 0);
  }

  ctx.fillStyle = enemy.hitFlash > 0.28 ? '#ffffff' : baseColor;
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = pal.enemyStroke;
  ctx.stroke();

  // Crisp inner geometric mark for instant shape hierarchy (Infinitode signature!)
  ctx.fillStyle = enemy.hitFlash > 0.28 ? baseColor : 'rgba(255,255,255,0.34)';
  ctx.beginPath();
  if (enemy.shape === 'circle') {
    ctx.arc(0, 0, enemy.radius * 0.36, 0, Math.PI * 2);
  } else if (enemy.shape === 'triangle') {
    traceRoundedPolygon(ctx, 3, enemy.radius * 0.44, 1.5, 0);
  } else if (enemy.shape === 'square') {
    traceRoundedPolygon(ctx, 4, enemy.radius * 0.46, 1.8, Math.PI / 4);
  } else {
    traceRoundedPolygon(ctx, 6, enemy.radius * 0.44, 1.5, 0);
  }
  ctx.fill();
  ctx.restore();

  // Minimal flat HP bar tucked cleanly beneath shape when damaged
  if (enemy.hp < enemy.maxHp) {
    const pct = Math.max(0, Math.min(1, enemy.hp / enemy.maxHp));
    const bw = enemy.radius * 2.1;
    const bh = 3.5;
    const by = enemy.radius + 9;
    ctx.fillStyle = pal.hpTrack;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, by, bw, bh, 2);
    ctx.fill();
    ctx.fillStyle = pct > 0.38 ? pal.hpFill : pal.hpLow;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, by, Math.max(2, bw * pct), bh, 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawGeometricArcherTower(
  ctx: CanvasRenderingContext2D,
  state: GeoArcherState,
  pal: GeoThemePalette,
  showRange: boolean,
): void {
  const { tower } = state;
  const cx = GEO_TOWER_POS.x;
  const cy = GEO_TOWER_POS.y;
  const range = getGeoTowerRange(tower.level);

  // Subtle range circle + bearing ticks
  if (showRange) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    ctx.arc(0, 0, range, 0, Math.PI * 2);
    ctx.fillStyle = pal.rangeFill;
    ctx.fill();

    ctx.setLineDash([7, 7]);
    ctx.lineDashOffset = -state.elapsed * 14;
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = pal.rangeStroke;
    ctx.stroke();
    ctx.setLineDash([]);

    // Cardinal geometric sight ticks on range perimeter
    ctx.strokeStyle = pal.rangeStroke;
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const len = i % 3 === 0 ? 10 : 5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (range - len / 2), Math.sin(a) * (range - len / 2));
      ctx.lineTo(Math.cos(a) * (range + len / 2), Math.sin(a) * (range + len / 2));
      ctx.stroke();
    }

    // Subtle radar sweep sector while idle
    if (tower.phase === 'idle') {
      const sweepGrad = ctx.createRadialGradient(0, 0, 12, 0, 0, range);
      sweepGrad.addColorStop(0, pal.towerAccentSoft);
      sweepGrad.addColorStop(1, 'rgba(94, 234, 212, 0)');
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, range, tower.radarAngle - 0.36, tower.radarAngle);
      ctx.closePath();
      ctx.fillStyle = sweepGrad;
      ctx.fill();
    }
    ctx.restore();
  }

  // Faint sight-line to currently locked target while charging bowstring
  if (tower.lockedEnemyId !== null) {
    const locked = state.enemies.find((e) => e.id === tower.lockedEnemyId);
    if (locked) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(locked.x, locked.y);
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = pal.towerAccent;
      ctx.globalAlpha = 0.14 + tower.drawProgress * 0.34;
      ctx.lineWidth = 1.2 + tower.drawProgress * 0.8;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  // Elastic construct drop-in scale (NOTE: settles strictly at 1.0 across ALL levels!)
  const b = tower.buildAnim;
  const elasticScale =
    b >= 1
      ? 1
      : 1 - Math.pow(2, -8 * b) * Math.cos(b * Math.PI * 2.5) * 0.36;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(elasticScale, elasticScale);

  // Soft grounded contact shadow
  ctx.save();
  ctx.translate(0, 6);
  traceRoundedPolygon(ctx, 6, GEO_TOWER_BASE_RADIUS + 2, 11, Math.PI / 6);
  ctx.fillStyle = pal.shadow;
  ctx.fill();
  ctx.restore();

  // Outer beveled rounded hexagon platform (Common / Phổ biến steel-slate)
  traceRoundedPolygon(ctx, 6, GEO_TOWER_BASE_RADIUS, 10, Math.PI / 6);
  ctx.fillStyle = pal.towerBaseFill;
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle =
    tower.upgradePulse > 0.1 ? pal.towerAccent : pal.towerBaseRim;
  ctx.stroke();

  // Subtle breathing ambient inner ring
  const pulse = 0.5 + 0.5 * Math.sin(state.elapsed * 3.1);
  ctx.beginPath();
  ctx.arc(0, 0, GEO_TOWER_BASE_RADIUS * 0.72, 0, Math.PI * 2);
  ctx.fillStyle = pal.towerPlateFill;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = pal.towerRingTick;
  ctx.stroke();

  // Soft ambient elevation core glow when drawing or just upgraded
  const coreGlowAlpha = 0.06 + pulse * 0.06 + tower.drawProgress * 0.2 + tower.upgradePulse * 0.32;
  ctx.save();
  ctx.globalAlpha = Math.min(0.6, coreGlowAlpha);
  ctx.fillStyle = pal.towerAccent;
  ctx.beginPath();
  ctx.arc(0, 0, 14 + tower.drawProgress * 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Precision bearing tick ring (12 tiny architectural dashes)
  ctx.strokeStyle = pal.towerRingTick;
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 28.5, Math.sin(a) * 28.5);
    ctx.lineTo(Math.cos(a) * 32, Math.sin(a) * 32);
    ctx.stroke();
  }

  // Crisp draw-charge arc embedded along inner track ring (tactile Infinitode feel!)
  if (tower.drawProgress > 0.03) {
    ctx.save();
    ctx.rotate(tower.aimAngle);
    const arcSpan = tower.drawProgress * Math.PI * 0.78;
    ctx.strokeStyle = pal.towerAccent;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 31.5, -arcSpan, arcSpan);
    ctx.stroke();
    ctx.restore();
  }

  // ---- Rotating Flat/Geometric Recurve Crossbow Turret ----
  ctx.save();
  ctx.rotate(tower.aimAngle);
  // Crisp recoil kick along backward axis when shooting
  ctx.translate(-tower.recoilOffset, 0);

  const draw = tower.drawProgress; // 0..1
  const vib = evalBowStringVibration(tower.stringVibTime) * 5.8;

  // Bow tips flex inward subtly as string is drawn back
  const bowFrontX = 14 - draw * 1.5;
  const tipX = 2.5 - draw * 6.0;
  const tipY = 27.5 - draw * 2.4;
  const stringMidX = -1.5 - draw * 15.5 + vib;

  // 1) Central rounded guide rail / stock (clean bold silhouette)
  ctx.fillStyle = pal.towerPlateFill;
  ctx.strokeStyle = pal.towerHousing;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-22, -5.6, 46, 11.2, 5.6);
  ctx.fill();
  ctx.stroke();

  // Subtle arrow groove channel
  ctx.strokeStyle = pal.towerAccentSoft;
  ctx.lineWidth = 3.0;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.lineTo(20, 0);
  ctx.stroke();

  // 2) Taut elastic bowstring (straight V during draw, vibrating wave after release!)
  ctx.beginPath();
  ctx.moveTo(tipX, -tipY);
  if (Math.abs(vib) > 0.15 && draw < 0.05) {
    ctx.quadraticCurveTo(stringMidX, 0, tipX, tipY);
  } else {
    ctx.lineTo(stringMidX, 0);
    ctx.lineTo(tipX, tipY);
  }
  ctx.strokeStyle = draw > 0.72 ? pal.towerAccent : pal.towerString;
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();

  // 3) Symmetric rounded geometric recurve bow arms (wider & crisper!)
  ctx.strokeStyle = pal.towerBowWood;
  ctx.lineWidth = 6.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tipX, -tipY);
  ctx.quadraticCurveTo(bowFrontX + 5, -tipY * 0.56, bowFrontX, -3);
  ctx.moveTo(tipX, tipY);
  ctx.quadraticCurveTo(bowFrontX + 5, tipY * 0.56, bowFrontX, 3);
  ctx.stroke();

  // Inner luminous crisp bevel along bow limbs
  ctx.strokeStyle = pal.towerBowHighlight;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(tipX + 1.2, -tipY + 1.4);
  ctx.quadraticCurveTo(bowFrontX + 3.2, -tipY * 0.52, bowFrontX - 0.5, -4);
  ctx.moveTo(tipX + 1.2, tipY - 1.4);
  ctx.quadraticCurveTo(bowFrontX + 3.2, tipY * 0.52, bowFrontX - 0.5, 4);
  ctx.stroke();

  // Rounded geometric bow-tip caps
  for (const sy of [-1, 1]) {
    ctx.fillStyle = pal.towerAccent;
    ctx.beginPath();
    ctx.arc(tipX, sy * tipY, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4) Central rounded pivot cap
  ctx.fillStyle = pal.towerHousing;
  ctx.beginPath();
  ctx.arc(0, 0, 8.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal.towerPlateFill;
  ctx.beginPath();
  ctx.arc(0, 0, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = draw > 0.2 ? pal.towerAccent : pal.towerBowHighlight;
  ctx.beginPath();
  ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // 5) Level chevron pips tucked cleanly on rear stock (1, 2, or 3 — NEVER scales tower up!)
  ctx.strokeStyle = pal.towerAccent;
  ctx.lineWidth = 2.0;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < tower.level; i++) {
    const ox = -17.5 + i * 4.2;
    ctx.beginPath();
    ctx.moveTo(ox + 2.0, -2.6);
    ctx.lineTo(ox - 0.5, 0);
    ctx.lineTo(ox + 2.0, 2.6);
    ctx.stroke();
  }

  // 6) Nocked arrow(s) visibly loaded on string (1 at L1, 2 at L2, 3 at L3!)
  const arrowCount = (tower.level as 1 | 2 | 3);
  const spreadDegs = getArcherSpreadAngles(arrowCount);
  spreadDegs.forEach((deg) => {
    ctx.save();
    ctx.rotate((deg * Math.PI) / 180 * 0.52);
    const tailX = stringMidX;
    const headX = tailX + 33.5;

    // Subtle tip charge halo as bow draws to full tension
    if (draw > 0.3) {
      ctx.save();
      ctx.globalAlpha = (draw - 0.3) * 0.78;
      ctx.fillStyle = pal.towerAccent;
      ctx.beginPath();
      ctx.arc(headX + 2, 0, 3.8 + draw * 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Shaft
    ctx.strokeStyle = pal.arrowShaft;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tailX, 0);
    ctx.lineTo(headX, 0);
    ctx.stroke();

    // Sharp geometric arrowhead
    ctx.fillStyle = pal.arrowHead;
    ctx.beginPath();
    ctx.moveTo(headX + 7.2, 0);
    ctx.lineTo(headX - 1.6, -3.9);
    ctx.lineTo(headX + 0.6, 0);
    ctx.lineTo(headX - 1.6, 3.9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });

  ctx.restore(); // end turret rotation
  ctx.restore(); // end tower transform
}

export function GeoArcherShowcase({ onOpenLegacyMap }: GeoArcherShowcaseProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<GeoArcherState>(createGeoArcherState(1));

  const [level, setLevel] = useState<1 | 2 | 3>(1);
  const [theme, setTheme] = useState<GeoThemeMode>('dark');
  const [paused, setPaused] = useState<boolean>(false);
  const [speed, setSpeed] = useState<0.35 | 1 | 2>(1);
  const [showRange, setShowRange] = useState<boolean>(true);
  const [soundOn, setSoundOn] = useState<boolean>(true);
  const [readout, setReadout] = useState<HudReadout>({
    fired: 0,
    kills: 0,
    phase: 'idle',
  });

  const configRef = useRef({ theme, paused, speed, showRange, soundOn });
  configRef.current = { theme, paused, speed, showRange, soundOn };

  const viewTransformRef = useRef({ scale: 1, offsetX: 0, offsetY: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let lastHudSync = 0;
    let isLoopActive = false;
    let cachedBgCanvas: HTMLCanvasElement | null = null;
    let cachedBgKey = '';

    const scheduleFrame = (resetClock = false) => {
      if (isLoopActive) return;
      isLoopActive = true;
      if (resetClock) lastTime = performance.now();
      rafId = requestAnimationFrame(drawFrame);
    };

    const markDirty = () => {
      scheduleFrame(true);
    };
    window.addEventListener('geo-dirty', markDirty);

    const getCachedBg = (vw: number, vh: number, dpr: number, themeKey: GeoThemeMode, scale: number, offsetX: number, offsetY: number) => {
      const key = `${vw}x${vh}@${dpr}:${themeKey}`;
      if (cachedBgCanvas && cachedBgKey === key) return cachedBgCanvas;
      const off = document.createElement('canvas');
      off.width = Math.max(1, Math.round(vw * dpr));
      off.height = Math.max(1, Math.round(vh * dpr));
      const octx = off.getContext('2d');
      if (!octx) return null;
      octx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const pal = GEO_PALETTES[themeKey];
      const bgGrad = octx.createRadialGradient(
        vw * 0.5,
        vh * 0.48,
        Math.min(vw, vh) * 0.08,
        vw * 0.5,
        vh * 0.5,
        Math.max(vw, vh) * 0.72,
      );
      bgGrad.addColorStop(0, pal.bgInner);
      bgGrad.addColorStop(1, pal.bg);
      octx.fillStyle = bgGrad;
      octx.fillRect(0, 0, vw, vh);

      const gridStep = Math.max(28, 40 * scale);
      const startX = offsetX % gridStep;
      const startY = offsetY % gridStep;

      octx.strokeStyle = pal.gridLine;
      octx.lineWidth = 1;
      octx.beginPath();
      for (let gx = startX; gx < vw; gx += gridStep) {
        octx.moveTo(gx, 0);
        octx.lineTo(gx, vh);
      }
      for (let gy = startY; gy < vh; gy += gridStep) {
        octx.moveTo(0, gy);
        octx.lineTo(vw, gy);
      }
      octx.stroke();

      octx.fillStyle = pal.gridDot;
      for (let gx = startX; gx < vw; gx += gridStep) {
        for (let gy = startY; gy < vh; gy += gridStep) {
          octx.fillRect(gx - 1, gy - 1, 2, 2);
        }
      }

      cachedBgCanvas = off;
      cachedBgKey = key;
      return off;
    };

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w === 0 || h === 0) return;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cachedBgKey = '';
      scheduleFrame(true);
    };

    resize();
    window.addEventListener('resize', resize);

    function drawFrame(now: number) {
      isLoopActive = false;
      if (!ctx || !canvas) return;
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const cfg = configRef.current;
      const sim = stateRef.current;
      const pal = GEO_PALETTES[cfg.theme];

      if (!cfg.paused) {
        stepGeoArcher(sim, rawDt * cfg.speed, (ev) => {
          playGeoBowSound(cfg.soundOn, ev);
        });
      }

      const vw = canvas.clientWidth;
      const vh = canvas.clientHeight;
      if (vw > 0 && vh > 0) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        // Compute responsive contain scale leaving clean breathing room for header/footer HUD
        const compactHud = vw < 640 || vh < 520;
        const padTop = compactHud ? 44 : 64;
        const padBot = compactHud ? 58 : 78;
        const availW = Math.max(200, vw - 16);
        const availH = Math.max(160, vh - padTop - padBot);
        const scale = Math.min(availW / GEO_ARENA_W, availH / GEO_ARENA_H);
        const offsetX = (vw - GEO_ARENA_W * scale) * 0.5;
        const offsetY = padTop + (availH - GEO_ARENA_H * scale) * 0.5;
        viewTransformRef.current = { scale, offsetX, offsetY };

        // 1) Blit cached offscreen gradient + architectural hairline dot-grid (10x faster!)
        const bgLayer = getCachedBg(vw, vh, dpr, cfg.theme, scale, offsetX, offsetY);
        if (bgLayer) {
          ctx.drawImage(bgLayer, 0, 0, vw, vh);
        } else {
          ctx.fillStyle = pal.bg;
          ctx.fillRect(0, 0, vw, vh);
        }

        // 3) Arena space (1000x560)
        ctx.save();
        ctx.translate(offsetX, offsetY);
        ctx.scale(scale, scale);

        // Smooth architectural track (Mini Metro rounded bends)
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        traceSmoothTrack(ctx, GEO_TRACK_POINTS, 42);
        ctx.strokeStyle = pal.trackOuter;
        ctx.lineWidth = 44;
        ctx.stroke();

        traceSmoothTrack(ctx, GEO_TRACK_POINTS, 42);
        ctx.strokeStyle = pal.trackInner;
        ctx.lineWidth = 34;
        ctx.stroke();

        // Flowing directional centerline dashes
        traceSmoothTrack(ctx, GEO_TRACK_POINTS, 42);
        ctx.strokeStyle = pal.trackDash;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([10, 14]);
        ctx.lineDashOffset = -sim.elapsed * 32;
        ctx.stroke();
        ctx.setLineDash([]);

        // Spawn diamond marker (left start)
        const startPt = GEO_TRACK_POINTS[0];
        ctx.save();
        ctx.translate(startPt.x, startPt.y);
        const startPulse = 1 + Math.sin(sim.elapsed * 3.8) * 0.08;
        ctx.scale(startPulse, startPulse);
        traceRoundedPolygon(ctx, 4, 17, 4, 0);
        ctx.fillStyle = pal.bgInner;
        ctx.fill();
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = pal.trackStart;
        ctx.stroke();
        traceRoundedPolygon(ctx, 4, 6.5, 1.5, 0);
        ctx.fillStyle = pal.trackStart;
        ctx.fill();
        ctx.restore();

        // Bastion rounded square marker (right end)
        const endPt = GEO_TRACK_POINTS[GEO_TRACK_POINTS.length - 1];
        ctx.save();
        ctx.translate(endPt.x, endPt.y);
        traceRoundedPolygon(ctx, 4, 18, 5, Math.PI / 4);
        ctx.fillStyle = pal.bgInner;
        ctx.fill();
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = pal.trackEnd;
        ctx.stroke();
        traceRoundedPolygon(ctx, 4, 7.2, 2, Math.PI / 4);
        ctx.fillStyle = pal.trackEnd;
        ctx.fill();
        ctx.restore();

        // Subtle expanding geometric rings
        for (const r of sim.rings) {
          const t = Math.min(1, r.life / r.maxLife);
          const ease = 1 - Math.pow(1 - t, 3);
          const radius = r.startR + (r.endR - r.startR) * ease;
          ctx.save();
          ctx.translate(r.x, r.y);
          ctx.globalAlpha = Math.max(0, (1 - t) * 0.85);
          ctx.strokeStyle = r.color;
          ctx.lineWidth = r.lineWidth * (1 - t * 0.55);
          if (r.sides) {
            traceRoundedPolygon(ctx, r.sides, radius, 6, r.rotation ?? 0);
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, radius, 0, Math.PI * 2);
          }
          ctx.stroke();
          ctx.restore();
        }

        // Geometric enemies
        for (const enemy of sim.enemies) {
          drawGeometricEnemy(
            ctx,
            enemy,
            pal,
            sim.elapsed,
            sim.tower.lockedEnemyId === enemy.id,
          );
        }

        // The star: Flat/Geometric Common Archer Tower (fixed size across L1-L3!)
        drawGeometricArcherTower(ctx, sim, pal, cfg.showRange);

        // Sleek arrow ribbon trails & tapered darts
        for (const arrow of sim.arrows) {
          if (arrow.trail.length > 1) {
            for (let i = 1; i < arrow.trail.length; i++) {
              const a = arrow.trail[i - 1];
              const b = arrow.trail[i];
              const frac = i / arrow.trail.length;
              ctx.save();
              ctx.strokeStyle = pal.arrowTrail;
              ctx.globalAlpha = frac * 0.72;
              ctx.lineWidth = 1 + frac * 2.4;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
              ctx.restore();
            }
          }

          ctx.save();
          ctx.translate(arrow.x, arrow.y);
          ctx.rotate(arrow.angle);

          // Soft luminous arrow aura
          ctx.save();
          ctx.globalAlpha = 0.25;
          ctx.fillStyle = pal.arrowHead;
          ctx.beginPath();
          ctx.ellipse(2, 0, 12, 4.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Clean shaft
          ctx.strokeStyle = pal.arrowShaft;
          ctx.lineWidth = 2.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-12, 0);
          ctx.lineTo(8, 0);
          ctx.stroke();

          // Sharp chevron arrowhead
          ctx.fillStyle = pal.arrowHead;
          ctx.beginPath();
          ctx.moveTo(14.5, 0);
          ctx.lineTo(5.5, -4.1);
          ctx.lineTo(7.8, 0);
          ctx.lineTo(5.5, 4.1);
          ctx.closePath();
          ctx.fill();

          // Geometric tail fletching
          ctx.strokeStyle = pal.arrowFletch;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(-9, 0);
          ctx.lineTo(-14, -3.2);
          ctx.moveTo(-9, 0);
          ctx.lineTo(-14, 3.2);
          ctx.stroke();
          ctx.restore();
        }

        // Crisp muzzle flash chevrons
        for (const f of sim.flashes) {
          const t = Math.min(1, f.life / f.maxLife);
          const alpha = 1 - t;
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.angle);
          ctx.globalAlpha = alpha * 0.9;
          ctx.strokeStyle = pal.towerAccent;
          ctx.lineWidth = 2.6 * (1 - t * 0.5);
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          const spread = 9 + t * 14;
          const fwd = 4 + t * 12;
          ctx.beginPath();
          ctx.moveTo(fwd - 7, -spread);
          ctx.lineTo(fwd + 5, 0);
          ctx.lineTo(fwd - 7, spread);
          ctx.stroke();
          ctx.restore();
        }

        // Crisp directional sparks & tumbling polygon fragments
        for (const p of sim.particles) {
          const t = Math.min(1, p.life / p.maxLife);
          const alpha = 1 - t;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.globalAlpha = alpha;
          if (p.shape === 'line') {
            ctx.strokeStyle = p.color;
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            const len = p.size * (2.6 - t * 1.4);
            ctx.beginPath();
            ctx.moveTo(-len, 0);
            ctx.lineTo(len, 0);
            ctx.stroke();
          } else if (p.shape === 'poly') {
            const s = p.size * (1 - t * 0.45);
            traceRoundedPolygon(ctx, 4, s, 1.2, 0);
            ctx.fillStyle = p.color;
            ctx.fill();
          } else {
            const s = p.size * (1 - t * 0.35);
            traceRoundedPolygon(ctx, 3, s, 1, 0);
            ctx.fillStyle = p.color;
            ctx.fill();
          }
          ctx.restore();
        }

        // Crisp floating damage pops
        ctx.font = '700 13px "JetBrains Mono", ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const pop of sim.pops) {
          const t = Math.min(1, pop.life / pop.maxLife);
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - t * t);
          ctx.lineWidth = 3.2;
          ctx.strokeStyle = pal.popStroke;
          ctx.strokeText(pop.text, pop.x, pop.y);
          ctx.fillStyle = pop.color;
          ctx.fillText(pop.text, pop.x, pop.y);
          ctx.restore();
        }

        ctx.restore();
      }

      // Throttled React HUD readout (~8fps, zero simulation churn)
      if (now - lastHudSync > 120) {
        lastHudSync = now;
        setReadout({
          fired: sim.tower.arrowsFired,
          kills: sim.tower.kills,
          phase: sim.tower.phase,
        });
      }

      if (!cfg.paused) {
        scheduleFrame(false);
      }
    }

    scheduleFrame(true);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('geo-dirty', markDirty);
    };
  }, []);

  useEffect(() => {
    window.dispatchEvent(new Event('geo-dirty'));
  }, [theme, showRange, level, paused]);

  const stats = getTowerStatsAtLevel('archer', level, 'common');
  const isDark = theme === 'dark';

  const handleSelectLevel = (next: 1 | 2 | 3) => {
    setLevel(next);
    setGeoLevel(stateRef.current, next);
    playGeoBowSound(soundOn, 'upgrade');
  };

  const handleRebuild = () => {
    triggerGeoBuildAnim(stateRef.current);
    playGeoBowSound(soundOn, 'build');
    window.dispatchEvent(new Event('geo-dirty'));
  };

  const handleSpawnWave = () => {
    triggerGeoWave(stateRef.current);
    playHudClickSound(soundOn, 'shield');
    window.dispatchEvent(new Event('geo-dirty'));
  };

  const handleCanvasPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const { scale, offsetX, offsetY } = viewTransformRef.current;
    const ax = (px - offsetX) / scale;
    const ay = (py - offsetY) / scale;
    // Ignore taps directly on top of the tower; replay construct animation instead
    if (Math.hypot(ax - GEO_TOWER_POS.x, ay - GEO_TOWER_POS.y) <= GEO_TOWER_BASE_RADIUS + 14) {
      handleRebuild();
      return;
    }
    spawnEnemyAtProgress(stateRef.current, 0);
    playHudClickSound(soundOn, 'soft');
    window.dispatchEvent(new Event('geo-dirty'));
  };

  return (
    <main
      className={`fixed inset-0 h-[100dvh] w-full overflow-hidden select-none transition-colors duration-200 ${
        isDark ? 'bg-[#0f1726] text-slate-100' : 'bg-[#f4f2ec] text-slate-900'
      }`}
    >
      {/* Full-bleed crisp Retina Canvas 2D */}
      <canvas
        ref={canvasRef}
        onPointerDown={handleCanvasPointerDown}
        aria-label="Mô phỏng Tháp Cung Phổ biến phong cách hình khối tối giản"
        className="absolute inset-0 h-full w-full cursor-crosshair touch-none"
      />

      {/* Minimal Top Bar (clean unboxed typography, zero pill clutter) */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4">
        <div className="pointer-events-auto flex min-w-0 flex-col leading-tight">
          <div className="flex items-baseline gap-2.5">
            <h1 className="whitespace-nowrap font-display text-base font-bold tracking-tight sm:text-xl">
              Tháp Cung
            </h1>
            <span
              className={`whitespace-nowrap text-xs font-medium sm:text-sm ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              Phổ biến · Hình khối tối giản
            </span>
          </div>
          <div
            className={`mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] tabular-nums sm:text-xs ${
              isDark ? 'text-slate-400' : 'text-slate-600'
            }`}
          >
            <span>ST {stats.damage}</span>
            <span aria-hidden="true">·</span>
            <span>{stats.arrowsPerShot} mũi</span>
            <span aria-hidden="true">·</span>
            <span>{stats.fireRate}/s</span>
            <span aria-hidden="true">·</span>
            <span className={isDark ? 'text-teal-300' : 'text-teal-700'}>
              {PHASE_LABEL[readout.phase]}
            </span>
            <span className="hidden sm:inline" aria-hidden="true">·</span>
            <span className="hidden sm:inline font-mono">
              Đã bắn {readout.fired} / Hạ {readout.kills}
            </span>
          </div>
        </div>

        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
              playHudClickSound(soundOn, 'soft');
            }}
            aria-label={isDark ? 'Chuyển sang nền sáng Mini Metro' : 'Chuyển sang nền tối Infinitode'}
            className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 sm:px-3 ${
              isDark
                ? 'border-slate-700/80 bg-slate-900/75 text-slate-200 hover:bg-slate-800'
                : 'border-slate-300 bg-white/85 text-slate-800 hover:bg-white'
            }`}
          >
            {isDark ? <Sun className="h-3.5 w-3.5" aria-hidden="true" /> : <Moon className="h-3.5 w-3.5" aria-hidden="true" />}
            <span className="hidden sm:inline">{isDark ? 'Sáng' : 'Tối'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSoundOn((v) => !v)}
            aria-label={soundOn ? 'Tắt âm thanh' : 'Bật âm thanh'}
            className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border transition-colors shrink-0 ${
              isDark
                ? 'border-slate-700/80 bg-slate-900/75 text-slate-200 hover:bg-slate-800'
                : 'border-slate-300 bg-white/85 text-slate-800 hover:bg-white'
            }`}
          >
            {soundOn ? <Volume2 className="h-4 w-4" aria-hidden="true" /> : <VolumeX className="h-4 w-4" aria-hidden="true" />}
          </button>

          <button
            type="button"
            onClick={() => {
              playHudClickSound(soundOn, 'soft');
              onOpenLegacyMap();
            }}
            className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 sm:px-3 ${
              isDark
                ? 'border-slate-700/80 bg-slate-900/75 text-slate-200 hover:bg-slate-800'
                : 'border-slate-300 bg-white/85 text-slate-800 hover:bg-white'
            }`}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Bản đồ cũ</span>
          </button>
        </div>
      </header>

      {/* Compact Single-Level Bottom Control Dock */}
      <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-center justify-center px-3 pb-3 sm:pb-5">
        <div
          className={`pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-xl border p-1.5 sm:flex-nowrap sm:gap-2 ${
            isDark
              ? 'border-slate-700/90 bg-[#131f33]/95'
              : 'border-slate-300 bg-[#faf9f5]/95 shadow-sm'
          }`}
        >
          {/* Level Segmented Control (1 -> 2 -> 3 arrows, fixed footprint) */}
          <div
            role="group"
            aria-label="Cấp độ tháp cung"
            className={`flex items-center gap-0.5 rounded-lg p-0.5 ${
              isDark ? 'bg-slate-800/90' : 'bg-slate-200/70'
            }`}
          >
            {([1, 2, 3] as const).map((lv) => {
              const active = level === lv;
              return (
                <button
                  key={lv}
                  type="button"
                  onClick={() => handleSelectLevel(lv)}
                  className={`cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors sm:px-3 ${
                    active
                      ? isDark
                        ? 'bg-teal-400 text-slate-950'
                        : 'bg-slate-900 text-white'
                      : isDark
                        ? 'text-slate-300 hover:text-white'
                        : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Cấp {lv} · {lv} mũi
                </button>
              );
            })}
          </div>

          {/* Playback & Speed */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setPaused((p) => !p);
                playHudClickSound(soundOn, 'soft');
              }}
              aria-label={paused ? 'Tiếp tục' : 'Tạm dừng'}
              className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isDark
                  ? 'bg-slate-800 text-slate-100 hover:bg-slate-700'
                  : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
              }`}
            >
              {paused ? <Play className="h-3.5 w-3.5" aria-hidden="true" /> : <Pause className="h-3.5 w-3.5" aria-hidden="true" />}
              <span className="hidden md:inline">{paused ? 'Chạy' : 'Dừng'}</span>
            </button>

            <div
              role="group"
              aria-label="Tốc độ hoạt ảnh"
              className={`flex items-center gap-0.5 rounded-lg p-0.5 ${
                isDark ? 'bg-slate-800/90' : 'bg-slate-200/70'
              }`}
            >
              {([0.35, 1, 2] as const).map((sp) => {
                const active = speed === sp;
                return (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => {
                      setSpeed(sp);
                      playHudClickSound(soundOn, 'soft');
                    }}
                    className={`cursor-pointer whitespace-nowrap rounded-md px-2 py-1 font-mono text-[11px] font-semibold tabular-nums transition-colors ${
                      active
                        ? isDark
                          ? 'bg-slate-600 text-white'
                          : 'bg-white text-slate-900 shadow-xs'
                        : isDark
                          ? 'text-slate-400 hover:text-slate-100'
                          : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {sp}×
                  </button>
                );
              })}
            </div>
          </div>

          {/* Direct Actions: Spawn Wave, Rebuild Construct Animation, Range Ring Toggle */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleSpawnWave}
              className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isDark
                  ? 'bg-teal-500/20 text-teal-200 hover:bg-teal-500/30'
                  : 'bg-teal-600 text-white hover:bg-teal-700'
              }`}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Thả đợt</span>
            </button>

            <button
              type="button"
              onClick={handleRebuild}
              aria-label="Phát lại hoạt ảnh xây tháp"
              title="Phát lại hoạt ảnh dựng tháp"
              className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isDark
                  ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                  : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Xây lại</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowRange((r) => !r);
                playHudClickSound(soundOn, 'soft');
              }}
              aria-label={showRange ? 'Ẩn tầm bắn' : 'Hiện tầm bắn'}
              aria-pressed={showRange}
              className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                showRange
                  ? isDark
                    ? 'bg-slate-700 text-teal-200'
                    : 'bg-slate-800 text-white'
                  : isDark
                    ? 'bg-slate-800 text-slate-400 hover:text-slate-200'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Tầm bắn</span>
            </button>
          </div>
        </div>
      </footer>
    </main>
  );
}
