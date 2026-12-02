export type Landmark = { x: number; y: number; visibility?: number };

/**
 * Angle in degrees (0–180) at point b, between segments b→a and b→c.
 * Uses only x/y; z is ignored.
 */
export function angleAt(a: Landmark, b: Landmark, c: Landmark): number {
  const radians =
    Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  let degrees = Math.abs((radians * 180) / Math.PI);
  if (degrees > 180) degrees = 360 - degrees;
  return degrees;
}

/** Exponential moving average. Returns `next` when there is no previous value. */
export function smooth(prev: number | null, next: number, alpha = 0.4): number {
  if (prev === null) return next;
  return alpha * next + (1 - alpha) * prev;
}
