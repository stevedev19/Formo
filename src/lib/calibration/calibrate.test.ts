// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { MIN_VISIBILITY, TOP_ANGLE, createSquatTracker } from "../exercises/squat";
import { calibrate, median, sampleFrame, standingAngle, type Calibration } from "./calibrate";
import { CALIBRATION_KEY, clearCalibration, loadCalibration, saveCalibration } from "./store";

const samples = (visible: number, total: number) =>
  Array.from({ length: total }, (_, i) => ({ angle: 170, visibility: i < visible ? 0.9 : 0.1 }));
const withKnee = (baseline: number | null, quality: "good" | "low" = "good"): Calibration => ({
  knee: { baseline, quality },
  elbow: { baseline: 165, quality: "good" },
});

describe("median", () => {
  it("takes the middle, or the mean of the two middle values", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([10, 9, 100])).toBe(10);
    expect(median([])).toBeNull();
  });
});

describe("calibrate", () => {
  it("is low quality at 59% visible and good at 60%", () => {
    expect(calibrate(samples(59, 100)).quality).toBe("low");
    expect(calibrate(samples(60, 100)).quality).toBe("good");
  });
  it("counts only samples above MIN_VISIBILITY", () => {
    expect(calibrate([{ angle: 170, visibility: MIN_VISIBILITY }]).quality).toBe("low");
    expect(calibrate([{ angle: 170, visibility: MIN_VISIBILITY + 0.01 }]).quality).toBe("good");
  });
  it("ignores angles from hidden joints, and handles no samples", () => {
    expect(calibrate([{ angle: 170, visibility: 1 }, { angle: 172, visibility: 1 }, { angle: 20, visibility: 0 }]).baseline).toBe(171);
    expect(calibrate([])).toEqual({ baseline: null, quality: "low" });
  });
  it("reads an empty frame as not visible", () => {
    expect(sampleFrame([]).knee.visibility).toBe(0);
  });
});

describe("standing angle", () => {
  it("follows the baseline within 10 degrees of the default", () => {
    expect(standingAngle(withKnee(175))).toBe(TOP_ANGLE);
    expect(standingAngle(withKnee(170))).toBe(TOP_ANGLE - 5);
    expect(standingAngle(withKnee(165))).toBe(TOP_ANGLE - 10);
    expect(standingAngle(withKnee(120))).toBe(TOP_ANGLE - 10);
    expect(standingAngle(withKnee(185))).toBe(TOP_ANGLE + 10);
    expect(standingAngle(withKnee(400))).toBe(TOP_ANGLE + 10);
  });
  it("stays at the default when skipped or low quality", () => {
    expect(standingAngle(null)).toBe(TOP_ANGLE);
    expect(standingAngle(withKnee(150, "low"))).toBe(TOP_ANGLE);
    expect(standingAngle({ ...withKnee(150), elbow: { baseline: 160, quality: "low" } })).toBe(TOP_ANGLE);
  });
});

describe("squat tracker", () => {
  /** Runs a squat that only comes back up to `top` degrees and returns the reps. */
  const repsFor = (top: number, options?: { standingAngle: number }) => {
    const tracker = createSquatTracker(options);
    let t = 0, reps = 0;
    for (const angle of [175, 130, 90, 120, top]) {
      for (let i = 0; i < 25; i++) {
        const a = (angle * Math.PI) / 180;
        const landmarks = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }));
        landmarks[23] = { x: 0, y: -1, visibility: 1 };
        landmarks[25] = { x: 0, y: 0, visibility: 1 };
        landmarks[27] = { x: Math.sin(a), y: -Math.cos(a), visibility: 1 };
        reps = tracker.update(landmarks, (t += 33)).reps;
      }
    }
    return reps;
  };
  it("uses the standing angle only to finish a rep, and the default without one", () => {
    expect(repsFor(156)).toBe(0);
    expect(repsFor(156, { standingAngle: 152 })).toBe(1);
    expect(repsFor(165)).toBe(1);
    expect(repsFor(165, { standingAngle: 168 })).toBe(0);
  });
});

describe("store", () => {
  beforeEach(() => clearCalibration());
  it("keeps the result in sessionStorage, and forgets it", () => {
    saveCalibration(withKnee(170));
    expect(JSON.parse(sessionStorage.getItem(CALIBRATION_KEY)!)).toEqual(withKnee(170));
    expect(loadCalibration()).toEqual(withKnee(170));
    clearCalibration();
    expect(loadCalibration()).toBeNull();
    expect(sessionStorage.getItem(CALIBRATION_KEY)).toBeNull();
  });
  it("ignores malformed data", () => {
    for (const bad of ["{", "1", '{"knee":{"baseline":"x","quality":"good"}}']) {
      sessionStorage.setItem(CALIBRATION_KEY, bad);
      expect(loadCalibration()).toBeNull();
    }
  });
});
