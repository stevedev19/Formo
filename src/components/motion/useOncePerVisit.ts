"use client";

import { useEffect, useState } from "react";

const played = new Set<string>();

/**
 * True on the first mount of `key` in this page load, false on every later
 * mount. Captured once per mount so re-renders don't cut an animation short.
 */
export function useOncePerVisit(key: string): boolean {
  const [first] = useState(() => !played.has(key));
  useEffect(() => {
    played.add(key);
  }, [key]);
  return first;
}
