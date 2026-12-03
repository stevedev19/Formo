/** Foods in the bowl, offered as quick searches. */
const FOODS = [
  { name: "Salmon", query: "salmon" },
  { name: "Avocado", query: "avocado" },
  { name: "Eggs", query: "egg" },
  { name: "Green olives", query: "green olives" },
  { name: "Cucumber", query: "cucumber" },
] as const;

export default function QuickSearches({ onSearch }: { onSearch: (query: string) => void }) {
  return (
    <ul aria-label="Quick searches" className="flex flex-wrap gap-2">
      {FOODS.map(({ name, query }) => (
        <li key={name}>
          <button type="button" aria-label={`Search ${name.toLowerCase()}`} onClick={() => onSearch(query)} className="focus-ring min-h-11 rounded-full border border-line bg-canvas px-4 text-sm font-semibold dark:border-white/8 dark:bg-white/5">
            {name}
          </button>
        </li>
      ))}
    </ul>
  );
}
