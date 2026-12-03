import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { proxy } from "./proxy";

const PHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1";
const visit = (ua: string, cookie = "") =>
  proxy(new NextRequest("http://formo.test/", { headers: { "user-agent": ua, cookie } })).headers.get("location");

describe("proxy", () => {
  it("sends phones to the introduction once, then to the app home", () => {
    expect(visit(PHONE)).toBe("http://formo.test/onboarding");
    expect(visit(PHONE, "formo_onboarded=1")).toBe("http://formo.test/app");
  });
  it("leaves desktops on the landing page", () => {
    expect(visit("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/140")).toBeNull();
  });
});
