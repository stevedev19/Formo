"use client";

import { useRouter } from "next/navigation";
import CameraDiagram from "@/components/landing/CameraDiagram";
import ExerciseTabs from "@/components/motion/ExerciseTabs";
import OnboardingPanel from "@/components/OnboardingPanel";
import SetupScene from "@/components/SetupScene";
import { SCENE } from "@/components/landing/ExerciseDemo";
import PlanEditor from "@/components/PlanEditor";
import { usePlan } from "@/components/PlanProvider";
import { trackEvent } from "@/lib/analytics";
import { unlockAudio } from "@/lib/audio/beep";
import { EXERCISES, EXERCISE_IDS, type ExerciseId } from "@/lib/exercises/registry";

export default function SetupScreen() {
  const router = useRouter();
  const { exerciseId, plan, setPlan, selectExercise, requestStart } = usePlan();
  const exercise = EXERCISES[exerciseId];

  const select = (id: ExerciseId) => {
    if (id === exerciseId) return;
    trackEvent("exercise_switched", { from: exerciseId, to: id });
    selectExercise(id);
  };
  const go = (event: "onboarding_completed" | "onboarding_skipped") => {
    trackEvent(event, {});
    unlockAudio(); // user click: allowed to create the audio context now
    requestStart();
    router.push("/workout");
  };

  return (
    <>
      <div className="mb-6 overflow-x-auto px-4 md:px-0">
        <ExerciseTabs
          ids={EXERCISE_IDS}
          selected={exerciseId}
          labelFor={(id) => EXERCISES[id].label}
          onSelect={select}
          className="flex w-max"
        />
      </div>
      <OnboardingPanel
        exerciseLabel={exercise.label}
        exerciseNoun={exercise.noun}
        steps={exercise.steps}
        planSlot={<PlanEditor plan={plan} onChange={setPlan} />}
        sceneSlot={<SetupScene exercise={exerciseId} onSelect={select} />}
        diagramSlot={
          <div className={`aspect-[5/3] overflow-hidden rounded-[28px] ${SCENE}`}>
            <CameraDiagram exercise={exerciseId} />
          </div>
        }
        onStart={() => go("onboarding_completed")}
        onSkip={() => go("onboarding_skipped")}
      />
    </>
  );
}
