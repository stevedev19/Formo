// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import PrivacyPage from "./page";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("privacy page", () => {
  it("renders without network access", () => {
    const blocked = vi.fn(() => {
      throw new Error("no network");
    });
    vi.stubGlobal("fetch", blocked);
    vi.stubGlobal("XMLHttpRequest", blocked);
    render(<PrivacyPage />);
    expect(screen.getByText(/movement feedback, not medical advice\./)).toBeTruthy();
    expect(screen.getByText("Your workout video stays in your browser")).toBeTruthy();
    expect(screen.getByText(/only receive event names and counts/)).toBeTruthy();
    expect(blocked).not.toHaveBeenCalled();
  });
});
