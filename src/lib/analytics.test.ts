import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("posthog-js", () => ({
  default: { init: vi.fn(), capture: vi.fn() },
}));

import posthog from "posthog-js";
import { initAnalytics, resetAnalyticsForTests, trackEvent } from "./analytics";

beforeEach(() => {
  vi.clearAllMocks();
  resetAnalyticsForTests();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("trackEvent", () => {
  it("does nothing when the PostHog key is empty", () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "");
    trackEvent("workout_started", { exercise: "squats" });
    expect(posthog.capture).not.toHaveBeenCalled();
    expect(posthog.init).not.toHaveBeenCalled();
  });

  it("captures the event name and props when the key is set", () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_test");
    const props = { exercise: "pushups", reps: 12, duration_seconds: 95, form_score: null } as const;
    trackEvent("workout_ended", props);
    expect(posthog.capture).toHaveBeenCalledTimes(1);
    expect(posthog.capture).toHaveBeenCalledWith("workout_ended", props);
  });
});

describe("initAnalytics", () => {
  it("initializes once with autocapture and session recording off", () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_test");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://eu.i.posthog.com");
    vi.stubGlobal("window", {});

    expect(initAnalytics()).toBe(true);
    expect(initAnalytics()).toBe(true);

    expect(posthog.init).toHaveBeenCalledTimes(1);
    expect(posthog.init).toHaveBeenCalledWith(
      "phc_test",
      expect.objectContaining({
        api_host: "https://eu.i.posthog.com",
        autocapture: false,
        capture_pageview: true,
        disable_session_recording: true,
      })
    );
  });

  it("stays off without a key", () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "");
    vi.stubGlobal("window", {});
    expect(initAnalytics()).toBe(false);
    expect(posthog.init).not.toHaveBeenCalled();
  });
});
