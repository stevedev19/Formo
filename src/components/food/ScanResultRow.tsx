"use client";

import { useId, useState } from "react";
import { BUTTON_PRIMARY, BUTTON_QUIET } from "@/components/ui";
import type { ScannedFood } from "@/lib/nutrition/scan";

const INPUT =
  "focus-ring mt-1 min-h-12 w-full rounded-button border border-zinc-500 bg-white px-3 text-base tabular-nums dark:bg-white/5";

/** One guess from a photo. Nothing is logged until the person checks it and adds it. */
export default function ScanResultRow({ food, onAdd }: { food: ScannedFood; onAdd: (name: string, grams: number) => void }) {
  const id = useId();
  const [name, setName] = useState(food.name);
  const [grams, setGrams] = useState(String(Math.round(food.grams)));
  const [added, setAdded] = useState(false);
  const amount = Number(grams);
  const valid = name.trim() !== "" && amount > 0 && amount <= 100_000;

  return (
    <li className="border-b border-line py-4 last:border-0 dark:border-white/8">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          onAdd(name.trim(), amount);
          setAdded(true);
        }}
      >
        <div className="grid grid-cols-[1fr_6.5rem] gap-3">
          <div>
            <label htmlFor={`${id}-name`} className="text-sm font-semibold">Food</label>
            <input id={`${id}-name`} value={name} maxLength={80} autoComplete="off" onChange={(e) => { setName(e.target.value); setAdded(false); }} className={INPUT} />
          </div>
          <div>
            <label htmlFor={`${id}-grams`} className="text-sm font-semibold">Grams</label>
            <input id={`${id}-grams`} type="number" inputMode="decimal" min="0" step="any" value={grams} aria-invalid={!valid} onChange={(e) => { setGrams(e.target.value); setAdded(false); }} className={INPUT} />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm tabular-nums text-text-muted dark:text-zinc-400">
            {valid ? `Estimated: about ${Math.round((food.kcalPer100g * amount) / 100)} kcal` : "Enter a name and how many grams you had."}
          </p>
          <button type="submit" disabled={!valid || added} className={added ? BUTTON_QUIET : BUTTON_PRIMARY}>
            {added ? "Added" : "Add to log"}
          </button>
        </div>
      </form>
    </li>
  );
}
