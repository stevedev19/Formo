"use client";

import { useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import CameraDiagram from "@/components/landing/CameraDiagram";
import Demo, { GLASS, SCENE } from "@/components/landing/ExerciseDemo";
import { EXERCISES, EXERCISE_IDS, type ExerciseId } from "@/lib/exercises/registry";
import { levelsFor, SAMPLE_WEEK, totalReps } from "@/lib/landing/plans";
import type { SetPlan } from "@/lib/session/plan";

export type StartWorkout = (exercise?: ExerciseId, plan?: SetPlan) => void;

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
const HEADING = "text-balance text-4xl font-medium leading-[1.05] tracking-[-0.045em] md:text-6xl";
const WRAP = "mx-auto w-full max-w-[1280px] px-5 md:px-8";

const REASONS = [
  { title: "Coached on every rep", body: "Joint angles are read live, and one short cue tells you what to fix." },
  { title: "Progress you can see", body: "Reps, depth and consistency update as you move, with a summary at the end." },
  { title: "Private by design", body: "Pose detection runs in your browser. Your video stays on your device." },
];

function About({ playing }: { playing: boolean }) {
  return (
    <section id="about" className="rounded-[28px] bg-white dark:bg-surface p-3 md:p-5">
      <div className="grid gap-10 lg:grid-cols-[2fr_3fr] lg:gap-16">
        <div className={`lp-reveal lp-notch-bl relative aspect-[4/5] overflow-hidden rounded-[28px] ${SCENE}`}>
          <Demo exercise="squats" playing={playing} className="absolute inset-x-0 bottom-[19%] mx-auto h-[72%] md:bottom-[12%] md:h-[78%]" />
          <p className={`absolute bottom-4 right-4 px-4 py-2 text-sm ${GLASS}`}>
            <span className="block font-semibold">Squat</span>Knee angle, tracked live
          </p>
        </div>
        <div className="self-center px-2 pb-6 lg:px-0 lg:pr-12">
          <h2 className="lp-reveal text-balance text-3xl font-medium leading-tight tracking-[-0.04em] md:text-[44px]">
            A personal coach in your browser, where every rep is watched, counted and measured.
          </h2>
          <ol className="mt-8">
            {REASONS.map((r, i) => (
              <li key={r.title} className="lp-reveal flex gap-6 border-t border-black/10 py-6 dark:border-white/10">
                <span aria-hidden="true" className="text-3xl font-light tabular-nums text-zinc-400">0{i + 1}</span>
                <div>
                  <h3 className="text-lg font-semibold">{r.title}</h3>
                  <p className="mt-1 text-zinc-600 dark:text-zinc-300">{r.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function Statement({ playing }: { playing: boolean }) {
  const word = "lp-ink text-center text-5xl font-medium tracking-[-0.05em] lg:text-[clamp(3rem,6.2vw,6rem)]";
  return (
    <section className={`${WRAP} py-20 md:py-28`}>
      <div className="flex flex-col justify-between gap-5 md:flex-row">
        <div className={`lp-reveal lp-notch w-56 rounded-[24px] p-6 pt-16 ${SCENE}`} style={{ "--nw": "72px", "--nh": "48px" } as React.CSSProperties}>
          <p className="text-5xl font-light tracking-tight">100%</p>
          <p className="mt-2 text-sm text-white/90">of pose detection runs on your device</p>
        </div>
        <div className="lp-reveal flex h-fit max-w-lg gap-8 rounded-[24px] bg-white dark:bg-surface p-7">
          <p className="text-3xl font-medium tracking-tight">#01</p>
          <div>
            <h2 className="text-xl font-semibold">Form you can actually measure</h2>
            <p className="mt-2 text-zinc-600 dark:text-zinc-300">Knee, hip and elbow angles instead of guesswork, checked through the whole movement.</p>
          </div>
        </div>
      </div>
      <div className="mt-10 grid items-center gap-x-8 gap-y-3 lg:grid-cols-[1fr_auto_1fr]">
        <p className={`${word} lg:text-right`}>Real-time<br />form</p>
        <div className={`lp-tilt lp-notch relative mx-auto my-6 aspect-[3/4] w-64 rounded-[28px] md:w-80 ${SCENE}`}>
          <Demo exercise="bicepCurls" playing={playing} className="absolute inset-x-0 bottom-[8%] mx-auto h-[74%]" />
          <p className={`absolute bottom-4 left-4 px-3 py-2 text-sm ${GLASS}`}>
            <span className="block font-semibold">Bicep curl</span>Elbow angle
          </p>
        </div>
        <p className={`${word} lg:text-left`}>feedback<br />that counts</p>
      </div>
    </section>
  );
}

function Tour({ playing, onStart }: { playing: boolean; onStart: StartWorkout }) {
  const listRef = useRef<HTMLUListElement>(null);
  const scroll = (direction: 1 | -1) => listRef.current?.scrollBy({ left: direction * 360 });
  const arrow = `flex h-12 w-12 items-center justify-center rounded-full ${FOCUS}`;
  return (
    <section id="exercises" className="overflow-hidden rounded-[28px] bg-white dark:bg-surface py-12 md:py-16">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,5fr)]">
        <div className="px-5 md:px-8">
          <h2 className={`${HEADING} lg:text-4xl xl:text-6xl`}>Take a tour of the exercises</h2>
          <p className="mt-5 max-w-xs text-zinc-600 dark:text-zinc-300">Three movements, each with its own tracker. All you need is a camera and some floor space.</p>
          <div className="mt-8 flex gap-3">
            <button type="button" onClick={() => scroll(-1)} aria-label="Previous exercises" className={`${arrow} border border-black/10 dark:border-white/20`}><ChevronLeft aria-hidden="true" className="h-5 w-5" /></button>
            <button type="button" onClick={() => scroll(1)} aria-label="Next exercises" className={`${arrow} bg-ink text-white dark:bg-white dark:text-ink`}><ChevronRight aria-hidden="true" className="h-5 w-5" /></button>
          </div>
        </div>
        <ul ref={listRef} tabIndex={0} aria-label="Exercises" className={`flex snap-x gap-6 overflow-x-auto px-5 pb-4 motion-safe:scroll-smooth ${FOCUS}`}>
          {EXERCISE_IDS.map((id) => (
            <li key={id} className="w-[300px] shrink-0 snap-center md:w-[340px]">
              <button type="button" onClick={() => onStart(id)} aria-label={`Start ${EXERCISES[id].label.toLowerCase()}`} className={`lp-notch group relative block aspect-[3/4] w-full rounded-[28px] text-left ${SCENE} ${FOCUS}`}>
                <Demo exercise={id} playing={playing} className={`absolute inset-x-0 mx-auto transition-transform duration-300 motion-safe:group-hover:scale-[1.03] ${id === "pushups" ? "bottom-[26%] w-[96%]" : "bottom-[25%] h-[60%]"}`} />
                <span className={`absolute inset-x-4 bottom-4 px-4 py-3 ${GLASS}`}>
                  <span className="block font-semibold">{EXERCISES[id].label}</span>
                  <span className="block text-sm text-white/90">{EXERCISES[id].instructions}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Week({ onStart }: { onStart: StartWorkout }) {
  const [day, setDay] = useState(0);
  const { focus, plans } = SAMPLE_WEEK[day];
  return (
    <section id="week" className={`${WRAP} py-20 md:py-28`}>
      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-zinc-600 dark:text-zinc-300">Sample week</p>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
        <h2 className={`${HEADING} max-w-xl`}>Find your day, then own it</h2>
        <p className="max-w-xs text-zinc-600 dark:text-zinc-300">A suggested routine. Start any session and adjust its sets, reps and rest.</p>
      </div>
      <div role="group" aria-label="Day of the week" className="mt-10 flex gap-2 overflow-x-auto p-1">
        {SAMPLE_WEEK.map((d, i) => (
          <button key={d.day} type="button" aria-pressed={i === day} onClick={() => setDay(i)} className={`min-w-24 flex-1 rounded-full px-4 py-3 text-sm font-semibold transition-colors ${FOCUS} ${i === day ? "bg-ink text-white dark:bg-white dark:text-ink" : "bg-white dark:bg-surface"}`}>
            {d.day}
          </button>
        ))}
      </div>
      <div className="mt-3 min-h-[200px] rounded-[28px] bg-white dark:bg-surface px-5 md:px-8" aria-live="polite">
        {plans.length === 0 ? (
          <p key={day} className="fx-rise-in py-20 text-center text-xl text-zinc-600 dark:text-zinc-300">Rest day. Let your muscles recover.</p>
        ) : (
          <ul key={day}>
            {plans.map((p, i) => (
              <li key={i} className="fx-rise-in grid grid-cols-[2.5rem_1fr_auto] items-center gap-4 border-b border-black/[0.07] dark:border-white/10 py-5 last:border-0 md:grid-cols-[6rem_2fr_1fr_1fr_auto]" style={{ animationDelay: `${i * 60}ms` }}>
                <span className="text-lg tabular-nums text-zinc-500 dark:text-zinc-400">0{i + 1}</span>
                <span>
                  <span className="block text-lg font-medium">{EXERCISES[p.exercise].label}</span>
                  <span className="text-sm text-zinc-600 dark:text-zinc-300">{focus}<span className="md:hidden"> · {p.setsTarget} × {p.repsTarget}</span></span>
                </span>
                <span className="hidden text-zinc-600 dark:text-zinc-300 md:block">{p.setsTarget} sets of {p.repsTarget}</span>
                <span className="hidden text-zinc-600 dark:text-zinc-300 md:block">{p.restSeconds} s rest</span>
                <button type="button" onClick={() => onStart(p.exercise, p)} aria-label={`Start ${EXERCISES[p.exercise].label.toLowerCase()}, ${p.setsTarget} sets of ${p.repsTarget}`} className={`min-h-11 rounded-full border border-black/15 px-5 dark:border-white/20 py-2.5 text-sm font-semibold transition-colors hover:bg-ink hover:text-white dark:hover:bg-white dark:hover:text-ink ${FOCUS}`}>
                  Start
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function Plans({ onStart }: { onStart: StartWorkout }) {
  const [exercise, setExercise] = useState<ExerciseId>("squats");
  return (
    <section id="plans" className={`${WRAP} pb-20 md:pb-28`}>
      <div className="flex flex-wrap items-center justify-between gap-6">
        <h2 className={HEADING}>Pick a plan, start today</h2>
        <div role="group" aria-label="Exercise for these plans" className="flex rounded-full bg-white p-1.5 dark:bg-surface">
          {EXERCISE_IDS.map((id) => (
            <button key={id} type="button" aria-pressed={id === exercise} onClick={() => setExercise(id)} className={`min-h-11 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors ${FOCUS} ${id === exercise ? "bg-ink text-white dark:bg-white dark:text-ink" : ""}`}>
              {EXERCISES[id].label}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-10 grid gap-5 lg:grid-cols-3">
        {levelsFor(exercise).map(({ name, plan }, i) => {
          const featured = i === 1;
          return (
            <div key={name} className="lp-reveal relative">
              {featured && <p className="absolute right-0 top-0 z-10 flex h-11 w-[132px] items-center justify-center rounded-full bg-brand text-xs font-semibold uppercase tracking-[0.06em] text-brand-ink">App default</p>}
              <div className={`flex h-full flex-col rounded-[28px] p-8 transition-transform duration-200 motion-safe:hover:-translate-y-1 ${featured ? "lp-notch bg-ink text-white dark:bg-brand-ink" : "bg-white dark:bg-surface"}`} style={{ "--nw": "142px", "--nh": "54px" } as React.CSSProperties}>
                <h3 className={`text-sm font-semibold uppercase tracking-[0.08em] ${featured ? "text-zinc-300" : "text-zinc-600 dark:text-zinc-300"}`}>{name}</h3>
                <p className="mt-6 text-7xl font-medium tabular-nums tracking-[-0.05em]">
                  <span key={exercise} className="fx-rise-in inline-block">{totalReps(plan)}</span>
                  <span className={`ml-1 text-base font-normal tracking-normal ${featured ? "text-zinc-300" : "text-zinc-600 dark:text-zinc-300"}`}>reps</span>
                </p>
                <ul className={`mt-6 flex-1 space-y-3 border-t pt-6 ${featured ? "border-white/15" : "border-black/10 dark:border-white/10"}`}>
                  <li>{plan.setsTarget} sets of {plan.repsTarget} {EXERCISES[exercise].label.toLowerCase()}</li>
                  <li>{plan.restSeconds} seconds of rest between sets</li>
                  <li>Live rep counting and cues</li>
                </ul>
                <button type="button" onClick={() => onStart(exercise, plan)} className={`mt-10 rounded-full py-4 font-semibold ${FOCUS} ${featured ? "bg-white text-ink" : "border border-black/30 dark:border-white/30"}`}>
                  Choose {name}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Setup() {
  const [exercise, setExercise] = useState<ExerciseId>("squats");
  const e = EXERCISES[exercise];
  const facts = [
    ["Placement", e.steps[0].body],
    ["View", e.landmarkSide === "side" ? "Side-on to the camera" : "Facing the camera"],
    ["Tracks", e.angleLabel],
  ];
  return (
    <section id="setup" className={`${WRAP} pb-20 md:pb-28`}>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <h2 className={`${HEADING} max-w-xl`}>Three setups, one camera</h2>
        <p className="max-w-xs text-zinc-600 dark:text-zinc-300">Your laptop&apos;s camera is enough. Here is where to put it.</p>
      </div>
      <div className="mt-10 grid items-start gap-5 lg:grid-cols-2">
        <ul className="rounded-[28px] bg-white dark:bg-surface px-5 md:px-8">
          {EXERCISE_IDS.map((id, i) => (
            <li key={id} className="border-b border-black/[0.07] dark:border-white/10 last:border-0">
              <button type="button" aria-pressed={id === exercise} onClick={() => setExercise(id)} className={`flex w-full items-center gap-6 rounded py-7 text-left ${FOCUS}`}>
                <span className="text-sm tabular-nums text-zinc-500 dark:text-zinc-400">0{i + 1}</span>
                <span className="flex-1">
                  <span className="block text-xl font-medium">{EXERCISES[id].label}</span>
                  <span className="text-sm text-zinc-600 dark:text-zinc-300">{EXERCISES[id].instructions}</span>
                </span>
                <span aria-hidden="true" className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors ${id === exercise ? "bg-ink text-white dark:bg-white dark:text-ink" : "border border-black/10 dark:border-white/20"}`}><ArrowRight className="h-4 w-4" /></span>
              </button>
            </li>
          ))}
        </ul>
        <div className="rounded-[28px] bg-white dark:bg-surface p-3">
          <div key={exercise} className={`fx-rise-in lp-notch-bl aspect-[5/3] overflow-hidden rounded-[22px] ${SCENE}`}>
            <CameraDiagram exercise={exercise} />
          </div>
          <div className="p-4">
            <h3 className="text-2xl font-medium tracking-tight">{e.label}</h3>
            <dl className="mt-4 grid gap-4 sm:grid-cols-3">
              {facts.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs font-semibold uppercase tracking-[0.08em] text-zinc-600 dark:text-zinc-300">{k}</dt>
                  <dd className="mt-1 text-sm">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}

function FinalCall({ onStart }: { onStart: StartWorkout }) {
  return (
    <section className={`grid min-h-[70svh] gap-10 rounded-[28px] p-6 md:grid-cols-2 md:p-16 ${SCENE}`}>
      <h2 className="lp-reveal text-6xl font-light uppercase leading-none tracking-[-0.05em] md:text-[clamp(4rem,7.5vw,7.5rem)]">
        Your first rep starts now
      </h2>
      <div className="self-end">
        <p className="max-w-md text-lg">Allow your camera, step back and move. No video is uploaded.</p>
        <button type="button" onClick={() => onStart()} className="mt-6 rounded-full bg-white px-8 py-4 font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
          Start workout
        </button>
      </div>
    </section>
  );
}

export default function LandingSections({ playing, onStart }: { playing: boolean; onStart: StartWorkout }) {
  return (
    <div className="mt-3 overflow-x-clip">
      <About playing={playing} />
      <Statement playing={playing} />
      <Tour playing={playing} onStart={onStart} />
      <Week onStart={onStart} />
      <Plans onStart={onStart} />
      <Setup />
      <FinalCall onStart={onStart} />
    </div>
  );
}
