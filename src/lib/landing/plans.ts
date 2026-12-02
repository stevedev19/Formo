/** Suggested plans shown on the landing page. Every plan fits PLAN_LIMITS. */
import type { ExerciseId } from "../exercises/registry";
import { defaultPlan, type SetPlan } from "../session/plan";

const plan = (exercise: ExerciseId, setsTarget: number, repsTarget: number, restSeconds: number): SetPlan => ({
  exercise, setsTarget, repsTarget, restSeconds,
});

export const SAMPLE_WEEK: readonly { day: string; focus: string; plans: readonly SetPlan[] }[] = [
  { day: "Mon", focus: "Legs", plans: [plan("squats", 3, 10, 60)] },
  { day: "Tue", focus: "Push", plans: [plan("pushups", 3, 8, 60)] },
  { day: "Wed", focus: "Arms", plans: [plan("bicepCurls", 3, 10, 45)] },
  { day: "Thu", focus: "Rest", plans: [] },
  { day: "Fri", focus: "Full body", plans: [plan("squats", 3, 12, 60), plan("pushups", 3, 8, 60), plan("bicepCurls", 3, 10, 45)] },
  { day: "Sat", focus: "Light", plans: [plan("squats", 2, 8, 90), plan("pushups", 2, 6, 90)] },
  { day: "Sun", focus: "Rest", plans: [] },
];

export interface Level {
  name: string;
  plan: SetPlan;
}

/** Easy, the app's own default, and hard, for one exercise. */
export function levelsFor(exercise: ExerciseId): readonly [Level, Level, Level] {
  const base = defaultPlan(exercise);
  return [
    { name: "Starter", plan: { ...base, setsTarget: 2, repsTarget: base.repsTarget - 2, restSeconds: 90 } },
    { name: "Builder", plan: base },
    { name: "Strong", plan: { ...base, setsTarget: 5, repsTarget: base.repsTarget + 2, restSeconds: 45 } },
  ];
}

export const totalReps = (p: SetPlan) => p.setsTarget * p.repsTarget;
