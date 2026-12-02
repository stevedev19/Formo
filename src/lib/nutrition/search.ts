/** Shapes shared by the food search route and the /food page. No secrets here. */

export interface FoodResult {
  fdcId: number;
  description: string;
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
}

export interface FoodSearchResponse {
  foods: FoodResult[];
  /** Shown to the user when the search couldn't run. */
  message?: string;
}

export const MAX_QUERY_LENGTH = 100;

// FoodData Central nutrient ids.
const ENERGY_KCAL = 1008;
const PROTEIN = 1003;
const CARBS = 1005;
const FAT = 1004;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

/** Keeps foods that have a name and all four values: a missing value is not a zero. */
export function trimFoods(body: unknown): FoodResult[] {
  if (!isRecord(body) || !Array.isArray(body.foods)) return [];
  return body.foods.flatMap((food: unknown): FoodResult[] => {
    if (!isRecord(food) || !Number.isInteger(food.fdcId)) return [];
    if (typeof food.description !== "string" || !food.description) return [];
    if (!Array.isArray(food.foodNutrients)) return [];
    const value = (id: number) => {
      const found: unknown = (food.foodNutrients as unknown[]).find((n) => isRecord(n) && n.nutrientId === id);
      return isRecord(found) && typeof found.value === "number" && found.value >= 0 ? found.value : null;
    };
    const [kcal, protein, carbs, fat] = [ENERGY_KCAL, PROTEIN, CARBS, FAT].map(value);
    if (kcal === null || protein === null || carbs === null || fat === null) return [];
    return [{
      fdcId: food.fdcId as number,
      description: food.description,
      kcalPer100g: kcal,
      proteinPer100g: protein,
      carbsPer100g: carbs,
      fatPer100g: fat,
    }];
  });
}
