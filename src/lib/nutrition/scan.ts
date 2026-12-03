/** Shapes shared by the photo scan route and the scanner. No secrets here. */

export interface ScannedFood {
  name: string;
  grams: number;
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  /** Where the food is in the photo: 0–1 from the left and top. */
  x: number;
  y: number;
}

export interface ScanResponse {
  foods: ScannedFood[];
  /** Shown to the user when the scan couldn't run. */
  message?: string;
}

export const MAX_PHOTO_BYTES = 1_500_000;
export const MAX_FOODS = 8;

const NUMBERS = {
  grams: 5000, kcalPer100g: 950, proteinPer100g: 100, carbsPer100g: 100, fatPer100g: 100, x: 1, y: 1,
} as const;
type NumberField = keyof typeof NUMBERS;

/** JSON schema for the model's answer. */
export const SCAN_SCHEMA = {
  type: "object",
  properties: {
    foods: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          ...Object.fromEntries(Object.keys(NUMBERS).map((field) => [field, { type: "number" }])),
        },
        required: ["name", ...Object.keys(NUMBERS)],
        additionalProperties: false,
      },
    },
  },
  required: ["foods"],
  additionalProperties: false,
};

/** Keeps only plausible foods. The answer describes a photo, so nothing in it is trusted. */
export function cleanFoods(answer: unknown): ScannedFood[] {
  const foods = (answer as { foods?: unknown } | null)?.foods;
  if (!Array.isArray(foods)) return [];
  return foods
    .flatMap((food: unknown): ScannedFood[] => {
      if (typeof food !== "object" || food === null) return [];
      const f = food as Record<string, unknown>;
      if (typeof f.name !== "string" || !f.name.trim()) return [];
      const fields = Object.entries(NUMBERS) as [NumberField, number][];
      const plausible = fields.every(([field, max]) => {
        const value = f[field];
        return typeof value === "number" && value >= 0 && value <= max;
      });
      if (!plausible || f.grams === 0) return [];
      const numbers = Object.fromEntries(fields.map(([field]) => [field, f[field]])) as Record<NumberField, number>;
      return [{ name: f.name.trim().slice(0, 80), ...numbers }];
    })
    .slice(0, MAX_FOODS);
}

/**
 * Where a point of a photo lands (in %) inside a frame the photo fills
 * (object-fit: cover). Kept away from the edges so a tag stays inside.
 */
export function tagPosition(point: { x: number; y: number }, photoAspect: number, frameAspect: number) {
  const shownX = Math.min(1, frameAspect / photoAspect);
  const shownY = Math.min(1, photoAspect / frameAspect);
  const inside = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));
  return {
    left: inside(((point.x - 0.5) / shownX + 0.5) * 100, 20, 80),
    top: inside(((point.y - 0.5) / shownY + 0.5) * 100, 24, 74),
  };
}
