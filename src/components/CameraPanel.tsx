"use client";

import type { Ref, RefObject } from "react";
import { TriangleAlert } from "lucide-react";
import FeedbackCard, { feedbackTone } from "@/components/FeedbackCard";
import FadeSwap from "@/components/motion/FadeSwap";
import { useLingeringValue } from "@/components/motion/useLingeringValue";
import { useReducedMotion } from "@/hooks/useReducedMotion";

/** Border glow: "idle" between reps, "moving" mid-rep, "lost" when tracking drops. */
export type CameraGlow = "idle" | "moving" | "lost";

type CameraPanelProps = {
  videoRef: Ref<HTMLVideoElement>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  tracking: boolean;
  /** Badge text while tracking, e.g. "Legs visible". */
  trackingLabel: string;
  /** Camera view badge, e.g. "Side view". */
  viewLabel: string;
  feedback: string | null;
  showTechnical: boolean;
  /** Text shown over the camera while rep counting is paused ("Paused", "Resting"), or null. */
  overlay: string | null;
  glow: CameraGlow;
  className?: string;
};

/** A correction toast stays at least this long, unless it's still the active feedback. */
const TOAST_MIN_MS = 3000;

const BADGE =
  "flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold backdrop-blur-sm";

export default function CameraPanel({
  videoRef,
  canvasRef,
  tracking,
  trackingLabel,
  viewLabel,
  feedback,
  showTechnical,
  overlay,
  glow,
  className = "",
}: CameraPanelProps) {
  const reduceMotion = useReducedMotion();
  const activeCorrection =
    feedback !== null && overlay === null && feedbackTone(feedback) === "correction"
      ? feedback
      : null;
  const heldToast = useLingeringValue(activeCorrection, TOAST_MIN_MS);
  const toast = overlay === null ? heldToast : null;

  return (
    <div className={`relative ${className}`}>
      {/* Glow layers sit outside the clipped card so the outer glow shows. Only
          their opacity animates; the video and canvas are never animated. */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 rounded-[20px] shadow-[0_0_0_1px_rgba(34,197,94,0.45),0_0_20px_2px_rgba(34,197,94,0.18)] transition-opacity duration-200 ease-out motion-reduce:duration-150 ${
          glow === "moving" ? "opacity-100" : "opacity-0"
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 rounded-[20px] shadow-[0_0_0_1px_#f59e0b] transition-opacity duration-200 ease-out motion-reduce:duration-150 ${
          glow === "lost" ? "opacity-100" : "opacity-0"
        }`}
      />
      <div className="absolute inset-0 overflow-hidden rounded-[20px] bg-camera ring-1 ring-black/5 dark:ring-white/8">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="absolute inset-0 h-full w-full object-cover -scale-x-100"
        />
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full object-cover -scale-x-100"
        />

        <div className="absolute left-4 top-4" aria-live="polite">
          {tracking ? (
            <div className={`${BADGE} border border-white/10 bg-black/55 text-white`}>
              <span aria-hidden="true" className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full rounded-full bg-brand motion-safe:animate-soft-pulse" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-brand" />
              </span>
              {trackingLabel}
            </div>
          ) : (
            <div className={`${BADGE} bg-amber-400 text-amber-950`}>
              <TriangleAlert aria-hidden="true" className="h-4 w-4" strokeWidth={2.25} />
              Step back
            </div>
          )}
        </div>

        <div
          className={`${BADGE} absolute right-4 top-4 hidden border border-white/10 bg-black/55 text-white md:flex`}
        >
          {viewLabel}
        </div>

        {overlay !== null && (
          <div className="absolute inset-0 flex items-center justify-center bg-night/60 backdrop-blur-[2px]">
            <p className="rounded-full bg-white px-5 py-2 text-base font-semibold text-ink">
              {overlay}
            </p>
          </div>
        )}

        <div className="absolute bottom-6 left-1/2 hidden w-[min(560px,90%)] -translate-x-1/2 md:block short:hidden">
          <FadeSwap
            value={toast}
            exitMs={reduceMotion ? 150 : 160}
            enterClassName="fx-toast-in"
            exitClassName="fx-toast-out"
          >
            {(message) => (
              <FeedbackCard
                feedback={message}
                tone="correction"
                showTechnical={showTechnical}
                variant="toast"
              />
            )}
          </FadeSwap>
        </div>
      </div>
    </div>
  );
}
