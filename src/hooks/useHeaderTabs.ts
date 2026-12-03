"use client";

import { useLayoutEffect } from "react";
import { usePlan } from "@/components/PlanProvider";
import type { ExerciseId } from "@/lib/exercises/registry";

/** Routes the header's exercise tabs to this page while it's shown. */
export function useHeaderTabs(onSelect: (id: ExerciseId) => void) {
  const { setTabHandler } = usePlan();
  // No dependencies: the handler always sees the page's latest values.
  useLayoutEffect(() => {
    setTabHandler(onSelect);
    return () => setTabHandler(null);
  });
}
