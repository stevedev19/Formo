import { EXERCISES, type ExerciseId } from "../exercises/registry";

export interface SetPlan {
  exercise: ExerciseId;
  setsTarget: number;
  repsTarget: number;
  restSeconds: number;
}

export interface PlanProgress {
  /** 1-based, capped at setsTarget. */
  currentSet: number;
  repsThisSet: number;
  /** The current set has reached its rep target. */
  setsComplete: boolean;
  /** Every planned set is done. */
  planComplete: boolean;
  repsRemainingThisSet: number;
}

/** Editor limits for each plan field. */
export const PLAN_LIMITS = {
  setsTarget: { min: 1, max: 5, step: 1 },
  repsTarget: { min: 4, max: 20, step: 1 },
  restSeconds: { min: 15, max: 120, step: 15 },
} as const;

export type PlanField = keyof typeof PLAN_LIMITS;

const DEFAULTS: Record<ExerciseId, Omit<SetPlan, "exercise">> = {
  squats: { setsTarget: 3, repsTarget: 10, restSeconds: 60 },
  pushups: { setsTarget: 3, repsTarget: 8, restSeconds: 60 },
  bicepCurls: { setsTarget: 3, repsTarget: 10, restSeconds: 45 },
};

export function defaultPlan(exercise: ExerciseId): SetPlan {
  return { exercise, ...DEFAULTS[exercise] };
}

export function planProgress(
  plan: SetPlan,
  totalRepsThisSet: number,
  completedSets: number
): PlanProgress {
  const repsThisSet = Math.max(0, totalRepsThisSet);
  return {
    currentSet: Math.min(completedSets + 1, plan.setsTarget),
    repsThisSet,
    setsComplete: repsThisSet >= plan.repsTarget,
    planComplete: completedSets >= plan.setsTarget,
    repsRemainingThisSet: Math.max(0, plan.repsTarget - repsThisSet),
  };
}

/** Steps one field up (+1) or down (-1), clamped to PLAN_LIMITS. */
export function adjustPlan(plan: SetPlan, field: PlanField, direction: 1 | -1): SetPlan {
  const { min, max, step } = PLAN_LIMITS[field];
  const value = Math.min(max, Math.max(min, plan[field] + direction * step));
  return { ...plan, [field]: value };
}

/** "3 sets of 10 squats, 60 seconds rest." */
export function describePlan(plan: SetPlan): string {
  const sets = `${plan.setsTarget} ${plan.setsTarget === 1 ? "set" : "sets"}`;
  const exercise = EXERCISES[plan.exercise].label.toLowerCase();
  return `${sets} of ${plan.repsTarget} ${exercise}, ${plan.restSeconds} seconds rest.`;
}
