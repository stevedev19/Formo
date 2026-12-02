import { describe, expect, it } from "vitest";
import { EXERCISE_IDS } from "../exercises/registry";
import * as curl from "../exercises/bicepCurl";
import * as squat from "../exercises/squat";
import { PLAN_LIMITS, type PlanField } from "../session/plan";
import { levelsFor, SAMPLE_WEEK } from "./plans";
import { standingPose } from "./standingPose";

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

describe("landing demo reps", () => {
  it("cover the range the squat tracker needs", () => {
    expect(standingPose("squats", 0).angle).toBeGreaterThan(squat.TOP_ANGLE);
    expect(standingPose("squats", 1).angle).toBeLessThan(squat.BOTTOM_ANGLE);
  });
  it("cover the range the curl tracker needs", () => {
    expect(standingPose("bicepCurls", 0).angle).toBeGreaterThan(curl.EXTENDED_ANGLE);
    expect(standingPose("bicepCurls", 1).angle).toBeLessThan(curl.TOP_ANGLE);
  });
});
