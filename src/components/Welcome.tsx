"use client";

import { useRouter } from "next/navigation";
import LandingHero from "@/components/landing/LandingHero";
import { usePlan } from "@/components/PlanProvider";

export default function Welcome() {
  const router = useRouter();
  const { setPlan, selectExercise } = usePlan();
  return (
    <LandingHero
      onStart={(exercise = "squats", plan) => {
        if (plan) setPlan(plan);
        else selectExercise(exercise);
        router.push("/setup");
      }}
    />
  );
}
