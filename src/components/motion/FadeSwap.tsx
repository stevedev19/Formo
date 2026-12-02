"use client";

import { useEffect, useState, type ReactNode } from "react";

type FadeSwapProps<T extends string | number> = {
  /** What to show; null shows nothing. A change plays the exit, then the enter. */
  value: T | null;
  children: (value: T) => ReactNode;
  /** How long the exit animation runs before the next value is swapped in. */
  exitMs: number;
  /** Class with the enter animation. */
  enterClassName: string;
  /** Class with the exit animation (should end invisible and keep that state). */
  exitClassName: string;
  className?: string;
};

/**
 * Keeps the old content in the DOM while it fades out, then swaps in the new
 * one with its enter animation. Showing a value when nothing is shown enters
 * immediately.
 */
export default function FadeSwap<T extends string | number>({
  value,
  children,
  exitMs,
  enterClassName,
  exitClassName,
  className = "",
}: FadeSwapProps<T>) {
  const [state, setState] = useState({ shown: value, pending: value });
  if (value !== state.pending) {
    setState({ shown: state.shown === null ? value : state.shown, pending: value });
  }
  const leaving = state.shown !== state.pending;

  useEffect(() => {
    if (!leaving) return;
    const id = setTimeout(() => setState((s) => ({ shown: s.pending, pending: s.pending })), exitMs);
    return () => clearTimeout(id);
  }, [leaving, exitMs]);

  if (state.shown === null) return null;
  return (
    <div
      key={String(state.shown)}
      className={`${leaving ? exitClassName : enterClassName} ${className}`}
    >
      {children(state.shown)}
    </div>
  );
}
