import {
  getArcherSpreadAngles,
  measurePolyline,
  samplePolylineAt,
  type Point2D,
  type PolylineMetrics,
} from './roadMotion';
import {
  getTowerStatsAtLevel,
  type TowerRarityId,
  type TowerTypeId,
} from './towerData';
import { getTowerMuzzleOffset } from './pixelTowers';
import {
  REAL_TOTAL_STAGES,
  getRealStageConfig,
  getResolvedMapLayout,
} from './realCampaignData';

/**
 * Pure simulation engine driving all 3 clean flat-vector SVG towers simultaneously:
 * - archer (Tháp Cung): straight 1 -> 2 -> 3 arrows
 * - cannon (Tháp Bom): arcing bomb with AoE splash explosion
 * - mage   (Tháp Phép): glowing arcane bolt with rune impact burst
 *
 * Strictly fixed physical tower footprint across all levels (1..3) and rarities.
 */

export const TRIO_ARENA_W = 1000;
export const TRIO_ARENA_H = 560;

// Lower scenic path crossing the painted wooden plank bridge over the blue brook
export const TRIO_TRACK_LOWER: readonly Point2D[] = [
  { x: 52, y: 266 },
  { x: 135, y: 266 },
  { x: 162, y: 342 },
  { x: 238, y: 396 },
  { x: 356, y: 412 },
  { x: 492, y: 426 },
  { x: 620, y: 424 },
  { x: 745, y: 378 },
  { x: 830, y: 326 },
  { x: 860, y: 264 },
  { x: 944, y: 264 },
];

// Upper village path sweeping below the cottages & windmill
export const TRIO_TRACK_UPPER: readonly Point2D[] = [
  { x: 52, y: 266 },
  { x: 135, y: 266 },
  { x: 180, y: 202 },
  { x: 276, y: 154 },
  { x: 400, y: 146 },
  { x: 560, y: 146 },
  { x: 715, y: 154 },
  { x: 805, y: 200 },
  { x: 860, y: 264 },
  { x: 944, y: 264 },
];

// Default alias retained for compatibility
export const TRIO_TRACK_POINTS: readonly Point2D[] = TRIO_TRACK_LOWER;

export const TRIO_TRACK_METRICS_LOWER: PolylineMetrics = measurePolyline(TRIO_TRACK_LOWER);
export const TRIO_TRACK_METRICS_UPPER: PolylineMetrics = measurePolyline(TRIO_TRACK_UPPER);
export const TRIO_TRACK_METRICS: PolylineMetrics = TRIO_TRACK_METRICS_LOWER;

export interface TrioTowerSlotDef {
  slotIndex: number;
  typeId: TowerTypeId;
  x: number;
  y: number;
}

// Precisely calibrated to the 3 sunlit flat grassy clearings inside the village loop
export const TRIO_TOWER_SLOTS: readonly TrioTowerSlotDef[] = [
  { slotIndex: 0, typeId: 'archer', x: 282, y: 248 },
  { slotIndex: 1, typeId: 'cannon', x: 496, y: 256 },
  { slotIndex: 2, typeId: 'mage', x: 710, y: 248 },
];

export type TrioLaneId = 'upper' | 'lower';
export type TrioEnemyColor = 'coral' | 'amber' | 'teal' | 'violet';

export interface TrioEnemy {
  id: number;
  lane: TrioLaneId;
  progress: number;
  x: number;
  y: number;
  angle: number;
  hp: number;
  maxHp: number;
  speed: number;
  hitFlash: number;
  scalePunch: number;
  knockback: number;
  hitShake: number;
  spawnAnim: number; // 0 -> 1 elastic emerge
  walkCycle: number; // radians advancing smoothly with movement
  lastStepIndex: number;
  rewardGold: number;
  colorKey: TrioEnemyColor;
  wobblePhase: number;
  isBoss?: boolean;
}

export interface TrioDyingEnemy {
  id: number;
  x: number;
  y: number;
  dir: 1 | -1;
  colorKey: TrioEnemyColor;
  age: number;
  duration: number;
  vx: number;
  vy: number;
  spinDir: 1 | -1;
  isBoss?: boolean;
}

export interface TrioEnemyPose {
  offsetX: number;
  offsetY: number;
  scaleX: number;
  scaleY: number;
  tiltDeg: number;
  shadowScale: number;
  opacity: number;
  crystalPulse: number;
}

export type TrioProjectileKind = 'arrow' | 'bomb' | 'magic';

export interface TrioProjectile {
  id: number;
  kind: TrioProjectileKind;
  rarity: TowerRarityId;
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  angle: number;
  progress: number;
  duration: number;
  arcHeight: number;
  damage: number;
  splashRadius: number;
  targetId: number | null;
  alive: boolean;
}

export interface TrioBlast {
  id: number;
  kind: 'explosion' | 'magic' | 'spark' | 'stomp' | 'death' | 'spawn';
  rarity: TowerRarityId;
  x: number;
  y: number;
  radius: number;
  age: number;
  duration: number;
  color?: string;
}

export interface TrioParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  gravity?: number;
}

export interface TrioDamagePop {
  id: number;
  x: number;
  y: number;
  vy: number;
  text: string;
  life: number;
  maxLife: number;
  color: string;
}

export interface TrioTowerState {
  slotIndex: number;
  typeId: TowerTypeId;
  rarity: TowerRarityId;
  level: 1 | 2 | 3;
  facing: 1 | -1; // character facing direction (-1 = left / behind, +1 = right / ahead)
  aimAngle: number; // radians
  drawProgress: number; // 0..1 charge / draw cycle
  attackProgress: number; // -1 when idle/drawing, 0..1 while playing 15-frame attack sequence
  attackAnimAge: number;
  attackAnimDuration: number;
  cooldown: number;
  recoilOffset: number;
  stringVibTime: number;
  buildAnim: number; // 0..1 elastic settle
  upgradePulse: number; // 0..1 glow burst
  muzzleFlash: number; // 0..1 brief flash (cannon/mage)
  lockedEnemyId: number | null;
  phase: 'idle' | 'lock' | 'draw' | 'release';
  shotsFired: number;
  kills: number;
}

export type TrioSoundEvent = 'twang' | 'boom' | 'cast' | 'hit' | 'kill' | 'upgrade' | 'build';

export const DEFAULT_PLAYER_HP = 20;

export interface TrioSimState {
  nextId: number;
  elapsed: number;
  stage: number;
  hasPath: boolean;
  playerHp: number;
  maxPlayerHp: number;
  activeSlots: readonly [TrioTowerSlotDef, TrioTowerSlotDef, TrioTowerSlotDef];
  lowerMetrics: PolylineMetrics;
  upperMetrics?: PolylineMetrics;
  towers: [TrioTowerState, TrioTowerState, TrioTowerState];
  enemies: TrioEnemy[];
  dyingEnemies: TrioDyingEnemy[];
  projectiles: TrioProjectile[];
  blasts: TrioBlast[];
  particles: TrioParticle[];
  pops: TrioDamagePop[];
  castleFlash: number;
  spawnTimer: number;
  spawnIndex: number;
  totalHits: number;
}

const ENEMY_BURST_COLOR: Record<TrioEnemyColor, string> = {
  coral: '#f06c5b',
  amber: '#e39b3d',
  teal: '#4d9fb5',
  violet: '#a855f7',
};

const ENEMY_GAIT_RATE: Record<TrioEnemyColor, number> = {
  coral: 7.4,  // bouncy jelly hop
  amber: 11.2, // brisk goblin scurry
  teal: 7.2,   // sturdy orc march
  violet: 4.8, // heavy golem stomp
};

/**
 * Pure per-archetype procedural animation evaluator for AI enemies:
 * - coral (Slime): tall-stretch / flat-squash jelly bounce + gentle air lean
 * - amber (Goblin): snappy forward-rocking run + brisk double-step hop
 * - teal  (Orc): steady armored march waddle + crisp footfall settle
 * - violet (Golem): heavy lumbering stride + deep stomp compression + crystal pulse
 */
export function evalEnemyPose(e: TrioEnemy, elapsed: number): TrioEnemyPose {
  const s = Math.max(0, Math.min(1, e.spawnAnim));
  // Elastic ease-out on emerge from spawn gate
  const spawnScale =
    s >= 1
      ? 1
      : 1 - Math.pow(2, -9 * s) * Math.cos(s * Math.PI * 2.2) * 0.45;
  const opacity = s >= 0.25 ? 1 : s / 0.25;

  const wave = Math.sin(e.walkCycle);
  const absWave = Math.abs(wave);
  const strideCos = Math.cos(e.walkCycle);

  let hopY = 0;
  let stretchY = 1;
  let squashX = 1;
  let tiltDeg = 0;

  if (e.colorKey === 'coral') {
    // Slime: dramatic jelly bounce!
    hopY = absWave * 10.5;
    stretchY = absWave > 0.35 ? 1 + (absWave - 0.35) * 0.32 : 0.82 + absWave * 0.52;
    squashX = 1 / Math.sqrt(stretchY);
    tiltDeg = strideCos * 6.5;
  } else if (e.colorKey === 'amber') {
    // Goblin: brisk scurrying lean + quick lively hop!
    hopY = absWave * 7.2;
    stretchY = 0.94 + absWave * 0.14;
    squashX = 1 / Math.sqrt(stretchY);
    tiltDeg = 4.5 + wave * 9.5;
  } else if (e.colorKey === 'teal') {
    // Orc: sturdy marching waddle!
    hopY = absWave * 4.4;
    stretchY = 0.95 + absWave * 0.09;
    squashX = 1 / Math.sqrt(stretchY);
    tiltDeg = wave * 6.5;
  } else {
    // Golem: heavy stomping pause + deep impact dip!
    const stompPhase = Math.pow(absWave, 0.72);
    hopY = stompPhase * 5.2;
    stretchY = absWave < 0.28 ? 0.88 + absWave * 0.42 : 1.0 + (absWave - 0.28) * 0.11;
    squashX = 1 / Math.sqrt(stretchY);
    tiltDeg = wave * 4.2 + strideCos * 2.1;
  }

  // Hit recoil squash + shake
  const punch = e.scalePunch;
  const hitScaleX = 1 + punch * 0.26;
  const hitScaleY = 1 / Math.sqrt(hitScaleX);
  const shakeX = e.hitShake > 0.02 ? Math.sin(elapsed * 72 + e.id) * e.hitShake * 4.8 : 0;

  return {
    offsetX: shakeX - e.knockback * Math.cos(e.angle) * 0.9,
    offsetY: -hopY - e.knockback * Math.sin(e.angle) * 0.25,
    scaleX: spawnScale * squashX * hitScaleX,
    scaleY: spawnScale * stretchY * hitScaleY,
    tiltDeg: tiltDeg - punch * 8,
    shadowScale: Math.max(0.68, (1.06 - hopY * 0.032) * spawnScale),
    opacity,
    crystalPulse: 0.55 + Math.sin(elapsed * 4.2 + e.wobblePhase) * 0.35 + punch * 0.4,
  };
}

export function getTrioTowerRange(
  typeId: TowerTypeId,
  level: 1 | 2 | 3,
  rarity: TowerRarityId,
): number {
  const stats = getTowerStatsAtLevel(typeId, level, rarity);
  return Math.round(stats.range * 1.18);
}

function normalizeAngle(from: number, to: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function buildActiveSlots(
  towerSlots: readonly [Point2D, Point2D, Point2D],
): readonly [TrioTowerSlotDef, TrioTowerSlotDef, TrioTowerSlotDef] {
  return [
    { slotIndex: 0, typeId: 'archer', x: towerSlots[0].x, y: towerSlots[0].y },
    { slotIndex: 1, typeId: 'cannon', x: towerSlots[1].x, y: towerSlots[1].y },
    { slotIndex: 2, typeId: 'mage', x: towerSlots[2].x, y: towerSlots[2].y },
  ];
}

function getMetricsForLane(state: TrioSimState, lane: TrioLaneId): PolylineMetrics {
  if (lane === 'upper' && state.upperMetrics) return state.upperMetrics;
  return state.lowerMetrics;
}

function makeEnemy(
  state: TrioSimState,
  slot: number,
  startProgress = 0,
  preSpawned = false,
  laneOverride?: TrioLaneId,
  isBoss = false,
): TrioEnemy {
  const presets: ReadonlyArray<{ hp: number; speed: number; colorKey: TrioEnemyColor; gold: number }> = [
    { hp: 85, speed: 0.064, colorKey: 'coral', gold: 10 },
    { hp: 62, speed: 0.078, colorKey: 'amber', gold: 12 },
    { hp: 130, speed: 0.056, colorKey: 'teal', gold: 18 },
    { hp: 175, speed: 0.05, colorKey: 'violet', gold: 30 },
  ];
  const stageCfg = getRealStageConfig(state.stage);
  const tpl = presets[slot % presets.length];
  const rawLane: TrioLaneId = isBoss
    ? 'lower'
    : (laneOverride ?? (slot % 2 === 0 ? 'lower' : 'upper'));
  const lane: TrioLaneId = state.upperMetrics ? rawLane : 'lower';
  const metrics = getMetricsForLane(state, lane);
  const pos = samplePolylineAt(metrics, startProgress);
  const ahead = samplePolylineAt(metrics, Math.min(1, startProgress + 0.01));
  const id = state.nextId++;

  if (isBoss) {
    const bossHp = Math.round(420 * stageCfg.hpMultiplier);
    const bossGold = state.stage === 50 ? 500 : state.stage === 35 ? 250 : 150;
    return {
      id,
      lane,
      progress: startProgress,
      x: pos.x,
      y: pos.y,
      angle: Math.atan2(ahead.y - pos.y, ahead.x - pos.x),
      hp: bossHp,
      maxHp: bossHp,
      speed: 0.036 * stageCfg.speedMultiplier,
      hitFlash: 0,
      scalePunch: 0,
      knockback: 0,
      hitShake: 0,
      spawnAnim: preSpawned ? 1 : 0,
      walkCycle: 0,
      lastStepIndex: 0,
      rewardGold: bossGold,
      colorKey: 'violet',
      wobblePhase: 0,
      isBoss: true,
    };
  }

  const scaledHp = Math.round(tpl.hp * stageCfg.hpMultiplier);
  return {
    id,
    lane,
    progress: startProgress,
    x: pos.x,
    y: pos.y,
    angle: Math.atan2(ahead.y - pos.y, ahead.x - pos.x),
    hp: scaledHp,
    maxHp: scaledHp,
    speed: tpl.speed * stageCfg.speedMultiplier,
    hitFlash: 0,
    scalePunch: 0,
    knockback: 0,
    hitShake: 0,
    spawnAnim: preSpawned ? 1 : 0,
    walkCycle: (id * 1.35) % (Math.PI * 2),
    lastStepIndex: 0,
    rewardGold: tpl.gold,
    colorKey: tpl.colorKey,
    wobblePhase: (id * 1.6) % (Math.PI * 2),
  };
}

function makeTower(slotIndex: number, typeId: TowerTypeId): TrioTowerState {
  return {
    slotIndex,
    typeId,
    rarity: 'common',
    level: 1,
    facing: 1,
    aimAngle: 0,
    drawProgress: 0,
    attackProgress: -1,
    attackAnimAge: 0,
    attackAnimDuration: 0.45,
    cooldown: 0.28 + slotIndex * 0.16,
    recoilOffset: 0,
    stringVibTime: 1,
    buildAnim: 0,
    upgradePulse: 0,
    muzzleFlash: 0,
    lockedEnemyId: null,
    phase: 'idle',
    shotsFired: 0,
    kills: 0,
  };
}

function seedStageEnemies(state: TrioSimState): void {
  const stageCfg = getRealStageConfig(state.stage);
  state.enemies = [];
  state.dyingEnemies = [];
  state.projectiles = [];
  state.blasts = [];
  state.particles = [];
  state.pops = [];
  state.castleFlash = 0;
  state.spawnTimer = 1.05;

  if (!state.hasPath) {
    state.spawnIndex = 0;
    return;
  }

  if (stageCfg.isBoss) {
    // Spawn the giant crowned Boss Golem prominently plus 3 escorts!
    state.enemies.push(
      makeEnemy(state, 3, 0.22, true, 'lower', true),
      makeEnemy(state, 0, 0.68, true, state.upperMetrics ? 'upper' : 'lower'),
      makeEnemy(state, 1, 0.46, true, 'lower'),
      makeEnemy(state, 2, 0.36, true, state.upperMetrics ? 'upper' : 'lower'),
    );
  } else if (state.upperMetrics) {
    state.enemies.push(
      makeEnemy(state, 0, 0.72, true, 'lower'),
      makeEnemy(state, 1, 0.48, true, 'lower'),
      makeEnemy(state, 2, 0.24, true, 'upper'),
      makeEnemy(state, 3, 0.56, true, 'upper'),
    );
  } else {
    state.enemies.push(
      makeEnemy(state, 0, 0.72, true, 'lower'),
      makeEnemy(state, 1, 0.52, true, 'lower'),
      makeEnemy(state, 2, 0.34, true, 'lower'),
      makeEnemy(state, 3, 0.16, true, 'lower'),
    );
  }
  state.spawnIndex = 4;
}

const FALLBACK_EMPTY_METRICS: PolylineMetrics = measurePolyline([
  { x: 64, y: 274 },
  { x: 936, y: 274 },
]);

export function resetTrioHp(state: TrioSimState): void {
  state.playerHp = state.maxPlayerHp;
  state.castleFlash = 0;
}

export function createTrioSimState(initialStage = 1): TrioSimState {
  const layout = getResolvedMapLayout(initialStage);
  const hasPath = layout.lowerLane.length >= 2;
  const hasUpper = Boolean(layout.upperLane && layout.upperLane.length >= 2);
  const state: TrioSimState = {
    nextId: 1,
    elapsed: 0,
    stage: layout.stageCfg.stage,
    hasPath,
    playerHp: DEFAULT_PLAYER_HP,
    maxPlayerHp: DEFAULT_PLAYER_HP,
    activeSlots: buildActiveSlots(layout.towerSlots),
    lowerMetrics: hasPath ? measurePolyline(layout.lowerLane) : FALLBACK_EMPTY_METRICS,
    upperMetrics: hasUpper && layout.upperLane ? measurePolyline(layout.upperLane) : undefined,
    towers: [
      makeTower(0, 'archer'),
      makeTower(1, 'cannon'),
      makeTower(2, 'mage'),
    ],
    enemies: [],
    dyingEnemies: [],
    projectiles: [],
    blasts: [],
    particles: [],
    pops: [],
    castleFlash: 0,
    spawnTimer: 0.9,
    spawnIndex: 0,
    totalHits: 0,
  };

  seedStageEnemies(state);
  return state;
}

export function switchTrioStage(state: TrioSimState, stage: number): void {
  const clamped = Math.max(1, Math.min(REAL_TOTAL_STAGES, Math.floor(stage)));
  const layout = getResolvedMapLayout(clamped);
  const hasPath = layout.lowerLane.length >= 2;
  const hasUpper = Boolean(layout.upperLane && layout.upperLane.length >= 2);
  state.stage = layout.stageCfg.stage;
  state.hasPath = hasPath;
  state.playerHp = state.maxPlayerHp;
  state.activeSlots = buildActiveSlots(layout.towerSlots);
  state.lowerMetrics = hasPath ? measurePolyline(layout.lowerLane) : FALLBACK_EMPTY_METRICS;
  state.upperMetrics = hasUpper && layout.upperLane ? measurePolyline(layout.upperLane) : undefined;

  for (let i = 0; i < state.towers.length; i++) {
    const tower = state.towers[i];
    tower.cooldown = 0.25 + i * 0.14;
    tower.drawProgress = 0;
    tower.lockedEnemyId = null;
    tower.buildAnim = 0.45;
    tower.upgradePulse = 0.7;
    tower.phase = 'idle';
  }

  seedStageEnemies(state);
}

export function setTrioTowerLevel(
  state: TrioSimState,
  slotIndex: number,
  level: 1 | 2 | 3,
): void {
  const tower = state.towers[slotIndex];
  if (!tower || tower.level === level) return;
  tower.level = level;
  tower.upgradePulse = 1;
  tower.buildAnim = 0.42;
}

export function setTrioTowerRarity(
  state: TrioSimState,
  slotIndex: number,
  rarity: TowerRarityId,
): void {
  const tower = state.towers[slotIndex];
  if (!tower || tower.rarity === rarity) return;
  tower.rarity = rarity;
  tower.upgradePulse = 1;
  tower.buildAnim = 0.48;
}

export function triggerTrioRebuild(state: TrioSimState, slotIndex: number): void {
  const tower = state.towers[slotIndex];
  if (!tower) return;
  tower.buildAnim = 0;
  tower.upgradePulse = 0.95;
}

export function triggerTrioWave(state: TrioSimState): void {
  if (!state.hasPath) return;
  const stageCfg = getRealStageConfig(state.stage);
  const hasBossAlive = state.enemies.some((e) => e.isBoss);
  if (stageCfg.isBoss && !hasBossAlive && state.enemies.length < 12) {
    state.enemies.push(makeEnemy(state, 3, 0.02, false, 'lower', true));
  }
  const starts = [0, 0.05, 0.1, 0.15];
  starts.forEach((p, idx) => {
    if (state.enemies.length >= 12) return;
    state.enemies.push(makeEnemy(state, state.spawnIndex + idx, p * 0.65));
  });
  state.spawnIndex += starts.length;
}

export function spawnTrioEnemy(state: TrioSimState): void {
  if (!state.hasPath || state.enemies.length >= 12) return;
  state.enemies.push(makeEnemy(state, state.spawnIndex++, 0));
}

function getRarityBurstColor(rarity: TowerRarityId, fallback: string): string {
  if (rarity === 'legendary') return '#fbbf24';
  if (rarity === 'epic') return '#c084fc';
  if (rarity === 'rare') return '#38bdf8';
  if (rarity === 'uncommon') return '#4ade80';
  return fallback;
}

function fireTower(
  state: TrioSimState,
  tower: TrioTowerState,
  slot: TrioTowerSlotDef,
  target: TrioEnemy,
  onSound?: (ev: TrioSoundEvent) => void,
): void {
  const stats = getTowerStatsAtLevel(tower.typeId, tower.level, tower.rarity);
  // Immediately face the enemy so even fast crossovers spawn arrows from the correct side!
  const facing: 1 | -1 = target.x >= slot.x ? 1 : -1;
  tower.facing = facing;
  const muzzleOff = getTowerMuzzleOffset(tower.typeId, facing);
  const muzzleX = slot.x + muzzleOff.dx;
  const muzzleY = slot.y + muzzleOff.dy;

  if (tower.typeId === 'archer') {
    const count = (stats.arrowsPerShot ?? 1) as 1 | 2 | 3;
    const spreads = getArcherSpreadAngles(count);
    const leadIdx = Math.floor(spreads.length / 2);
    const baseDx = target.x - muzzleX;
    const baseDy = target.y - 8 - muzzleY;
    const baseAngle = Math.atan2(baseDy, baseDx);
    const dist = Math.max(24, Math.hypot(baseDx, baseDy));

    spreads.forEach((deg, idx) => {
      const a = baseAngle + (deg * Math.PI) / 180;
      const tx = muzzleX + Math.cos(a) * dist;
      const ty = muzzleY + Math.sin(a) * dist;
      state.projectiles.push({
        id: state.nextId++,
        kind: 'arrow',
        rarity: tower.rarity,
        x: muzzleX,
        y: muzzleY,
        startX: muzzleX,
        startY: muzzleY,
        targetX: tx,
        targetY: ty,
        angle: a,
        progress: 0,
        duration: Math.max(0.18, Math.min(0.34, dist / 760)),
        arcHeight: 10,
        damage: stats.damage,
        splashRadius: 0,
        // Ensure EVERY level (1, 2, AND 3) tracks the moving target cleanly!
        targetId: idx === leadIdx ? target.id : null,
        alive: true,
      });
      tower.shotsFired += 1;
    });
    tower.recoilOffset = 6.5;
    tower.stringVibTime = 0;
    onSound?.('twang');
  } else if (tower.typeId === 'cannon') {
    const startY = muzzleY;
    state.projectiles.push({
      id: state.nextId++,
      kind: 'bomb',
      rarity: tower.rarity,
      x: muzzleX,
      y: startY,
      startX: muzzleX,
      startY,
      targetX: target.x,
      targetY: target.y - 4,
      angle: 0,
      progress: 0,
      duration: 0.56,
      arcHeight: 82,
      damage: stats.damage,
      splashRadius: stats.splashRadius ?? 58,
      targetId: target.id,
      alive: true,
    });
    tower.shotsFired += 1;
    tower.recoilOffset = 9;
    tower.muzzleFlash = 1;
    for (let i = 0; i < 4; i++) {
      state.particles.push({
        x: muzzleX,
        y: startY,
        vx: facing * (25 + Math.random() * 40) + (Math.random() - 0.5) * 24,
        vy: -18 - Math.random() * 34,
        size: 6 + Math.random() * 5,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.16,
        color: tower.rarity === 'legendary' ? '#fde68a' : '#e2e8f0',
      });
    }
    onSound?.('boom');
  } else {
    const startY = muzzleY;
    state.projectiles.push({
      id: state.nextId++,
      kind: 'magic',
      rarity: tower.rarity,
      x: muzzleX,
      y: startY,
      startX: muzzleX,
      startY,
      targetX: target.x,
      targetY: target.y - 10,
      angle: Math.atan2(target.y - startY, target.x - muzzleX),
      progress: 0,
      duration: 0.34,
      arcHeight: 24,
      damage: stats.damage,
      splashRadius: 0,
      targetId: target.id,
      alive: true,
    });
    tower.shotsFired += 1;
    tower.recoilOffset = 4;
    tower.muzzleFlash = 1;
    onSound?.('cast');
  }

  tower.drawProgress = 0;
  tower.phase = 'release';
  tower.attackAnimAge = 0;
  tower.attackAnimDuration = Math.min(0.62, Math.max(0.32, (1 / stats.fireRate) * 0.72));
  tower.attackProgress = 0.62; // jump straight to peak release/fire frame (9/10) then smoothly finish 10->14!
  tower.cooldown = 1 / stats.fireRate;
}

export function stepTrioSim(
  state: TrioSimState,
  rawDt: number,
  onSound?: (ev: TrioSoundEvent) => void,
): void {
  const dt = Math.min(0.05, Math.max(0.001, rawDt));
  state.elapsed += dt;

  // Periodic enemy stream with subtle start dust burst (disabled on blank custom stages)
  state.castleFlash = Math.max(0, state.castleFlash - dt * 3.8);
  state.spawnTimer -= dt;
  if (state.hasPath && state.spawnTimer <= 0 && state.enemies.length < 7) {
    const spawned = makeEnemy(state, state.spawnIndex++, 0, false);
    state.enemies.push(spawned);
    state.blasts.push({
      id: state.nextId++,
      kind: 'spawn',
      rarity: 'common',
      x: spawned.x + 6,
      y: spawned.y + 4,
      radius: 22,
      age: 0,
      duration: 0.34,
      color: '#f5e6c8',
    });
    state.spawnTimer = 1.55;
  }

  // Advance enemies along road with full gait cycle, footstep dust/stomps & spawn emerge
  const aliveEnemies: TrioEnemy[] = [];
  for (const e of state.enemies) {
    e.spawnAnim = Math.min(1, e.spawnAnim + dt * 3.1);
    e.progress += e.speed * dt;
    e.hitFlash = Math.max(0, e.hitFlash - dt * 5.2);
    e.scalePunch = Math.max(0, e.scalePunch - dt * 5.8);
    e.knockback = Math.max(0, e.knockback - dt * 28);
    e.hitShake = Math.max(0, e.hitShake - dt * 4.5);
    e.walkCycle += dt * (e.isBoss ? 3.5 : ENEMY_GAIT_RATE[e.colorKey]);

    // Trigger authentic footstep / bounce dust & golem shockwave on ground contact
    const stepIndex = Math.floor(e.walkCycle / Math.PI);
    if (stepIndex > e.lastStepIndex) {
      e.lastStepIndex = stepIndex;
      if (e.colorKey === 'violet') {
        // Heavy Golem ground-slam ring + pebbles
        state.blasts.push({
          id: state.nextId++,
          kind: 'stomp',
          rarity: e.isBoss ? 'legendary' : 'common',
          x: e.x,
          y: e.y + 7,
          radius: e.isBoss ? 38 : 26,
          age: 0,
          duration: e.isBoss ? 0.46 : 0.36,
          color: e.isBoss ? '#fbbf24' : '#cbd5e1',
        });
        for (let k = 0; k < 2; k++) {
          state.particles.push({
            x: e.x + (k === 0 ? -9 : 9),
            y: e.y + 5,
            vx: (k === 0 ? -1 : 1) * (18 + Math.random() * 14),
            vy: -24 - Math.random() * 16,
            size: 3.4,
            life: 0,
            maxLife: 0.34,
            color: '#94a3b8',
            gravity: 120,
          });
        }
      } else if (e.colorKey === 'coral') {
        // Subtle slime bounce ring
        state.blasts.push({
          id: state.nextId++,
          kind: 'stomp',
          rarity: 'common',
          x: e.x,
          y: e.y + 7,
          radius: 16,
          age: 0,
          duration: 0.24,
          color: '#fca5a5',
        });
      } else {
        // Brisk dust puff kicked behind goblin / orc boots
        state.particles.push({
          x: e.x - Math.cos(e.angle) * 9,
          y: e.y + 6,
          vx: -Math.cos(e.angle) * 18 + (Math.random() - 0.5) * 8,
          vy: -12 - Math.random() * 10,
          size: e.colorKey === 'teal' ? 4.8 : 3.8,
          life: 0,
          maxLife: 0.32,
          color: '#f5e6c8',
        });
      }
    }

    if (e.progress >= 1) {
      // Goal flag breach: subtract player HP (-1 normal, -5 Boss) + flash/pop!
      const dmg = e.isBoss ? 5 : 1;
      state.playerHp = Math.max(0, state.playerHp - dmg);
      state.castleFlash = 1;
      state.blasts.push({
        id: state.nextId++,
        kind: 'spawn',
        rarity: 'common',
        x: e.x,
        y: e.y - 4,
        radius: e.isBoss ? 40 : 30,
        age: 0,
        duration: 0.42,
        color: '#ef4444',
      });
      state.pops.push({
        id: state.nextId++,
        x: e.x - 10,
        y: e.y - 48,
        vy: -44,
        text: `-${dmg} ❤`,
        life: 0,
        maxLife: 0.85,
        color: '#ff5252',
      });
      continue;
    }
    const metrics = getMetricsForLane(state, e.lane);
    const pos = samplePolylineAt(metrics, e.progress);
    const ahead = samplePolylineAt(metrics, Math.min(1, e.progress + 0.01));
    e.x = pos.x;
    e.y = pos.y;
    e.angle = Math.atan2(ahead.y - pos.y, ahead.x - pos.x);
    aliveEnemies.push(e);
  }
  state.enemies = aliveEnemies;

  // Update each of the 3 towers
  for (let i = 0; i < state.towers.length; i++) {
    const tower = state.towers[i];
    const slot = state.activeSlots[i];
    tower.buildAnim = Math.min(1, tower.buildAnim + dt * 2.8);
    tower.upgradePulse = Math.max(0, tower.upgradePulse - dt * 1.9);
    tower.recoilOffset = Math.max(0, tower.recoilOffset - dt * 36);
    tower.muzzleFlash = Math.max(0, tower.muzzleFlash - dt * 6.5);
    tower.stringVibTime += dt;
    tower.cooldown = Math.max(0, tower.cooldown - dt);

    const range = getTrioTowerRange(tower.typeId, tower.level, tower.rarity);
    let target: TrioEnemy | null = null;
    for (const e of state.enemies) {
      const dist = Math.hypot(e.x - slot.x, e.y - slot.y);
      if (dist <= range) {
        if (!target || e.progress > target.progress) target = e;
      }
    }

    if (tower.attackProgress >= 0) {
      tower.attackAnimAge += dt;
      const followDuration = Math.max(0.18, tower.attackAnimDuration * 0.42);
      const nextProg = 0.62 + (tower.attackAnimAge / followDuration) * 0.38;
      if (nextProg >= 1) {
        tower.attackProgress = -1;
      } else {
        tower.attackProgress = nextProg;
      }
    }

    if (target) {
      tower.lockedEnemyId = target.id;
      // Rotate character immediately to face enemy whether ahead or behind the tower!
      tower.facing = target.x >= slot.x ? 1 : -1;
      const desired = Math.atan2(target.y - (slot.y - 36), target.x - slot.x);
      tower.aimAngle += normalizeAngle(tower.aimAngle, desired) * Math.min(1, dt * 16);

      const stats = getTowerStatsAtLevel(tower.typeId, tower.level, tower.rarity);
      const drawWindow = Math.min(0.55, (1 / stats.fireRate) * 0.72);
      if (tower.cooldown <= drawWindow) {
        tower.phase = 'draw';
        const rawT = 1 - tower.cooldown / drawWindow;
        tower.drawProgress = 1 - Math.pow(1 - Math.max(0, Math.min(1, rawT)), 1.6);
        // Smoothly drive 15-frame attack windup (frames 0..9)
        if (tower.attackProgress < 0) {
          // Handled via drawProgress in resolveTowerAnimFrame
        }
      } else if (tower.stringVibTime < 0.22) {
        tower.phase = 'release';
        tower.drawProgress = 0;
      } else {
        tower.phase = 'lock';
        tower.drawProgress = Math.max(0, tower.drawProgress - dt * 4);
      }

      if (tower.cooldown <= 0) {
        fireTower(state, tower, slot, target, onSound);
      }
    } else {
      tower.lockedEnemyId = null;
      tower.phase = 'idle';
      tower.drawProgress = Math.max(0, tower.drawProgress - dt * 4);
    }
  }

  // Advance projectiles & apply hits/explosions
  for (const p of state.projectiles) {
    if (!p.alive) continue;
    p.progress += dt / p.duration;

    // Gentle tracking on primary arrow and magic bolt
    if (p.targetId !== null) {
      const tEnemy = state.enemies.find((e) => e.id === p.targetId);
      if (tEnemy) {
        p.targetX = tEnemy.x;
        p.targetY = tEnemy.y - 8;
      }
    }

    const t = Math.min(1, p.progress);
    const prevX = p.x;
    const prevY = p.y;
    const arc = Math.sin(t * Math.PI) * p.arcHeight;
    p.x = p.startX + (p.targetX - p.startX) * t;
    p.y = p.startY + (p.targetY - p.startY) * t - arc;
    p.angle = Math.atan2(p.y - prevY, p.x - prevX);

    if (p.progress >= 1) {
      p.alive = false;

      if (p.kind === 'bomb') {
        state.blasts.push({
          id: state.nextId++,
          kind: 'explosion',
          rarity: p.rarity,
          x: p.targetX,
          y: p.targetY,
          radius: p.splashRadius,
          age: 0,
          duration: 0.36,
        });
        let hitAny = false;
        for (const e of state.enemies) {
          if (Math.hypot(e.x - p.targetX, e.y - p.targetY) <= p.splashRadius + 18) {
            e.hp -= p.damage;
            e.hitFlash = 1;
            e.scalePunch = 1;
            e.knockback = 8.5;
            e.hitShake = 1;
            state.totalHits += 1;
            hitAny = true;
          }
        }
        if (hitAny) {
          state.pops.push({
            id: state.nextId++,
            x: p.targetX,
            y: p.targetY - 26,
            vy: -42,
            text: `-${p.damage}`,
            life: 0,
            maxLife: 0.62,
            color: getRarityBurstColor(p.rarity, '#fbbf24'),
          });
        }
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2 + Math.random() * 0.4;
          const spd = 45 + Math.random() * 85;
          state.particles.push({
            x: p.targetX,
            y: p.targetY,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd - 20,
            size: 5 + Math.random() * 4,
            life: 0,
            maxLife: 0.35 + Math.random() * 0.16,
            color: k % 2 === 0 ? '#fb923c' : '#fef08a',
            gravity: 110,
          });
        }
        onSound?.(hitAny ? 'hit' : 'boom');
      } else {
        state.blasts.push({
          id: state.nextId++,
          kind: p.kind === 'magic' ? 'magic' : 'spark',
          rarity: p.rarity,
          x: p.targetX,
          y: p.targetY,
          radius: p.kind === 'magic' ? 28 : 14,
          age: 0,
          duration: p.kind === 'magic' ? 0.3 : 0.18,
        });
        let closest: TrioEnemy | null = null;
        let bestDist = 40;
        for (const e of state.enemies) {
          const d = Math.hypot(e.x - p.targetX, e.y - p.targetY);
          if (d < bestDist) {
            bestDist = d;
            closest = e;
          }
        }
        if (closest) {
          closest.hp -= p.damage;
          closest.hitFlash = 1;
          closest.scalePunch = 1;
          closest.knockback = p.kind === 'magic' ? 4.5 : 6.0;
          closest.hitShake = 0.85;
          state.totalHits += 1;
          state.pops.push({
            id: state.nextId++,
            x: closest.x + (Math.random() - 0.5) * 12,
            y: closest.y - 26,
            vy: -42,
            text: `-${p.damage}`,
            life: 0,
            maxLife: 0.56,
            color:
              p.kind === 'magic'
                ? getRarityBurstColor(p.rarity, '#7dd3fc')
                : getRarityBurstColor(p.rarity, '#ffffff'),
          });
          // Small hit-sparks bursting off enemy impact
          const hitColor = p.kind === 'magic' ? '#7dd3fc' : '#fef08a';
          for (let s = 0; s < 3; s++) {
            const sa = Math.random() * Math.PI * 2;
            state.particles.push({
              x: closest.x,
              y: closest.y - 12,
              vx: Math.cos(sa) * (42 + Math.random() * 28),
              vy: Math.sin(sa) * 30 - 25,
              size: 3.1,
              life: 0,
              maxLife: 0.24,
              color: hitColor,
              gravity: 130,
            });
          }
          onSound?.('hit');
        }
      }
    }
  }

  // Move defeated enemies into dramatic tumble/pop death animations + gold reward pop
  const surviving: TrioEnemy[] = [];
  for (const e of state.enemies) {
    if (e.hp <= 0) {
      const burstCol = e.isBoss ? '#fbbf24' : ENEMY_BURST_COLOR[e.colorKey];
      state.dyingEnemies.push({
        id: e.id,
        x: e.x,
        y: e.y,
        dir: Math.cos(e.angle) >= -0.05 ? 1 : -1,
        colorKey: e.colorKey,
        age: 0,
        duration: e.isBoss ? 0.72 : 0.48,
        vx: -Math.cos(e.angle) * 28 + (e.id % 2 === 0 ? 12 : -12),
        vy: e.isBoss ? -160 : -135,
        spinDir: e.id % 2 === 0 ? 1 : -1,
        isBoss: e.isBoss,
      });
      state.blasts.push({
        id: state.nextId++,
        kind: 'death',
        rarity: e.isBoss ? 'legendary' : 'common',
        x: e.x,
        y: e.y - 6,
        radius: e.isBoss ? 56 : e.colorKey === 'violet' ? 38 : 28,
        age: 0,
        duration: e.isBoss ? 0.55 : 0.36,
        color: burstCol,
      });
      state.pops.push({
        id: state.nextId++,
        x: e.x,
        y: e.y - (e.isBoss ? 58 : 36),
        vy: -48,
        text: `+${e.rewardGold}`,
        life: 0,
        maxLife: e.isBoss ? 1.05 : 0.72,
        color: '#fde047',
      });
      const count = e.isBoss ? 16 : e.colorKey === 'violet' ? 10 : 7;
      for (let k = 0; k < count; k++) {
        const a = (k / count) * Math.PI * 2 + Math.random() * 0.3;
        const spd = (e.isBoss ? 68 : 45) + Math.random() * 58;
        state.particles.push({
          x: e.x,
          y: e.y - 10,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 45,
          size: e.isBoss ? 6.8 : e.colorKey === 'violet' ? 5.6 : 4.5,
          life: 0,
          maxLife: 0.46 + Math.random() * 0.14,
          color: k % 2 === 0 ? burstCol : '#fffdf5',
          gravity: 210,
        });
      }
      onSound?.('kill');
    } else {
      surviving.push(e);
    }
  }
  state.enemies = surviving;

  // Update tumbling/fading dying enemies with arc gravity
  for (const d of state.dyingEnemies) {
    d.age += dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.vy += 460 * dt;
  }
  state.dyingEnemies = state.dyingEnemies.filter((d) => d.age < d.duration);

  state.projectiles = state.projectiles.filter((p) => p.alive);

  for (const b of state.blasts) b.age += dt;
  state.blasts = state.blasts.filter((b) => b.age < b.duration);

  for (const pt of state.particles) {
    pt.life += dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    if (pt.gravity) {
      pt.vy += pt.gravity * dt;
      pt.vx *= Math.pow(0.45, dt);
    } else {
      pt.vx *= Math.pow(0.18, dt);
      pt.vy *= Math.pow(0.18, dt);
    }
  }
  state.particles = state.particles.filter((pt) => pt.life < pt.maxLife);

  for (const pop of state.pops) {
    pop.life += dt;
    pop.y += pop.vy * dt;
    pop.vy *= Math.pow(0.3, dt);
  }
  state.pops = state.pops.filter((pop) => pop.life < pop.maxLife);
}
