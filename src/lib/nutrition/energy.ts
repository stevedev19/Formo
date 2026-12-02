import type { ExerciseId } from "../exercises/registry";

/** Metabolic equivalents: rough averages for continuous effort. */
export const MET: Record<ExerciseId, number> = { squats: 5.0, pushups: 3.8, bicepCurls: 3.5 };
export const DEFAULT_WEIGHT_KG = 70;

/** A rough estimate: MET × weight in kg × hours. */
export function estimateWorkoutKcal({
  exercise,
  durationSeconds,
  bodyWeightKg,
}: {
  exercise: ExerciseId;
  durationSeconds: number;
  bodyWeightKg?: number | null;
}): number {
  return MET[exercise] * (bodyWeightKg ?? DEFAULT_WEIGHT_KG) * (durationSeconds / 3600);
}
