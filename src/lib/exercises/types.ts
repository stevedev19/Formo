import type { Landmark } from "../pose/angles";

/** Common snapshot every exercise tracker returns. */
export interface ExerciseSnapshot {
  state: string;
  reps: number;
  /** The angle that drives the state machine (knee for squats, elbow for push-ups/curls). */
  primaryAngle: number | null;
  minAngleThisRep: number | null;
  feedback: string | null;
  tracking: boolean;
  /** 0–100 score of the latest counted rep, or null if the exercise doesn't score form. */
  formScore: number | null;
}

export interface TrackerOptions {
  /** Squats: angle that counts as standing again. Defaults to the squat tracker's TOP_ANGLE. */
  standingAngle?: number;
}

export interface ExerciseTracker {
  update(landmarks: Landmark[], timestampMs: number): ExerciseSnapshot;
  reset(): void;
}
