/**
 * High-Resolution 128×128 Pixel-Art Towers (3 Types × 5 Rarities = 15 Unique Towers).
 *
 * Crafted with strict pixel discipline:
 *  - Hue-shifted material ramps, Bayer dithering, sel-out colored seams, crisp #1E141A ink borders.
 *  - Split-layer rendering (`base` 4 ambient frames + `char` 15 idle/attack frames) so aiming
 *    left/right never mirrors tower architecture or banners.
 *  - Unified ground footing (`HIRES_TOWER_FOOT_Y = 114`) across all 15 structures.
 */

import type { SpriteAnimState } from './pixelSprites';
import type { TowerRarityId, TowerTypeId } from './towerData';
import {
  HiResPixelBuffer,
  MATERIAL_RAMPS,
  PIXEL_INK,
  bayerPick,
  drawPixelShadowEllipse,
  drawPixelSparkle,
  rampShade,
  type PixelRamp,
} from './hiResPixelCore';

export const HIRES_TOWER_SIZE = 128;
export const HIRES_TOWER_FOOT_Y = 114;

const CX = 64;
const FOOT = HIRES_TOWER_FOOT_Y;

/* ============================================================================
 *  SHARED HIGH-RES PIXEL PROPS FOR TOWERS
 * ==========================================================================*/

function drawBrickDoor(
  p: HiResPixelBuffer,
  cx: number,
  botY: number,
  w: number,
  h: number,
  frameRamp: PixelRamp,
  innerRamp: PixelRamp,
  glowCol?: string,
): void {
  const hw = Math.floor(w / 2);
  p.bevelRect(cx - hw - 1, botY - h, w + 2, h, frameRamp.base, frameRamp.h1, frameRamp.s2, frameRamp.ink);
  p.rect(cx - hw + 1, botY - h + 2, w - 2, h - 2, innerRamp.s1);
  // Plank grooves or stone arch top
  for (let x = cx - hw + 2; x <= cx + hw - 2; x += 3) {
    p.line(x, botY - h + 3, x, botY - 1, innerRamp.s2);
  }
  p.rect(cx - hw + 1, botY - h + 2, w - 2, 2, frameRamp.h2);
  if (glowCol) {
    p.rect(cx - 2, botY - Math.floor(h * 0.68), 4, 6, glowCol);
    p.px(cx, botY - Math.floor(h * 0.62), '#FFFFFF');
  } else {
    p.px(cx + hw - 3, botY - Math.floor(h * 0.45), MATERIAL_RAMPS.gold.h1);
  }
}

function drawCrenellations(
  p: HiResPixelBuffer,
  cx: number,
  topY: number,
  xs: readonly number[],
  w: number,
  h: number,
  ramp: PixelRamp,
  capCol?: string,
): void {
  for (const ox of xs) {
    const x = cx + ox;
    const isLeft = ox < 0;
    const fill = isLeft ? ramp.h1 : ox > 8 ? ramp.s1 : ramp.base;
    p.bevelRect(x, topY - h, w, h, fill, capCol ?? ramp.h2, ramp.s2, ramp.ink);
    if (capCol) {
      p.rect(x + 1, topY - h + 1, w - 2, 2, capCol);
    }
  }
}

function drawTorchBrazier(
  p: HiResPixelBuffer,
  cx: number,
  cy: number,
  frameIdx: number,
  isPurple = false,
): void {
  // Iron bowl
  p.poly(
    [
      [cx - 5, cy],
      [cx + 5, cy],
      [cx + 3, cy + 4],
      [cx - 3, cy + 4],
    ],
    MATERIAL_RAMPS.steel.s1,
    PIXEL_INK,
  );
  p.rect(cx - 4, cy + 1, 8, 1, MATERIAL_RAMPS.gold.h1);
  // Animated pixel flame
  const sway = (frameIdx % 2 === 0 ? 1 : -1) * (frameIdx < 2 ? 1 : 0);
  const cOut = isPurple ? '#A838EB' : '#FF5A1F';
  const cMid = isPurple ? '#E082FF' : '#FFBE33';
  const cCore = '#FFF8CC';
  p.rect(cx - 3, cy - 4, 6, 4, cOut);
  p.rect(cx - 2 + sway, cy - 6, 4, 4, cMid);
  p.px(cx + sway, cy - 7, cMid);
  p.rect(cx - 1, cy - 3, 2, 2, cCore);
}

function drawLanternBracket(p: HiResPixelBuffer, x: number, y: number, side: -1 | 1, glowRamp: PixelRamp, frameIdx: number): void {
  // Arm
  const armX = side < 0 ? x - 5 : x;
  p.rect(armX, y - 2, 6, 2, MATERIAL_RAMPS.steel.ink);
  p.rect(armX, y - 1, 5, 1, MATERIAL_RAMPS.steel.h1);
  const lx = side < 0 ? x - 5 : x + 5;
  p.bevelRect(lx - 3, y + 1, 6, 8, glowRamp.base, glowRamp.h2, glowRamp.s1, glowRamp.ink);
  p.rect(lx - 1, y + 3, 2, 4, frameIdx % 2 === 0 ? '#FFFFFF' : glowRamp.h2);
  p.px(lx + (side < 0 ? -4 : 4), y + 4, glowRamp.h1);
}

function drawThatchedRoof(p: HiResPixelBuffer, cx: number, eaveY: number, halfW: number, height: number, ramp: PixelRamp): void {
  p.rect(cx - halfW - 1, eaveY - 1, halfW * 2 + 2, 3, ramp.ink);
  for (let row = 0; row < height; row++) {
    const t = row / Math.max(1, height);
    const curW = Math.max(2, Math.round(halfW * (1 - t * 0.92)));
    const y = eaveY - row;
    for (let dx = -curW; dx <= curW; dx++) {
      if (Math.abs(dx) === curW) {
        p.px(cx + dx, y, ramp.ink);
      } else {
        const nx = dx / Math.max(1, curW);
        let light = 0.62 - nx * 0.4 + t * 0.14;
        // Layered straw/shingle ridges
        if (row % 5 === 0) light -= 0.2;
        if ((row + Math.abs(dx)) % 6 === 0) light += 0.12;
        p.px(cx + dx, y, rampShade(ramp, light, cx + dx, y, true));
      }
    }
  }
  p.px(cx, eaveY - height, ramp.ink);
}

/* ============================================================================
 *  1. THÁP CUNG (ARCHER) — 5 Distinct 128×128 Architectural Silhouettes
 * ==========================================================================*/

function drawArcherBase128(p: HiResPixelBuffer, rarity: TowerRarityId, f: number): void {
  const floatY = Math.round(Math.sin((f / 4) * Math.PI * 2) * 2);

  if (rarity === 'common') {
    drawPixelShadowEllipse(p, CX, FOOT + 2, 26, 7);
    // Grounded timber log base + palisade fence
    p.isoPrism(CX, FOOT, 22, 8, 12, MATERIAL_RAMPS.wood, { brickRows: 2 });
    for (let fx = -16; fx <= 16; fx += 6) {
      p.bevelRect(CX + fx - 2, FOOT - 22, 4, 16, MATERIAL_RAMPS.wood.base, MATERIAL_RAMPS.wood.h2, MATERIAL_RAMPS.wood.s2, MATERIAL_RAMPS.wood.ink);
      p.px(CX + fx, FOOT - 23, MATERIAL_RAMPS.wood.ink);
    }
    // Diagonal cross-braced stilts
    p.line(CX - 14, FOOT - 40, CX + 14, FOOT - 20, MATERIAL_RAMPS.wood.ink, 5);
    p.line(CX - 14, FOOT - 40, CX + 14, FOOT - 20, MATERIAL_RAMPS.wood.s1, 3);
    p.line(CX + 14, FOOT - 40, CX - 14, FOOT - 20, MATERIAL_RAMPS.wood.ink, 5);
    p.line(CX + 14, FOOT - 40, CX - 14, FOOT - 20, MATERIAL_RAMPS.wood.base, 3);
    // Vertical corner posts
    p.bevelRect(CX - 17, FOOT - 44, 6, 32, MATERIAL_RAMPS.wood.base, MATERIAL_RAMPS.wood.h1, MATERIAL_RAMPS.wood.s2, MATERIAL_RAMPS.wood.ink);
    p.bevelRect(CX + 11, FOOT - 44, 6, 32, MATERIAL_RAMPS.wood.s1, MATERIAL_RAMPS.wood.base, MATERIAL_RAMPS.wood.s2, MATERIAL_RAMPS.wood.ink);
    // Watch platform deck & front wooden rail
    p.isoPrism(CX, FOOT - 38, 24, 9, 8, MATERIAL_RAMPS.wood);
    p.bevelRect(CX - 20, FOOT - 49, 40, 5, MATERIAL_RAMPS.wood.h1, MATERIAL_RAMPS.wood.h2, MATERIAL_RAMPS.wood.s1, MATERIAL_RAMPS.wood.ink);
    // Canopy pillars + thatched straw roof
    p.bevelRect(CX - 19, FOOT - 72, 4, 24, MATERIAL_RAMPS.wood.s1, MATERIAL_RAMPS.wood.h1, MATERIAL_RAMPS.wood.s2, MATERIAL_RAMPS.wood.ink);
    p.bevelRect(CX + 15, FOOT - 72, 4, 24, MATERIAL_RAMPS.wood.s2, MATERIAL_RAMPS.wood.base, MATERIAL_RAMPS.wood.s2, MATERIAL_RAMPS.wood.ink);
    drawThatchedRoof(p, CX, FOOT - 72, 26, 20, MATERIAL_RAMPS.straw);
    return;
  }

  if (rarity === 'uncommon') {
    drawPixelShadowEllipse(p, CX, FOOT + 2, 30, 8);
    // Cobblestone keep base with arched wood door
    p.isoPrism(CX, FOOT, 26, 10, 24, MATERIAL_RAMPS.cobble, { brickRows: 4 });
    drawBrickDoor(p, CX, FOOT, 10, 14, MATERIAL_RAMPS.cobble, MATERIAL_RAMPS.wood);
    // Fortified timber upper chamber
    p.isoPrism(CX, FOOT - 24, 22, 8, 24, MATERIAL_RAMPS.wood);
    p.bevelRect(CX - 21, FOOT - 48, 5, 24, MATERIAL_RAMPS.wood.base, MATERIAL_RAMPS.wood.h1, MATERIAL_RAMPS.wood.s2, MATERIAL_RAMPS.wood.ink);
    p.bevelRect(CX + 16, FOOT - 48, 5, 24, MATERIAL_RAMPS.wood.s1, MATERIAL_RAMPS.wood.base, MATERIAL_RAMPS.wood.s2, MATERIAL_RAMPS.wood.ink);
    // Emerald forest banner
    p.drawBanner(CX - 5, FOOT - 46, 10, 20, MATERIAL_RAMPS.emerald, MATERIAL_RAMPS.gold.h2, f);
    // Battlement deck & merlons
    p.isoPrism(CX, FOOT - 48, 27, 10, 8, MATERIAL_RAMPS.wood);
    drawCrenellations(p, CX, FOOT - 53, [-24, -10, 4, 18], 7, 7, MATERIAL_RAMPS.wood, MATERIAL_RAMPS.wood.h2);
    // Rear fluttering emerald pennant pole
    p.rect(CX - 26, FOOT - 86, 3, 32, MATERIAL_RAMPS.wood.ink);
    p.rect(CX - 25, FOOT - 85, 1, 30, MATERIAL_RAMPS.wood.h1);
    p.drawBanner(CX - 38, FOOT - 85, 11, 10, MATERIAL_RAMPS.emerald, MATERIAL_RAMPS.gold.h2, f + 1);
    return;
  }

  if (rarity === 'rare') {
    drawPixelShadowEllipse(p, CX, FOOT + 3, 33, 9);
    // Heavy cut-stone plinth + steel band
    p.isoPrism(CX, FOOT, 29, 11, 22, MATERIAL_RAMPS.cobble, { brickRows: 3 });
    p.bevelRect(CX - 26, FOOT - 23, 52, 4, MATERIAL_RAMPS.steel.base, MATERIAL_RAMPS.steel.h2, MATERIAL_RAMPS.steel.s2, MATERIAL_RAMPS.steel.ink);
    // Tall stone keep shaft
    p.isoPrism(CX, FOOT - 22, 24, 9, 34, MATERIAL_RAMPS.cobble, { brickRows: 5 });
    p.drawBanner(CX - 14, FOOT - 54, 9, 22, MATERIAL_RAMPS.sapphire, '#EBF9FF', f);
    p.drawBanner(CX + 5, FOOT - 54, 9, 22, MATERIAL_RAMPS.sapphire, '#EBF9FF', f + 2);
    // Glowing cyan lanterns on steel arms
    drawLanternBracket(p, CX - 24, FOOT - 45, -1, MATERIAL_RAMPS.cyanGlow, f);
    drawLanternBracket(p, CX + 24, FOOT - 45, 1, MATERIAL_RAMPS.cyanGlow, f + 1);
    // Steel-trimmed parapet & merlons
    p.isoPrism(CX, FOOT - 56, 30, 11, 9, MATERIAL_RAMPS.cobble);
    drawCrenellations(p, CX, FOOT - 62, [-27, -12, 5, 19], 8, 8, MATERIAL_RAMPS.steel, MATERIAL_RAMPS.steel.h2);
    // Rear steel roof pillars supporting slate-blue shingled canopy
    p.bevelRect(CX - 18, FOOT - 86, 4, 24, MATERIAL_RAMPS.steel.base, MATERIAL_RAMPS.steel.h2, MATERIAL_RAMPS.steel.s2, MATERIAL_RAMPS.steel.ink);
    p.bevelRect(CX + 14, FOOT - 86, 4, 24, MATERIAL_RAMPS.steel.s1, MATERIAL_RAMPS.steel.h1, MATERIAL_RAMPS.steel.s2, MATERIAL_RAMPS.steel.ink);
    drawThatchedRoof(p, CX, FOOT - 85, 24, 20, MATERIAL_RAMPS.slate);
    p.drawCrystal(CX, FOOT - 107, 3, 5, MATERIAL_RAMPS.cyanGlow, true);
    return;
  }

  if (rarity === 'epic') {
    drawPixelShadowEllipse(p, CX, FOOT + 3, 37, 10);
    // White marble + dark obsidian plinth
    p.isoPrism(CX, FOOT, 33, 12, 24, MATERIAL_RAMPS.marble, { brickRows: 3 });
    drawBrickDoor(p, CX, FOOT, 12, 16, MATERIAL_RAMPS.obsidian, MATERIAL_RAMPS.obsidian, MATERIAL_RAMPS.amethyst.h1);
    p.bevelRect(CX - 30, FOOT - 25, 60, 4, MATERIAL_RAMPS.gold.base, MATERIAL_RAMPS.gold.h2, MATERIAL_RAMPS.gold.s2, MATERIAL_RAMPS.gold.ink);
    // Tall marble spire with flanking dark obsidian pilasters
    p.isoPrism(CX, FOOT - 24, 27, 10, 40, MATERIAL_RAMPS.marble, { brickRows: 5 });
    p.bevelRect(CX - 26, FOOT - 62, 6, 38, MATERIAL_RAMPS.obsidian.base, MATERIAL_RAMPS.obsidian.h1, MATERIAL_RAMPS.obsidian.s2, MATERIAL_RAMPS.obsidian.ink);
    p.bevelRect(CX + 20, FOOT - 62, 6, 38, MATERIAL_RAMPS.obsidian.s1, MATERIAL_RAMPS.obsidian.base, MATERIAL_RAMPS.obsidian.s2, MATERIAL_RAMPS.obsidian.ink);
    p.bevelRect(CX - 25, FOOT - 44, 50, 4, MATERIAL_RAMPS.gold.base, MATERIAL_RAMPS.gold.h2, MATERIAL_RAMPS.gold.s2, MATERIAL_RAMPS.gold.ink);
    p.drawBanner(CX - 15, FOOT - 62, 10, 25, MATERIAL_RAMPS.amethyst, MATERIAL_RAMPS.gold.h2, f);
    p.drawBanner(CX + 5, FOOT - 62, 10, 25, MATERIAL_RAMPS.amethyst, MATERIAL_RAMPS.gold.h2, f + 2);
    // Flared gilded & marble battlement deck
    p.isoPrism(CX, FOOT - 64, 33, 12, 10, MATERIAL_RAMPS.marble);
    p.bevelRect(CX - 31, FOOT - 66, 62, 4, MATERIAL_RAMPS.gold.base, MATERIAL_RAMPS.gold.h2, MATERIAL_RAMPS.gold.s2, MATERIAL_RAMPS.gold.ink);
    // Rear dark-iron & amethyst crystal crown arch (BEHIND defender!)
    p.isoPrism(CX, FOOT - 78, 16, 6, 18, MATERIAL_RAMPS.obsidian);
    p.drawCrystal(CX, FOOT - 102 + Math.round(floatY * 0.5), 5, 8, MATERIAL_RAMPS.amethyst, true);
    drawCrenellations(p, CX, FOOT - 71, [-31, -18, 11, 24], 8, 9, MATERIAL_RAMPS.marble, MATERIAL_RAMPS.gold.h1);
    // Orbiting amethyst crystals
    p.drawCrystal(CX - 34, FOOT - 52 + floatY, 4, 7, MATERIAL_RAMPS.amethyst, true);
    p.drawCrystal(CX + 34, FOOT - 52 - floatY, 4, 7, MATERIAL_RAMPS.amethyst, true);
    return;
  }

  // LEGENDARY: Celestial Gold & Ivory Sun-Falcon Citadel
  drawPixelShadowEllipse(p, CX, FOOT + 3, 41, 11);
  p.isoPrism(CX, FOOT, 36, 13, 25, MATERIAL_RAMPS.marble, { brickRows: 3 });
  p.bevelRect(CX - 33, FOOT - 24, 6, 22, MATERIAL_RAMPS.gold.base, MATERIAL_RAMPS.gold.h2, MATERIAL_RAMPS.gold.s2, MATERIAL_RAMPS.gold.ink);
  p.bevelRect(CX + 27, FOOT - 24, 6, 22, MATERIAL_RAMPS.gold.s1, MATERIAL_RAMPS.gold.h1, MATERIAL_RAMPS.gold.s2, MATERIAL_RAMPS.gold.ink);
  p.bevelRect(CX - 33, FOOT - 26, 66, 4, MATERIAL_RAMPS.gold.base, MATERIAL_RAMPS.gold.h2, MATERIAL_RAMPS.gold.s2, MATERIAL_RAMPS.gold.ink);
  drawBrickDoor(p, CX, FOOT, 14, 17, MATERIAL_RAMPS.gold, MATERIAL_RAMPS.sapphire, MATERIAL_RAMPS.cyanGlow.h1);
  // Towering ivory citadel shaft
  p.isoPrism(CX, FOOT - 25, 29, 11, 43, MATERIAL_RAMPS.marble, { brickRows: 6 });
  p.bevelRect(CX - 28, FOOT - 66, 6, 41, MATERIAL_RAMPS.gold.base, MATERIAL_RAMPS.gold.h2, MATERIAL_RAMPS.gold.s2, MATERIAL_RAMPS.gold.ink);
  p.bevelRect(CX + 22, FOOT - 66, 6, 41, MATERIAL_RAMPS.gold.s1, MATERIAL_RAMPS.gold.h1, MATERIAL_RAMPS.gold.s2, MATERIAL_RAMPS.gold.ink);
  p.bevelRect(CX - 28, FOOT - 47, 56, 4, MATERIAL_RAMPS.gold.base, MATERIAL_RAMPS.gold.h2, MATERIAL_RAMPS.gold.s2, MATERIAL_RAMPS.gold.ink);
  // Twin crimson-gold falcon banners
  p.drawBanner(CX - 16, FOOT - 66, 11, 26, MATERIAL_RAMPS.crimson, MATERIAL_RAMPS.gold.h2, f);
  p.drawBanner(CX + 5, FOOT - 66, 11, 26, MATERIAL_RAMPS.crimson, MATERIAL_RAMPS.gold.h2, f + 2);
  // Grand golden battlement deck
  p.isoPrism(CX, FOOT - 68, 35, 13, 10, MATERIAL_RAMPS.gold);
  // Rear celestial golden spire + floating halo & winged crest
  p.isoPrism(CX, FOOT - 82, 16, 6, 16, MATERIAL_RAMPS.gold);
  p.drawCrystal(CX, FOOT - 103 + Math.round(floatY * 0.5), 5, 8, MATERIAL_RAMPS.cyanGlow, true);
  // Celestial pixel halo arc
  for (let dx = -16; dx <= 16; dx++) {
    const hy = FOOT - 110 + Math.round((dx * dx) / 72);
    p.px(CX + dx, hy - 1, MATERIAL_RAMPS.gold.ink);
    p.px(CX + dx, hy + 1, MATERIAL_RAMPS.gold.ink);
    p.px(CX + dx, hy, Math.abs(dx) < 6 ? '#FFFFFF' : MATERIAL_RAMPS.gold.h1);
  }
  p.bevelRect(CX - 24, FOOT - 104, 7, 4, MATERIAL_RAMPS.gold.h1, '#FFFFFF', MATERIAL_RAMPS.gold.s1, MATERIAL_RAMPS.gold.ink);
  p.bevelRect(CX + 17, FOOT - 104, 7, 4, MATERIAL_RAMPS.gold.h1, '#FFFFFF', MATERIAL_RAMPS.gold.s1, MATERIAL_RAMPS.gold.ink);
  drawCrenellations(p, CX, FOOT - 75, [-33, -20, 12, 25], 8, 9, MATERIAL_RAMPS.marble, MATERIAL_RAMPS.gold.h2);
  // Flanking cyan & amber sun-crystals
  p.drawCrystal(CX - 37, FOOT - 55 + floatY, 4, 8, MATERIAL_RAMPS.cyanGlow, true);
  p.drawCrystal(CX + 37, FOOT - 55 - floatY, 4, 8, MATERIAL_RAMPS.gold, true);
  drawPixelSparkle(p, CX - 20 + (f % 2) * 3, FOOT - 108, 2, MATERIAL_RAMPS.cyanGlow.h1);
  drawPixelSparkle(p, CX + 22 - (f % 2) * 3, FOOT - 106, 2, MATERIAL_RAMPS.gold.h2);
}

function drawPixelBowman(
  p: HiResPixelBuffer,
  cx: number,
  footY: number,
  hoodRamp: PixelRamp,
  armorRamp: PixelRamp,
  bowRamp: PixelRamp,
  drawPull: number,
  isRelease: boolean,
  hasGoldCrown = false,
): void {
  const pull = Math.round(drawPull * 4);
  // Boots & legs
  p.rect(cx - 5, footY - 5, 4, 5, MATERIAL_RAMPS.wood.s1);
  p.rect(cx + 1, footY - 5, 4, 5, MATERIAL_RAMPS.wood.s2);
  // Armored torso / tunic
  p.bevelRect(cx - 6, footY - 14, 12, 9, armorRamp.base, armorRamp.h1, armorRamp.s2, armorRamp.ink);
  p.rect(cx - 6, footY - 9, 12, 2, MATERIAL_RAMPS.gold.base); // belt
  // Quiver peeking behind left shoulder
  p.rect(cx - 8, footY - 17, 3, 7, MATERIAL_RAMPS.wood.ink);
  p.rect(cx - 7, footY - 16, 2, 5, MATERIAL_RAMPS.wood.h1);
  p.px(cx - 7, footY - 18, MATERIAL_RAMPS.crimson.h1);
  // Expressive head + pixel eyes
  p.bevelRect(cx - 5, footY - 22, 10, 8, MATERIAL_RAMPS.skin.base, MATERIAL_RAMPS.skin.h1, MATERIAL_RAMPS.skin.s1, MATERIAL_RAMPS.skin.ink);
  p.px(cx - 2, footY - 18, PIXEL_INK);
  p.px(cx + 2, footY - 18, PIXEL_INK);
  p.px(cx - 2, footY - 19, '#FFFFFF');
  p.px(cx + 2, footY - 19, '#FFFFFF');
  // Hood / Helmet + crest
  p.bevelRect(cx - 6, footY - 26, 12, 6, hoodRamp.base, hoodRamp.h2, hoodRamp.s2, hoodRamp.ink);
  if (hasGoldCrown) {
    p.rect(cx - 4, footY - 24, 8, 2, MATERIAL_RAMPS.gold.h2);
    p.rect(cx - 2, footY - 29, 5, 3, MATERIAL_RAMPS.crimson.h1);
  }
  // Bow & drawn drawstring + arrow pointing right
  const bowX = cx + 8;
  const bowMidY = footY - 12;
  p.line(bowX - 2, bowMidY - 9, bowX + 3, bowMidY, bowRamp.ink, 3);
  p.line(bowX + 3, bowMidY, bowX - 2, bowMidY + 9, bowRamp.ink, 3);
  p.line(bowX - 2, bowMidY - 8, bowX + 2, bowMidY, bowRamp.h1, 2);
  p.line(bowX + 2, bowMidY, bowX - 2, bowMidY + 8, bowRamp.base, 2);
  // String
  p.line(bowX - 2, bowMidY - 8, bowX - 2 - pull, bowMidY, '#F5F0E1', 1);
  p.line(bowX - 2 - pull, bowMidY, bowX - 2, bowMidY + 8, '#F5F0E1', 1);
  // Arrow / energy bolt
  if (!isRelease) {
    p.line(bowX - 2 - pull, bowMidY, bowX + 8 - pull, bowMidY, hasGoldCrown ? MATERIAL_RAMPS.cyanGlow.h1 : '#FFF8D6', 1);
    p.px(bowX + 9 - pull, bowMidY, hasGoldCrown ? '#FFFFFF' : MATERIAL_RAMPS.gold.h2);
  } else {
    drawPixelSparkle(p, bowX + 8, bowMidY, 3, hasGoldCrown ? MATERIAL_RAMPS.cyanGlow.h1 : MATERIAL_RAMPS.gold.h2);
  }
}

function drawArcherChar128(
  p: HiResPixelBuffer,
  rarity: TowerRarityId,
  state: SpriteAnimState,
  frameIdx: number,
): void {
  const isAtk = state === 'attack';
  const f = ((Math.round(frameIdx) % 15) + 15) % 15;
  const drawPull = isAtk ? (f < 8 ? f / 7 : f === 8 || f === 9 ? 1 : Math.max(0, 1 - (f - 9) * 0.25)) : 0.15 + Math.sin((f / 15) * Math.PI * 2) * 0.1;
  const isRelease = isAtk && f >= 9 && f <= 11;
  const bob = isAtk ? (isRelease ? -1 : 0) : Math.round(Math.sin((f / 15) * Math.PI * 2));

  if (rarity === 'common') {
    drawPixelBowman(p, CX, FOOT - 45 + bob, MATERIAL_RAMPS.foliage, MATERIAL_RAMPS.wood, MATERIAL_RAMPS.wood, drawPull, isRelease, false);
    return;
  }
  if (rarity === 'uncommon') {
    drawPixelBowman(p, CX - 9, FOOT - 52 + bob, MATERIAL_RAMPS.emerald, MATERIAL_RAMPS.wood, MATERIAL_RAMPS.gold, drawPull, isRelease, false);
    drawPixelBowman(p, CX + 9, FOOT - 52 - bob, MATERIAL_RAMPS.emerald, MATERIAL_RAMPS.wood, MATERIAL_RAMPS.gold, drawPull * 0.9, isRelease, false);
    return;
  }
  if (rarity === 'rare') {
    drawPixelBowman(p, CX - 10, FOOT - 60 + bob, MATERIAL_RAMPS.sapphire, MATERIAL_RAMPS.steel, MATERIAL_RAMPS.steel, drawPull, isRelease, false);
    // Mounted steel repeater crossbow beside archer
    const recoil = isRelease ? -2 : 0;
    p.bevelRect(CX + 2 + recoil, FOOT - 72, 18, 7, MATERIAL_RAMPS.steel.base, MATERIAL_RAMPS.steel.h2, MATERIAL_RAMPS.steel.s2, MATERIAL_RAMPS.steel.ink);
    p.line(CX + 12 + recoil, FOOT - 78, CX + 20 + recoil, FOOT - 61, MATERIAL_RAMPS.steel.h2, 2);
    if (isRelease) drawPixelSparkle(p, CX + 24, FOOT - 69, 3, MATERIAL_RAMPS.cyanGlow.h1);
    return;
  }
  if (rarity === 'epic') {
    drawPixelBowman(p, CX - 11, FOOT - 68 + bob, MATERIAL_RAMPS.amethyst, MATERIAL_RAMPS.obsidian, MATERIAL_RAMPS.gold, drawPull, isRelease, true);
    const recoil = isRelease ? -2 : 0;
    p.bevelRect(CX + 1 + recoil, FOOT - 80, 21, 8, MATERIAL_RAMPS.obsidian.base, MATERIAL_RAMPS.gold.h1, MATERIAL_RAMPS.obsidian.s2, MATERIAL_RAMPS.obsidian.ink);
    p.line(CX + 14 + recoil, FOOT - 87, CX + 22 + recoil, FOOT - 67, MATERIAL_RAMPS.amethyst.h1, 2);
    p.drawCrystal(CX + 21 + recoil, FOOT - 76, 3, 4, MATERIAL_RAMPS.amethyst, isRelease);
    return;
  }

  // Legendary Sun-Falcon Master Archer + Blazing Golden Ballista
  drawPixelBowman(p, CX - 12, FOOT - 72 + bob, MATERIAL_RAMPS.crimson, MATERIAL_RAMPS.gold, MATERIAL_RAMPS.gold, drawPull, isRelease, true);
  const recoil = isRelease ? -3 : 0;
  p.bevelRect(CX + 1 + recoil, FOOT - 85, 24, 8, MATERIAL_RAMPS.gold.base, MATERIAL_RAMPS.gold.h2, MATERIAL_RAMPS.gold.s2, MATERIAL_RAMPS.gold.ink);
  p.line(CX + 15 + recoil, FOOT - 93, CX + 24 + recoil, FOOT - 71, MATERIAL_RAMPS.gold.h2, 3);
  p.line(CX + 15 + recoil, FOOT - 93, CX + 24 + recoil, FOOT - 71, MATERIAL_RAMPS.cyanGlow.h1, 1);
  p.rect(CX + 10 + recoil, FOOT - 83, 16, 3, MATERIAL_RAMPS.cyanGlow.h1);
  if (isRelease) drawPixelSparkle(p, CX + 28, FOOT - 82, 4, MATERIAL_RAMPS.cyanGlow.h2);
}

/* ============================================================================
 *  2. THÁP PHÁO (CANNON) — 5 Distinct 128×128 Siege Fortresses
 * ==========================================================================*/

function drawCannonBase128(p: HiResPixelBuffer, rarity: TowerRarityId, f: number): void {
  const floatY = Math.round(Math.sin((f / 4) * Math.PI * 2) * 2);

  if (rarity === 'common') {
    drawPixelShadowEllipse(p, CX, FOOT + 2, 28, 8);
    p.isoPrism(CX, FOOT, 25, 9, 26, MATERIAL_RAMPS.wood, { brickRows: 3 });
    p.bevelRect(CX - 23, FOOT - 26, 46, 5, MATERIAL_RAMPS.steel.s1, MATERIAL_RAMPS.steel.h1, MATERIAL_RAMPS.steel.s2, MATERIAL_RAMPS.steel.ink);
    p.isoPrism(CX, FOOT - 26, 27, 10, 12, MATERIAL_RAMPS.wood);
    // Stacked sandbags around front parapet
    for (const sx of [-18, -6, 6, 18]) {
      p.ellipse(CX + sx, FOOT - 38, 7, 4, MATERIAL_RAMPS.straw.base, MATERIAL_RAMPS.straw.ink);
      p.rect(CX + sx - 4, FOOT - 40, 6, 2, MATERIAL_RAMPS.straw.h2);
    }
    return;
  }

  if (rarity === 'uncommon') {
    drawPixelShadowEllipse(p, CX, FOOT + 2, 31, 9);
    p.isoPrism(CX, FOOT, 28, 10, 32, MATERIAL_RAMPS.cobble, { brickRows: 5 });
    drawBrickDoor(p, CX, FOOT, 12, 15, MATERIAL_RAMPS.steel, MATERIAL_RAMPS.bronze);
    // Emerald powder keg beside tower base
    p.bevelRect(CX - 30, FOOT - 15, 10, 14, MATERIAL_RAMPS.emerald.base, MATERIAL_RAMPS.emerald.h1, MATERIAL_RAMPS.emerald.s2, MATERIAL_RAMPS.emerald.ink);
    p.rect(CX - 30, FOOT - 10, 10, 2, MATERIAL_RAMPS.gold.h1);
    p.isoPrism(CX, FOOT - 32, 30, 11, 10, MATERIAL_RAMPS.cobble);
    drawCrenellations(p, CX, FOOT - 39, [-26, -11, 4, 19], 8, 8, MATERIAL_RAMPS.bronze, MATERIAL_RAMPS.gold.h1);
    p.drawBanner(CX - 6, FOOT - 32, 12, 18, MATERIAL_RAMPS.emerald, MATERIAL_RAMPS.gold.h2, f);
    return;
  }

  if (rarity === 'rare') {
    drawPixelShadowEllipse(p, CX, FOOT + 3, 35, 10);
    p.isoPrism(CX, FOOT, 31, 12, 38, MATERIAL_RAMPS.steel, { brickRows: 4 });
    // Cyan steam boiler vents
    p.bevelRect(CX - 34, FOOT - 34, 8, 28, MATERIAL_RAMPS.slate.base, MATERIAL_RAMPS.cyanGlow.h1, MATERIAL_RAMPS.slate.s2, MATERIAL_RAMPS.slate.ink);
    p.bevelRect(CX + 26, FOOT - 34, 8, 28, MATERIAL_RAMPS.slate.s1, MATERIAL_RAMPS.cyanGlow.base, MATERIAL_RAMPS.slate.s2, MATERIAL_RAMPS.slate.ink);
    p.rect(CX - 32, FOOT - 40 - (f % 2) * 2, 4, 4, '#E0FAFF'); // steam puff
    p.isoPrism(CX, FOOT - 38, 33, 12, 11, MATERIAL_RAMPS.steel);
    p.drawBanner(CX - 14, FOOT - 38, 10, 20, MATERIAL_RAMPS.sapphire, MATERIAL_RAMPS.cyanGlow.h2, f);
    p.drawBanner(CX + 4, FOOT - 38, 10, 20, MATERIAL_RAMPS.sapphire, MATERIAL_RAMPS.cyanGlow.h2, f + 1);
    drawCrenellations(p, CX, FOOT - 46, [-30, -14, 6, 22], 9, 9, MATERIAL_RAMPS.steel, MATERIAL_RAMPS.cyanGlow.h1);
    return;
  }

  if (rarity === 'epic') {
    drawPixelShadowEllipse(p, CX, FOOT + 3, 38, 11);
    p.isoPrism(CX, FOOT, 34, 13, 42, MATERIAL_RAMPS.obsidian, { brickRows: 5 });
    // Glowing violet magma furnace grille
    p.bevelRect(CX - 10, FOOT - 24, 20, 18, MATERIAL_RAMPS.amethyst.base, MATERIAL_RAMPS.amethyst.h2, MATERIAL_RAMPS.amethyst.s2, MATERIAL_RAMPS.obsidian.ink);
    for (let gx = CX - 6; gx <= CX + 6; gx += 4) p.line(gx, FOOT - 23, gx, FOOT - 7, PIXEL_INK);
    p.bevelRect(CX - 32, FOOT - 43, 64, 5, MATERIAL_RAMPS.gold.base, MATERIAL_RAMPS.gold.h2, MATERIAL_RAMPS.gold.s2, MATERIAL_RAMPS.gold.ink);
    p.isoPrism(CX, FOOT - 43, 35, 13, 11, MATERIAL_RAMPS.obsidian);
    drawTorchBrazier(p, CX - 34, FOOT - 46, f, true);
    drawTorchBrazier(p, CX + 34, FOOT - 46, f + 1, true);
    p.drawCrystal(CX, FOOT - 62 + floatY, 4, 6, MATERIAL_RAMPS.amethyst, true);
    drawCrenellations(p, CX, FOOT - 51, [-32, -16, 7, 23], 9, 9, MATERIAL_RAMPS.obsidian, MATERIAL_RAMPS.amethyst.h1);
    return;
  }

  // LEGENDARY: Solar Dragon-Forge Citadel
  drawPixelShadowEllipse(p, CX, FOOT + 3, 42, 12);
  p.isoPrism(CX, FOOT, 37, 14, 46, MATERIAL_RAMPS.marble, { brickRows: 5 });
  p.bevelRect(CX - 35, FOOT - 46, 70, 5, MATERIAL_RAMPS.gold.base, MATERIAL_RAMPS.gold.h2, MATERIAL_RAMPS.gold.s2, MATERIAL_RAMPS.gold.ink);
  p.bevelRect(CX - 32, FOOT - 44, 6, 40, MATERIAL_RAMPS.gold.base, MATERIAL_RAMPS.gold.h2, MATERIAL_RAMPS.gold.s2, MATERIAL_RAMPS.gold.ink);
  p.bevelRect(CX + 26, FOOT - 44, 6, 40, MATERIAL_RAMPS.gold.s1, MATERIAL_RAMPS.gold.h1, MATERIAL_RAMPS.gold.s2, MATERIAL_RAMPS.gold.ink);
  p.drawBanner(CX - 16, FOOT - 44, 11, 24, MATERIAL_RAMPS.crimson, MATERIAL_RAMPS.gold.h2, f);
  p.drawBanner(CX + 5, FOOT - 44, 11, 24, MATERIAL_RAMPS.crimson, MATERIAL_RAMPS.gold.h2, f + 2);
  p.isoPrism(CX, FOOT - 46, 38, 14, 12, MATERIAL_RAMPS.gold);
  drawTorchBrazier(p, CX - 36, FOOT - 50, f, false);
  drawTorchBrazier(p, CX + 36, FOOT - 50, f + 2, false);
  drawCrenellations(p, CX, FOOT - 55, [-35, -18, 9, 26], 9, 10, MATERIAL_RAMPS.gold, '#FFF8CC');
}

function drawCannonChar128(
  p: HiResPixelBuffer,
  rarity: TowerRarityId,
  state: SpriteAnimState,
  frameIdx: number,
): void {
  const isAtk = state === 'attack';
  const f = ((Math.round(frameIdx) % 15) + 15) % 15;
  const isBlast = isAtk && f >= 8 && f <= 11;
  const recoil = isAtk ? (f >= 7 && f <= 11 ? 5 : f >= 12 ? 2 : 0) : 0;
  const bob = isAtk ? 0 : Math.round(Math.sin((f / 15) * Math.PI * 2));

  const deckY =
    rarity === 'common'
      ? FOOT - 38
      : rarity === 'uncommon'
        ? FOOT - 44
        : rarity === 'rare'
          ? FOOT - 50
          : rarity === 'epic'
            ? FOOT - 56
            : FOOT - 60;

  // Gunner standing left of cannon
  const gx = CX - 13;
  p.bevelRect(gx - 5, deckY - 14 + bob, 10, 10, MATERIAL_RAMPS.crimson.base, MATERIAL_RAMPS.crimson.h1, MATERIAL_RAMPS.crimson.s2, MATERIAL_RAMPS.crimson.ink);
  p.bevelRect(gx - 4, deckY - 22 + bob, 8, 8, MATERIAL_RAMPS.skin.base, MATERIAL_RAMPS.skin.h1, MATERIAL_RAMPS.skin.s1, MATERIAL_RAMPS.skin.ink);
  p.bevelRect(gx - 5, deckY - 26 + bob, 10, 5, MATERIAL_RAMPS.steel.base, MATERIAL_RAMPS.steel.h2, MATERIAL_RAMPS.steel.s2, MATERIAL_RAMPS.steel.ink);
  p.rect(gx - 3, deckY - 23 + bob, 7, 2, MATERIAL_RAMPS.gold.h1); // goggles

  // Cannon carriage & barrel pointing right
  const bx = CX + 4 - recoil;
  const by = deckY - 10;
  const barrelRamp =
    rarity === 'legendary'
      ? MATERIAL_RAMPS.gold
      : rarity === 'epic'
        ? MATERIAL_RAMPS.obsidian
        : rarity === 'rare'
          ? MATERIAL_RAMPS.steel
          : rarity === 'uncommon'
            ? MATERIAL_RAMPS.bronze
            : MATERIAL_RAMPS.steel;

  const bLen = rarity === 'legendary' ? 28 : rarity === 'epic' ? 26 : 22;
  const bThick = rarity === 'legendary' ? 14 : 12;
  p.poly(
    [
      [bx - 4, by - Math.floor(bThick / 2)],
      [bx + bLen, by - Math.floor(bThick / 2) - 2],
      [bx + bLen, by + Math.floor(bThick / 2) + 1],
      [bx - 4, by + Math.floor(bThick / 2)],
    ],
    (x, y) => {
      const ny = (y - by) / Math.max(1, bThick / 2);
      return rampShade(barrelRamp, 0.68 - ny * 0.42, x, y, true);
    },
    barrelRamp.ink,
  );
  // Muzzle lip
  p.bevelRect(bx + bLen - 3, by - Math.floor(bThick / 2) - 3, 5, bThick + 5, MATERIAL_RAMPS.gold.base, MATERIAL_RAMPS.gold.h2, MATERIAL_RAMPS.gold.s2, MATERIAL_RAMPS.gold.ink);
  // Heavy iron wheel
  p.circle(bx + 2, deckY - 4, 6, MATERIAL_RAMPS.wood.base, MATERIAL_RAMPS.wood.ink);
  p.circle(bx + 2, deckY - 4, 2, MATERIAL_RAMPS.gold.h1, MATERIAL_RAMPS.gold.ink);

  if (isBlast) {
    const fx = bx + bLen + 6;
    p.circle(fx, by, 7, '#FF7A24', MATERIAL_RAMPS.crimson.ink);
    p.circle(fx + 1, by, 4, '#FFE55C');
    drawPixelSparkle(p, fx + 5, by - 3, 3, '#FFFFFF');
  }
}

/* ============================================================================
 *  3. THÁP PHÉP (MAGE) — 5 Distinct 128×128 Arcane Sanctuaries
 * ==========================================================================*/

function drawMageBase128(p: HiResPixelBuffer, rarity: TowerRarityId, f: number): void {
  const floatY = Math.round(Math.sin((f / 4) * Math.PI * 2) * 2);

  if (rarity === 'common') {
    drawPixelShadowEllipse(p, CX, FOOT + 2, 26, 7);
    p.isoPrism(CX, FOOT, 22, 8, 36, MATERIAL_RAMPS.cobble, { brickRows: 5, taperTop: 0.88 });
    // Glowing amber focus stone
    p.drawCrystal(CX, FOOT - 46 + floatY, 5, 7, MATERIAL_RAMPS.gold, true);
    p.isoPrism(CX, FOOT - 36, 22, 8, 7, MATERIAL_RAMPS.wood);
    return;
  }

  if (rarity === 'uncommon') {
    drawPixelShadowEllipse(p, CX, FOOT + 2, 30, 8);
    p.isoPrism(CX, FOOT, 26, 10, 44, MATERIAL_RAMPS.cobble, { brickRows: 6, taperTop: 0.88 });
    // Emerald ivy vines climbing tower
    p.line(CX - 16, FOOT - 6, CX + 10, FOOT - 40, MATERIAL_RAMPS.foliage.base, 3);
    p.circle(CX - 10, FOOT - 18, 4, MATERIAL_RAMPS.emerald.h1, MATERIAL_RAMPS.emerald.ink);
    p.circle(CX + 8, FOOT - 34, 4, MATERIAL_RAMPS.emerald.h1, MATERIAL_RAMPS.emerald.ink);
    p.isoPrism(CX, FOOT - 44, 25, 9, 8, MATERIAL_RAMPS.emerald);
    p.drawCrystal(CX, FOOT - 62 + floatY, 6, 8, MATERIAL_RAMPS.emerald, true);
    return;
  }

  if (rarity === 'rare') {
    drawPixelShadowEllipse(p, CX, FOOT + 3, 34, 9);
    p.isoPrism(CX, FOOT, 28, 11, 50, MATERIAL_RAMPS.slate, { brickRows: 6, taperTop: 0.86 });
    p.drawBanner(CX - 6, FOOT - 46, 12, 22, MATERIAL_RAMPS.sapphire, MATERIAL_RAMPS.cyanGlow.h2, f);
    p.isoPrism(CX, FOOT - 50, 29, 11, 9, MATERIAL_RAMPS.steel);
    // Rotating astrolabe rune ring
    p.ellipse(CX, FOOT - 72 + floatY, 16, 6, MATERIAL_RAMPS.gold.h1, MATERIAL_RAMPS.gold.ink);
    p.drawCrystal(CX, FOOT - 73 + floatY, 6, 9, MATERIAL_RAMPS.cyanGlow, true);
    return;
  }

  if (rarity === 'epic') {
    drawPixelShadowEllipse(p, CX, FOOT + 3, 37, 10);
    p.isoPrism(CX, FOOT, 31, 12, 56, MATERIAL_RAMPS.obsidian, { brickRows: 6, taperTop: 0.85 });
    p.drawBanner(CX - 15, FOOT - 52, 10, 24, MATERIAL_RAMPS.amethyst, '#FCE3FF', f);
    p.drawBanner(CX + 5, FOOT - 52, 10, 24, MATERIAL_RAMPS.amethyst, '#FCE3FF', f + 2);
    p.isoPrism(CX, FOOT - 56, 32, 12, 9, MATERIAL_RAMPS.obsidian);
    // Levitating amethyst runestones flanking top
    p.drawCrystal(CX - 28, FOOT - 68 + floatY, 4, 7, MATERIAL_RAMPS.amethyst, true);
    p.drawCrystal(CX + 28, FOOT - 68 - floatY, 4, 7, MATERIAL_RAMPS.amethyst, true);
    p.shadedSphere(CX, FOOT - 79 + floatY, 9, MATERIAL_RAMPS.amethyst, true);
    drawPixelSparkle(p, CX, FOOT - 79 + floatY, 4, '#FFFFFF');
    return;
  }

  // LEGENDARY: Celestial Crown Sanctuary
  drawPixelShadowEllipse(p, CX, FOOT + 3, 41, 11);
  p.isoPrism(CX, FOOT, 34, 13, 62, MATERIAL_RAMPS.marble, { brickRows: 6, taperTop: 0.88 });
  p.bevelRect(CX - 30, FOOT - 60, 6, 56, MATERIAL_RAMPS.gold.base, MATERIAL_RAMPS.gold.h2, MATERIAL_RAMPS.gold.s2, MATERIAL_RAMPS.gold.ink);
  p.bevelRect(CX + 24, FOOT - 60, 6, 56, MATERIAL_RAMPS.gold.s1, MATERIAL_RAMPS.gold.h1, MATERIAL_RAMPS.gold.s2, MATERIAL_RAMPS.gold.ink);
  p.drawBanner(CX - 15, FOOT - 58, 10, 25, MATERIAL_RAMPS.crimson, MATERIAL_RAMPS.gold.h2, f);
  p.drawBanner(CX + 5, FOOT - 58, 10, 25, MATERIAL_RAMPS.crimson, MATERIAL_RAMPS.gold.h2, f + 2);
  p.isoPrism(CX, FOOT - 62, 35, 13, 10, MATERIAL_RAMPS.gold);
  // Twin celestial halo rings & prismatic star core
  p.ellipse(CX, FOOT - 90 + floatY, 20, 7, MATERIAL_RAMPS.gold.h2, MATERIAL_RAMPS.gold.ink);
  p.shadedSphere(CX, FOOT - 90 + floatY, 10, MATERIAL_RAMPS.cyanGlow, true);
  p.drawCrystal(CX - 32, FOOT - 72 + floatY, 4, 7, MATERIAL_RAMPS.cyanGlow, true);
  p.drawCrystal(CX + 32, FOOT - 72 - floatY, 4, 7, MATERIAL_RAMPS.gold, true);
  drawPixelSparkle(p, CX, FOOT - 90 + floatY, 5, '#FFFFFF');
}

function drawMageChar128(
  p: HiResPixelBuffer,
  rarity: TowerRarityId,
  state: SpriteAnimState,
  frameIdx: number,
): void {
  const isAtk = state === 'attack';
  const f = ((Math.round(frameIdx) % 15) + 15) % 15;
  const isCast = isAtk && f >= 7 && f <= 12;
  const staffLift = isAtk ? (f >= 5 && f <= 11 ? -4 : 0) : Math.round(Math.sin((f / 15) * Math.PI * 2));
  const robeRamp =
    rarity === 'legendary'
      ? MATERIAL_RAMPS.crimson
      : rarity === 'epic'
        ? MATERIAL_RAMPS.amethyst
        : rarity === 'rare'
          ? MATERIAL_RAMPS.sapphire
          : rarity === 'uncommon'
            ? MATERIAL_RAMPS.emerald
            : MATERIAL_RAMPS.slate;

  const deckY =
    rarity === 'common'
      ? FOOT - 43
      : rarity === 'uncommon'
        ? FOOT - 52
        : rarity === 'rare'
          ? FOOT - 59
          : rarity === 'epic'
            ? FOOT - 65
            : FOOT - 72;

  const mx = CX - 8;
  // Robe & cloak
  p.poly(
    [
      [mx - 7, deckY],
      [mx + 7, deckY],
      [mx + 5, deckY - 14],
      [mx - 5, deckY - 14],
    ],
    (x, y) => rampShade(robeRamp, 0.58 - (x - mx) * 0.04, x, y, true),
    robeRamp.ink,
  );
  // Face + eyes
  p.bevelRect(mx - 4, deckY - 22, 8, 8, MATERIAL_RAMPS.skin.base, MATERIAL_RAMPS.skin.h1, MATERIAL_RAMPS.skin.s1, MATERIAL_RAMPS.skin.ink);
  p.px(mx - 1, deckY - 18, PIXEL_INK);
  p.px(mx + 2, deckY - 18, PIXEL_INK);
  // Pointed wizard hat / hood
  p.poly(
    [
      [mx - 7, deckY - 21],
      [mx + 7, deckY - 21],
      [mx, deckY - 32],
    ],
    (x, y) => rampShade(robeRamp, 0.65 - (x - mx) * 0.05, x, y, true),
    robeRamp.ink,
  );
  p.rect(mx - 6, deckY - 23, 12, 2, MATERIAL_RAMPS.gold.h1);

  // Arcane Staff raised right
  const sx = mx + 11;
  const sy = deckY - 18 + staffLift;
  p.line(sx, deckY - 1, sx, sy, MATERIAL_RAMPS.gold.ink, 4);
  p.line(sx, deckY - 1, sx, sy, MATERIAL_RAMPS.gold.base, 2);
  p.drawCrystal(sx, sy - 4, 4, 6, rarity === 'epic' ? MATERIAL_RAMPS.amethyst : MATERIAL_RAMPS.cyanGlow, isCast);
  if (isCast) {
    drawPixelSparkle(p, sx + 5, sy - 5, 4, '#FFFFFF');
  }
}

/* ============================================================================
 *  PUBLIC 128×128 TOWER API
 * ==========================================================================*/

export function renderHiResTowerBase128(
  typeId: TowerTypeId,
  rarity: TowerRarityId = 'uncommon',
  frameIdx = 0,
): HTMLCanvasElement {
  const f = ((Math.round(frameIdx) % 4) + 4) % 4;
  const buf = new HiResPixelBuffer(HIRES_TOWER_SIZE, HIRES_TOWER_SIZE);
  if (typeId === 'archer') drawArcherBase128(buf, rarity, f);
  else if (typeId === 'cannon') drawCannonBase128(buf, rarity, f);
  else drawMageBase128(buf, rarity, f);
  return buf.toCanvas(1);
}

export function renderHiResTowerChar128(
  typeId: TowerTypeId,
  rarity: TowerRarityId = 'uncommon',
  state: SpriteAnimState = 'idle',
  frameIdx = 0,
): HTMLCanvasElement {
  const buf = new HiResPixelBuffer(HIRES_TOWER_SIZE, HIRES_TOWER_SIZE);
  if (typeId === 'archer') drawArcherChar128(buf, rarity, state, frameIdx);
  else if (typeId === 'cannon') drawCannonChar128(buf, rarity, state, frameIdx);
  else drawMageChar128(buf, rarity, state, frameIdx);
  return buf.toCanvas(1);
}

export function renderHiResTowerComposite128(
  typeId: TowerTypeId,
  rarity: TowerRarityId = 'uncommon',
  frameIdx = 0,
): HTMLCanvasElement {
  const f = ((Math.round(frameIdx) % 15) + 15) % 15;
  const buf = new HiResPixelBuffer(HIRES_TOWER_SIZE, HIRES_TOWER_SIZE);
  const baseF = f % 4;
  if (typeId === 'archer') {
    drawArcherBase128(buf, rarity, baseF);
    drawArcherChar128(buf, rarity, 'attack', f);
  } else if (typeId === 'cannon') {
    drawCannonBase128(buf, rarity, baseF);
    drawCannonChar128(buf, rarity, 'attack', f);
  } else {
    drawMageBase128(buf, rarity, baseF);
    drawMageChar128(buf, rarity, 'attack', f);
  }
  return buf.toCanvas(1);
}
