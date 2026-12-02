"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";

type ExerciseTabsProps<T extends string> = {
  ids: readonly T[];
  selected: T;
  labelFor: (id: T) => string;
  onSelect: (id: T) => void;
  className?: string;
};

type Pill = { left: number; width: number };

/**
 * Tab list with one pill behind the buttons that slides to the active tab
 * (transform only, 250 ms). The pill's width snaps to the new tab rather
 * than animating. No slide on the first measurement or with reduced motion.
 */
export default function ExerciseTabs<T extends string>({
  ids,
  selected,
  labelFor,
  onSelect,
  className = "",
}: ExerciseTabsProps<T>) {
  const reduceMotion = useReducedMotion();
  const listRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef(new Map<T, HTMLButtonElement>());
  const [pill, setPill] = useState<Pill | null>(null);
  const [canSlide, setCanSlide] = useState(false);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const button = buttonRefs.current.get(selected);
      // offsetWidth is 0 while the list is hidden (phone layout).
      if (!button || button.offsetWidth === 0) return;
      const next = { left: button.offsetLeft, width: button.offsetWidth };
      setPill((prev) =>
        prev && prev.left === next.left && prev.width === next.width ? prev : next,
      );
    };
    measure();
    // Re-measure when fonts load or the layout changes size.
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, [selected]);

  // Turn the transition on only after the pill has been placed once.
  useLayoutEffect(() => {
    if (pill === null || canSlide) return;
    const id = requestAnimationFrame(() => setCanSlide(true));
    return () => cancelAnimationFrame(id);
  }, [pill, canSlide]);

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label="Exercise"
      className={`relative gap-1 rounded-full border border-black/[0.06] bg-white p-1 dark:border-white/8 dark:bg-surface ${className}`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-1 left-0 rounded-full bg-ink dark:bg-white ${
          canSlide && !reduceMotion ? "transition-transform duration-250 ease-in-out" : ""
        } ${pill ? "opacity-100" : "opacity-0"}`}
        style={pill ? { width: pill.width, transform: `translateX(${pill.left}px)` } : undefined}
      />
      {ids.map((id) => {
        const isSelected = id === selected;
        return (
          <button
            key={id}
            ref={(el) => {
              if (el) buttonRefs.current.set(id, el);
              else buttonRefs.current.delete(id);
            }}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onSelect(id)}
            className={`relative min-h-11 rounded-full px-4 py-2 text-sm sm:px-5 font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
              isSelected
                ? "text-white dark:text-ink"
                : "text-zinc-500 hover:text-ink dark:text-zinc-400 dark:hover:text-white"
            }`}
          >
            {labelFor(id)}
          </button>
        );
      })}
    </div>
  );
}
