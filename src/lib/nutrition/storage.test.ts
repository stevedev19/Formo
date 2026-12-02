// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { dayKey, parseDay, readRawDay, readWeight, saveDay, saveWeight } from "./storage";

const entry = { id: "a", name: "Oats", kcalPer100g: 380, proteinPer100g: 13, carbsPer100g: 67, fatPer100g: 7, grams: 50, loggedAt: "x" };
afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("nutrition storage", () => {
  it("round-trips a day and removes an empty one", () => {
    const day = { date: "2026-01-02", entries: [entry] };
    expect(saveDay(day)).toBe(true);
    expect(parseDay(day.date, readRawDay(day.date))).toEqual(day);
    saveDay({ ...day, entries: [] });
    expect(localStorage.length).toBe(0);
  });
  it.each(["not json", "null", "[]", '{"entries":5}', '{"entries":[{"id":"a","grams":"50"}]}'])("ignores malformed text: %s", (raw) => {
    expect(parseDay("2026-01-02", raw).entries).toEqual([]);
  });
  it("uses the local calendar day", () => {
    expect(dayKey(new Date(2026, 0, 2, 23, 59))).toBe("2026-01-02");
  });
  it("keeps body weight within limits, and null when unset", () => {
    expect(readWeight()).toBeNull();
    saveWeight(82.5);
    expect(readWeight()).toBe(82.5);
    for (const bad of ["0", "9999", "abc", ""]) {
      localStorage.setItem("fitvision:body-weight-kg", bad);
      expect(readWeight()).toBeNull();
    }
  });
  it("keeps working when storage is blocked", () => {
    const blocked = () => { throw new Error("blocked"); };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(blocked);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked);
    expect(readRawDay("2026-01-03")).toBeNull();
    const day = { date: "2026-01-03", entries: [entry] };
    expect(saveDay(day)).toBe(false);
    expect(parseDay(day.date, readRawDay(day.date))).toEqual(day);
  });
});
