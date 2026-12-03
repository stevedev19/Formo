import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const create = vi.hoisted(() => vi.fn());
vi.mock("@anthropic-ai/sdk", () => {
  class RateLimitError extends Error {}
  return { default: class { static RateLimitError = RateLimitError; beta = { messages: { create } }; } };
});

const KEY = "test-key-not-real";
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3]);
const EGG = { name: "Egg", grams: 50, kcalPer100g: 155, proteinPer100g: 13, carbsPer100g: 1, fatPer100g: 11, x: 0.5, y: 0.5 };
const answer = (foods: unknown, stop_reason = "end_turn") => ({ stop_reason, content: [{ type: "text", text: JSON.stringify({ foods }) }] });

async function scan({ body = JPEG as Uint8Array<ArrayBuffer>, headers = {} as Record<string, string> } = {}) {
  const { POST } = await import("./route");
  const response = await POST(
    new NextRequest("http://localhost/api/food/scan", {
      method: "POST",
      body,
      headers: { "content-type": "image/jpeg", "sec-fetch-site": "same-origin", ...headers },
    }),
  );
  const text = await response.text();
  expect(text).not.toContain(KEY);
  return { status: response.status, body: JSON.parse(text) };
}

beforeEach(() => {
  vi.resetModules(); // fresh rate limits
  vi.stubEnv("ANTHROPIC_API_KEY", KEY);
  create.mockReset().mockResolvedValue(answer([EGG]));
});
afterEach(() => vi.unstubAllEnvs());

describe("food scan route", () => {
  it("returns the foods and sends only the photo and the prompt", async () => {
    expect(await scan()).toEqual({ status: 200, body: { foods: [EGG] } });
    const [params] = create.mock.calls[0];
    expect(params.messages[0].content[0].source.data).toBe(Buffer.from(JPEG).toString("base64"));
    expect(params.messages[0].content).toHaveLength(2);
  });
  it.each([
    ["another site", 403, { headers: { "sec-fetch-site": "cross-site" } }],
    ["no origin information", 403, { headers: { "sec-fetch-site": "" } }],
    ["another type", 415, { headers: { "content-type": "text/html" } }],
    ["something that isn’t a JPEG", 415, { body: new Uint8Array([1, 2, 3]) }],
    ["a huge photo", 413, { body: new Uint8Array(1_500_001) }],
  ])("refuses %s without calling the AI", async (_, status, request) => {
    const result = await scan(request);
    expect(result.status).toBe(status);
    expect(result.body.foods).toEqual([]);
    expect(result.body.message).toBeTruthy();
    expect(create).not.toHaveBeenCalled();
  });
  it("is off without a key", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    expect((await scan()).status).toBe(503);
    expect(create).not.toHaveBeenCalled();
  });
  it("limits each visitor", async () => {
    for (let i = 0; i < 10; i++) expect((await scan()).status).toBe(200);
    expect((await scan()).status).toBe(429);
    expect((await scan({ headers: { "x-forwarded-for": "203.0.113.9" } })).status).toBe(200);
  });
  it.each([
    ["a refusal", () => create.mockResolvedValue(answer([], "refusal"))],
    ["a cut-off answer", () => create.mockResolvedValue(answer([EGG], "max_tokens"))],
    ["an error", () => create.mockRejectedValue(new Error(`failed ${KEY}`))],
    ["invalid JSON", () => create.mockResolvedValue({ stop_reason: "end_turn", content: [{ type: "text", text: "{" }] })],
  ])("gives a friendly message on %s", async (_, arrange) => {
    arrange();
    const result = await scan();
    expect(result.status).toBe(502);
    expect(result.body.message).toMatch(/search for the food instead/);
  });
});
