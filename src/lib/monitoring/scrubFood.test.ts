import { describe, expect, it } from "vitest";
import { scrubFood } from "./scrubFood";
import { sentryOptions } from "./sentryOptions";

const LEAKS = () => ({
  request: { url: "https://x.test/api/food/search?query=banana%20split", query_string: "query=banana" },
  breadcrumbs: [
    { category: "fetch", data: { url: "/api/food/search?query=banana", method: "GET" } },
    { category: "ui.click", message: 'li > button[aria-label="Remove Banana, raw"]' },
  ],
  attributes: { "url.query": { value: "?query=banana", type: "string" }, "url.full": { value: "https://x.test/api/food/search?query=banana", type: "string" } },
});

describe("food names in Sentry data", () => {
  it("are removed, and the rest is kept", () => {
    const event = scrubFood(LEAKS());
    expect(JSON.stringify(event)).not.toMatch(/banana/i);
    expect(event.breadcrumbs[0].data).toEqual({ url: "/api/food/search", method: "GET" });
    expect(event.breadcrumbs[1].message).toBe("li > button");
  });
  it("are removed from errors and performance spans by the shared options", () => {
    expect(JSON.stringify(sentryOptions.beforeSend(LEAKS()))).not.toMatch(/banana/i);
    expect(JSON.stringify(sentryOptions.beforeSendSpan(LEAKS()))).not.toMatch(/banana/i);
  });
  it("drops photo bodies and AI inputs, and turns their collection off", () => {
    const event = scrubFood({
      request: { method: "POST", data: "PHOTO" },
      attributes: { "http.request.body.data": "PHOTO", "gen_ai.input.messages": "PHOTO", "gen_ai.request.model": "m", "gen_ai.usage.output_tokens": 5 },
    });
    expect(event).toEqual({ request: { method: "POST" }, attributes: { "gen_ai.request.model": "m", "gen_ai.usage.output_tokens": 5 } });
    expect(sentryOptions.dataCollection).toMatchObject({ httpBodies: [], userInfo: false, stackFrameVariables: false, genAI: { inputs: false, outputs: false } });
  });
  it("leaves other data alone", () => {
    const event = { message: "WebGL lost", tags: { stage: "ui" }, count: 2, none: null };
    expect(scrubFood(structuredClone(event))).toEqual(event);
  });
});
