import { EXERCISES, EXERCISE_IDS, type ExerciseId } from "@/lib/exercises/registry";

/** Main muscles each exercise works, for display only. */
export const MUSCLES: Record<ExerciseId, string> = {
  squats: "Quads and glutes",
  pushups: "Chest, shoulders and triceps",
  bicepCurls: "Biceps",
};

const TORSO =
  "M43 4 H57 V17 C64 21 76 21 81 29 C86 38 88 52 92 68 L96 92 L88 94 L80 66 L76 52 C74 66 70 74 71 96 H29 C30 74 26 66 24 52 L20 66 L12 94 L4 92 L8 68 C12 52 14 38 19 29 C24 21 36 21 43 17Z";
const TORSO_LINES = "M50 26 V92 M28 46 C36 52 46 52 50 48 C54 52 64 52 72 46 M36 62 H64 M36 74 H64 M37 86 H63";
const LEGS =
  "M28 4 H72 C78 20 78 36 74 54 C72 62 74 72 70 96 H58 C58 80 56 72 56 60 L51 22 H49 L44 60 C44 72 42 80 42 96 H30 C26 72 28 62 26 54 C22 36 22 20 28 4Z";

function Figure({ exercise, active }: { exercise: ExerciseId; active: boolean }) {
  const legs = exercise === "squats";
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className="mx-auto h-14 w-14 md:h-16 md:w-16">
      <path d={legs ? LEGS : TORSO} fill={active ? "#d5dae2" : "#6b7280"} />
      <path d={legs ? "M34 60 H42 M58 60 H66 M36 66 V90 M64 66 V90" : TORSO_LINES} fill="none" stroke="#20252e" strokeOpacity=".45" strokeWidth="1.5" strokeLinecap="round" />
      <g fill={active ? "#22e04a" : "#8b93a1"}>
        {legs && <path d="M28 18 C36 14 44 16 46 22 L42 54 C36 60 30 58 28 52 C24 40 24 28 28 18Z M72 18 C64 14 56 16 54 22 L58 54 C64 60 70 58 72 52 C76 40 76 28 72 18Z" />}
        {exercise === "pushups" && <path d="M49 27 C42 25 34 26 30 31 C27 38 29 45 34 48 C40 51 47 50 49 45Z M51 27 C58 25 66 26 70 31 C73 38 71 45 66 48 C60 51 53 50 51 45Z M28 24 C21 25 16 32 15 44 C20 46 24 42 26 36Z M72 24 C79 25 84 32 85 44 C80 46 76 42 74 36Z" />}
        {exercise === "bicepCurls" && <path d="M16 46 C21 46 24 50 23 55 C22 62 18 66 14 66 C11 60 12 52 16 46Z M84 46 C79 46 76 50 77 55 C78 62 82 66 86 66 C89 60 88 52 84 46Z" />}
      </g>
    </svg>
  );
}

/** Pick the exercise by the muscles it works. */
export default function MusclePicker({ selected, onSelect }: { selected: ExerciseId; onSelect: (id: ExerciseId) => void }) {
  return (
    <div role="group" aria-label="Choose by muscle" className="flex rounded-2xl border border-white/20 bg-white/5">
      {EXERCISE_IDS.map((id) => {
        const active = id === selected;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={active}
            aria-label={`${EXERCISES[id].label}: ${MUSCLES[id]}`}
            onClick={() => onSelect(id)}
            className={`-my-px rounded-2xl border px-2 py-2.5 transition-[border-color,box-shadow] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:px-4 ${
              active ? "border-[#4ade80] bg-[#1e2a26] shadow-[0_0_28px_rgba(34,224,74,0.5)]" : "border-transparent"
            }`}
          >
            <Figure exercise={id} active={active} />
          </button>
        );
      })}
    </div>
  );
}
