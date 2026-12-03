import { createBicepCurlTracker } from "./bicepCurl";
import { createPushupTracker } from "./pushup";
import { createSquatTracker } from "./squat";
import type { ExerciseTracker, TrackerOptions } from "./types";

export type ExerciseId = "squats" | "pushups" | "bicepCurls";

export interface SetupStep {
  title: string;
  body: string;
}

export interface ExerciseDefinition {
  label: string;
  /** Singular noun for copy like "Before your first squat". */
  noun: string;
  createTracker: (options?: TrackerOptions) => ExerciseTracker;
  /** One-line camera setup tip. */
  instructions: string;
  /** Which way the camera should see the body; drives the view badge. */
  landmarkSide: "side" | "front";
  /** Label for the primary angle card. */
  angleLabel: string;
  /** Badge text while the tracker reports tracking = true. */
  trackingLabel: string;
  /** State the tracker returns to between reps. */
  restState: string;
  /** States from which a return to rest is a silent reset, not a failed attempt. */
  silentAbortStates: readonly string[];
  /** Four onboarding steps. */
  steps: readonly SetupStep[];
}

export const EXERCISE_IDS: readonly ExerciseId[] = ["squats", "pushups", "bicepCurls"];

export const EXERCISES: Record<ExerciseId, ExerciseDefinition> = {
  squats: {
    label: "Squats",
    noun: "squat",
    createTracker: createSquatTracker,
    instructions: "Stand side-on about 2 m away.",
    landmarkSide: "side",
    angleLabel: "Knee angle",
    trackingLabel: "Legs visible",
    restState: "STANDING",
    silentAbortStates: [],
    steps: [
      { title: "Place your phone or laptop to the side.", body: "Put it on a table about hip height, facing sideways." },
      { title: "Stand about 2 metres away.", body: "Your head to ankles should fit in the frame." },
      { title: "When the workout opens, check the Legs visible badge.", body: "It turns green once hips, knees and ankles are tracked." },
      { title: "Do one slow squat to warm up.", body: "The coach counts reps once you have started." },
    ],
  },
  pushups: {
    label: "Push-ups",
    noun: "push-up",
    createTracker: createPushupTracker,
    instructions: "Place the camera at floor level, side-on.",
    landmarkSide: "side",
    angleLabel: "Elbow angle",
    trackingLabel: "Body visible",
    restState: "UP",
    silentAbortStates: ["DOWN"],
    steps: [
      { title: "Put your phone or laptop on the floor.", body: "Side-on to your mat, camera at floor level." },
      { title: "Set up about 2 metres away.", body: "Shoulders to ankles should fit in the frame." },
      { title: "When the workout opens, check the Body visible badge.", body: "It turns green once shoulders, elbows and wrists are tracked." },
      { title: "Do one slow push-up to warm up.", body: "The coach counts reps once you have started." },
    ],
  },
  bicepCurls: {
    label: "Bicep curls",
    noun: "curl",
    createTracker: createBicepCurlTracker,
    instructions: "Face the camera with one arm visible, elbow at your side.",
    landmarkSide: "front",
    angleLabel: "Elbow angle",
    trackingLabel: "Arm visible",
    restState: "EXTENDED",
    silentAbortStates: ["CURLING"],
    steps: [
      { title: "Face the camera.", body: "Put your phone or laptop at chest height, about 1.5 metres away." },
      { title: "Hold the weight at your side.", body: "Keep one arm fully in frame, elbow tucked in." },
      { title: "When the workout opens, check the Arm visible badge.", body: "It turns green once shoulder, elbow and wrist are tracked." },
      { title: "Do one slow curl to warm up.", body: "The coach counts reps once you have started." },
    ],
  },
};
