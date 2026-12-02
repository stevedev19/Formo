/** Food log maths. Pure: no storage, no clock, no DOM. */

export interface FoodEntry {
  id: string;
  name: string;
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  grams: number;
  /** ISO timestamp. */
  loggedAt: string;
}

export interface DayLog {
  /** Local calendar day, YYYY-MM-DD. */
  date: string;
  entries: FoodEntry[];
}

export interface Totals {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export function addEntry(day: DayLog, entry: FoodEntry): DayLog {
  return { ...day, entries: [...day.entries, entry] };
}

export function removeEntry(day: DayLog, id: string): DayLog {
  return { ...day, entries: day.entries.filter((e) => e.id !== id) };
}

export function entryTotals(e: FoodEntry): Totals {
  const scale = e.grams / 100;
  return {
    kcal: e.kcalPer100g * scale,
    protein: e.proteinPer100g * scale,
    carbs: e.carbsPer100g * scale,
    fat: e.fatPer100g * scale,
  };
}

export function dayTotals(day: DayLog): Totals {
  return day.entries.map(entryTotals).reduce(
    (sum, t) => ({
      kcal: sum.kcal + t.kcal,
      protein: sum.protein + t.protein,
      carbs: sum.carbs + t.carbs,
      fat: sum.fat + t.fat,
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
}

export const LOW_DAY_KCAL = 800;
export const HIGH_DAY_KCAL = 5000;

/** Whether a day's total calls for the "talk to a professional" note. An empty day never does. */
export function isExtremeDay(day: DayLog): boolean {
  if (day.entries.length === 0) return false;
  const { kcal } = dayTotals(day);
  return kcal < LOW_DAY_KCAL || kcal > HIGH_DAY_KCAL;
}
