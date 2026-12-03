"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Dumbbell, Utensils } from "lucide-react";
import { PANEL, Ring } from "@/components/app/parts";
import { usePlan } from "@/components/PlanProvider";
import { EXERCISES } from "@/lib/exercises/registry";
import { SAMPLE_WEEK } from "@/lib/landing/plans";
import { dayTotals } from "@/lib/nutrition/log";
import { dayKey, parseDay, readRawDay, subscribeNutrition } from "@/lib/nutrition/storage";
import { parseLastSession, readRawLastSession } from "@/lib/session/lastSession";
import { formatDuration } from "@/lib/session/summary";

const never = () => () => {};
const readToday = () => dayKey(new Date());

export default function AppHome() {
  const router = useRouter();
  const { setPlan } = usePlan();
  // undefined while prerendering: these depend on the visitor's browser.
  const today = useSyncExternalStore<string | undefined>(never, readToday, () => undefined);
  const rawSession = useSyncExternalStore<string | null | undefined>(never, readRawLastSession, () => undefined);
  const rawDay = useSyncExternalStore(subscribeNutrition, () => readRawDay(readToday()), () => null);

  const session = rawSession ? parseLastSession(rawSession) : null;
  const kcal = today ? Math.round(dayTotals(parseDay(today, rawDay)).kcal) : null;
  // SAMPLE_WEEK starts on Monday; getDay() on Sunday.
  const day = today ? SAMPLE_WEEK[(new Date(`${today}T12:00:00`).getDay() + 6) % 7] : null;

  return (
    <>
      <header className="flex items-center gap-3 py-2">
        <span aria-hidden="true" className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-accent text-xl font-bold text-brand-ink">F</span>
        <div>
          <h1 className="text-lg font-semibold leading-tight">Hello!</h1>
          <p className="text-sm text-zinc-300">Ready to move?</p>
        </div>
      </header>

      <section aria-labelledby="last-heading" className={`${PANEL} mt-4 p-5`}>
        <div className="flex items-center justify-between">
          <h2 id="last-heading" className="font-semibold">Last workout</h2>
          {session && <Link href="/summary" className="focus-ring inline-flex min-h-11 items-center rounded px-2 text-sm text-brand-accent">See all</Link>}
        </div>
        {session ? (
          <div className="mt-2 flex items-center justify-between gap-4">
            <dl className="space-y-1">
              {[
                [String(session.reps), EXERCISES[session.exerciseId].label.toLowerCase()],
                [session.averageForm === null ? "—" : String(Math.round(session.averageForm)), "average form"],
                [formatDuration(session.durationSec), "duration"],
              ].map(([value, label]) => (
                <div key={label} className="flex items-baseline gap-2">
                  <dt className="order-2 text-sm text-zinc-300">{label}</dt>
                  <dd className="text-2xl font-bold tabular-nums text-brand-accent">{value}</dd>
                </div>
              ))}
            </dl>
            <Ring value={session.averageForm ?? 0} />
          </div>
        ) : (
          <div className="mt-2 flex items-center justify-between gap-4">
            <p className="text-sm leading-normal text-zinc-300">Finish a workout in this tab and your reps, form and time show here.</p>
            <Ring value={0} />
          </div>
        )}
      </section>

      <Link href="/food" className={`${PANEL} focus-ring mt-3 flex items-center gap-4 p-5`}>
        <span className="flex h-11 w-11 items-center justify-center rounded-button bg-surface-base"><Utensils aria-hidden="true" className="h-5 w-5 text-brand-accent" /></span>
        <span className="flex-1">
          <span className="block font-semibold">Food today</span>
          <span className="block text-sm text-zinc-300">Estimated from your log</span>
        </span>
        <span className="text-2xl font-bold tabular-nums">{kcal ?? "—"} <span className="text-sm font-normal text-zinc-300">kcal</span></span>
      </Link>

      <section aria-labelledby="today-heading" className={`${PANEL} mt-3 p-5`}>
        <div className="flex items-center justify-between">
          <h2 id="today-heading" className="font-semibold">Suggested today{day && <span className="font-normal text-zinc-300"> · {day.focus}</span>}</h2>
          <Link href="/app/workouts" className="focus-ring inline-flex min-h-11 items-center rounded px-2 text-sm text-brand-accent">See all</Link>
        </div>
        {day?.plans.length === 0 && <p className="py-3 text-sm text-zinc-300">Rest day. Let your muscles recover.</p>}
        <ul className="mt-1 space-y-2">
          {day?.plans.map((p) => (
            <li key={p.exercise}>
              <button type="button" onClick={() => { setPlan(p); router.push(`/app/workouts/${p.exercise}`); }} className="focus-ring flex w-full items-center gap-4 rounded-button bg-surface-base p-3 text-left">
                <span className="flex h-11 w-11 items-center justify-center rounded-button bg-surface-raised"><Dumbbell aria-hidden="true" className="h-5 w-5 text-brand-accent" /></span>
                <span className="flex-1">
                  <span className="block font-semibold">{EXERCISES[p.exercise].label}</span>
                  <span className="block text-sm text-zinc-300">{p.setsTarget} sets of {p.repsTarget}</span>
                </span>
                <ChevronRight aria-hidden="true" className="h-5 w-5 text-zinc-400" />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
