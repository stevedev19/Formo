import { Minus, Plus } from "lucide-react";
import { CARD, LABEL } from "@/components/ui";
import { PLAN_LIMITS, adjustPlan, describePlan, type PlanField, type SetPlan } from "@/lib/session/plan";

type PlanEditorProps = {
  plan: SetPlan;
  onChange: (plan: SetPlan) => void;
  disabled?: boolean;
};

const FIELDS: { field: PlanField; label: string; aria: string; format: (v: number) => string }[] = [
  { field: "setsTarget", label: "Sets", aria: "sets", format: String },
  { field: "repsTarget", label: "Reps per set", aria: "reps per set", format: String },
  { field: "restSeconds", label: "Rest", aria: "rest time", format: (v) => `${v}s` },
];

const STEP_BUTTON =
  "flex h-11 w-11 items-center justify-center rounded-full border border-black/10 bg-white text-ink " +
  "transition-[translate,scale,box-shadow,background-color,border-color,color,opacity] duration-150 ease-out hover:shadow-md motion-safe:hover:-translate-y-px active:duration-100 motion-safe:active:scale-[0.98] " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand " +
  "disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 disabled:hover:shadow-none disabled:active:scale-100 " +
  "dark:border-white/10 dark:bg-white/5 dark:text-white";

export default function PlanEditor({ plan, onChange, disabled = false }: PlanEditorProps) {
  return (
    <section aria-labelledby="plan-heading" className={`${CARD} p-5`}>
      <h3 id="plan-heading" className={LABEL}>
        Your plan
      </h3>

      <div className="mt-3 divide-y divide-black/[0.06] dark:divide-white/8">
        {FIELDS.map(({ field, label, aria, format }) => {
          const { min, max } = PLAN_LIMITS[field];
          const value = plan[field];
          return (
            <div key={field} className="flex items-center justify-between py-2.5">
              <span className="text-base font-semibold">{label}</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label={`Decrease ${aria}`}
                  disabled={disabled || value <= min}
                  onClick={() => onChange(adjustPlan(plan, field, -1))}
                  className={STEP_BUTTON}
                >
                  <Minus aria-hidden="true" className="h-4 w-4" />
                </button>
                <span className="w-12 text-center text-xl font-extrabold tabular-nums">
                  {format(value)}
                </span>
                <button
                  type="button"
                  aria-label={`Increase ${aria}`}
                  disabled={disabled || value >= max}
                  onClick={() => onChange(adjustPlan(plan, field, 1))}
                  className={STEP_BUTTON}
                >
                  <Plus aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <p aria-live="polite" className="mt-3 text-base leading-normal text-zinc-600 dark:text-zinc-400">
        {describePlan(plan)}
      </p>
    </section>
  );
}
