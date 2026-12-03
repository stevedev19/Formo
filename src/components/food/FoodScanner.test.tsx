// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const photo = vi.hoisted(() => ({ make: vi.fn() }));
vi.mock("@/lib/nutrition/photo", () => ({ fileToPhoto: photo.make, toPhoto: photo.make }));
import FoodScanner from "./FoodScanner";

const EGG = { name: "Egg", grams: 60, kcalPer100g: 150, proteinPer100g: 13, carbsPer100g: 1, fatPer100g: 11, x: 0.5, y: 0.5 };
const fetchMock = vi.fn();
const onAdd = vi.fn();
const stop = vi.fn();
const getUserMedia = vi.fn();
const stream = () => ({ getTracks: () => [{ stop }], getVideoTracks: () => [{}] });

beforeEach(() => {
  photo.make.mockResolvedValue({ blob: new Blob(["x"]), url: "blob:x", aspect: 1 });
  fetchMock.mockImplementation(async () => Response.json({ foods: [EGG] }));
  getUserMedia.mockImplementation(async () => stream());
  vi.stubGlobal("fetch", fetchMock);
  URL.revokeObjectURL = vi.fn();
  Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia }, configurable: true });
  HTMLMediaElement.prototype.play = vi.fn(async () => {});
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

const show = () => render(<FoodScanner onAdd={onAdd} />);
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const choose = () => fireEvent.change(screen.getByLabelText("Food photo"), { target: { files: [new File(["x"], "a.jpg")] } });

describe("food scanner", () => {
  it("keeps the camera off until asked, and off again after the photo", async () => {
    show();
    expect(getUserMedia).not.toHaveBeenCalled();
    press("Scan food");
    fireEvent.click(await screen.findByRole("button", { name: "Take photo" }));
    await screen.findByRole("button", { name: "Analyze photo" });
    expect(stop).toHaveBeenCalled();
  });
  it("turns the camera off when leaving, even if it was still starting", async () => {
    let ready!: (s: unknown) => void;
    getUserMedia.mockImplementation(() => new Promise((r) => (ready = r)));
    const { unmount } = show();
    press("Scan food");
    unmount();
    await act(async () => ready(stream()));
    expect(stop).toHaveBeenCalled();
  });
  it("sends nothing until Analyze, and logs nothing until it's checked", async () => {
    show();
    choose();
    await screen.findByText(/sends this photo to our server and to Anthropic/);
    expect(fetchMock).not.toHaveBeenCalled();
    press("Analyze photo");
    await screen.findByRole("heading", { name: "Check before adding" });
    expect(onAdd).not.toHaveBeenCalled();
    expect(screen.getByText("About 90 kcal")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Grams of Egg"), { target: { value: "120" } });
    fireEvent.change(screen.getByLabelText("Food"), { target: { value: "Two eggs" } });
    expect(screen.getByText("Calories").nextSibling!.textContent).toBe("180 kcal");
    press("Log food");
    expect(onAdd).toHaveBeenCalledWith(EGG, "Two eggs", 120);
    expect(screen.getByText("Logged 1 food.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Scan food" })).toBeTruthy();
  });
  it("logs every food left in the list at once, and none while an amount is wrong", async () => {
    const olive = { ...EGG, name: "Olive" }, salmon = { ...EGG, name: "Salmon" };
    fetchMock.mockImplementation(async () => Response.json({ foods: [EGG, olive, salmon] }));
    show();
    choose();
    await screen.findByRole("button", { name: "Analyze photo" });
    press("Analyze photo");
    await screen.findByRole("heading", { name: "Check before adding" });
    press("Remove Olive");
    const grams = screen.getByLabelText("Grams of Salmon");
    fireEvent.change(grams, { target: { value: "0" } });
    press("Log food");
    expect(onAdd).not.toHaveBeenCalled();
    fireEvent.change(grams, { target: { value: "100" } });
    press("Log food");
    expect(onAdd.mock.calls).toEqual([[EGG, "Egg", 60], [salmon, "Salmon", 100]]);
  });
  it("discards a photo without sending it", async () => {
    show();
    choose();
    await screen.findByRole("button", { name: "Discard" });
    press("Discard");
    expect(screen.getByRole("button", { name: "Scan food" })).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("offers a next step when the camera is blocked", async () => {
    getUserMedia.mockRejectedValue(new Error("denied"));
    show();
    press("Scan food");
    expect((await screen.findByRole("alert")).textContent).toMatch(/choose a photo instead/);
    expect(screen.getByRole("button", { name: "Choose photo" })).toBeTruthy();
  });
  it.each([
    ["the scan fails", async () => { throw new Error("offline"); }, /search for the food instead/],
    ["nothing is recognised", async () => Response.json({ foods: [] }), /No food was recognised/],
  ])("keeps the photo and explains when %s", async (_, respond, text) => {
    fetchMock.mockImplementation(respond);
    show();
    choose();
    await screen.findByRole("button", { name: "Analyze photo" });
    press("Analyze photo");
    expect((await screen.findByRole("alert")).textContent).toMatch(text);
    expect(screen.getByRole("button", { name: "Analyze photo" })).toBeTruthy();
  });
});
