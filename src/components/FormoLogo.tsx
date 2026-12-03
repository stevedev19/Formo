"use client";

import { useState, type CSSProperties } from "react";

/** Entrance order, staggered in CSS. */
const order = (i: number) => ({ "--i": i }) as CSSProperties;

/** Ring of the letter "o". A stroked rect, because its corner radius animates in every browser and a path's `d` doesn't. */
const O = ({ x, i }: { x: number; i: number }) => (
  <g className="fx-logo-letter text-brand-deep dark:text-brand-accent" style={order(i)}>
    <rect className="fx-logo-o" x={x} y="54" width="72" height="72" rx="36" />
  </g>
);

/**
 * Animated wordmark. Letters rise in once, then the two o's keep morphing between circle and
 * rounded square. Hover replays the entrance. Size it with a height class (header: h-8).
 */
export default function FormoLogo({ className = "h-8", playing = true }: { className?: string; playing?: boolean }) {
  // A new key remounts the SVG, which restarts its CSS animations.
  const [run, setRun] = useState(0);
  return (
    <span className="inline-flex max-w-full align-middle" onMouseEnter={() => setRun((n) => n + 1)}>
      <span className="sr-only">Formo</span>
      <svg
        key={run}
        viewBox="0 0 482 140"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="28"
        data-paused={!playing || undefined}
        className={`fx-logo w-auto max-w-full ${className}`}
      >
        <path className="fx-logo-letter" style={order(0)} d="M22 140V46C22 24 32 14 50 14H58M0 54H54" />
        <O x={78} i={1} />
        <path className="fx-logo-letter" style={order(2)} d="M190 140V40M190 92C190 66 204 54 230 54" />
        <path className="fx-logo-letter" style={order(3)} d="M256 140V40M256 88C256 66 266 54 281 54S306 66 306 88V140M306 88C306 66 316 54 331 54S356 66 356 88V140" />
        <O x={396} i={4} />
      </svg>
    </span>
  );
}
