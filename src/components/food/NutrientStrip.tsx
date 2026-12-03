import type { Totals } from "@/lib/nutrition/log";

/** Calories, carbs, fat and protein in one bar. */
export default function NutrientStrip({ totals, className = "" }: { totals: Totals; className?: string }) {
  const items = [
    ["Calories", `${Math.round(totals.kcal)} kcal`],
    ["Carbs", `${Math.round(totals.carbs)} g`],
    ["Fat", `${Math.round(totals.fat)} g`],
    ["Protein", `${Math.round(totals.protein)} g`],
  ];
  return (
    <dl className={`grid grid-cols-4 divide-x divide-white/20 rounded-card border border-white/20 bg-black/75 bg-[radial-gradient(60%_120%_at_50%_100%,rgb(212_255_79/0.16),transparent)] py-4 text-center text-white backdrop-blur-md ${className}`}>
      {items.map(([name, value]) => (
        <div key={name} className="min-w-0 px-1">
          <dt className="text-sm font-semibold sm:text-base">{name}</dt>
          <dd className="break-words text-sm tabular-nums text-zinc-300 sm:text-base">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
