import posthog from "posthog-js";
import type { ExerciseId } from "@/lib/exercises/registry";

/**
 * Every analytics event and its exact properties. Only event names, exercise
 * ids, counts and durations are allowed: never video, images or landmarks.
 * Keep docs/privacy.md in sync with this map.
 */
export interface AnalyticsEvents {
  workout_started: { exercise: ExerciseId };
  workout_ended: {
    exercise: ExerciseId;
    reps: number;
    duration_seconds: number;
    /** Average form score for the session, or null if the exercise doesn't score form. */
    form_score: number | null;
  };
  camera_permission_denied: Record<string, never>;
  model_load_failed: { delegate: "GPU" | "CPU" };
  /** A page showed a still instead of the 3D trainer. */
  trainer_model_fallback: Record<string, never>;
  exercise_switched: { from: ExerciseId; to: ExerciseId };
  onboarding_completed: Record<string, never>;
  onboarding_skipped: Record<string, never>;
  /** No food names or amounts, ever. */
  food_logged: Record<string, never>;
  daily_log_viewed: Record<string, never>;
}

export type AnalyticsEventName = keyof AnalyticsEvents;

const DEFAULT_HOST = "https://us.i.posthog.com";

// Read at call time (Next inlines NEXT_PUBLIC_* in client bundles; tests can set them).
const posthogKey = () => process.env.NEXT_PUBLIC_POSTHOG_KEY ?? "";
const posthogHost = () => process.env.NEXT_PUBLIC_POSTHOG_HOST || DEFAULT_HOST;

let initialized = false;

/** Initializes PostHog once, in the browser, if a key is configured. Returns whether it's active. */
export function initAnalytics(): boolean {
  if (initialized) return true;
  const key = posthogKey();
  if (!key || typeof window === "undefined") return false;

  posthog.init(key, {
    api_host: posthogHost(),
    autocapture: false,
    capture_pageview: true,
    capture_pageleave: false,
    disable_session_recording: true,
    disable_surveys: true,
    enable_heatmaps: false,
    capture_dead_clicks: false,
    capture_exceptions: false,
  });
  initialized = true;
  return true;
}

/** Sends a typed event. Does nothing when no PostHog key is configured. */
export function trackEvent<N extends AnalyticsEventName>(name: N, props: AnalyticsEvents[N]): void {
  if (!posthogKey()) return;
  initAnalytics();
  posthog.capture(name, props);
}

/** Test helper: forget initialization state between tests. */
export function resetAnalyticsForTests() {
  initialized = false;
}
