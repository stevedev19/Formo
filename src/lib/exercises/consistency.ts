import type { ExerciseSnapshot } from "./types";

/** Number of recent rep attempts used for the consistency score. */
export const CONSISTENCY_WINDOW = 10;

/**
 * Derives rep attempts from consecutive tracker snapshots without touching
 * the tracker's logic. An attempt ends when the state returns to `restState`
 * from any other state; it succeeded if the rep count went up. Returns from
 * `silentAbortStates` (a rep that started but was abandoned early) are ignored.
 * Returns true/false for a finished attempt, or null if none finished.
 */
export function attemptOutcome(
  prev: ExerciseSnapshot,
  next: ExerciseSnapshot,
  restState: string,
  silentAbortStates: readonly string[] = []
): boolean | null {
  if (prev.state === restState || next.state !== restState) return null;
  if (silentAbortStates.includes(prev.state)) return null;
  return next.reps > prev.reps;
}

/** Appends an attempt and keeps only the most recent `window` entries. */
export function pushAttempt(
  history: boolean[],
  reachedDepth: boolean,
  window = CONSISTENCY_WINDOW
): boolean[] {
  return [...history, reachedDepth].slice(-window);
}

/** Percentage (0–100) of attempts that reached depth; 0 before any attempt. */
export function consistencyPercent(history: boolean[]): number {
  if (history.length === 0) return 0;
  return Math.round((history.filter(Boolean).length / history.length) * 100);
}
