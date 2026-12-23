import { getArcherSpreadAngles, measurePolyline, samplePolylineAt, type Point2D, type PolylineMetrics } from './roadMotion';
import { getTowerStatsAtLevel } from './towerData';

/**
 * Pure simulation engine for the Flat/Geometric "Tháp Cung · Phổ biến" showcase.
 * Zero DOM/Canvas imports so all physics, turret tracking, bowstring harmonics,
 * and 1->2->3 arrow volley math stay 100% unit-testable.
 */

export type GeoThemeMode = 'dark' | 'light';
export type GeoEnemyShape = 'circle' | 'square' | 'triangle' | 'hex';
export type GeoSoundEvent = 'twang' | 'hit' | 'kill' | 'upgrade' | 'build' | 'leak';
export type GeoTowerPhase = 'idle' | 'lock' | 'draw' | 'release';

export const GEO_ARENA_W = 1000;
export const GEO_ARENA_H = 560;
export const GEO_TOWER_POS: Point2D = { x: 500, y: 298 };
/** Tower footprint stays strictly identical across levels 1 -> 2 -> 3. */
export const GEO_TOWER_BASE_RADIUS = 44;

/** Clean architectural rounded-feel S-curve track (Mini Metro style). */
export const GEO_TRACK_POINTS: readonly Point2D[] = [
  { x: 64, y: 178 },
  { x: 248, y: 178 },
  { x: 318, y: 230 },
  { x: 318, y: 382 },
  { x: 392, y: 446 },
  { x: 618, y: 446 },
  { x: 696, y: 382 },
  { x: 696, y: 224 },
  { x: 768, y: 162 },
  { x: 938, y: 162 },
];

export const GEO_TRACK_METRICS: PolylineMetrics = measurePolyline(GEO_TRACK_POINTS);

export interface GeoEnemy {
  id: number;
  shape: GeoEnemyShape;
  progress: number;
  x: number;
  y: number;
  angle: number;
  hp: number;
  maxHp: number;
  speed: number;
  radius: number;
  hitFlash: number; // 0..1
  scalePunch: number; // squash/stretch impulse 0..1
  colorKey: 'coral' | 'amber' | 'teal' | 'violet';
  wobblePhase: number;
}

export interface GeoArrow {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  damage: number;
  age: number;
  maxAge: number;
  targetId: number | null;
  trail: Point2D[];
  alive: boolean;
  isBonusSpread: boolean;
}

export interface GeoParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  life: number;
  maxLife: number;
  shape: 'shard' | 'dot' | 'poly' | 'line';
  color: string;
}

export interface GeoRing {
  x: number;
  y: number;
  startR: number;
  endR: number;
  lineWidth: number;
  life: number;
  maxLife: number;
  color: string;
  sides?: number; // undefined = circle, 6 = hexagon
  rotation?: number;
}

export interface GeoDamagePop {
  id: number;
  x: number;
  y: number;
  vy: number;
  text: string;
  life: number;
  maxLife: number;
  color: string;
}

export interface GeoMuzzleFlash {
  x: number;
  y: number;
  angle: number;
  life: number;
  maxLife: number;
  arrowCount: 1 | 2 | 3;
}

export interface GeoTowerState {
  level: 1 | 2 | 3;
  aimAngle: number; // radians
  idleBaseAngle: number;
  phase: GeoTowerPhase;
  drawProgress: number; // 0 (relaxed) -> 1 (fully drawn)
  cooldown: number;
  recoilOffset: number; // pixels pushed back along firing vector
  stringVibTime: number; // seconds since last release for damped twang
  buildAnim: number; // 0 -> 1 elastic drop-in on construct
  upgradePulse: number; // 0..1 flash glow when leveled up
  lockedEnemyId: number | null;
  radarAngle: number;
  arrowsFired: number;
  kills: number;
}

export interface GeoArcherState {
  nextId: number;
  elapsed: number;
  tower: GeoTowerState;
  enemies: GeoEnemy[];
  arrows: GeoArrow[];
  particles: GeoParticle[];
  rings: GeoRing[];
  pops: GeoDamagePop[];
  flashes: GeoMuzzleFlash[];
  spawnTimer: number;
  spawnIndex: number;
  hitCount: number;
}

export interface GeoThemePalette {
  bg: string;
  bgInner: string;
  gridDot: string;
  gridLine: string;
  trackOuter: string;
  trackInner: string;
  trackDash: string;
  trackStart: string;
  trackEnd: string;
  shadow: string;
  // Common (Phổ biến) rarity palette — calm, crisp slate-steel + subtle sage accent
  towerBaseFill: string;
  towerBaseRim: string;
  towerPlateFill: string;
  towerRingTick: string;
  towerHousing: string;
  towerBowWood: string;
  towerBowHighlight: string;
  towerString: string;
  towerAccent: string;
  towerAccentSoft: string;
  arrowShaft: string;
  arrowHead: string;
  arrowTrail: string;
  arrowFletch: string;
  rangeFill: string;
  rangeStroke: string;
  lockReticle: string;
  enemyStroke: string;
  enemyColors: Record<GeoEnemy['colorKey'], string>;
  hpTrack: string;
  hpFill: string;
  hpLow: string;
  popText: string;
  popStroke: string;
}

export const GEO_PALETTES: Record<GeoThemeMode, GeoThemePalette> = {
  dark: {
    bg: '#0f1726',
    bgInner: '#131f33',
    gridDot: 'rgba(148, 163, 184, 0.16)',
    gridLine: 'rgba(148, 163, 184, 0.055)',
    trackOuter: '#1c2a40',
    trackInner: '#243550',
    trackDash: 'rgba(148, 163, 184, 0.24)',
    trackStart: '#f43f5e',
    trackEnd: '#38bdf8',
    shadow: 'rgba(3, 8, 18, 0.48)',
    // Phổ biến: refined brushed slate + ivory arrow tips + crisp cool teal-sage fletching
    towerBaseFill: '#24344d',
    towerBaseRim: '#64748b',
    towerPlateFill: '#121d2e',
    towerRingTick: 'rgba(148, 163, 184, 0.34)',
    towerHousing: '#f1f5f9',
    towerBowWood: '#cbd5e1',
    towerBowHighlight: '#ffffff',
    towerString: '#e2e8f0',
    towerAccent: '#5eead4',
    towerAccentSoft: 'rgba(94, 234, 212, 0.22)',
    arrowShaft: '#f1f5f9',
    arrowHead: '#5eead4',
    arrowTrail: 'rgba(94, 234, 212, 0.55)',
    arrowFletch: '#94a3b8',
    rangeFill: 'rgba(94, 234, 212, 0.055)',
    rangeStroke: 'rgba(148, 163, 184, 0.42)',
    lockReticle: 'rgba(94, 234, 212, 0.78)',
    enemyStroke: '#0b1220',
    enemyColors: {
      coral: '#fb7185',
      amber: '#fbbf24',
      teal: '#38bdf8',
      violet: '#a78bfa',
    },
    hpTrack: 'rgba(15, 23, 42, 0.85)',
    hpFill: '#5eead4',
    hpLow: '#fb7185',
    popText: '#f8fafc',
    popStroke: '#0f1726',
  },
  light: {
    bg: '#f4f2ec',
    bgInner: '#faf9f5',
    gridDot: 'rgba(51, 65, 85, 0.14)',
    gridLine: 'rgba(51, 65, 85, 0.055)',
    trackOuter: '#e0ddd4',
    trackInner: '#ebe8df',
    trackDash: 'rgba(71, 85, 105, 0.22)',
    trackStart: '#e11d48',
    trackEnd: '#0284c7',
    shadow: 'rgba(15, 23, 42, 0.14)',
    // Mini Metro drafting-board aesthetic: crisp charcoal, paper white, muted slate + teal ink
    towerBaseFill: '#ffffff',
    towerBaseRim: '#334155',
    towerPlateFill: '#dfe5ec',
    towerRingTick: 'rgba(51, 65, 85, 0.32)',
    towerHousing: '#0f172a',
    towerBowWood: '#334155',
    towerBowHighlight: '#64748b',
    towerString: '#0f172a',
    towerAccent: '#0d9488',
    towerAccentSoft: 'rgba(13, 148, 136, 0.18)',
    arrowShaft: '#1e293b',
    arrowHead: '#0d9488',
    arrowTrail: 'rgba(13, 148, 136, 0.45)',
    arrowFletch: '#64748b',
    rangeFill: 'rgba(13, 148, 136, 0.05)',
    rangeStroke: 'rgba(71, 85, 105, 0.34)',
    lockReticle: 'rgba(13, 148, 136, 0.85)',
    enemyStroke: '#1e293b',
    enemyColors: {
      coral: '#e11d48',
      amber: '#d97706',
      teal: '#0284c7',
      violet: '#7c3aed',
    },
    hpTrack: 'rgba(30, 41, 59, 0.20)',
    hpFill: '#0d9488',
    hpLow: '#e11d48',
    popText: '#0f172a',
    popStroke: '#faf9f5',
  },
};

/** Scale factor converting arena tower range (1200x560) cleanly into our showcase (1000x560). */
export function getGeoTowerRange(level: 1 | 2 | 3): number {
  const stats = getTowerStatsAtLevel('archer', level, 'common');
  return Math.round(stats.range * 1.16);
}

/** Shortest signed angular delta in [-PI, PI] so turret never wraps the long way around. */
export function normalizeAngleDiff(fromRad: number, toRad: number): number {
  let diff = (toRad - fromRad) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/** Damped harmonic bowstring vibration offset (normalized -1..1) after release. */
export function evalBowStringVibration(secondsSinceRelease: number): number {
  if (secondsSinceRelease < 0 || secondsSinceRelease > 0.42) return 0;
  return Math.sin(secondsSinceRelease * 72) * Math.exp(-secondsSinceRelease * 11);
}

function makeEnemy(id: number, slot: number, startProgress = 0): GeoEnemy {
  const templates: Array<{
    shape: GeoEnemyShape;
    hp: number;
    speed: number;
    radius: number;
    colorKey: GeoEnemy['colorKey'];
  }> = [
    { shape: 'circle', hp: 56, speed: 0.068, radius: 13.5, colorKey: 'coral' },
    { shape: 'triangle', hp: 38, speed: 0.088, radius: 12.5, colorKey: 'amber' },
    { shape: 'square', hp: 96, speed: 0.056, radius: 14.5, colorKey: 'teal' },
    { shape: 'hex', hp: 140, speed: 0.05, radius: 16.5, colorKey: 'violet' },
  ];
  const tpl = templates[slot % templates.length];
  const pos = samplePolylineAt(GEO_TRACK_METRICS, startProgress);
  const ahead = samplePolylineAt(GEO_TRACK_METRICS, Math.min(1, startProgress + 0.01));
  return {
    id,
    shape: tpl.shape,
    progress: startProgress,
    x: pos.x,
    y: pos.y,
    angle: Math.atan2(ahead.y - pos.y, ahead.x - pos.x),
    hp: tpl.hp,
    maxHp: tpl.hp,
    speed: tpl.speed,
    radius: tpl.radius,
    hitFlash: 0,
    scalePunch: 0,
    colorKey: tpl.colorKey,
    wobblePhase: (id * 1.7) % (Math.PI * 2),
  };
}

export function createGeoArcherState(initialLevel: 1 | 2 | 3 = 1): GeoArcherState {
  const state: GeoArcherState = {
    nextId: 1,
    elapsed: 0,
    tower: {
      level: initialLevel,
      aimAngle: -0.35,
      idleBaseAngle: -0.35,
      phase: 'idle',
      drawProgress: 0,
      cooldown: 0.35,
      recoilOffset: 0,
      stringVibTime: 1,
      buildAnim: 0,
      upgradePulse: 0,
      lockedEnemyId: null,
      radarAngle: 0,
      arrowsFired: 0,
      kills: 0,
    },
    enemies: [],
    arrows: [],
    particles: [],
    rings: [],
    pops: [],
    flashes: [],
    spawnTimer: 0.85,
    spawnIndex: 0,
    hitCount: 0,
  };

  // Seed 2 starter shapes already entering the track so the bow locks on immediately
  state.enemies.push(makeEnemy(state.nextId++, 0, 0.14));
  state.enemies.push(makeEnemy(state.nextId++, 1, 0.04));
  state.spawnIndex = 2;
  // Construct hex ring
  state.rings.push({
    x: GEO_TOWER_POS.x,
    y: GEO_TOWER_POS.y,
    startR: 16,
    endR: 92,
    lineWidth: 2.5,
    life: 0,
    maxLife: 0.52,
    color: '#5eead4',
    sides: 6,
    rotation: Math.PI / 6,
  });
  return state;
}

export function setGeoLevel(state: GeoArcherState, level: 1 | 2 | 3): void {
  if (state.tower.level === level) return;
  state.tower.level = level;
  state.tower.upgradePulse = 1;
  state.tower.buildAnim = 0.35; // gentle crisp snap without changing physical footprint!
  state.rings.push({
    x: GEO_TOWER_POS.x,
    y: GEO_TOWER_POS.y,
    startR: GEO_TOWER_BASE_RADIUS * 0.72,
    endR: GEO_TOWER_BASE_RADIUS * 2.55,
    lineWidth: 2.6,
    life: 0,
    maxLife: 0.48,
    color: '#5eead4',
    sides: 6,
    rotation: Math.PI / 6,
  });
  // Secondary hairline echo ring
  state.rings.push({
    x: GEO_TOWER_POS.x,
    y: GEO_TOWER_POS.y,
    startR: GEO_TOWER_BASE_RADIUS * 0.9,
    endR: GEO_TOWER_BASE_RADIUS * 1.9,
    lineWidth: 1.4,
    life: 0,
    maxLife: 0.36,
    color: '#94a3b8',
  });
}

export function triggerGeoBuildAnim(state: GeoArcherState): void {
  state.tower.buildAnim = 0;
  state.tower.upgradePulse = 0.85;
  state.rings.push({
    x: GEO_TOWER_POS.x,
    y: GEO_TOWER_POS.y,
    startR: 12,
    endR: 112,
    lineWidth: 2.8,
    life: 0,
    maxLife: 0.56,
    color: '#5eead4',
    sides: 6,
    rotation: Math.PI / 6,
  });
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + Math.PI / 6;
    state.particles.push({
      x: GEO_TOWER_POS.x + Math.cos(a) * GEO_TOWER_BASE_RADIUS,
      y: GEO_TOWER_POS.y + Math.sin(a) * GEO_TOWER_BASE_RADIUS,
      vx: Math.cos(a) * 85,
      vy: Math.sin(a) * 85,
      size: 5,
      angle: a,
      spin: (i % 2 === 0 ? 1 : -1) * 4,
      life: 0,
      maxLife: 0.42,
      shape: 'shard',
      color: '#5eead4',
    });
  }
}

export function triggerGeoWave(state: GeoArcherState): void {
  const offsets = [0, 0.055, 0.11, 0.165];
  offsets.forEach((off, idx) => {
    if (state.enemies.length >= 12) return;
    const e = makeEnemy(state.nextId++, state.spawnIndex + idx, off * 0.6);
    state.enemies.push(e);
  });
  state.spawnIndex += offsets.length;
  const start = GEO_TRACK_POINTS[0];
  state.rings.push({
    x: start.x,
    y: start.y,
    startR: 10,
    endR: 42,
    lineWidth: 2,
    life: 0,
    maxLife: 0.4,
    color: '#fb7185',
  });
}

export function spawnEnemyAtProgress(state: GeoArcherState, progress = 0): void {
  if (state.enemies.length >= 12) return;
  state.enemies.push(makeEnemy(state.nextId++, state.spawnIndex++, Math.max(0, Math.min(0.85, progress))));
}

function fireArrowVolley(state: GeoArcherState, target: GeoEnemy): void {
  const { tower } = state;
  const stats = getTowerStatsAtLevel('archer', tower.level, 'common');
  const count = (stats.arrowsPerShot ?? 1) as 1 | 2 | 3;
  const spreadDegs = getArcherSpreadAngles(count);

  const arrowSpeed = 760;
  const muzzleDist = 28;
  const muzzleX = GEO_TOWER_POS.x + Math.cos(tower.aimAngle) * muzzleDist;
  const muzzleY = GEO_TOWER_POS.y + Math.sin(tower.aimAngle) * muzzleDist;

  // Slight predictive lead on primary arrow so shots look super smart and snappy
  const distToTarget = Math.hypot(target.x - muzzleX, target.y - muzzleY);
  const flightTime = distToTarget / arrowSpeed;
  const predictedPos = samplePolylineAt(
    GEO_TRACK_METRICS,
    Math.min(0.99, target.progress + target.speed * flightTime * 0.85),
  );
  const baseAngle = Math.atan2(predictedPos.y - muzzleY, predictedPos.x - muzzleX);

  spreadDegs.forEach((deg) => {
    const rad = baseAngle + (deg * Math.PI) / 180;
    const isCenter = deg === 0;
    state.arrows.push({
      id: state.nextId++,
      x: muzzleX,
      y: muzzleY,
      vx: Math.cos(rad) * arrowSpeed,
      vy: Math.sin(rad) * arrowSpeed,
      angle: rad,
      damage: stats.damage,
      age: 0,
      maxAge: 1.05,
      targetId: isCenter ? target.id : null,
      trail: [{ x: muzzleX, y: muzzleY }],
      alive: true,
      isBonusSpread: !isCenter,
    });
    tower.arrowsFired += 1;
  });

  // Crisp muzzle burst & bow tip sparks
  state.flashes.push({
    x: muzzleX,
    y: muzzleY,
    angle: baseAngle,
    life: 0,
    maxLife: 0.16,
    arrowCount: count,
  });

  state.rings.push({
    x: muzzleX,
    y: muzzleY,
    startR: 4,
    endR: 20 + count * 3,
    lineWidth: 1.6,
    life: 0,
    maxLife: 0.18,
    color: '#5eead4',
  });

  const sparkCount = 4 + count * 2;
  for (let i = 0; i < sparkCount; i++) {
    const spread = (Math.random() - 0.5) * 0.9;
    const spd = 90 + Math.random() * 140;
    state.particles.push({
      x: muzzleX,
      y: muzzleY,
      vx: Math.cos(baseAngle + spread) * spd,
      vy: Math.sin(baseAngle + spread) * spd,
      size: 2.2 + Math.random() * 2.2,
      angle: baseAngle + spread,
      spin: 0,
      life: 0,
      maxLife: 0.18 + Math.random() * 0.14,
      shape: 'line',
      color: i % 2 === 0 ? '#5eead4' : '#f8fafc',
    });
  }

  tower.recoilOffset = 8.5;
  tower.drawProgress = 0;
  tower.stringVibTime = 0;
  tower.phase = 'release';
  tower.cooldown = 1 / stats.fireRate;
}

export function stepGeoArcher(
  state: GeoArcherState,
  rawDt: number,
  onSound?: (event: GeoSoundEvent) => void,
): void {
  const dt = Math.min(0.05, Math.max(0.001, rawDt));
  state.elapsed += dt;
  const { tower } = state;

  // Smooth tower construct drop-in & upgrade glow decay
  tower.buildAnim = Math.min(1, tower.buildAnim + dt * 2.6);
  tower.upgradePulse = Math.max(0, tower.upgradePulse - dt * 1.9);
  tower.recoilOffset = Math.max(0, tower.recoilOffset - dt * 42);
  tower.stringVibTime += dt;
  tower.radarAngle = (tower.radarAngle + dt * 1.65) % (Math.PI * 2);

  // Automatic ambient enemy stream so the arena stays continuously alive
  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0 && state.enemies.length < 6) {
    state.enemies.push(makeEnemy(state.nextId++, state.spawnIndex++, 0));
    state.spawnTimer = 1.45;
  }

  // Advance geometric enemies smoothly along the rounded track
  const survivors: GeoEnemy[] = [];
  for (const e of state.enemies) {
    e.progress += e.speed * dt;
    e.hitFlash = Math.max(0, e.hitFlash - dt * 5.2);
    e.scalePunch = Math.max(0, e.scalePunch - dt * 6.0);
    if (e.progress >= 1) {
      const end = GEO_TRACK_POINTS[GEO_TRACK_POINTS.length - 1];
      state.rings.push({
        x: end.x,
        y: end.y,
        startR: 10,
        endR: 38,
        lineWidth: 2,
        life: 0,
        maxLife: 0.36,
        color: '#38bdf8',
      });
      onSound?.('leak');
      continue;
    }
    const pos = samplePolylineAt(GEO_TRACK_METRICS, e.progress);
    const ahead = samplePolylineAt(GEO_TRACK_METRICS, Math.min(1, e.progress + 0.012));
    e.x = pos.x;
    e.y = pos.y;
    e.angle = Math.atan2(ahead.y - pos.y, ahead.x - pos.x);
    survivors.push(e);
  }
  state.enemies = survivors;

  // Target acquisition: pick enemy farthest along track inside range
  const range = getGeoTowerRange(tower.level);
  let target: GeoEnemy | null = null;
  for (const e of state.enemies) {
    const dist = Math.hypot(e.x - GEO_TOWER_POS.x, e.y - GEO_TOWER_POS.y);
    if (dist <= range) {
      if (!target || e.progress > target.progress) {
        target = e;
      }
    }
  }

  tower.cooldown = Math.max(0, tower.cooldown - dt);

  if (target) {
    tower.lockedEnemyId = target.id;
    const desiredAngle = Math.atan2(target.y - GEO_TOWER_POS.y, target.x - GEO_TOWER_POS.x);
    const delta = normalizeAngleDiff(tower.aimAngle, desiredAngle);
    const turnRate = 10.5 * dt;
    tower.aimAngle += Math.abs(delta) <= turnRate ? delta : Math.sign(delta) * turnRate;

    const stats = getTowerStatsAtLevel('archer', tower.level, 'common');
    const shotInterval = 1 / stats.fireRate;
    const drawWindow = Math.min(0.46, shotInterval * 0.68);

    if (tower.cooldown <= drawWindow) {
      tower.phase = 'draw';
      const rawT = 1 - tower.cooldown / drawWindow;
      // Smooth ease-out tension curve as archer draws the string taut
      tower.drawProgress = 1 - Math.pow(1 - Math.max(0, Math.min(1, rawT)), 2.2);
    } else if (tower.stringVibTime < 0.16) {
      tower.phase = 'release';
      tower.drawProgress = 0;
    } else {
      tower.phase = 'lock';
      tower.drawProgress = Math.max(0, tower.drawProgress - dt * 5);
    }

    if (tower.cooldown <= 0 && Math.abs(delta) < 0.16) {
      fireArrowVolley(state, target);
      onSound?.('twang');
    }
  } else {
    tower.lockedEnemyId = null;
    tower.phase = 'idle';
    tower.drawProgress = Math.max(0, tower.drawProgress - dt * 4.5);
    // Gentle radar-like sweep scan across the track when idle
    const scanTarget = Math.sin(state.elapsed * 0.72) * 0.95 - 0.15;
    tower.aimAngle += normalizeAngleDiff(tower.aimAngle, scanTarget) * Math.min(1, dt * 2.2);
  }

  // Advance arrows & check impacts
  for (const arrow of state.arrows) {
    if (!arrow.alive) continue;
    arrow.age += dt;
    if (arrow.age >= arrow.maxAge) {
      arrow.alive = false;
      continue;
    }

    // Gentle soft homing for the center arrow so moving scouts feel crisp
    if (arrow.targetId !== null) {
      const homingTarget = state.enemies.find((e) => e.id === arrow.targetId);
      if (homingTarget) {
        const speed = Math.hypot(arrow.vx, arrow.vy);
        const desired = Math.atan2(homingTarget.y - arrow.y, homingTarget.x - arrow.x);
        const diff = normalizeAngleDiff(arrow.angle, desired);
        arrow.angle += diff * Math.min(1, dt * 5.2);
        arrow.vx = Math.cos(arrow.angle) * speed;
        arrow.vy = Math.sin(arrow.angle) * speed;
      }
    }

    arrow.x += arrow.vx * dt;
    arrow.y += arrow.vy * dt;
    arrow.trail.push({ x: arrow.x, y: arrow.y });
    if (arrow.trail.length > 10) arrow.trail.shift();

    // Check out of bounds
    if (arrow.x < -30 || arrow.x > GEO_ARENA_W + 30 || arrow.y < -30 || arrow.y > GEO_ARENA_H + 30) {
      arrow.alive = false;
      continue;
    }

    // Check enemy collision
    for (const enemy of state.enemies) {
      if (enemy.hp <= 0) continue;
      const dist = Math.hypot(arrow.x - enemy.x, arrow.y - enemy.y);
      if (dist <= enemy.radius + 7) {
        arrow.alive = false;
        enemy.hp -= arrow.damage;
        enemy.hitFlash = 1;
        enemy.scalePunch = 1;
        state.hitCount += 1;

        // Crisp spark burst opposite arrow direction
        for (let i = 0; i < 6; i++) {
          const a = arrow.angle + Math.PI + (Math.random() - 0.5) * 1.4;
          const spd = 70 + Math.random() * 145;
          state.particles.push({
            x: arrow.x,
            y: arrow.y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            size: 2.2 + Math.random() * 2.2,
            angle: a,
            spin: 0,
            life: 0,
            maxLife: 0.22 + Math.random() * 0.14,
            shape: 'line',
            color: i < 3 ? '#5eead4' : '#f8fafc',
          });
        }

        state.pops.push({
          id: state.nextId++,
          x: enemy.x + (Math.random() - 0.5) * 14,
          y: enemy.y - enemy.radius - 16,
          vy: -44,
          text: `-${arrow.damage}`,
          life: 0,
          maxLife: 0.56,
          color: '#f8fafc',
        });

        if (enemy.hp <= 0) {
          tower.kills += 1;
          state.rings.push({
            x: enemy.x,
            y: enemy.y,
            startR: enemy.radius * 0.6,
            endR: enemy.radius * 2.7,
            lineWidth: 2.2,
            life: 0,
            maxLife: 0.34,
            color: enemy.colorKey === 'coral' ? '#fb7185' : enemy.colorKey === 'amber' ? '#fbbf24' : enemy.colorKey === 'teal' ? '#38bdf8' : '#a78bfa',
            sides: enemy.shape === 'hex' ? 6 : enemy.shape === 'square' ? 4 : undefined,
            rotation: enemy.angle,
          });
          for (let i = 0; i < 11; i++) {
            const a = (i / 11) * Math.PI * 2 + Math.random() * 0.4;
            const spd = 55 + Math.random() * 140;
            state.particles.push({
              x: enemy.x,
              y: enemy.y,
              vx: Math.cos(a) * spd,
              vy: Math.sin(a) * spd,
              size: 4 + Math.random() * 4.5,
              angle: Math.random() * Math.PI,
              spin: (Math.random() - 0.5) * 9,
              life: 0,
              maxLife: 0.36 + Math.random() * 0.22,
              shape: 'poly',
              color: enemy.colorKey === 'coral' ? '#fb7185' : enemy.colorKey === 'amber' ? '#fbbf24' : enemy.colorKey === 'teal' ? '#38bdf8' : '#a78bfa',
            });
          }
          onSound?.('kill');
        } else {
          onSound?.('hit');
        }
        break;
      }
    }
  }

  state.enemies = state.enemies.filter((e) => e.hp > 0);
  state.arrows = state.arrows.filter((a) => a.alive);

  // Update visual FX
  for (const p of state.particles) {
    p.life += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.pow(0.18, dt);
    p.vy *= Math.pow(0.18, dt);
    p.angle += p.spin * dt;
  }
  state.particles = state.particles.filter((p) => p.life < p.maxLife);

  for (const r of state.rings) r.life += dt;
  state.rings = state.rings.filter((r) => r.life < r.maxLife);

  for (const f of state.flashes) f.life += dt;
  state.flashes = state.flashes.filter((f) => f.life < f.maxLife);

  for (const pop of state.pops) {
    pop.life += dt;
    pop.y += pop.vy * dt;
    pop.vy *= Math.pow(0.28, dt);
  }
  state.pops = state.pops.filter((pop) => pop.life < pop.maxLife);
}
