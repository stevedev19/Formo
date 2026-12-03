import { describe, expect, it } from "vitest";
import { EXERCISE_IDS } from "../exercises/registry";
import { PLAN_LIMITS, type PlanField } from "../session/plan";
import { levelsFor, SAMPLE_WEEK } from "./plans";

describe("landing plans", () => {
  it("all fit the editor's limits", () => {
    const plans = [
      ...SAMPLE_WEEK.flatMap((d) => d.plans),
      ...EXERCISE_IDS.flatMap((id) => levelsFor(id).map((l) => l.plan)),
    ];
    for (const plan of plans) {
      for (const field of Object.keys(PLAN_LIMITS) as PlanField[]) {
        const { min, max, step } = PLAN_LIMITS[field];
        expect(plan[field]).toBeGreaterThanOrEqual(min);
        expect(plan[field]).toBeLessThanOrEqual(max);
        expect((plan[field] - min) % step).toBe(0);
      }
    }
  });
});
