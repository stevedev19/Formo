// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AnimationClip, Bone, Group, PerspectiveCamera, VectorKeyframeTrack } from "three";
import { TRAINER_CLIPS } from "@/lib/landing/trainer";

type Frame = (state: unknown, delta: number) => void;
const h = vi.hoisted(() => ({
  frames: new Set<unknown>(),
  frameloop: "",
  reduce: false,
  load: vi.fn(),
  track: vi.fn(),
  webgl: true,
  canvas: null as HTMLCanvasElement | null,
}));

vi.mock("@react-three/fiber", async () => {
  const { useEffect } = await import("react");
  return {
    Canvas: ({ children, frameloop }: { children: React.ReactNode; frameloop: string }) => {
      h.frameloop = frameloop;
      return <div><canvas data-testid="canvas" /><div hidden>{children}</div></div>;
    },
    useThree: (pick: (s: unknown) => unknown) => {
      h.canvas ??= document.createElement("canvas");
      return pick({ invalidate, gl: { domElement: h.canvas } });
    },
    useFrame: (fn: unknown) => {
      useEffect(() => {
        h.frames.add(fn);
        return () => void h.frames.delete(fn);
      });
    },
  };
});
const invalidate = () => {};
vi.mock("next/dynamic", async () => {
  const { default: Figure } = await import("@/components/hero/TrainerFigure");
  return { default: () => Figure };
});
vi.mock("next/image", () => ({ default: ({ src, alt }: { src: string; alt: string }) => <span role="img" aria-label={alt} data-src={src} /> }));
vi.mock("@/components/hero/loadTrainer", () => ({ loadTrainer: h.load }));
vi.mock("@/lib/webgl", () => ({ hasWebGL: () => h.webgl }));
vi.mock("@/lib/analytics", () => ({ trackEvent: h.track }));

const spec = TRAINER_CLIPS.pushups;
/** Hips rise from 0 to 1 at the middle of a 2 s clip and back; every other bone hangs off them. */
function model() {
  const scene = new Group(), hips = new Bone();
  hips.name = "Hips";
  scene.add(hips);
  spec.chain.forEach((name, i) => {
    const b = new Bone();
    b.name = name;
    b.position.set(i, i % 2, 0);
    hips.add(b);
  });
  return { scene, animations: [new AnimationClip(spec.clip, 2, [new VectorKeyframeTrack("Hips.position", [0, 1, 2], [0, 0, 0, 0, 1, 0, 0, 0, 0])])] };
}
const camera = new PerspectiveCamera(24, 4 / 3);
const tick = (delta: number) => act(() => h.frames.forEach((f) => (f as Frame)({ camera, size: { width: 400, height: 300 } }, delta)));
const overlay = () => document.querySelector("svg")!;
const pose = () => overlay().querySelector("polyline")!.getAttribute("points");

async function show() {
  vi.resetModules();
  const { default: TrainerModel } = await import("./TrainerModel");
  const view = render(<TrainerModel exercise="pushups" />);
  await act(async () => {});
  return view;
}
let intersect: (on: boolean) => void;
beforeEach(() => {
  Object.assign(h, { reduce: false, webgl: true, canvas: null });
  h.frames.clear();
  h.track.mockClear();
  h.load.mockReset();
  h.load.mockImplementation(async () => model());
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {}); // lower-case three elements aren't DOM tags
  vi.stubGlobal("matchMedia", () => ({ matches: h.reduce, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("IntersectionObserver", class {
    constructor(cb: (e: { isIntersecting: boolean }[]) => void) {
      intersect = (on) => act(() => cb([{ isIntersecting: on }]));
    }
    observe() { queueMicrotask(() => intersect(true)); }
    disconnect() {}
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const expectStill = async () => {
  await waitFor(() => expect(h.track).toHaveBeenCalledWith("trainer_model_fallback", {}));
  expect(h.track).toHaveBeenCalledTimes(1);
  expect(document.querySelector("canvas")).toBeNull();
  expect(screen.getByRole("img", { name: spec.alt }).getAttribute("data-src")).toBe(spec.still);
};

it("shows the still and leaves no canvas when the model fails to load", async () => {
  h.load.mockImplementation(async () => { throw new Error("404"); });
  await show();
  await expectStill();
});
it("shows the still when the clip is missing", async () => {
  h.load.mockImplementation(async () => ({ ...model(), animations: [] }));
  await show();
  await expectStill();
});
it("shows the still without WebGL", async () => {
  h.webgl = false;
  await show();
  await expectStill();
  expect(h.load).not.toHaveBeenCalled();
});
it("shows the still when the WebGL context is lost", async () => {
  await show();
  await waitFor(() => expect(h.frames.size).toBe(1));
  act(() => void h.canvas!.dispatchEvent(new Event("webglcontextlost")));
  await expectStill();
});
it("moves the overlay and angle with the bones", async () => {
  await show();
  await waitFor(() => expect(screen.getByTestId("canvas")).toBeTruthy());
  await waitFor(() => expect(document.querySelector("[data-src]")).toBeNull());
  tick(0);
  const start = pose();
  for (let i = 0; i < 10; i++) tick(0.05);
  expect(pose()).not.toBe(start);
  expect(overlay().querySelector("text")!.textContent).toMatch(/^\d+°$/);
  expect(h.track).not.toHaveBeenCalled();
});
it("stops drawing off screen and in a hidden tab", async () => {
  await show();
  expect(h.frameloop).toBe("always");
  intersect(false);
  expect(h.frameloop).toBe("demand");
  intersect(true);
  expect(h.frameloop).toBe("always");
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
  expect(h.frameloop).toBe("demand");
});
it("freezes on the middle frame with reduced motion", async () => {
  h.reduce = true;
  const scene = model();
  h.load.mockImplementation(async () => scene);
  await show();
  await waitFor(() => expect(document.querySelector("[data-src]")).toBeNull());
  expect(h.frameloop).toBe("demand");
  tick(0);
  const held = pose();
  const at = camera.position.clone();
  for (let i = 0; i < 10; i++) tick(0.05);
  expect(pose()).toBe(held);
  expect(camera.position.equals(at)).toBe(true);
  // Not the first frame: an unfrozen figure starts elsewhere.
  cleanup();
  h.reduce = false;
  h.frames.clear();
  await show();
  await waitFor(() => expect(h.frames.size).toBe(1));
  tick(0);
  expect(pose()).not.toBe(held);
});
