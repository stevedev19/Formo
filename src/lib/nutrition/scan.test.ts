import { describe, expect, it } from "vitest";
import { cleanFoods, MAX_FOODS, tagPosition, type ScannedFood } from "./scan";

const egg: ScannedFood = { name: "Boiled egg", grams: 50, kcalPer100g: 155, proteinPer100g: 13, carbsPer100g: 1, fatPer100g: 11, x: 0.5, y: 0.5 };

describe("cleanFoods", () => {
  it("keeps plausible foods and only the known fields", () => {
    expect(cleanFoods({ foods: [{ ...egg, note: "extra" }] })).toEqual([egg]);
  });
  it.each([
    ["no name", { ...egg, name: " " }],
    ["negative", { ...egg, kcalPer100g: -1 }],
    ["impossible energy", { ...egg, kcalPer100g: 5000 }],
    ["zero grams", { ...egg, grams: 0 }],
    ["text number", { ...egg, grams: "50" }],
    ["off the photo", { ...egg, x: 2 }],
  ])("drops a food with %s", (_, food) => {
    expect(cleanFoods({ foods: [food, egg] })).toEqual([egg]);
  });
  it.each([null, undefined, "x", {}, { foods: "x" }, { foods: [null, 3] }])("survives a malformed answer: %j", (answer) => {
    expect(cleanFoods(answer)).toEqual([]);
  });
  it("limits how many foods and how long a name", () => {
    const many = cleanFoods({ foods: Array(30).fill({ ...egg, name: "a".repeat(500) }) });
    expect(many).toHaveLength(MAX_FOODS);
    expect(many[0].name).toHaveLength(80);
  });
});

describe("tagPosition", () => {
  it("keeps the centre, follows the crop, and stays inside", () => {
    expect(tagPosition({ x: 0.5, y: 0.5 }, 4 / 3, 9 / 16)).toEqual({ left: 50, top: 50 });
    // A square photo in a half-as-wide frame shows only its middle half.
    expect(tagPosition({ x: 0.4, y: 0.5 }, 1, 0.5)).toEqual({ left: expect.closeTo(30), top: 50 });
    expect(tagPosition({ x: 0, y: 1 }, 1, 0.5)).toEqual({ left: 20, top: 74 });
  });
});
