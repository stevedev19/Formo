/** Geometry for the landing page's animated push-up. Pure: no DOM. Units are SVG scene units. */
import { angleAt } from "../pose/angles";

export interface Point {
  x: number;
  y: number;
}

export interface ArmPose {
  shoulder: Point;
  elbow: Point;
  wrist: Point;
  /** Bone directions in degrees, for SVG rotate(). */
  upperDeg: number;
  foreDeg: number;
}

export interface PushupPose {
  /** Body direction from ankle to shoulder, in degrees. */
  bodyDeg: number;
  near: ArmPose;
  far: ArmPose;
  hip: Point;
  knee: Point;
  /** Near-side shoulder–elbow–wrist angle in degrees. */
  elbowAngle: number;
}

export const REP_MS = 3600;
export const ANKLE: Point = { x: 205, y: 690 };
export const UPPER_ARM = 185;
export const FOREARM = 175;
export const NEAR_HAND: Point = { x: 1018, y: 735 };
export const FAR_HAND: Point = { x: 1114, y: 715 };

const BODY_LENGTH = 870;
const KNEE_LENGTH = 275;
const HIP_LENGTH = 548;
const TOP_SHOULDER_Y = 377;
const BOTTOM_SHOULDER_Y = 485;
const FAR_SHOULDER_OFFSET: Point = { x: 34, y: 2 };

const toDeg = (rad: number) => (rad * 180) / Math.PI;
const directionDeg = (a: Point, b: Point) => toDeg(Math.atan2(b.y - a.y, b.x - a.x));

/** Two-bone IK. The elbow bends towards the feet (−x). */
export function solveArm(shoulder: Point, wrist: Point): ArmPose {
  const dx = wrist.x - shoulder.x;
  const dy = wrist.y - shoulder.y;
  const reach = Math.min(Math.hypot(dx, dy), UPPER_ARM + FOREARM - 0.01);
  const cos = (UPPER_ARM ** 2 + reach ** 2 - FOREARM ** 2) / (2 * UPPER_ARM * reach);
  const upper = Math.atan2(dy, dx) + Math.acos(Math.max(-1, Math.min(1, cos)));
  const elbow = {
    x: shoulder.x + Math.cos(upper) * UPPER_ARM,
    y: shoulder.y + Math.sin(upper) * UPPER_ARM,
  };
  return { shoulder, elbow, wrist, upperDeg: toDeg(upper), foreDeg: directionDeg(elbow, wrist) };
}

/** How far down the rep is, 0 (arms straight) to 1 (bottom), with a short hold at both ends. */
export function repDepth(timeMs: number): number {
  const t = (((timeMs % REP_MS) + REP_MS) % REP_MS) / REP_MS;
  const ease = (x: number) => x * x * (3 - 2 * x);
  if (t < 0.12) return 0;
  if (t < 0.52) return ease((t - 0.12) / 0.4);
  if (t < 0.6) return 1;
  if (t < 0.92) return 1 - ease((t - 0.6) / 0.32);
  return 0;
}

/** Reps finished by `timeMs`: one each time the arms are straight again. */
export function repsCompleted(timeMs: number): number {
  return Math.max(0, Math.floor(timeMs / REP_MS + 0.08));
}

export function pushupPose(depth: number): PushupPose {
  const shoulderY = TOP_SHOULDER_Y + (BOTTOM_SHOULDER_Y - TOP_SHOULDER_Y) * depth;
  const body = Math.asin((shoulderY - ANKLE.y) / BODY_LENGTH);
  const along = (length: number): Point => ({
    x: ANKLE.x + Math.cos(body) * length,
    y: ANKLE.y + Math.sin(body) * length,
  });
  const shoulder = along(BODY_LENGTH);
  const near = solveArm(shoulder, NEAR_HAND);
  const far = solveArm(
    { x: shoulder.x + FAR_SHOULDER_OFFSET.x, y: shoulder.y + FAR_SHOULDER_OFFSET.y },
    FAR_HAND,
  );
  return {
    bodyDeg: toDeg(body),
    near,
    far,
    hip: along(HIP_LENGTH),
    knee: along(KNEE_LENGTH),
    elbowAngle: angleAt(near.shoulder, near.elbow, near.wrist),
  };
}
