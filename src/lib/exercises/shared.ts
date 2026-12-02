import type { Landmark } from "../pose/angles";

export type Side = "left" | "right";

export function visibilityOf(point: Landmark | undefined): number {
  return point ? (point.visibility ?? 1) : 0;
}

/** Average and minimum visibility of the given landmark indices. */
export function jointVisibility(landmarks: Landmark[], indices: readonly number[]) {
  const v = indices.map((i) => visibilityOf(landmarks[i]));
  return { avg: v.reduce((sum, x) => sum + x, 0) / v.length, min: Math.min(...v) };
}

/**
 * Picks the side whose `joints` are more visible on average, or null if that
 * side's least visible joint is below `minVisibility`.
 *
 * Sticky: keeps `current` while it stays visible unless the other side is
 * better by more than `switchMargin`, so the tracked limb doesn't flip
 * between frames when both are about equally visible (e.g. facing the camera).
 */
export function pickSide(
  landmarks: Landmark[],
  joints: Record<Side, readonly number[]>,
  minVisibility: number,
  current: Side | null,
  switchMargin: number
): Side | null {
  const score = { left: jointVisibility(landmarks, joints.left), right: jointVisibility(landmarks, joints.right) };
  let side: Side = score.left.avg >= score.right.avg ? "left" : "right";

  if (current) {
    const other: Side = current === "left" ? "right" : "left";
    if (score[current].min >= minVisibility && score[other].avg - score[current].avg <= switchMargin) {
      side = current;
    }
  }

  return score[side].min < minVisibility ? null : side;
}

/**
 * Debounces state changes: a candidate must be proposed on `stableFrames`
 * consecutive frames before it's returned. `null` means "no change wanted".
 */
export function createStableTransition<S>(stableFrames: number) {
  let pending: S | null = null;
  let count = 0;

  return {
    push(candidate: S | null): S | null {
      if (candidate === null) {
        pending = null;
        count = 0;
        return null;
      }
      if (candidate === pending) {
        count += 1;
      } else {
        pending = candidate;
        count = 1;
      }
      if (count >= stableFrames) {
        pending = null;
        count = 0;
        return candidate;
      }
      return null;
    },
    reset() {
      pending = null;
      count = 0;
    },
  };
}
