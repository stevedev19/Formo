// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import PlanProvider, { usePlan } from "@/components/PlanProvider";
import { levelsFor } from "@/lib/landing/plans";
import AppOnboarding from "./AppOnboarding";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

beforeEach(() => {
  push.mockClear();
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("IntersectionObserver", class { observe() {} disconnect() {} });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const Saved = () => <output>{JSON.stringify(usePlan().plan)}</output>;
const show = () => render(<PlanProvider><AppOnboarding /><Saved /></PlanProvider>);
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));

it("walks through every page, then saves the chosen plan and opens setup", () => {
  const { container } = show();
  press("Get started");
  for (let i = 0; i < 3; i++) press("Continue");
  press(/^Push-ups/);
  press(/^Strong/);
  press("Set up push-ups");
  expect(push).toHaveBeenCalledWith("/setup");
  expect(JSON.parse(container.querySelector("output")!.textContent!)).toEqual(levelsFor("pushups")[2].plan);
});

it("goes back, and can be skipped", () => {
  show();
  expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
  press("Get started");
  press("Back");
  expect(screen.getByText("Page 1 of 5")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Skip" }).getAttribute("href")).toBe("/app");
});

it("changes page on a horizontal touch swipe only", () => {
  show();
  const page = screen.getByRole("main").firstElementChild!;
  const swipe = (dx: number, dy: number) => {
    const at = (type: string, x: number, y: number) =>
      fireEvent(page, Object.assign(new MouseEvent(type, { bubbles: true, clientX: x, clientY: y }), { pointerType: "touch" }));
    at("pointerdown", 200, 200);
    at("pointerup", 200 + dx, 200 + dy);
  };
  swipe(-60, 120);
  expect(screen.getByText("Page 1 of 5")).toBeTruthy();
  swipe(-90, 5);
  expect(screen.getByText("Page 2 of 5")).toBeTruthy();
  swipe(90, 5);
  expect(screen.getByText("Page 1 of 5")).toBeTruthy();
});
