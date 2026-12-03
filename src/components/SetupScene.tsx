"use client";

import { useState } from "react";
import { Pause, Play } from "lucide-react";
import TrainerModel from "@/components/hero/TrainerModel";
import { GLASS, SCENE } from "@/components/ui";
import MusclePicker, { MUSCLES } from "@/components/MusclePicker";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { EXERCISES, type ExerciseId } from "@/lib/exercises/registry";

/** The selected exercise's animated athlete, the muscles it works and the angle the coach watches. */
export default function SetupScene({ exercise, onSelect }: { exercise: ExerciseId; onSelect: (id: ExerciseId) => void }) {
  const reduceMotion = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const { label, angleLabel } = EXERCISES[exercise];
  return (
    <div className={`lp-notch relative h-[560px] overflow-hidden rounded-card md:h-[640px] ${SCENE}`}>
      <div key={exercise} className="fx-rise-in absolute inset-0">
        <TrainerModel
          exercise={exercise}
          playing={!paused && !reduceMotion}
          className="absolute inset-x-0 bottom-[19%] h-[56%]"
        />
      </div>
      <div className="absolute inset-x-0 top-16 z-10 flex justify-center">
        <MusclePicker selected={exercise} onSelect={onSelect} />
      </div>
      <p className={`absolute bottom-4 left-4 px-4 py-2 text-sm ${GLASS}`}>
        <span className="block font-semibold">{label}</span>
        <span className="block">Works: {MUSCLES[exercise].toLowerCase()}</span>
        {angleLabel}, tracked live
      </p>
      {!reduceMotion && (
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "Play animation" : "Pause animation"}
          className="absolute bottom-4 right-4 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/30 focus-ring"
        >
          {paused ? <Play aria-hidden="true" className="h-4 w-4" /> : <Pause aria-hidden="true" className="h-4 w-4" />}
        </button>
      )}
    </div>
  );
}
