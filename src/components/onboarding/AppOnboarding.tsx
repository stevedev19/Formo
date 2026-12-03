"use client";

import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, Pause, Play, ShieldCheck } from "lucide-react";
import TrainerModel from "@/components/hero/TrainerModel";
import { MUSCLES } from "@/components/MusclePicker";
import { usePlan } from "@/components/PlanProvider";
import { BUTTON_PRIMARY, GLASS } from "@/components/ui";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { EXERCISES, EXERCISE_IDS, type ExerciseId } from "@/lib/exercises/registry";
import { levelsFor } from "@/lib/landing/plans";
import { rememberOnboarded } from "@/lib/onboarded";

const INTRO: readonly { eyebrow: string; title: string; accent: string; body: string; chip?: string; exercise: ExerciseId | null }[] = [
  { eyebrow: "Rep counting", title: "Every full rep", accent: "counts itself", body: "Formo tracks your joints and counts only complete reps, so you can focus on moving.", chip: "Knee angle, tracked live", exercise: "squats" },
  { eyebrow: "Form feedback", title: "One clear cue", accent: "at a time", body: "See what to fix as you move, measured from your real joint angles.", chip: "Elbow angle, tracked live", exercise: "bicepCurls" },
  { eyebrow: "Privacy", title: "Your workout video", accent: "never leaves you", body: "Pose detection runs on your device. Your camera stays off until you start a workout.", exercise: null },
];
/** Page 0 is the start screen; the pages of INTRO follow, then the plan. */
const LAST = INTRO.length + 1;
const BUTTON_DARK = "focus-ring rounded-button bg-surface-base px-5 py-3.5 text-base font-semibold text-white";
const SWIPE_PX = 50;

/** Full-screen, swipeable introduction for phones. Ends by choosing an exercise and level. */
export default function AppOnboarding() {
  const router = useRouter();
  const { setPlan } = usePlan();
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const [exercise, setExercise] = useState<ExerciseId>("squats");
  const [level, setLevel] = useState(0);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);

  const go = (to: number) => setStep(Math.max(0, Math.min(LAST, to)));
  const finish = () => {
    rememberOnboarded();
    setPlan(levelsFor(exercise)[level].plan);
    router.push("/setup");
  };

  const onPointerDown = (e: PointerEvent) => {
    swipeStart.current = e.pointerType === "mouse" ? null : { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: PointerEvent) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(e.clientY - start.y) * 1.5) go(step + (dx < 0 ? 1 : -1));
  };

  const intro = step > 0 && step < LAST ? INTRO[step - 1] : null;
  return (
    <main className="app-ui dark flex flex-1 justify-center bg-surface-base text-white md:items-center md:p-6">
      <div
        className={`flex min-h-svh w-full touch-pan-y flex-col overflow-hidden ${step === 0 ? "bg-brand-accent text-brand-ink" : "bg-surface-base"} px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] md:min-h-[844px] md:max-w-[410px] md:rounded-[40px] md:border md:border-white/15`}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (swipeStart.current = null)}
      >
        <div className="flex h-11 items-center justify-between">
          {step > 0 ? (
            <button type="button" onClick={() => go(step - 1)} aria-label="Back" className="focus-ring -ml-2 flex h-11 w-11 items-center justify-center rounded-full">
              <ChevronLeft aria-hidden="true" className="h-6 w-6" />
            </button>
          ) : (
            <span className="text-xl font-bold tracking-tight">Formo</span>
          )}
          {step < LAST && (
            <Link href="/app" onClick={rememberOnboarded} className="focus-ring inline-flex min-h-11 items-center rounded px-2 font-semibold">
              Skip
            </Link>
          )}
        </div>

        {step === 0 ? (
          <div className="fx-rise-in flex flex-1 flex-col items-center justify-center text-center">
            <h1 className="text-5xl font-bold leading-[1.05] tracking-[-0.03em]">Ready<br />to start?</h1>
            <p className="mt-4 max-w-[260px] leading-normal">Live rep counting and form cues from your camera.</p>
          </div>
        ) : intro ? (
          // Keyed: one scene is mounted at a time, and each page animates in.
          <div key={step} className="fx-rise-in flex flex-1 flex-col">
            <div className="relative my-4 min-h-[240px] flex-1">
              {intro.exercise ? (
                <>
                  <div aria-hidden="true" className="absolute -inset-x-5 inset-y-0 bg-[radial-gradient(closest-side,rgb(212_255_79/0.14),transparent)]" />
                  <TrainerModel
                    exercise={intro.exercise}
                    playing={!paused && !reduceMotion}
                    className="absolute -inset-x-5 inset-y-0 m-auto h-[92%]"
                  />
                  {intro.chip && <p className={`absolute bottom-2 left-0 px-4 py-2 text-sm font-medium ${GLASS}`}>{intro.chip}</p>}
                  {!reduceMotion && (
                    <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play animation" : "Pause animation"} className="focus-ring absolute bottom-1 right-0 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/30">
                      {paused ? <Play aria-hidden="true" className="h-4 w-4" /> : <Pause aria-hidden="true" className="h-4 w-4" />}
                    </button>
                  )}
                </>
              ) : (
                <div className="absolute inset-0 m-auto flex h-52 w-52 items-center justify-center rounded-full border border-brand-accent/20">
                  <div className="flex h-36 w-36 items-center justify-center rounded-full border border-brand-accent/40 bg-surface-raised">
                    <ShieldCheck aria-hidden="true" strokeWidth={1.25} className="h-16 w-16 text-brand-accent" />
                  </div>
                </div>
              )}
            </div>
            <div aria-live="polite">
              <Eyebrow>{intro.eyebrow}</Eyebrow>
              <h1 className="mt-3 text-[34px] font-bold leading-[1.08] tracking-[-0.03em]">
                {intro.title} <span className="block text-brand-accent">{intro.accent}</span>
              </h1>
              <p className="mt-3 min-h-[4.5rem] leading-normal text-white/85">{intro.body}</p>
            </div>
          </div>
        ) : (
          <div key="plan" className="fx-rise-in flex-1 pt-4">
            <Eyebrow>Your first workout</Eyebrow>
            <h1 className="mt-3 text-[34px] font-bold leading-[1.08] tracking-[-0.03em]">
              Choose where <span className="block text-brand-accent">you begin</span>
            </h1>
            <div role="group" aria-label="Exercise" className="mt-5 space-y-3">
              {EXERCISE_IDS.map((id) => (
                <Choice key={id} selected={id === exercise} onSelect={() => setExercise(id)} title={EXERCISES[id].label} detail={MUSCLES[id]} />
              ))}
            </div>
            <h2 className="mt-6 text-sm font-semibold text-white/85">Level</h2>
            <div role="group" aria-label="Level" className="mt-3 grid grid-cols-3 gap-2">
              {levelsFor(exercise).map(({ name, plan }, i) => (
                <Choice key={name} selected={i === level} onSelect={() => setLevel(i)} title={name} detail={`${plan.setsTarget} × ${plan.repsTarget}`} compact />
              ))}
            </div>
          </div>
        )}

        <div className="mt-5">
          <p className="sr-only" aria-live="polite">Page {step + 1} of {LAST + 1}</p>
          <div aria-hidden="true" className="mb-5 flex justify-center gap-2">
            {Array.from({ length: LAST + 1 }, (_, i) => (
              <span key={i} className={`h-1.5 rounded-full transition-[width,background-color] duration-200 ${step === 0 ? "bg-brand-ink" : i === step ? "bg-brand-accent" : "bg-white/30"} ${i === step ? "w-7" : "w-1.5"}`} />
            ))}
          </div>
          <button type="button" onClick={() => (step < LAST ? go(step + 1) : finish())} className={`${step === 0 ? BUTTON_DARK : BUTTON_PRIMARY} w-full`}>
            {step === 0 ? "Get started" : step < LAST ? "Continue" : `Set up ${EXERCISES[exercise].label.toLowerCase()}`}
          </button>
        </div>
      </div>
    </main>
  );
}

function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="text-xs font-semibold uppercase tracking-[0.08em] text-brand-accent">{children}</p>;
}

function Choice({ selected, onSelect, title, detail, compact = false }: { selected: boolean; onSelect: () => void; title: string; detail: string; compact?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={`focus-ring w-full rounded-button border text-left transition-colors ${compact ? "px-3 py-3" : "px-4 py-3.5"} ${selected ? "border-brand-accent bg-brand-accent/15" : "border-white/15 bg-white/5"}`}
    >
      <span className="block font-semibold">{title}</span>
      <span className="block text-sm text-white/80">{detail}</span>
    </button>
  );
}
