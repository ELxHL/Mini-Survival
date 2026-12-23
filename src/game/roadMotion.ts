/**
 * Pure polyline motion & projectile spread math for tower animations & test targets.
 */
export interface Point2D {
  x: number;
  y: number;
}

export interface PolylineMetrics {
  points: readonly Point2D[];
  cumulativeLengths: number[];
  totalLength: number;
}

export function measurePolyline(points: readonly Point2D[]): PolylineMetrics {
  const cumulativeLengths: number[] = [0];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    cumulativeLengths.push(total);
  }
  return { points, cumulativeLengths, totalLength: total };
}

/**
 * Sample a position along a polyline at normalized progress t in [0, 1]
 * using Euclidean distance so targets move at constant visual speed.
 */
export function samplePolylineAt(metrics: PolylineMetrics, progress: number): Point2D {
  const { points, cumulativeLengths, totalLength } = metrics;
  if (points.length === 0) return { x: 0, y: 0 };
  if (points.length === 1 || totalLength <= 0) return points[0];

  const clamped = Math.max(0, Math.min(1, progress));
  const targetDist = clamped * totalLength;

  for (let i = 1; i < cumulativeLengths.length; i++) {
    const segEnd = cumulativeLengths[i];
    if (targetDist <= segEnd) {
      const segStart = cumulativeLengths[i - 1];
      const segLen = Math.max(0.0001, segEnd - segStart);
      const localT = (targetDist - segStart) / segLen;
      const a = points[i - 1];
      const b = points[i];
      return {
        x: a.x + (b.x - a.x) * localT,
        y: a.y + (b.y - a.y) * localT,
      };
    }
  }
  return points[points.length - 1];
}

/**
 * Symmetric fan offsets (in degrees) for Tháp Cung multi-arrow shots:
 * - Level 1: 1 arrow -> [0]
 * - Level 2: 2 arrows -> [-7, 7]
 * - Level 3: 3 arrows -> [-12, 0, 12]
 */
export function getArcherSpreadAngles(count: 1 | 2 | 3): readonly number[] {
  if (count === 1) return [0];
  if (count === 2) return [-7, 7];
  return [-12, 0, 12];
}

/**
 * Rotate a 2D target offset around origin by angleDeg to scatter arrow impact trails cleanly.
 */
export function offsetVectorByAngle(dx: number, dy: number, angleDeg: number): Point2D {
  const rad = (angleDeg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return {
    x: dx * c - dy * s,
    y: dx * s + dy * c,
  };
}
