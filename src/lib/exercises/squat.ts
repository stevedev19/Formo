import { angleAt, smooth, type Landmark } from "../pose/angles";
import type { ExerciseSnapshot, ExerciseTracker, TrackerOptions } from "./types";

// ---- Tunable constants (knee angle in degrees) ----
/** STANDING → DESCENDING when the knee angle drops below this. */
export const DESCEND_ANGLE = 150;
/** DESCENDING → STANDING (aborted rep) when the angle rises back above this before BOTTOM. */
export const STAND_ANGLE = 150;
/** DESCENDING → BOTTOM when the angle drops below this. */
export const BOTTOM_ANGLE = 100;
/** BOTTOM → ASCENDING when the angle rises above this. */
export const ASCEND_ANGLE = 110;
/** ASCENDING → STANDING (rep finished) when the angle rises above this. */
export const TOP_ANGLE = 160;
/** A finished rep only counts if its deepest angle is at or below this. */
export const MIN_DEPTH_ANGLE = 110;
/** Consecutive frames past a threshold required before a state change. */
export const STABLE_FRAMES = 3;
/** Minimum visibility for hip, knee and ankle on the tracked side. */
export const MIN_VISIBILITY = 0.5;
/** EMA weight for new knee-angle samples. */
export const SMOOTHING_ALPHA = 0.4;

export const FEEDBACK_GOOD = "Good rep.";
export const FEEDBACK_LOWER = "Go a little lower.";
export const FEEDBACK_STEP_BACK = "Step back so your legs are visible.";

export type SquatState = "STANDING" | "DESCENDING" | "BOTTOM" | "ASCENDING";
export type SquatFeedback = string | null;

export interface SquatSnapshot extends ExerciseSnapshot {
  state: SquatState;
  /** Same value as `primaryAngle`; kept for existing callers. */
  kneeAngle: number | null;
  feedback: SquatFeedback;
  /** Squats don't score form yet. */
  formScore: null;
}

export interface SquatTracker extends ExerciseTracker {
  update(landmarks: Landmark[], timestampMs: number): SquatSnapshot;
  reset(): void;
}

const LEFT_LEG = { hip: 23, knee: 25, ankle: 27 } as const;
const RIGHT_LEG = { hip: 24, knee: 26, ankle: 28 } as const;
type Leg = typeof LEFT_LEG | typeof RIGHT_LEG;

function visibilityOf(point: Landmark | undefined): number {
  return point ? (point.visibility ?? 1) : 0;
}

/** Returns the more visible leg, or null if that leg isn't visible enough. */
function pickLeg(landmarks: Landmark[]): Leg | null {
  const score = (leg: Leg) => {
    const v = [leg.hip, leg.knee, leg.ankle].map((i) => visibilityOf(landmarks[i]));
    return { avg: (v[0] + v[1] + v[2]) / 3, min: Math.min(...v) };
  };
  const left = score(LEFT_LEG);
  const right = score(RIGHT_LEG);
  const [leg, best] = left.avg >= right.avg ? [LEFT_LEG, left] : [RIGHT_LEG, right];
  return best.min < MIN_VISIBILITY ? null : leg;
}

export function createSquatTracker({ standingAngle = TOP_ANGLE }: TrackerOptions = {}): SquatTracker {
  let state: SquatState = "STANDING";
  let reps = 0;
  let smoothedAngle: number | null = null;
  let minAngleThisRep: number | null = null;
  let repFeedback: SquatFeedback = null;
  let pendingState: SquatState | null = null;
  let pendingFrames = 0;
  let lastTimestampMs: number | null = null;
  let lastSnapshot: SquatSnapshot | null = null;

  const makeSnapshot = (
    kneeAngle: number | null,
    feedback: SquatFeedback,
    tracking: boolean
  ): SquatSnapshot => {
    lastSnapshot = {
      state,
      reps,
      kneeAngle,
      primaryAngle: kneeAngle,
      minAngleThisRep,
      feedback,
      tracking,
      formScore: null,
    };
    return lastSnapshot;
  };

  /** The state the current angle points toward, or null to stay put. */
  const candidateFor = (angle: number): SquatState | null => {
    switch (state) {
      case "STANDING":
        return angle < DESCEND_ANGLE ? "DESCENDING" : null;
      case "DESCENDING":
        if (angle < BOTTOM_ANGLE) return "BOTTOM";
        if (angle > STAND_ANGLE) return "STANDING";
        return null;
      case "BOTTOM":
        return angle > ASCEND_ANGLE ? "ASCENDING" : null;
      case "ASCENDING":
        return angle > standingAngle ? "STANDING" : null;
    }
  };

  const transition = (next: SquatState) => {
    if (next === "DESCENDING") {
      // A new rep starts: reset depth and clear the previous rep's feedback.
      minAngleThisRep = smoothedAngle;
      repFeedback = null;
    } else if (next === "STANDING" && state === "ASCENDING") {
      if (minAngleThisRep !== null && minAngleThisRep > MIN_DEPTH_ANGLE) {
        repFeedback = FEEDBACK_LOWER;
      } else {
        reps += 1;
        repFeedback = FEEDBACK_GOOD;
      }
    } else if (next === "STANDING" && state === "DESCENDING") {
      // Came back up without reaching BOTTOM: not a rep, nudge for depth.
      repFeedback = FEEDBACK_LOWER;
    }
    state = next;
  };

  const resetPending = () => {
    pendingState = null;
    pendingFrames = 0;
  };

  return {
    update(landmarks, timestampMs) {
      // Ignore duplicate or out-of-order frames.
      if (lastSnapshot && lastTimestampMs !== null && timestampMs <= lastTimestampMs) {
        return lastSnapshot;
      }
      lastTimestampMs = timestampMs;

      const leg = pickLeg(landmarks);
      if (!leg) {
        // Keep the state machine where it is, but drop smoothing and pending
        // transitions so stale data doesn't carry over when tracking resumes.
        smoothedAngle = null;
        resetPending();
        return makeSnapshot(null, FEEDBACK_STEP_BACK, false);
      }

      const raw = angleAt(landmarks[leg.hip], landmarks[leg.knee], landmarks[leg.ankle]);
      smoothedAngle = smooth(smoothedAngle, raw, SMOOTHING_ALPHA);
      const angle = smoothedAngle;

      if (state !== "STANDING" && minAngleThisRep !== null) {
        minAngleThisRep = Math.min(minAngleThisRep, angle);
      }

      const candidate = candidateFor(angle);
      if (candidate === null) {
        resetPending();
      } else if (candidate === pendingState) {
        pendingFrames += 1;
      } else {
        pendingState = candidate;
        pendingFrames = 1;
      }

      if (pendingState !== null && pendingFrames >= STABLE_FRAMES) {
        transition(pendingState);
        resetPending();
      }

      return makeSnapshot(angle, repFeedback, true);
    },

    reset() {
      state = "STANDING";
      reps = 0;
      smoothedAngle = null;
      minAngleThisRep = null;
      repFeedback = null;
      resetPending();
      lastTimestampMs = null;
      lastSnapshot = null;
    },
  };
}
