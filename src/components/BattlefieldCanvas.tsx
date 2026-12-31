import { useEffect, useMemo, useRef, useState } from 'react';
import {
  getEnemyBitmap64,
  getEnemyBitmapInfo64,
  getHeroBitmap128,
  getPropBitmap64,
  getTowerBaseBitmap64,
  getTowerCharBitmap64,
  getTowerPadBitmap64,
  warmupStageBitmaps64,
} from '../game/canvasSpriteCache';
import { TREASURE_CHEST_DEFS, type TreasureChest } from '../game/battleBonus';
import { HERO_DEFS, resolveHeroAnimFrame, type LiveHeroState } from '../game/heroSystem';
import type { EnemySkillTrait, StageMutatorId } from '../game/rogueliteSystem';
import {
  WAVE_CALL_COOLDOWN_SEC,
  type StageWavePlan,
} from '../game/campaignWaves';
import { getOrBakeStageCanvas } from '../game/modularMapBaker';
import type { ModularBridge, ModularMapData, ModularProp } from '../game/modularMapGen';
import {
  getEnemySpriteSize,
  resolveEnemyAnimFrame,
  type PixelEnemyKey,
} from '../game/pixelSprites';
import { resolveTowerAnimFrame } from '../game/pixelTowers';
import { getResolvedMapLayout } from '../game/realCampaignData';
type ResolvedMapLayout = ReturnType<typeof getResolvedMapLayout>;
import { samplePolylineAt, type PolylineMetrics } from '../game/roadMotion';
import { resolveAnimatedFrameIndex } from '../game/spriteStudioStore';
import { TRIO_ARENA_H, TRIO_ARENA_W } from '../game/svgTrioEngine';
import { SPELL_DEFS, type SpellId } from '../game/combatExtras';
import {
  TOWER_BRANCH_DEFS,
  TOWER_DEFS,
  type BuiltTower,
  type TowerTypeId,
} from '../game/towerData';

const INK = '#1d151b';
const CEL_FONT = '"Baloo 2", "Be Vietnam Pro", system-ui, sans-serif';

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export interface LiveEnemy {
  id: number;
  progress: number;
  hp: number;
  maxHp: number;
  speed: number;
  hitFlash: number;
  slowFactor: number;
  slowTimer: number;
  stunTimer: number;
  rootTimer?: number;
  poisonTimer?: number;
  poisonDps?: number;
  enemyKey: PixelEnemyKey;
  rewardGold: number;
  hpDamage: number;
  isBoss?: boolean;
  bossName?: string;
  skillTrait?: EnemySkillTrait;
  shield?: number;
  maxShield?: number;
  skillTimer?: number;
  summonMask?: number;
  isMiniSplit?: boolean;
  state: 'walk' | 'attack';
  attackAge: number;
}

export interface ActiveProjectile {
  id: number;
  kind: TowerTypeId;
  level: 1 | 2 | 3;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  targetId: number | null;
  x: number;
  y: number;
  angleDeg: number;
  progress: number;
  duration: number;
  damage: number;
  splashRadius: number;
  critChance: number;
  critMult: number;
  stunDuration: number;
  slowFactor: number;
  slowDuration: number;
  isPoisonArrow?: boolean;
  poisonDps?: number;
  poisonDuration?: number;
  isLegendaryCluster?: boolean;
  isClusterSub?: boolean;
}

export interface BlastEffect {
  id: number;
  kind:
    | 'explosion'
    | 'magic'
    | 'spark'
    | 'arrowRain'
    | 'meteor'
    | 'freezeRing'
    | 'healPulse'
    | 'comboBurst'
    | 'heroSkill'
    | 'upgradeBurst'
    | 'brambleTrap'
    | 'deathRayRing';
  x: number;
  y: number;
  radius: number;
  age: number;
  duration: number;
  color?: string;
}

export interface BeamEffect {
  id: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  age: number;
  duration: number;
  color: string;
  executed?: boolean;
}

export interface LightningArc {
  id: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  age: number;
  duration: number;
  color: string;
}

export interface DamagePop {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  age: number;
  duration: number;
  scale?: number;
  isCrit?: boolean;
  vx?: number;
}

export interface DyingEnemy {
  id: number;
  x: number;
  y: number;
  enemyKey: PixelEnemyKey;
  isBoss?: boolean;
  isMiniSplit?: boolean;
  age: number;
  duration: number;
}

export interface TowerAnimState {
  facing: 1 | -1;
  aimAngleDeg: number;
  shotPulse: number;
  fireFlashTimer: number;
  attackProgress: number;
  attackAnimAge: number;
  attackAnimDuration: number;
  drawProgress: number;
}

export interface BattleSimState {
  elapsed: number;
  nextId: number;
  enemies: LiveEnemy[];
  dyingEnemies: DyingEnemy[];
  projectiles: ActiveProjectile[];
  blasts: BlastEffect[];
  pops: DamagePop[];
  cooldowns: Record<number, number>;
  legendaryCooldowns?: Record<number, number>;
  towerAnims: Record<number, TowerAnimState>;
  spawnQueue: Array<{ enemyKey: PixelEnemyKey; hpMult: number; speedMult: number; rewardGold: number; delay: number; isBoss?: boolean; bossName?: string }>;
  spawnTimer: number;
  waveCooldown: number;
  lastCooldownDisplay: number;
  flagHitFlash: number;
  bannerTimer: number;
  shakeTimer: number;
  hero?: LiveHeroState | null;
  lightningArcs?: LightningArc[];
  beams?: BeamEffect[];
  chests?: TreasureChest[];
}

export interface RangeOverlayData {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rangeVal: number;
  label: string;
  theme: { fill: string; ring: string; badgeBg: string; badgeText: string };
}

interface BattlefieldCanvasProps {
  stage: number;
  layout: ResolvedMapLayout;
  wavePlan: StageWavePlan;
  roadMetrics: PolylineMetrics;
  simRef: React.MutableRefObject<BattleSimState>;
  towers: Record<number, BuiltTower>;
  selectedSlotIdx: number | null;
  rangeOverlay: RangeOverlayData | null;
  isPaused: boolean;
  showWaveCallButton: boolean;
  waveCanCall: boolean;
  waveLockedByCooldown: boolean;
  waveCooldownRemaining: number;
  nextWaveNumber: number;
  earlyBonus: number;
  callBtnX: number;
  callBtnY: number;
  spawnAngleDeg: number;
  onSelectSlot: (idx: number) => void;
  onDeselect: () => void;
  onCallNextWave: () => void;
  activeSpellTargeting?: SpellId | null;
  onCastSpellAt?: (x: number, y: number) => void;
  onMoveHero?: (x: number, y: number) => void;
  heroMoveMode?: boolean;
  autoWaveCountdown?: number | null;
  mutatorId?: StageMutatorId;
  mutatorTintRgba?: string;
  streakCount?: number;
  showTvKeys?: boolean;
  onCollectChest?: (chestId: number) => void;
  overlayNode?: React.ReactNode;
}

function drawBridge(ctx: CanvasRenderingContext2D, br: ModularBridge): void {
  const halfW = br.width * 0.5;
  ctx.save();
  ctx.translate(br.x, br.y);
  ctx.rotate((br.angleDeg * Math.PI) / 180);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (br.kind === 'stone') {
    traceRoundedRect(ctx, -halfW + 4, -28, br.width, 68, 10);
    ctx.fillStyle = 'rgba(22, 16, 12, 0.34)';
    ctx.fill();
    traceRoundedRect(ctx, -halfW, -34, br.width, 68, 8);
    ctx.fillStyle = '#a8a092';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.strokeStyle = '#6f6a64';
    ctx.lineWidth = 2.2;
    for (const px of [-26, -8, 10, 28]) {
      ctx.beginPath();
      ctx.moveTo(px, -31);
      ctx.lineTo(px, 31);
      ctx.stroke();
    }
    traceRoundedRect(ctx, -halfW - 4, -42, br.width + 8, 12, 5);
    ctx.fillStyle = '#8b8274';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    traceRoundedRect(ctx, -halfW - 4, 30, br.width + 8, 12, 5);
    ctx.fillStyle = '#645d54';
    ctx.fill();
    ctx.stroke();
    for (const px of [-halfW - 2, -4, halfW - 6]) {
      traceRoundedRect(ctx, px, -46, 12, 16, 4);
      ctx.fillStyle = '#c4bcb0';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.stroke();
      traceRoundedRect(ctx, px, 28, 12, 16, 4);
      ctx.fillStyle = '#928a7f';
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // Subtle white foam peeking gently under upstream/downstream bridge edges
    ctx.fillStyle = 'rgba(228, 253, 255, 0.52)';
    ctx.beginPath();
    ctx.ellipse(-8, -42, 22, 5.5, 0.08, 0, Math.PI * 2);
    ctx.ellipse(6, 44, 18, 4.8, -0.05, 0, Math.PI * 2);
    ctx.fill();
    // Cool teal-navy water cast shadow
    traceRoundedRect(ctx, -halfW + 6, -26, br.width, 68, 12);
    ctx.fillStyle = 'rgba(12, 34, 48, 0.46)';
    ctx.fill();
    // Slight arched outer timber deck bed
    ctx.beginPath();
    ctx.moveTo(-halfW - 1, -32);
    ctx.quadraticCurveTo(0, -38, halfW + 1, -32);
    ctx.lineTo(halfW + 1, 32);
    ctx.quadraticCurveTo(0, 38, -halfW - 1, 32);
    ctx.closePath();
    ctx.fillStyle = '#663B20';
    ctx.fill();
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = INK;
    ctx.stroke();
    const planks = [-34, -22, -10, 2, 14, 26];
    planks.forEach((px, i) => {
      const tall = i === 2 || i === 3;
      traceRoundedRect(ctx, px, tall ? -32 : -30, 10, tall ? 64 : 60, 3);
      ctx.fillStyle = i % 2 === 0 ? '#C4884A' : '#A66C34';
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = '#3D2414';
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 224, 158, 0.54)';
      traceRoundedRect(ctx, px + 1.2, tall ? -30 : -28, 7.6, 5.5, 1.6);
      ctx.fill();
      // Subtle woodgrain notch line
      ctx.strokeStyle = 'rgba(120, 70, 32, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px + 3 + (i % 2) * 3, -12);
      ctx.lineTo(px + 3.5 + (i % 2) * 2, 10);
      ctx.stroke();
      ctx.fillStyle = '#3B2114';
      ctx.beginPath();
      ctx.arc(px + 5, -21, 1.5, 0, Math.PI * 2);
      ctx.arc(px + 5, 22, 1.5, 0, Math.PI * 2);
      ctx.fill();
    });
    // Draped rope cords linking posts
    ctx.strokeStyle = '#2B1A12';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(-halfW + 3, -39);
    ctx.quadraticCurveTo(-halfW * 0.5, -34, 0, -39);
    ctx.quadraticCurveTo(halfW * 0.5, -34, halfW - 1, -39);
    ctx.stroke();
    ctx.strokeStyle = '#E6BD77';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.strokeStyle = '#2B1A12';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(-halfW + 3, 37);
    ctx.quadraticCurveTo(-halfW * 0.5, 42, 0, 37);
    ctx.quadraticCurveTo(halfW * 0.5, 42, halfW - 1, 37);
    ctx.stroke();
    ctx.strokeStyle = '#C29352';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    // Side curb logs
    traceRoundedRect(ctx, -halfW - 4, -41, br.width + 8, 9, 4.5);
    ctx.fillStyle = '#9C6231';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = 'rgba(247, 212, 144, 0.62)';
    traceRoundedRect(ctx, -halfW - 2, -39.5, br.width + 4, 3, 1.5);
    ctx.fill();
    traceRoundedRect(ctx, -halfW - 4, 32, br.width + 8, 9, 4.5);
    ctx.fillStyle = '#5F371C';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    for (const px of [-halfW - 2, -5, halfW - 7]) {
      traceRoundedRect(ctx, px, -47, 12, 15, 4.5);
      ctx.fillStyle = '#D4A462';
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 240, 196, 0.65)';
      traceRoundedRect(ctx, px + 2, -45, 8, 3.8, 1.8);
      ctx.fill();
      traceRoundedRect(ctx, px, 29, 12, 15, 4.5);
      ctx.fillStyle = '#855a31';
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawProp(
  ctx: CanvasRenderingContext2D,
  prop: ModularProp,
  shadowRgba: string,
  elapsed: number,
): void {
  const frameCount = prop.id === 'windmill' || prop.id === 'campfire' || prop.id === 'lanternPost' ? 2 : 1;
  const fps = prop.id === 'campfire' ? 6 : prop.id === 'windmill' ? 3 : 2;
  const frameIdx =
    frameCount > 1 ? resolveAnimatedFrameIndex(elapsed + prop.swaySeed * 0.17, frameCount, fps) : 0;
  const bmp = getPropBitmap64(prop.id, frameIdx, prop.isGroundDetail);

  const rx = prop.x;
  const ry = prop.y;

  if (!prop.isGroundDetail) {
    ctx.fillStyle = shadowRgba;
    ctx.beginPath();
    ctx.ellipse(rx, ry + 4, prop.w * 0.34, Math.max(5, prop.h * 0.11), 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const drawSize = Math.max(prop.w, prop.h) * 1.12;
  const dx = -drawSize / 2;
  const dy = prop.isGroundDetail ? -drawSize * 0.56 : -drawSize + 8;

  if (prop.flipX) {
    ctx.save();
    ctx.translate(rx, ry);
    ctx.scale(-1, 1);
    ctx.drawImage(bmp, dx, dy, drawSize, drawSize);
    ctx.restore();
  } else {
    ctx.drawImage(bmp, rx + dx, ry + dy, drawSize, drawSize);
  }
}

function drawStreamRipples(
  ctx: CanvasRenderingContext2D,
  map: ModularMapData,
  elapsed: number,
): void {
  const pts = map.streamPoints;
  if (!pts || pts.length < 2) return;
  const isLava = map.biome.streamKind === 'lava';
  const color = isLava ? '#fff0a0' : '#e0f6ff';
  const count = Math.max(6, Math.min(18, Math.floor(pts.length * 0.6)));
  const speed = isLava ? 0.08 : 0.13;

  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const u = (i / count + elapsed * speed) % 1;
    const idx = Math.min(pts.length - 1, Math.floor(u * (pts.length - 1)));
    const pt = pts[idx];
    const rx = pt.x + ((i % 3) - 1) * 10;
    const ry = pt.y;
    ctx.globalAlpha = 0.58;
    ctx.beginPath();
    ctx.ellipse(rx, ry, 8, 2.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.32;
    ctx.beginPath();
    ctx.ellipse(rx - 3, ry - 3.5, 3.5, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawStartMarker(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angleDeg: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((angleDeg * Math.PI) / 180);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fillStyle = '#c93b34';
  ctx.fill();
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-4, -6);
  ctx.lineTo(6, 0);
  ctx.lineTo(-4, 6);
  ctx.closePath();
  ctx.fillStyle = '#fff9e8';
  ctx.fill();
  ctx.restore();
}

function drawGoalFlag(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  elapsed: number,
  hitFlash: number,
): void {
  const wave = Math.sin(elapsed * 5.2) * 3.8;
  const shakeX = hitFlash > 0.05 ? Math.sin(elapsed * 72) * hitFlash * 3.5 : 0;
  const rx = x + shakeX;
  const ry = y;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Soft oval shadow
  ctx.fillStyle = 'rgba(22, 16, 12, 0.34)';
  ctx.beginPath();
  ctx.ellipse(rx, ry + 5, 18, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stone plinth
  ctx.beginPath();
  ctx.ellipse(rx, ry + 2, 13, 5.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#8d857b';
  ctx.fill();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Pole
  traceRoundedRect(ctx, rx - 3.5, ry - 60, 7, 62, 3.5);
  ctx.fillStyle = '#9c6839';
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.strokeStyle = '#d19a5e';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(rx - 1, ry - 57);
  ctx.lineTo(rx - 1, ry - 3);
  ctx.stroke();

  // Waving curved crimson pennant
  const flagBg = hitFlash > 0.25 ? '#ffe788' : '#c93834';
  const flagHi = hitFlash > 0.25 ? '#fff8d0' : '#ea6459';
  ctx.beginPath();
  ctx.moveTo(rx + 2, ry - 56);
  ctx.quadraticCurveTo(rx + 18, ry - 61 + wave * 0.45, rx + 36, ry - 52 + wave);
  ctx.quadraticCurveTo(rx + 30, ry - 44 + wave * 0.7, rx + 36, ry - 34 + wave);
  ctx.quadraticCurveTo(rx + 18, ry - 29 + wave * 0.45, rx + 2, ry - 32);
  ctx.closePath();
  ctx.fillStyle = flagBg;
  ctx.fill();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = INK;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(rx + 4, ry - 53);
  ctx.quadraticCurveTo(rx + 18, ry - 57 + wave * 0.45, rx + 32, ry - 50 + wave);
  ctx.lineTo(rx + 30, ry - 44 + wave * 0.65);
  ctx.quadraticCurveTo(rx + 17, ry - 49 + wave * 0.35, rx + 4, ry - 46);
  ctx.closePath();
  ctx.fillStyle = flagHi;
  ctx.fill();

  // White heart emblem
  ctx.fillStyle = '#fff9eb';
  const hy = ry - 42 + wave * 0.3;
  ctx.beginPath();
  ctx.moveTo(rx + 15, hy + 5);
  ctx.bezierCurveTo(rx + 9, hy + 1, rx + 9, hy - 6, rx + 15, hy - 2);
  ctx.bezierCurveTo(rx + 21, hy - 6, rx + 21, hy + 1, rx + 15, hy + 5);
  ctx.fill();

  // Gold finial ball
  ctx.beginPath();
  ctx.arc(rx, ry - 63, 6.5, 0, Math.PI * 2);
  ctx.fillStyle = '#f2c144';
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = '#fff6bd';
  ctx.beginPath();
  ctx.arc(rx - 2, ry - 65, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawSkullWaveButton(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  canCall: boolean,
  lockedByCooldown: boolean,
  cooldownRemaining: number,
  nextWaveNumber: number,
  earlyBonus: number,
  waveCooldownFloat: number,
  autoWaveCountdown: number | null,
  elapsed: number,
): void {
  const rx = x;
  const ry = y;
  const wavePulse = Math.sin(elapsed * 5.2) * 0.5 + 0.5;
  ctx.save();
  ctx.lineJoin = 'round';

  if (canCall) {
    ctx.strokeStyle = '#ffdf6b';
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.85 - wavePulse * 0.48;
    ctx.beginPath();
    ctx.arc(rx, ry, 30 + wavePulse * 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(20, 12, 10, 0.4)';
  ctx.beginPath();
  ctx.ellipse(rx, ry + 24, 24, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Glossy circular crimson/slate Kingdom Rush wave medallion
  ctx.beginPath();
  ctx.arc(rx, ry, 26, 0, Math.PI * 2);
  const grad = ctx.createLinearGradient(rx, ry - 26, rx, ry + 26);
  if (canCall) {
    grad.addColorStop(0, '#f06e60');
    grad.addColorStop(0.55, '#c9352e');
    grad.addColorStop(1, '#841b17');
  } else {
    grad.addColorStop(0, '#786760');
    grad.addColorStop(0.6, '#4b403c');
    grad.addColorStop(1, '#2f2623');
  }
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();

  if (lockedByCooldown) {
    const pct = Math.max(0, Math.min(1, 1 - waveCooldownFloat / WAVE_CALL_COOLDOWN_SEC));
    ctx.save();
    ctx.beginPath();
    ctx.arc(rx, ry, 23, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
    ctx.strokeStyle = '#ffdf6b';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }

  // Inner brass rim
  ctx.beginPath();
  ctx.arc(rx, ry, 21.5, 0, Math.PI * 2);
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = canCall ? '#ffd978' : '#73645e';
  ctx.stroke();

  // Smooth cartoon cel-shaded skull
  ctx.globalAlpha = canCall ? 1 : 0.78;
  ctx.beginPath();
  ctx.arc(rx, ry - 3, 12.5, Math.PI * 0.85, Math.PI * 2.15, false);
  ctx.lineTo(rx + 8.5, ry + 10);
  ctx.quadraticCurveTo(rx, ry + 13, rx - 8.5, ry + 10);
  ctx.closePath();
  ctx.fillStyle = '#fff3d6';
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Eye sockets
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(rx - 4.8, ry - 2.5, 3.4, 4, -0.15, 0, Math.PI * 2);
  ctx.ellipse(rx + 4.8, ry - 2.5, 3.4, 4, 0.15, 0, Math.PI * 2);
  ctx.fill();
  if (canCall) {
    ctx.fillStyle = '#ff6b52';
    ctx.beginPath();
    ctx.arc(rx - 4.8, ry - 2.2, 1.4, 0, Math.PI * 2);
    ctx.arc(rx + 4.8, ry - 2.2, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Nose + teeth notches
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(rx, ry + 1);
  ctx.lineTo(rx - 2, ry + 4.5);
  ctx.lineTo(rx + 2, ry + 4.5);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(rx - 3, ry + 7.5);
  ctx.lineTo(rx - 3, ry + 11.5);
  ctx.moveTo(rx + 3, ry + 7.5);
  ctx.lineTo(rx + 3, ry + 11.5);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Rounded label plaque
  traceRoundedRect(ctx, rx - 48, ry + 29, 96, 22, 11);
  ctx.fillStyle = canCall ? '#f0b63d' : '#3d302a';
  ctx.fill();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.font = `800 12px ${CEL_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = canCall ? INK : '#fff3d6';
  const plaqueText =
    autoWaveCountdown !== null && autoWaveCountdown > 0
      ? canCall
        ? `Đợt ${nextWaveNumber} (${autoWaveCountdown}s)`
        : `Tự gọi ${autoWaveCountdown}s`
      : canCall
        ? `Đợt ${nextWaveNumber}`
        : `Chờ ${cooldownRemaining}s`;
  ctx.fillText(plaqueText, rx, ry + 40.5);

  if (earlyBonus > 0) {
    traceRoundedRect(ctx, rx - 28, ry - 48, 56, 18, 9);
    ctx.fillStyle = '#339246';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.font = `800 11px ${CEL_FONT}`;
    ctx.fillStyle = '#f4ffd6';
    ctx.fillText(`+${earlyBonus}v`, rx, ry - 38.5);
  }
  ctx.restore();
}

export function BattlefieldCanvas({
  stage,
  layout,
  wavePlan,
  roadMetrics,
  simRef,
  towers,
  selectedSlotIdx,
  rangeOverlay,
  isPaused,
  showWaveCallButton,
  waveCanCall,
  waveLockedByCooldown,
  waveCooldownRemaining,
  nextWaveNumber,
  earlyBonus,
  callBtnX,
  callBtnY,
  spawnAngleDeg,
  onSelectSlot,
  onDeselect,
  onCallNextWave,
  activeSpellTargeting,
  onCastSpellAt,
  onMoveHero,
  heroMoveMode = false,
  autoWaveCountdown = null,
  mutatorId,
  mutatorTintRgba,
  streakCount = 0,
  showTvKeys = false,
  onCollectChest,
  overlayNode,
}: BattlefieldCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [drawBox, setDrawBox] = useState<{ left: number; top: number; width: number; height: number }>({
    left: 0,
    top: 0,
    width: TRIO_ARENA_W,
    height: TRIO_ARENA_H,
  });

  // Live props kept in refs so the 60fps canvas loop NEVER tears down or restarts
  const stateRef = useRef({
    layout,
    roadMetrics,
    towers,
    selectedSlotIdx,
    rangeOverlay,
    isPaused,
    showWaveCallButton,
    waveCanCall,
    waveLockedByCooldown,
    waveCooldownRemaining,
    nextWaveNumber,
    earlyBonus,
    callBtnX,
    callBtnY,
    spawnAngleDeg,
    onMoveHero,
    heroMoveMode,
    autoWaveCountdown,
    onCollectChest,
    mutatorId,
    mutatorTintRgba,
    streakCount,
    showTvKeys,
  });
  stateRef.current = {
    layout,
    roadMetrics,
    towers,
    selectedSlotIdx,
    rangeOverlay,
    isPaused,
    showWaveCallButton,
    waveCanCall,
    waveLockedByCooldown,
    waveCooldownRemaining,
    nextWaveNumber,
    earlyBonus,
    callBtnX,
    callBtnY,
    spawnAngleDeg,
    onMoveHero,
    heroMoveMode,
    autoWaveCountdown,
    onCollectChest,
    mutatorId,
    mutatorTintRgba,
    streakCount,
    showTvKeys,
  };

  // Pre-baked 500×280 terrain canvas + fallback image
  const bakedTerrain = useMemo(() => {
    if (!layout.modular || typeof document === 'undefined') return null;
    return getOrBakeStageCanvas(layout.modular, `stage-${stage}`);
  }, [layout.modular, stage]);

  const terrainRef = useRef<HTMLCanvasElement | null>(bakedTerrain);
  terrainRef.current = bakedTerrain;

  const { groundProps, standingProps } = useMemo(() => {
    const props = layout.modular?.props ?? [];
    const ground: ModularProp[] = [];
    const standing: ModularProp[] = [];
    for (const p of props) {
      if (p.isGroundDetail) ground.push(p);
      else standing.push(p);
    }
    standing.sort((a, b) => a.y - b.y);
    return { groundProps: ground, standingProps: standing };
  }, [layout.modular]);

  const propsRef = useRef({ groundProps, standingProps });
  propsRef.current = { groundProps, standingProps };

  // Pre-warm 64×64 bitmaps whenever stage changes (eliminates first-wave stutter!)
  useEffect(() => {
    const propIds = layout.modular ? layout.modular.props.map((p) => p.id) : [];
    const enemyKeys = new Set<PixelEnemyKey>();
    for (const w of wavePlan.waves) {
      for (const g of w.groups) enemyKeys.add(g.enemyKey);
    }
    warmupStageBitmaps64(propIds, Array.from(enemyKeys));
  }, [layout.modular, wavePlan]);

  // Fit 1000:560 battlefield tightly inside container without distortion or clipping
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      const cw = el.clientWidth;
      const ch = el.clientHeight;
      if (cw <= 0 || ch <= 0) return;
      const targetAspect = TRIO_ARENA_W / TRIO_ARENA_H;
      const curAspect = cw / ch;
      let width = cw;
      let height = ch;
      if (curAspect > targetAspect) {
        height = ch;
        width = Math.round(ch * targetAspect);
      } else {
        width = cw;
        height = Math.round(cw / targetAspect);
      }
      const left = Math.round((cw - width) / 2);
      const top = Math.round((ch - height) / 2);
      setDrawBox({ left, top, width, height });
    };
    updateSize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateSize) : null;
    ro?.observe(el);
    window.addEventListener('resize', updateSize);
    window.addEventListener('orientationchange', updateSize);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateSize);
      window.removeEventListener('orientationchange', updateSize);
    };
  }, []);

  // Dedicated zero-lag 60fps canvas render loop (decoupled from React setState!)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let rafId = 0;

    const render = () => {
      if (document.hidden) {
        rafId = requestAnimationFrame(render);
        return;
      }
      const st = stateRef.current;
      const s = simRef.current;
      const mod = st.layout.modular;
      const padBmp = getTowerPadBitmap64();

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.save();
      if (s.shakeTimer > 0) {
        // Weight-scaled quadratic trauma curve: heavy punch tapering cleanly to micro-tremor
        const tNorm = Math.min(1, s.shakeTimer / 0.38);
        const amp = Math.min(9.5, (tNorm * tNorm) * 9.5 + s.shakeTimer * 4);
        ctx.translate(
          Math.sin(s.elapsed * 108) * amp,
          Math.cos(s.elapsed * 94) * amp * 0.72,
        );
      }

      // 1. Crisp 500×280 baked terrain blit (1 GPU call, < 0.2ms!)
      if (terrainRef.current) {
        ctx.drawImage(terrainRef.current, 0, 0, TRIO_ARENA_W, TRIO_ARENA_H);
      } else {
        ctx.fillStyle = st.layout.map.backdropHex;
        ctx.fillRect(0, 0, TRIO_ARENA_W, TRIO_ARENA_H);
      }

      // 2. Animated pixel river/lava ripples
      if (mod?.streamPoints) {
        drawStreamRipples(ctx, mod, s.elapsed);
      }

      // 3. Wooden / stone pixel bridges + memoized ground details
      if (mod) {
        for (const br of mod.bridges) drawBridge(ctx, br);
        for (const prop of propsRef.current.groundProps) {
          drawProp(ctx, prop, mod.biome.shadowRgba, s.elapsed);
        }
      }

      // 4. High-contrast tower firing range ring (fill & dashed ring under actors)
      const ro = st.rangeOverlay;
      if (ro) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(ro.cx, ro.cy, ro.rx, ro.ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = ro.theme.fill;
        ctx.fill();
        ctx.setLineDash([14, 10]);
        ctx.lineWidth = 6.5;
        ctx.strokeStyle = 'rgba(37, 27, 24, 0.72)';
        ctx.stroke();
        ctx.lineWidth = 3;
        ctx.strokeStyle = ro.theme.ring;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // 5. Spawn chevron + Goal flag
      drawStartMarker(ctx, st.layout.spawnPt.x, st.layout.spawnPt.y, st.spawnAngleDeg);
      drawGoalFlag(ctx, st.layout.exitPt.x, st.layout.exitPt.y, s.elapsed, s.flagHitFlash);

      // 6. Memoized Y-sorted standing props (zero per-frame filter/sort allocation!)
      for (const p of propsRef.current.standingProps) {
        drawProp(ctx, p, 'rgba(22, 26, 16, 0.28)', s.elapsed);
      }

      // 7. Crisp 64×64 sandstone tower pads + split unflipped base + 50-frame rotating defender
      const plusBob = Math.round(Math.sin(s.elapsed * 4.5) * 2.5);
      st.layout.towerSlots.forEach((slot, idx) => {
        const sx = Math.round(slot.x);
        const sy = Math.round(slot.y);
        const isSelected = st.selectedSlotIdx === idx;
        const built = st.towers[idx] ?? null;
        const anim = s.towerAnims[idx];

        // Soft oval pad shadow
        ctx.fillStyle = 'rgba(22, 16, 12, 0.30)';
        ctx.beginPath();
        ctx.ellipse(sx, sy + 14, 42, 12, 0, 0, Math.PI * 2);
        ctx.fill();

        // Smooth cel-shaded sandstone pad
        ctx.drawImage(padBmp, sx - 44, sy - 22, 88, 56);

        if (isSelected) {
          ctx.save();
          ctx.strokeStyle = INK;
          ctx.lineWidth = 6.5;
          ctx.beginPath();
          ctx.ellipse(sx, sy + 4, 44, 19, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#ffe573';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(sx, sy + 4, 44, 19, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        if (!built) {
          const py = sy - 8 + plusBob;
          ctx.save();
          ctx.beginPath();
          ctx.arc(sx, py, 14, 0, Math.PI * 2);
          const bg = ctx.createLinearGradient(sx, py - 14, sx, py + 14);
          bg.addColorStop(0, isSelected ? '#fff2a0' : '#ffd866');
          bg.addColorStop(1, isSelected ? '#f0a61e' : '#c97c10');
          ctx.fillStyle = bg;
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = INK;
          ctx.stroke();
          ctx.fillStyle = INK;
          ctx.lineCap = 'round';
          ctx.lineWidth = 3.4;
          ctx.beginPath();
          ctx.moveTo(sx - 5.5, py);
          ctx.lineTo(sx + 5.5, py);
          ctx.moveTo(sx, py - 5.5);
          ctx.lineTo(sx, py + 5.5);
          ctx.stroke();
          ctx.restore();
        } else {
          const baseIdx = Math.floor(s.elapsed * 4) % 4;
          const isFiringFrame = Boolean(anim && anim.fireFlashTimer > 0);
          const attackProg = anim?.attackProgress ?? -1;
          const drawProg = anim?.drawProgress ?? 0;
          const isAttacking = attackProg >= 0 || isFiringFrame || drawProg > 0.04;
          const frameIdx = resolveTowerAnimFrame(s.elapsed, isFiringFrame, drawProg, 10, attackProg);

          const baseBmp = getTowerBaseBitmap64(built.typeId, baseIdx, built.rarity);
          const charBmp = getTowerCharBitmap64(
            built.typeId,
            isAttacking ? 'attack' : 'idle',
            frameIdx,
            built.rarity,
          );

          const auraColor =
            built.rarity === 'legendary'
              ? '#ffe066'
              : built.rarity === 'epic'
                ? '#d96bff'
                : built.rarity === 'rare'
                  ? '#5ad2ff'
                  : built.level === 3
                    ? '#ffd166'
                    : null;
          if (auraColor) {
            const pulse = 0.5 + 0.5 * Math.sin(s.elapsed * 3.8 + idx * 1.7);
            ctx.save();
            ctx.globalAlpha = 0.22 + pulse * 0.18;
            ctx.fillStyle = auraColor;
            ctx.beginPath();
            ctx.ellipse(sx, sy + 4, 34 + pulse * 4, 15 + pulse * 2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 0.65 + pulse * 0.3;
            ctx.strokeStyle = auraColor;
            ctx.lineWidth = built.rarity === 'legendary' ? 2.5 : 2;
            ctx.beginPath();
            ctx.ellipse(sx, sy + 4, 32 + pulse * 3, 14 + pulse * 1.5, 0, 0, Math.PI * 2);
            ctx.stroke();

            // Rotating diamond rune glints around Epic / Legendary tower pads
            if (built.rarity === 'epic' || built.rarity === 'legendary') {
              const runeCount = built.rarity === 'legendary' ? 4 : 3;
              const runeR = 39 + pulse * 2;
              for (let r = 0; r < runeCount; r++) {
                const ang = s.elapsed * (built.rarity === 'legendary' ? 1.5 : 1.05) + (r * Math.PI * 2) / runeCount;
                const gx = sx + Math.cos(ang) * runeR;
                const gy = sy + 4 + Math.sin(ang) * (runeR * 0.44);
                const gs = built.rarity === 'legendary' ? 4.4 : 3.5;
                ctx.globalAlpha = 0.85;
                ctx.fillStyle = built.rarity === 'legendary' ? '#fff7bd' : '#ffd0ff';
                ctx.strokeStyle = INK;
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(gx, gy - gs);
                ctx.lineTo(gx + gs * 0.72, gy);
                ctx.lineTo(gx, gy + gs);
                ctx.lineTo(gx - gs * 0.72, gy);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
              }
            }
            ctx.restore();
          }

          const twSize = 122;
          const twX = sx - twSize / 2;
          const twY = sy - twSize + 20;
          ctx.drawImage(baseBmp, twX, twY, twSize, twSize);

          const facing = anim?.facing ?? 1;
          if (facing === -1) {
            ctx.save();
            ctx.translate(sx, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(charBmp, -twSize / 2, twY, twSize, twSize);
            ctx.restore();
          } else {
            ctx.drawImage(charBmp, twX, twY, twSize, twSize);
          }

          if (built.rarity === 'epic' || built.rarity === 'legendary') {
            const spCount = built.rarity === 'legendary' ? 3 : 2;
            ctx.fillStyle = built.rarity === 'legendary' ? '#fff8bd' : '#ffb8ff';
            for (let sp = 0; sp < spCount; sp++) {
              const u = (s.elapsed * 0.85 + sp * 0.33 + idx * 0.19) % 1;
              const pxSp = sx + Math.sin(u * Math.PI * 2 + sp * 2.2) * 26;
              const pySp = sy - 10 - u * 66;
              ctx.globalAlpha = Math.sin(u * Math.PI) * 0.92;
              ctx.beginPath();
              ctx.arc(pxSp, pySp, built.rarity === 'legendary' ? 2.6 : 2, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.globalAlpha = 1;
          }

          // Smooth rounded 3-star upgrade badge below tower
          const branchColor =
            built.level === 3 && built.branch ? TOWER_BRANCH_DEFS[built.branch]?.badgeColor : null;
          traceRoundedRect(ctx, sx - 24, sy + 14, 48, 16, 8);
          ctx.fillStyle = branchColor ? '#281f32' : '#35251f';
          ctx.fill();
          ctx.lineWidth = 2.4;
          ctx.strokeStyle = branchColor ?? INK;
          ctx.stroke();
          for (let lvl = 1; lvl <= 3; lvl++) {
            const lx = sx + (lvl - 2) * 13;
            const filled = lvl <= built.level;
            ctx.beginPath();
            ctx.arc(lx, sy + 22, filled ? 4.2 : 3.4, 0, Math.PI * 2);
            ctx.fillStyle = filled ? (branchColor ?? '#f7cf54') : '#5d4d46';
            ctx.fill();
            if (filled) {
              ctx.fillStyle = '#fff9d6';
              ctx.beginPath();
              ctx.arc(lx - 1.2, sy + 20.8, 1.4, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        // TV remote rounded numeric badge [1..6]
        if (st.showTvKeys) {
          const kx = sx - 36;
          const ky = sy - 16;
          traceRoundedRect(ctx, kx - 10, ky - 10, 20, 20, 6);
          ctx.fillStyle = isSelected ? '#ffdf6b' : '#261a15';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = isSelected ? INK : '#ffdf6b';
          ctx.stroke();
          ctx.font = `800 12px ${CEL_FONT}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = isSelected ? INK : '#ffdf6b';
          ctx.fillText(String(idx + 1), kx, ky + 0.5);
        }
      });

      // 8. 50-frame 64×64 enemies sorted by Y (zero CSS filter lag!)
      const activeEnemies = s.enemies
        .map((en) => {
          const p = samplePolylineAt(st.roadMetrics, en.progress);
          return { en, x: Math.round(p.x), y: Math.round(p.y) };
        })
        .sort((a, b) => a.y - b.y);

      for (const { en, x, y } of activeEnemies) {
        const hpPct = Math.max(0, Math.min(1, en.hp / en.maxHp));
        const animKey = st.isPaused ? 'idle' : en.state === 'attack' ? 'attack' : 'walk';
        const frameIdx = resolveEnemyAnimFrame(
          animKey,
          animKey === 'attack' ? en.attackAge / 0.52 : s.elapsed + en.id * 0.13,
          animKey === 'idle' ? 8 : 12,
        );
        const miniMult = en.isMiniSplit && !en.isBoss ? 0.68 : 1;
        const size = Math.round(getEnemySpriteSize(en.enemyKey, en.isBoss) * 1.24 * miniMult);
        const { canvas: bmp, headTopFrac } = getEnemyBitmapInfo64(
          en.enemyKey,
          animKey,
          frameIdx,
          en.hitFlash > 0.25,
        );
        const drawY = y - size + 8;
        const headY = Math.round(drawY + headTopFrac * size);

        // Smooth elliptical enemy contact shadow
        ctx.fillStyle = 'rgba(20, 16, 14, 0.34)';
        ctx.beginPath();
        ctx.ellipse(
          x,
          y + 4,
          en.isBoss ? 22 : en.isMiniSplit ? 10 : 15,
          en.isBoss ? 7 : en.isMiniSplit ? 3.5 : 5,
          0,
          0,
          Math.PI * 2,
        );
        ctx.fill();

        ctx.drawImage(bmp, x - size / 2, drawY, size, size);

        // Signature Slow (icy cel ring + frost aura) & Stun (orbiting twinkling golden stars)
        if (en.slowTimer > 0) {
          ctx.save();
          ctx.strokeStyle = '#7ce8ff';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(x, y + 1, 18, 7, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = 'rgba(124, 232, 255, 0.2)';
          ctx.beginPath();
          ctx.ellipse(x, drawY + size * 0.62, size * 0.28, size * 0.32, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        if (en.stunTimer > 0) {
          ctx.save();
          for (let si = 0; si < 2; si++) {
            const ang = s.elapsed * 7 + en.id + si * Math.PI;
            const sx = x + Math.cos(ang) * 11;
            const sy = headY - 12 + Math.sin(ang) * 3.5;
            ctx.fillStyle = '#ffe066';
            ctx.strokeStyle = INK;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(sx, sy, 3.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }
        // Legendary Archer: Wrath of the Forest thorny bramble root wrap
        if ((en.rootTimer ?? 0) > 0) {
          ctx.save();
          ctx.strokeStyle = INK;
          ctx.lineWidth = 4.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.ellipse(x, y + 1, 17, 6.5, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#38a84e';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.ellipse(x, y + 1, 17, 6.5, 0, 0, Math.PI * 2);
          ctx.stroke();
          // Curved spiky thorns clutching legs
          for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(x + side * 12, y + 2);
            ctx.quadraticCurveTo(x + side * 17, y - 10, x + side * 8, y - 20);
            ctx.strokeStyle = INK;
            ctx.lineWidth = 4.5;
            ctx.stroke();
            ctx.strokeStyle = '#4ade80';
            ctx.lineWidth = 2.2;
            ctx.stroke();
          }
          ctx.restore();
        }
        // Legendary Archer: Poison bubbling droplets
        if ((en.poisonTimer ?? 0) > 0) {
          ctx.save();
          for (let pi = 0; pi < 2; pi++) {
            const u = (s.elapsed * 1.4 + en.id * 0.27 + pi * 0.5) % 1;
            const pxP = x + Math.sin(u * Math.PI * 2 + pi * 2.1) * 11;
            const pyP = y - 6 - u * 28;
            ctx.globalAlpha = Math.sin(u * Math.PI) * 0.92;
            ctx.fillStyle = '#5ef274';
            ctx.strokeStyle = '#154722';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(pxP, pyP, 3.1, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }

        // Smooth cel-shaded Boss golden crown
        if (en.isBoss) {
          ctx.save();
          ctx.fillStyle = '#f5c742';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2;
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(x - 10, headY - 6);
          ctx.lineTo(x - 11, headY - 16);
          ctx.lineTo(x - 4, headY - 11);
          ctx.lineTo(x, headY - 19);
          ctx.lineTo(x + 4, headY - 11);
          ctx.lineTo(x + 11, headY - 16);
          ctx.lineTo(x + 10, headY - 6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#e82e35';
          ctx.beginPath();
          ctx.arc(x, headY - 10, 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        const bw = en.isBoss ? 50 : en.isMiniSplit ? 26 : 34;
        const bh = en.isBoss ? 7 : en.isMiniSplit ? 5 : 6;
        const barY = en.isBoss ? headY - 29 : headY - 11;
        // Enemy shield bar (cyan-silver) & healer aura indicator
        if (en.skillTrait === 'healer') {
          ctx.strokeStyle = 'rgba(125, 232, 137, 0.58)';
          ctx.lineWidth = 2.4;
          const hr = 18 + Math.sin(s.elapsed * 5 + en.id) * 3;
          ctx.beginPath();
          ctx.ellipse(x, y, hr, hr * 0.6, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        // Smooth capsule HP bar
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.moveTo(x - bw / 2 + bh / 2, barY);
        ctx.lineTo(x + bw / 2 - bh / 2, barY);
        ctx.arc(x + bw / 2 - bh / 2, barY + bh / 2, bh / 2, -Math.PI / 2, Math.PI / 2);
        ctx.lineTo(x - bw / 2 + bh / 2, barY + bh);
        ctx.arc(x - bw / 2 + bh / 2, barY + bh / 2, bh / 2, Math.PI / 2, Math.PI * 1.5);
        ctx.closePath();
        ctx.fill();

        const fw = Math.max(3, (bw - 3) * hpPct);
        ctx.fillStyle = en.isBoss ? '#f5cc58' : hpPct > 0.45 ? '#6cd45e' : '#ea4c46';
        ctx.fillRect(x - bw / 2 + 1.5, barY + 1.5, fw, bh - 3);
        if ((en.shield ?? 0) > 0 && (en.maxShield ?? 0) > 0) {
          const shPct = Math.max(0, Math.min(1, (en.shield ?? 0) / (en.maxShield ?? 1)));
          ctx.fillStyle = '#243a4d';
          ctx.fillRect(x - bw / 2 + 1, barY - 4, bw - 2, 3.5);
          ctx.fillStyle = '#8ef0ff';
          ctx.fillRect(x - bw / 2 + 1.5, barY - 3.5, Math.max(2, (bw - 3) * shPct), 2.5);
        }
      }

      // 8b. Playable 128×128 Hero on the battlefield
      const hero = s.hero;
      if (hero) {
        const hx = Math.round(hero.x);
        const hy = Math.round(hero.y);
        const hDef = HERO_DEFS[hero.heroId];

        // Move order ripple ring
        if (hero.moveOrderRingTimer > 0) {
          const mt = 1 - Math.min(1, hero.moveOrderRingTimer / 0.55);
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - mt);
          ctx.strokeStyle = hDef.accentColor;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(Math.round(hero.targetX), Math.round(hero.targetY), 10 + mt * 22, 6 + mt * 13, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        if (hero.isDead) {
          if (hero.dieAnimAge < 0.72) {
            // Crisp 5-frame die collapse animation
            const dieIdx = resolveHeroAnimFrame('die', hero.dieAnimAge, 7);
            const hBmp = getHeroBitmap128(hero.heroId, 'die', dieIdx, hero.dieAnimAge < 0.14);
            const hSize = 80;
            const hDrawY = hy - hSize + 10;
            ctx.save();
            ctx.globalAlpha = Math.max(0.25, 1 - Math.max(0, (hero.dieAnimAge - 0.36) / 0.36) * 0.75);
            if (hero.facing === -1) {
              ctx.translate(hx, 0);
              ctx.scale(-1, 1);
              ctx.drawImage(hBmp, -hSize / 2, hDrawY, hSize, hSize);
            } else {
              ctx.drawImage(hBmp, hx - hSize / 2, hDrawY, hSize, hSize);
            }
            ctx.restore();
          } else {
            // Compact respawn emblem ring
            ctx.fillStyle = 'rgba(22, 18, 14, 0.62)';
            ctx.beginPath();
            ctx.ellipse(hx, hy - 8, 22, 14, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ffdf6b';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.font = `800 12px ${CEL_FONT}`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#ffdf6b';
            ctx.fillText(`${Math.ceil(hero.reviveTimer)}s`, hx, hy - 8);
          }
        } else {
          // Grounded soft oval shadow + hero aura ring
          ctx.fillStyle = 'rgba(22, 16, 12, 0.34)';
          ctx.beginPath();
          ctx.ellipse(hx, hy + 4, 22, 7, 0, 0, Math.PI * 2);
          ctx.fill();
          const hPulse = 0.5 + 0.5 * Math.sin(s.elapsed * 4.2);
          ctx.strokeStyle = st.heroMoveMode ? '#ffdf6b' : hDef.accentColor;
          ctx.lineWidth = st.heroMoveMode ? 3.5 : 2.5;
          ctx.globalAlpha = 0.65 + hPulse * 0.3;
          ctx.beginPath();
          if (st.heroMoveMode) ctx.setLineDash([7, 5]);
          ctx.ellipse(hx, hy + 2, st.heroMoveMode ? 30 : 24, st.heroMoveMode ? 14 : 11, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.globalAlpha = 1;

          const hFps = hero.animState === 'attack' ? 28 : hero.animState === 'walk' ? 14 : 8;
          const hFrameIdx = resolveHeroAnimFrame(hero.animState, s.elapsed, hFps);
          const hBmp = getHeroBitmap128(hero.heroId, hero.animState, hFrameIdx, hero.hitFlash > 0.25);
          const hSize = 84;
          const hDrawY = hy - hSize + 10;
          const isHeroAttacking = hero.animState === 'attack';
          const lungePhase = isHeroAttacking ? Math.sin(Math.min(1, Math.max(0, 1 - hero.attackAnimTimer / 0.45)) * Math.PI) : 0;
          const hDir = hero.facing === -1 ? -1 : 1;
          ctx.save();
          ctx.translate(hx + hDir * lungePhase * 5.5, hy);
          if (isHeroAttacking) {
            ctx.rotate(hDir * lungePhase * 0.085);
          }
          if (hDir === -1) {
            ctx.scale(-1, 1);
          }
          ctx.drawImage(hBmp, -hSize / 2, hDrawY - hy, hSize, hSize);
          ctx.restore();

          // Smooth rounded Hero HP + XP bar + Lv chip
          const hPct = Math.max(0, Math.min(1, hero.hp / hero.maxHp));
          const xpPct =
            hero.level >= 5 ? 1 : Math.max(0, Math.min(1, hero.xp / Math.max(1, hero.xpToNext)));
          const hBarY = hy - 70;
          traceRoundedRect(ctx, hx - 21, hBarY, 42, 9, 4.5);
          ctx.fillStyle = INK;
          ctx.fill();
          traceRoundedRect(ctx, hx - 19, hBarY + 2, Math.max(4, Math.round(38 * hPct)), 3, 1.5);
          ctx.fillStyle = hPct > 0.45 ? '#5ce68a' : '#ff6b6b';
          ctx.fill();
          traceRoundedRect(ctx, hx - 19, hBarY + 6, 38, 2, 1);
          ctx.fillStyle = '#3b2d26';
          ctx.fill();
          traceRoundedRect(ctx, hx - 19, hBarY + 6, Math.max(2, Math.round(38 * xpPct)), 2, 1);
          ctx.fillStyle = '#7ce8ff';
          ctx.fill();

          traceRoundedRect(ctx, hx - 42, hBarY - 2, 20, 13, 6);
          ctx.fillStyle = hero.level >= 5 ? '#f5cc58' : '#3b2d26';
          ctx.fill();
          ctx.lineWidth = 1.8;
          ctx.strokeStyle = INK;
          ctx.stroke();
          ctx.font = `800 9.5px ${CEL_FONT}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = hero.level >= 5 ? INK : '#ffdf6b';
          ctx.fillText(`L${hero.level}`, hx - 32, hBarY + 5);
        }
      }

      // 8c. Battlefield Treasure Chest Drops
      if (s.chests && s.chests.length > 0) {
        for (const ch of s.chests) {
          const def = TREASURE_CHEST_DEFS[ch.kind];
          const bob = Math.sin(s.elapsed * 5.2 + ch.id) * 3;
          const cx = ch.x;
          const cy = ch.y + bob;
          const pulse = 0.5 + 0.5 * Math.sin(s.elapsed * 6.5 + ch.id);
          ctx.save();
          ctx.globalAlpha = 0.55 + pulse * 0.35;
          ctx.fillStyle = def.glowColor;
          ctx.beginPath();
          ctx.ellipse(cx, ch.y + 8, 20 + pulse * 4, 10 + pulse * 2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          traceRoundedRect(ctx, cx - 14, cy - 11, 28, 21, 5);
          ctx.fillStyle = '#8a5226';
          ctx.fill();
          ctx.lineWidth = 2.8;
          ctx.strokeStyle = INK;
          ctx.stroke();
          traceRoundedRect(ctx, cx - 13, cy - 10, 26, 9, 4);
          ctx.fillStyle = def.color;
          ctx.fill();
          traceRoundedRect(ctx, cx - 10, cy - 8.5, 20, 2.5, 1);
          ctx.fillStyle = '#fff9d6';
          ctx.fill();
          traceRoundedRect(ctx, cx - 3.5, cy - 5, 7, 8, 2);
          ctx.fillStyle = '#ffdf6b';
          ctx.fill();
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = INK;
          ctx.stroke();
          const tPct = Math.max(0, Math.min(1, ch.ttl / Math.max(1, ch.maxTtl)));
          traceRoundedRect(ctx, cx - 13, cy + 12, 26, 4.5, 2);
          ctx.fillStyle = INK;
          ctx.fill();
          traceRoundedRect(ctx, cx - 11.5, cy + 13, Math.max(2, 23 * tPct), 2.5, 1);
          ctx.fillStyle = tPct > 0.3 ? def.color : '#ff5e4d';
          ctx.fill();
          ctx.font = `800 10.5px ${CEL_FONT}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = 3;
          ctx.strokeStyle = INK;
          ctx.strokeText(def.label, cx, cy - 19);
          ctx.fillStyle = def.color;
          ctx.fillText(def.label, cx, cy - 19);
        }
      }

      // Dying enemies (5-frame crumble)
      for (const d of s.dyingEnemies) {
        const frameIdx = resolveEnemyAnimFrame('die', d.age / d.duration);
        const miniMult = d.isMiniSplit && !d.isBoss ? 0.68 : 1;
        const size = Math.round(getEnemySpriteSize(d.enemyKey, d.isBoss) * 1.18 * miniMult);
        const bmp = getEnemyBitmap64(d.enemyKey, 'die', frameIdx);
        ctx.globalAlpha = Math.max(0, 1 - Math.pow(d.age / d.duration, 2));
        ctx.drawImage(bmp, Math.round(d.x - size / 2), Math.round(d.y - size + 8), size, size);
      }
      ctx.globalAlpha = 1;

      // 9. Smooth 2D Cel-Shaded Projectiles (feathered bolt, iron bomb, glowing arcane orb)
      for (const pr of s.projectiles) {
        const px = pr.x;
        const py = pr.y;
        if (pr.kind === 'archer') {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate((pr.angleDeg * Math.PI) / 180);
          // Subtle motion streak behind arrow (emerald glow for Legendary Poison Arrow!)
          ctx.strokeStyle = pr.isPoisonArrow
            ? 'rgba(74, 222, 128, 0.72)'
            : 'rgba(255, 248, 210, 0.45)';
          ctx.lineWidth = pr.isPoisonArrow ? 4.4 : 3;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-28, 0);
          ctx.lineTo(-14, 0);
          ctx.stroke();
          // Inked wooden shaft
          ctx.strokeStyle = INK;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(-15, 0);
          ctx.lineTo(10, 0);
          ctx.stroke();
          ctx.strokeStyle = pr.isPoisonArrow ? '#3da856' : '#c48349';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(-14, 0);
          ctx.lineTo(9, 0);
          ctx.stroke();
          // Steel + gold (or toxic emerald) pointed arrowhead
          ctx.fillStyle = pr.isPoisonArrow ? '#7aff95' : '#e8f4ff';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(16, 0);
          ctx.lineTo(6, -5);
          ctx.lineTo(8.5, 0);
          ctx.lineTo(6, 5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Crimson (or emerald) swept feather fletching
          ctx.fillStyle = pr.isPoisonArrow ? '#22c55e' : '#d9383a';
          ctx.beginPath();
          ctx.moveTo(-17, -5);
          ctx.lineTo(-11, -5);
          ctx.lineTo(-9, 0);
          ctx.lineTo(-11, 5);
          ctx.lineTo(-17, 5);
          ctx.lineTo(-14, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (pr.kind === 'cannon') {
          ctx.save();
          const bRad = pr.isClusterSub ? 6.5 : pr.isLegendaryCluster ? 11.5 : 9.5;
          if (pr.isLegendaryCluster || pr.isClusterSub) {
            ctx.fillStyle = 'rgba(255, 148, 46, 0.34)';
            ctx.beginPath();
            ctx.arc(px, py, bRad + 5, 0, Math.PI * 2);
            ctx.fill();
          }
          // Dark iron bomb sphere with cel rim highlight
          ctx.fillStyle = pr.isClusterSub ? '#b54a1d' : pr.isLegendaryCluster ? '#4f2419' : '#2d3748';
          ctx.strokeStyle = pr.isLegendaryCluster ? '#f7c948' : INK;
          ctx.lineWidth = pr.isClusterSub ? 2.2 : 2.8;
          ctx.beginPath();
          ctx.arc(px, py, bRad, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Glossy curved specular highlight
          ctx.fillStyle = pr.isClusterSub ? '#ffb67a' : '#8fa4bf';
          ctx.beginPath();
          ctx.ellipse(px - bRad * 0.3, py - bRad * 0.32, bRad * 0.42, bRad * 0.28, -0.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f2f8ff';
          ctx.beginPath();
          ctx.arc(px - bRad * 0.38, py - bRad * 0.4, bRad * 0.16, 0, Math.PI * 2);
          ctx.fill();
          // Flickering bright orange fuse spark
          ctx.fillStyle = pr.isLegendaryCluster ? '#ffe066' : '#ff7b24';
          ctx.beginPath();
          ctx.arc(px + bRad * 0.65, py - bRad * 0.82, pr.isClusterSub ? 3.2 : 4.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fff8b8';
          ctx.beginPath();
          ctx.arc(px + bRad * 0.65, py - bRad * 0.82, pr.isClusterSub ? 1.5 : 2.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          ctx.save();
          // Outer arcane glow halo
          const mg = ctx.createRadialGradient(px, py, 2, px, py, 16);
          mg.addColorStop(0, 'rgba(110, 240, 255, 0.72)');
          mg.addColorStop(0.55, 'rgba(148, 86, 255, 0.28)');
          mg.addColorStop(1, 'rgba(148, 86, 255, 0)');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(px, py, 16, 0, Math.PI * 2);
          ctx.fill();
          // Glowing cyan rune orb with inked rim
          ctx.fillStyle = '#38d8ff';
          ctx.strokeStyle = '#143366';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(px, py, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#f4ffff';
          ctx.beginPath();
          ctx.arc(px - 1.5, py - 1.5, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 10. Smooth 2D Cel-Shaded Explosions & AoE Shockwaves (ZERO square fillRects!)
      const drawCelStarburst = (
        cx: number,
        cy: number,
        outerR: number,
        innerR: number,
        spikes: number,
        fill: string,
        stroke?: string,
        lw = 2.5,
      ) => {
        ctx.beginPath();
        for (let i = 0; i < spikes * 2; i++) {
          const ang = (i * Math.PI) / spikes - Math.PI / 2;
          const r = i % 2 === 0 ? outerR : innerR;
          const sx = cx + Math.cos(ang) * r;
          const sy = cy + Math.sin(ang) * r;
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = lw;
          ctx.lineJoin = 'round';
          ctx.stroke();
        }
      };

      for (const b of s.blasts) {
        const t = Math.min(1, b.age / b.duration);
        const sz = Math.max(5, b.radius * (0.48 + t * 0.56));
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - t);
        const bx = b.x;
        const by = b.y;
        if (b.kind === 'explosion') {
          // Ground shockwave ellipse
          ctx.beginPath();
          ctx.ellipse(
            bx,
            by,
            b.radius * (0.58 + t * 0.48),
            b.radius * 0.7 * (0.58 + t * 0.48),
            0,
            0,
            Math.PI * 2,
          );
          ctx.fillStyle = 'rgba(255, 134, 48, 0.22)';
          ctx.fill();
          ctx.strokeStyle = '#ffdf6b';
          ctx.lineWidth = 3.5;
          ctx.stroke();

          // Billowing cel smoke puff ring expanding outward
          for (let sm = 0; sm < 6; sm++) {
            const ang = (sm / 6) * Math.PI * 2 + 0.35;
            const sd = b.radius * (0.28 + t * 0.58);
            const pxS = bx + Math.cos(ang) * sd;
            const pyS = by + Math.sin(ang) * sd * 0.62 - t * 14;
            const sr = (7 + (sm % 2) * 3.5) * (1 - t * 0.42);
            ctx.fillStyle = sm % 2 === 0 ? '#7D6A62' : '#A68E80';
            ctx.beginPath();
            ctx.arc(pxS, pyS, Math.max(1, sr), 0, Math.PI * 2);
            ctx.fill();
          }

          drawCelStarburst(bx, by, sz * 0.92, sz * 0.46, 8, '#f06424', INK, 2.2);
          drawCelStarburst(bx, by, sz * 0.64, sz * 0.34, 8, '#ffda59');
          ctx.fillStyle = '#fffbe6';
          ctx.beginPath();
          ctx.arc(bx, by, sz * 0.24, 0, Math.PI * 2);
          ctx.fill();

          // Flying golden ember sparks
          for (let em = 0; em < 6; em++) {
            const ang = (em * 1.05) + 0.2;
            const ed = b.radius * (0.35 + t * 0.92);
            const ex = bx + Math.cos(ang) * ed;
            const ey = by + Math.sin(ang) * ed * 0.65 - Math.sin(t * Math.PI) * 26;
            ctx.fillStyle = em % 2 === 0 ? '#fff5a6' : '#ff9440';
            ctx.beginPath();
            ctx.arc(ex, ey, Math.max(1, 3.2 * (1 - t * 0.5)), 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (b.kind === 'upgradeBurst') {
          // Golden construction/evolution ring + stone dust puffs + rising sparkle stars
          const rX = b.radius * (0.38 + t * 0.85);
          const rY = rX * 0.52;
          ctx.beginPath();
          ctx.ellipse(bx, by + 6, rX, rY, 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 224, 102, 0.24)';
          ctx.fill();
          ctx.strokeStyle = b.color ?? '#ffe066';
          ctx.lineWidth = Math.max(1.5, 5.5 * (1 - t * 0.6));
          ctx.stroke();

          // Secondary inner radiant ring
          ctx.beginPath();
          ctx.ellipse(bx, by + 6, rX * 0.68, rY * 0.68, 0, 0, Math.PI * 2);
          ctx.strokeStyle = '#fff9d6';
          ctx.lineWidth = Math.max(1, 3 * (1 - t * 0.65));
          ctx.stroke();

          // Soft cream stone-dust puffs at pad rim
          for (let dp = 0; dp < 6; dp++) {
            const ang = (dp / 6) * Math.PI * 2 + t * 0.4;
            const pxD = bx + Math.cos(ang) * (b.radius * (0.45 + t * 0.55));
            const pyD = by + 8 + Math.sin(ang) * (b.radius * 0.22) - t * 18;
            ctx.fillStyle = '#efe2c6';
            ctx.beginPath();
            ctx.arc(pxD, pyD, Math.max(1, (8 + (dp % 2) * 3) * (1 - t * 0.65)), 0, Math.PI * 2);
            ctx.fill();
          }

          // Rising vertical light beam shimmer
          const beamAlpha = Math.max(0, (1 - t) * 0.42);
          const bg = ctx.createLinearGradient(bx, by + 6, bx, by - 96);
          bg.addColorStop(0, `rgba(255, 232, 128, ${beamAlpha.toFixed(2)})`);
          bg.addColorStop(1, 'rgba(255, 248, 200, 0)');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.moveTo(bx - 30, by + 6);
          ctx.lineTo(bx + 30, by + 6);
          ctx.lineTo(bx + 18, by - 96);
          ctx.lineTo(bx - 18, by - 96);
          ctx.closePath();
          ctx.fill();

          // 4-point rising golden sparkles
          for (let sp = 0; sp < 7; sp++) {
            const ang = sp * 0.92;
            const sxSp = bx + Math.cos(ang) * (14 + sp * 4.5 + t * 18);
            const sySp = by + 2 - t * (56 + (sp % 3) * 24) + Math.sin(ang) * 8;
            drawCelStarburst(sxSp, sySp, 7 * (1 - t * 0.35), 2.5 * (1 - t * 0.35), 4, '#fff8bf', INK, 1.1);
          }
        } else if (b.kind === 'magic') {
          ctx.beginPath();
          ctx.arc(bx, by, sz, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(92, 235, 255, 0.24)';
          ctx.fill();
          ctx.strokeStyle = '#8ef5ff';
          ctx.lineWidth = 3.5;
          ctx.stroke();
          drawCelStarburst(bx, by, sz * 0.66, sz * 0.24, 4, '#f5ffff');
        } else if (b.kind === 'arrowRain') {
          ctx.beginPath();
          ctx.ellipse(bx, by, b.radius, b.radius * 0.7, 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(125, 232, 137, 0.2)';
          ctx.fill();
          ctx.strokeStyle = '#7de889';
          ctx.lineWidth = 3.5;
          ctx.stroke();
          for (let i = 0; i < 12; i++) {
            const ang = (i * 2.3999) + t * 0.6;
            const dist = (i % 4) * (b.radius * 0.24) + 12;
            const ax = bx + Math.cos(ang) * dist;
            const ay = by + Math.sin(ang) * dist * 0.65 - (1 - t) * 140;
            ctx.strokeStyle = INK;
            ctx.lineWidth = 4.2;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(ax, ay - 22);
            ctx.lineTo(ax, ay + 2);
            ctx.stroke();
            ctx.strokeStyle = '#c48349';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = '#7de889';
            ctx.beginPath();
            ctx.moveTo(ax, ay + 8);
            ctx.lineTo(ax - 4.5, ay - 1);
            ctx.lineTo(ax + 4.5, ay - 1);
            ctx.closePath();
            ctx.fill();
          }
        } else if (b.kind === 'meteor') {
          ctx.beginPath();
          ctx.ellipse(bx, by, b.radius * (0.4 + t * 0.72), b.radius * 0.7 * (0.4 + t * 0.72), 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 110, 45, 0.28)';
          ctx.fill();
          ctx.strokeStyle = '#ffdf6b';
          ctx.lineWidth = 5;
          ctx.stroke();
          if (t < 0.48) {
            const drop = (0.48 - t) * 540;
            const mx = bx + drop * 0.45;
            const my = by - drop;
            // Flaming tail
            ctx.strokeStyle = 'rgba(255, 138, 46, 0.75)';
            ctx.lineWidth = 22;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(mx + 22, my - 42);
            ctx.lineTo(mx, my);
            ctx.stroke();
            // Round molten meteor boulder
            ctx.fillStyle = '#d9452b';
            ctx.strokeStyle = INK;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(mx, my, 22, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#ffdf6b';
            ctx.beginPath();
            ctx.arc(mx - 4, my - 4, 12, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fff9e6';
            ctx.beginPath();
            ctx.arc(mx - 6, my - 6, 5.5, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const burst = Math.max(8, b.radius * (0.92 - (t - 0.48) * 0.75));
            drawCelStarburst(bx, by, burst, burst * 0.52, 10, '#ff7d30', INK, 2.5);
            drawCelStarburst(bx, by, burst * 0.65, burst * 0.34, 8, '#fff4bd');
          }
        } else if (b.kind === 'freezeRing') {
          ctx.fillStyle = `rgba(124, 232, 255, ${(0.26 * (1 - t)).toFixed(2)})`;
          ctx.fillRect(0, 0, TRIO_ARENA_W, TRIO_ARENA_H);
          ctx.beginPath();
          ctx.ellipse(TRIO_ARENA_W / 2, TRIO_ARENA_H / 2, t * 620, t * 380, 0, 0, Math.PI * 2);
          ctx.strokeStyle = '#c2f6ff';
          ctx.lineWidth = 8;
          ctx.stroke();
        } else if (b.kind === 'healPulse') {
          ctx.beginPath();
          ctx.ellipse(bx, by, b.radius * (0.45 + t * 0.6), b.radius * 0.62 * (0.45 + t * 0.6), 0, 0, Math.PI * 2);
          ctx.strokeStyle = '#7de889';
          ctx.lineWidth = 4;
          ctx.stroke();
        } else if (b.kind === 'heroSkill') {
          const accent = b.color ?? '#ffdf6b';
          const rxH = b.radius * (0.3 + t * 0.85);
          const ryH = rxH * 0.62;
          ctx.beginPath();
          ctx.ellipse(bx, by, rxH, ryH, 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 223, 107, 0.22)';
          ctx.fill();
          ctx.strokeStyle = accent;
          ctx.lineWidth = 6.5 * (1 - t * 0.45);
          ctx.stroke();
          // Outer thin shockwave echo ring
          ctx.beginPath();
          ctx.ellipse(bx, by, rxH * 1.18, ryH * 1.18, 0, 0, Math.PI * 2);
          ctx.strokeStyle = '#fff8cf';
          ctx.lineWidth = 2.6 * (1 - t * 0.6);
          ctx.stroke();
          // Radial sunburst rays emanating from skill center
          drawCelStarburst(bx, by, b.radius * (0.55 + t * 0.3), b.radius * 0.2, 10, accent, INK, 2);
          drawCelStarburst(bx, by, b.radius * (0.32 + t * 0.2), b.radius * 0.14, 8, '#fffbe6');
        } else if (b.kind === 'brambleTrap') {
          // Legendary Archer: Wrath of the Forest thorny root eruption
          const rxB = b.radius * (0.42 + Math.min(1, t * 2.2) * 0.58);
          const ryB = rxB * 0.62;
          ctx.beginPath();
          ctx.ellipse(bx, by + 4, rxB, ryB, 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(34, 138, 56, 0.28)';
          ctx.fill();
          ctx.strokeStyle = '#4ade80';
          ctx.lineWidth = 3.5;
          ctx.stroke();
          // Rising spiky forest root spikes around trap perimeter
          const spikePop = Math.sin(Math.min(1, t * 1.45) * Math.PI);
          for (let ri = 0; ri < 7; ri++) {
            const ang = (ri / 7) * Math.PI * 2 + 0.3;
            const rdx = Math.cos(ang) * rxB * 0.72;
            const rdy = Math.sin(ang) * ryB * 0.72;
            const hSpike = (24 + (ri % 2) * 14) * Math.max(0.25, spikePop);
            ctx.beginPath();
            ctx.moveTo(bx + rdx - 6, by + rdy + 4);
            ctx.quadraticCurveTo(bx + rdx + (ri % 2 === 0 ? 7 : -7), by + rdy - hSpike * 0.6, bx + rdx, by + rdy - hSpike);
            ctx.quadraticCurveTo(bx + rdx + (ri % 2 === 0 ? 11 : -11), by + rdy - hSpike * 0.3, bx + rdx + 6, by + rdy + 4);
            ctx.closePath();
            ctx.fillStyle = ri % 2 === 0 ? '#2f8f46' : '#4ade80';
            ctx.fill();
            ctx.strokeStyle = INK;
            ctx.lineWidth = 2;
            ctx.stroke();
          }
          // Fluttering emerald leaves
          for (let lf = 0; lf < 5; lf++) {
            const ang = lf * 1.25 + t * 2.2;
            const lx = bx + Math.cos(ang) * (b.radius * (0.25 + t * 0.55));
            const ly = by - t * 44 + Math.sin(ang) * 14;
            ctx.fillStyle = lf % 2 === 0 ? '#86efac' : '#4ade80';
            ctx.beginPath();
            ctx.ellipse(lx, ly, 4.5, 2.5, ang, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (b.kind === 'deathRayRing') {
          // Legendary Mage: Arcane disintegration crimson-white vortex ring
          const rxD = b.radius * (0.35 + t * 0.9);
          const ryD = rxD * 0.62;
          ctx.beginPath();
          ctx.ellipse(bx, by + 2, rxD, ryD, 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(244, 63, 94, 0.28)';
          ctx.fill();
          ctx.strokeStyle = '#fb7185';
          ctx.lineWidth = 4.5 * (1 - t * 0.5);
          ctx.stroke();
          drawCelStarburst(bx, by - 6, b.radius * (0.72 - t * 0.2), b.radius * 0.25, 8, '#fda4af', '#881337', 2);
          drawCelStarburst(bx, by - 6, b.radius * 0.4, b.radius * 0.16, 6, '#fffdf5');
        } else if (b.kind === 'comboBurst') {
          ctx.beginPath();
          ctx.ellipse(bx, by, b.radius * (0.35 + t * 0.7), b.radius * 0.65 * (0.35 + t * 0.7), 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(124, 232, 255, 0.24)';
          ctx.fill();
          ctx.strokeStyle = b.color ?? '#ffdf6b';
          ctx.lineWidth = 5;
          ctx.stroke();
          drawCelStarburst(bx, by, sz * 0.62, sz * 0.24, 6, b.color ?? '#ffdf6b');
        } else {
          drawCelStarburst(bx, by, sz * 0.78, sz * 0.34, 6, '#ffe066');
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;

      // 10b. Chain lightning combo arcs (SÉT LAN!)
      if (s.lightningArcs && s.lightningArcs.length > 0) {
        ctx.save();
        for (const arc of s.lightningArcs) {
          const t = Math.min(1, arc.age / arc.duration);
          ctx.globalAlpha = Math.max(0, 1 - t);
          ctx.strokeStyle = arc.color;
          ctx.lineWidth = 4;
          const mx = (arc.x1 + arc.x2) / 2 + Math.sin(s.elapsed * 45 + arc.id) * 14;
          const my = (arc.y1 + arc.y2) / 2 - 10;
          ctx.beginPath();
          ctx.moveTo(arc.x1, arc.y1);
          ctx.lineTo(mx, my);
          ctx.lineTo(arc.x2, arc.y2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 10b-2. Legendary Mage: Arcane Wizard Death Ray Laser Beam!
      if (s.beams && s.beams.length > 0) {
        ctx.save();
        for (const beam of s.beams) {
          const t = Math.min(1, beam.age / beam.duration);
          const fade = Math.max(0, 1 - t * t);
          const pulse = 1 + 0.16 * Math.sin(s.elapsed * 60 + beam.id);
          ctx.globalAlpha = fade;
          ctx.lineCap = 'round';
          // Wide outer cosmic magenta glow
          ctx.strokeStyle = beam.color;
          ctx.lineWidth = (beam.executed ? 22 : 16) * fade * pulse;
          ctx.beginPath();
          ctx.moveTo(beam.x1, beam.y1);
          ctx.lineTo(beam.x2, beam.y2);
          ctx.stroke();
          // Mid crimson-rose energy sheath
          ctx.strokeStyle = '#fda4af';
          ctx.lineWidth = (beam.executed ? 11 : 8) * fade * pulse;
          ctx.beginPath();
          ctx.moveTo(beam.x1, beam.y1);
          ctx.lineTo(beam.x2, beam.y2);
          ctx.stroke();
          // Razor-bright pure white laser center
          ctx.strokeStyle = '#fffdf8';
          ctx.lineWidth = (beam.executed ? 5 : 3.5) * fade;
          ctx.beginPath();
          ctx.moveTo(beam.x1, beam.y1);
          ctx.lineTo(beam.x2, beam.y2);
          ctx.stroke();
          // Charging orb on tower crystal spire
          ctx.fillStyle = beam.color;
          ctx.beginPath();
          ctx.arc(beam.x1, beam.y1, 14 * fade, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fffdf8';
          ctx.beginPath();
          ctx.arc(beam.x1, beam.y1, 7 * fade, 0, Math.PI * 2);
          ctx.fill();
          // Target incineration flare
          ctx.fillStyle = '#fffdf8';
          ctx.strokeStyle = beam.color;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(beam.x2, beam.y2, (beam.executed ? 18 : 13) * fade, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // 10c. Biome-matched smooth ambient floating particles (zero square fillRect!)
      const biomeId = mod?.biome.id ?? 'meadow';
      const pCount = biomeId === 'blossom' || biomeId === 'snow' ? 18 : 12;
      for (let i = 0; i < pCount; i++) {
        const seed = i * 97.31;
        if (biomeId === 'blossom') {
          const px = ((i * 83 + s.elapsed * (22 + (i % 4) * 6) + Math.sin(s.elapsed * 1.4 + seed) * 18) % TRIO_ARENA_W);
          const py = ((i * 61 + s.elapsed * (28 + (i % 3) * 8)) % TRIO_ARENA_H);
          const tilt = Math.sin(s.elapsed * 2.8 + seed) * 0.9;
          ctx.fillStyle = i % 3 === 0 ? '#ffd1e4' : '#ff9ec4';
          ctx.globalAlpha = 0.8;
          ctx.beginPath();
          ctx.ellipse(px, py, 3.8, 2, tilt, 0, Math.PI * 2);
          ctx.fill();
        } else if (biomeId === 'autumn') {
          const px = ((i * 91 + s.elapsed * (28 + (i % 4) * 7) + Math.sin(s.elapsed * 1.8 + seed) * 14) % TRIO_ARENA_W);
          const py = ((i * 57 + s.elapsed * (32 + (i % 3) * 7)) % TRIO_ARENA_H);
          const tilt = Math.sin(s.elapsed * 2.6 + seed) * 1.1;
          ctx.fillStyle = i % 2 === 0 ? '#f0a63b' : '#d96234';
          ctx.globalAlpha = 0.76;
          ctx.beginPath();
          ctx.ellipse(px, py, 4.2, 2.2, tilt, 0, Math.PI * 2);
          ctx.fill();
        } else if (biomeId === 'snow') {
          const px = ((i * 73 + s.elapsed * (16 + (i % 3) * 8) + Math.sin(s.elapsed * 1.2 + seed) * 10) % TRIO_ARENA_W);
          const py = ((i * 53 + s.elapsed * (38 + (i % 4) * 8)) % TRIO_ARENA_H);
          ctx.fillStyle = '#f2fbff';
          ctx.globalAlpha = 0.8;
          ctx.beginPath();
          ctx.arc(px, py, i % 3 === 0 ? 2.6 : 1.9, 0, Math.PI * 2);
          ctx.fill();
        } else if (biomeId === 'volcanic') {
          const px = ((i * 89 + Math.sin(s.elapsed * 2.1 + seed) * 20) % TRIO_ARENA_W + TRIO_ARENA_W) % TRIO_ARENA_W;
          const py = TRIO_ARENA_H - ((i * 67 + s.elapsed * (36 + (i % 4) * 12)) % TRIO_ARENA_H);
          ctx.fillStyle = i % 2 === 0 ? '#ffdf6b' : '#ff6b3b';
          ctx.globalAlpha = 0.78;
          ctx.beginPath();
          ctx.ellipse(px, py, 2.1, 3.2, 0.12, 0, Math.PI * 2);
          ctx.fill();
        } else if (biomeId === 'desert') {
          const px = ((i * 97 + s.elapsed * (60 + (i % 3) * 18)) % TRIO_ARENA_W);
          const py = ((i * 71 + Math.sin(s.elapsed * 0.9 + seed) * 16) % TRIO_ARENA_H + TRIO_ARENA_H) % TRIO_ARENA_H;
          ctx.fillStyle = '#fae0a2';
          ctx.globalAlpha = 0.4;
          ctx.beginPath();
          ctx.ellipse(px, py, 5, 1.4, -0.05, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // meadow / swamp sunlit pollen & glowing fireflies
          const px = ((i * 109 + Math.sin(s.elapsed * 0.8 + seed) * 28) % TRIO_ARENA_W + TRIO_ARENA_W) % TRIO_ARENA_W;
          const py = ((i * 79 + Math.cos(s.elapsed * 0.7 + seed) * 20) % TRIO_ARENA_H + TRIO_ARENA_H) % TRIO_ARENA_H;
          ctx.fillStyle = biomeId === 'swamp' ? '#a6ff9e' : '#fff6a6';
          ctx.globalAlpha = 0.34 + 0.4 * (0.5 + 0.5 * Math.sin(s.elapsed * 2.6 + seed));
          ctx.beginPath();
          ctx.arc(px, py, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      // 10d. Subtle atmospheric Stage Mutator overlay
      if (st.mutatorTintRgba) {
        ctx.fillStyle = st.mutatorTintRgba;
        ctx.fillRect(0, 0, TRIO_ARENA_W, TRIO_ARENA_H);
      }
      if (st.mutatorId === 'gold_rain' || st.mutatorId === 'frost_bite') {
        ctx.fillStyle = st.mutatorId === 'gold_rain' ? 'rgba(255, 223, 107, 0.56)' : 'rgba(210, 245, 255, 0.6)';
        ctx.strokeStyle = 'rgba(255, 223, 107, 0.62)';
        ctx.lineCap = 'round';
        ctx.lineWidth = 2.6;
        for (let i = 0; i < 14; i++) {
          const fx = ((i * 79 + s.elapsed * (st.mutatorId === 'gold_rain' ? 35 : 55)) % TRIO_ARENA_W);
          const fy = ((i * 113 + s.elapsed * (st.mutatorId === 'gold_rain' ? 140 : 65)) % TRIO_ARENA_H);
          if (st.mutatorId === 'gold_rain') {
            ctx.beginPath();
            ctx.moveTo(fx, fy);
            ctx.lineTo(fx + 2, fy + 11);
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.arc(fx, fy, 2.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 10e. Kill Streak Fever warm golden edge sparks at ×5+
      if (st.streakCount >= 5) {
        const intensity = Math.min(1, (st.streakCount - 4) / 10);
        ctx.fillStyle = st.streakCount >= 10 ? '#ff9d47' : '#ffdf6b';
        ctx.globalAlpha = 0.44 + intensity * 0.44;
        for (let i = 0; i < 10; i++) {
          const sxp = i % 2 === 0 ? 8 + (i % 3) * 4 : TRIO_ARENA_W - 10 - (i % 3) * 4;
          const syp = TRIO_ARENA_H - ((i * 64 + s.elapsed * 115) % TRIO_ARENA_H);
          ctx.beginPath();
          ctx.ellipse(sxp, syp, 2.4, 5.2, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // 11. Rounded range label badge drawn above props/towers
      if (ro && ro.label) {
        const bx = Math.max(96, Math.min(TRIO_ARENA_W - 96, ro.cx));
        const topY = ro.cy - ro.ry;
        const botY = ro.cy + ro.ry;
        const by = topY < 56 ? Math.min(TRIO_ARENA_H - 42, botY) : topY;
        traceRoundedRect(ctx, bx - 78, by - 13, 156, 26, 13);
        ctx.fillStyle = ro.theme.badgeBg;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        traceRoundedRect(ctx, bx - 75, by - 10, 150, 20, 10);
        ctx.strokeStyle = ro.theme.ring;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.font = `800 12px ${CEL_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = ro.theme.badgeText;
        ctx.fillText(ro.label, bx, by + 0.5);
      }

      // 12. Wave-call skull button
      if (st.showWaveCallButton) {
        drawSkullWaveButton(
          ctx,
          st.callBtnX,
          st.callBtnY,
          st.waveCanCall,
          st.waveLockedByCooldown,
          st.waveCooldownRemaining,
          st.nextWaveNumber,
          st.earlyBonus,
          s.waveCooldown,
          st.autoWaveCountdown,
          s.elapsed,
        );
      }

      // 12. Parabolic elastic floating damage / crit / gold pops
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      for (const pop of s.pops) {
        const t = Math.min(1, pop.age / pop.duration);
        const popScale = pop.scale ?? (pop.isCrit ? 1.28 : 1);
        // Quick elastic overshoot on spawn (t: 0 -> 0.18), settle to popScale
        const bounce = t < 0.18 ? 0.55 + (t / 0.18) * 0.62 : Math.max(popScale * 0.92, popScale * (1.17 - Math.min(0.25, (t - 0.18) * 0.9)));
        const arcY = -Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.58) * (pop.isCrit ? 40 : 28) + t * t * 14;
        const px = pop.x + (pop.vx ?? 0) * t * 34;
        const py = pop.y + arcY;
        const alpha = t < 0.65 ? 1 : Math.max(0, 1 - (t - 0.65) / 0.35);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(px, py);
        ctx.scale(bounce, bounce);
        ctx.font = `${pop.isCrit ? 900 : 800} ${pop.isCrit ? 18 : 15}px ${CEL_FONT}`;
        ctx.lineWidth = pop.isCrit ? 5.2 : 4;
        ctx.strokeStyle = INK;
        ctx.strokeText(pop.text, 0, 0);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, 0, 0);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [simRef]);

  return (
    <div
      ref={containerRef}
      onClick={onDeselect}
      className="battle-backdrop-pattern relative min-h-0 flex-1 w-full overflow-hidden"
    >
      {/* Crisp 1000×560 pixel battlefield canvas (GPU accelerated, zero React DOM churn!) */}
      <div
        style={{
          left: drawBox.left,
          top: drawBox.top,
          width: drawBox.width,
          height: drawBox.height,
        }}
        className="absolute overflow-hidden border-[3px] border-[#1b120e] shadow-[0_0_0_2px_rgba(255,224,102,0.22),0_8px_0_rgba(14,9,8,0.58)]"
      >
        <canvas
          ref={canvasRef}
          width={TRIO_ARENA_W}
          height={TRIO_ARENA_H}
          data-testid="battlefield-canvas"
          onClick={(e) => {
            if (activeSpellTargeting) return;
            e.stopPropagation();
            const rect = e.currentTarget.getBoundingClientRect();
            const ax = Math.max(36, Math.min(TRIO_ARENA_W - 36, ((e.clientX - rect.left) / rect.width) * TRIO_ARENA_W));
            const ay = Math.max(60, Math.min(TRIO_ARENA_H - 42, ((e.clientY - rect.top) / rect.height) * TRIO_ARENA_H));
            // Hit-test treasure chests first before moving hero
            const chests = simRef.current.chests;
            if (chests && chests.length > 0 && stateRef.current.onCollectChest) {
              const hit = chests.find((c) => Math.hypot(c.x - ax, c.y - ay) <= 34);
              if (hit) {
                stateRef.current.onCollectChest(hit.id);
                return;
              }
            }
            onDeselect();
            // Only move Hero when player explicitly enabled the Hero Move Command button!
            if (!stateRef.current.heroMoveMode || !stateRef.current.onMoveHero) return;
            stateRef.current.onMoveHero(ax, ay);
          }}
          className={`block h-full w-full ${heroMoveMode ? 'cursor-crosshair' : 'cursor-pointer'}`}
        />

        {/* Minimal accessible hit-target overlay ONLY for tower pads (4..6 buttons) & skull call button */}
        {layout.towerSlots.map((slot, idx) => {
          const built = towers[idx] ?? null;
          const leftPct = (slot.x / TRIO_ARENA_W) * 100;
          const topPct = (slot.y / TRIO_ARENA_H) * 100;
          return (
            <button
              key={`pad-${idx}`}
              type="button"
              data-tower-slot={idx}
              aria-label={
                built
                  ? `${TOWER_DEFS[built.typeId].name} cấp ${built.level} tại ô ${idx + 1}`
                  : `Ô đặt tháp số ${idx + 1}`
              }
              onClick={(e) => {
                e.stopPropagation();
                onSelectSlot(idx);
              }}
              style={{
                left: `${leftPct}%`,
                top: `${topPct}%`,
                width: '9.4%',
                height: '15%',
              }}
              className="absolute -translate-x-1/2 -translate-y-[62%] cursor-pointer bg-transparent outline-none focus-visible:outline-2 focus-visible:outline-[#ffdf6b]"
            />
          );
        })}

        {showWaveCallButton ? (
          <button
            type="button"
            data-wave-call={nextWaveNumber}
            data-wave-ready={waveCanCall ? 'true' : 'false'}
            aria-disabled={!waveCanCall}
            aria-label={
              waveCanCall
                ? `Gọi đợt ${nextWaveNumber}`
                : `Đợt ${nextWaveNumber} đang hồi ${waveCooldownRemaining} giây`
            }
            onClick={(e) => {
              e.stopPropagation();
              onCallNextWave();
            }}
            style={{
              left: `${(callBtnX / TRIO_ARENA_W) * 100}%`,
              top: `${(callBtnY / TRIO_ARENA_H) * 100}%`,
              width: '8.8%',
              height: '17%',
            }}
            className={`absolute -translate-x-1/2 -translate-y-[44%] bg-transparent outline-none focus-visible:outline-2 focus-visible:outline-[#ffdf6b] ${
              waveCanCall ? 'cursor-pointer' : 'cursor-not-allowed'
            }`}
          />
        ) : null}

        {overlayNode}

        {heroMoveMode && !activeSpellTargeting ? (
          <div
            data-hero-move-banner="true"
            className="pointer-events-none absolute top-2 left-1/2 z-[1240] -translate-x-1/2 pixel-panel-dark px-2.5 py-1 text-[11px] text-[#ffdf6b]"
          >
            Chạm vị trí muốn Hero trấn giữ (nhấn lại hoặc Esc để hủy)
          </div>
        ) : null}

        {activeSpellTargeting && onCastSpellAt ? (
          <div
            data-spell-target-overlay={activeSpellTargeting}
            onClick={(e) => {
              e.stopPropagation();
              const rect = e.currentTarget.getBoundingClientRect();
              const ax = Math.max(0, Math.min(TRIO_ARENA_W, ((e.clientX - rect.left) / rect.width) * TRIO_ARENA_W));
              const ay = Math.max(0, Math.min(TRIO_ARENA_H, ((e.clientY - rect.top) / rect.height) * TRIO_ARENA_H));
              onCastSpellAt(ax, ay);
            }}
            className="absolute inset-0 z-[1250] cursor-crosshair bg-black/15"
          >
            <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 pixel-panel-dark px-2.5 py-1 text-[11px] text-[#ffdf6b]">
              Chạm bản đồ để thả {SPELL_DEFS[activeSpellTargeting].name} (nhấn lại để hủy)
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
