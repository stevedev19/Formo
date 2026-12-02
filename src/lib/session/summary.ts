import { EXERCISES, type ExerciseId } from "../exercises/registry";

export interface RepRecord {
  /** Deepest primary angle reached in the rep. */
  minAngle: number | null;
  formScore?: number;
}

export interface SessionSummaryInput {
  exerciseId: ExerciseId;
  reps: number;
  durationSec: number;
  repLog: readonly RepRecord[];
}

export interface SessionSummary {
  exerciseId: ExerciseId;
  exerciseLabel: string;
  totalReps: number;
  /** Mean form score over reps that have one, or "—" if none do. */
  averageFormScore: number | "—";
  /** mm:ss */
  duration: string;
  /** Reps per minute (1 decimal), or "—" with no reps or no time. */
  repsPerMinute: number | "—";
  /** Mean deepest angle across reps (rounded), or "—". */
  averageMinAngle: number | "—";
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

const mean = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;

/** Pure: turns raw session data into display-ready summary values. */
export function summarizeSession(input: SessionSummaryInput): SessionSummary {
  const scores = input.repLog
    .map((r) => r.formScore)
    .filter((s): s is number => typeof s === "number");
  const angles = input.repLog
    .map((r) => r.minAngle)
    .filter((a): a is number => typeof a === "number");
  const minutes = input.durationSec / 60;

  return {
    exerciseId: input.exerciseId,
    exerciseLabel: EXERCISES[input.exerciseId].label,
    totalReps: input.reps,
    averageFormScore: scores.length ? Math.round(mean(scores)) : "—",
    duration: formatDuration(input.durationSec),
    repsPerMinute:
      input.reps > 0 && input.durationSec >= 1
        ? Math.round((input.reps / minutes) * 10) / 10
        : "—",
    averageMinAngle: angles.length ? Math.round(mean(angles)) : "—",
  };
}
