import { describe, expect, it } from "vitest";
import { EXERCISES, EXERCISE_IDS } from "./registry";
import { blankFrame } from "./testFrames";

describe("exercise registry", () => {
  it("defines every exercise id", () => {
    expect(Object.keys(EXERCISES).sort()).toEqual([...EXERCISE_IDS].sort());
  });

  it.each(EXERCISE_IDS)("%s creates a tracker that returns the shared snapshot shape", (id) => {
    const def = EXERCISES[id];
    const tracker = def.createTracker();
    const snap = tracker.update(blankFrame(0.1), 0);
    expect(snap).toMatchObject({
      state: def.restState,
      reps: 0,
      primaryAngle: null,
      tracking: false,
      formScore: null,
    });
    expect(def.instructions.length).toBeGreaterThan(0);
    expect(def.steps).toHaveLength(4);
    tracker.reset();
  });
});
