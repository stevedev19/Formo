import { jointVisibility, type Side } from "../exercises/shared";
import { MIN_VISIBILITY, TOP_ANGLE } from "../exercises/squat";
import { angleAt, type Landmark } from "../pose/angles";

/** How long the user stands still. */
export const CALIBRATION_MS = 3000;
/** Share of samples that must be clearly visible. */
export const MIN_VISIBLE_SHARE = 0.6;
/** Knee angle the default standing threshold assumes for someone standing still. */
export const REFERENCE_KNEE_ANGLE = 175;
/** The standing threshold never moves further than this from its default, in degrees. */
export const MAX_SHIFT = 10;

export interface AngleSample {
  angle: number;
  /** Lowest visibility of the joints behind the angle. 0 when nobody was found. */
  visibility: number;
}

export interface Baseline {
  /** Median of the visible samples, or null if there were none. */
  baseline: number | null;
  quality: "good" | "low";
}

export interface Calibration {
  knee: Baseline;
  elbow: Baseline;
}

export function median(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Resting baseline from the angles seen while standing still. */
export function calibrate(samples: readonly AngleSample[]): Baseline {
  const visible = samples.filter((s) => s.visibility > MIN_VISIBILITY);
  const enough = samples.length > 0 && visible.length / samples.length >= MIN_VISIBLE_SHARE;
  return { baseline: median(visible.map((s) => s.angle)), quality: enough ? "good" : "low" };
}

export const isUsable = (c: Calibration) => c.knee.quality === "good" && c.elbow.quality === "good";

/** Squat angle that counts as standing again. The default unless there's a usable calibration. */
export function standingAngle(calibration: Calibration | null): number {
  if (!calibration || !isUsable(calibration) || calibration.knee.baseline === null) return TOP_ANGLE;
  const shift = calibration.knee.baseline - REFERENCE_KNEE_ANGLE;
  return TOP_ANGLE + Math.min(MAX_SHIFT, Math.max(-MAX_SHIFT, shift));
}

const KNEE: Record<Side, readonly [number, number, number]> = { left: [23, 25, 27], right: [24, 26, 28] };
const ELBOW: Record<Side, readonly [number, number, number]> = { left: [11, 13, 15], right: [12, 14, 16] };

function sample(landmarks: Landmark[], joints: typeof KNEE): AngleSample {
  const left = jointVisibility(landmarks, joints.left), right = jointVisibility(landmarks, joints.right);
  const [[a, b, c], visibility] = left.avg >= right.avg ? [joints.left, left.min] : [joints.right, right.min];
  if (!landmarks[a] || !landmarks[b] || !landmarks[c]) return { angle: 0, visibility: 0 };
  return { angle: angleAt(landmarks[a], landmarks[b], landmarks[c]), visibility };
}

/** Knee and elbow angles of the more visible side in one frame. */
export const sampleFrame = (landmarks: Landmark[]) => ({ knee: sample(landmarks, KNEE), elbow: sample(landmarks, ELBOW) });
