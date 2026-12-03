// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ThemeProvider from "@/components/layout/ThemeProvider";
import PlanProvider, { usePlan } from "@/components/PlanProvider";
import { useHeaderTabs } from "@/hooks/useHeaderTabs";
import type { ExerciseId } from "@/lib/exercises/registry";
import { publishClock, resetClock } from "@/lib/session/clock";
import SiteHeader from "./SiteHeader";

const nav = vi.hoisted(() => ({ path: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.path }));

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
});
afterEach(() => {
  cleanup();
  resetClock();
  vi.unstubAllGlobals();
});

function Page({ onSelect }: { onSelect: (id: ExerciseId) => void }) {
  useHeaderTabs(onSelect);
  return null;
}
const Selected = () => <p data-testid="selected">{usePlan().exerciseId}</p>;
function show(path: string, page?: React.ReactNode) {
  nav.path = path;
  return render(<PlanProvider><ThemeProvider><SiteHeader />{page}<Selected /></ThemeProvider></PlanProvider>);
}

describe("site header", () => {
  it.each(["/", "/setup", "/workout", "/food", "/summary", "/privacy"])("has the logo, Food log and theme switch on %s", (path) => {
    show(path);
    const logo = screen.getByRole("link", { name: "Formo, home" });
    expect(logo.getAttribute("href")).toBe("/");
    expect(logo.textContent).toBe("Formo");
    expect(screen.getByRole("link", { name: "Food log" }).getAttribute("href")).toBe("/food");
    expect(screen.getByRole("button", { name: /Switch to/ })).toBeTruthy();
    expect(screen.queryAllByRole("tab")).toHaveLength(path === "/setup" || path === "/workout" ? 3 : 0);
  });
  it("shows the timer instead of links while a workout runs", () => {
    publishClock({ elapsedSeconds: 65, running: true });
    show("/workout");
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    expect(screen.getByText("01:05")).toBeTruthy();
  });
  it("selects the exercise, or lets the page handle it while it's shown", () => {
    const onSelect = vi.fn();
    show("/workout", <Page onSelect={onSelect} />);
    fireEvent.click(screen.getByRole("tab", { name: "Push-ups" }));
    expect(onSelect).toHaveBeenCalledWith("pushups");
    expect(screen.getByTestId("selected").textContent).toBe("squats");
    cleanup();
    show("/setup");
    fireEvent.click(screen.getByRole("tab", { name: "Push-ups" }));
    expect(screen.getByTestId("selected").textContent).toBe("pushups");
  });
});
