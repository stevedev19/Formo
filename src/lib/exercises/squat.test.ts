import { describe, expect, it } from "vitest";
import type { Landmark } from "../pose/angles";
import {
  FEEDBACK_GOOD,
  FEEDBACK_LOWER,
  FEEDBACK_STEP_BACK,
  createSquatTracker,
  type SquatSnapshot,
} from "./squat";

const FRAME_MS = 33;

/** 33 landmarks with both legs posed so the knee angle equals `kneeDeg`. */
function makeFrame(kneeDeg: number, visibility = 0.9): Landmark[] {
  const frame: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility }));
  const theta = (kneeDeg * Math.PI) / 180;
  const legs = [
    { hip: 23, knee: 25, ankle: 27, x: 0.45 },
    { hip: 24, knee: 26, ankle: 28, x: 0.55 },
  ];
  for (const leg of legs) {
    const knee = { x: leg.x, y: 0.6 };
    frame[leg.knee] = { ...knee, visibility };
    // Thigh points straight up from the knee.
    frame[leg.hip] = { x: knee.x, y: knee.y - 0.2, visibility };
    // Shin rotated `theta` away from the thigh direction.
    frame[leg.ankle] = {
      x: knee.x + 0.2 * Math.sin(theta),
      y: knee.y - 0.2 * Math.cos(theta),
      visibility,
    };
  }
  return frame;
}

function ramp(from: number, to: number, step: number): number[] {
  const out: number[] = [];
  const dir = Math.sign(to - from);
  for (let a = from; dir > 0 ? a <= to : a >= to; a += dir * step) out.push(a);
  return out;
}

const hold = (angle: number, frames: number) => Array<number>(frames).fill(angle);

/** Feeds angles at 33ms spacing and returns the final snapshot. */
function run(tracker: ReturnType<typeof createSquatTracker>, angles: number[], visibility = 0.9) {
  let snapshot: SquatSnapshot | undefined;
  let t = 0;
  for (const angle of angles) {
    snapshot = tracker.update(makeFrame(angle, visibility), t);
    t += FRAME_MS;
  }
  return snapshot!;
}

const fullRep = [...ramp(170, 90, 4), ...hold(90, 5), ...ramp(90, 170, 4), ...hold(170, 10)];

describe("squat tracker", () => {
  it("counts 3 full reps (170° → 90° → 170°)", () => {
    const tracker = createSquatTracker();
    const snapshot = run(tracker, [...hold(170, 10), ...fullRep, ...fullRep, ...fullRep]);
    expect(snapshot.reps).toBe(3);
    expect(snapshot.state).toBe("STANDING");
    expect(snapshot.feedback).toBe(FEEDBACK_GOOD);
    expect(snapshot.tracking).toBe(true);
  });

  it("does not count a shallow squat to 130° and asks to go lower", () => {
    const tracker = createSquatTracker();
    const snapshot = run(tracker, [
      ...hold(170, 10),
      ...ramp(170, 130, 4),
      ...hold(130, 5),
      ...ramp(130, 170, 4),
      ...hold(170, 10),
    ]);
    expect(snapshot.reps).toBe(0);
    expect(snapshot.state).toBe("STANDING");
    expect(snapshot.feedback).toBe(FEEDBACK_LOWER);
  });

  it("sets tracking to false when the legs have low visibility", () => {
    const tracker = createSquatTracker();
    const snapshot = run(tracker, hold(170, 5), 0.2);
    expect(snapshot.tracking).toBe(false);
    expect(snapshot.kneeAngle).toBeNull();
    expect(snapshot.feedback).toBe(FEEDBACK_STEP_BACK);
  });

  it("keeps the state machine state while tracking is lost", () => {
    const tracker = createSquatTracker();
    let t = 0;
    for (const a of [...hold(170, 5), ...ramp(170, 120, 5)]) {
      tracker.update(makeFrame(a), (t += FRAME_MS));
    }
    expect(tracker.update(makeFrame(120), (t += FRAME_MS)).state).toBe("DESCENDING");
    const lost = tracker.update(makeFrame(120, 0.1), (t += FRAME_MS));
    expect(lost.tracking).toBe(false);
    expect(lost.state).toBe("DESCENDING");
  });

  it("ignores single-frame spikes (needs stable frames)", () => {
    const tracker = createSquatTracker();
    const snapshot = run(tracker, [...hold(170, 10), 60, ...hold(170, 10)]);
    expect(snapshot.state).toBe("STANDING");
    expect(snapshot.reps).toBe(0);
    expect(snapshot.feedback).toBeNull();
  });

  it("reset() clears reps and feedback", () => {
    const tracker = createSquatTracker();
    run(tracker, [...hold(170, 10), ...fullRep]);
    tracker.reset();
    const snapshot = tracker.update(makeFrame(170), 0);
    expect(snapshot.reps).toBe(0);
    expect(snapshot.feedback).toBeNull();
  });
});
