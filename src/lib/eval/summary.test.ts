import { describe, expect, it } from "vitest";
import { createRepCounter } from "./counter";
import { summarize, toCsv, type ClipResult } from "./summary";

const clip = (over: Partial<ClipResult>): ClipResult => ({
  fileName: "a.mp4", exercise: "squats", expectedFull: 10, countedFull: 10, expectedPartial: 2, countedPartial: 2, ...over,
});

describe("summarize", () => {
  it("totals each exercise that has clips", () => {
    const totals = summarize([clip({}), clip({ countedFull: 7, countedPartial: 1 }), clip({ exercise: "pushups", expectedFull: 5, countedFull: 4, expectedPartial: 0, countedPartial: 1 })]);
    expect(totals).toEqual([
      { exercise: "squats", clips: 2, expectedFull: 20, countedFull: 17, expectedPartial: 4, countedPartial: 3, fullPercent: 85 },
      { exercise: "pushups", clips: 1, expectedFull: 5, countedFull: 4, expectedPartial: 0, countedPartial: 1, fullPercent: 80 },
    ]);
  });
  it("doesn't let extra reps in one clip hide misses in another", () => {
    const [t] = summarize([clip({ countedFull: 14 }), clip({ countedFull: 6 })]);
    expect(t.countedFull).toBe(20);
    expect(t.fullPercent).toBe(80);
  });
  it("has no percentage without expected full reps, and no rows without clips", () => {
    expect(summarize([clip({ expectedFull: 0, countedFull: 1 })])[0].fullPercent).toBeNull();
    expect(summarize([])).toEqual([]);
  });
});

it("writes only the name, exercise and four counts as CSV", () => {
  const extra = { ...clip({ fileName: '=x"y,z.mp4' }), landmarks: [1] };
  expect(toCsv([extra])).toBe('file_name,exercise,expected_full,counted_full,expected_partial,counted_partial\n"\'=x""y,z.mp4",squats,10,10,2,2');
});

it("counts full and partial reps with the live tracker", () => {
  const counter = createRepCounter("squats");
  let t = 0;
  for (const angle of [175, 130, 90, 130, 175, 130, 175]) {
    for (let i = 0; i < 20; i++) {
      const a = (angle * Math.PI) / 180;
      const landmarks = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }));
      landmarks[23] = { x: 0, y: -1, visibility: 1 };
      landmarks[25] = { x: 0, y: 0, visibility: 1 };
      landmarks[27] = { x: Math.sin(a), y: -Math.cos(a), visibility: 1 };
      counter.update(landmarks, (t += 33));
    }
  }
  expect(counter.counts()).toEqual({ full: 1, partial: 1 });
});
