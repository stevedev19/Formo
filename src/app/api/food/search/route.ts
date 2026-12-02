import type { NextRequest } from "next/server";
import { MAX_QUERY_LENGTH, trimFoods, type FoodSearchResponse } from "@/lib/nutrition/search";

const USDA_SEARCH_URL = "https://api.nal.usda.gov/fdc/v1/foods/search";
const UNAVAILABLE = "Food search isn’t available right now. Please try again in a moment.";

// Always 200: the page shows `message` instead of handling status codes.
const reply = (body: FoodSearchResponse) => Response.json(body, { headers: { "Cache-Control": "no-store" } });

export async function GET(request: NextRequest) {
  const query = (request.nextUrl.searchParams.get("query") ?? "").trim().slice(0, MAX_QUERY_LENGTH);
  if (!query) return reply({ foods: [] });

  const key = process.env.USDA_API_KEY;
  if (!key) return reply({ foods: [], message: UNAVAILABLE });

  try {
    // Key in a header and search words in the body, so neither is in a URL that logs or traces record.
    const response = await fetch(USDA_SEARCH_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Api-Key": key },
      body: JSON.stringify({ query, pageSize: 20 }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return reply({ foods: [], message: UNAVAILABLE });
    return reply({ foods: trimFoods(await response.json()) });
  } catch {
    // Not reported: the error could carry the search words.
    return reply({ foods: [], message: UNAVAILABLE });
  }
}
