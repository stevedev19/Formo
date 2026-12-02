import * as Curl from "../exercises/bicepCurl";
import * as Pushup from "../exercises/pushup";
import * as Squat from "../exercises/squat";

/**
 * Plain-language coaching cues, keyed by the engine's original feedback
 * message. Short, friendly, about a 6th-grade reading level, no medical terms.
 */
export const CUES: Readonly<Record<string, string>> = {
  // Shared by all exercises
  [Squat.FEEDBACK_GOOD]: "Nice, that's a good rep.",

  // Squats
  [Squat.FEEDBACK_LOWER]: "Sit back as if reaching for a chair, then go a little deeper.",
  [Squat.FEEDBACK_STEP_BACK]: "Step back so your whole body fits in the frame.",
  // Not emitted by the squat engine yet; ready for a future knee check.
  "Keep your knees aligned.": "Point your knees in the same direction as your toes.",

  // Push-ups
  [Pushup.FEEDBACK_HIPS]: "Keep your body in one straight line, like a plank.",
  [Pushup.FEEDBACK_LOWER]: "Bend your arms a bit more before you push back up.",
  [Pushup.FEEDBACK_IN_FRAME]: "Move so your head, arms and chest fit in the frame.",

  // Bicep curls
  [Curl.FEEDBACK_SWING]: "Keep your elbows close to your sides and move only your forearms.",
  [Curl.FEEDBACK_EXTEND]: "Let your arm go all the way straight before the next curl.",
  [Curl.FEEDBACK_IN_FRAME]: "Move so your whole arm fits in the frame.",
};

/** Messages that mean "well done" (green); everything else needs attention (amber). */
export const POSITIVE_MESSAGES: ReadonlySet<string> = new Set([
  Squat.FEEDBACK_GOOD,
  Pushup.FEEDBACK_GOOD,
  Curl.FEEDBACK_GOOD,
]);

/** The plain-language cue for a feedback message, or the message itself if none exists. */
export function cueFor(message: string | null): string | null {
  if (message === null) return null;
  return CUES[message] ?? message;
}
