"use client";

import { useRef } from "react";
import Athlete, { applyPose } from "@/components/landing/Athlete";
import StandingAthlete from "@/components/landing/StandingAthlete";
import { useDemoLoop } from "@/hooks/useDemoLoop";
import type { ExerciseId } from "@/lib/exercises/registry";
import { pushupPose, repDepth } from "@/lib/landing/pushupPose";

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
