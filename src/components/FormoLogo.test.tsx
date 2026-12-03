// @vitest-environment jsdom
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import FormoLogo from "./FormoLogo";

afterEach(cleanup);

it("is named Formo and replays on hover", () => {
  const { container } = render(<FormoLogo />);
  expect(container.textContent).toBe("Formo");
  const first = container.querySelector("svg");
  fireEvent.mouseEnter(container.firstElementChild!);
  expect(container.querySelector("svg")).not.toBe(first);
});
