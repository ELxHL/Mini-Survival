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

export const TRIO_TRACK_POINTS: readonly Point2D[] = [
  { x: 52, y: 215 },
  { x: 185, y: 215 },
  { x: 238, y: 318 },
  { x: 356, y: 392 },
  { x: 500, y: 392 },
  { x: 644, y: 392 },
  { x: 762, y: 312 },
  { x: 816, y: 215 },
  { x: 948, y: 215 },
];

export const TRIO_TRACK_METRICS: PolylineMetrics = measurePolyline(TRIO_TRACK_POINTS);

export interface TrioTowerSlotDef {
  slotIndex: number;
  typeId: TowerTypeId;
  x: number;
  y: number;
}

export const TRIO_TOWER_SLOTS: readonly TrioTowerSlotDef[] = [
  { slotIndex: 0, typeId: 'archer', x: 316, y: 244 },
  { slotIndex: 1, typeId: 'cannon', x: 500, y: 270 },
  { slotIndex: 2, typeId: 'mage', x: 684, y: 244 },
];

export type TrioEnemyColor = 'coral' | 'amber' | 'teal' | 'violet';

export interface TrioEnemy {
  id: number;
  progress: number;
  x: number;
  y: number;
  angle: number;
  hp: number;
  maxHp: number;
  speed: number;
  hitFlash: number;
  scalePunch: number;
  colorKey: TrioEnemyColor;
  wobblePhase: number;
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
  kind: 'explosion' | 'magic' | 'spark';
  rarity: TowerRarityId;
  x: number;
  y: number;
  radius: number;
  age: number;
  duration: number;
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
  aimAngle: number; // radians
  drawProgress: number; // 0..1 charge / draw cycle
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

export interface TrioSimState {
  nextId: number;
  elapsed: number;
  towers: [TrioTowerState, TrioTowerState, TrioTowerState];
  enemies: TrioEnemy[];
  projectiles: TrioProjectile[];
  blasts: TrioBlast[];
  particles: TrioParticle[];
  pops: TrioDamagePop[];
  spawnTimer: number;
  spawnIndex: number;
  totalHits: number;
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

function makeEnemy(id: number, slot: number, startProgress = 0): TrioEnemy {
  const presets: ReadonlyArray<{ hp: number; speed: number; colorKey: TrioEnemyColor }> = [
    { hp: 85, speed: 0.064, colorKey: 'coral' },
    { hp: 62, speed: 0.078, colorKey: 'amber' },
    { hp: 130, speed: 0.056, colorKey: 'teal' },
    { hp: 175, speed: 0.05, colorKey: 'violet' },
  ];
  const tpl = presets[slot % presets.length];
  const pos = samplePolylineAt(TRIO_TRACK_METRICS, startProgress);
  const ahead = samplePolylineAt(TRIO_TRACK_METRICS, Math.min(1, startProgress + 0.01));
  return {
    id,
    progress: startProgress,
    x: pos.x,
    y: pos.y,
    angle: Math.atan2(ahead.y - pos.y, ahead.x - pos.x),
    hp: tpl.hp,
    maxHp: tpl.hp,
    speed: tpl.speed,
    hitFlash: 0,
    scalePunch: 0,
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
    aimAngle: Math.PI * 0.5,
    drawProgress: 0,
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

export function createTrioSimState(): TrioSimState {
  const state: TrioSimState = {
    nextId: 1,
    elapsed: 0,
    towers: [
      makeTower(0, 'archer'),
      makeTower(1, 'cannon'),
      makeTower(2, 'mage'),
    ],
    enemies: [],
    projectiles: [],
    blasts: [],
    particles: [],
    pops: [],
    spawnTimer: 0.9,
    spawnIndex: 0,
    totalHits: 0,
  };

  // Seed 3 starter blobs across the road so all 3 towers (Archer, Bomb, Mage) engage right away
  state.enemies.push(
    makeEnemy(state.nextId++, 0, 0.72),
    makeEnemy(state.nextId++, 1, 0.46),
    makeEnemy(state.nextId++, 2, 0.16),
  );
  state.spawnIndex = 3;
  return state;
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
  const starts = [0, 0.05, 0.1, 0.15];
  starts.forEach((p, idx) => {
    if (state.enemies.length >= 12) return;
    state.enemies.push(makeEnemy(state.nextId++, state.spawnIndex + idx, p * 0.65));
  });
  state.spawnIndex += starts.length;
}

export function spawnTrioEnemy(state: TrioSimState): void {
  if (state.enemies.length >= 12) return;
  state.enemies.push(makeEnemy(state.nextId++, state.spawnIndex++, 0));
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
  const muzzleX = slot.x + Math.cos(tower.aimAngle) * 20;
  const muzzleY = slot.y - 36 + Math.sin(tower.aimAngle) * 10;

  if (tower.typeId === 'archer') {
    const count = (stats.arrowsPerShot ?? 1) as 1 | 2 | 3;
    const spreads = getArcherSpreadAngles(count);
    const baseDx = target.x - muzzleX;
    const baseDy = target.y - 8 - muzzleY;
    const baseAngle = Math.atan2(baseDy, baseDx);
    const dist = Math.hypot(baseDx, baseDy);

    for (const deg of spreads) {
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
        duration: Math.max(0.18, Math.min(0.32, dist / 760)),
        arcHeight: 10,
        damage: stats.damage,
        splashRadius: 0,
        targetId: deg === 0 ? target.id : null,
        alive: true,
      });
      tower.shotsFired += 1;
    }
    tower.recoilOffset = 6.5;
    tower.stringVibTime = 0;
    onSound?.('twang');
  } else if (tower.typeId === 'cannon') {
    const startY = slot.y - 34;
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
      targetId: null,
      alive: true,
    });
    tower.shotsFired += 1;
    tower.recoilOffset = 9;
    tower.muzzleFlash = 1;
    // Small cartoon cannon smoke puffs
    for (let i = 0; i < 4; i++) {
      state.particles.push({
        x: muzzleX,
        y: startY,
        vx: Math.cos(tower.aimAngle) * (25 + Math.random() * 40) + (Math.random() - 0.5) * 28,
        vy: -18 - Math.random() * 34,
        size: 6 + Math.random() * 5,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.16,
        color: tower.rarity === 'legendary' ? '#fde68a' : '#e2e8f0',
      });
    }
    onSound?.('boom');
  } else {
    const startY = slot.y - 54;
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
  tower.cooldown = 1 / stats.fireRate;
}

export function stepTrioSim(
  state: TrioSimState,
  rawDt: number,
  onSound?: (ev: TrioSoundEvent) => void,
): void {
  const dt = Math.min(0.05, Math.max(0.001, rawDt));
  state.elapsed += dt;

  // Periodic enemy stream
  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0 && state.enemies.length < 7) {
    state.enemies.push(makeEnemy(state.nextId++, state.spawnIndex++, 0));
    state.spawnTimer = 1.55;
  }

  // Advance blobs along road
  const aliveEnemies: TrioEnemy[] = [];
  for (const e of state.enemies) {
    e.progress += e.speed * dt;
    e.hitFlash = Math.max(0, e.hitFlash - dt * 5);
    e.scalePunch = Math.max(0, e.scalePunch - dt * 5.8);
    if (e.progress >= 1) continue;
    const pos = samplePolylineAt(TRIO_TRACK_METRICS, e.progress);
    const ahead = samplePolylineAt(TRIO_TRACK_METRICS, Math.min(1, e.progress + 0.01));
    e.x = pos.x;
    e.y = pos.y;
    e.angle = Math.atan2(ahead.y - pos.y, ahead.x - pos.x);
    aliveEnemies.push(e);
  }
  state.enemies = aliveEnemies;

  // Update each of the 3 towers
  for (let i = 0; i < state.towers.length; i++) {
    const tower = state.towers[i];
    const slot = TRIO_TOWER_SLOTS[i];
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

    if (target) {
      tower.lockedEnemyId = target.id;
      const desired = Math.atan2(target.y - (slot.y - 36), target.x - slot.x);
      tower.aimAngle += normalizeAngle(tower.aimAngle, desired) * Math.min(1, dt * 10);

      const stats = getTowerStatsAtLevel(tower.typeId, tower.level, tower.rarity);
      const drawWindow = Math.min(0.42, (1 / stats.fireRate) * 0.65);
      if (tower.cooldown <= drawWindow) {
        tower.phase = 'draw';
        const rawT = 1 - tower.cooldown / drawWindow;
        tower.drawProgress = 1 - Math.pow(1 - Math.max(0, Math.min(1, rawT)), 2);
      } else if (tower.stringVibTime < 0.16) {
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
        // Pick closest enemy near impact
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
          onSound?.('hit');
        }
      }
    }
  }

  // Handle kills & clean pop particles
  const surviving: TrioEnemy[] = [];
  for (const e of state.enemies) {
    if (e.hp <= 0) {
      state.blasts.push({
        id: state.nextId++,
        kind: 'spark',
        rarity: 'common',
        x: e.x,
        y: e.y,
        radius: 26,
        age: 0,
        duration: 0.28,
      });
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        state.particles.push({
          x: e.x,
          y: e.y,
          vx: Math.cos(a) * 65,
          vy: Math.sin(a) * 65 - 10,
          size: 4.5,
          life: 0,
          maxLife: 0.34,
          color: '#ffffff',
        });
      }
      onSound?.('kill');
    } else {
      surviving.push(e);
    }
  }
  state.enemies = surviving;
  state.projectiles = state.projectiles.filter((p) => p.alive);

  for (const b of state.blasts) b.age += dt;
  state.blasts = state.blasts.filter((b) => b.age < b.duration);

  for (const pt of state.particles) {
    pt.life += dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= Math.pow(0.18, dt);
    pt.vy *= Math.pow(0.18, dt);
  }
  state.particles = state.particles.filter((pt) => pt.life < pt.maxLife);

  for (const pop of state.pops) {
    pop.life += dt;
    pop.y += pop.vy * dt;
    pop.vy *= Math.pow(0.3, dt);
  }
  state.pops = state.pops.filter((pop) => pop.life < pop.maxLife);
}
