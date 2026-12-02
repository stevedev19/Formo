// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import FadeSwap from "./FadeSwap";

function Swap({ value }: { value: string | null }) {
  return (
    <FadeSwap value={value} exitMs={150} enterClassName="enter" exitClassName="exit">
      {(message) => <p>{message}</p>}
    </FadeSwap>
  );
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("FadeSwap", () => {
  it("keeps the old message until the exit timer fires, then shows the new one", () => {
    const { rerender } = render(<Swap value="Good form!" />);
    expect(screen.getByText("Good form!").parentElement).toHaveProperty("className", "enter ");

    rerender(<Swap value="Go lower" />);
    // Old card still rendered, now exiting; the new one isn't there yet.
    expect(screen.getByText("Good form!").parentElement?.className).toContain("exit");
    expect(screen.queryByText("Go lower")).toBeNull();

    act(() => vi.advanceTimersByTime(149));
    expect(screen.getByText("Good form!")).toBeTruthy();
    expect(screen.queryByText("Go lower")).toBeNull();

    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText("Good form!")).toBeNull();
    expect(screen.getByText("Go lower").parentElement?.className).toContain("enter");
  });

  it("enters immediately when nothing was shown", () => {
    const { rerender } = render(<Swap value={null} />);
    expect(screen.queryByRole("paragraph")).toBeNull();
    rerender(<Swap value="Go lower" />);
    expect(screen.getByText("Go lower").parentElement?.className).toContain("enter");
  });

  it("fades out before clearing when the value becomes null", () => {
    const { rerender } = render(<Swap value="Go lower" />);
    rerender(<Swap value={null} />);
    expect(screen.getByText("Go lower").parentElement?.className).toContain("exit");
    act(() => vi.advanceTimersByTime(150));
    expect(screen.queryByText("Go lower")).toBeNull();
  });

  it("swaps to the latest value when it changes again mid-exit", () => {
    const { rerender } = render(<Swap value="A" />);
    rerender(<Swap value="B" />);
    act(() => vi.advanceTimersByTime(100));
    rerender(<Swap value="C" />);
    act(() => vi.advanceTimersByTime(150));
    expect(screen.queryByText("A")).toBeNull();
    expect(screen.queryByText("B")).toBeNull();
    expect(screen.getByText("C")).toBeTruthy();
  });
});
