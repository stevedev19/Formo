"use client";

import type { CSSProperties } from "react";
import FeedbackCard, { feedbackTone } from "@/components/FeedbackCard";
import BumpOnChange from "@/components/motion/BumpOnChange";
import FadeSwap from "@/components/motion/FadeSwap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { BUTTON_QUIET, BUTTON_STRONG, CARD, LABEL } from "@/components/ui";

export type RestInfo = {
  secondsLeft: number;
  /** Full length of this rest, for the progress ring. */
  totalSeconds: number;
  /** 1-based number of the set that starts after the rest. */
  nextSet: number;
  setsTarget: number;
  onSkip: () => void;
};

type StatsPanelProps = {
  /** "side" = desktop right column, "sheet" = phone bottom sheet. */
  variant: "side" | "sheet";
  /** Reps in the current set. */
  reps: number;
  repsTarget: number;
  /** Primary angle for the active exercise (knee or elbow). */
  angle: number | null;
  angleLabel: string;
  consistency: number;
  feedback: string | null;
  showTechnical: boolean;
  /** When set, the rest card replaces the reps card. */
  rest: RestInfo | null;
  isPaused: boolean;
  pauseDisabled: boolean;
  onTogglePause: () => void;
  onEnd: () => void;
};

function formatAngle(angle: number | null) {
  return angle === null ? "—" : `${Math.round(angle)}°`;
}

/** 60 → "1:00", 45 → "0:45" */
function formatRest(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** Bumps when reps go up; a reset to 0 doesn't animate. */
function RepNumber({ reps, className }: { reps: number; className: string }) {
  return (
    <BumpOnChange
      value={reps}
      className={`font-extrabold leading-none tabular-nums tracking-tight ${className}`}
    >
      {reps}
    </BumpOnChange>
  );
}

const RING_STROKE = 6;

/**
 * Rest countdown inside a ring that drains linearly over the whole rest. The
 * ring is a CSS animation started when the rest card mounts; the number only
 * changes once per second. With reduced motion the ring steps once per
 * second instead of sweeping.
 */
function RestCountdown({
  rest,
  size,
  className,
}: {
  rest: RestInfo;
  size: number;
  className: string;
}) {
  const reduceMotion = useReducedMotion();
  const radius = (size - RING_STROKE) / 2;
  const length = 2 * Math.PI * radius;
  const elapsed = rest.totalSeconds > 0 ? 1 - rest.secondsLeft / rest.totalSeconds : 1;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg
        aria-hidden="true"
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--color-track)"
          strokeWidth={RING_STROKE}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--color-brand-accent)"
          strokeWidth={RING_STROKE}
          strokeLinecap="round"
          strokeDasharray={length}
          strokeDashoffset={reduceMotion ? length * elapsed : 0}
          className={reduceMotion ? undefined : "fx-rest-ring"}
          style={
            {
              "--ring-length": `${length}px`,
              "--ring-duration": `${rest.totalSeconds}s`,
            } as CSSProperties
          }
        />
      </svg>
      <p
        role="timer"
        aria-label={`Rest: ${rest.secondsLeft} seconds left`}
        className={`absolute inset-0 flex items-center justify-center font-extrabold leading-none tabular-nums tracking-tight ${className}`}
      >
        {formatRest(rest.secondsLeft)}
      </p>
    </div>
  );
}

function Buttons({
  isPaused,
  pauseDisabled,
  onTogglePause,
  onEnd,
  className = "",
}: {
  isPaused: boolean;
  pauseDisabled: boolean;
  onTogglePause: () => void;
  onEnd: () => void;
  className?: string;
}) {
  return (
    <div className={`grid grid-cols-2 gap-3 ${className}`}>
      <button
        type="button"
        onClick={onTogglePause}
        aria-pressed={isPaused}
        disabled={pauseDisabled}
        title={pauseDisabled ? "Rep counting is already paused during rest" : undefined}
        className={`${BUTTON_QUIET} px-3! short:py-2.5!`}
      >
        {isPaused ? "Resume" : "Pause"}
      </button>
      <button type="button" onClick={onEnd} className={`${BUTTON_STRONG} px-3! short:py-2.5!`}>
        End workout
      </button>
    </div>
  );
}

export default function StatsPanel({
  variant,
  reps,
  repsTarget,
  angle,
  angleLabel,
  consistency,
  feedback,
  showTechnical,
  rest,
  isPaused,
  pauseDisabled,
  onTogglePause,
  onEnd,
}: StatsPanelProps) {
  // The old card fades out (150 ms) before the new one rises in.
  const feedbackCard = (
    <FadeSwap
      value={feedback}
      exitMs={150}
      enterClassName="fx-card-in"
      exitClassName="fx-card-out"
    >
      {(message) => (
        <FeedbackCard
          feedback={message}
          tone={feedbackTone(message)}
          showTechnical={showTechnical}
        />
      )}
    </FadeSwap>
  );
  const buttons = (className?: string) => (
    <Buttons
      isPaused={isPaused}
      pauseDisabled={pauseDisabled}
      onTogglePause={onTogglePause}
      onEnd={onEnd}
      className={className}
    />
  );
  const target = (
    <span className="ml-1 text-lg font-semibold tabular-nums text-zinc-500 dark:text-zinc-400">
      / {repsTarget}
    </span>
  );

  if (variant === "sheet") {
    return (
      <section
        aria-label="Workout stats"
        className="relative z-10 -mt-6 flex flex-col gap-4 rounded-t-3xl border border-line bg-white p-5 shadow-soft dark:border-white/8 dark:bg-surface-raised md:hidden short:mt-0 short:flex short:min-h-0 short:gap-2 short:rounded-card short:p-3"
      >
        {rest ? (
          <div className="flex items-center justify-between gap-3 motion-safe:animate-feedback-in">
            <div className="flex min-w-0 items-center gap-3">
              <RestCountdown rest={rest} size={104} className="text-[28px]" />
              <div>
                <h2 className={LABEL}>Rest</h2>
                <p className="mt-1 text-sm text-zinc-500 tabular-nums dark:text-zinc-400">
                  Next set: {rest.nextSet} of {rest.setsTarget}
                </p>
              </div>
            </div>
            <button type="button" onClick={rest.onSkip} className={`${BUTTON_QUIET} shrink-0 px-3!`}>
              Skip rest
            </button>
          </div>
        ) : (
          <div className="flex items-end justify-between">
            <div>
              <h2 className={LABEL}>Reps</h2>
              <p className="mt-1">
                <RepNumber reps={reps} className="text-[72px] max-md:text-brand-accent short:text-[48px]" />
                {target}
              </p>
            </div>
            <div className="text-right">
              <h2 className={LABEL}>{angleLabel}</h2>
              <p className="mt-1 text-[32px] font-extrabold leading-none tabular-nums">
                {formatAngle(angle)}
              </p>
            </div>
          </div>
        )}
        <div className="short:min-h-0 short:flex-1 short:overflow-y-auto">{feedbackCard}</div>
        {/* Stays on screen when the phone is too short for the whole sheet */}
        {buttons("sticky bottom-0 z-10 -mx-5 -mb-5 bg-white px-5 pb-5 pt-2 dark:bg-surface-raised short:static short:mx-0 short:mb-0 short:p-0")}
      </section>
    );
  }

  return (
    <aside aria-label="Workout stats" className="hidden min-h-0 flex-col gap-4 md:flex short:hidden">
      {rest ? (
        <section
          aria-labelledby="rest-heading"
          className={`${CARD} px-6 pb-5 pt-5 motion-safe:animate-feedback-in`}
        >
          <h2 id="rest-heading" className={LABEL}>
            Rest
          </h2>
          <div className="mt-3 flex justify-center">
            <RestCountdown rest={rest} size={160} className="text-[44px]" />
          </div>
          <div className="mt-4 flex items-center justify-between gap-3">
            <p className="text-base text-text-muted tabular-nums dark:text-zinc-400">
              Next set: {rest.nextSet} of {rest.setsTarget}
            </p>
            <button type="button" onClick={rest.onSkip} className={`${BUTTON_QUIET} py-2.5`}>
              Skip rest
            </button>
          </div>
        </section>
      ) : (
        <section className={`${CARD} px-6 pb-6 pt-5`}>
          <h2 className={LABEL}>Reps</h2>
          <p className="mt-2">
            <RepNumber reps={reps} className="text-[128px] [@media(max-height:790px)]:text-[96px]" />
            {target}
          </p>
        </section>
      )}

      <div className="grid grid-cols-2 gap-4">
        <section className={`${CARD} p-3 lg:p-4`}>
          <h2 className={LABEL}>{angleLabel}</h2>
          <p className="mt-2 text-4xl lg:text-5xl font-extrabold leading-none tabular-nums tracking-tight">
            {formatAngle(angle)}
          </p>
        </section>
        <section className={`${CARD} p-3 lg:p-4`}>
          <h2 className={LABEL}>Consistency</h2>
          <p className="mt-2 text-4xl lg:text-5xl font-extrabold leading-none tabular-nums tracking-tight">
            {consistency}%
          </p>
        </section>
      </div>

      {feedbackCard}

      {/* Same figure as the card above; left out during rest, when the ring needs the room */}
      {!rest && (
        <section className={`${CARD} p-4`}>
          <div className="flex items-center justify-between">
            <h2 id="form-consistency-label" className={LABEL}>
              Form consistency
            </h2>
            <span className="text-sm font-semibold tabular-nums text-zinc-500 dark:text-zinc-400">
              {consistency}%
            </span>
          </div>
          <div
            role="progressbar"
            aria-labelledby="form-consistency-label"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={consistency}
            className="mt-3 h-3 overflow-hidden rounded-full bg-track dark:bg-white/10"
          >
            <div
              className="h-full rounded-full bg-brand-accent motion-safe:transition-[width] motion-safe:duration-300 motion-safe:ease-out"
              style={{ width: `${consistency}%` }}
            />
          </div>
        </section>
      )}

      {buttons("mt-auto")}
    </aside>
  );
}
