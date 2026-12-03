import type { ExerciseId } from "@/lib/exercises/registry";

/** Side-on setup sketch: laptop height, distance, and the body in the camera's view. */
const SETUP: Record<ExerciseId, { laptopY: number; personX: number; distance: string; figure: string; box: [number, number, number, number] }> = {
  squats: { laptopY: 190, personX: 430, distance: "2 m", figure: "squat", box: [345, 130, 170, 174] },
  pushups: { laptopY: 286, personX: 450, distance: "2 m", figure: "pushup", box: [345, 220, 210, 86] },
  bicepCurls: { laptopY: 158, personX: 370, distance: "1.5 m", figure: "curl", box: [315, 84, 110, 222] },
};

export default function CameraDiagram({ exercise }: { exercise: ExerciseId }) {
  const s = SETUP[exercise];
  return (
    <svg viewBox="0 0 600 360" className="h-full w-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label={`Camera about ${s.distance} from you`}>
      <defs>
        <pattern id="cam-grid" width="30" height="30" patternUnits="userSpaceOnUse">
          <path d="M30 0H0V30" fill="none" stroke="white" strokeOpacity=".07" />
        </pattern>
      </defs>
      <rect width="600" height="360" fill="url(#cam-grid)" />
      <path d="M0 304H600" stroke="white" strokeOpacity=".35" strokeWidth="2" />
      {/* Field of view */}
      <path d={`M112 ${s.laptopY - 12} L560 60 V304 H${s.laptopY > 250 ? 112 : 300}Z`} fill="var(--color-brand-accent)" opacity=".16" />
      {s.laptopY < 250 && <path d={`M60 ${s.laptopY + 14} H136 M72 ${s.laptopY + 14} V304 M124 ${s.laptopY + 14} V304`} stroke="white" strokeOpacity=".4" strokeWidth="5" strokeLinecap="round" />}
      <path d={`M74 ${s.laptopY + 8} H122 L114 ${s.laptopY - 34}`} fill="none" stroke="white" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      {/* The same trainer as the rest of the page, standing on the floor line */}
      <image href={`/images/trainer-${s.figure}-setup.webp`} x={s.box[0]} y={s.box[1]} width={s.box[2]} height={s.box[3]} preserveAspectRatio="xMidYMax meet" />
      <path d={`M112 332 H${s.personX} M112 325 v14 M${s.personX} 325 v14`} stroke="var(--color-brand-accent)" strokeWidth="2" />
      <text x={(112 + s.personX) / 2} y="326" textAnchor="middle" fontSize="18" fontWeight="600" fill="white">{s.distance}</text>
    </svg>
  );
}
