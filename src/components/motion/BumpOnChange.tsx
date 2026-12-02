"use client";

import { useState, type ReactNode } from "react";

type BumpOnChangeProps = {
  value: number;
  children: ReactNode;
  className?: string;
};

/**
 * Replays a small scale bump each time `value` goes up. Decreases (for example
 * a reset to 0) and the first render don't animate. Presentation only: it
 * just re-keys the element so the CSS animation restarts.
 */
export default function BumpOnChange({ value, children, className = "" }: BumpOnChangeProps) {
  const [prev, setPrev] = useState(value);
  const [bumps, setBumps] = useState(0);
  if (value !== prev) {
    setPrev(value);
    if (value > prev && value !== 0) setBumps((n) => n + 1);
  }
  return (
    <span key={bumps} className={`inline-block ${bumps > 0 ? "fx-bump" : ""} ${className}`}>
      {children}
    </span>
  );
}
