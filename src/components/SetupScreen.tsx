"use client";

import { useRouter } from "next/navigation";
import LimitationsNote from "@/components/LimitationsNote";
import OnboardingPanel from "@/components/OnboardingPanel";
import SetupScene from "@/components/SetupScene";
import PlanEditor from "@/components/PlanEditor";
import { usePlan } from "@/components/PlanProvider";
import { useHeaderTabs } from "@/hooks/useHeaderTabs";
import { trackEvent } from "@/lib/analytics";
import { unlockAudio } from "@/lib/audio/beep";
import { EXERCISES, type ExerciseId } from "@/lib/exercises/registry";

export default function SetupScreen() {
  const router = useRouter();
  const { exerciseId, plan, setPlan, selectExercise } = usePlan();
  const exercise = EXERCISES[exerciseId];

  const select = (id: ExerciseId) => {
    if (id === exerciseId) return;
    trackEvent("exercise_switched", { from: exerciseId, to: id });
    selectExercise(id);
  };
  useHeaderTabs(select);
  const go = (event: "onboarding_completed" | "onboarding_skipped") => {
    trackEvent(event, {});
    unlockAudio(); // user click: allowed to create the audio context now
    router.push("/calibrate"); // which then starts the workout
  };

  return (
      <OnboardingPanel
        exerciseLabel={exercise.label}
        exerciseNoun={exercise.noun}
        steps={exercise.steps}
        planSlot={
          <>
            <PlanEditor plan={plan} onChange={setPlan} />
            <LimitationsNote />
          </>
        }
        sceneSlot={<SetupScene exercise={exerciseId} onSelect={select} />}
        cameraSlot={
          <div className="rounded-card bg-surface-raised p-3">
            <div className="flex aspect-[5/3] items-center justify-center rounded-button border border-dashed border-white/30 p-6">
              <p className="max-w-xs text-center text-base leading-normal text-text-muted-dark">
                Your camera view appears on the workout page. It stays off until you start.
              </p>
            </div>
          </div>
        }
        onStart={() => go("onboarding_completed")}
        onSkip={() => go("onboarding_skipped")}
      />
  );
}
