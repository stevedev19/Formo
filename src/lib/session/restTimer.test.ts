import { describe, expect, it } from "vitest";
import { createRestTimer } from "./restTimer";

describe("rest timer", () => {
  it("is idle until started", () => {
    expect(createRestTimer(60).tick(0)).toEqual({ phase: "idle", secondsLeft: 60 });
  });

  it("counts down from 60 s and reaches done at exactly 60 s", () => {
    const timer = createRestTimer(60);
    const t0 = 10_000;
    timer.start(t0);
    expect(timer.tick(t0)).toEqual({ phase: "resting", secondsLeft: 60 });
    expect(timer.tick(t0 + 250)).toEqual({ phase: "resting", secondsLeft: 60 }); // ceil
    expect(timer.tick(t0 + 1_000)).toEqual({ phase: "resting", secondsLeft: 59 });
    expect(timer.tick(t0 + 59_001)).toEqual({ phase: "resting", secondsLeft: 1 });
    expect(timer.tick(t0 + 60_000)).toEqual({ phase: "done", secondsLeft: 0 });
    expect(timer.tick(t0 + 61_000)).toEqual({ phase: "done", secondsLeft: 0 });
  });

  it("skip() moves to done immediately", () => {
    const timer = createRestTimer(60);
    timer.start(0);
    timer.skip();
    expect(timer.tick(1_000)).toEqual({ phase: "done", secondsLeft: 0 });
  });

  it("lands on the right value after a large time jump (throttled tab)", () => {
    const timer = createRestTimer(60);
    timer.start(0);
    expect(timer.tick(500).secondsLeft).toBe(60);
    // Background tab: no ticks for 41.3 s.
    expect(timer.tick(41_800)).toEqual({ phase: "resting", secondsLeft: 19 });
  });

  it("reset() changes the duration and returns to idle", () => {
    const timer = createRestTimer(60);
    timer.start(0);
    timer.skip();
    timer.reset(45);
    expect(timer.tick(5_000)).toEqual({ phase: "idle", secondsLeft: 45 });
    timer.start(5_000);
    expect(timer.tick(6_000).secondsLeft).toBe(44);
  });
});
