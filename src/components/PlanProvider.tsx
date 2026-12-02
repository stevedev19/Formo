"use client";

import { createContext, use, useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import type { ExerciseId } from "@/lib/exercises/registry";
import { defaultPlan, type SetPlan } from "@/lib/session/plan";

interface PlanContextValue {
  exerciseId: ExerciseId;
  /** The selected exercise's plan (sets, reps, rest). */
  plan: SetPlan;
  /** Saves a plan and selects its exercise. */
  setPlan: (plan: SetPlan) => void;
  selectExercise: (id: ExerciseId) => void;
  /** Call from a Start button: the next visit to /workout starts the camera right away. */
  requestStart: () => void;
  /** True once after requestStart(). A direct visit to /workout never turns the camera on by itself. */
  consumeStart: () => boolean;
}

const PlanContext = createContext<PlanContextValue | null>(null);

export default function PlanProvider({ children }: { children: ReactNode }) {
  const [exerciseId, setExerciseId] = useState<ExerciseId>("squats");
  const [plans, setPlans] = useState<Record<ExerciseId, SetPlan>>(() => ({
    squats: defaultPlan("squats"),
    pushups: defaultPlan("pushups"),
    bicepCurls: defaultPlan("bicepCurls"),
  }));
  const startRequested = useRef(false);

  const setPlan = useCallback((plan: SetPlan) => {
    setPlans((all) => ({ ...all, [plan.exercise]: plan }));
    setExerciseId(plan.exercise);
  }, []);
  const requestStart = useCallback(() => {
    startRequested.current = true;
  }, []);
  const consumeStart = useCallback(() => {
    const requested = startRequested.current;
    startRequested.current = false;
    return requested;
  }, []);

  const value = useMemo(
    () => ({ exerciseId, plan: plans[exerciseId], setPlan, selectExercise: setExerciseId, requestStart, consumeStart }),
    [exerciseId, plans, setPlan, requestStart, consumeStart],
  );
  return <PlanContext value={value}>{children}</PlanContext>;
}

export function usePlan(): PlanContextValue {
  const value = use(PlanContext);
  if (!value) throw new Error("usePlan must be used inside PlanProvider");
  return value;
}
