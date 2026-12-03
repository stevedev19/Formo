"use client";

import { useState } from "react";
import Link from "next/link";
import { Pause, Play } from "lucide-react";
import FormoLogo from "@/components/FormoLogo";
import TrainerModel from "@/components/hero/TrainerModel";
import LandingSections, { type StartWorkout } from "@/components/landing/LandingSections";
import { BUTTON_PRIMARY, H1 } from "@/components/ui";
import { usePlan } from "@/components/PlanProvider";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { EXERCISES, EXERCISE_IDS } from "@/lib/exercises/registry";

const FOCUS = "focus-ring";

export default function LandingHero({ onStart }: { onStart: StartWorkout }) {
  const { selectExercise } = usePlan();
  const reduceMotion = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const playing = !paused && !reduceMotion;

  return (
    <div className="lp p-2 pt-0 md:p-3 md:pt-0">
      <section className="relative isolate flex min-h-[calc(100svh-80px)] flex-col overflow-hidden rounded-card bg-(image:--hero-backdrop) text-white md:min-h-[calc(100svh-84px)]">
        {/* Floor light */}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-full bg-(image:--hero-floor-light)" />

        {/* Header size. Phones have it in the header only, which already names the site. */}
        <div aria-hidden="true" className="relative z-20 hidden px-10 pt-8 md:block lg:absolute lg:left-0 lg:top-0">
          <FormoLogo playing={!paused} />
        </div>
        <div className="relative z-20 lg:ml-[60%] lg:mt-auto">
        <div className="px-5 pt-8 md:px-10 lg:pl-4">
          <h1 className={`fx-rise-in ${H1}`}>
            Train with a coach that <span className="lp-lime-text">watches your form</span>
          </h1>
          <p className="mt-4 text-lg text-white/90">Live rep counting and form cues from your camera.</p>
          <Link
            href="/setup"
            onClick={() => selectExercise("squats")}
            className={`${BUTTON_PRIMARY} mt-6 hidden px-7 md:inline-block`}
          >
            Start your first squat
          </Link>
          {/* Phones get the app-style introduction first */}
          <Link href="/onboarding" className={`${BUTTON_PRIMARY} mt-6 block text-center md:hidden`}>
            Get started
          </Link>
          <p className="mt-4 text-sm text-white/90">Works in your browser. No video is uploaded.</p>
        </div>
        <div className="relative z-20 m-4 rounded-card border border-white/8 bg-surface-raised p-5 shadow-soft md:mx-10 lg:ml-4 lg:mt-8 lg:max-w-[320px]">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-(--lp-lime)">What your coach shows</p>
          <p className="mt-2 text-5xl font-semibold tabular-nums tracking-tight">
            8<span className="ml-2 text-lg font-normal text-white/85">/ 10 push-ups</span>
          </p>
          <div aria-hidden="true" className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/20">
            <span className="block h-full w-4/5 rounded-full bg-brand-accent" />
          </div>
          <p className="mt-3 text-sm">Hips in line. Keep going.</p>
        </div>
        </div>

        {/* Fixed shape, so loading the figure never moves the page */}
        <div className="relative z-10 mx-auto mt-auto w-full md:max-w-[800px] lg:absolute lg:bottom-0 lg:left-0 lg:w-[62%] lg:max-w-[115svh]">
          <TrainerModel exercise="pushups" playing={playing} preload className="aspect-square w-full md:aspect-[4/3]" />
        </div>
          {!reduceMotion && (
            <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play animation" : "Pause animation"} className={`absolute bottom-4 right-4 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/10 ${FOCUS}`}>
              {paused ? <Play aria-hidden="true" className="h-4 w-4" /> : <Pause aria-hidden="true" className="h-4 w-4" />}
            </button>
          )}

        <div className="relative z-20 mt-auto flex flex-col items-center gap-6 px-5 pb-6 ">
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
