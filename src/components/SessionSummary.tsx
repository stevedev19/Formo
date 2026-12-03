import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import EstimateNote from "@/components/food/EstimateNote";
import { BUTTON_PRIMARY, BUTTON_QUIET, CARD, H1, LABEL } from "@/components/ui";
import { EXERCISES } from "@/lib/exercises/registry";
import { DEFAULT_WEIGHT_KG, estimateWorkoutKcal } from "@/lib/nutrition/energy";
import { readWeight, subscribeNutrition } from "@/lib/nutrition/storage";
import type { LastSession } from "@/lib/session/lastSession";
import { formatDuration } from "@/lib/session/summary";

type SessionSummaryProps = {
  session: LastSession;
  onRestart: () => void;
};

export default function SessionSummary({ session, onRestart }: SessionSummaryProps) {
  const weight = useSyncExternalStore(subscribeNutrition, readWeight, () => null);
  const kcal = Math.round(
    estimateWorkoutKcal({ exercise: session.exerciseId, durationSeconds: session.durationSec, bodyWeightKg: weight }),
  );
  const stats: [label: string, value: string][] = [
    ["Reps", String(session.reps)],
    ["Average form", session.averageForm === null ? "—" : String(Math.round(session.averageForm))],
    ["Best depth", session.bestDepth === null ? "—" : `${session.bestDepth}°`],
    ["Duration", formatDuration(session.durationSec)],
  ];

  return (
    <section
      aria-labelledby="summary-heading"
      className={`${CARD} p-6 motion-safe:animate-feedback-in md:mx-auto md:max-w-2xl`}
    >
      <div className="m-hero">
      <Star aria-hidden="true" className="mx-auto mb-4 h-16 w-16 rounded-full border-8 border-brand-ink/25 bg-brand-ink fill-brand-accent stroke-none p-2 md:hidden" />
      <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-good-title dark:text-brand-accent">
        Workout complete · {EXERCISES[session.exerciseId].label}
      </p>
      <h1 id="summary-heading" className={`mt-2 ${H1}`}>
        {session.reps > 0 ? "Nice work." : "Session ended."}
      </h1>
      <p className="mt-2 text-lg leading-normal text-text-muted dark:text-zinc-400">
        {session.reps > 0
          ? "Here’s how your workout went. Consistency counts more than speed."
          : "No reps were counted this time. Check the setup steps and try again."}
      </p>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-button border border-line p-4 dark:border-white/8">
            <dt className={LABEL}>{label}</dt>
            <dd className="mt-2 text-2xl font-extrabold leading-none tabular-nums tracking-tight min-[360px]:text-3xl">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-3 rounded-button border border-line p-4 dark:border-white/8">
        <p className="text-lg font-semibold tabular-nums">Estimated energy: about {kcal} kcal</p>
        <p className="mt-1 text-sm leading-normal text-text-muted dark:text-zinc-400">
          A rough figure from workout time (rest between sets included) and{" "}
          {weight === null ? `an assumed body weight of ${DEFAULT_WEIGHT_KG} kg` : "the body weight in your settings"}. It isn’t
          measured from your movement.
        </p>
        <EstimateNote className="mt-2" />
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        <Link href="/" className={`${BUTTON_QUIET} text-center`}>
          Back to exercises
        </Link>
        <button type="button" onClick={onRestart} className={BUTTON_PRIMARY}>
          Start another set
        </button>
      </div>
    </section>
  );
}
