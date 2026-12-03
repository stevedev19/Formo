"use client";

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import type { PoseLandmarker } from "@mediapipe/tasks-vision";
import { usePlan } from "@/components/PlanProvider";
import { BUTTON_PRIMARY, BUTTON_QUIET, CARD, H1 } from "@/components/ui";
import { CALIBRATION_MS, calibrate, isUsable, sampleFrame, type AngleSample } from "@/lib/calibration/calibrate";
import { clearCalibration, loadCalibration, saveCalibration } from "@/lib/calibration/store";
import { MIN_VISIBILITY } from "@/lib/exercises/squat";
import { CAMERA_CONSTRAINTS, createPoseLandmarker } from "@/lib/pose/landmarker";
import { isSupported } from "@/lib/support";

/** The whole body must be in view this long before measuring starts, so there's time to walk back. */
const SETTLE_MS = 1000;
/** Then it measures anyway, and reports low quality. */
const WAIT_MS = 20000;
/** How long "All set" shows before the workout opens. */
const DONE_MS = 1200;

// Read again on every render; nothing else changes it while this page is open.
const noSubscription = () => () => {};

type Phase = "idle" | "loading" | "waiting" | "measuring" | "done" | "low" | "error";

const STATUS: Record<Phase, string> = {
  idle: "Your camera stays off until you start.",
  loading: "Starting your camera…",
  waiting: "Step back until your whole body is in the frame.",
  measuring: "Hold still…",
  done: "All set. Opening your workout.",
  low: "We couldn’t see you clearly. Step back so your whole body is in the frame, then try again.",
  error: "The camera or pose model didn’t start. Try again, or skip this step.",
};

/** Stand still for three seconds, so squats fit how straight this person stands. Skippable. */
export default function CalibrationScreen() {
  const router = useRouter();
  const { exerciseId, requestStart } = usePlan();
  const [phase, setPhase] = useState<Phase>("idle");
  const saved = useSyncExternalStore(noSubscription, () => loadCalibration() !== null, () => false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const runRef = useRef<{ stop: () => void } | null>(null);

  const stop = () => {
    runRef.current?.stop();
    runRef.current = null;
  };

  const toWorkout = () => {
    stop();
    requestStart();
    router.push("/workout");
  };
  const skip = () => {
    clearCalibration(); // skipped: the defaults apply
    toWorkout();
  };

  const start = async () => {
    stop();
    let stopped = false;
    let stream: MediaStream | null = null;
    let landmarker: PoseLandmarker | null = null;
    let frame = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const video = videoRef.current;
    const release = () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
      landmarker?.close();
      stream = null;
      landmarker = null;
      if (video) video.srcObject = null;
    };
    runRef.current = {
      stop: () => {
        stopped = true;
        release();
      },
    };

    setPhase("loading");
    try {
      landmarker = await createPoseLandmarker();
      if (stopped) return release();
      stream = await navigator.mediaDevices.getUserMedia(CAMERA_CONSTRAINTS);
      if (stopped || !video) return release();
      video.srcObject = stream;
      await video.play();
      if (stopped) return release();
    } catch (error) {
      release();
      if (stopped) return;
      console.warn("Calibration:", error);
      setPhase("error");
      return;
    }

    setPhase("waiting");
    const knee: AngleSample[] = [], elbow: AngleSample[] = [];
    const began = performance.now();
    let inViewSince: number | null = null;
    let measuringSince: number | null = null;
    let previousTime = -1;

    const finish = () => {
      const result = { knee: calibrate(knee), elbow: calibrate(elbow) };
      release();
      if (!isUsable(result)) {
        clearCalibration();
        setPhase("low");
        return;
      }
      saveCalibration(result);
      setPhase("done");
      timer = setTimeout(toWorkout, DONE_MS);
    };

    const tick = () => {
      if (stopped || !landmarker) return;
      const now = performance.now();
      // Same rule as the workout: only when the camera has a new picture.
      if (video.readyState >= 2 && video.currentTime !== previousTime) {
        previousTime = video.currentTime;
        try {
          const s = sampleFrame(landmarker.detectForVideo(video, now).landmarks[0] ?? []);
          const inView = s.knee.visibility > MIN_VISIBILITY && s.elbow.visibility > MIN_VISIBILITY;
          if (measuringSince !== null) {
            knee.push(s.knee);
            elbow.push(s.elbow);
          } else {
            inViewSince = inView ? (inViewSince ?? now) : null;
            if ((inViewSince !== null && now - inViewSince >= SETTLE_MS) || now - began >= WAIT_MS) {
              measuringSince = now;
              setPhase("measuring");
            }
          }
        } catch (error) {
          console.warn("Calibration:", error);
          release();
          setPhase("error");
          return;
        }
      }
      if (measuringSince !== null && now - measuringSince >= CALIBRATION_MS) finish();
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  };

  // Next keeps this page alive but hidden after navigation, so the camera is released here too.
  const onShow = useEffectEvent(() => {
    if (!isSupported()) router.replace("/not-supported");
  });
  const onHide = useEffectEvent(() => {
    stop();
    setPhase("idle");
  });
  useEffect(() => onShow(), []);
  useLayoutEffect(() => () => onHide(), []);

  const busy = phase === "loading" || phase === "waiting" || phase === "measuring" || phase === "done";
  const live = phase === "waiting" || phase === "measuring";
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-8 md:px-0">
      <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-good-title dark:text-brand-accent">Optional</p>
      <h1 className={`mt-3 ${H1}`}>Quick calibration</h1>
      <p className="mt-3 text-lg leading-normal text-text-muted dark:text-zinc-400">
        Stand up straight and still for 3 seconds with your whole body in the frame.
        {exerciseId === "squats" ? " Formo adjusts to how you stand." : " This only adjusts squats, so you can skip it for this exercise."}
      </p>
      <section className={`${CARD} mt-6 p-4`}>
        <div className="relative aspect-video overflow-hidden rounded-button bg-camera">
          <video ref={videoRef} playsInline muted className={`h-full w-full -scale-x-100 object-cover ${live ? "" : "opacity-0"}`} />
          {phase === "measuring" && (
            <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1.5 bg-white/20">
              <span className="block h-full origin-left bg-brand-accent" style={{ animation: `fx-fill ${CALIBRATION_MS}ms linear both` }} />
            </span>
          )}
        </div>
        <p role="status" className={`mt-4 text-lg font-semibold ${phase === "low" || phase === "error" ? "text-warn-text dark:text-correction" : ""}`}>
          {STATUS[phase]}
        </p>
      </section>
      <p className="mt-4 text-sm leading-normal text-text-muted dark:text-zinc-400">
        Measured on your device. Only the angles are kept, in this tab, until you close it.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={skip} className={BUTTON_QUIET}>
          {phase === "low" || phase === "error" ? "Continue without it" : "Skip"}
        </button>
        {saved && !busy && phase === "idle" && (
          <button type="button" onClick={toWorkout} className={BUTTON_QUIET}>
            Keep last calibration
          </button>
        )}
        <button type="button" onClick={start} disabled={busy} className={`${BUTTON_PRIMARY} px-7`}>
          {phase === "low" || phase === "error" ? "Try again" : "Start calibration"}
        </button>
      </div>
    </div>
  );
}
