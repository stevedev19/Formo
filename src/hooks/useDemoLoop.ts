"use client";

import { useEffect, useEffectEvent, useRef, type RefObject } from "react";

/**
 * Calls `draw` with a running clock (ms) on every frame while `playing` is
 * true and `targetRef` is on screen. The clock holds its value while stopped.
 */
export function useDemoLoop(targetRef: RefObject<Element | null>, playing: boolean, draw: (clockMs: number) => void) {
  const clockRef = useRef(0);
  const onFrame = useEffectEvent(draw);

  useEffect(() => {
    const target = targetRef.current;
    if (!playing || !target) return;
    let frame = 0;
    let last: number | null = null;
    const tick = (now: number) => {
      // Cap the step so returning from a background tab doesn't skip reps.
      clockRef.current += last === null ? 0 : Math.min(now - last, 50);
      last = now;
      onFrame(clockRef.current);
      frame = requestAnimationFrame(tick);
    };
    const observer = new IntersectionObserver((entries) => {
      cancelAnimationFrame(frame);
      last = null;
      // A busy page can deliver several updates at once; only the latest counts.
      if (entries[entries.length - 1].isIntersecting) frame = requestAnimationFrame(tick);
    });
    observer.observe(target);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [playing, targetRef]);
}
