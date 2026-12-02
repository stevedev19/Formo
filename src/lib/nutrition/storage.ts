/** Food log and body weight, kept in this browser only. Never sent to analytics or the server. */
import type { DayLog, FoodEntry } from "./log";

const DAY_PREFIX = "fitvision:food-log:";
const WEIGHT_KEY = "fitvision:body-weight-kg";
export const WEIGHT_LIMITS = { min: 20, max: 400 } as const;

// Values that couldn't be stored, so the page keeps working until it's closed.
const unsaved = new Map<string, string | null>();
const listeners = new Set<() => void>();

export function subscribeNutrition(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener); // changes made in other tabs
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function read(key: string): string | null {
  const pending = unsaved.get(key);
  if (pending !== undefined) return pending;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** False when the browser refused to store the value. */
function write(key: string, value: string | null): boolean {
  let saved = true;
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    unsaved.delete(key);
  } catch {
    unsaved.set(key, value);
    saved = false;
  }
  listeners.forEach((listener) => listener());
  return saved;
}

/** Local calendar day as YYYY-MM-DD. */
export function dayKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The raw stored text (a stable value for useSyncExternalStore), or null. */
export const readRawDay = (date: string) => read(DAY_PREFIX + date);
export const saveDay = (day: DayLog) =>
  write(DAY_PREFIX + day.date, day.entries.length ? JSON.stringify(day) : null);

const isAmount = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;

function isEntry(v: unknown): v is FoodEntry {
  if (typeof v !== "object" || v === null) return false;
  const e = v as Record<string, unknown>;
  return (
    [e.id, e.name, e.loggedAt].every((s) => typeof s === "string") &&
    [e.kcalPer100g, e.proteinPer100g, e.carbsPer100g, e.fatPer100g, e.grams].every(isAmount)
  );
}

/** Parses stored text. Malformed entries are left out. */
export function parseDay(date: string, raw: string | null): DayLog {
  try {
    const v = JSON.parse(raw ?? "null") as { entries?: unknown } | null;
    return { date, entries: Array.isArray(v?.entries) ? v.entries.filter(isEntry) : [] };
  } catch {
    return { date, entries: [] };
  }
}

/** Body weight in kg, or null when none is set. */
export function readWeight(): number | null {
  const kg = Number(read(WEIGHT_KEY) ?? NaN);
  return kg >= WEIGHT_LIMITS.min && kg <= WEIGHT_LIMITS.max ? kg : null;
}
export const saveWeight = (kg: number | null) => write(WEIGHT_KEY, kg === null ? null : String(kg));
