import { describe, expect, it } from "vitest";
import { estimateWorkoutKcal } from "./energy";

describe("estimateWorkoutKcal", () => {
  it("gives about 175 kcal for 30 minutes of squats at 70 kg", () => {
    expect(estimateWorkoutKcal({ exercise: "squats", durationSeconds: 1800, bodyWeightKg: 70 })).toBeCloseTo(175);
  });
  it("uses 70 kg when no weight is set", () => {
    for (const bodyWeightKg of [undefined, null]) {
      expect(estimateWorkoutKcal({ exercise: "squats", durationSeconds: 1800, bodyWeightKg })).toBeCloseTo(175);
    }
  });
  it("uses each exercise's MET and scales with weight and time", () => {
    const hour = (exercise: "pushups" | "bicepCurls") => estimateWorkoutKcal({ exercise, durationSeconds: 3600, bodyWeightKg: 80 });
    expect(hour("pushups")).toBeCloseTo(304);
    expect(hour("bicepCurls")).toBeCloseTo(280);
    expect(estimateWorkoutKcal({ exercise: "squats", durationSeconds: 0 })).toBe(0);
  });
});
