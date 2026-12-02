// Test-only helpers for building synthetic MediaPipe landmark frames.
import type { Landmark } from "../pose/angles";

export const FRAME_MS = 33;

export function blankFrame(visibility = 0.9): Landmark[] {
  return Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility }));
}

/**
 * Places a 3-joint chain (a–b–c) so the angle at b equals `deg`.
 * a sits straight above b; c is rotated `deg` away from the b→a direction.
 */
export function setChain(
  frame: Landmark[],
  [a, b, c]: readonly [number, number, number],
  deg: number,
  origin: { x: number; y: number },
  visibility = 0.9,
  length = 0.2
) {
  const t = (deg * Math.PI) / 180;
  frame[b] = { x: origin.x, y: origin.y, visibility };
  frame[a] = { x: origin.x, y: origin.y - length, visibility };
  frame[c] = { x: origin.x + length * Math.sin(t), y: origin.y - length * Math.cos(t), visibility };
}

export function ramp(from: number, to: number, step = 4): number[] {
  const out: number[] = [];
  const dir = Math.sign(to - from);
  for (let a = from; dir > 0 ? a <= to : a >= to; a += dir * step) out.push(a);
  return out;
}

export const hold = (value: number, frames: number) => Array<number>(frames).fill(value);

/** Full rep: ramp from `top` to `bottom` and back, with holds at each end. */
export const fullRep = (top: number, bottom: number) => [
  ...ramp(top, bottom),
  ...hold(bottom, 5),
  ...ramp(bottom, top),
  ...hold(top, 10),
];
