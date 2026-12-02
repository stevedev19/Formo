/**
 * Removes food names from Sentry data. Request records hold the food search
 * words, and click records hold button labels such as "Remove banana".
 */
const SEARCH_URL = /(\/api\/food\/search)\?[^\s"'<>]*/g;
const LABEL_ATTRIBUTE = /\[(?:aria-label|title|alt)=(?:"[^"]*"?|[^\]]*)\]?/g;
const QUERY_KEY = /^(?:url\.query|http\.query|query_string|http\.request\.query)$/;
const MAX_DEPTH = 10;

const scrubText = (text: string) => text.replace(SEARCH_URL, "$1").replace(LABEL_ATTRIBUTE, "");

/** Cleans a Sentry event, breadcrumb or span in place and returns it. */
export function scrubFood<T>(value: T, depth = 0): T {
  if (typeof value === "string") return scrubText(value) as T;
  if (value === null || typeof value !== "object" || depth > MAX_DEPTH) return value;
  const record = value as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (QUERY_KEY.test(key)) {
      delete record[key];
      continue;
    }
    const child = record[key];
    const clean = scrubFood(child, depth + 1);
    if (clean !== child) record[key] = clean;
  }
  return value;
}
