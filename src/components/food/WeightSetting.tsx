"use client";

import { useState, useSyncExternalStore } from "react";
import { DEFAULT_WEIGHT_KG } from "@/lib/nutrition/energy";
import { readWeight, saveWeight, subscribeNutrition, WEIGHT_LIMITS } from "@/lib/nutrition/storage";

/** Body weight, used only for the workout energy estimate. */
export default function WeightSetting() {
  const saved = useSyncExternalStore(subscribeNutrition, readWeight, () => null);
  const [problem, setProblem] = useState<string | null>(null);

  const change = (text: string) => {
    const kg = text.trim() === "" ? null : Number(text);
    if (kg !== null && !(kg >= WEIGHT_LIMITS.min && kg <= WEIGHT_LIMITS.max)) {
      setProblem(`Enter ${WEIGHT_LIMITS.min} to ${WEIGHT_LIMITS.max} kg, or leave it empty.`);
      return;
    }
    setProblem(saveWeight(kg) ? null : "Your browser couldn’t save this. It’s kept until you close the page.");
  };

  return (
    <div className="py-3">
      <div className="flex items-center justify-between gap-4">
        <label htmlFor="setting-weight" className="text-base font-semibold">
          Body weight (kg)
        </label>
        <input
          id="setting-weight"
          type="number"
          inputMode="decimal"
          min={WEIGHT_LIMITS.min}
          max={WEIGHT_LIMITS.max}
          step="any"
          defaultValue={saved ?? ""}
          placeholder={String(DEFAULT_WEIGHT_KG)}
          aria-describedby="setting-weight-note"
          aria-invalid={problem !== null}
          onChange={(e) => change(e.target.value)}
          className="min-h-11 w-24 rounded-xl border border-zinc-500 bg-white px-3 text-base tabular-nums text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand dark:bg-white/5 dark:text-white"
        />
      </div>
      <p id="setting-weight-note" className="mt-1 text-sm leading-normal text-zinc-500 dark:text-zinc-400">
        Optional. Used only for the workout energy estimate, and kept on this device. {DEFAULT_WEIGHT_KG} kg is assumed if empty.
      </p>
      {problem && <p role="alert" className="mt-1 text-sm text-warn-text dark:text-amber-300">{problem}</p>}
    </div>
  );
}
