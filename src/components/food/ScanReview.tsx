"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw, X } from "lucide-react";
import NutrientStrip from "@/components/food/NutrientStrip";
import { BUTTON_PRIMARY } from "@/components/ui";
import { dayTotals } from "@/lib/nutrition/log";
import type { ScannedFood } from "@/lib/nutrition/scan";

const ROUND = "focus-ring flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white";

type Row = { id: number; food: ScannedFood; name: string; grams: string };
type ScanReviewProps = {
  photoUrl: string;
  foods: ScannedFood[];
  onLog: (items: { food: ScannedFood; name: string; grams: number }[]) => void;
  onRescan: () => void;
};

const isValid = (r: Row) => r.name.trim() !== "" && Number(r.grams) > 0 && Number(r.grams) <= 100_000;

/** Guesses from a photo, to correct or remove. Nothing is logged until Log food is pressed. */
export default function ScanReview({ photoUrl, foods, onLog, onRescan }: ScanReviewProps) {
  const [rows, setRows] = useState<Row[]>(() => foods.map((food, id) => ({ id, food, name: food.name, grams: String(Math.round(food.grams)) })));
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), []);

  const change = (id: number, patch: Partial<Row>) => setRows((all) => all.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const remove = (id: number) => {
    setRows((all) => all.filter((r) => r.id !== id));
    headingRef.current?.focus(); // the pressed button is gone
  };
  const entries = rows.filter(isValid).map((r) => ({ ...r.food, id: String(r.id), grams: Number(r.grams), loggedAt: "" }));
  const ready = rows.length > 0 && rows.every(isValid);

  return (
    <form
      noValidate
      aria-labelledby="results-heading"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) onLog(rows.map((r) => ({ food: r.food, name: r.name.trim(), grams: Number(r.grams) })));
      }}
      className="dark overflow-hidden rounded-card bg-black text-white"
    >
      <div className="relative px-3 pt-4">
        <button type="button" aria-label="Scan again" onClick={onRescan} className={`${ROUND} absolute right-3 top-3 z-10`}><RotateCcw aria-hidden="true" className="h-5 w-5" /></button>
        {/* A local blob: next/image has nothing to optimise. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photoUrl} alt="Your food photo" className="mx-auto aspect-square w-[70%] max-w-[300px] rounded-full border-4 border-white/10 object-cover" />
        <NutrientStrip totals={dayTotals({ date: "", entries })} className="relative -mt-12" />
      </div>
      <div className="mt-3 rounded-t-card bg-surface-raised p-5">
        <h3 ref={headingRef} tabIndex={-1} id="results-heading" className="text-xl font-bold tracking-tight outline-none">Check before adding</h3>
        <p className="mt-1 text-sm leading-normal text-zinc-300">
          AI guesses from your photo. Names, amounts and calories can be well off, so correct them first. Don’t use this to check for allergens.
        </p>
        <ul className="mt-2">
          {rows.map((r) => (
            <li key={r.id} className="border-b border-white/15 py-3">
              <div className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <input aria-label="Food" value={r.name} maxLength={80} autoComplete="off" onChange={(e) => change(r.id, { name: e.target.value })} className="focus-ring min-h-11 w-full rounded bg-transparent text-lg" />
                  <p className="text-base tabular-nums text-zinc-300">{isValid(r) ? `About ${Math.round((r.food.kcalPer100g * Number(r.grams)) / 100)} kcal` : "Enter a name and how many grams you had."}</p>
                </div>
                <label className="flex min-h-11 items-center gap-1 rounded-button bg-black px-3">
                  <input type="number" aria-label={`Grams of ${r.name || "this food"}`} inputMode="decimal" min="0" step="any" value={r.grams} aria-invalid={!isValid(r)} onChange={(e) => change(r.id, { grams: e.target.value })} className="focus-ring min-h-11 w-14 rounded bg-transparent text-right text-base tabular-nums" />
                  <span aria-hidden="true">g</span>
                </label>
                <button type="button" aria-label={`Remove ${r.name || "food"}`} onClick={() => remove(r.id)} className={ROUND}><X aria-hidden="true" className="h-4 w-4" /></button>
              </div>
            </li>
          ))}
        </ul>
        {rows.length === 0 && <p className="py-4 text-zinc-300">Nothing left to log. Scan again, or search for a food.</p>}
        <button type="submit" disabled={!ready} className={`${BUTTON_PRIMARY} mt-5 w-full rounded-full! uppercase tracking-wide`}>Log food</button>
      </div>
    </form>
  );
}
