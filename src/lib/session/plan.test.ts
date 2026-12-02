import { describe, expect, it } from "vitest";
import { adjustPlan, defaultPlan, describePlan, planProgress, type SetPlan } from "./plan";

const plan: SetPlan = { exercise: "squats", setsTarget: 3, repsTarget: 10, restSeconds: 60 };

describe("planProgress", () => {
  it("reports mid-set progress", () => {
    expect(planProgress(plan, 6, 1)).toEqual({
      currentSet: 2,
      repsThisSet: 6,
      setsComplete: false,
      planComplete: false,
      repsRemainingThisSet: 4,
    });
  });

  it("marks the set complete at the rep target", () => {
    const p = planProgress(plan, 10, 0);
    expect(p.setsComplete).toBe(true);
    expect(p.planComplete).toBe(false);
    expect(p.repsRemainingThisSet).toBe(0);
  });

  it("marks the plan complete once all sets are done", () => {
    expect(planProgress(plan, 0, 3).planComplete).toBe(true);
  });

  it("caps the current set at the set target", () => {
    expect(planProgress(plan, 0, 3).currentSet).toBe(3);
    expect(planProgress(plan, 0, 7).currentSet).toBe(3);
  });

  it("never reports negative reps", () => {
    expect(planProgress(plan, -2, 0).repsThisSet).toBe(0);
  });
});

describe("defaultPlan", () => {
  it("uses the per-exercise defaults", () => {
    expect(defaultPlan("squats")).toEqual({ exercise: "squats", setsTarget: 3, repsTarget: 10, restSeconds: 60 });
    expect(defaultPlan("pushups")).toEqual({ exercise: "pushups", setsTarget: 3, repsTarget: 8, restSeconds: 60 });
    expect(defaultPlan("bicepCurls")).toEqual({ exercise: "bicepCurls", setsTarget: 3, repsTarget: 10, restSeconds: 45 });
  });
});

describe("adjustPlan / describePlan", () => {
  it("steps within limits", () => {
    expect(adjustPlan(plan, "restSeconds", 1).restSeconds).toBe(75);
    expect(adjustPlan({ ...plan, setsTarget: 5 }, "setsTarget", 1).setsTarget).toBe(5);
    expect(adjustPlan({ ...plan, repsTarget: 4 }, "repsTarget", -1).repsTarget).toBe(4);
    expect(adjustPlan({ ...plan, restSeconds: 15 }, "restSeconds", -1).restSeconds).toBe(15);
  });

  it("describes the plan as a sentence", () => {
    expect(describePlan(plan)).toBe("3 sets of 10 squats, 60 seconds rest.");
    expect(describePlan({ ...defaultPlan("pushups"), setsTarget: 1 })).toBe("1 set of 8 push-ups, 60 seconds rest.");
  });
});
