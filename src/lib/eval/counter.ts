import { attemptOutcome } from "../exercises/consistency";
import { EXERCISES, type ExerciseId } from "../exercises/registry";
import type { ExerciseSnapshot } from "../exercises/types";
import type { Landmark } from "../pose/angles";

/**
 * Counts full and partial reps with the live app's tracker and attempt rule, at the default
 * thresholds. A partial is an attempt the live app marks as failed.
 */
export function createRepCounter(exercise: ExerciseId) {
  const { createTracker, restState, silentAbortStates } = EXERCISES[exercise];
  const tracker = createTracker();
  let prev: ExerciseSnapshot | null = null;
  let partial = 0;
  return {
    update(landmarks: Landmark[], timestampMs: number) {
      const next = tracker.update(landmarks, timestampMs);
      if (prev && attemptOutcome(prev, next, restState, silentAbortStates) === false) partial += 1;
      prev = next;
    },
    counts: () => ({ full: prev?.reps ?? 0, partial }),
  };
}
