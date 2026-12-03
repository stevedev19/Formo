"use client";

import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { trackEvent } from "@/lib/analytics";
import type { ExerciseId } from "@/lib/exercises/registry";
import { TRAINER_CLIPS } from "@/lib/landing/trainer";
import { hasWebGL } from "@/lib/webgl";

// Three.js stays out of the first load.
const TrainerFigure = dynamic(() => import("@/components/hero/TrainerFigure"), { ssr: false });

/** One report per page load, not one per figure. */
let reported = false;

/** Catches a failed download of the 3D code, or a renderer that won't start. */
class Guard extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Whether the element is on screen in a visible tab. */
function useOnScreen(ref: React.RefObject<Element | null>) {
  const [state, setState] = useState({ seen: false, active: false });
  useEffect(() => {
    let inView = false;
    const update = () => setState((s) => ({ seen: s.seen || inView, active: inView && document.visibilityState === "visible" }));
    const observer = new IntersectionObserver((entries) => {
      inView = entries[entries.length - 1].isIntersecting;
      update();
    });
    if (ref.current) observer.observe(ref.current);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [ref]);
  return state;
}

/**
 * Formo's one character: an animated 3D figure with its tracked joints, or a still
 * of the same figure while it loads and wherever it can't run. Give it a fixed size with `className`.
 */
export default function TrainerModel({ exercise, playing = true, preload = false, className = "" }: { exercise: ExerciseId; playing?: boolean; preload?: boolean; className?: string }) {
  const spec = TRAINER_CLIPS[exercise];
  const boxRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<SVGSVGElement>(null);
  const reduceMotion = useReducedMotion();
  const { seen, active } = useOnScreen(boxRef);
  const [status, setStatus] = useState<"waiting" | "ready" | "failed">("waiting");

  const onReady = useCallback(() => setStatus((s) => (s === "failed" ? s : "ready")), []);
  const onFail = useCallback(() => {
    setStatus("failed");
    if (reported) return;
    reported = true;
    trackEvent("trainer_model_fallback", {});
  }, []);

  // Checked once: each check makes a throwaway WebGL context.
  const webgl = useMemo(() => seen && hasWebGL(), [seen]);
  useEffect(() => {
    if (seen && !webgl) queueMicrotask(onFail);
  }, [seen, webgl, onFail]);

  return (
    <div ref={boxRef} className={`overflow-hidden ${className}`}>
      <div className="relative h-full w-full">
        {status !== "ready" && <Image src={spec.still} alt={spec.alt} fill preload={preload} sizes="(min-width: 1024px) 62vw, 100vw" className="object-contain" />}
        {webgl && status !== "failed" && (
          <Guard onFail={onFail}>
            <div role={status === "ready" ? "img" : undefined} aria-label={status === "ready" ? spec.alt : undefined} className="absolute inset-0">
              <TrainerFigure spec={spec} playing={playing && active} frozen={reduceMotion} overlayRef={overlayRef} onReady={onReady} onFail={onFail} />
              <svg ref={overlayRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full opacity-0">
                <polyline fill="none" stroke="var(--color-brand-accent)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
                {spec.chain.map((bone) => (
                  <circle key={bone} r="4" fill="white" stroke="var(--color-brand-accent)" strokeWidth="2.5" />
                ))}
                <g>
                  <rect x="0" y="-14" width="56" height="28" rx="14" fill="var(--color-surface-base)" stroke="var(--color-brand-accent)" strokeWidth="1.5" />
                  <text x="28" y="5" textAnchor="middle" fontSize="14" fontWeight="600" fill="white" />
                </g>
              </svg>
            </div>
          </Guard>
        )}
      </div>
    </div>
  );
}
