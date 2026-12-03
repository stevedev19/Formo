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
  /** What the header's exercise tabs call. */
  selectFromTabs: (id: ExerciseId) => void;
  /** A page handles the header's tabs while it's shown. Pass null when it goes away. */
  setTabHandler: (handler: ((id: ExerciseId) => void) | null) => void;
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
  const tabHandler = useRef<((id: ExerciseId) => void) | null>(null);

  const setPlan = useCallback((plan: SetPlan) => {
    setPlans((all) => ({ ...all, [plan.exercise]: plan }));
    setExerciseId(plan.exercise);
  }, []);
  const setTabHandler = useCallback((handler: ((id: ExerciseId) => void) | null) => {
    tabHandler.current = handler;
  }, []);
  const selectFromTabs = useCallback((id: ExerciseId) => {
    (tabHandler.current ?? setExerciseId)(id);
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
    () => ({ exerciseId, plan: plans[exerciseId], setPlan, selectExercise: setExerciseId, selectFromTabs, setTabHandler, requestStart, consumeStart }),
    [exerciseId, plans, setPlan, selectFromTabs, setTabHandler, requestStart, consumeStart],
  );
  return <PlanContext value={value}>{children}</PlanContext>;
}

export function usePlan(): PlanContextValue {
  const value = use(PlanContext);
  if (!value) throw new Error("usePlan must be used inside PlanProvider");
  return value;
}
