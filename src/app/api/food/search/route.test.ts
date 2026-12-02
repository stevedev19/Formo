import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const KEY = "test-key-not-real";
const fetchMock = vi.fn();
const search = async (query?: string) => {
  const url = new URL("http://localhost/api/food/search");
  if (query !== undefined) url.searchParams.set("query", query);
  const response = await GET(new NextRequest(url));
  const text = await response.text();
  expect(text).not.toContain(KEY);
  expect(JSON.stringify([...response.headers])).not.toContain(KEY);
  expect(response.status).toBe(200);
  return JSON.parse(text);
};
const nutrients = (...skip: number[]) =>
  [[1008, 52], [1003, 0.3], [1005, 14], [1004, 0.2], [1062, 218]]
    .filter(([id]) => !skip.includes(id))
    .map(([nutrientId, value]) => ({ nutrientId, value }));

beforeEach(() => {
  vi.stubEnv("USDA_API_KEY", KEY);
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("food search route", () => {
  it.each([undefined, "", "   "])("returns an empty list without calling USDA for query %j", async (query) => {
    expect(await search(query)).toEqual({ foods: [] });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns only the trimmed fields, and skips foods with a missing value", async () => {
    fetchMock.mockResolvedValue(Response.json({
      api_key: KEY,
      foods: [
        { fdcId: 1, description: "Apple, raw", brandOwner: KEY, foodNutrients: nutrients() },
        { fdcId: 2, description: "No fat value", foodNutrients: nutrients(1004) },
        { fdcId: "3", description: "Bad id", foodNutrients: nutrients() },
        null,
      ],
    }));
    expect(await search("apple")).toEqual({
      foods: [{ fdcId: 1, description: "Apple, raw", kcalPer100g: 52, proteinPer100g: 0.3, carbsPer100g: 14, fatPer100g: 0.2 }],
    });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.nal.usda.gov/fdc/v1/foods/search");
    expect(init.headers["X-Api-Key"]).toBe(KEY);
  });

  it("limits the query to 100 characters", async () => {
    fetchMock.mockResolvedValue(Response.json({ foods: [] }));
    await search("a".repeat(250));
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).query).toBe("a".repeat(100));
  });

  it.each([
    ["an error status", () => fetchMock.mockResolvedValue(new Response(`bad key ${KEY}`, { status: 403 }))],
    ["a network error", () => fetchMock.mockRejectedValue(new Error(`failed with ${KEY}`))],
    ["invalid JSON", () => fetchMock.mockResolvedValue(new Response("<html>"))],
    ["no key configured", () => vi.stubEnv("USDA_API_KEY", "")],
  ])("returns an empty list and a friendly message on %s", async (_, arrange) => {
    arrange();
    const body = await search("apple");
    expect(body.foods).toEqual([]);
    expect(body.message).toMatch(/isn’t available right now/);
  });
});
