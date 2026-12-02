import type { ExerciseId } from "@/lib/exercises/registry";

/** Side-on setup sketch: laptop height, distance, and the body in the camera's view. */
const SETUP: Record<ExerciseId, { laptopY: number; personX: number; distance: string; body: string; head: [number, number] }> = {
  squats: { laptopY: 190, personX: 430, distance: "2 m", body: "M430 300 L448 246 L400 222 L428 154 M428 162 L486 166", head: [438, 128] },
  pushups: { laptopY: 286, personX: 450, distance: "2 m", body: "M366 298 L500 246 M500 246 L486 270 L504 300", head: [522, 232] },
  bicepCurls: { laptopY: 158, personX: 370, distance: "1.5 m", body: "M356 300 L362 236 L370 190 L378 236 L384 300 M370 190 L370 126 M370 136 L346 172 L342 208 M370 136 L394 172 L408 140", head: [370, 100] },
};

export default function CameraDiagram({ exercise }: { exercise: ExerciseId }) {
  const s = SETUP[exercise];
  return (
    <svg viewBox="0 0 600 360" className="h-full w-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label={`Camera about ${s.distance} from you`}>
      <defs>
        <pattern id="cam-grid" width="30" height="30" patternUnits="userSpaceOnUse">
          <path d="M30 0H0V30" fill="none" stroke="#fff" strokeOpacity=".07" />
        </pattern>
      </defs>
      <rect width="600" height="360" fill="url(#cam-grid)" />
      <path d="M0 304H600" stroke="#fff" strokeOpacity=".35" strokeWidth="2" />
      {/* Field of view */}
      <path d={`M112 ${s.laptopY - 12} L560 60 V304 H${s.laptopY > 250 ? 112 : 300}Z`} fill="#4ade80" opacity=".16" />
      {s.laptopY < 250 && <path d={`M60 ${s.laptopY + 14} H136 M72 ${s.laptopY + 14} V304 M124 ${s.laptopY + 14} V304`} stroke="#fff" strokeOpacity=".4" strokeWidth="5" strokeLinecap="round" />}
      <path d={`M74 ${s.laptopY + 8} H122 L114 ${s.laptopY - 34}`} fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d={s.body} fill="none" stroke="#fff" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={s.head[0]} cy={s.head[1]} r="18" fill="#fff" />
      <path d={`M112 332 H${s.personX} M112 325 v14 M${s.personX} 325 v14`} stroke="#4ade80" strokeWidth="2" />
      <text x={(112 + s.personX) / 2} y="326" textAnchor="middle" fontSize="18" fontWeight="600" fill="#fff">{s.distance}</text>
    </svg>
  );
}
