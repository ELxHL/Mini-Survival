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

const INK = '#251b18';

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
}

export interface BlastEffect {
  id: number;
  kind: 'explosion' | 'magic' | 'spark' | 'arrowRain' | 'meteor' | 'freezeRing' | 'healPulse' | 'comboBurst' | 'heroSkill';
  x: number;
  y: number;
  radius: number;
  age: number;
  duration: number;
  color?: string;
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
}

export interface DyingEnemy {
  id: number;
  x: number;
  y: number;
  enemyKey: PixelEnemyKey;
  isBoss?: boolean;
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
  ctx.translate(Math.round(br.x), Math.round(br.y));
  ctx.rotate((br.angleDeg * Math.PI) / 180);

  if (br.kind === 'stone') {
    ctx.fillStyle = 'rgba(22, 18, 14, 0.42)';
    ctx.fillRect(-halfW + 4, -30, br.width, 68);
    ctx.fillStyle = INK;
    ctx.fillRect(-halfW - 2, -36, br.width + 4, 72);
    ctx.fillStyle = '#616066';
    ctx.fillRect(-halfW + 2, -32, br.width - 4, 64);
    ctx.fillStyle = '#a8a092';
    ctx.fillRect(-halfW + 4, -30, br.width - 8, 60);
    ctx.fillStyle = '#6f6a64';
    for (const px of [-26, -8, 10, 28]) ctx.fillRect(px, -30, 4, 60);
    ctx.fillStyle = INK;
    ctx.fillRect(-halfW - 6, -44, br.width + 12, 16);
    ctx.fillRect(-halfW - 6, 28, br.width + 12, 16);
    ctx.fillStyle = '#7a7266';
    ctx.fillRect(-halfW - 4, -42, br.width + 8, 12);
    ctx.fillStyle = '#5e5954';
    ctx.fillRect(-halfW - 4, 30, br.width + 8, 12);
    for (const px of [-halfW - 2, -4, halfW - 6]) {
      ctx.fillStyle = INK;
      ctx.fillRect(px - 2, -48, 14, 18);
      ctx.fillRect(px - 2, 26, 14, 18);
      ctx.fillStyle = '#bdb5a6';
      ctx.fillRect(px, -46, 10, 14);
      ctx.fillStyle = '#8d8882';
      ctx.fillRect(px, 28, 10, 14);
    }
  } else {
    ctx.fillStyle = 'rgba(22, 18, 14, 0.40)';
    ctx.fillRect(-halfW + 4, -30, br.width, 68);
    ctx.fillStyle = INK;
    ctx.fillRect(-halfW - 2, -36, br.width + 4, 72);
    ctx.fillStyle = '#6b4528';
    ctx.fillRect(-halfW + 2, -32, br.width - 4, 64);
    const planks = [-34, -22, -10, 2, 14, 26];
    planks.forEach((px, i) => {
      ctx.fillStyle = i % 2 === 0 ? '#96683c' : '#7d5430';
      ctx.fillRect(px, -30, 10, 60);
      ctx.fillStyle = '#3f281b';
      ctx.fillRect(px, -30, 2, 60);
      ctx.fillStyle = '#c4945a';
      ctx.fillRect(px + 2, -26, 2, 2);
      ctx.fillRect(px + 2, 22, 2, 2);
    });
    ctx.fillStyle = INK;
    ctx.fillRect(-halfW - 6, -44, br.width + 12, 14);
    ctx.fillRect(-halfW - 6, 30, br.width + 12, 14);
    ctx.fillStyle = '#6b4528';
    ctx.fillRect(-halfW - 4, -42, br.width + 8, 10);
    ctx.fillStyle = '#4f331d';
    ctx.fillRect(-halfW - 4, 32, br.width + 8, 10);
    for (const px of [-halfW - 2, -4, halfW - 6]) {
      ctx.fillStyle = INK;
      ctx.fillRect(px - 2, -48, 12, 16);
      ctx.fillRect(px - 2, 28, 12, 16);
      ctx.fillStyle = '#c4945a';
      ctx.fillRect(px, -46, 8, 12);
      ctx.fillStyle = '#855a31';
      ctx.fillRect(px, 30, 8, 12);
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

  const rx = Math.round(prop.x);
  const ry = Math.round(prop.y);

  if (!prop.isGroundDetail) {
    const shW = Math.round((prop.w * 0.56) / 2) * 2;
    const shH = Math.max(8, Math.round((prop.h * 0.16) / 2) * 2);
    ctx.fillStyle = shadowRgba;
    ctx.fillRect(rx - shW / 2 + 4, ry - shH / 2 + 3, shW - 8, shH);
    ctx.fillRect(rx - shW / 2, ry - shH / 2 + 5, shW, Math.max(4, shH - 4));
  }

  // Keep 64×64 crisp pixel ratio proportional to prop's real dimensions
  const drawSize = Math.max(prop.w, prop.h) * 1.12;
  const dx = Math.round(-drawSize / 2);
  const dy = prop.isGroundDetail ? Math.round(-drawSize * 0.56) : Math.round(-drawSize + 8);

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
  const color = isLava ? '#fff0a0' : '#d9f4ff';
  const count = Math.max(6, Math.min(18, Math.floor(pts.length * 0.6)));
  const speed = isLava ? 0.08 : 0.13;

  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const u = (i / count + elapsed * speed) % 1;
    const idx = Math.min(pts.length - 1, Math.floor(u * (pts.length - 1)));
    const pt = pts[idx];
    const snapX = Math.round((pt.x + ((i % 3) - 1) * 10) / 2) * 2;
    const snapY = Math.round(pt.y / 2) * 2;
    ctx.globalAlpha = 0.62;
    ctx.fillRect(snapX - 6, snapY - 2, 12, 3);
    ctx.globalAlpha = 0.36;
    ctx.fillRect(snapX - 2, snapY - 5, 4, 3);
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
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate((angleDeg * Math.PI) / 180);
  ctx.fillStyle = INK;
  ctx.fillRect(-16, -12, 32, 24);
  ctx.fillStyle = '#c73f3a';
  ctx.fillRect(-12, -8, 24, 16);
  ctx.fillStyle = '#fff9e8';
  ctx.fillRect(-6, -4, 4, 8);
  ctx.fillRect(-2, -2, 4, 4);
  ctx.fillRect(2, -1, 4, 2);
  ctx.restore();
}

function drawGoalFlag(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  elapsed: number,
  hitFlash: number,
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const flutter = Math.round(Math.sin(elapsed * 5.2) * 2);

  // Blocky contact shadow
  ctx.fillStyle = 'rgba(22, 18, 14, 0.34)';
  ctx.fillRect(rx - 14, ry + 1, 28, 6);
  // Stone plinth
  ctx.fillStyle = INK;
  ctx.fillRect(rx - 12, ry - 4, 24, 10);
  ctx.fillStyle = '#8d8882';
  ctx.fillRect(rx - 10, ry - 2, 20, 6);
  // Pole
  ctx.fillStyle = INK;
  ctx.fillRect(rx - 4, ry - 64, 8, 62);
  ctx.fillStyle = '#c4945a';
  ctx.fillRect(rx - 2, ry - 62, 4, 58);
  // Gold finial
  ctx.fillStyle = INK;
  ctx.fillRect(rx - 6, ry - 70, 12, 10);
  ctx.fillStyle = '#f5cc58';
  ctx.fillRect(rx - 4, ry - 68, 8, 6);
  // Banner
  const flagBg = hitFlash > 0.25 ? '#fff2cc' : '#c93b34';
  const flagTrim = hitFlash > 0.25 ? '#ff5e4d' : '#7d1f1b';
  ctx.fillStyle = INK;
  ctx.fillRect(rx + 2, ry - 62, 34, 26 + Math.abs(flutter));
  ctx.fillStyle = flagBg;
  ctx.fillRect(rx + 4, ry - 58, 28, 18 + Math.max(0, flutter));
  ctx.fillStyle = flagTrim;
  ctx.fillRect(rx + 4, ry - 42, 28, 3);
  // Shield heart emblem on flag
  ctx.fillStyle = '#fff9e8';
  ctx.fillRect(rx + 12, ry - 54, 4, 6);
  ctx.fillRect(rx + 18, ry - 54, 4, 6);
  ctx.fillRect(rx + 12, ry - 50, 10, 4);
  ctx.fillRect(rx + 14, ry - 46, 6, 3);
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
  const rx = Math.round(x);
  const ry = Math.round(y);
  const wavePulse = Math.sin(elapsed * 5.2) * 0.5 + 0.5;

  if (canCall) {
    const pad = Math.round(wavePulse * 6);
    ctx.strokeStyle = '#ffdf6b';
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.88 - wavePulse * 0.5;
    ctx.strokeRect(rx - 32 - pad, ry - 32 - pad, 64 + pad * 2, 64 + pad * 2);
    ctx.globalAlpha = 1;
  }

  // Beveled 56×56 crimson / slate shield
  ctx.fillStyle = INK;
  ctx.fillRect(rx - 28, ry - 28, 56, 56);
  ctx.fillStyle = canCall ? '#c93b34' : '#4b403c';
  ctx.fillRect(rx - 24, ry - 24, 48, 48);

  if (lockedByCooldown) {
    const pct = Math.max(0, Math.min(1, 1 - waveCooldownFloat / WAVE_CALL_COOLDOWN_SEC));
    const fillH = Math.round(48 * pct);
    if (fillH > 0) {
      ctx.fillStyle = '#853830';
      ctx.fillRect(rx - 24, ry + 24 - fillH, 48, fillH);
    }
  }

  ctx.fillStyle = canCall ? '#f07268' : '#73645e';
  ctx.fillRect(rx - 24, ry - 24, 48, 5);
  ctx.fillStyle = canCall ? '#7d1f1b' : '#2e2522';
  ctx.fillRect(rx - 24, ry + 19, 48, 5);

  // Crisp 64px-style pixel skull
  ctx.globalAlpha = canCall ? 1 : 0.72;
  ctx.fillStyle = INK;
  ctx.fillRect(rx - 10, ry - 16, 20, 4);
  ctx.fillRect(rx - 14, ry - 12, 28, 14);
  ctx.fillRect(rx - 8, ry + 2, 16, 8);
  ctx.fillStyle = '#fff3d6';
  ctx.fillRect(rx - 10, ry - 12, 20, 12);
  ctx.fillRect(rx - 12, ry - 10, 24, 8);
  ctx.fillStyle = '#fffdf5';
  ctx.fillRect(rx - 10, ry - 12, 20, 3);
  ctx.fillStyle = INK;
  ctx.fillRect(rx - 8, ry - 6, 5, 5);
  ctx.fillRect(rx + 3, ry - 6, 5, 5);
  if (canCall) {
    ctx.fillStyle = '#ff5e4d';
    ctx.fillRect(rx - 6, ry - 4, 2, 2);
    ctx.fillRect(rx + 5, ry - 4, 2, 2);
  }
  ctx.fillStyle = INK;
  ctx.fillRect(rx - 2, ry, 4, 3);
  ctx.fillStyle = '#e8d8b5';
  ctx.fillRect(rx - 6, ry + 3, 12, 5);
  ctx.fillStyle = INK;
  ctx.fillRect(rx - 3, ry + 4, 2, 4);
  ctx.fillRect(rx + 1, ry + 4, 2, 4);
  ctx.globalAlpha = 1;

  // Label plaque (crisp high-contrast text showing countdown or ready state)
  ctx.fillStyle = INK;
  ctx.fillRect(rx - 48, ry + 30, 96, 22);
  ctx.fillStyle = canCall ? '#eab242' : '#43352f';
  ctx.fillRect(rx - 45, ry + 33, 90, 16);
  ctx.font = '12px "Tiny5", monospace';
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
  ctx.fillText(plaqueText, rx, ry + 41.5);

  if (earlyBonus > 0) {
    ctx.fillStyle = INK;
    ctx.fillRect(rx - 26, ry - 48, 52, 16);
    ctx.fillStyle = '#376b36';
    ctx.fillRect(rx - 24, ry - 46, 48, 12);
    ctx.font = 'bold 11px "Tiny5", monospace';
    ctx.fillStyle = '#f4ffd6';
    ctx.fillText(`+${earlyBonus}v`, rx, ry - 40);
  }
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

      ctx.imageSmoothingEnabled = false;
      ctx.save();
      if (s.shakeTimer > 0) {
        const amp = Math.min(8, s.shakeTimer * 18);
        ctx.translate(
          Math.round((Math.sin(s.elapsed * 95) * amp)),
          Math.round((Math.cos(s.elapsed * 82) * amp * 0.7)),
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

        // Stepped blocky pad shadow
        ctx.fillStyle = 'rgba(22, 26, 16, 0.30)';
        ctx.fillRect(sx - 36, sy + 10, 72, 14);
        ctx.fillRect(sx - 42, sy + 14, 84, 6);

        // 64×64 crisp sandstone pad
        ctx.drawImage(padBmp, sx - 44, sy - 22, 88, 56);

        if (isSelected) {
          ctx.fillStyle = INK;
          ctx.fillRect(sx - 44, sy - 18, 12, 4);
          ctx.fillRect(sx - 44, sy - 18, 4, 12);
          ctx.fillRect(sx + 32, sy - 18, 12, 4);
          ctx.fillRect(sx + 40, sy - 18, 4, 12);
          ctx.fillRect(sx - 44, sy + 22, 12, 4);
          ctx.fillRect(sx - 44, sy + 14, 4, 12);
          ctx.fillRect(sx + 32, sy + 22, 12, 4);
          ctx.fillRect(sx + 40, sy + 14, 4, 12);
          ctx.fillStyle = '#fff2b5';
          ctx.fillRect(sx - 42, sy - 16, 10, 2);
          ctx.fillRect(sx - 42, sy - 16, 2, 10);
          ctx.fillRect(sx + 32, sy - 16, 10, 2);
          ctx.fillRect(sx + 40, sy - 16, 2, 10);
          ctx.fillRect(sx - 42, sy + 22, 10, 2);
          ctx.fillRect(sx - 42, sy + 14, 2, 10);
          ctx.fillRect(sx + 32, sy + 22, 10, 2);
          ctx.fillRect(sx + 40, sy + 14, 2, 10);
        }

        if (!built) {
          const py = sy - 8 + plusBob;
          ctx.fillStyle = INK;
          ctx.fillRect(sx - 12, py - 12, 24, 24);
          ctx.fillStyle = isSelected ? '#ffdf6b' : '#eab242';
          ctx.fillRect(sx - 10, py - 10, 20, 20);
          ctx.fillStyle = '#fff4bd';
          ctx.fillRect(sx - 10, py - 10, 20, 2);
          ctx.fillStyle = '#9e6718';
          ctx.fillRect(sx - 10, py + 8, 20, 2);
          ctx.fillStyle = INK;
          ctx.fillRect(sx - 2, py - 6, 4, 12);
          ctx.fillRect(sx - 6, py - 2, 12, 4);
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

          // Rare / Epic / Legendary & Lv3 evolved tower aura glow ring + sparkles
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
            ctx.restore();
          }

          // Crisp 128×128 high-res pixel tower rendered at 108×108 arena units
          const twSize = 108;
          const twX = sx - twSize / 2;
          const twY = sy - twSize + 16;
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
              const sq = built.rarity === 'legendary' ? 4 : 3;
              ctx.fillRect(Math.round(pxSp), Math.round(pySp), sq, sq);
            }
            ctx.globalAlpha = 1;
          }

          // Crisp 3-star upgrade badge below tower (with branch evolution crest color!)
          const branchColor =
            built.level === 3 && built.branch ? TOWER_BRANCH_DEFS[built.branch]?.badgeColor : null;
          if (branchColor) {
            ctx.strokeStyle = branchColor;
            ctx.lineWidth = 3;
            ctx.strokeRect(sx - 28, sy + 4, 56, 12);
          }
          ctx.fillStyle = INK;
          ctx.fillRect(sx - 22, sy + 15, 44, 14);
          ctx.fillStyle = branchColor ? '#261f2d' : '#362924';
          ctx.fillRect(sx - 20, sy + 17, 40, 10);
          for (let lvl = 1; lvl <= 3; lvl++) {
            const lx = sx + (lvl - 2) * 12;
            const filled = lvl <= built.level;
            ctx.fillStyle = filled ? (branchColor ?? '#f5cc58') : '#5e524d';
            ctx.fillRect(lx - 1, sy + 19, 2, 6);
            ctx.fillRect(lx - 3, sy + 21, 6, 2);
            ctx.fillStyle = filled ? '#fff4bd' : '#7a6d67';
            ctx.fillRect(lx - 1, sy + 21, 2, 2);
          }
        }

        // TV remote numeric keycap badge [1..6] on each tower pad
        if (st.showTvKeys) {
          const kx = sx - 36;
          const ky = sy - 16;
          ctx.fillStyle = INK;
          ctx.fillRect(kx - 10, ky - 10, 20, 20);
          ctx.fillStyle = isSelected ? '#ffdf6b' : '#251b18';
          ctx.fillRect(kx - 8, ky - 8, 16, 16);
          ctx.strokeStyle = isSelected ? INK : '#ffdf6b';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(kx - 8, ky - 8, 16, 16);
          ctx.font = 'bold 12px "Tiny5", monospace';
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
        const size = Math.round(getEnemySpriteSize(en.enemyKey, en.isBoss) * 1.24);
        const { canvas: bmp, headTopFrac } = getEnemyBitmapInfo64(
          en.enemyKey,
          animKey,
          frameIdx,
          en.hitFlash > 0.25,
        );
        const drawY = y - size + 8;
        const headY = Math.round(drawY + headTopFrac * size);

        ctx.fillStyle = 'rgba(22, 18, 14, 0.34)';
        ctx.fillRect(x - (en.isBoss ? 20 : 14), y + 2, en.isBoss ? 40 : 28, 6);

        ctx.drawImage(bmp, x - size / 2, drawY, size, size);

        // Signature Slow (icy ring) & Stun (golden stars) status overlays
        if (en.slowTimer > 0) {
          ctx.strokeStyle = '#7ce8ff';
          ctx.lineWidth = 3;
          ctx.strokeRect(x - 16, y - 6, 32, 12);
          ctx.fillStyle = 'rgba(124, 232, 255, 0.24)';
          ctx.fillRect(x - size * 0.3, drawY + size * 0.25, size * 0.6, size * 0.65);
        }
        if (en.stunTimer > 0) {
          const wob = Math.round(Math.sin(s.elapsed * 14 + en.id) * 5);
          ctx.fillStyle = '#ffdf6b';
          ctx.fillRect(x - 8 + wob, headY - 14, 5, 5);
          ctx.fillRect(x + 4 - wob, headY - 12, 5, 5);
        }

        if (en.isBoss) {
          ctx.fillStyle = INK;
          ctx.fillRect(x - 8, headY - 12, 16, 6);
          ctx.fillStyle = '#f5cc58';
          ctx.fillRect(x - 6, headY - 14, 4, 4);
          ctx.fillRect(x + 2, headY - 14, 4, 4);
          ctx.fillStyle = '#fff3b0';
          ctx.fillRect(x - 2, headY - 16, 4, 6);
          ctx.fillStyle = '#b87b16';
          ctx.fillRect(x - 6, headY - 10, 12, 2);
        }

        const bw = en.isBoss ? 48 : 34;
        const barY = en.isBoss ? headY - 24 : headY - 10;
        // Enemy shield bar (cyan-silver) & healer aura indicator
        if (en.skillTrait === 'healer') {
          ctx.strokeStyle = 'rgba(125, 232, 137, 0.55)';
          ctx.lineWidth = 2;
          const hr = 18 + Math.sin(s.elapsed * 5 + en.id) * 3;
          ctx.beginPath();
          ctx.ellipse(x, y, hr, hr * 0.6, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = INK;
        ctx.fillRect(x - bw / 2, barY, bw, 6);
        ctx.fillStyle = en.isBoss ? '#f5cc58' : hpPct > 0.45 ? '#70c466' : '#d9534f';
        ctx.fillRect(x - bw / 2 + 2, barY + 2, Math.max(2, Math.round((bw - 4) * hpPct)), 2);
        if ((en.shield ?? 0) > 0 && (en.maxShield ?? 0) > 0) {
          const shPct = Math.max(0, Math.min(1, (en.shield ?? 0) / (en.maxShield ?? 1)));
          ctx.fillStyle = '#243a4d';
          ctx.fillRect(x - bw / 2, barY - 4, bw, 4);
          ctx.fillStyle = '#8ef0ff';
          ctx.fillRect(x - bw / 2 + 1, barY - 3, Math.max(2, Math.round((bw - 2) * shPct)), 2);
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
            ctx.font = 'bold 12px "Tiny5", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#ffdf6b';
            ctx.fillText(`${Math.ceil(hero.reviveTimer)}s`, hx, hy - 8);
          }
        } else {
          // Grounded shadow + hero aura ring (+ dashed command ring when moving!)
          ctx.fillStyle = 'rgba(22, 18, 14, 0.36)';
          ctx.fillRect(hx - 20, hy + 2, 40, 7);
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
          if (hero.facing === -1) {
            ctx.save();
            ctx.translate(hx, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(hBmp, -hSize / 2, hDrawY, hSize, hSize);
            ctx.restore();
          } else {
            ctx.drawImage(hBmp, hx - hSize / 2, hDrawY, hSize, hSize);
          }

          // Hero HP bar + XP progress bar + Lv badge snapped snugly above helmet
          const hPct = Math.max(0, Math.min(1, hero.hp / hero.maxHp));
          const xpPct =
            hero.level >= 5 ? 1 : Math.max(0, Math.min(1, hero.xp / Math.max(1, hero.xpToNext)));
          const hBarY = hy - 70;
          ctx.fillStyle = INK;
          ctx.fillRect(hx - 21, hBarY, 42, 9);
          ctx.fillStyle = hPct > 0.45 ? '#5ce68a' : '#ff6b6b';
          ctx.fillRect(hx - 19, hBarY + 2, Math.max(2, Math.round(38 * hPct)), 3);
          ctx.fillStyle = '#3b2d26';
          ctx.fillRect(hx - 19, hBarY + 6, 38, 2);
          ctx.fillStyle = '#7ce8ff';
          ctx.fillRect(hx - 19, hBarY + 6, Math.max(1, Math.round(38 * xpPct)), 2);

          // Compact Lv.N chip left of HP bar
          ctx.fillStyle = INK;
          ctx.fillRect(hx - 41, hBarY - 2, 19, 13);
          ctx.fillStyle = hero.level >= 5 ? '#f5cc58' : '#3b2d26';
          ctx.fillRect(hx - 39, hBarY, 15, 9);
          ctx.font = 'bold 9px "Tiny5", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = hero.level >= 5 ? INK : '#ffdf6b';
          ctx.fillText(`L${hero.level}`, hx - 31.5, hBarY + 5);
        }
      }

      // 8c. Battlefield Treasure Chest Drops (clickable or Hero auto-pickup!)
      if (s.chests && s.chests.length > 0) {
        for (const ch of s.chests) {
          const def = TREASURE_CHEST_DEFS[ch.kind];
          const bob = Math.round(Math.sin(s.elapsed * 5.2 + ch.id) * 3);
          const cx = Math.round(ch.x);
          const cy = Math.round(ch.y) + bob;
          const pulse = 0.5 + 0.5 * Math.sin(s.elapsed * 6.5 + ch.id);
          // Warm ground aura glow
          ctx.save();
          ctx.globalAlpha = 0.55 + pulse * 0.35;
          ctx.fillStyle = def.glowColor;
          ctx.beginPath();
          ctx.ellipse(cx, Math.round(ch.y) + 8, 20 + pulse * 4, 10 + pulse * 2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          // Crisp pixel chest body
          ctx.fillStyle = INK;
          ctx.fillRect(cx - 14, cy - 12, 28, 22);
          ctx.fillStyle = '#8a5226';
          ctx.fillRect(cx - 12, cy - 2, 24, 10);
          ctx.fillStyle = def.color;
          ctx.fillRect(cx - 12, cy - 10, 24, 8);
          ctx.fillStyle = '#fff9d6';
          ctx.fillRect(cx - 10, cy - 9, 20, 2);
          // Metal strap & lock clasp
          ctx.fillStyle = INK;
          ctx.fillRect(cx - 3, cy - 5, 6, 8);
          ctx.fillStyle = '#ffdf6b';
          ctx.fillRect(cx - 2, cy - 4, 4, 5);
          // TTL bar
          const tPct = Math.max(0, Math.min(1, ch.ttl / Math.max(1, ch.maxTtl)));
          ctx.fillStyle = INK;
          ctx.fillRect(cx - 13, cy + 12, 26, 4);
          ctx.fillStyle = tPct > 0.3 ? def.color : '#ff5e4d';
          ctx.fillRect(cx - 12, cy + 13, Math.max(1, Math.round(24 * tPct)), 2);
          // Floating tiny label
          ctx.font = 'bold 10px "Tiny5", monospace';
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
        const size = Math.round(getEnemySpriteSize(d.enemyKey, d.isBoss) * 1.18);
        const bmp = getEnemyBitmap64(d.enemyKey, 'die', frameIdx);
        ctx.globalAlpha = Math.max(0, 1 - Math.pow(d.age / d.duration, 2));
        ctx.drawImage(bmp, Math.round(d.x - size / 2), Math.round(d.y - size + 8), size, size);
      }
      ctx.globalAlpha = 1;

      // 9. Crisp High-Res Pixel Projectiles (archer feathered bolt, iron bomb shell, glowing rune orb)
      for (const pr of s.projectiles) {
        const px = Math.round(pr.x);
        const py = Math.round(pr.y);
        if (pr.kind === 'archer') {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate((pr.angleDeg * Math.PI) / 180);
          ctx.fillStyle = INK;
          ctx.fillRect(-16, -2, 30, 4);
          ctx.fillStyle = '#945B35';
          ctx.fillRect(-14, -1, 22, 2);
          // Steel + gold arrow tip
          ctx.fillStyle = '#E8F3FF';
          ctx.fillRect(8, -3, 5, 6);
          ctx.fillStyle = '#FFE066';
          ctx.fillRect(12, -1, 4, 2);
          // Crimson + white feathered fletching
          ctx.fillStyle = '#CC3143';
          ctx.fillRect(-17, -4, 5, 8);
          ctx.fillStyle = '#FFFDF0';
          ctx.fillRect(-15, -2, 3, 4);
          ctx.restore();
        } else if (pr.kind === 'cannon') {
          ctx.fillStyle = INK;
          ctx.fillRect(px - 10, py - 10, 20, 20);
          ctx.fillStyle = '#364154';
          ctx.fillRect(px - 8, py - 8, 16, 16);
          ctx.fillStyle = '#7D91AD';
          ctx.fillRect(px - 6, py - 6, 8, 8);
          ctx.fillStyle = '#E8F3FF';
          ctx.fillRect(px - 5, py - 5, 3, 3);
          ctx.fillStyle = '#FF7A24';
          ctx.fillRect(px + 3, py - 11, 5, 5);
          ctx.fillStyle = '#FFF6AD';
          ctx.fillRect(px + 4, py - 10, 3, 3);
        } else {
          ctx.fillStyle = '#16376E';
          ctx.fillRect(px - 8, py - 8, 16, 16);
          ctx.fillStyle = '#45E3FF';
          ctx.fillRect(px - 6, py - 6, 12, 12);
          ctx.fillStyle = '#F2FFFF';
          ctx.fillRect(px - 3, py - 3, 6, 6);
          ctx.fillStyle = '#C470FA';
          ctx.fillRect(px - 10, py - 2, 3, 4);
        }
      }

      // 10. Explosions & AoE splash shockwaves
      for (const b of s.blasts) {
        const t = Math.min(1, b.age / b.duration);
        const sz = Math.max(4, Math.round(b.radius * (0.45 + t * 0.6)));
        ctx.globalAlpha = Math.max(0, 1 - t);
        const bx = Math.round(b.x);
        const by = Math.round(b.y);
        if (b.kind === 'explosion') {
          ctx.beginPath();
          ctx.ellipse(
            bx,
            by,
            Math.round(b.radius * (0.65 + t * 0.42)),
            Math.round(b.radius * 0.72 * (0.65 + t * 0.42)),
            0,
            0,
            Math.PI * 2,
          );
          ctx.fillStyle = 'rgba(242, 120, 46, 0.24)';
          ctx.fill();
          ctx.strokeStyle = '#ffdf6b';
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.fillStyle = '#f2782e';
          ctx.fillRect(bx - sz * 0.75, by - sz * 0.45, sz * 1.5, sz * 0.9);
          ctx.fillStyle = '#ffdf6b';
          ctx.fillRect(bx - sz * 0.45, by - sz * 0.75, sz * 0.9, sz * 1.5);
          ctx.fillStyle = '#fff9e6';
          ctx.fillRect(bx - sz * 0.22, by - sz * 0.22, sz * 0.44, sz * 0.44);
        } else if (b.kind === 'magic') {
          ctx.strokeStyle = '#7de8c2';
          ctx.lineWidth = 4;
          ctx.strokeRect(bx - sz, by - sz, sz * 2, sz * 2);
          ctx.fillStyle = '#f5feff';
          ctx.fillRect(bx - sz * 0.4, by - sz * 0.4, sz * 0.8, sz * 0.8);
        } else if (b.kind === 'arrowRain') {
          ctx.beginPath();
          ctx.ellipse(bx, by, b.radius, b.radius * 0.7, 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(125, 232, 137, 0.22)';
          ctx.fill();
          ctx.strokeStyle = '#7de889';
          ctx.lineWidth = 4;
          ctx.stroke();
          for (let i = 0; i < 12; i++) {
            const ang = (i * 2.3999) + t * 0.6;
            const dist = (i % 4) * (b.radius * 0.24) + 12;
            const ax = Math.round(bx + Math.cos(ang) * dist);
            const ay = Math.round(by + Math.sin(ang) * dist * 0.65 - (1 - t) * 140);
            ctx.fillStyle = '#694224';
            ctx.fillRect(ax - 2, ay - 22, 4, 22);
            ctx.fillStyle = '#7de889';
            ctx.fillRect(ax - 4, ay - 26, 8, 6);
            ctx.fillStyle = '#fff9e8';
            ctx.fillRect(ax - 3, ay, 6, 8);
          }
        } else if (b.kind === 'meteor') {
          ctx.beginPath();
          ctx.ellipse(bx, by, Math.round(b.radius * (0.4 + t * 0.72)), Math.round(b.radius * 0.7 * (0.4 + t * 0.72)), 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 110, 45, 0.30)';
          ctx.fill();
          ctx.strokeStyle = '#ffdf6b';
          ctx.lineWidth = 6;
          ctx.stroke();
          if (t < 0.48) {
            const drop = (0.48 - t) * 540;
            const mx = Math.round(bx + drop * 0.45);
            const my = Math.round(by - drop);
            ctx.fillStyle = INK;
            ctx.fillRect(mx - 26, my - 26, 52, 52);
            ctx.fillStyle = '#d9452b';
            ctx.fillRect(mx - 22, my - 22, 44, 44);
            ctx.fillStyle = '#ffdf6b';
            ctx.fillRect(mx - 14, my - 14, 28, 28);
            ctx.fillStyle = '#fff9e6';
            ctx.fillRect(mx - 6, my - 6, 12, 12);
          } else {
            const burst = Math.round(b.radius * (0.9 - (t - 0.48) * 0.8));
            ctx.fillStyle = '#ff9d47';
            ctx.fillRect(bx - burst * 0.6, by - burst * 0.35, burst * 1.2, burst * 0.7);
            ctx.fillStyle = '#fff4bd';
            ctx.fillRect(bx - burst * 0.3, by - burst * 0.25, burst * 0.6, burst * 0.5);
          }
        } else if (b.kind === 'freezeRing') {
          ctx.fillStyle = `rgba(124, 232, 255, ${(0.28 * (1 - t)).toFixed(2)})`;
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
        } else if (b.kind === 'comboBurst' || b.kind === 'heroSkill') {
          ctx.beginPath();
          ctx.ellipse(bx, by, b.radius * (0.35 + t * 0.7), b.radius * 0.65 * (0.35 + t * 0.7), 0, 0, Math.PI * 2);
          ctx.fillStyle = b.kind === 'heroSkill' ? 'rgba(255, 223, 107, 0.22)' : 'rgba(124, 232, 255, 0.24)';
          ctx.fill();
          ctx.strokeStyle = b.color ?? '#ffdf6b';
          ctx.lineWidth = 5;
          ctx.stroke();
        } else {
          ctx.fillStyle = '#ffdf6b';
          ctx.fillRect(bx - sz / 2, by - sz / 2, sz, sz);
        }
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

      // 10c. Biome-matched ambient floating particles (zero heap alloc!)
      const biomeId = mod?.biome.id ?? 'meadow';
      const pCount = biomeId === 'blossom' || biomeId === 'snow' ? 18 : 12;
      for (let i = 0; i < pCount; i++) {
        const seed = i * 97.31;
        if (biomeId === 'blossom') {
          const px = ((i * 83 + s.elapsed * (22 + (i % 4) * 6) + Math.sin(s.elapsed * 1.4 + seed) * 18) % TRIO_ARENA_W);
          const py = ((i * 61 + s.elapsed * (28 + (i % 3) * 8)) % TRIO_ARENA_H);
          ctx.fillStyle = i % 3 === 0 ? '#ffd1e4' : '#ff9ec4';
          ctx.globalAlpha = 0.78;
          ctx.fillRect(Math.round(px), Math.round(py), 5, 3);
        } else if (biomeId === 'autumn') {
          const px = ((i * 91 + s.elapsed * (28 + (i % 4) * 7) + Math.sin(s.elapsed * 1.8 + seed) * 14) % TRIO_ARENA_W);
          const py = ((i * 57 + s.elapsed * (32 + (i % 3) * 7)) % TRIO_ARENA_H);
          ctx.fillStyle = i % 2 === 0 ? '#f0a63b' : '#d96234';
          ctx.globalAlpha = 0.72;
          ctx.fillRect(Math.round(px), Math.round(py), 5, 3);
        } else if (biomeId === 'snow') {
          const px = ((i * 73 + s.elapsed * (16 + (i % 3) * 8) + Math.sin(s.elapsed * 1.2 + seed) * 10) % TRIO_ARENA_W);
          const py = ((i * 53 + s.elapsed * (38 + (i % 4) * 8)) % TRIO_ARENA_H);
          ctx.fillStyle = '#f2fbff';
          ctx.globalAlpha = 0.76;
          ctx.fillRect(Math.round(px), Math.round(py), i % 3 === 0 ? 4 : 3, i % 3 === 0 ? 4 : 3);
        } else if (biomeId === 'volcanic') {
          const px = ((i * 89 + Math.sin(s.elapsed * 2.1 + seed) * 20) % TRIO_ARENA_W + TRIO_ARENA_W) % TRIO_ARENA_W;
          const py = TRIO_ARENA_H - ((i * 67 + s.elapsed * (36 + (i % 4) * 12)) % TRIO_ARENA_H);
          ctx.fillStyle = i % 2 === 0 ? '#ffdf6b' : '#ff6b3b';
          ctx.globalAlpha = 0.75;
          ctx.fillRect(Math.round(px), Math.round(py), 3, 4);
        } else if (biomeId === 'desert') {
          const px = ((i * 97 + s.elapsed * (60 + (i % 3) * 18)) % TRIO_ARENA_W);
          const py = ((i * 71 + Math.sin(s.elapsed * 0.9 + seed) * 16) % TRIO_ARENA_H + TRIO_ARENA_H) % TRIO_ARENA_H;
          ctx.fillStyle = '#fae0a2';
          ctx.globalAlpha = 0.38;
          ctx.fillRect(Math.round(px), Math.round(py), 6, 2);
        } else {
          // meadow / swamp sunlit pollen & fireflies
          const px = ((i * 109 + Math.sin(s.elapsed * 0.8 + seed) * 28) % TRIO_ARENA_W + TRIO_ARENA_W) % TRIO_ARENA_W;
          const py = ((i * 79 + Math.cos(s.elapsed * 0.7 + seed) * 20) % TRIO_ARENA_H + TRIO_ARENA_H) % TRIO_ARENA_H;
          ctx.fillStyle = biomeId === 'swamp' ? '#a6ff9e' : '#fff6a6';
          ctx.globalAlpha = 0.32 + 0.38 * (0.5 + 0.5 * Math.sin(s.elapsed * 2.6 + seed));
          ctx.fillRect(Math.round(px), Math.round(py), 3, 3);
        }
      }
      ctx.globalAlpha = 1;

      // 10d. Subtle atmospheric Stage Mutator overlay
      if (st.mutatorTintRgba) {
        ctx.fillStyle = st.mutatorTintRgba;
        ctx.fillRect(0, 0, TRIO_ARENA_W, TRIO_ARENA_H);
      }
      if (st.mutatorId === 'gold_rain' || st.mutatorId === 'frost_bite') {
        ctx.fillStyle = st.mutatorId === 'gold_rain' ? 'rgba(255, 223, 107, 0.52)' : 'rgba(210, 245, 255, 0.55)';
        for (let i = 0; i < 14; i++) {
          const fx = ((i * 79 + s.elapsed * (st.mutatorId === 'gold_rain' ? 35 : 55)) % TRIO_ARENA_W);
          const fy = ((i * 113 + s.elapsed * (st.mutatorId === 'gold_rain' ? 140 : 65)) % TRIO_ARENA_H);
          ctx.fillRect(Math.round(fx), Math.round(fy), st.mutatorId === 'gold_rain' ? 3 : 4, st.mutatorId === 'gold_rain' ? 10 : 4);
        }
      }

      // 10e. Kill Streak Fever warm golden edge sparks at ×5+
      if (st.streakCount >= 5) {
        const intensity = Math.min(1, (st.streakCount - 4) / 10);
        ctx.fillStyle = st.streakCount >= 10 ? '#ff9d47' : '#ffdf6b';
        ctx.globalAlpha = 0.4 + intensity * 0.45;
        for (let i = 0; i < 10; i++) {
          const sxp = i % 2 === 0 ? 6 + (i % 3) * 4 : TRIO_ARENA_W - 10 - (i % 3) * 4;
          const syp = TRIO_ARENA_H - ((i * 64 + s.elapsed * 115) % TRIO_ARENA_H);
          ctx.fillRect(Math.round(sxp), Math.round(syp), 4, 8);
        }
        ctx.globalAlpha = 1;
      }

      // 11. Range label badge drawn above props/towers so trees never obscure it
      if (ro && ro.label) {
        const bx = Math.max(96, Math.min(TRIO_ARENA_W - 96, Math.round(ro.cx)));
        const topY = ro.cy - ro.ry;
        const botY = ro.cy + ro.ry;
        const by = Math.round(topY < 56 ? Math.min(TRIO_ARENA_H - 42, botY) : topY);
        ctx.fillStyle = INK;
        ctx.fillRect(bx - 76, by - 13, 152, 26);
        ctx.fillStyle = ro.theme.badgeBg;
        ctx.fillRect(bx - 74, by - 11, 148, 22);
        ctx.strokeStyle = ro.theme.ring;
        ctx.lineWidth = 2;
        ctx.strokeRect(bx - 72, by - 9, 144, 18);
        ctx.font = 'bold 12px "Tiny5", monospace';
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

      // 12. Crisp damage / gold floating pops
      ctx.font = 'bold 16px "Tiny5", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = INK;
      for (const pop of s.pops) {
        const t = Math.min(1, pop.age / pop.duration);
        const py = Math.round(pop.y - t * 24);
        const px = Math.round(pop.x);
        ctx.globalAlpha = Math.max(0, 1 - t * 0.9);
        ctx.strokeText(pop.text, px, py);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, px, py);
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
          style={{ imageRendering: 'pixelated' }}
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
