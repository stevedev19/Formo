"use client";

import { useRef } from "react";
import { useDemoLoop } from "@/hooks/useDemoLoop";
import { EXERCISES } from "@/lib/exercises/registry";
import { repDepth, type Point } from "@/lib/landing/pushupPose";
import { standingPose, type StandingExercise, type StandingPose } from "@/lib/landing/standingPose";

const bone = (from: Point, to: Point) =>
  `translate(${from.x.toFixed(2)} ${from.y.toFixed(2)}) rotate(${((Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI).toFixed(2)})`;
const move = (p: Point, dx = 0, dy = 0) => `translate(${(p.x + dx).toFixed(2)} ${(p.y + dy).toFixed(2)})`;

/** Every moving part's transform for a pose. Used for the first render and each frame. */
function transforms(p: StandingPose) {
  const tilt = (Math.atan2(p.head.x - p.shoulder.x, p.shoulder.y - p.head.y) * 180) / Math.PI;
  return {
    shin: bone(p.ankle, p.knee),
    thigh: bone(p.knee, p.hip),
    torso: bone(p.hip, p.shoulder),
    upper: bone(p.shoulder, p.elbow),
    fore: bone(p.elbow, p.wrist),
    weight: move(p.wrist),
    head: `${move(p.head)} rotate(${tilt.toFixed(2)})`,
    angle: move(p[p.angleAtJoint], p.angleAtJoint === "knee" ? 34 : -112, p.angleAtJoint === "knee" ? -19 : -10),
    j0: move(p.ankle), j1: move(p.knee), j2: move(p.hip), j3: move(p.shoulder), j4: move(p.elbow), j5: move(p.wrist),
  };
}
const bones = (p: StandingPose) =>
  [p.ankle, p.knee, p.hip, p.shoulder, p.elbow, p.wrist].map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(" ");

const LINE = { fill: "none", strokeLinecap: "round" } as const;
const SHADE = { ...LINE, stroke: "var(--art-shade)", strokeOpacity: 0.28, strokeWidth: 3.5 };

/** Animated side-view athlete for squats and curls, with pose tracking drawn on top. */
export default function StandingAthlete({
  exercise,
  playing,
  className = "",
}: {
  exercise: StandingExercise;
  playing: boolean;
  className?: string;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const rest = standingPose(exercise, 0);
  const t = transforms(rest);

  useDemoLoop(ref, playing, (clock) => {
    const svg = ref.current;
    if (!svg) return;
    const pose = standingPose(exercise, repDepth(clock));
    for (const [part, value] of Object.entries(transforms(pose))) {
      svg.querySelectorAll(`[data-part="${part}"]`).forEach((el) => el.setAttribute("transform", value));
    }
    svg.querySelector('[data-part="bones"]')?.setAttribute("points", bones(pose));
    const label = svg.querySelector('[data-part="angle-text"]');
    if (label) label.textContent = `${Math.round(pose.angle)}°`;
  });

  const leg = (
    <>
      <g data-part="thigh" transform={t.thigh}>
        <path d="M-18 -18 C20 -30 80 -40 128 -38 C160 -30 162 22 138 32 C90 38 30 28 -18 20 C-26 8 -26 -8 -18 -18Z" fill="url(#st-leg)" />
      </g>
      <g data-part="shin" transform={t.shin}>
        <path d="M-4 -14 C30 -20 60 -34 92 -32 C116 -28 132 -22 138 -12 C144 2 140 16 128 20 C90 22 30 14 -4 13Z" fill="url(#st-leg)" />
        <path d="M16 -12 C44 -18 66 -26 94 -26" {...SHADE} />
        <Rim d="M0 -15 C30 -21 60 -35 92 -33 C112 -30 124 -25 132 -18" />
      </g>
    </>
  );

  return (
    <svg ref={ref} viewBox="0 0 400 600" overflow="visible" className={className} role="img" aria-label={`Illustration of an athlete doing ${EXERCISES[exercise].label.toLowerCase()} with the working muscle highlighted and pose tracking`}>
      <defs>
        <linearGradient id="st-skin" x1="0" y1="-50" x2="0" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--art-skin-light)" />
          <stop offset=".35" stopColor="var(--art-skin)" />
          <stop offset=".75" stopColor="var(--art-skin-shade)" />
          <stop offset="1" stopColor="var(--art-skin-dark)" />
        </linearGradient>
        <linearGradient id="st-leg" x1="0" y1="-40" x2="0" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--art-skin-light)" />
          <stop offset=".35" stopColor="var(--art-skin)" />
          <stop offset=".75" stopColor="var(--art-skin-shade)" />
          <stop offset="1" stopColor="var(--art-skin-dark)" />
        </linearGradient>
        <linearGradient id="st-shorts" x1="0" y1="-50" x2="0" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--art-shorts-light)" />
          <stop offset=".35" stopColor="var(--art-shorts)" />
          <stop offset="1" stopColor="var(--art-shorts-dark)" />
        </linearGradient>
        <linearGradient id="st-muscle" x1="0" y1="-40" x2="0" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--art-muscle-light)" /><stop offset=".5" stopColor="var(--art-muscle)" /><stop offset="1" stopColor="var(--art-muscle-dark)" />
        </linearGradient>
      </defs>
      <ellipse cx="205" cy="570" rx="130" ry="11" fill="black" opacity=".35" />

      <g transform="translate(26 -6)" style={{ filter: "brightness(.55)" }}>
        <Foot />
        {leg}
        <g data-part="upper" transform={t.upper}><UpperArm /></g>
        <g data-part="fore" transform={t.fore}><Forearm /></g>
      </g>

      <Foot />
      {leg}
      <g data-part="head" transform={t.head}>
        <path d="M-24 18 L-26 80 L22 84 L18 24Z" fill="var(--art-skin-shade)" />
        <path d="M-36 -8 C-38 -44 -12 -57 8 -55 C34 -52 44 -28 42 -4 C40 22 24 40 6 38 C-16 34 -34 20 -36 -8Z" fill="url(#st-skin)" />
        <Rim d="M-30 22 C-40 -4 -38 -32 -18 -47 C-4 -57 14 -57 26 -48" />
      </g>
      <g data-part="torso" transform={t.torso}>
        <path d="M-20 -36 C30 -32 60 -32 100 -42 C130 -50 160 -46 178 -28 C188 -10 186 14 176 30 C156 52 120 54 84 42 C50 34 10 38 -20 36Z" fill="url(#st-skin)" />
        <path d="M112 44 C118 26 140 20 164 26 M40 12 C54 14 60 24 62 34 M66 10 C80 14 88 24 90 38 M30 -18 C70 -10 110 -24 150 -18" {...SHADE} />
        <Rim d="M28 -37 C50 -35 70 -35 100 -43 C130 -51 158 -47 176 -30" />
      </g>
      {exercise === "squats" && (
        <g data-part="thigh" transform={t.thigh}>
          <path d="M-8 18 C-2 4 30 0 62 2 L60 38 C34 34 8 30 -8 18Z" fill="url(#st-muscle)" />
          <path d="M6 20 C26 14 44 14 60 16 M10 25 C28 25 44 28 58 30" stroke="var(--art-muscle-line)" strokeOpacity=".4" strokeWidth="2" {...LINE} />
        </g>
      )}
      {/* Shorts: hips on the torso, leg on the thigh */}
      <g data-part="thigh" transform={t.thigh}>
        <path d="M50 -44 C86 -54 130 -54 152 -42 C170 -24 170 20 150 38 C120 50 84 50 52 42 C44 14 44 -16 50 -44Z" fill="url(#st-shorts)" />
        <path d="M62 -34 C70 -10 70 14 66 36 M120 -40 C106 -20 104 0 108 22" stroke="white" strokeOpacity=".08" strokeWidth="4" {...LINE} />
      </g>
      <g data-part="torso" transform={t.torso}>
        <path d="M0 -40 C10 -40 18 -38 26 -37 L26 37 C18 39 8 40 0 40 C-50 40 -50 -40 0 -40Z" fill="var(--art-shorts)" />
        <path d="M18 -38 L30 -36 L30 36 L18 38Z" fill="var(--art-shorts-band)" />
      </g>
      <g data-part="upper" transform={t.upper}><UpperArm highlight={exercise === "bicepCurls"} /></g>
      <g data-part="fore" transform={t.fore}><Forearm /></g>
      {exercise === "bicepCurls" && (
        <g data-part="weight" transform={t.weight}>
          <rect x="-40" y="-25" width="18" height="50" rx="8" fill="var(--color-surface-raised)" />
          <rect x="22" y="-25" width="18" height="50" rx="8" fill="var(--color-surface-raised)" />
          <rect x="-26" y="-6" width="52" height="12" rx="5" fill="var(--art-figure-idle)" />
          <rect x="-16" y="-14" width="32" height="28" rx="11" fill="var(--art-skin-mid)" />
        </g>
      )}

      <g aria-hidden="true">
        <polyline data-part="bones" points={bones(rest)} stroke="var(--color-brand-accent)" strokeWidth="3" strokeLinejoin="round" {...LINE} />
        {(["j0", "j1", "j2", "j3", "j4", "j5"] as const).map((j) => (
          <g key={j} data-part={j} transform={t[j]}>
            <circle r="11" fill="var(--color-brand-accent)" opacity=".3" />
            <circle r="5" fill="white" stroke="var(--color-brand-accent)" strokeWidth="2" />
          </g>
        ))}
        <g data-part="angle" transform={t.angle}>
          <rect width="72" height="38" rx="19" fill="var(--color-brand-ink)" fillOpacity=".85" stroke="var(--color-brand-accent)" strokeWidth="2" />
          <text data-part="angle-text" x="38" y="26" textAnchor="middle" fontSize="20" fontWeight="600" fill="white">{Math.round(rest.angle)}°</text>
        </g>
      </g>
    </svg>
  );
}

/** Cool light along an edge, as on the push-up athlete. */
function Rim({ d }: { d: string }) {
  return (
    <g strokeLinejoin="round" {...LINE}>
      <path d={d} stroke="var(--art-rim-halo)" strokeOpacity=".22" strokeWidth="13" />
      <path d={d} stroke="var(--art-rim-glow)" strokeOpacity=".45" strokeWidth="6" />
      <path d={d} stroke="var(--art-rim)" strokeWidth="2.5" />
    </g>
  );
}
function Foot() {
  return (
    <g>
      <path d="M172 508 L212 512 C218 530 240 544 264 552 C278 557 280 566 274 572 L170 572 C158 564 160 530 172 508Z" fill="var(--art-skin-foot)" />
      <path d="M180 556 C204 562 232 560 258 562 M250 556 L254 570" {...SHADE} />
    </g>
  );
}
function UpperArm({ highlight = false }: { highlight?: boolean }) {
  return (
    <>
      <path d="M-26 -10 C-24 -32 4 -34 26 -27 C50 -24 76 -20 94 -14 C100 -4 98 10 92 15 C70 24 40 26 14 28 C-12 30 -26 14 -26 -10Z" fill="url(#st-skin)" />
      <path d="M-8 24 C14 20 32 8 40 -4 C30 -16 12 -24 -6 -26 M40 -4 C56 0 72 0 86 -2" {...SHADE} />
      {/* Biceps: the front of the arm */}
      {highlight && (
        <>
          <path d="M18 -24 C42 -30 72 -22 90 -12 C92 -4 80 0 60 1 C40 0 22 -8 18 -24Z" fill="url(#st-muscle)" />
          <path d="M28 -18 C50 -20 68 -14 82 -8 M34 -11 C52 -10 66 -8 78 -5" stroke="var(--art-muscle-line)" strokeOpacity=".4" strokeWidth="2" {...LINE} />
        </>
      )}
    </>
  );
}
function Forearm() {
  return <path d="M-13 -12 C6 -22 32 -22 50 -16 C66 -12 80 -11 92 -12 C104 -8 104 10 92 13 C74 12 56 15 36 18 C14 22 -4 18 -12 10 C-17 4 -17 -6 -13 -12Z" fill="url(#st-skin)" />;
}
