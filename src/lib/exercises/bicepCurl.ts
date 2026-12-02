import { angleAt, smooth, type Landmark } from "../pose/angles";
import { createStableTransition, pickSide, type Side } from "./shared";
import type { ExerciseSnapshot, ExerciseTracker } from "./types";

// ---- Tunable constants (elbow angle in degrees) ----
/** EXTENDED → CURLING when the elbow angle drops below this. */
export const CURL_START_ANGLE = 140;
/** CURLING → TOP when the elbow angle drops below this. */
export const TOP_ANGLE = 60;
/** TOP → LOWERING when the elbow angle rises above this. */
export const LOWER_START_ANGLE = 80;
/** LOWERING → EXTENDED (rep finished) when the elbow angle rises above this. */
export const EXTENDED_ANGLE = 150;
/** A rep counts only if the curl reached at least this far (min angle ≤ this). */
export const FULL_CURL_ANGLE = 60;
/** …and the lowering reached at least this far (max angle ≥ this). */
export const FULL_EXTENSION_ANGLE = 150;
/** Form score loses SHALLOW_PENALTY if the rep's min angle is above this. */
export const SHALLOW_CURL_ANGLE = 70;
/** Shoulder x drift during a rep (fraction of frame width) that counts as swinging. */
export const SWING_LIMIT = 0.08;
export const SWING_PENALTY = 20;
export const SHALLOW_PENALTY = 20;
/** Consecutive frames past a threshold required before a state change. */
export const STABLE_FRAMES = 3;
/** Minimum visibility for shoulder, elbow and wrist on the tracked arm. */
export const MIN_VISIBILITY = 0.5;
/** EMA weight for new angle samples. */
export const SMOOTHING_ALPHA = 0.4;
/** How much more visible the other arm must be before switching arms. */
export const SIDE_SWITCH_MARGIN = 0.15;

export const FEEDBACK_GOOD = "Good rep.";
export const FEEDBACK_SWING = "Keep your elbows still.";
export const FEEDBACK_EXTEND = "Lower all the way down.";
export const FEEDBACK_IN_FRAME = "Keep your arm in the frame.";

export type CurlState = "EXTENDED" | "CURLING" | "TOP" | "LOWERING";

export interface CurlSnapshot extends ExerciseSnapshot {
  state: CurlState;
}

export interface CurlTracker extends ExerciseTracker {
  update(landmarks: Landmark[], timestampMs: number): CurlSnapshot;
}

const JOINTS = {
  left: { shoulder: 11, elbow: 13, wrist: 15 },
  right: { shoulder: 12, elbow: 14, wrist: 16 },
} as const;

const ARM_JOINTS: Record<Side, readonly number[]> = {
  left: [JOINTS.left.shoulder, JOINTS.left.elbow, JOINTS.left.wrist],
  right: [JOINTS.right.shoulder, JOINTS.right.elbow, JOINTS.right.wrist],
};

export function createBicepCurlTracker(): CurlTracker {
  let state: CurlState = "EXTENDED";
  let reps = 0;
  let side: Side | null = null;
  let elbowAngle: number | null = null;
  let minAngleThisRep: number | null = null;
  let maxLoweringAngle: number | null = null;
  let swingOriginX: number | null = null;
  let maxSwing = 0;
  let repFeedback: string | null = null;
  let lastRepScore: number | null = null;
  let lastTimestampMs: number | null = null;
  let lastSnapshot: CurlSnapshot | null = null;
  const stateChange = createStableTransition<CurlState>(STABLE_FRAMES);

  const makeSnapshot = (feedback: string | null, tracking: boolean): CurlSnapshot => {
    lastSnapshot = {
      state,
      reps,
      primaryAngle: tracking ? elbowAngle : null,
      minAngleThisRep,
      feedback,
      tracking,
      formScore: lastRepScore,
    };
    return lastSnapshot;
  };

  const startRep = (shoulderX: number) => {
    minAngleThisRep = elbowAngle;
    maxLoweringAngle = null;
    swingOriginX = shoulderX;
    maxSwing = 0;
    repFeedback = null;
  };

  const finishRep = () => {
    const reachedTop = minAngleThisRep !== null && minAngleThisRep <= FULL_CURL_ANGLE;
    const reachedBottom = maxLoweringAngle !== null && maxLoweringAngle >= FULL_EXTENSION_ANGLE;
    if (!reachedTop || !reachedBottom) {
      repFeedback = FEEDBACK_EXTEND;
      return;
    }
    const swung = maxSwing > SWING_LIMIT;
    let score = 100;
    if (swung) score -= SWING_PENALTY;
    if (minAngleThisRep !== null && minAngleThisRep > SHALLOW_CURL_ANGLE) score -= SHALLOW_PENALTY;
    reps += 1;
    lastRepScore = Math.max(0, score);
    repFeedback = swung ? FEEDBACK_SWING : FEEDBACK_GOOD;
  };

  const candidateFor = (angle: number): CurlState | null => {
    switch (state) {
      case "EXTENDED":
        return angle < CURL_START_ANGLE ? "CURLING" : null;
      case "CURLING":
        if (angle < TOP_ANGLE) return "TOP";
        if (angle > EXTENDED_ANGLE) return "EXTENDED"; // never reached the top: silent reset
        return null;
      case "TOP":
        return angle > LOWER_START_ANGLE ? "LOWERING" : null;
      case "LOWERING":
        if (angle > EXTENDED_ANGLE) return "EXTENDED";
        if (angle < TOP_ANGLE) return "TOP"; // curled again without extending
        return null;
    }
  };

  const transition = (next: CurlState, shoulderX: number) => {
    if (state === "EXTENDED" && next === "CURLING") {
      startRep(shoulderX);
    } else if (state === "LOWERING" && next === "EXTENDED") {
      finishRep();
    } else if (state === "LOWERING" && next === "TOP") {
      // Partial range: the arm never straightened. Not counted; the new curl starts here.
      startRep(shoulderX);
      repFeedback = FEEDBACK_EXTEND;
    } else if (next === "LOWERING") {
      maxLoweringAngle = elbowAngle;
    }
    state = next;
  };

  return {
    update(landmarks, timestampMs) {
      if (lastSnapshot && lastTimestampMs !== null && timestampMs <= lastTimestampMs) {
        return lastSnapshot;
      }
      lastTimestampMs = timestampMs;

      const previousSide = side;
      side = pickSide(landmarks, ARM_JOINTS, MIN_VISIBILITY, side, SIDE_SWITCH_MARGIN);
      if (!side) {
        elbowAngle = null;
        stateChange.reset();
        return makeSnapshot(FEEDBACK_IN_FRAME, false);
      }

      const j = JOINTS[side];
      const shoulderX = landmarks[j.shoulder].x;
      // Switching arms mid-rep would look like a huge swing; re-anchor instead.
      if (previousSide !== null && previousSide !== side && swingOriginX !== null) {
        swingOriginX = shoulderX;
      }

      elbowAngle = smooth(
        elbowAngle,
        angleAt(landmarks[j.shoulder], landmarks[j.elbow], landmarks[j.wrist]),
        SMOOTHING_ALPHA
      );
      const angle = elbowAngle;

      if (state !== "EXTENDED") {
        if (minAngleThisRep !== null) minAngleThisRep = Math.min(minAngleThisRep, angle);
        if (swingOriginX !== null) maxSwing = Math.max(maxSwing, Math.abs(shoulderX - swingOriginX));
      }
      if (state === "LOWERING") {
        maxLoweringAngle = Math.max(maxLoweringAngle ?? angle, angle);
      }

      const next = stateChange.push(candidateFor(angle));
      if (next !== null) transition(next, shoulderX);

      return makeSnapshot(repFeedback, true);
    },

    reset() {
      state = "EXTENDED";
      reps = 0;
      side = null;
      elbowAngle = null;
      minAngleThisRep = null;
      maxLoweringAngle = null;
      swingOriginX = null;
      maxSwing = 0;
      repFeedback = null;
      lastRepScore = null;
      lastTimestampMs = null;
      lastSnapshot = null;
      stateChange.reset();
    },
  };
}
