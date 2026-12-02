import * as Sentry from "@sentry/nextjs";
import type { ExerciseId } from "@/lib/exercises/registry";

/** Where an error came from in the camera / detection pipeline. */
export type ErrorStage = "model_load" | "camera_permission" | "frame_detect" | "ui";

/**
 * Reports an error to Sentry tagged with its stage and the active exercise.
 * Never pass landmarks, frames or other pose data as context here.
 */
export function reportError(error: unknown, stage: ErrorStage, exercise?: ExerciseId) {
  Sentry.captureException(error, {
    tags: { stage, ...(exercise ? { exercise } : {}) },
  });
}

/** Keeps the active exercise on every later event, including UI errors. */
export function setErrorExercise(exercise: ExerciseId) {
  Sentry.setTag("exercise", exercise);
}
