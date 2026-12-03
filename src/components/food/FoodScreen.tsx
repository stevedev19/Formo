"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import EstimateNote from "@/components/food/EstimateNote";
import FoodResultRow from "@/components/food/FoodResultRow";
import FoodScanner from "@/components/food/FoodScanner";
import PlateScene, { QuickSearches } from "@/components/food/PlateScene";
import { BUTTON_PRIMARY, CARD, H1, LABEL } from "@/components/ui";
import { trackEvent } from "@/lib/analytics";
import { addEntry, dayTotals, entryTotals, isExtremeDay, removeEntry, type DayLog } from "@/lib/nutrition/log";
import { MAX_QUERY_LENGTH, type FoodResult, type FoodSearchResponse } from "@/lib/nutrition/search";
import type { ScannedFood } from "@/lib/nutrition/scan";
import { dayKey, parseDay, readRawDay, saveDay, subscribeNutrition } from "@/lib/nutrition/storage";

const ICON_BUTTON =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-black/10 bg-white text-ink " +
  "focus-ring " +
  "disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/8 dark:bg-white/5 dark:text-white";
const SEARCH_FAILED = "Food search isn’t available right now. Please try again in a moment.";

const grams = (n: number) => `${Math.round(n)} g`;
/** Midday avoids daylight-saving edges. */
const atNoon = (date: string) => new Date(`${date}T12:00:00`);
const shiftDay = (date: string, by: number) => {
  const d = atNoon(date);
  d.setDate(d.getDate() + by);
  return dayKey(d);
};
const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`;

function subscribeToday(listener: () => void) {
  const id = setInterval(listener, 30_000); // rolls over at midnight
  return () => clearInterval(id);
}
const readToday = () => dayKey(new Date());

export default function FoodScreen() {
  // undefined while prerendering: the day depends on the visitor's clock.
  const today = useSyncExternalStore<string | undefined>(subscribeToday, readToday, () => undefined);
  const [picked, setPicked] = useState<string | null>(null);

  useEffect(() => trackEvent("daily_log_viewed", {}), []);

  return (
    <>
      <h1 className={`${H1}`}>Food log</h1>
      <EstimateNote className="mt-3 text-base!" />
      <p className="mt-1 max-w-2xl text-sm leading-normal text-text-muted dark:text-zinc-400">
        Your food log stays on this device, in this browser. Search words go through our server to the USDA food
        database. A photo you choose to analyze goes through our server to Anthropic’s AI. Your log itself is never sent.
      </p>
      {today === undefined ? (
        <p className="mt-8 text-lg">Loading your log…</p>
      ) : (
        <Day date={picked ?? today} today={today} onPick={(date) => setPicked(date === today ? null : date)} />
      )}
    </>
  );
}

function Day({ date, today, onPick }: { date: string; today: string; onPick: (date: string) => void }) {
  const raw = useSyncExternalStore(subscribeNutrition, () => readRawDay(date), () => null);
  const day = parseDay(date, raw);
  const totals = dayTotals(day);
  const [status, setStatus] = useState("");
  const [saveFailed, setSaveFailed] = useState(false);
  const logHeadingRef = useRef<HTMLHeadingElement>(null);

  const save = (next: DayLog) => setSaveFailed(!saveDay(next));

  const add = (food: Omit<FoodResult, "fdcId">, amount: number) => {
    save(
      addEntry(parseDay(date, readRawDay(date)), {
        id: newId(),
        name: food.description,
        kcalPer100g: food.kcalPer100g,
        proteinPer100g: food.proteinPer100g,
        carbsPer100g: food.carbsPer100g,
        fatPer100g: food.fatPer100g,
        grams: amount,
        loggedAt: new Date().toISOString(),
      }),
    );
    setStatus(`Added ${food.description}.`);
    trackEvent("food_logged", {}); // name only: never what or how much
  };
  const remove = (id: string, name: string) => {
    save(removeEntry(parseDay(date, readRawDay(date)), id));
    setStatus(`Removed ${name}.`);
    logHeadingRef.current?.focus(); // the pressed button is gone
  };

  const label = date === today ? "Today" : atNoon(date).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });

  return (
    <div className="mt-8 grid items-start gap-5 lg:grid-cols-2">
      <section aria-labelledby="totals-heading" className={`${CARD} p-6 lg:col-span-2`}>
        <div className="flex items-center justify-between gap-3">
          <h2 id="totals-heading" className={LABEL}>{label} · estimated total</h2>
          <div className="flex gap-2">
            <button type="button" aria-label="Previous day" onClick={() => onPick(shiftDay(date, -1))} className={ICON_BUTTON}>
              <ChevronLeft aria-hidden="true" className="h-5 w-5" />
            </button>
            <button type="button" aria-label="Next day" disabled={date >= today} onClick={() => onPick(shiftDay(date, 1))} className={ICON_BUTTON}>
              <ChevronRight aria-hidden="true" className="h-5 w-5" />
            </button>
          </div>
        </div>
        <p className="mt-2 break-words text-6xl font-extrabold leading-none tabular-nums tracking-tight md:text-7xl">
          {Math.round(totals.kcal)} <span className="text-2xl font-semibold text-text-muted dark:text-zinc-400">kcal</span>
        </p>
        <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-2">
          {([["Protein", totals.protein], ["Carbs", totals.carbs], ["Fat", totals.fat]] as const).map(([name, value]) => (
            <div key={name} className="flex items-baseline gap-2">
              <dt className="text-sm text-text-muted dark:text-zinc-400">{name}</dt>
              <dd className="text-lg font-semibold tabular-nums">{grams(value)}</dd>
            </div>
          ))}
        </dl>
        {isExtremeDay(day) && (
          <p className="fx-card-in mt-5 rounded-button border border-line bg-canvas p-4 text-base leading-normal dark:border-white/8 dark:bg-white/5">
            If this is everything for the day, it’s outside the usual range. Nothing is wrong with logging it. For personal
            targets, a doctor or dietitian can help.
          </p>
        )}
        {saveFailed && (
          <p role="alert" className="mt-5 text-base font-semibold">
            Your browser couldn’t save this change. It will be lost when you close this page.
          </p>
        )}
      </section>

      <div className="flex min-w-0 flex-col gap-5">
      <Search onAdd={add} onAddScanned={(food, name, amount) => add({ ...food, description: name }, amount)} />

      <section aria-labelledby="entries-heading" className={`${CARD} p-6`}>
        <h2 ref={logHeadingRef} tabIndex={-1} id="entries-heading" className="text-xl font-bold tracking-tight outline-none">
          Logged foods
        </h2>
        {day.entries.length === 0 ? (
          <p className="mt-3 text-base text-text-muted dark:text-zinc-400">Nothing logged for this day yet. Search for a food to add it.</p>
        ) : (
          <ul className="mt-2">
            {day.entries.map((entry) => (
              <li key={entry.id} className="flex items-center justify-between gap-4 border-b border-line py-3 last:border-0 dark:border-white/8">
                <div className="min-w-0">
                  <p className="break-words text-base font-semibold">{entry.name}</p>
                  <p className="text-sm tabular-nums text-text-muted dark:text-zinc-400">
                    {entry.grams} g · about {Math.round(entryTotals(entry).kcal)} kcal
                  </p>
                </div>
                <button type="button" aria-label={`Remove ${entry.name}`} onClick={() => remove(entry.id, entry.name)} className={ICON_BUTTON}>
                  <Trash2 aria-hidden="true" className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      </div>

      <PlateScene className="h-60 lg:h-[480px]" />
      <p role="status" className="sr-only">{status}</p>
    </div>
  );
}

type SearchState = { phase: "idle" | "loading" } | { phase: "done"; foods: FoodResult[]; message?: string };

type SearchProps = {
  onAdd: (food: FoodResult, amount: number) => void;
  onAddScanned: (food: ScannedFood, name: string, amount: number) => void;
};

function Search({ onAdd, onAddScanned }: SearchProps) {
  const [state, setState] = useState<SearchState>({ phase: "idle" });
  const inputRef = useRef<HTMLInputElement>(null);
  const requestRef = useRef<AbortController | null>(null);

  const search = async () => {
    const query = inputRef.current?.value.trim() ?? "";
    if (!query) return inputRef.current?.focus();
    requestRef.current?.abort();
    const request = new AbortController();
    requestRef.current = request;
    setState({ phase: "loading" });
    let next: SearchState = { phase: "done", foods: [], message: SEARCH_FAILED };
    try {
      const response = await fetch(`/api/food/search?query=${encodeURIComponent(query)}`, { signal: request.signal });
      if (response.ok) next = { phase: "done", ...((await response.json()) as FoodSearchResponse) };
    } catch {
      // Keeps the friendly message. Not reported: the URL holds the search words.
    }
    if (requestRef.current === request) setState(next); // a newer search wins
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void search();
  };
  const quickSearch = (query: string) => {
    if (!inputRef.current) return;
    inputRef.current.value = query;
    inputRef.current.focus();
    void search();
  };

  return (
    <section aria-labelledby="search-heading" className={`${CARD} p-6`}>
      <h2 id="search-heading" className="text-xl font-bold tracking-tight">Add a food</h2>
      <form role="search" onSubmit={submit} className="mt-3">
        <label htmlFor="food-search" className="text-sm font-semibold">Search foods</label>
        <div className="mt-1 flex gap-3">
          {/* No name attribute: a submit before the page is ready must not put the words in the page URL. */}
          <input
            ref={inputRef}
            id="food-search"
            type="search"
            autoComplete="off"
            maxLength={MAX_QUERY_LENGTH}
            placeholder="e.g. banana"
            className="min-h-12 w-full min-w-0 rounded-button border border-zinc-500 bg-white px-4 text-base focus-ring dark:bg-white/5"
          />
          <button type="submit" className={`${BUTTON_PRIMARY} shrink-0`}>Search</button>
        </div>
      </form>
      <div className="mt-4 space-y-4">
        <QuickSearches onSearch={quickSearch} />
        <FoodScanner onAdd={onAddScanned} />
      </div>
      <p role="status" className={state.phase === "idle" ? "" : "mt-4 text-base text-text-muted dark:text-zinc-400"}>
        {state.phase === "loading" && "Searching…"}
        {state.phase === "done" &&
          (state.message ?? (state.foods.length ? `${state.foods.length} ${state.foods.length === 1 ? "food" : "foods"} found` : "No foods found. Try a simpler word."))}
      </p>
      {state.phase === "done" && state.foods.length > 0 && (
        <>
          <ul>
            {state.foods.map((food) => (
              <FoodResultRow key={food.fdcId} food={food} onAdd={(amount) => onAdd(food, amount)} />
            ))}
          </ul>
          <p className="mt-3 text-sm text-text-muted dark:text-zinc-400">Food data: USDA FoodData Central.</p>
        </>
      )}
    </section>
  );
}
