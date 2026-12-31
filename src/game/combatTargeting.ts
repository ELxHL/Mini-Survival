export interface HitTargetCandidate {
  id: number;
  hp: number;
  x: number;
  y: number;
}

/**
 * Resolves which living enemy a single-target projectile strikes on arrival.
 * Critically skips already-dead enemies (`hp <= 0`) lingering until end-of-frame cleanup
 * so arrows/magic bolts never soak into corpses while nearby enemies remain alive.
 */
export function selectSingleProjectileHitTarget<T extends HitTargetCandidate>(
  candidates: readonly T[],
  targetId: number | null,
  impactX: number,
  impactY: number,
  directMatchRadius = 56,
  fallbackRadius = 44,
): T | null {
  if (targetId !== null) {
    for (const en of candidates) {
      if (en.id !== targetId || en.hp <= 0) continue;
      if (Math.hypot(en.x - impactX, en.y - impactY) <= directMatchRadius) {
        return en;
      }
    }
  }

  let hitEnemy: T | null = null;
  let bestDist = fallbackRadius;
  for (const en of candidates) {
    if (en.hp <= 0) continue;
    const d = Math.hypot(en.x - impactX, en.y - impactY);
    if (d < bestDist) {
      bestDist = d;
      hitEnemy = en;
    }
  }
  return hitEnemy;
}
