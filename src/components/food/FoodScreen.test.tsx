// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/analytics", () => ({ trackEvent: vi.fn() }));
import { trackEvent } from "@/lib/analytics";
import FoodScreen from "./FoodScreen";

const BANANA = { fdcId: 1, description: "Banana, raw", kcalPer100g: 89, proteinPer100g: 1, carbsPer100g: 23, fatPer100g: 0.3 };
const fetchMock = vi.fn();
beforeEach(() => {
  fetchMock.mockImplementation(async () => Response.json({ foods: [BANANA] }));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

async function logBanana(grams?: string) {
  fireEvent.change(screen.getByLabelText("Search foods"), { target: { value: "banana" } });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  fireEvent.click(await screen.findByRole("button", { name: "Add Banana, raw" }));
  if (grams) fireEvent.change(screen.getByLabelText("Grams"), { target: { value: grams } });
  fireEvent.click(screen.getByRole("button", { name: "Add to log" }));
}
const hero = () => screen.getByRole("region", { name: /estimated total/ }).textContent;

describe("food page", () => {
  it("shows the required copy", () => {
    render(<FoodScreen />);
    expect(screen.getByText("Estimates only. Not medical or nutrition advice.")).toBeTruthy();
    expect(screen.getByText(/stays on this device/)).toBeTruthy();
  });

  it("adds 100 g by default, keeps it after a reload, and removes it", async () => {
    const { unmount } = render(<FoodScreen />);
    await logBanana();
    expect(hero()).toContain("89 kcal");
    unmount();
    render(<FoodScreen />);
    expect(hero()).toContain("89 kcal");
    fireEvent.click(screen.getByRole("button", { name: "Remove Banana, raw" }));
    expect(hero()).toContain("0 kcal");
  });

  it("sends analytics event names only", async () => {
    render(<FoodScreen />);
    await logBanana("250");
    expect(vi.mocked(trackEvent).mock.calls).toEqual([["daily_log_viewed", {}], ["food_logged", {}]]);
  });

  it("refuses amounts that aren't a weight, without logging", async () => {
    render(<FoodScreen />);
    await logBanana("-5");
    expect(screen.getByRole("alert").textContent).toMatch(/how many grams/);
    expect(hero()).toContain("0 kcal");
  });

  it("notes an extreme day but still logs it", async () => {
    render(<FoodScreen />);
    expect(screen.queryByText(/doctor or dietitian/)).toBeNull();
    await logBanana("6000");
    expect(hero()).toContain("5340 kcal");
    expect(screen.getByText(/doctor or dietitian/)).toBeTruthy();
  });

  it("searches from a quick search", async () => {
    render(<FoodScreen />);
    fireEvent.click(screen.getByRole("button", { name: "Search avocado" }));
    expect(fetchMock.mock.calls[0][0]).toBe("/api/food/search?query=avocado");
    await screen.findByRole("button", { name: "Add Banana, raw" });
  });

  it("puts totals, logged foods and search in order, with a decorative image", () => {
    render(<FoodScreen />);
    const image = screen.getByTestId("food-image");
    const order = [
      screen.getByRole("region", { name: /estimated total/ }),
      screen.getByRole("region", { name: "Logged foods" }),
      screen.getByRole("region", { name: "Add a food" }),
    ];
    for (let i = 1; i < order.length; i++) {
      expect(order[i - 1].compareDocumentPosition(order[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    expect(image.getAttribute("aria-hidden")).toBe("true");
    expect(image.querySelector("button, a, input")).toBeNull();
  });

  it("jumps to the search from Add food", () => {
    render(<FoodScreen />);
    fireEvent.click(screen.getByRole("button", { name: "Add food" }));
    expect(document.activeElement).toBe(screen.getByLabelText("Search foods"));
  });

  it("keeps days separate", async () => {
    render(<FoodScreen />);
    await logBanana();
    fireEvent.click(screen.getByRole("button", { name: "Previous day" }));
    expect(hero()).toContain("0 kcal");
    fireEvent.click(screen.getByRole("button", { name: "Next day" }));
    expect(hero()).toContain("89 kcal");
  });

  it("shows a friendly message when search fails", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));
    render(<FoodScreen />);
    fireEvent.change(screen.getByLabelText("Search foods"), { target: { value: "banana" } });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(await screen.findByText(/isn’t available right now/)).toBeTruthy();
  });
});
