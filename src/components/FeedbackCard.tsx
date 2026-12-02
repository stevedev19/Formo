import { POSITIVE_MESSAGES, cueFor } from "@/lib/coaching/cues";

export type FeedbackTone = "good" | "correction";

/** Green for positive messages, amber for anything that needs attention. */
export function feedbackTone(feedback: string): FeedbackTone {
  return POSITIVE_MESSAGES.has(feedback) ? "good" : "correction";
}

type FeedbackCardProps = {
  /** The engine's original feedback message (internal key). */
  feedback: string;
  tone: FeedbackTone;
  /** Show the original engine message as a small caption under the cue. */
  showTechnical?: boolean;
  /** "toast" floats over the camera and is hidden from screen readers (it duplicates the card). */
  variant?: "card" | "toast";
  className?: string;
};

export default function FeedbackCard({
  feedback,
  tone,
  showTechnical = false,
  variant = "card",
  className = "",
}: FeedbackCardProps) {
  const cue = cueFor(feedback) ?? feedback;
  const good = tone === "good";
  const toast = variant === "toast";

  const surface = toast
    ? "border-white/10 bg-surface/95 text-white shadow-[0_12px_32px_rgba(0,0,0,0.45)] backdrop-blur-sm"
    : good
      ? "border-good-border bg-good-bg text-good-title dark:border-white/8 dark:bg-surface dark:text-white"
      : "border-warn-border/60 bg-warn-bg text-warn-text dark:border-white/8 dark:bg-surface dark:text-white";

  const captionColor = toast
    ? "text-zinc-400"
    : good
      ? "text-good-body/80 dark:text-zinc-400"
      : "text-warn-text/80 dark:text-zinc-400";

  return (
    <div
      role={toast ? undefined : "status"}
      aria-hidden={toast ? true : undefined}
      className={`relative overflow-hidden rounded-2xl border py-3.5 pl-5 pr-4 ${surface} ${className}`}
    >
      <span
        aria-hidden="true"
        className={`absolute inset-y-0 left-0 w-1 ${good ? "bg-brand" : "bg-warn-border"}`}
      />
      <p className="text-base font-semibold leading-normal">{cue}</p>
      {showTechnical && cue !== feedback && (
        <p className={`mt-1 text-xs leading-normal ${captionColor}`}>
          <span className="sr-only">Technical feedback: </span>
          {feedback}
        </p>
      )}
    </div>
  );
}
