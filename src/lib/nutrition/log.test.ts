import { describe, expect, it } from "vitest";
import { addEntry, dayTotals, isExtremeDay, removeEntry, type DayLog, type FoodEntry } from "./log";

const entry = (id: string, grams: number, kcalPer100g = 200): FoodEntry => ({
  id, name: "Oats", kcalPer100g, proteinPer100g: 10, carbsPer100g: 30, fatPer100g: 4, grams, loggedAt: "2026-01-01T08:00:00.000Z",
});
const day = (...entries: FoodEntry[]): DayLog => ({ date: "2026-01-01", entries });

describe("food log", () => {
  it("scales every value by grams", () => {
    expect(dayTotals(day(entry("a", 50), entry("b", 150)))).toEqual({ kcal: 400, protein: 20, carbs: 60, fat: 8 });
    expect(dayTotals(day(entry("a", 25)))).toEqual({ kcal: 50, protein: 2.5, carbs: 7.5, fat: 1 });
  });
  it("totals an empty day as zero", () => {
    expect(dayTotals(day())).toEqual({ kcal: 0, protein: 0, carbs: 0, fat: 0 });
  });
  it("adds without changing the original", () => {
    const before = day(entry("a", 100));
    expect(addEntry(before, entry("b", 100)).entries.map((e) => e.id)).toEqual(["a", "b"]);
    expect(before.entries).toHaveLength(1);
  });
  it("removes only the matching id", () => {
    const before = day(entry("a", 100), entry("b", 100), entry("c", 100));
    expect(removeEntry(before, "b").entries.map((e) => e.id)).toEqual(["a", "c"]);
    expect(removeEntry(before, "missing").entries).toHaveLength(3);
    expect(before.entries).toHaveLength(3);
  });
  it("flags only days under 800 or over 5000 kcal, and never an empty day", () => {
    const at = (kcal: number) => isExtremeDay(day(entry("a", 100, kcal)));
    expect([799, 800, 5000, 5001].map(at)).toEqual([true, false, false, true]);
    expect(isExtremeDay(day())).toBe(false);
  });
});
