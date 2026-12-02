"use client";

import { useEffect, useState } from "react";

/**
 * Holds the last non-null `active` value for at least `minMs` after it
 * appears, then lets it go once it's no longer active. A value that is still
 * active stays as long as it is active. Used for the correction toast.
 */
export function useLingeringValue<T extends string>(active: T | null, minMs: number): T | null {
  const [held, setHeld] = useState<T | null>(active);
  const [expired, setExpired] = useState(false);

  if (active !== null && active !== held) {
    setHeld(active);
    setExpired(false);
  } else if (active === null && held !== null && expired) {
    setHeld(null);
    setExpired(false);
  }

  useEffect(() => {
    if (held === null) return;
    const id = setTimeout(() => setExpired(true), minMs);
    return () => clearTimeout(id);
  }, [held, minMs]);

  return held;
}
