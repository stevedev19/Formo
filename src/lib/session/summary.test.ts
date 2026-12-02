import { describe, expect, it } from "vitest";
import { formatDuration, summarizeSession } from "./summary";

describe("summarizeSession", () => {
  it("averages form scores and angles", () => {
    const s = summarizeSession({
      exerciseId: "bicepCurls",
      reps: 3,
      durationSec: 90,
      repLog: [
        { minAngle: 40, formScore: 100 },
        { minAngle: 50, formScore: 80 },
        { minAngle: 45, formScore: 80 },
      ],
    });
    expect(s).toEqual({
      exerciseId: "bicepCurls",
      exerciseLabel: "Bicep curls",
      totalReps: 3,
      averageFormScore: 87,
      duration: "01:30",
      repsPerMinute: 2,
      averageMinAngle: 45,
    });
  });

  it("shows — for form score when no rep has one", () => {
    const s = summarizeSession({
      exerciseId: "squats",
      reps: 2,
      durationSec: 30,
      repLog: [{ minAngle: 90 }, { minAngle: 84 }],
    });
    expect(s.averageFormScore).toBe("—");
    expect(s.averageMinAngle).toBe(87);
  });

  it("handles an empty session", () => {
    const s = summarizeSession({ exerciseId: "pushups", reps: 0, durationSec: 0, repLog: [] });
    expect(s.totalReps).toBe(0);
    expect(s.averageFormScore).toBe("—");
    expect(s.repsPerMinute).toBe("—");
    expect(s.averageMinAngle).toBe("—");
    expect(s.duration).toBe("00:00");
  });

  it("formats durations as mm:ss", () => {
    expect(formatDuration(5)).toBe("00:05");
    expect(formatDuration(754.9)).toBe("12:34");
  });
});
