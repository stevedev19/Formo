import { describe, expect, it } from "vitest";
import { filterSentryEvent } from "./sentryFilter";

const normalEvent = () => ({
  message: "Pose detection failed: WebGL context lost",
  tags: { stage: "frame_detect", exercise: "squats" },
  extra: { attempt: 2 },
  breadcrumbs: [{ category: "ui.click", data: { target: "button" } }],
  // Sentry's own symbolication metadata must not trigger the filter.
  debug_meta: { images: [{ type: "sourcemap", code_file: "app.js" }] },
});

describe("filterSentryEvent", () => {
  it("keeps a normal event unchanged", () => {
    const event = normalEvent();
    expect(filterSentryEvent(event)).toBe(event);
  });

  it("drops an event with a landmarks key in extra data", () => {
    const event = { ...normalEvent(), extra: { landmarks: [{ x: 0.5, y: 0.4 }] } };
    expect(filterSentryEvent(event)).toBeNull();
  });

  it("drops an event with landmark data nested in a breadcrumb", () => {
    const event = {
      ...normalEvent(),
      breadcrumbs: [{ category: "console", data: { arguments: [{ poseLandmarks: [] }] } }],
    };
    expect(filterSentryEvent(event)).toBeNull();
  });

  it("drops events carrying video or image fields in contexts", () => {
    expect(filterSentryEvent({ ...normalEvent(), contexts: { camera: { videoFrame: "…" } } })).toBeNull();
    expect(filterSentryEvent({ ...normalEvent(), extra: { snapshotImage: "data:…" } })).toBeNull();
  });
});
