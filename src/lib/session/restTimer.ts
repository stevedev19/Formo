export interface RestTimerState {
  phase: "idle" | "resting" | "done";
  /** Whole seconds left, rounded up for display. */
  secondsLeft: number;
}

export interface RestTimer {
  start(nowMs: number): void;
  tick(nowMs: number): RestTimerState;
  skip(): void;
  reset(restSeconds: number): void;
}

/**
 * Pure rest countdown. `tick` derives the time left from the start
 * timestamp rather than counting ticks, so it stays correct when the browser
 * throttles timers in a background tab.
 */
export function createRestTimer(restSeconds: number): RestTimer {
  let durationMs = restSeconds * 1000;
  let startedAt: number | null = null;
  let skipped = false;

  return {
    start(nowMs) {
      startedAt = nowMs;
      skipped = false;
    },

    tick(nowMs) {
      if (skipped) return { phase: "done", secondsLeft: 0 };
      if (startedAt === null) return { phase: "idle", secondsLeft: Math.ceil(durationMs / 1000) };
      const remainingMs = durationMs - (nowMs - startedAt);
      const secondsLeft = Math.max(0, Math.ceil(remainingMs / 1000));
      return secondsLeft === 0 ? { phase: "done", secondsLeft: 0 } : { phase: "resting", secondsLeft };
    },

    skip() {
      skipped = true;
    },

    reset(nextRestSeconds) {
      durationMs = nextRestSeconds * 1000;
      startedAt = null;
      skipped = false;
    },
  };
}
