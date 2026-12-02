"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { BUTTON_PRIMARY, BUTTON_QUIET } from "@/components/ui";
import type { FoodResult } from "@/lib/nutrition/search";

/** Grams are free-form: only values that can't be an amount of food are refused. */
const MAX_GRAMS = 100_000;

export default function FoodResultRow({ food, onAdd }: { food: FoodResult; onAdd: (grams: number) => void }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) inputRef.current?.select();
  }, [open]);

  const close = () => {
    setOpen(false);
    setInvalid(false);
    addRef.current?.focus();
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const grams = Number(inputRef.current?.value);
    if (!(grams > 0 && grams <= MAX_GRAMS)) return setInvalid(true);
    onAdd(grams);
    close();
  };

  return (
    <li className="border-b border-black/[0.06] py-4 last:border-0 dark:border-white/8">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="break-words text-base font-semibold">{food.description}</p>
          <p className="text-sm tabular-nums text-zinc-600 dark:text-zinc-400">
            Per 100 g: {Math.round(food.kcalPer100g)} kcal · {food.proteinPer100g} g protein · {food.carbsPer100g} g carbs · {food.fatPer100g} g fat
          </p>
        </div>
        <button
          ref={addRef}
          type="button"
          aria-expanded={open}
          aria-controls={`${id}-form`}
          aria-label={`Add ${food.description}`}
          onClick={() => (open ? close() : setOpen(true))}
          className={`${BUTTON_QUIET} shrink-0`}
        >
          Add
        </button>
      </div>
      <form id={`${id}-form`} hidden={!open} noValidate onSubmit={submit} className="mt-3">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor={`${id}-grams`} className="block text-sm font-semibold">Grams</label>
            <input
              ref={inputRef}
              id={`${id}-grams`}
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              defaultValue={100}
              aria-invalid={invalid}
              aria-describedby={invalid ? `${id}-error` : undefined}
              className="mt-1 min-h-12 w-28 rounded-xl border border-zinc-500 bg-white px-3 text-base tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand dark:bg-white/5"
            />
          </div>
          <button type="submit" className={BUTTON_PRIMARY}>Add to log</button>
          <button type="button" onClick={close} className={BUTTON_QUIET}>Cancel</button>
        </div>
        {invalid && <p id={`${id}-error`} role="alert" className="mt-2 text-sm text-warn-text dark:text-amber-300">Enter how many grams you had, such as 100.</p>}
      </form>
    </li>
  );
}
