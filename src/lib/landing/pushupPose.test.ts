import { describe, expect, it } from "vitest";
import { BOTTOM_ANGLE, UP_ANGLE } from "../exercises/pushup";
import { FOREARM, REP_MS, UPPER_ARM, pushupPose, repDepth, repsCompleted } from "./pushupPose";

describe("landing push-up", () => {
  it("reaches the depth and lockout our real tracker asks for", () => {
    expect(pushupPose(0).elbowAngle).toBeGreaterThan(UP_ANGLE);
    expect(pushupPose(1).elbowAngle).toBeLessThan(BOTTOM_ANGLE);
  });

  it("keeps both arms' bone lengths and hands fixed through the rep", () => {
    for (let d = 0; d <= 1; d += 0.05) {
      const { near, far } = pushupPose(d);
      for (const arm of [near, far]) {
        expect(Math.hypot(arm.elbow.x - arm.shoulder.x, arm.elbow.y - arm.shoulder.y)).toBeCloseTo(UPPER_ARM, 3);
        expect(Math.hypot(arm.wrist.x - arm.elbow.x, arm.wrist.y - arm.elbow.y)).toBeCloseTo(FOREARM, 1);
      }
    }
  });

  it("loops without a jump and counts a rep once the arms are straight", () => {
    expect(repDepth(0)).toBe(repDepth(REP_MS));
    expect(repsCompleted(REP_MS * 0.9)).toBe(0);
    expect(repsCompleted(REP_MS * 0.93)).toBe(1);
    expect(repsCompleted(REP_MS * 1.5)).toBe(1);
  });
});
