"use client";

import type { ReactNode } from "react";
import { useOncePerVisit } from "@/components/motion/useOncePerVisit";
import { BUTTON_PRIMARY, BUTTON_QUIET } from "@/components/ui";
import type { SetupStep } from "@/lib/exercises/registry";

type OnboardingPanelProps = {
  /** e.g. "Squats" */
  exerciseLabel: string;
  /** e.g. "squat" */
  exerciseNoun: string;
  steps: readonly SetupStep[];
  /** The set planner. */
  planSlot?: ReactNode;
  /** Animated athlete, beside the steps. */
  sceneSlot?: ReactNode;
  /** Camera placement, under the planner. */
  diagramSlot?: ReactNode;
  onStart: () => void;
  onSkip: () => void;
};

export default function OnboardingPanel({
  exerciseLabel,
  exerciseNoun,
  steps,
  planSlot,
  sceneSlot,
  diagramSlot,
  onStart,
  onSkip,
}: OnboardingPanelProps) {
  // Page enter and step stagger play once per page load, not on every remount.
  const enter = useOncePerVisit("onboarding");
  const rise = enter ? "fx-rise-in" : "";
  const pageDelay = (index: number) => (enter ? { animationDelay: `${index * 60}ms` } : undefined);

  return (
    <div className="grid gap-8 px-4 pb-8 md:grid-cols-2 md:gap-10 md:px-0 md:pb-0">
      <div className="flex flex-col">
        <div className={rise} style={pageDelay(0)}>
          <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-good-title dark:text-brand">
            Before your first {exerciseNoun}
          </p>
          <h1 className="mt-3 text-balance text-4xl font-medium leading-[1.05] tracking-[-0.045em] md:text-6xl">Set up in four steps</h1>
          <p className="mt-3 max-w-md text-lg leading-normal text-zinc-600 dark:text-zinc-400">
            A minute of setup so your coach can see you clearly and count every rep.
          </p>
        </div>

        <ol className="mt-8 rounded-[28px] bg-white px-5 md:px-8 dark:bg-surface">
          {steps.map((step, i) => (
            // Keyed by position so switching exercise swaps the text in place
            // instead of remounting (and replaying) the step cards.
            <li
              key={i}
              className={`flex items-start gap-6 border-b border-black/[0.07] py-5 last:border-0 dark:border-white/10 ${rise}`}
              style={pageDelay(i + 1)}
            >
              <span
                aria-hidden="true"
                className="text-3xl font-light tabular-nums text-zinc-400"
              >
                0{i + 1}
              </span>
              <div className="leading-normal">
                <p className="text-lg font-semibold">{step.title}</p>
                <p className="text-base text-zinc-600 dark:text-zinc-400">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className={`mt-8 flex flex-wrap gap-3 ${rise}`} style={pageDelay(5)}>
          <button type="button" onClick={onSkip} className={`${BUTTON_QUIET} rounded-full!`}>
            Skip setup
          </button>
          <button
            type="button"
            onClick={onStart}
            className={`${BUTTON_PRIMARY} rounded-full! px-7`}
          >
            {`Start ${exerciseLabel.toLowerCase()}`}
          </button>
        </div>
      </div>

      <div className={`flex flex-col gap-5 ${rise}`} style={pageDelay(1)}>
        {sceneSlot}
        {planSlot}
        {diagramSlot}
      </div>
    </div>
  );
}
