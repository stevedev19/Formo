import { describe, expect, it } from "vitest";
import { angleAt, smooth } from "./angles";

describe("angleAt", () => {
  it("returns ~180 for collinear points", () => {
    expect(angleAt({ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 })).toBeCloseTo(180);
  });

  it("returns ~90 for a right angle", () => {
    expect(angleAt({ x: 1, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 1 })).toBeCloseTo(90);
  });

  it("stays within 0–180 for reflex configurations", () => {
    // 270° measured one way is 90° the short way round.
    expect(angleAt({ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 })).toBeCloseTo(90);
    expect(angleAt({ x: -1, y: -0.01 }, { x: 0, y: 0 }, { x: -1, y: 0.01 })).toBeLessThan(5);
  });
});

describe("smooth", () => {
  it("returns next when prev is null", () => {
    expect(smooth(null, 42)).toBe(42);
  });

  it("blends with the default alpha of 0.4", () => {
    expect(smooth(100, 50)).toBeCloseTo(80);
  });
});
