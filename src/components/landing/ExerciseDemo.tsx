"use client";

import { useRef } from "react";
import Athlete, { applyPose } from "@/components/landing/Athlete";
import StandingAthlete from "@/components/landing/StandingAthlete";
import { useDemoLoop } from "@/hooks/useDemoLoop";
import type { ExerciseId } from "@/lib/exercises/registry";
import { pushupPose, repDepth } from "@/lib/landing/pushupPose";

/** Dark studio background the athletes stand on. */
export const SCENE =
  "bg-[radial-gradient(80%_40%_at_50%_70%,rgba(148,163,184,0.22),transparent),linear-gradient(180deg,#20252e,#262c36_55%,#383d47_78%,#2c3038)] text-white";
export const GLASS = "rounded-xl border border-white/25 bg-black/30 backdrop-blur-md";

type DemoProps = { exercise: ExerciseId; playing: boolean; className?: string };

/** The animated athlete for an exercise. */
export default function ExerciseDemo({ exercise, playing, className }: DemoProps) {
  return exercise === "pushups" ? (
    <PushupDemo playing={playing} className={className} />
  ) : (
    // Keyed: frames are written straight to the SVG, so each exercise needs a fresh one.
    <StandingAthlete key={exercise} exercise={exercise} playing={playing} className={className} />
  );
}

function PushupDemo({ playing, className }: Omit<DemoProps, "exercise">) {
  const ref = useRef<SVGSVGElement>(null);
  useDemoLoop(ref, playing, (clock) => {
    if (ref.current) applyPose(ref.current, pushupPose(repDepth(clock)));
  });
  return <Athlete ref={ref} className={className} />;
}
