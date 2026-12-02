// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PlanProvider, { usePlan } from "@/components/PlanProvider";
import { EXERCISE_IDS } from "@/lib/exercises/registry";
import { defaultPlan } from "@/lib/session/plan";

afterEach(cleanup);
const setup = () => renderHook(() => usePlan(), { wrapper: PlanProvider });

describe("plan context", () => {
  it("defaults match plan.ts for every exercise", () => {
    const { result } = setup();
    for (const id of EXERCISE_IDS) {
      act(() => result.current.selectExercise(id));
      expect(result.current.plan).toEqual(defaultPlan(id));
    }
  });

  it("keeps edits per exercise and selects the edited one", () => {
    const { result } = setup();
    act(() => result.current.setPlan({ ...defaultPlan("pushups"), repsTarget: 12 }));
    expect(result.current.exerciseId).toBe("pushups");
    act(() => result.current.selectExercise("squats"));
    expect(result.current.plan).toEqual(defaultPlan("squats"));
    act(() => result.current.selectExercise("pushups"));
    expect(result.current.plan.repsTarget).toBe(12);
  });

  it("hands out a start request only once", () => {
    const { result } = setup();
    expect(result.current.consumeStart()).toBe(false);
    result.current.requestStart();
    expect(result.current.consumeStart()).toBe(true);
    expect(result.current.consumeStart()).toBe(false);
  });
});
