/** Geometry for the landing page's standing exercises (side view, facing +x). Pure: no DOM. */
import { angleAt } from "../pose/angles";
import type { Point } from "./pushupPose";

export type StandingExercise = "squats" | "bicepCurls";

export interface StandingPose {
  ankle: Point;
  knee: Point;
  hip: Point;
  shoulder: Point;
  elbow: Point;
  wrist: Point;
  /** Centre of the head. */
  head: Point;
  /** The angle the exercise's tracker watches, in degrees, and the joint it belongs to. */
  angle: number;
  angleAtJoint: "knee" | "elbow";
}

export const SHIN = 125;
export const THIGH = 130;
export const TORSO = 160;
export const ARM = 84;
const NECK = 74;
const ANKLE: Point = { x: 190, y: 530 };

const mix = (from: number, to: number, t: number) => from + (to - from) * t;
/** Moves `length` from `p`; degrees are measured from straight down, positive forward (+x). */
const step = (p: Point, length: number, deg: number): Point => {
  const rad = (deg * Math.PI) / 180;
  return { x: p.x + Math.sin(rad) * length, y: p.y + Math.cos(rad) * length };
};

/** `depth` 0 is the start of the rep (standing / arm straight), 1 the hardest point. */
export function standingPose(exercise: StandingExercise, depth: number): StandingPose {
  const squat = exercise === "squats" ? depth : 0;
  const curl = exercise === "bicepCurls" ? depth : 0;
  const lean = mix(3, 36, squat);
  const knee = step(ANKLE, SHIN, 180 - mix(4, 32, squat));
  const hip = step(knee, THIGH, 180 + mix(4, 62, squat));
  const shoulder = step(hip, TORSO, 180 - lean);
  const head = step(shoulder, NECK, 180 - (lean * 0.6 + 4));
  // Squat: arms reach forward for balance. Curl: the elbow stays tucked.
  const elbow = step(shoulder, ARM, mix(2, 78, squat));
  const wrist = step(elbow, ARM, mix(12, 88, squat) + mix(0, 128, curl));
  return {
    ankle: ANKLE, knee, hip, shoulder, elbow, wrist, head,
    angle: exercise === "squats" ? angleAt(hip, knee, ANKLE) : angleAt(shoulder, elbow, wrist),
    angleAtJoint: exercise === "squats" ? "knee" : "elbow",
  };
}
