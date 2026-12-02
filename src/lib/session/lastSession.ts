import { EXERCISES, type ExerciseId } from "../exercises/registry";
import type { RepRecord } from "./summary";

/** The finished session handed from /workout to /summary. Numbers and the exercise id only. */
export interface LastSession {
  exerciseId: ExerciseId;
  reps: number;
  durationSec: number;
  /** 0–100, or null when the exercise doesn't score form. */
  averageForm: number | null;
  /** Smallest primary angle over the session's reps, in degrees, or null. */
  bestDepth: number | null;
}

export const LAST_SESSION_KEY = "fitvision:last-session";

/** A smaller joint angle is a deeper rep for every exercise. */
export function bestDepth(repLog: readonly RepRecord[]): number | null {
  const angles = repLog.map((r) => r.minAngle).filter((a): a is number => a !== null);
  return angles.length ? Math.round(Math.min(...angles)) : null;
}

export function saveLastSession(session: LastSession) {
  // Picked field by field, so nothing else can ever be stored.
  const { exerciseId, reps, durationSec, averageForm, bestDepth: depth } = session;
  try {
    sessionStorage.setItem(
      LAST_SESSION_KEY,
      JSON.stringify({ exerciseId, reps, durationSec, averageForm, bestDepth: depth }),
    );
  } catch {
    // Storage blocked or full: /summary shows its "no session" message.
  }
}

/** The raw stored text (a stable value for useSyncExternalStore), or null. */
export function readRawLastSession(): string | null {
  try {
    return sessionStorage.getItem(LAST_SESSION_KEY);
  } catch {
    return null;
  }
}

const isCount = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;
const isCountOrNull = (v: unknown): v is number | null => v === null || isCount(v);

/** Parses stored text. Anything malformed counts as no session. */
export function parseLastSession(raw: string | null): LastSession | null {
  if (raw === null) return null;
  try {
    const v: unknown = JSON.parse(raw);
    if (typeof v !== "object" || v === null) return null;
    const s = v as Record<string, unknown>;
    if (typeof s.exerciseId !== "string" || !Object.hasOwn(EXERCISES, s.exerciseId)) return null;
    if (!isCount(s.reps) || !isCount(s.durationSec)) return null;
    if (!isCountOrNull(s.averageForm) || !isCountOrNull(s.bestDepth)) return null;
    return {
      exerciseId: s.exerciseId as ExerciseId,
      reps: s.reps,
      durationSec: s.durationSec,
      averageForm: s.averageForm,
      bestDepth: s.bestDepth,
    };
  } catch {
    return null;
  }
}
