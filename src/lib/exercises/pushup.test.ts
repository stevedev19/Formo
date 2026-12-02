import { describe, expect, it } from "vitest";
import type { Landmark } from "../pose/angles";
import {
  FEEDBACK_GOOD,
  FEEDBACK_HIPS,
  FEEDBACK_IN_FRAME,
  createPushupTracker,
  type PushupSnapshot,
} from "./pushup";
import { FRAME_MS, blankFrame, fullRep, hold, ramp, setChain } from "./testFrames";

/** Side-on push-up: elbow angle `elbowDeg`, shoulder–hip–ankle angle `bodyDeg`. */
function frame(elbowDeg: number, bodyDeg = 175, visibility = 0.9): Landmark[] {
  const f = blankFrame(visibility);
  const sides = [
    { s: 11, e: 13, w: 15, h: 23, a: 27 },
    { s: 12, e: 14, w: 16, h: 24, a: 28 },
  ];
  for (const { s, e, w, h, a } of sides) {
    // Arm: shoulder above elbow, wrist rotated by the elbow angle.
    setChain(f, [s, e, w], elbowDeg, { x: 0.3, y: 0.5 }, visibility);
    // Body line: hip→shoulder points left; ankle rotated so the hip angle is bodyDeg.
    const shoulder = f[s];
    const hip = { x: shoulder.x + 0.25, y: shoulder.y };
    const t = (bodyDeg * Math.PI) / 180;
    f[h] = { ...hip, visibility };
    f[a] = { x: hip.x - 0.3 * Math.cos(t), y: hip.y + 0.3 * Math.sin(t), visibility };
  }
  return f;
}

function run(angles: number[], opts: { body?: number; visibility?: number } = {}) {
  const tracker = createPushupTracker();
  let snap: PushupSnapshot | undefined;
  angles.forEach((angle, i) => {
    snap = tracker.update(frame(angle, opts.body, opts.visibility), i * FRAME_MS);
  });
  return snap!;
}

describe("push-up tracker", () => {
  it("counts 3 full reps (170° → 80° → 170°)", () => {
    const snap = run([...hold(170, 10), ...fullRep(170, 80), ...fullRep(170, 80), ...fullRep(170, 80)]);
    expect(snap.reps).toBe(3);
    expect(snap.state).toBe("UP");
    expect(snap.feedback).toBe(FEEDBACK_GOOD);
    expect(snap.primaryAngle).toBeGreaterThan(160);
    expect(snap.formScore).toBeNull();
  });

  it("resets silently when a rep never reaches the bottom", () => {
    const snap = run([...hold(170, 10), ...ramp(170, 110), ...hold(110, 5), ...ramp(110, 170), ...hold(170, 10)]);
    expect(snap.reps).toBe(0);
    expect(snap.state).toBe("UP");
    expect(snap.feedback).toBeNull();
  });

  it("warns about sagging hips, even mid-rep, and still counts reps", () => {
    const tracker = createPushupTracker();
    let t = 0;
    let midRep: PushupSnapshot | undefined;
    for (const a of [...hold(170, 10), ...ramp(170, 80)]) {
      midRep = tracker.update(frame(a, 140), (t += FRAME_MS));
    }
    expect(midRep!.state).not.toBe("UP");
    expect(midRep!.feedback).toBe(FEEDBACK_HIPS);
    expect(midRep!.bodyAngle).toBeLessThan(155);
  });

  it("clears the hips warning once the body is straight again", () => {
    const tracker = createPushupTracker();
    let t = 0;
    let snap: PushupSnapshot | undefined;
    for (const body of [...hold(140, 10), ...hold(178, 15)]) {
      snap = tracker.update(frame(170, body), (t += FRAME_MS));
    }
    expect(snap!.feedback).toBeNull();
  });

  it("sets tracking false with low upper-body visibility", () => {
    const snap = run(hold(170, 5), { visibility: 0.2 });
    expect(snap.tracking).toBe(false);
    expect(snap.primaryAngle).toBeNull();
    expect(snap.feedback).toBe(FEEDBACK_IN_FRAME);
  });
});
