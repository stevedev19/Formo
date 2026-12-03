import type { ReactNode } from "react";

export const PANEL = "rounded-card bg-surface-raised";

/** Pill used for filters and levels. */
export function Pill({ selected, onSelect, children }: { selected: boolean; onSelect: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={`focus-ring min-h-11 shrink-0 rounded-button px-4 text-sm font-semibold transition-colors ${selected ? "bg-brand-accent text-brand-ink" : "bg-surface-raised text-white"}`}
    >
      {children}
    </button>
  );
}

/** Progress ring, 0–100. Decorative: the number is shown as text beside it. */
export function Ring({ value }: { value: number }) {
  const r = 42;
  const length = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className="h-28 w-28 -rotate-90">
      <circle cx="50" cy="50" r={r} fill="none" stroke="white" strokeOpacity=".12" strokeWidth="11" />
      <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-brand-accent)" strokeWidth="11" strokeLinecap="round" strokeDasharray={length} strokeDashoffset={length * (1 - Math.min(100, Math.max(0, value)) / 100)} opacity={value > 0 ? 1 : 0} />
    </svg>
  );
}
