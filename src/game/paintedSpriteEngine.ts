/**
 * Hand-Painted Kingdom Rush 5 / Gold Tower Defense Asset Engine (256×256).
 * Composites authentic hand-painted 2D storybook WebP sprites with:
 *   - 3 base tower keeps + brand-new Golden El Dorado Citadel (Legendaries!)
 *   - 4 animated hand-painted defenders (Archer, Cannon, Gunner, Mage)
 *   - 3 brand-new hand-painted chibi-heroic Heroes (Knight, Ranger, Frost Mage)
 *   - 6 hand-painted core/boss Enemies + 4 color-graded painted variants (10 total)
 *   - 1 hand-painted mossy stone Tower Pad + all 30 hand-painted Environment Props
 *   - All 10 seamless hand-painted biome terrain / road / water / lava textures
 *
 * Gracefully returns `null` when an image is still loading or running in headless Node tests.
 */

import { GAME_ASSETS, type AssetPropId } from './assetManifest';
import type { HeroAnimState, HeroId } from './heroSystem';
import type { PixelEnemyKey, SpriteAnimState } from './pixelSprites';
import type { TowerRarityId, TowerTypeId } from './towerData';
import {
  renderSunFalconTowerBase,
  renderSunFalconTowerChar,
  renderSunFalconTowerComposite,
} from './legendarySunFalconTower';
import {
  VECTOR_SIZE,
  applyHitFlash,
  drawGlow,
  drawSmoothBanner,
  drawSmoothCrystal,
  drawSmoothFlame,
  drawSoftShadow,
  drawSparkleStar,
  fillStrokeCircle,
  makeVectorCanvas,
} from './vectorDrawUtils';

const PAINTED_CUSTOM = {
  heroKnight: './assets/game/painted/hero-knight.webp',
  heroRanger: './assets/game/painted/hero-ranger.webp',
  heroFrostMage: './assets/game/painted/hero-frostmage.webp',
  enemyWyvern: './assets/game/painted/enemy-wyvern.webp',
  enemyDarkKnight: './assets/game/painted/enemy-darkknight.webp',
  towerGoldCitadel: './assets/game/painted/tower-gold-citadel.webp',
} as const;

const imgCache = new Map<string, HTMLImageElement>();
const listeners = new Set<() => void>();
let readyVersion = 0;
let notifyTimer: number | null = null;

function scheduleNotify(): void {
  if (typeof window === 'undefined') return;
  if (notifyTimer !== null) return;
  notifyTimer = window.setTimeout(() => {
    notifyTimer = null;
    readyVersion++;
    for (const cb of listeners) cb();
  }, 16);
}

export function getPaintedAssetsVersion(): number {
  return readyVersion;
}

export function onPaintedAssetsReady(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function getImg(src: string): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  const existing = imgCache.get(src);
  if (existing) {
    return existing.complete && existing.naturalWidth > 0 ? existing : null;
  }
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => scheduleNotify();
  img.onerror = () => {
    // Keep entry in map to avoid infinite retry loops
  };
  img.src = src;
  imgCache.set(src, img);
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export function getPaintedTextureImage(
  key: keyof typeof GAME_ASSETS.textures,
): HTMLImageElement | null {
  return getImg(GAME_ASSETS.textures[key]);
}

/** Kick off early parallel preloading of all core lobby/battle painted assets */
export function preloadCorePaintedAssets(): void {
  if (typeof Image === 'undefined') return;
  for (const s of Object.values(PAINTED_CUSTOM)) getImg(s);
  for (const s of Object.values(GAME_ASSETS.towers)) getImg(s);
  for (const s of Object.values(GAME_ASSETS.defenders)) getImg(s);
  for (const s of Object.values(GAME_ASSETS.enemies)) getImg(s);
  getImg(GAME_ASSETS.arena.towerPad);
  for (const s of Object.values(GAME_ASSETS.textures)) getImg(s);
}

function drawAspectFitBottom(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  footY: number,
  maxW: number,
  maxH: number,
  filter?: string,
) {
  const ratio = img.naturalWidth / Math.max(1, img.naturalHeight);
  let w = maxW;
  let h = maxW / ratio;
  if (h > maxH) {
    h = maxH;
    w = maxH * ratio;
  }
  ctx.save();
  if (filter) ctx.filter = filter;
  ctx.drawImage(img, cx - w / 2, footY - h, w, h);
  ctx.restore();
}

function drawAspectFitCenter(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  maxW: number,
  maxH: number,
  filter?: string,
) {
  const ratio = img.naturalWidth / Math.max(1, img.naturalHeight);
  let w = maxW;
  let h = maxW / ratio;
  if (h > maxH) {
    h = maxH;
    w = maxH * ratio;
  }
  ctx.save();
  if (filter) ctx.filter = filter;
  ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
  ctx.restore();
}

/* ============================================================================
 *  1. HAND-PAINTED TOWERS (3 types × 5 rarities = 15 rich variants)
 * ==========================================================================*/

const TOWER_FILTERS: Record<TowerTypeId, Record<TowerRarityId, string>> = {
  archer: {
    common: 'brightness(0.95) saturate(0.95)',
    uncommon: 'brightness(1.03) saturate(1.12) contrast(1.03)',
    rare: 'hue-rotate(175deg) saturate(1.18) brightness(1.06)',
    epic: 'hue-rotate(245deg) saturate(1.22) brightness(0.96) contrast(1.08)',
    legendary: 'brightness(1.06) saturate(1.14) contrast(1.05)',
  },
  cannon: {
    common: 'brightness(0.96) saturate(0.96)',
    uncommon: 'brightness(1.03) saturate(1.14)',
    rare: 'hue-rotate(192deg) saturate(1.22) brightness(1.05)',
    epic: 'hue-rotate(265deg) saturate(1.28) brightness(0.94) contrast(1.1)',
    legendary: 'brightness(1.06) saturate(1.15) contrast(1.06)',
  },
  mage: {
    common: 'brightness(0.96) saturate(0.96)',
    uncommon: 'brightness(1.04) saturate(1.18)',
    rare: 'hue-rotate(170deg) saturate(1.3) brightness(1.08)',
    epic: 'hue-rotate(250deg) saturate(1.35) brightness(1.0) contrast(1.08)',
    legendary: 'brightness(1.06) saturate(1.14) contrast(1.06)',
  },
};

// Where each defender's feet rest on top of the painted tower structure
function getTowerDeckY(typeId: TowerTypeId, rarity: TowerRarityId): number {
  if (rarity === 'legendary') return 114;
  if (typeId === 'archer') return 114;
  if (typeId === 'cannon') return 108;
  return 102;
}

export function renderPaintedTowerBase256(
  typeId: TowerTypeId,
  rarity: TowerRarityId = 'uncommon',
  frameIdx = 0,
): HTMLCanvasElement | null {
  if (typeId === 'archer' && rarity === 'legendary') {
    return renderSunFalconTowerBase(VECTOR_SIZE, frameIdx, 'idle');
  }
  const src =
    rarity === 'legendary'
      ? PAINTED_CUSTOM.towerGoldCitadel
      : typeId === 'archer'
        ? GAME_ASSETS.towers.archer
        : typeId === 'cannon'
          ? GAME_ASSETS.towers.cannon
          : GAME_ASSETS.towers.mage;
  const img = getImg(src);
  if (!img) return null;

  const [c, ctx] = makeVectorCanvas(VECTOR_SIZE);
  const f = ((Math.round(frameIdx) % 4) + 4) % 4;
  const floatY = Math.sin((f / 4) * Math.PI * 2) * 5;

  // Ground contact shadow
  drawSoftShadow(ctx, 128, 232, rarity === 'legendary' ? 98 : 84, 20, 0.42);

  // Back ambient rarity halo (soft storybook glow — no harsh wireframe rings)
  if (rarity === 'rare') {
    drawGlow(ctx, 128, 128, 112, 'rgba(66, 201, 255, 0.36)');
  } else if (rarity === 'epic') {
    drawGlow(ctx, 128, 124, 118, 'rgba(204, 82, 255, 0.42)');
  } else if (rarity === 'legendary') {
    drawGlow(ctx, 128, 118, 126, 'rgba(255, 218, 92, 0.56)');
    drawGlow(ctx, 128, 86, 86, 'rgba(255, 245, 178, 0.44)');
  } else if (rarity === 'uncommon') {
    drawGlow(ctx, 128, 136, 94, 'rgba(92, 230, 115, 0.24)');
  }

  // Plant waving rarity banners BEHIND the tower parapet so poles anchor solidly into the keep
  if (rarity === 'uncommon') {
    drawSmoothBanner(ctx, 82, 52, 112, '#7bf07e', '#2ea642', '#155921', '#ffe27a', -1, f, 30, 18);
  } else if (rarity === 'rare') {
    drawSmoothBanner(ctx, 76, 42, 118, '#7ad6ff', '#2680e0', '#123e7d', '#ffffff', -1, f, 32, 20);
    drawSmoothBanner(ctx, 180, 42, 118, '#7ad6ff', '#2680e0', '#123e7d', '#ffffff', 1, f + 1, 32, 20);
  } else if (rarity === 'epic') {
    drawSmoothBanner(ctx, 72, 36, 124, '#f0a6ff', '#9c36d9', '#48136b', '#ffe27a', -1, f, 34, 21);
    drawSmoothBanner(ctx, 184, 36, 124, '#f0a6ff', '#9c36d9', '#48136b', '#ffe27a', 1, f + 2, 34, 21);
  } else if (rarity === 'legendary') {
    drawSmoothBanner(ctx, 64, 28, 124, '#ff948a', '#d62e29', '#751111', '#ffe266', -1, f, 36, 23);
    drawSmoothBanner(ctx, 192, 28, 124, '#ff948a', '#d62e29', '#751111', '#ffe266', 1, f + 2, 36, 23);
  }

  // Draw the authentic hand-painted 3/4 isometric tower structure!
  const footY = 236;
  const maxW = rarity === 'legendary' ? 210 : typeId === 'archer' ? 168 : 178;
  const maxH = rarity === 'legendary' ? 196 : 186;
  drawAspectFitBottom(ctx, img, 128, footY, maxW, maxH, TOWER_FILTERS[typeId][rarity]);

  // Foreground orbiting magical crystals, braziers & golden sparkles tucked tight to keep silhouette
  if (rarity === 'rare') {
    drawSmoothCrystal(ctx, 50, 126 + floatY, 10, 16, '#54e0ff', '#f0fcff', '#1666bd', 2.6);
    drawSmoothCrystal(ctx, 206, 126 - floatY, 10, 16, '#54e0ff', '#f0fcff', '#1666bd', 2.6);
  } else if (rarity === 'epic') {
    drawSmoothCrystal(ctx, 44, 122 + floatY, 12, 19, '#df66ff', '#ffeaff', '#6b1899', 2.8);
    drawSmoothCrystal(ctx, 212, 122 - floatY, 12, 19, '#df66ff', '#ffeaff', '#6b1899', 2.8);
    drawSmoothFlame(ctx, 62, 104, 7.5, '#d44aff', '#f5abff', '#ffffff', f);
    drawSmoothFlame(ctx, 194, 104, 7.5, '#d44aff', '#f5abff', '#ffffff', f + 2);
  } else if (rarity === 'legendary') {
    drawSmoothFlame(ctx, 68, 98, 8.5, '#ff681c', '#ffe052', '#ffffff', f);
    drawSmoothFlame(ctx, 188, 98, 8.5, '#ff681c', '#ffe052', '#ffffff', f + 2);
    if (f % 2 === 0) {
      drawSparkleStar(ctx, 54, 48, 12, '#fff9cc');
      drawSparkleStar(ctx, 204, 62, 10, '#fff9cc');
    } else {
      drawSparkleStar(ctx, 196, 40, 13, '#fff9cc');
      drawSparkleStar(ctx, 62, 76, 10, '#fff9cc');
    }
  }

  return c;
}

export function renderPaintedTowerChar256(
  typeId: TowerTypeId,
  rarity: TowerRarityId = 'uncommon',
  state: SpriteAnimState = 'idle',
  frameIdx = 0,
): HTMLCanvasElement | null {
  if (typeId === 'archer' && rarity === 'legendary') {
    return renderSunFalconTowerChar(VECTOR_SIZE, state, frameIdx);
  }
  const f = ((Math.round(frameIdx) % 15) + 15) % 15;
  const isAtk = state === 'attack';
  const deckY = getTowerDeckY(typeId, rarity);

  if (typeId === 'cannon') {
    const cannonImg = getImg(GAME_ASSETS.defenders.cannon);
    const gunnerImg = getImg(GAME_ASSETS.defenders.gunner);
    if (!cannonImg || !gunnerImg) return null;

    const [c, ctx] = makeVectorCanvas(VECTOR_SIZE);
    const recoil = isAtk ? (f >= 7 && f <= 11 ? 12 : f >= 12 ? 5 : 0) : 0;
    const breath = isAtk ? 0 : Math.sin((f / 15) * Math.PI * 2) * 2.2;
    const flash = isAtk && f >= 7 && f <= 10;

    // Hand-painted gunner beside cannon (natural warm skin tones across all rarities)
    ctx.save();
    ctx.translate(92 - recoil * 0.25, deckY + 6 + breath);
    drawAspectFitBottom(
      ctx,
      gunnerImg,
      0,
      0,
      rarity === 'legendary' ? 78 : 74,
      rarity === 'legendary' ? 82 : 78,
      rarity === 'legendary' ? 'saturate(1.12) brightness(1.07)' : 'contrast(1.03)',
    );
    ctx.restore();

    // Hand-painted brass-banded siege cannon
    ctx.save();
    ctx.translate(142 - recoil, deckY + 6);
    if (isAtk && f >= 7 && f <= 11) ctx.rotate(-0.08);
    drawAspectFitBottom(
      ctx,
      cannonImg,
      0,
      0,
      rarity === 'legendary' ? 102 : 98,
      rarity === 'legendary' ? 90 : 86,
      rarity === 'legendary'
        ? 'sepia(0.32) saturate(1.75) brightness(1.09)'
        : rarity === 'epic'
          ? 'hue-rotate(255deg) saturate(1.05) brightness(0.95) contrast(1.08)'
          : rarity === 'rare'
            ? 'hue-rotate(192deg) saturate(1.12) brightness(1.05)'
            : undefined,
    );
    ctx.restore();

    if (flash) {
      drawGlow(ctx, 198 - recoil, deckY - 56, 38, 'rgba(255, 224, 102, 0.94)', 'rgba(255, 92, 26, 0)');
      drawSparkleStar(ctx, 198 - recoil, deckY - 56, 26, '#fffdf0');
    }
    return c;
  }

  const defImg = getImg(typeId === 'archer' ? GAME_ASSETS.defenders.archer : GAME_ASSETS.defenders.mage);
  if (!defImg) return null;

  const [c, ctx] = makeVectorCanvas(VECTOR_SIZE);
  const bob = isAtk ? (f >= 6 && f <= 10 ? -5 : 1) : Math.sin((f / 15) * Math.PI * 2) * 3;
  const sx = isAtk && f >= 7 && f <= 10 ? 1.08 : 1 + Math.sin((f / 15) * Math.PI * 2) * 0.025;
  const sy = isAtk && f >= 7 && f <= 10 ? 0.94 : 1 - Math.sin((f / 15) * Math.PI * 2) * 0.02;
  const tilt = isAtk ? (f < 7 ? -0.06 : f <= 11 ? 0.08 : 0.02) : 0;

  // Preserve warm natural skin tones; express rarity via soft aura glow & crisp polish
  const charFilter =
    rarity === 'legendary'
      ? 'brightness(1.08) saturate(1.14) contrast(1.06)'
      : rarity === 'epic'
        ? 'brightness(1.04) saturate(1.12) contrast(1.06)'
        : rarity === 'rare'
          ? 'brightness(1.06) saturate(1.1) contrast(1.04)'
          : rarity === 'uncommon'
            ? 'brightness(1.02) saturate(1.06)'
            : 'brightness(0.97) saturate(0.96)';

  // Subtle rarity rim glow behind defender hero
  if (rarity === 'rare' || rarity === 'epic' || rarity === 'legendary') {
    const aura =
      rarity === 'legendary'
        ? 'rgba(255, 224, 102, 0.38)'
        : rarity === 'epic'
          ? 'rgba(222, 102, 255, 0.34)'
          : 'rgba(92, 214, 255, 0.32)';
    drawGlow(ctx, 128, deckY - 34 + bob, 44, aura);
  }

  const defW = rarity === 'legendary' ? 102 : 96;
  const defH = rarity === 'legendary' ? 104 : 98;
  ctx.save();
  ctx.translate(128, deckY + 8 + bob);
  ctx.rotate(tilt);
  ctx.scale(sx, sy);
  drawAspectFitBottom(ctx, defImg, 0, 0, defW, defH, charFilter);
  ctx.restore();

  if (isAtk && f >= 7 && f <= 10) {
    if (typeId === 'archer') {
      drawGlow(ctx, 174, deckY - 38, 28, 'rgba(255, 240, 120, 0.85)');
      drawSparkleStar(ctx, 174, deckY - 38, 20, '#ffffff');
    } else {
      const orbCol = rarity === 'legendary' ? '#ffe05c' : rarity === 'epic' ? '#f078ff' : '#5ce8ff';
      drawGlow(ctx, 172, deckY - 46, 38, `${orbCol}cc`, `${orbCol}00`);
      drawSparkleStar(ctx, 172, deckY - 46, 26, '#ffffff');
    }
  }
  return c;
}

export function renderPaintedTowerComposite256(
  typeId: TowerTypeId,
  rarity: TowerRarityId = 'uncommon',
  frameIdx = 0,
): HTMLCanvasElement | null {
  if (typeId === 'archer' && rarity === 'legendary') {
    return renderSunFalconTowerComposite(VECTOR_SIZE, 'attack', 7 + (frameIdx % 3));
  }
  const base = renderPaintedTowerBase256(typeId, rarity, frameIdx % 4);
  const char = renderPaintedTowerChar256(typeId, rarity, 'idle', frameIdx % 15);
  if (!base || !char) return null;
  const [c, ctx] = makeVectorCanvas(VECTOR_SIZE);
  ctx.drawImage(base, 0, 0);
  ctx.drawImage(char, 0, 0);
  return c;
}

/* ============================================================================
 *  2. HAND-PAINTED HEROES (3 brand-new chibi-heroic Kingdom Rush heroes!)
 * ==========================================================================*/

const HERO_SRC: Record<HeroId, string> = {
  knight: PAINTED_CUSTOM.heroKnight,
  ranger: PAINTED_CUSTOM.heroRanger,
  frost_mage: PAINTED_CUSTOM.heroFrostMage,
};

export function renderPaintedHero256(
  heroId: HeroId,
  state: HeroAnimState,
  frameIdx: number,
  flashWhite = false,
): HTMLCanvasElement | null {
  const img = getImg(HERO_SRC[heroId]);
  if (!img) return null;

  const [c, ctx] = makeVectorCanvas(VECTOR_SIZE);
  const f = Math.max(0, Math.round(frameIdx));
  const atkP = state === 'attack' ? f / 29 : 0;

  let bob = 0;
  let sx = 1;
  let sy = 1;
  let rot = 0;
  let dx = 0;
  let alpha = 1;

  if (state === 'idle') {
    const wave = Math.sin((f / 10) * Math.PI * 2);
    bob = wave * 3;
    sx = 1 + wave * 0.025;
    sy = 1 - wave * 0.028;
    if (heroId === 'frost_mage') bob = wave * 6 - 4;
  } else if (state === 'walk') {
    const t = (f / 15) * Math.PI * 2;
    bob = -Math.abs(Math.sin(t)) * 12;
    rot = Math.sin(t) * 0.09 + 0.04;
    sx = 1 + Math.abs(Math.sin(t)) * 0.04;
    sy = 1 - Math.abs(Math.sin(t)) * 0.04;
  } else if (state === 'attack') {
    if (atkP < 0.35) {
      dx = -atkP * 24;
      rot = -0.14 * (atkP / 0.35);
      sx = 0.96;
      sy = 1.05;
    } else if (atkP < 0.65) {
      const p = (atkP - 0.35) / 0.3;
      dx = -8 + p * 32;
      rot = -0.14 + p * 0.3;
      sx = 1.08;
      sy = 0.94;
    } else {
      const p = (atkP - 0.65) / 0.35;
      dx = 24 * (1 - p);
      rot = 0.16 * (1 - p);
    }
  } else if (state === 'die') {
    rot = Math.min(Math.PI * 0.48, f * 0.36);
    bob = Math.min(20, f * 6);
    alpha = Math.max(0.24, 1 - f * 0.17);
  }

  ctx.save();
  ctx.globalAlpha = alpha;
  drawSoftShadow(ctx, 128 + dx * 0.3, 232, state === 'die' ? 84 : 68, 17, 0.38);

  if (heroId === 'frost_mage' && state !== 'die') {
    drawGlow(ctx, 128, 134 + bob, 98, 'rgba(92, 224, 255, 0.28)');
  }

  ctx.translate(128 + dx, 234 + bob);
  ctx.rotate(rot);
  ctx.scale(sx, sy);
  drawAspectFitBottom(ctx, img, 0, 0, 218, 222);
  ctx.restore();

  // Dynamic attack VFX overlays matching each hero archetype!
  if (state === 'attack' && atkP >= 0.38 && atkP <= 0.72) {
    if (heroId === 'knight') {
      drawGlow(ctx, 198, 138, 66, 'rgba(255, 228, 102, 0.72)');
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 245, 168, 0.92)';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(146, 138, 86, -Math.PI * 0.42, Math.PI * 0.32);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.restore();
    } else if (heroId === 'ranger') {
      drawGlow(ctx, 218, 128, 46, 'rgba(110, 255, 148, 0.85)');
      drawSparkleStar(ctx, 218, 128, 30, '#eaffed');
    } else {
      drawGlow(ctx, 206, 108, 56, 'rgba(92, 224, 255, 0.88)');
      drawSparkleStar(ctx, 206, 108, 34, '#ffffff');
    }
  }

  return flashWhite ? applyHitFlash(c, '#fff6d6') : c;
}

/* ============================================================================
 *  3. HAND-PAINTED ENEMIES (6 direct painted + 4 distinct painted variants = 10)
 * ==========================================================================*/

const ENEMY_SPEC: Record<PixelEnemyKey, { src: string; filter?: string; maxW: number; maxH: number; float?: boolean; flip?: boolean }> = {
  coral: { src: GAME_ASSETS.enemies.coral, maxW: 162, maxH: 158 },
  amber: { src: GAME_ASSETS.enemies.amber, maxW: 178, maxH: 184 },
  boar: {
    src: GAME_ASSETS.enemies.teal,
    filter: 'hue-rotate(175deg) saturate(1.25) brightness(0.92) contrast(1.06)',
    maxW: 196,
    maxH: 172,
  },
  shaman: {
    src: GAME_ASSETS.enemies.amber,
    filter: 'hue-rotate(205deg) saturate(1.38) brightness(0.98) contrast(1.08)',
    maxW: 184,
    maxH: 192,
  },
  lizard: {
    src: GAME_ASSETS.enemies.amber,
    filter: 'hue-rotate(36deg) saturate(1.35) brightness(1.05)',
    maxW: 182,
    maxH: 176,
  },
  teal: { src: GAME_ASSETS.enemies.teal, maxW: 192, maxH: 196 },
  troll: {
    src: GAME_ASSETS.enemies.violet,
    filter: 'hue-rotate(92deg) saturate(1.28) brightness(0.94) contrast(1.08)',
    maxW: 218,
    maxH: 222,
  },
  knight: { src: PAINTED_CUSTOM.enemyDarkKnight, maxW: 214, maxH: 218 },
  violet: { src: GAME_ASSETS.enemies.violet, maxW: 214, maxH: 218 },
  wyvern: { src: PAINTED_CUSTOM.enemyWyvern, maxW: 238, maxH: 232, float: true },
};

const DIE_COLORS: Record<PixelEnemyKey, string> = {
  coral: '#ff6e5e',
  amber: '#92db58',
  boar: '#d97643',
  shaman: '#c76eff',
  lizard: '#4be89c',
  teal: '#38c7b9',
  troll: '#7ab35b',
  knight: '#ff5252',
  violet: '#d95eff',
  wyvern: '#ff6a3b',
};

export function renderPaintedEnemy256(
  enemyKey: PixelEnemyKey,
  state: SpriteAnimState,
  frameIdx: number,
  flashWhite = false,
): HTMLCanvasElement | null {
  const spec = ENEMY_SPEC[enemyKey];
  const img = getImg(spec.src);
  if (!img) return null;

  const [c, ctx] = makeVectorCanvas(VECTOR_SIZE);
  const f = Math.max(0, Math.round(frameIdx));

  if (state === 'die') {
    const t = Math.min(1, f / 4);
    const col = DIE_COLORS[enemyKey];
    ctx.save();
    ctx.globalAlpha = 1 - t * 0.85;
    drawGlow(ctx, 128, 168, 36 + t * 62, `${col}cc`, `${col}00`);
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI * 2) / 8 + t * 0.35;
      const dist = 16 + t * 66;
      fillStrokeCircle(ctx, 128 + Math.cos(ang) * dist, 168 + Math.sin(ang) * dist * 0.72, 13 * (1 - t * 0.55), col, '#26171d', 2.5);
    }
    drawSparkleStar(ctx, 128, 168, 46 * (1 - t * 0.58), '#fff9db');
    ctx.restore();
    return c;
  }

  const t = (f / 15) * Math.PI * 2;
  const hop = spec.float ? Math.sin(t) * 10 - 12 : -Math.abs(Math.sin(t)) * (enemyKey === 'coral' ? 18 : 10);
  const sx = 1 + Math.abs(Math.sin(t)) * (enemyKey === 'coral' ? -0.1 : 0.04);
  const sy = 1 + Math.abs(Math.sin(t)) * (enemyKey === 'coral' ? 0.12 : -0.04);
  const tilt = spec.float ? Math.sin(t) * 0.06 : Math.sin(t) * 0.07;

  drawSoftShadow(ctx, 128, 228, spec.maxW * 0.36, 17, 0.38);

  if (enemyKey === 'shaman') {
    drawGlow(ctx, 186, 130 + hop, 32, 'rgba(220, 102, 255, 0.6)');
  } else if (enemyKey === 'wyvern') {
    drawGlow(ctx, 128, 126 + hop, 104, 'rgba(255, 92, 48, 0.25)');
  }

  ctx.save();
  ctx.translate(128, 232 + hop);
  ctx.rotate(tilt);
  ctx.scale(sx, sy);
  drawAspectFitBottom(ctx, img, 0, 0, spec.maxW, spec.maxH, spec.filter);
  ctx.restore();

  // Shaman floating spirit crystal accent
  if (enemyKey === 'shaman') {
    drawSmoothCrystal(ctx, 190, 124 + hop * 0.8, 11, 16, '#df66ff', '#ffeaff', '#6b1899', 2.6);
  }

  return flashWhite ? applyHitFlash(c, '#fff9e6') : c;
}

/* ============================================================================
 *  4. HAND-PAINTED TOWER PAD & ALL 30 ENVIRONMENT PROPS
 * ==========================================================================*/

export function renderPaintedTowerPad256(): HTMLCanvasElement | null {
  const img = getImg(GAME_ASSETS.arena.towerPad);
  if (!img) return null;
  const [c, ctx] = makeVectorCanvas(VECTOR_SIZE);
  drawSoftShadow(ctx, 128, 146, 110, 62, 0.32);
  drawAspectFitCenter(ctx, img, 128, 128, 232, 182);
  return c;
}

export function renderPaintedProp256(propId: AssetPropId): HTMLCanvasElement | null {
  const src = GAME_ASSETS.props[propId];
  const img = getImg(src);
  if (!img) return null;
  const [c, ctx] = makeVectorCanvas(VECTOR_SIZE);
  drawSoftShadow(ctx, 128, 224, 62, 15, 0.28);
  drawAspectFitBottom(ctx, img, 128, 234, 230, 224);
  return c;
}
