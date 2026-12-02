import { angleAt, smooth, type Landmark } from "../pose/angles";
import { createStableTransition, jointVisibility, pickSide, type Side } from "./shared";
import type { ExerciseSnapshot, ExerciseTracker } from "./types";

// ---- Tunable constants (elbow / body angles in degrees) ----
/** UP → DOWN when the elbow angle drops below this. */
export const DOWN_ANGLE = 120;
/** DOWN → BOTTOM when the elbow angle drops below this. */
export const BOTTOM_ANGLE = 90;
/** BOTTOM → UP_RISING when the elbow angle rises above this. */
export const RISE_ANGLE = 100;
/** UP_RISING → UP (rep finished) when the elbow angle rises above this. */
export const UP_ANGLE = 160;
/** DOWN → UP (silent reset) when the elbow straightens past this before BOTTOM. */
export const ABORT_ANGLE = 150;
/** A finished rep only counts if its deepest elbow angle is at or below this. */
export const MIN_DEPTH_ANGLE = 95;
/** Shoulder–hip–ankle angle above which alignment is good (clears the warning). */
export const ALIGN_GOOD_ANGLE = 160;
/** Shoulder–hip–ankle angle below which the hips warning shows. */
export const ALIGN_WARN_ANGLE = 155;
/** Consecutive frames past a threshold required before a state change. */
export const STABLE_FRAMES = 3;
/** Minimum visibility for shoulder, elbow and wrist on the tracked side. */
export const MIN_VISIBILITY = 0.5;
/** EMA weight for new angle samples. */
export const SMOOTHING_ALPHA = 0.4;
/** How much more visible the other side must be before switching sides. */
export const SIDE_SWITCH_MARGIN = 0.15;

export const FEEDBACK_GOOD = "Good rep.";
export const FEEDBACK_HIPS = "Keep your hips in line with your shoulders.";
export const FEEDBACK_LOWER = "Go lower on the next one.";
export const FEEDBACK_IN_FRAME = "Keep your upper body in the frame.";

export type PushupState = "UP" | "DOWN" | "BOTTOM" | "UP_RISING";

export interface PushupSnapshot extends ExerciseSnapshot {
  state: PushupState;
  /** Smoothed shoulder–hip–ankle angle, or null if hip/ankle aren't visible. */
  bodyAngle: number | null;
  /** Push-ups don't score form yet. */
  formScore: null;
}

export interface PushupTracker extends ExerciseTracker {
  update(landmarks: Landmark[], timestampMs: number): PushupSnapshot;
}

const JOINTS = {
  left: { shoulder: 11, elbow: 13, wrist: 15, hip: 23, ankle: 27 },
  right: { shoulder: 12, elbow: 14, wrist: 16, hip: 24, ankle: 28 },
} as const;

const ARM_JOINTS: Record<Side, readonly number[]> = {
  left: [JOINTS.left.shoulder, JOINTS.left.elbow, JOINTS.left.wrist],
  right: [JOINTS.right.shoulder, JOINTS.right.elbow, JOINTS.right.wrist],
};

export function createPushupTracker(): PushupTracker {
  let state: PushupState = "UP";
  let reps = 0;
  let side: Side | null = null;
  let elbowAngle: number | null = null;
  let bodyAngle: number | null = null;
  let minAngleThisRep: number | null = null;
  let repFeedback: string | null = null;
  let misaligned = false;
  let lastTimestampMs: number | null = null;
  let lastSnapshot: PushupSnapshot | null = null;
  const stateChange = createStableTransition<PushupState>(STABLE_FRAMES);
  const alignmentChange = createStableTransition<boolean>(STABLE_FRAMES);

  const makeSnapshot = (feedback: string | null, tracking: boolean): PushupSnapshot => {
    lastSnapshot = {
      state,
      reps,
      primaryAngle: tracking ? elbowAngle : null,
      minAngleThisRep,
      feedback,
      tracking,
      formScore: null,
      bodyAngle: tracking ? bodyAngle : null,
    };
    return lastSnapshot;
  };

  const candidateFor = (angle: number): PushupState | null => {
    switch (state) {
      case "UP":
        return angle < DOWN_ANGLE ? "DOWN" : null;
      case "DOWN":
        if (angle < BOTTOM_ANGLE) return "BOTTOM";
        if (angle > ABORT_ANGLE) return "UP";
        return null;
      case "BOTTOM":
        return angle > RISE_ANGLE ? "UP_RISING" : null;
      case "UP_RISING":
        return angle > UP_ANGLE ? "UP" : null;
    }
  };

  const transition = (next: PushupState) => {
    if (next === "DOWN") {
      minAngleThisRep = elbowAngle;
      repFeedback = null;
    } else if (next === "UP" && state === "UP_RISING") {
      if (minAngleThisRep !== null && minAngleThisRep <= MIN_DEPTH_ANGLE) {
        reps += 1;
        repFeedback = FEEDBACK_GOOD;
      } else {
        repFeedback = FEEDBACK_LOWER;
      }
    }
    // DOWN → UP without reaching BOTTOM resets silently (feedback was cleared on DOWN).
    state = next;
  };

  const updateAlignment = (angle: number | null) => {
    if (angle === null) {
      // Can't judge alignment without hip and ankle; don't nag.
      misaligned = false;
      alignmentChange.reset();
      return;
    }
    let candidate: boolean | null = null;
    if (!misaligned && angle < ALIGN_WARN_ANGLE) candidate = true;
    else if (misaligned && angle > ALIGN_GOOD_ANGLE) candidate = false;
    const committed = alignmentChange.push(candidate);
    if (committed !== null) misaligned = committed;
  };

  return {
    update(landmarks, timestampMs) {
      if (lastSnapshot && lastTimestampMs !== null && timestampMs <= lastTimestampMs) {
        return lastSnapshot;
      }
      lastTimestampMs = timestampMs;

      side = pickSide(landmarks, ARM_JOINTS, MIN_VISIBILITY, side, SIDE_SWITCH_MARGIN);
      if (!side) {
        elbowAngle = null;
        bodyAngle = null;
        stateChange.reset();
        updateAlignment(null);
        return makeSnapshot(FEEDBACK_IN_FRAME, false);
      }

      const j = JOINTS[side];
      elbowAngle = smooth(
        elbowAngle,
        angleAt(landmarks[j.shoulder], landmarks[j.elbow], landmarks[j.wrist]),
        SMOOTHING_ALPHA
      );

      const legVisible = jointVisibility(landmarks, [j.hip, j.ankle]).min >= MIN_VISIBILITY;
      bodyAngle = legVisible
        ? smooth(
            bodyAngle,
            angleAt(landmarks[j.shoulder], landmarks[j.hip], landmarks[j.ankle]),
            SMOOTHING_ALPHA
          )
        : null;
      updateAlignment(bodyAngle);

      const angle = elbowAngle;
      if (state !== "UP" && minAngleThisRep !== null) {
        minAngleThisRep = Math.min(minAngleThisRep, angle);
      }

      const next = stateChange.push(candidateFor(angle));
      if (next !== null) transition(next);

      // Priority: alignment warning (even mid-rep), then depth / good-rep feedback.
      return makeSnapshot(misaligned ? FEEDBACK_HIPS : repFeedback, true);
    },

    reset() {
      state = "UP";
      reps = 0;
      side = null;
      elbowAngle = null;
      bodyAngle = null;
      minAngleThisRep = null;
      repFeedback = null;
      misaligned = false;
      lastTimestampMs = null;
      lastSnapshot = null;
      stateChange.reset();
      alignmentChange.reset();
    },
  };
}
