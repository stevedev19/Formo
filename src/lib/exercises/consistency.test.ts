import { describe, expect, it } from "vitest";
import type { Landmark } from "../pose/angles";
import { attemptOutcome, consistencyPercent, pushAttempt } from "./consistency";
import { createSquatTracker, type SquatSnapshot } from "./squat";

function frame(kneeDeg: number): Landmark[] {
  const f: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.9 }));
  const t = (kneeDeg * Math.PI) / 180;
  for (const [hip, knee, ankle] of [[23, 25, 27], [24, 26, 28]]) {
    f[knee] = { x: 0.5, y: 0.6, visibility: 0.9 };
    f[hip] = { x: 0.5, y: 0.4, visibility: 0.9 };
    f[ankle] = { x: 0.5 + 0.2 * Math.sin(t), y: 0.6 - 0.2 * Math.cos(t), visibility: 0.9 };
  }
  return f;
}

const ramp = (from: number, to: number) => {
  const out: number[] = [];
  const step = from < to ? 4 : -4;
  for (let a = from; step > 0 ? a <= to : a >= to; a += step) out.push(a);
  return out;
};
const hold = (a: number, n: number) => Array<number>(n).fill(a);
const rep = (depth: number) => [...ramp(170, depth), ...hold(depth, 5), ...ramp(depth, 170), ...hold(170, 10)];

describe("consistency", () => {
  it("is 0% with no attempts", () => {
    expect(consistencyPercent([])).toBe(0);
  });

  it("keeps only the last 10 attempts", () => {
    let history: boolean[] = [];
    for (let i = 0; i < 10; i++) history = pushAttempt(history, false);
    for (let i = 0; i < 5; i++) history = pushAttempt(history, true);
    expect(history).toHaveLength(10);
    expect(consistencyPercent(history)).toBe(50);
  });

  it("derives deep and shallow attempts from real tracker snapshots", () => {
    const tracker = createSquatTracker();
    let prev: SquatSnapshot | null = null;
    let history: boolean[] = [];
    let t = 0;
    for (const angle of [...hold(170, 10), ...rep(90), ...rep(130), ...rep(90)]) {
      const next = tracker.update(frame(angle), (t += 33));
      if (prev) {
        const outcome = attemptOutcome(prev, next, "STANDING");
        if (outcome !== null) history = pushAttempt(history, outcome);
      }
      prev = next;
    }
    expect(history).toEqual([true, false, true]);
    expect(consistencyPercent(history)).toBe(67);
  });
});
