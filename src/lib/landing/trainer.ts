/** What the site shows for each clip of public/models/trainer.glb (built by scripts/build-trainer.mjs). */
import type { ExerciseId } from "../exercises/registry";

export const TRAINER_URL = "/models/trainer.glb";
export type Vec3 = readonly [number, number, number];

export interface TrainerClip {
  clip: string;
  still: string;
  alt: string;
  /** Camera direction. Keep in step with VIEW in scripts/build-trainer.mjs, which draws the stills. */
  view: Vec3;
  /** Bones the overlay joins up, on the side facing the camera. */
  chain: readonly string[];
  /** Index in `chain` of the joint whose angle is shown. */
  angleAt: number;
  /** Puts the angle on the left of its joint. */
  labelLeft?: boolean;
  /** Index of this clip's highlight in the model's _MUSCLE attribute. */
  muscle: number;
  /** Muscle color, lime by default. */
  tint?: string;
  /** Color of the light around the figure's edge. */
  edge?: string;
  /** Model node to show along with the figure, and half its width in metres. */
  prop?: { name: string; reach: number };
}

const arm = (side: string) => [`${side}Hand`, `${side}ForeArm`, `${side}UpperArm`];
const leg = (side: string) => [`${side}Thigh`, `${side}Shin`, `${side}Foot`];

export const TRAINER_CLIPS: Record<ExerciseId, TrainerClip> = {
  pushups: { clip: "pushup", still: "/images/trainer-pushup.webp", alt: "Mannequin doing a push-up, chest highlighted", view: [0.62, 0.3, 1], chain: [...arm("Right"), ...leg("Right")], angleAt: 1, muscle: 0 },
  squats: { clip: "squat", still: "/images/trainer-squat.webp", alt: "Mannequin doing a squat, quads highlighted", view: [0.95, 0.18, 0.75], chain: ["LeftUpperArm", ...leg("Left")], angleAt: 2, muscle: 1 },
  bicepCurls: { clip: "curl", still: "/images/trainer-curl.webp", alt: "Mannequin curling a barbell, biceps highlighted", view: [-0.6, 0.12, 1], chain: arm("Right"), angleAt: 1, labelLeft: true, muscle: 2, tint: "#ff8f3f", edge: "#93a4ff", prop: { name: "Barbell", reach: 0.56 } },
};

/** Angle at `b` between `a` and `c`, in whole degrees. For display only: the coach has its own angle math. */
export function jointAngle(a: Vec3, b: Vec3, c: Vec3): number {
  const u = a.map((v, i) => v - b[i]), w = c.map((v, i) => v - b[i]);
  const dot = u.reduce((s, v, i) => s + v * w[i], 0);
  return Math.round((Math.acos(Math.min(1, Math.max(-1, dot / (Math.hypot(...u) * Math.hypot(...w))))) * 180) / Math.PI);
}

/**
 * Camera distance that keeps every point in view. Points are in camera axes relative to the
 * target: x right, y up, z towards the camera.
 */
export function fitDistance(points: readonly Vec3[], fovDeg: number, aspect: number): number {
  const tanV = Math.tan((fovDeg * Math.PI) / 360), tanH = tanV * aspect;
  return Math.max(...points.map(([x, y, z]) => z + Math.max(Math.abs(x) / tanH, Math.abs(y) / tanV)));
}

/** Overlay position in pixels of a point in normalized device coordinates. */
export function toScreen(ndcX: number, ndcY: number, width: number, height: number): [number, number] {
  return [((ndcX + 1) / 2) * width, ((1 - ndcY) / 2) * height];
}
