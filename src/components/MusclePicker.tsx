import Image from "next/image";
import { EXERCISES, EXERCISE_IDS, type ExerciseId } from "@/lib/exercises/registry";
import { TRAINER_CLIPS } from "@/lib/landing/trainer";

/** Main muscles each exercise works, for display only. */
export const MUSCLES: Record<ExerciseId, string> = {
  squats: "Quads and glutes",
  pushups: "Chest, shoulders and triceps",
  bicepCurls: "Biceps",
};

/** The trainer's chest, legs or arms with the muscles lit. */
function Figure({ exercise, active }: { exercise: ExerciseId; active: boolean }) {
  return (
    <Image
      src={`/images/trainer-${TRAINER_CLIPS[exercise].clip}-muscle.webp`}
      alt=""
      width={64}
      height={64}
      className={`mx-auto h-14 w-14 md:h-16 md:w-16 ${active ? "" : "opacity-45 grayscale"}`}
    />
  );
}

/** Pick the exercise by the muscles it works. */
export default function MusclePicker({ selected, onSelect }: { selected: ExerciseId; onSelect: (id: ExerciseId) => void }) {
  return (
    <div role="group" aria-label="Choose by muscle" className="flex rounded-button border border-white/8 bg-white/5">
      {EXERCISE_IDS.map((id) => {
        const active = id === selected;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={active}
            aria-label={`${EXERCISES[id].label}: ${MUSCLES[id]}`}
            onClick={() => onSelect(id)}
            className={`-my-px rounded-button border px-2 py-2.5 transition-[border-color] duration-200 focus-ring md:px-4 ${
              active ? "border-brand-accent bg-surface-base" : "border-transparent"
            }`}
          >
            <Figure exercise={id} active={active} />
          </button>
        );
      })}
    </div>
  );
}
