"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { PANEL, Pill } from "@/components/app/parts";
import TrainerModel from "@/components/hero/TrainerModel";
import { MUSCLES } from "@/components/MusclePicker";
import { usePlan } from "@/components/PlanProvider";
import { BUTTON_PRIMARY, SCENE } from "@/components/ui";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { EXERCISES, type ExerciseId } from "@/lib/exercises/registry";
import { levelsFor } from "@/lib/landing/plans";

export default function AppWorkoutDetail({ exercise }: { exercise: ExerciseId }) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const { exerciseId, plan: current, setPlan } = usePlan();
  const levels = levelsFor(exercise);
  // The plan picked on the previous screen, or the default on a direct visit.
  const [plan, choose] = useState(exerciseId === exercise ? current : levels[1].plan);
  const [playing, setPlaying] = useState(true);
  const { label, steps, angleLabel } = EXERCISES[exercise];

  return (
    <>
      <div className={`relative -mx-4 -mt-4 h-[320px] overflow-hidden ${SCENE}`}>
        <TrainerModel exercise={exercise} playing={playing && !reduceMotion} preload className="absolute inset-x-0 top-[4%] h-[76%]" />
        <Link href="/app/workouts" aria-label="Back to workouts" className="focus-ring absolute left-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-black/40"><ChevronLeft aria-hidden="true" className="h-6 w-6" /></Link>
        {!reduceMotion && (
          <button type="button" onClick={() => setPlaying((p) => !p)} className="focus-ring absolute right-3 top-3 min-h-11 rounded-full bg-black/40 px-4 text-sm">{playing ? "Pause" : "Play"}</button>
        )}
        <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-surface-base to-transparent px-4 pb-3 pt-14">
          <h1 className="text-3xl font-bold tracking-tight">{label}</h1>
          <p className="text-sm text-zinc-200">{MUSCLES[exercise]} · {angleLabel.toLowerCase()} tracked live</p>
        </div>
      </div>

      <div role="group" aria-label="Level" className="mt-4 flex gap-2">
        {levels.map((l) => (
          <Pill key={l.name} selected={l.plan.setsTarget === plan.setsTarget && l.plan.repsTarget === plan.repsTarget && l.plan.restSeconds === plan.restSeconds} onSelect={() => choose(l.plan)}>{l.name}</Pill>
        ))}
      </div>
      <dl className={`${PANEL} mt-3 grid grid-cols-3 p-5 text-center`}>
        {[["Sets", plan.setsTarget], ["Reps", plan.repsTarget], ["Rest", `${plan.restSeconds} s`]].map(([k, v]) => (
          <div key={k}>
            <dt className="text-sm text-zinc-300">{k}</dt>
            <dd className="text-2xl font-bold tabular-nums text-brand-accent">{v}</dd>
          </div>
        ))}
      </dl>
      <h2 className="mt-5 font-semibold">Overview</h2>
      <ol className={`${PANEL} mt-3 px-5`}>
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-4 border-b border-white/8 py-4 last:border-0">
            <span aria-hidden="true" className="font-bold tabular-nums text-brand-accent">{i + 1}</span>
            <span>
              <span className="block font-semibold">{s.title}</span>
              <span className="block text-sm text-zinc-300">{s.body}</span>
            </span>
          </li>
        ))}
      </ol>
      <button type="button" onClick={() => { setPlan(plan); router.push("/setup"); }} className={`${BUTTON_PRIMARY} mt-5 w-full`}>Start {label.toLowerCase()}</button>
    </>
  );
}
