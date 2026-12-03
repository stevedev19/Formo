import { type Baseline, type Calibration } from "./calibrate";

/** In memory and in this tab's sessionStorage only. Never sent anywhere. */
export const CALIBRATION_KEY = "fitvision:calibration";

let current: Calibration | null = null;

export function saveCalibration({ knee, elbow }: Calibration) {
  // Picked field by field, so nothing else can ever be stored.
  current = {
    knee: { baseline: knee.baseline, quality: knee.quality },
    elbow: { baseline: elbow.baseline, quality: elbow.quality },
  };
  try {
    sessionStorage.setItem(CALIBRATION_KEY, JSON.stringify(current));
  } catch {
    // Storage blocked or full: it still works until the page reloads.
  }
}

export function clearCalibration() {
  current = null;
  try {
    sessionStorage.removeItem(CALIBRATION_KEY);
  } catch {
    // Nothing stored.
  }
}

function isBaseline(v: unknown): v is Baseline {
  if (typeof v !== "object" || v === null) return false;
  const { baseline: b, quality: q } = v as Record<string, unknown>;
  return (b === null || (typeof b === "number" && b >= 0 && b <= 180)) && (q === "good" || q === "low");
}

/** The saved calibration, or null. Anything malformed counts as none. */
export function loadCalibration(): Calibration | null {
  if (current) return current;
  try {
    const v: unknown = JSON.parse(sessionStorage.getItem(CALIBRATION_KEY) ?? "null");
    if (typeof v !== "object" || v === null) return null;
    const { knee, elbow } = v as Record<string, unknown>;
    if (!isBaseline(knee) || !isBaseline(elbow)) return null;
    return (current = { knee, elbow });
  } catch {
    return null;
  }
}
