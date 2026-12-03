"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Pill } from "@/components/app/parts";
import { SCENE } from "@/components/ui";
import { TRAINER_CLIPS } from "@/lib/landing/trainer";
import { usePlan } from "@/components/PlanProvider";
import { EXERCISES, EXERCISE_IDS, type ExerciseId } from "@/lib/exercises/registry";
import { levelsFor } from "@/lib/landing/plans";

export default function AppWorkouts() {
  const router = useRouter();
  const { setPlan } = usePlan();
  const [filter, setFilter] = useState<ExerciseId | null>(null);
  const shown = EXERCISE_IDS.filter((id) => filter === null || id === filter);

  return (
    <>
      <h1 className="py-3 text-center text-lg font-semibold">Workouts</h1>
      <div role="group" aria-label="Filter by exercise" className="-mx-4 flex gap-2 overflow-x-auto px-4 py-2">
        <Pill selected={filter === null} onSelect={() => setFilter(null)}>All</Pill>
        {EXERCISE_IDS.map((id) => (
          <Pill key={id} selected={filter === id} onSelect={() => setFilter(id)}>{EXERCISES[id].label}</Pill>
        ))}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-3">
        {shown.flatMap((id) =>
          levelsFor(id).map(({ name, plan }) => (
            <li key={`${id}-${name}`}>
              <button type="button" onClick={() => { setPlan(plan); router.push(`/app/workouts/${id}`); }} className={`focus-ring relative block aspect-[4/5] w-full overflow-hidden rounded-card text-left ${SCENE}`}>
                <span className="absolute inset-x-1 top-[4%] h-[62%]">
                  <Image src={TRAINER_CLIPS[id].still} alt="" fill sizes="215px" className="object-contain" />
                </span>
                <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-surface-base via-surface-base/90 to-transparent px-3 pb-3 pt-8">
                  <span className="block font-semibold">{EXERCISES[id].label}</span>
                  <span className="block text-sm text-zinc-300">{name}</span>
                  <span className="mt-1 block text-sm font-semibold tabular-nums text-brand-accent">{plan.setsTarget} × {plan.repsTarget} reps</span>
                </span>
              </button>
            </li>
          )),
        )}
      </ul>
    </>
  );
}
