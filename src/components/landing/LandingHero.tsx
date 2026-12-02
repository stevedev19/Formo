"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Pause, Play } from "lucide-react";
import Athlete, { applyPose } from "@/components/landing/Athlete";
import LandingSections, { type StartWorkout } from "@/components/landing/LandingSections";
import { usePlan } from "@/components/PlanProvider";
import { useDemoLoop } from "@/hooks/useDemoLoop";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { EXERCISES, EXERCISE_IDS } from "@/lib/exercises/registry";
import { pushupPose, repDepth, repsCompleted } from "@/lib/landing/pushupPose";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
/** The demo counter starts over after a set. */
const DEMO_SET = 10;

export default function LandingHero({ onStart }: { onStart: StartWorkout }) {
  const { selectExercise } = usePlan();
  const reduceMotion = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const repsRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const cueRef = useRef<HTMLParagraphElement>(null);
  const playing = !paused && !reduceMotion;

  useDemoLoop(svgRef, playing, (clock) => {
    const depth = repDepth(clock);
    if (svgRef.current) applyPose(svgRef.current, pushupPose(depth));
    if (repsRef.current) repsRef.current.textContent = String(repsCompleted(clock) % (DEMO_SET + 1));
    if (barRef.current) barRef.current.style.transform = `scaleX(${depth})`;
    if (cueRef.current) cueRef.current.textContent = depth > 0.95 ? "Great depth. Push up." : "Hips in line. Keep going.";
  });

  return (
    <div className="p-2 pt-0 md:p-3 md:pt-0">
      <section className="relative isolate flex min-h-[calc(100svh-80px)] flex-col overflow-hidden rounded-[24px] bg-[linear-gradient(180deg,#1b2029_0%,#262c36_50%,#3a404b_72%,#2a2e36_100%)] text-white md:min-h-[calc(100svh-84px)]">
        {/* Floor light */}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-full bg-[radial-gradient(60%_40%_at_50%_75%,rgba(148,163,184,0.28),transparent)]" />

        <div className="relative z-20 px-5 pt-8 md:px-10 xl:max-w-[58%] xl:pt-10">
          <h1 className="fx-rise-in text-balance text-4xl font-light leading-[1.05] tracking-[-0.045em] sm:text-5xl xl:text-[clamp(3rem,4.2vw,4.5rem)]">
            Train with a coach that watches your form
          </h1>
          <p className="mt-4 text-lg text-white/90">Live rep counting and form cues from your camera.</p>
          <Link
            href="/setup"
            onClick={() => selectExercise("squats")}
            className={`mt-6 inline-block rounded-full bg-white px-7 py-3.5 font-semibold text-ink transition-transform duration-150 motion-safe:hover:-translate-y-px motion-safe:active:scale-[0.98] ${FOCUS}`}
          >
            Start your first squat
          </Link>
          <p className="mt-4 text-sm text-white/90">Works in your browser. No video is uploaded.</p>
        </div>
        {!reduceMotion && (
          <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play animation" : "Pause animation"} className={`absolute right-4 top-4 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/10 ${FOCUS}`}>
            {paused ? <Play aria-hidden="true" className="h-4 w-4" /> : <Pause aria-hidden="true" className="h-4 w-4" />}
          </button>
        )}

        {/* Sized by width, but never taller than the space left under the header */}
        <div className="pointer-events-none relative z-10 mx-auto mt-2 w-full max-w-[120svh] px-1 xl:absolute xl:inset-x-0 xl:bottom-[3%] xl:mt-0 xl:-translate-x-[5%]">
          <Athlete ref={svgRef} className="h-auto w-full" />
        </div>

        <div className="relative z-20 mt-auto flex flex-col items-center gap-6 px-5 pb-6 xl:block xl:px-0 xl:pb-0">
          <div className="w-full max-w-sm rounded-[20px] border border-white/25 bg-white/15 p-5 shadow-xl backdrop-blur-md xl:absolute xl:bottom-6 xl:right-6 xl:w-[270px]">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-white/85">Live coach demo</p>
            <p className="mt-2 text-5xl font-semibold tabular-nums tracking-tight">
              <span ref={repsRef}>0</span>
              <span className="ml-2 text-lg font-normal text-white/85">/ {DEMO_SET} push-ups</span>
            </p>
            <div aria-hidden="true" className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/20">
              <span ref={barRef} className="block h-full origin-left rounded-full bg-green-400" style={{ transform: "scaleX(0)" }} />
            </div>
            <p ref={cueRef} className="mt-3 text-sm">Hips in line. Keep going.</p>
          </div>

          <nav aria-label="Exercises" className="flex flex-wrap justify-center gap-2 md:hidden">
            {EXERCISE_IDS.map((id) => (
              <button key={id} type="button" onClick={() => onStart(id)} className={`rounded-full border border-white/25 min-h-11 bg-white/10 px-4 py-2 text-sm font-medium ${FOCUS}`}>
                {EXERCISES[id].label}
              </button>
            ))}
          </nav>
        </div>
      </section>
      <LandingSections playing={playing} onStart={onStart} />
    </div>
  );
}
