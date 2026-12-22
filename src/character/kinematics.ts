import type { AnimationMode, CharacterFramePose, LayerKey } from './types';
import { LAYER_DEFINITIONS } from './palettes';

const TWO_PI = Math.PI * 2;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Computes deterministic animation transforms for the layered chibi hero,
 * three serpentine dragon heads, swirling ink vortex, and drifting orbs.
 */
export function computeFramePose(timeSec: number, mode: AnimationMode): CharacterFramePose {
  const t = Number.isFinite(timeSec) ? timeSec : 0;

  if (mode === 'roar') {
    const cycle = (t * 1.45) % 1;
    const lunge = Math.pow(Math.sin(cycle * Math.PI), 1.4);
    const tremor = Math.sin(t * 28) * 1.15 * lunge;

    return {
      heroY: round2(-11 - lunge * 10 + Math.sin(t * 3.8) * 2.5),
      heroTilt: round2(Math.sin(t * 3.2) * 2.5 + tremor * 0.4),
      heroScaleX: round2(1 + lunge * 0.04),
      heroScaleY: round2(1 - lunge * 0.03 + 0.025),
      coatSway: round2(10 + lunge * 14 + Math.sin(t * 7.5) * 4),
      hairSway: round2(8 + lunge * 11 + Math.sin(t * 8.2) * 4),
      tailSway: round2(Math.sin(t * 6.5) * 12 + lunge * 6),
      lanternSwing: round2(14 + Math.sin(t * 5.8) * 12),
      vortexAngle: round2(((t * 115) % 360)),
      windOuterAngle: round2(((t * 155) % 360)),
      windInnerAngle: round2(((-t * 185) % 360)),
      orbAngle: round2(((t * 105) % 360)),
      orbScale: round2(1.12 + lunge * 0.25),
      wispPhase: round2((t * 1.9) % TWO_PI),
      auraPulse: round2(1.06 + lunge * 0.14),
      shadowScale: round2(0.84 - lunge * 0.1),
      shadowOpacity: round2(0.3 - lunge * 0.06),
      burstFlash: round2(lunge * 0.45),
      dragons: {
        top: {
          tx: round2(lunge * 10 + tremor),
          ty: round2(-10 - lunge * 14),
          rot: round2(-6 - lunge * 9 + tremor),
          jawAngle: round2(18 + lunge * 22),
          scale: round2(1.04 + lunge * 0.09),
          maneWave: round2(Math.sin(t * 9) * 8),
        },
        left: {
          tx: round2(-10 - lunge * 15 + tremor * 0.8),
          ty: round2(-2 + lunge * 4),
          rot: round2(8 + lunge * 10),
          jawAngle: round2(16 + lunge * 24),
          scale: round2(1.03 + lunge * 0.08),
          maneWave: round2(Math.sin(t * 9.5 + 1.2) * 8),
        },
        right: {
          tx: round2(12 + lunge * 18 + tremor),
          ty: round2(-2 + Math.sin(t * 6) * 3),
          rot: round2(-4 + lunge * 11),
          jawAngle: round2(20 + lunge * 26),
          scale: round2(1.05 + lunge * 0.1),
          maneWave: round2(Math.sin(t * 10 + 2.4) * 9),
        },
      },
    };
  }

  if (mode === 'burst') {
    const cycle = (t * 0.85) % 1;
    // Charge (0..0.45) -> Snap Release (0.45..0.68) -> Recover (0.68..1)
    let charge = 0;
    let release = 0;
    if (cycle < 0.45) {
      charge = cycle / 0.45;
    } else if (cycle < 0.68) {
      release = Math.sin(((cycle - 0.45) / 0.23) * Math.PI);
    } else {
      const k = 1 - (cycle - 0.68) / 0.32;
      release = k * k * 0.25;
    }

    const expand = release * 1.15 - charge * 0.25;

    return {
      heroY: round2(-6 - charge * 10 + release * 4),
      heroTilt: round2(-charge * 5 + release * 4),
      heroScaleX: round2(1 - charge * 0.06 + release * 0.09),
      heroScaleY: round2(1 + charge * 0.08 - release * 0.06),
      coatSway: round2(charge * 6 + release * 24 + Math.sin(t * 6) * 3),
      hairSway: round2(charge * -6 + release * 20),
      tailSway: round2(Math.sin(t * 5) * 10 + release * 14),
      lanternSwing: round2(-charge * 14 + release * 26),
      vortexAngle: round2(((t * 190) % 360)),
      windOuterAngle: round2(((t * 230) % 360)),
      windInnerAngle: round2(((-t * 260) % 360)),
      orbAngle: round2(((t * 165) % 360)),
      orbScale: round2(1 + charge * 0.35 + release * 0.25),
      wispPhase: round2((t * 2.8) % TWO_PI),
      auraPulse: round2(0.92 + release * 0.32 + charge * 0.05),
      shadowScale: round2(0.9 - charge * 0.14 + release * 0.12),
      shadowOpacity: round2(0.32 - charge * 0.08),
      burstFlash: round2(release),
      dragons: {
        top: {
          tx: round2(expand * 12),
          ty: round2(-expand * 24),
          rot: round2(charge * 8 - release * 14),
          jawAngle: round2(6 + charge * 8 + release * 34),
          scale: round2(1 + expand * 0.14),
          maneWave: round2(release * 12),
        },
        left: {
          tx: round2(-expand * 26),
          ty: round2(-expand * 8),
          rot: round2(-charge * 10 + release * 12),
          jawAngle: round2(6 + charge * 6 + release * 32),
          scale: round2(1 + expand * 0.13),
          maneWave: round2(release * 11),
        },
        right: {
          tx: round2(expand * 28),
          ty: round2(-expand * 6),
          rot: round2(charge * -10 + release * 14),
          jawAngle: round2(8 + charge * 6 + release * 36),
          scale: round2(1 + expand * 0.15),
          maneWave: round2(release * 13),
        },
      },
    };
  }

  // Default calm levitating idle pose
  const hover = Math.sin(t * 2.15);
  const breathe = Math.sin(t * 2.15 - 0.55);

  return {
    heroY: round2(hover * -6.5),
    heroTilt: round2(Math.sin(t * 1.25) * 1.6),
    heroScaleX: round2(1 + breathe * 0.015),
    heroScaleY: round2(1 - breathe * 0.018),
    coatSway: round2(Math.sin(t * 2.6 - 0.8) * 5.2),
    hairSway: round2(Math.sin(t * 2.8 - 0.4) * 4.4),
    tailSway: round2(Math.sin(t * 2.3 + 0.6) * 7.5),
    lanternSwing: round2(Math.sin(t * 2.4 - 0.9) * 8.5),
    vortexAngle: round2((t * 36) % 360),
    windOuterAngle: round2((t * 28) % 360),
    windInnerAngle: round2((-t * 42) % 360),
    orbAngle: round2((t * 22) % 360),
    orbScale: round2(1 + Math.sin(t * 3.1) * 0.06),
    wispPhase: round2((t * 1.15) % TWO_PI),
    auraPulse: round2(1 + Math.sin(t * 2.2) * 0.03),
    shadowScale: round2(0.95 + hover * 0.08),
    shadowOpacity: round2(0.35 + hover * 0.05),
    burstFlash: 0,
    dragons: {
      top: {
        tx: round2(Math.sin(t * 1.8) * 4),
        ty: round2(Math.sin(t * 2.15 - 0.6) * -6.5),
        rot: round2(Math.sin(t * 1.6) * 3.2),
        jawAngle: round2(8 + Math.sin(t * 2.2 + 0.5) * 4),
        scale: 1,
        maneWave: round2(Math.sin(t * 3.2) * 4.2),
      },
      left: {
        tx: round2(Math.sin(t * 1.9 + 1.2) * 4.5),
        ty: round2(Math.sin(t * 2.1 + 0.8) * 5.5),
        rot: round2(Math.sin(t * 1.7 + 0.9) * 3.5),
        jawAngle: round2(7 + Math.sin(t * 2.5 + 1.1) * 4.5),
        scale: 1,
        maneWave: round2(Math.sin(t * 3.4 + 1.4) * 4.5),
      },
      right: {
        tx: round2(Math.sin(t * 1.85 + 2.4) * 5),
        ty: round2(Math.sin(t * 2.2 + 1.6) * 5),
        rot: round2(Math.sin(t * 1.55 + 2.1) * 3.8),
        jawAngle: round2(9 + Math.sin(t * 2.6 + 2.1) * 5),
        scale: 1,
        maneWave: round2(Math.sin(t * 3.5 + 2.3) * 4.8),
      },
    },
  };
}

/**
 * Determines whether a named layer should render given the user's explicit
 * toggle map and progressive build step slider (1..7).
 */
export function isLayerVisible(
  key: LayerKey,
  layers: Record<LayerKey, boolean>,
  buildStep: number,
): boolean {
  const def = LAYER_DEFINITIONS.find((item) => item.key === key);
  if (!def) return false;
  return Boolean(layers[key]) && def.step <= clamp(buildStep, 1, 7);
}

/**
 * Returns lateral/vertical offset when viewing the character in exploded
 * paper-doll layer stack mode.
 */
export function getExplodedOffset(key: LayerKey, exploded: boolean): { x: number; y: number } {
  if (!exploded) return { x: 0, y: 0 };
  switch (key) {
    case 'shadow':
      return { x: -255, y: 94 };
    case 'aura':
      return { x: -195, y: -4 };
    case 'dragons':
      return { x: -42, y: -12 };
    case 'body':
      return { x: 112, y: 12 };
    case 'hairHorns':
      return { x: 214, y: -6 };
    case 'rim':
      return { x: 0, y: 0 };
    case 'highlights':
      return { x: 300, y: -26 };
  }
}

/**
 * Generates evenly sampled timestamps for exporting a seamless sprite sheet strip.
 */
export function getSpriteSheetTimestamps(frameCount: number, mode: AnimationMode): number[] {
  const count = clamp(Math.floor(frameCount), 2, 16);
  const period = mode === 'burst' ? 1 / 0.85 : mode === 'roar' ? 1 / 1.45 : (Math.PI * 2) / 2.15;
  return Array.from({ length: count }, (_, idx) => round2((idx / count) * period));
}
