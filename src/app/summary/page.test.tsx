// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import PlanProvider, { usePlan } from "@/components/PlanProvider";
import { LAST_SESSION_KEY, saveLastSession, type LastSession } from "@/lib/session/lastSession";
import SummaryPage from "./page";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const SESSION: LastSession = { exerciseId: "pushups", reps: 24, durationSec: 185, averageForm: 87, bestDepth: 82 };

function Probe() {
  return <p data-testid="exercise">{usePlan().exerciseId}</p>;
}
const show = () => render(<PlanProvider><SummaryPage /><Probe /></PlanProvider>);

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  localStorage.clear();
  push.mockReset();
  vi.restoreAllMocks();
});

describe("summary page", () => {
  it("shows the stored session", () => {
    saveLastSession(SESSION);
    show();
    for (const text of ["24", "87", "82°", "03:05"]) expect(screen.getByText(text)).toBeTruthy();
    expect(screen.getByText(/Consistency counts more than speed/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Back to exercises" }).getAttribute("href")).toBe("/");
  });

  it("labels the energy figure as an estimate and uses the saved weight", () => {
    saveLastSession(SESSION);
    show();
    // 3.8 MET × 70 kg × 185 s
    expect(screen.getByText("Estimated energy: about 14 kcal")).toBeTruthy();
    expect(screen.getByText(/assumed body weight of 70 kg/)).toBeTruthy();
    expect(screen.getByText("Estimates only. Not medical or nutrition advice.")).toBeTruthy();
    cleanup();
    localStorage.setItem("fitvision:body-weight-kg", "140");
    show();
    expect(screen.getByText("Estimated energy: about 27 kcal")).toBeTruthy();
  });

  it("starts another set with the same exercise", () => {
    saveLastSession(SESSION);
    show();
    fireEvent.click(screen.getByRole("button", { name: "Start another set" }));
    expect(push).toHaveBeenCalledWith("/workout");
    expect(screen.getByTestId("exercise").textContent).toBe("pushups");
  });

  const expectEmpty = () => {
    show();
    expect(screen.getByText("No session yet")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Set up a workout" }).getAttribute("href")).toBe("/setup");
  };
  it("points to setup when there is no session", expectEmpty);
  it.each(["not json", "null", '{"exerciseId":"toString","reps":1}', '{"exerciseId":"squats","reps":"1"}'])(
    "treats malformed storage as no session: %s",
    (raw) => {
      sessionStorage.setItem(LAST_SESSION_KEY, raw);
      expectEmpty();
    },
  );
  it("survives blocked storage", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expectEmpty();
  });

  it("stores only the numbers and the exercise id", () => {
    saveLastSession({ ...SESSION, landmarks: [1, 2, 3] } as LastSession);
    expect(JSON.parse(sessionStorage.getItem(LAST_SESSION_KEY)!)).toEqual(SESSION);
  });
});
