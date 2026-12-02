import { describe, expect, it } from "vitest";
import type { Landmark } from "../pose/angles";
import {
  FEEDBACK_EXTEND,
  FEEDBACK_GOOD,
  FEEDBACK_IN_FRAME,
  FEEDBACK_SWING,
  createBicepCurlTracker,
  type CurlSnapshot,
} from "./bicepCurl";
import { FRAME_MS, blankFrame, fullRep, hold, ramp, setChain } from "./testFrames";

/** Front-facing arm: elbow angle `deg`, shoulder at x = `shoulderX`. */
function frame(deg: number, shoulderX = 0.4, visibility = 0.9): Landmark[] {
  const f = blankFrame(visibility);
  // Only the left arm is visible; the right arm is hidden so the side is stable.
  setChain(f, [11, 13, 15], deg, { x: shoulderX, y: 0.5 }, visibility);
  setChain(f, [12, 14, 16], deg, { x: 0.7, y: 0.5 }, 0.1);
  return f;
}

function feed(angles: number[], shoulderX: (i: number) => number = () => 0.4, visibility = 0.9) {
  const tracker = createBicepCurlTracker();
  const snaps: CurlSnapshot[] = [];
  angles.forEach((a, i) => snaps.push(tracker.update(frame(a, shoulderX(i), visibility), i * FRAME_MS)));
  return snaps;
}

describe("bicep curl tracker", () => {
  it("counts 3 full curls (165° → 45° → 165°) with a perfect form score", () => {
    const snaps = feed([...hold(165, 10), ...fullRep(165, 45), ...fullRep(165, 45), ...fullRep(165, 45)]);
    const last = snaps.at(-1)!;
    expect(last.reps).toBe(3);
    expect(last.state).toBe("EXTENDED");
    expect(last.feedback).toBe(FEEDBACK_GOOD);
    expect(last.formScore).toBe(100);
  });

  it("counts a swinging rep but flags it and lowers the form score", () => {
    const angles = [...hold(165, 10), ...fullRep(165, 45)];
    // Shoulder drifts 12% of the frame width during the rep.
    const snaps = feed(angles, (i) => (i > 15 && i < 50 ? 0.52 : 0.4));
    const last = snaps.at(-1)!;
    expect(last.reps).toBe(1);
    expect(last.feedback).toBe(FEEDBACK_SWING);
    expect(last.formScore).toBe(80);
  });

  it("does not count a curl that is not lowered all the way", () => {
    // Curl up, lower only to 120°, curl up again, then lower fully.
    const angles = [
      ...hold(165, 10),
      ...ramp(165, 45),
      ...hold(45, 5),
      ...ramp(45, 120),
      ...hold(120, 5),
      ...ramp(120, 45),
      ...hold(45, 5),
    ];
    const snaps = feed(angles);
    const atTop = snaps.at(-1)!;
    expect(atTop.reps).toBe(0);
    expect(atTop.feedback).toBe(FEEDBACK_EXTEND);

    // Finishing the second curl with full extension counts one rep.
    const finished = feed([...angles, ...ramp(45, 165), ...hold(165, 10)]).at(-1)!;
    expect(finished.reps).toBe(1);
  });

  it("resets silently when a curl never reaches the top", () => {
    const last = feed([...hold(165, 10), ...ramp(165, 100), ...hold(100, 5), ...ramp(100, 165), ...hold(165, 10)]).at(-1)!;
    expect(last.reps).toBe(0);
    expect(last.state).toBe("EXTENDED");
    expect(last.feedback).toBeNull();
  });

  it("sets tracking false with low arm visibility", () => {
    const last = feed(hold(165, 5), () => 0.4, 0.2).at(-1)!;
    expect(last.tracking).toBe(false);
    expect(last.feedback).toBe(FEEDBACK_IN_FRAME);
  });
});
