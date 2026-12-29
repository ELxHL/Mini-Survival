/**
 * High-Resolution Pixel-Art Heroes (96×96, 60 frames) & Enemies/Bosses (80×80, 50 frames).
 *
 * Pure integer pixel buffer with hue-shifted shading, Bayer dithering, crisp #1E141A ink borders,
 * squash-and-stretch walk gaits, dramatic windup->strike->recovery attack arcs, and collapse die frames.
 */

import type { HeroAnimState, HeroId } from './heroSystem';
import type { PixelEnemyKey, SpriteAnimState } from './pixelSprites';
import {
  HiResPixelBuffer,
  MATERIAL_RAMPS,
  PIXEL_INK,
  drawPixelShadowEllipse,
  drawPixelSparkle,
  rampShade,
  type PixelRamp,
} from './hiResPixelCore';

export const HIRES_HERO_SIZE = 96;
export const HIRES_ENEMY_SIZE = 80;

/* ============================================================================
 *  1. PLAYABLE HEROES (96×96 Native Pixel Art — 10 idle / 15 walk / 30 attack / 5 die)
 * ==========================================================================*/

export function renderHiResHero96(
  heroId: HeroId,
  state: HeroAnimState,
  frameIdx: number,
  flashWhite = false,
): HTMLCanvasElement {
  const buf = new HiResPixelBuffer(HIRES_HERO_SIZE, HIRES_HERO_SIZE);
  const cx = 46;
  const foot = 84;

  const maxF = state === 'idle' ? 10 : state === 'walk' ? 15 : state === 'attack' ? 30 : 5;
  const f = ((Math.round(frameIdx) % maxF) + maxF) % maxF;

  if (state === 'die') {
    const t = f / 4; // 0..1 collapse
    const tiltDrop = Math.round(t * 22);
    const bodyCol =
      heroId === 'knight'
        ? MATERIAL_RAMPS.gold
        : heroId === 'ranger'
          ? MATERIAL_RAMPS.emerald
          : MATERIAL_RAMPS.sapphire;
    drawPixelShadowEllipse(buf, cx, foot + 2, 16 + Math.round(t * 8), 5);
    buf.bevelRect(
      cx - 10 - Math.round(t * 6),
      foot - 24 + tiltDrop,
      20 + Math.round(t * 14),
      16 - Math.round(t * 7),
      bodyCol.base,
      bodyCol.h1,
      bodyCol.s2,
      bodyCol.ink,
    );
    buf.bevelRect(
      cx - 7 - Math.round(t * 10),
      foot - 36 + tiltDrop + 4,
      12,
      11,
      MATERIAL_RAMPS.skin.base,
      MATERIAL_RAMPS.skin.h1,
      MATERIAL_RAMPS.skin.s1,
      MATERIAL_RAMPS.skin.ink,
    );
    if (f >= 3) {
      drawPixelSparkle(buf, cx - 12, foot - 8, 2, '#D8DEE9');
      drawPixelSparkle(buf, cx + 14, foot - 6, 2, '#D8DEE9');
    }
    if (flashWhite) buf.applyWhiteFlash();
    return buf.toCanvas(1);
  }

  // Motion offsets by state
  let bob = 0;
  let strideL = 0;
  let strideR = 0;
  let leanX = 0;
  let armSwing = 0;
  let capeWave = 0;
  let atkPhase = 0; // -1 windup, 0..1 strike, >1 recover

  if (state === 'idle') {
    const u = (f / 10) * Math.PI * 2;
    bob = Math.round(Math.sin(u) * 1.5);
    capeWave = Math.round(Math.sin(u + 0.8) * 2);
  } else if (state === 'walk') {
    const u = (f / 15) * Math.PI * 2;
    bob = -Math.abs(Math.round(Math.sin(u) * 3));
    strideL = Math.round(Math.sin(u) * 6);
    strideR = -strideL;
    leanX = 2;
    armSwing = Math.round(Math.cos(u) * 4);
    capeWave = -3 + Math.round(Math.sin(u * 2) * 2);
  } else if (state === 'attack') {
    // 30 frames: 0..8 windup, 9..17 peak strike burst, 18..29 recovery
    if (f <= 8) {
      const w = f / 8;
      leanX = -Math.round(w * 4);
      bob = Math.round(w * 2);
      atkPhase = -w;
      capeWave = 2;
    } else if (f <= 17) {
      const s = (f - 9) / 8;
      leanX = Math.round(6 * Math.sin(s * Math.PI));
      bob = -Math.round(3 * Math.sin(s * Math.PI));
      atkPhase = 0.1 + s * 0.9;
      capeWave = -5;
    } else {
      const r = (f - 18) / 11;
      leanX = Math.round((1 - r) * 3);
      atkPhase = 1 + r;
      capeWave = -Math.round((1 - r) * 2);
    }
  }

  const bx = cx + leanX;
  const by = foot + bob;

  drawPixelShadowEllipse(buf, cx, foot + 3, 18, 6);

  if (heroId === 'knight') {
    // Flowing Crimson Royal Cape behind body
    buf.poly(
      [
        [bx - 8, by - 36],
        [bx + 4, by - 36],
        [bx - 8 + capeWave, by - 6],
        [bx - 22 + capeWave, by - 8],
      ],
      (x, y) => rampShade(MATERIAL_RAMPS.crimson, 0.55 - (y - (by - 36)) * 0.01 + (x - bx) * 0.02, x, y, true),
      MATERIAL_RAMPS.crimson.ink,
    );

    // Armored greaves & boots
    buf.bevelRect(bx - 10 + strideL, foot - 15, 8, 15, MATERIAL_RAMPS.steel.base, MATERIAL_RAMPS.steel.h2, MATERIAL_RAMPS.steel.s2, MATERIAL_RAMPS.steel.ink);
    buf.bevelRect(bx + 2 + strideR, foot - 15, 8, 15, MATERIAL_RAMPS.steel.s1, MATERIAL_RAMPS.steel.h1, MATERIAL_RAMPS.steel.s2, MATERIAL_RAMPS.steel.ink);
    buf.rect(bx - 11 + strideL, foot - 5, 9, 4, MATERIAL_RAMPS.gold.base);
    buf.rect(bx + 2 + strideR, foot - 5, 9, 4, MATERIAL_RAMPS.gold.s1);

    // Breastplate with golden sun-crest
    buf.bevelRect(bx - 12, by - 38, 24, 24, MATERIAL_RAMPS.steel.base, MATERIAL_RAMPS.steel.h2, MATERIAL_RAMPS.steel.s2, MATERIAL_RAMPS.steel.ink);
    buf.bevelRect(bx - 9, by - 35, 18, 15, MATERIAL_RAMPS.gold.base, MATERIAL_RAMPS.gold.h2, MATERIAL_RAMPS.gold.s2, MATERIAL_RAMPS.gold.ink);
    buf.rect(bx - 12, by - 19, 24, 4, MATERIAL_RAMPS.crimson.base);
    // Pauldrons
    buf.bevelRect(bx - 17, by - 40, 9, 10, MATERIAL_RAMPS.gold.h1, '#FFFFFF', MATERIAL_RAMPS.gold.s2, MATERIAL_RAMPS.gold.ink);
    buf.bevelRect(bx + 8, by - 40, 9, 10, MATERIAL_RAMPS.gold.base, MATERIAL_RAMPS.gold.h2, MATERIAL_RAMPS.gold.s2, MATERIAL_RAMPS.gold.ink);

    // Knight Greathelm + Crimson Plume + Glowing Visor
    buf.poly(
      [
        [bx - 3, by - 60],
        [bx - 14 + capeWave, by - 64],
        [bx - 11 + capeWave, by - 52],
        [bx - 2, by - 53],
      ],
      MATERIAL_RAMPS.crimson.base,
      MATERIAL_RAMPS.crimson.ink,
    );
    buf.bevelRect(bx - 10, by - 56, 20, 19, MATERIAL_RAMPS.steel.base, MATERIAL_RAMPS.steel.h2, MATERIAL_RAMPS.steel.s2, MATERIAL_RAMPS.steel.ink);
    buf.rect(bx - 8, by - 48, 16, 4, PIXEL_INK); // visor slit
    buf.rect(bx - 4, by - 47, 3, 2, MATERIAL_RAMPS.cyanGlow.h1);
    buf.rect(bx + 2, by - 47, 3, 2, MATERIAL_RAMPS.cyanGlow.h1);
    buf.rect(bx - 2, by - 57, 4, 8, MATERIAL_RAMPS.gold.h2); // crest strip

    // Lion Heater Shield (left hand)
    buf.poly(
      [
        [bx - 18, by - 34 + armSwing],
        [bx - 4, by - 34 + armSwing],
        [bx - 4, by - 18 + armSwing],
        [bx - 11, by - 11 + armSwing],
        [bx - 18, by - 18 + armSwing],
      ],
      MATERIAL_RAMPS.gold.base,
      MATERIAL_RAMPS.gold.ink,
    );
    buf.rect(bx - 15, by - 30 + armSwing, 8, 11, MATERIAL_RAMPS.crimson.base);
    buf.px(bx - 11, by - 25 + armSwing, MATERIAL_RAMPS.gold.h2);

    // Radiant Sun Greatsword (right hand, dynamic 30-frame swing!)
    const sx = bx + 13;
    const sy = by - 26 - armSwing;
    let tipX = sx + 12;
    let tipY = sy - 28;
    if (atkPhase < 0) {
      tipX = sx - 10;
      tipY = sy - 32;
    } else if (atkPhase > 0 && atkPhase <= 1) {
      const ang = -1.2 + atkPhase * 2.5;
      tipX = sx + Math.round(Math.cos(ang) * 32);
      tipY = sy + Math.round(Math.sin(ang) * 32);
    }
    buf.line(sx, sy, tipX, tipY, MATERIAL_RAMPS.steel.ink, 6);
    buf.line(sx, sy, tipX, tipY, MATERIAL_RAMPS.steel.h2, 3);
    buf.line(sx, sy, tipX, tipY, '#FFFFFF', 1);
    buf.bevelRect(sx - 4, sy - 2, 8, 4, MATERIAL_RAMPS.gold.h1, '#FFFFFF', MATERIAL_RAMPS.gold.s2, MATERIAL_RAMPS.gold.ink);

    // Dramatic Golden Crescent Slash Smear during active strike
    if (atkPhase >= 0.15 && atkPhase <= 0.92) {
      for (let a = -1.1; a <= 1.25; a += 0.12) {
        const arcX = bx + 12 + Math.round(Math.cos(a) * 32);
        const arcY = by - 28 + Math.round(Math.sin(a) * 30);
        buf.rect(arcX - 2, arcY - 2, 4, 4, MATERIAL_RAMPS.gold.h1);
        buf.px(arcX, arcY, '#FFFFFF');
      }
      drawPixelSparkle(buf, bx + 40, by - 26, 4, MATERIAL_RAMPS.gold.h2);
    }
  } else if (heroId === 'ranger') {
    // Flowing Forest Ranger Cloak
    buf.poly(
      [
        [bx - 7, by - 36],
        [bx + 5, by - 36],
        [bx - 10 + capeWave, by - 5],
        [bx - 21 + capeWave, by - 9],
      ],
      (x, y) => rampShade(MATERIAL_RAMPS.emerald, 0.56 - (y - (by - 36)) * 0.01, x, y, true),
      MATERIAL_RAMPS.emerald.ink,
    );
    // Quiver with feathered arrows
    buf.rect(bx - 14, by - 46, 6, 16, MATERIAL_RAMPS.wood.ink);
    buf.rect(bx - 13, by - 45, 4, 14, MATERIAL_RAMPS.wood.base);
    buf.px(bx - 12, by - 48, MATERIAL_RAMPS.crimson.h1);
    buf.px(bx - 10, by - 48, MATERIAL_RAMPS.gold.h2);

    // Boots & Leggings
    buf.bevelRect(bx - 8 + strideL, foot - 15, 6, 15, MATERIAL_RAMPS.wood.base, MATERIAL_RAMPS.wood.h1, MATERIAL_RAMPS.wood.s2, MATERIAL_RAMPS.wood.ink);
    buf.bevelRect(bx + 2 + strideR, foot - 15, 6, 15, MATERIAL_RAMPS.wood.s1, MATERIAL_RAMPS.wood.base, MATERIAL_RAMPS.wood.s2, MATERIAL_RAMPS.wood.ink);

    // Leather & Emerald Tunic
    buf.bevelRect(bx - 10, by - 36, 20, 22, MATERIAL_RAMPS.emerald.base, MATERIAL_RAMPS.emerald.h1, MATERIAL_RAMPS.emerald.s2, MATERIAL_RAMPS.emerald.ink);
    buf.bevelRect(bx - 8, by - 33, 16, 12, MATERIAL_RAMPS.wood.base, MATERIAL_RAMPS.wood.h1, MATERIAL_RAMPS.wood.s1, MATERIAL_RAMPS.wood.ink);
    buf.rect(bx - 10, by - 20, 20, 3, MATERIAL_RAMPS.gold.base);

    // Hooded Elven Head + Determined Eyes
    buf.bevelRect(bx - 9, by - 52, 18, 17, MATERIAL_RAMPS.skin.base, MATERIAL_RAMPS.skin.h1, MATERIAL_RAMPS.skin.s1, MATERIAL_RAMPS.skin.ink);
    buf.rect(bx - 4, by - 44, 3, 3, PIXEL_INK);
    buf.rect(bx + 2, by - 44, 3, 3, PIXEL_INK);
    buf.px(bx - 3, by - 44, '#FFFFFF');
    buf.px(bx + 3, by - 44, '#FFFFFF');
    // Pointed ranger hood
    buf.poly(
      [
        [bx - 12, by - 46],
        [bx + 11, by - 46],
        [bx + 8, by - 58],
        [bx - 14 + capeWave, by - 55],
      ],
      MATERIAL_RAMPS.emerald.base,
      MATERIAL_RAMPS.emerald.ink,
    );
    buf.rect(bx - 8, by - 52, 17, 2, MATERIAL_RAMPS.gold.h1);

    // Ornate Elven Recurve Bow + Drawn Energy Arrow
    const pull = atkPhase < 0 ? Math.round(-atkPhase * 6) : atkPhase > 0 && atkPhase < 0.35 ? 6 : 1;
    const bowX = bx + 13;
    const bowY = by - 28;
    buf.line(bowX - 3, bowY - 15, bowX + 5, bowY, MATERIAL_RAMPS.gold.ink, 4);
    buf.line(bowX + 5, bowY, bowX - 3, bowY + 15, MATERIAL_RAMPS.gold.ink, 4);
    buf.line(bowX - 3, bowY - 14, bowX + 4, bowY, MATERIAL_RAMPS.gold.h1, 2);
    buf.line(bowX + 4, bowY, bowX - 3, bowY + 14, MATERIAL_RAMPS.wood.h1, 2);
    buf.line(bowX - 3, bowY - 14, bowX - 3 - pull, bowY, '#FFFDF5', 1);
    buf.line(bowX - 3 - pull, bowY, bowX - 3, bowY + 14, '#FFFDF5', 1);
    buf.line(bowX - 3 - pull, bowY, bowX + 14 - pull, bowY, MATERIAL_RAMPS.emerald.h2, 2);

    if (atkPhase >= 0.2 && atkPhase <= 0.85) {
      for (const dy of [-8, 0, 8]) {
        const ax = bx + 20 + Math.round((atkPhase - 0.2) * 34);
        buf.line(ax - 10, bowY + dy, ax, bowY + dy, MATERIAL_RAMPS.emerald.h2, 2);
        buf.px(ax + 1, bowY + dy, '#FFFFFF');
      }
      drawPixelSparkle(buf, bowX + 6, bowY, 3, MATERIAL_RAMPS.emerald.h2);
    }
  } else {
    // Frost Mage
    buf.poly(
      [
        [bx - 8, by - 36],
        [bx + 6, by - 36],
        [bx - 10 + capeWave, by - 4],
        [bx - 22 + capeWave, by - 7],
      ],
      (x, y) => rampShade(MATERIAL_RAMPS.sapphire, 0.56 - (y - (by - 36)) * 0.01, x, y, true),
      MATERIAL_RAMPS.sapphire.ink,
    );
    // Flowing frost robes
    buf.poly(
      [
        [bx - 13, by - 3],
        [bx + 13, by - 3],
        [bx + 10, by - 36],
        [bx - 10, by - 36],
      ],
      (x, y) => rampShade(MATERIAL_RAMPS.sapphire, 0.62 - (x - bx) * 0.03, x, y, true),
      MATERIAL_RAMPS.sapphire.ink,
    );
    buf.rect(bx - 11, by - 7, 22, 3, MATERIAL_RAMPS.cyanGlow.h1); // frost trim
    buf.rect(bx - 10, by - 22, 20, 3, MATERIAL_RAMPS.gold.base);

    // Face + glowing ice eyes
    buf.bevelRect(bx - 8, by - 51, 16, 15, MATERIAL_RAMPS.skin.base, MATERIAL_RAMPS.skin.h1, MATERIAL_RAMPS.skin.s1, MATERIAL_RAMPS.skin.ink);
    buf.rect(bx - 4, by - 44, 3, 2, MATERIAL_RAMPS.cyanGlow.h1);
    buf.rect(bx + 2, by - 44, 3, 2, MATERIAL_RAMPS.cyanGlow.h1);
    // Grand Pointed Frost Archmage Hat
    buf.poly(
      [
        [bx - 15, by - 49],
        [bx + 15, by - 49],
        [bx - 2 + Math.round(capeWave * 0.5), by - 69],
      ],
      (x, y) => rampShade(MATERIAL_RAMPS.sapphire, 0.65 - (x - bx) * 0.04, x, y, true),
      MATERIAL_RAMPS.sapphire.ink,
    );
    buf.rect(bx - 10, by - 51, 20, 3, MATERIAL_RAMPS.gold.h1);

    // Frost Crystal Staff
    const lift = atkPhase < 0 ? Math.round(-atkPhase * 6) : atkPhase > 0 && atkPhase <= 0.9 ? -8 : 0;
    const sx = bx + 15;
    const sy = by - 36 + lift;
    buf.line(sx, by - 2, sx, sy, MATERIAL_RAMPS.gold.ink, 4);
    buf.line(sx, by - 2, sx, sy, MATERIAL_RAMPS.gold.base, 2);
    buf.drawCrystal(sx, sy - 6, 5, 8, MATERIAL_RAMPS.cyanGlow, true);

    if (atkPhase >= 0.18 && atkPhase <= 0.92) {
      const ringR = Math.round(10 + (atkPhase - 0.18) * 30);
      buf.ellipse(bx + 16, by - 30, ringR, Math.round(ringR * 0.6), MATERIAL_RAMPS.cyanGlow.h2);
      drawPixelSparkle(buf, sx, sy - 6, 5, '#FFFFFF');
      drawPixelSparkle(buf, bx + 34, by - 32, 4, MATERIAL_RAMPS.cyanGlow.h1);
    }
  }

  if (flashWhite) buf.applyWhiteFlash();
  return buf.toCanvas(1);
}

/* ============================================================================
 *  2. 10 HIGH-RES ENEMIES & BOSSES (80×80 Native Pixel Art — 50 frames)
 * ==========================================================================*/

interface EnemyLook {
  ramp: PixelRamp;
  accent: PixelRamp;
  scale: number;
  kind: 'slime' | 'goblin' | 'boar' | 'shaman' | 'lizard' | 'bat' | 'troll' | 'knight' | 'wraith' | 'wyvern';
}

const ENEMY_LOOKS: Record<PixelEnemyKey, EnemyLook> = {
  coral: { ramp: MATERIAL_RAMPS.emerald, accent: MATERIAL_RAMPS.crimson, scale: 0.85, kind: 'slime' },
  amber: { ramp: MATERIAL_RAMPS.foliage, accent: MATERIAL_RAMPS.bronze, scale: 0.92, kind: 'goblin' },
  boar: { ramp: MATERIAL_RAMPS.wood, accent: MATERIAL_RAMPS.steel, scale: 1.0, kind: 'boar' },
  shaman: { ramp: MATERIAL_RAMPS.amethyst, accent: MATERIAL_RAMPS.gold, scale: 1.0, kind: 'shaman' },
  lizard: { ramp: MATERIAL_RAMPS.emerald, accent: MATERIAL_RAMPS.gold, scale: 1.02, kind: 'lizard' },
  teal: { ramp: MATERIAL_RAMPS.sapphire, accent: MATERIAL_RAMPS.crimson, scale: 0.98, kind: 'bat' },
  troll: { ramp: MATERIAL_RAMPS.cobble, accent: MATERIAL_RAMPS.foliage, scale: 1.15, kind: 'troll' },
  knight: { ramp: MATERIAL_RAMPS.obsidian, accent: MATERIAL_RAMPS.crimson, scale: 1.12, kind: 'knight' },
  violet: { ramp: MATERIAL_RAMPS.amethyst, accent: MATERIAL_RAMPS.cyanGlow, scale: 1.05, kind: 'wraith' },
  wyvern: { ramp: MATERIAL_RAMPS.crimson, accent: MATERIAL_RAMPS.gold, scale: 1.24, kind: 'wyvern' },
};

export function renderHiResEnemy80(
  enemyKey: PixelEnemyKey,
  state: SpriteAnimState,
  frameIdx: number,
  flashWhite = false,
): HTMLCanvasElement {
  const buf = new HiResPixelBuffer(HIRES_ENEMY_SIZE, HIRES_ENEMY_SIZE);
  const look = ENEMY_LOOKS[enemyKey] ?? ENEMY_LOOKS.coral;
  const cx = 40;
  const foot = 70;
  const maxF = state === 'die' ? 5 : 15;
  const f = ((Math.round(frameIdx) % maxF) + maxF) % maxF;

  if (state === 'die') {
    const t = f / 4;
    drawPixelShadowEllipse(buf, cx, foot + 1, 14 + Math.round(t * 7), 4);
    buf.ellipse(
      cx,
      foot - 8 + Math.round(t * 7),
      15 + Math.round(t * 8),
      Math.max(3, 12 - Math.round(t * 8)),
      look.ramp.s1,
      look.ramp.ink,
    );
    if (f >= 2) {
      drawPixelSparkle(buf, cx - 10, foot - 8, 2, look.accent.h1);
      drawPixelSparkle(buf, cx + 11, foot - 5, 2, look.accent.h2);
    }
    if (flashWhite) buf.applyWhiteFlash();
    return buf.toCanvas(1);
  }

  const u = (f / 15) * Math.PI * 2;
  const hop = state === 'walk' ? Math.abs(Math.round(Math.sin(u) * 3)) : Math.round(Math.sin(u));
  const stride = state === 'walk' ? Math.round(Math.sin(u) * 4) : 0;
  const lunge = state === 'attack' ? (f >= 5 && f <= 10 ? 5 : -2) : 0;
  const bx = cx + lunge;
  const by = foot - hop;

  drawPixelShadowEllipse(buf, cx, foot + 2, Math.round(14 * look.scale), 5);

  if (look.kind === 'slime') {
    const rx = 16 + (state === 'walk' ? Math.round(Math.cos(u) * 2) : 0);
    const ry = 13 - (state === 'walk' ? Math.round(Math.cos(u) * 2) : 0);
    buf.ellipse(
      bx,
      by - ry + 2,
      rx,
      ry,
      (x, y, nx, ny) => rampShade(look.ramp, 0.65 - nx * 0.35 - ny * 0.3, x, y, true),
      look.ramp.ink,
    );
    // Glossy specular shine
    buf.rect(bx - 8, by - ry * 2 + 6, 5, 3, '#FFFFFF');
    // Angry eyes
    buf.rect(bx - 7, by - ry, 4, 4, PIXEL_INK);
    buf.rect(bx + 3, by - ry, 4, 4, PIXEL_INK);
    buf.px(bx - 5, by - ry + 1, '#FF5757');
    buf.px(bx + 5, by - ry + 1, '#FF5757');
  } else if (look.kind === 'boar') {
    // Charging armored boar
    buf.bevelRect(bx - 13 + stride, foot - 10, 6, 10, look.ramp.s1, look.ramp.base, look.ramp.s2, look.ramp.ink);
    buf.bevelRect(bx + 7 - stride, foot - 10, 6, 10, look.ramp.s2, look.ramp.s1, look.ramp.s2, look.ramp.ink);
    buf.ellipse(
      bx,
      by - 18,
      19,
      12,
      (x, y, nx, ny) => rampShade(look.ramp, 0.58 - nx * 0.3 - ny * 0.25, x, y, true),
      look.ramp.ink,
    );
    // Steel shoulder plate
    buf.bevelRect(bx - 2, by - 28, 14, 13, look.accent.base, look.accent.h2, look.accent.s2, look.accent.ink);
    // Snout & curved tusks
    buf.bevelRect(bx + 12, by - 20, 8, 8, MATERIAL_RAMPS.skin.s1, MATERIAL_RAMPS.skin.base, MATERIAL_RAMPS.skin.s2, look.ramp.ink);
    buf.line(bx + 16, by - 14, bx + 23, by - 20, '#FFFDF0', 2);
    buf.px(bx + 10, by - 22, '#FF4747');
  } else if (look.kind === 'bat') {
    const wingY = Math.round(Math.sin(u * 2) * 8);
    // Articulated bat wings
    buf.poly([[bx - 6, by - 28], [bx - 28, by - 36 + wingY], [bx - 22, by - 18 + wingY], [bx - 6, by - 20]], look.ramp.s1, look.ramp.ink);
    buf.poly([[bx + 6, by - 28], [bx + 28, by - 36 + wingY], [bx + 22, by - 18 + wingY], [bx + 6, by - 20]], look.ramp.s1, look.ramp.ink);
    buf.shadedSphere(bx, by - 26, 10, look.ramp, true);
    buf.poly([[bx - 6, by - 34], [bx - 9, by - 44], [bx - 2, by - 35]], look.ramp.h1, look.ramp.ink);
    buf.poly([[bx + 6, by - 34], [bx + 9, by - 44], [bx + 2, by - 35]], look.ramp.h1, look.ramp.ink);
    buf.px(bx - 4, by - 27, '#FFE066');
    buf.px(bx + 4, by - 27, '#FFE066');
  } else if (look.kind === 'wyvern') {
    // Crimson-Gold Dragon Boss!
    const wingY = Math.round(Math.sin(u * 2) * 10);
    buf.poly([[bx - 10, by - 36], [bx - 36, by - 52 + wingY], [bx - 30, by - 24 + wingY], [bx - 8, by - 26]], MATERIAL_RAMPS.crimson.s1, MATERIAL_RAMPS.crimson.ink);
    buf.poly([[bx + 10, by - 36], [bx + 36, by - 52 + wingY], [bx + 30, by - 24 + wingY], [bx + 8, by - 26]], MATERIAL_RAMPS.crimson.s1, MATERIAL_RAMPS.crimson.ink);
    // Tail & legs
    buf.bevelRect(bx - 14 + stride, foot - 15, 9, 15, look.ramp.s1, look.ramp.base, look.ramp.s2, look.ramp.ink);
    buf.bevelRect(bx + 5 - stride, foot - 15, 9, 15, look.ramp.s2, look.ramp.base, look.ramp.s2, look.ramp.ink);
    // Scaled torso & glowing golden chest plates
    buf.bevelRect(bx - 14, by - 38, 28, 25, look.ramp.base, look.ramp.h1, look.ramp.s2, look.ramp.ink);
    buf.bevelRect(bx - 9, by - 35, 18, 17, look.accent.base, look.accent.h2, look.accent.s2, look.accent.ink);
    // Horned dragon head & jaws
    buf.bevelRect(bx - 11, by - 56, 22, 18, look.ramp.base, look.ramp.h1, look.ramp.s2, look.ramp.ink);
    buf.line(bx - 9, by - 56, bx - 16, by - 67, MATERIAL_RAMPS.gold.h1, 3);
    buf.line(bx + 9, by - 56, bx + 16, by - 67, MATERIAL_RAMPS.gold.h1, 3);
    buf.rect(bx - 6, by - 49, 4, 3, '#FFF066');
    buf.rect(bx + 3, by - 49, 4, 3, '#FFF066');
    if (state === 'attack' && f >= 6 && f <= 11) {
      drawPixelSparkle(buf, bx + 20, by - 44, 5, '#FF9924');
    }
  } else {
    // Bipedal high-res armored / mystical enemies (goblin, shaman, lizard, troll, knight, wraith)
    const w = Math.round(18 * look.scale);
    const h = Math.round(22 * look.scale);
    const headR = Math.round(10 * look.scale);

    if (look.kind !== 'wraith') {
      buf.bevelRect(bx - Math.floor(w * 0.45) + stride, foot - 13, 7, 13, look.ramp.s1, look.ramp.base, look.ramp.s2, look.ramp.ink);
      buf.bevelRect(bx + Math.floor(w * 0.1) - stride, foot - 13, 7, 13, look.ramp.s2, look.ramp.s1, look.ramp.s2, look.ramp.ink);
    }

    // Torso
    buf.bevelRect(bx - Math.floor(w / 2), by - 11 - h, w, h, look.ramp.base, look.ramp.h1, look.ramp.s2, look.ramp.ink);
    buf.bevelRect(bx - Math.floor(w / 2) + 2, by - 9 - h, w - 4, 6, look.accent.base, look.accent.h1, look.accent.s2, look.accent.ink);

    // Head
    buf.bevelRect(
      bx - headR,
      by - 12 - h - headR * 2 + 4,
      headR * 2,
      headR * 2 - 3,
      look.kind === 'knight' ? MATERIAL_RAMPS.obsidian.base : look.ramp.base,
      look.ramp.h1,
      look.ramp.s2,
      look.ramp.ink,
    );
    // Glowing eyes
    buf.rect(bx - 5, by - 14 - h - headR, 3, 2, look.kind === 'knight' ? '#FF4747' : '#FFF37A');
    buf.rect(bx + 2, by - 14 - h - headR, 3, 2, look.kind === 'knight' ? '#FF4747' : '#FFF37A');

    // Horns / Hood / Crest
    if (look.kind === 'knight' || look.kind === 'goblin') {
      buf.line(bx - headR, by - 18 - h - headR, bx - headR - 5, by - 25 - h - headR, look.accent.h1, 2);
      buf.line(bx + headR, by - 18 - h - headR, bx + headR + 5, by - 25 - h - headR, look.accent.h1, 2);
    } else if (look.kind === 'shaman' || look.kind === 'wraith') {
      buf.poly(
        [
          [bx - headR - 2, by - 14 - h - headR],
          [bx + headR + 2, by - 14 - h - headR],
          [bx, by - 28 - h - headR],
        ],
        look.ramp.s1,
        look.ramp.ink,
      );
    }

    // Weapon in hand
    const wx = bx + Math.floor(w / 2) + 3;
    const wy = by - 16 - Math.floor(h * 0.5);
    if (look.kind === 'shaman' || look.kind === 'wraith') {
      buf.line(wx, by - 4, wx, wy - 16, look.accent.ink, 3);
      buf.line(wx, by - 4, wx, wy - 16, look.accent.base, 1);
      buf.drawCrystal(wx, wy - 19, 3, 5, look.accent, true);
    } else {
      const swingY = state === 'attack' && f >= 6 && f <= 11 ? 8 : -8;
      buf.line(wx, wy, wx + 8, wy + swingY, MATERIAL_RAMPS.steel.ink, 5);
      buf.line(wx, wy, wx + 8, wy + swingY, MATERIAL_RAMPS.steel.h2, 2);
    }
  }

  if (flashWhite) buf.applyWhiteFlash();
  return buf.toCanvas(1);
}
