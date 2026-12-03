import type { Ref } from "react";
import { ANKLE, FAR_HAND, NEAR_HAND, pushupPose, type ArmPose, type PushupPose } from "@/lib/landing/pushupPose";

/** Resting (arms straight) pose: what the server renders and what reduced motion shows. */
const REST = pushupPose(0);

/** Where the far ankle sits: a hip's width away, so slightly right of and above the near one. */
const FAR_LEG = { x: ANKLE.x + 44, y: ANKLE.y - 12 };

/** Thin creases and contours. */
const LINE = { fill: "none", stroke: "var(--ath-line)", strokeOpacity: 0.4, strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Soft-edged light or shadow: a radial fade instead of a blur, which would be costly on every frame. */
function Soft({ x, y, rx, ry, deg = 0, tone, opacity = 1 }: { x: number; y: number; rx: number; ry: number; deg?: number; tone: "dark" | "light" | "muscle"; opacity?: number }) {
  return <ellipse rx={rx} ry={ry} transform={`translate(${x} ${y}) rotate(${deg})`} fill={`url(#ath-soft-${tone})`} opacity={opacity} />;
}

/** A thin edge light that separates the body from the dark backdrop. */
function Rim({ d }: { d: string }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke="var(--art-rim)" strokeOpacity=".16" strokeWidth="8" />
      <path d={d} stroke="var(--art-rim)" strokeOpacity=".6" strokeWidth="2" />
    </g>
  );
}

const at = (p: { x: number; y: number }, deg: number) =>
  `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${deg.toFixed(3)})`;
const points = (...ps: { x: number; y: number }[]) =>
  ps.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

/** Head tilts back slightly on the way down so the gaze stays ahead. */
const headTransform = (pose: PushupPose) => `rotate(${(-(pose.bodyDeg - REST.bodyDeg) * 0.8).toFixed(2)} 905 -16)`;

/** Writes a pose straight to the SVG, so a frame doesn't cost a React render. */
export function applyPose(svg: SVGSVGElement, pose: PushupPose) {
  const set = (part: string, name: string, value: string) =>
    svg.querySelector(`[data-part="${part}"]`)?.setAttribute(name, value);
  set("body", "transform", at(ANKLE, pose.bodyDeg));
  set("far-leg", "transform", at(FAR_LEG, pose.bodyDeg - 0.6));
  set("head", "transform", headTransform(pose));
  for (const side of ["near", "far"] as const) {
    set(`${side}-upper`, "transform", at(pose[side].shoulder, pose[side].upperDeg));
    set(`${side}-fore`, "transform", at(pose[side].elbow, pose[side].foreDeg));
  }
  const { shoulder, elbow, wrist } = pose.near;
  set("bones", "points", points(ANKLE, pose.knee, pose.hip, shoulder, elbow, wrist));
  [ANKLE, pose.knee, pose.hip, shoulder, elbow, wrist].forEach((p, i) =>
    set(`joint-${i}`, "transform", `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})`),
  );
  set("angle", "transform", `translate(${(elbow.x - 118).toFixed(2)} ${(elbow.y - 22).toFixed(2)})`);
  const label = svg.querySelector('[data-part="angle-text"]');
  if (label) label.textContent = `${Math.round(pose.elbowAngle)}°`;
}

const UPPER_ARM_PATH =
  "M-46 -14 C-46 -42 -22 -55 6 -52 C34 -49 50 -40 74 -38 C104 -40 130 -36 154 -29 C172 -25 186 -25 196 -22 C206 -8 204 12 194 24 C176 29 156 34 132 38 C104 43 80 43 56 45 C34 53 8 57 -14 50 C-36 42 -46 18 -46 -14Z";
const FOREARM_PATH =
  "M-14 -22 C8 -32 40 -37 68 -31 C100 -24 132 -19 178 -16 C184 -8 184 8 178 17 C142 19 112 24 82 29 C48 35 14 34 -8 26 C-24 16 -26 -10 -14 -22Z";

function Forearm({ id, arm }: { id: string; arm: ArmPose }) {
  return (
    <g data-part={`${id}-fore`} transform={at(arm.elbow, arm.foreDeg)}>
      <path d={FOREARM_PATH} fill="url(#ath-arm)" />
      <g clipPath="url(#ath-clip-fore)">
        <Soft x={70} y={-30} rx={95} ry={20} deg={5} tone="dark" opacity={0.5} />
        <Soft x={66} y={8} rx={72} ry={13} deg={-4} tone="light" opacity={0.55} />
        <Soft x={2} y={18} rx={26} ry={14} tone="dark" opacity={0.35} />
        <path d="M22 -16 C58 -18 96 -10 140 -5 M60 18 C90 14 120 10 150 8" {...LINE} strokeOpacity={0.2} />
      </g>
    </g>
  );
}

function UpperArm({ id, arm }: { id: string; arm: ArmPose }) {
  return (
    <g data-part={`${id}-upper`} transform={at(arm.shoulder, arm.upperDeg)}>
      <path d={UPPER_ARM_PATH} fill="url(#ath-arm)" />
      <g clipPath="url(#ath-clip-upper)">
        <Soft x={120} y={-34} rx={90} ry={22} tone="dark" opacity={0.55} />
        <Soft x={126} y={22} rx={64} ry={15} deg={-4} tone="light" opacity={0.5} />
        <Soft x={104} y={2} rx={62} ry={8} deg={-2} tone="dark" opacity={0.4} />
        {/* Deltoid: shadow where it tucks into the arm, then the highlighted muscle */}
        <Soft x={84} y={4} rx={30} ry={40} tone="dark" opacity={0.3} />
        <Soft x={16} y={2} rx={72} ry={58} tone="muscle" opacity={0.9} />
        <Soft x={-8} y={20} rx={36} ry={20} deg={-30} tone="light" opacity={0.65} />
        <path d="M-12 -38 C22 -34 52 -20 78 0 C54 22 24 34 -8 40" {...LINE} strokeOpacity={0.28} />
        <path d="M82 1 C112 4 144 3 170 0" {...LINE} strokeOpacity={0.22} />
      </g>
    </g>
  );
}

const FINGERS = {
  far: "M42 10 C54 8 66 10 74 15 L90 25",
  mid: "M40 14 C52 12 62 15 69 20 L80 27",
  near: "M36 19 C45 18 53 20 58 24 L64 28",
  thumb: "M4 20 C12 22 20 24 26 26 L40 28",
};

/** Open hand, palm flat on the mat, fingers pointing ahead. */
function Hand({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[FINGERS.far, FINGERS.mid, FINGERS.near].map((d) => (
        <g key={d} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={d} stroke="var(--ath-skin-shade)" strokeWidth="13.5" />
          <path d={d} stroke="var(--ath-skin)" strokeWidth="11" />
        </g>
      ))}
      <path d="M-18 -14 C-8 -18 10 -17 18 -12 C28 -6 40 2 48 9 C52 16 48 24 38 27 C24 31 4 32 -8 31 C-18 30 -21 20 -20 8Z" fill="url(#ath-hand)" />
      <Soft x={14} y={2} rx={26} ry={10} deg={34} tone="light" opacity={0.6} />
      <path d="M26 4 C32 8 37 12 40 17 M16 8 C22 12 28 16 31 21" {...LINE} strokeOpacity={0.25} />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={FINGERS.thumb} stroke="var(--ath-skin-shade)" strokeWidth="13.5" />
        <path d={FINGERS.thumb} stroke="var(--ath-skin)" strokeWidth="11" />
      </g>
    </g>
  );
}

/** Trainer up on its toes. */
function Shoe() {
  return (
    <g>
      <path d="M180 662 C196 650 214 654 228 664 L238 700 C236 716 230 722 222 728 L184 720Z" fill="var(--ath-sock)" />
      <path d="M180 662 C164 662 152 674 152 692 C154 716 164 738 176 754 C184 766 198 771 214 771 L262 771 C274 770 277 760 270 752 C258 740 244 730 234 714 C228 706 222 698 218 690 C204 688 190 678 180 662Z" fill="url(#ath-shoe)" />
      <path d="M152 686 C145 690 143 700 146 712 C152 734 162 752 176 766 C182 771 190 774 202 774 L264 774 C274 773 277 766 274 762 L214 762 C198 762 188 756 180 746 C166 728 158 708 157 688Z" fill="var(--ath-sole)" />
      <path d="M170 690 C178 712 192 734 210 752 L222 752 C204 732 188 708 182 684Z" fill="var(--color-brand-accent)" opacity=".85" />
      <path d="M214 702 L200 712 M222 714 L208 724 M231 726 L217 736" stroke="var(--ath-sole)" strokeWidth="4" strokeLinecap="round" />
      <path d="M230 757 C236 746 244 741 252 740" {...LINE} />
    </g>
  );
}

/** Head in profile, drawn upright facing +x, centred on the skull. */
function Head() {
  return (
    <g transform="translate(1004 -32) rotate(62)">
      <path d={FACE} fill="url(#ath-face)" />
      <g clipPath="url(#ath-clip-face)">
        <Soft x={6} y={74} rx={62} ry={26} deg={-14} tone="dark" opacity={0.6} />
        <Soft x={-10} y={26} rx={34} ry={44} deg={10} tone="dark" opacity={0.3} />
        <Soft x={-14} y={-52} rx={52} ry={26} deg={-12} tone="light" opacity={0.4} />
        <Soft x={38} y={-8} rx={24} ry={52} deg={-4} tone="light" opacity={0.5} />
        <Soft x={28} y={60} rx={40} ry={24} tone="dark" opacity={0.28} />
      </g>
      <Rim d="M38 -62 C28 -72 18 -77 4 -78 C-26 -82 -58 -62 -66 -26 C-69 -13 -67 -2 -63 10" />
    </g>
  );
}

/** Deliberately featureless: a smooth brow-to-chin curve. */
const FACE =
  "M44 -54 C53 -42 58 -24 59 -6 C61 14 62 34 60 52 C58 68 52 78 42 78 C30 78 20 72 10 66 C-4 58 -14 48 -22 36 L-52 38 C-62 26 -72 0 -66 -26 C-58 -62 -26 -82 4 -78 C22 -76 36 -66 44 -54Z";

const LEG =
  "M-16 -24 C20 -26 50 -34 84 -46 C124 -60 168 -58 208 -44 C232 -38 254 -36 276 -38 C330 -50 392 -66 470 -76 L500 64 C440 70 360 62 312 48 C296 44 284 42 272 42 C244 36 212 32 176 32 C120 34 50 28 -16 25 C-26 12 -26 -12 -16 -24Z";
const TOP =
  "M540 -62 C580 -58 620 -54 660 -58 C710 -66 756 -82 806 -84 C836 -84 862 -78 886 -66 C904 -50 912 -20 908 16 C902 46 884 66 850 78 C812 86 770 80 730 72 C670 60 610 56 540 60Z";
const SHORTS =
  "M352 -62 C400 -74 432 -90 474 -94 C514 -94 544 -80 572 -64 L572 60 C540 66 510 70 480 74 C444 80 400 78 362 72 C346 30 342 -20 352 -62Z";

/** Leg shading, shared by both sides. */
function Leg() {
  return (
    <>
      <path d={LEG} fill="url(#ath-leg)" />
      <g clipPath="url(#ath-clip-leg)">
        <Soft x={130} y={30} rx={140} ry={30} tone="dark" opacity={0.5} />
        <Soft x={130} y={-34} rx={78} ry={18} deg={-2} tone="light" opacity={0.65} />
        <Soft x={176} y={-6} rx={60} ry={9} deg={6} tone="dark" opacity={0.4} />
        <Soft x={276} y={-24} rx={30} ry={16} tone="dark" opacity={0.18} />
        <Soft x={274} y={16} rx={30} ry={18} tone="light" opacity={0.25} />
        <Soft x={300} y={34} rx={50} ry={14} tone="dark" opacity={0.25} />
        <Soft x={370} y={-34} rx={70} ry={18} deg={-8} tone="light" opacity={0.5} />
        <path d="M40 -20 C90 -28 150 -34 206 -30 M258 18 C264 4 280 2 290 12 M300 -18 C326 -14 350 -14 372 -18" {...LINE} strokeOpacity={0.22} />
      </g>
    </>
  );
}

export default function Athlete({ ref, className = "" }: { ref?: Ref<SVGSVGElement>; className?: string }) {
  const { shoulder, elbow, wrist } = REST.near;
  const joints = [ANKLE, REST.knee, REST.hip, shoulder, elbow, wrist];
  return (
    <svg
      ref={ref}
      viewBox="80 90 1180 710"
      className={className}
      role="img"
      aria-label="Illustration of an athlete doing push-ups with the chest and shoulders highlighted and Formo's pose tracking drawn over the body"
    >
      <defs>
        <linearGradient id="ath-leg" x1="0" y1="-64" x2="0" y2="66" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--ath-skin-light)" />
          <stop offset=".35" stopColor="var(--ath-skin)" />
          <stop offset=".72" stopColor="var(--ath-skin-shade)" />
          <stop offset="1" stopColor="var(--ath-skin-dark)" />
        </linearGradient>
        <linearGradient id="ath-neck" x1="0" y1="-74" x2="0" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--ath-skin-light)" />
          <stop offset=".35" stopColor="var(--ath-skin)" />
          <stop offset=".72" stopColor="var(--ath-skin-shade)" />
          <stop offset="1" stopColor="var(--ath-skin-dark)" />
        </linearGradient>
        <linearGradient id="ath-arm" x1="0" y1="-52" x2="0" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--ath-skin-dark)" />
          <stop offset=".3" stopColor="var(--ath-skin-shade)" />
          <stop offset=".62" stopColor="var(--ath-skin)" />
          <stop offset=".85" stopColor="var(--ath-skin-light)" />
          <stop offset="1" stopColor="var(--ath-skin)" />
        </linearGradient>
        <linearGradient id="ath-hand" x1="0" y1="-14" x2="0" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--ath-skin)" />
          <stop offset=".5" stopColor="var(--ath-skin)" />
          <stop offset="1" stopColor="var(--ath-skin-dark)" />
        </linearGradient>
        <linearGradient id="ath-face" x1="-30" y1="-70" x2="40" y2="80" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--ath-skin-light)" />
          <stop offset=".5" stopColor="var(--ath-skin)" />
          <stop offset="1" stopColor="var(--ath-skin-shade)" />
        </linearGradient>
        <linearGradient id="ath-top" x1="0" y1="-84" x2="0" y2="84" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--ath-top-light)" />
          <stop offset=".4" stopColor="var(--ath-top)" />
          <stop offset="1" stopColor="var(--ath-top-dark)" />
        </linearGradient>
        <linearGradient id="ath-shorts" x1="0" y1="-94" x2="0" y2="78" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--art-shorts-light)" />
          <stop offset=".4" stopColor="var(--art-shorts)" />
          <stop offset="1" stopColor="var(--art-shorts-dark)" />
        </linearGradient>
        <linearGradient id="ath-shoe" x1="150" y1="670" x2="265" y2="770" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--ath-shoe-light)" />
          <stop offset="1" stopColor="var(--ath-shoe)" />
        </linearGradient>
        <radialGradient id="ath-soft-dark">
          <stop offset="0" stopColor="var(--ath-skin-dark)" />
          <stop offset=".5" stopColor="var(--ath-skin-dark)" stopOpacity=".5" />
          <stop offset="1" stopColor="var(--ath-skin-dark)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="ath-soft-light">
          <stop offset="0" stopColor="var(--ath-skin-glow)" />
          <stop offset=".5" stopColor="var(--ath-skin-glow)" stopOpacity=".4" />
          <stop offset="1" stopColor="var(--ath-skin-glow)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="ath-soft-muscle">
          <stop offset="0" stopColor="var(--art-muscle)" />
          <stop offset=".5" stopColor="var(--art-muscle)" stopOpacity=".8" />
          <stop offset="1" stopColor="var(--art-muscle)" stopOpacity="0" />
        </radialGradient>
        <clipPath id="ath-clip-upper"><path d={UPPER_ARM_PATH} /></clipPath>
        <clipPath id="ath-clip-fore"><path d={FOREARM_PATH} /></clipPath>
        <clipPath id="ath-clip-face"><path d={FACE} /></clipPath>
        <clipPath id="ath-clip-leg"><path d={LEG} /></clipPath>
        <clipPath id="ath-clip-top"><path d={TOP} /></clipPath>
        <clipPath id="ath-clip-shorts"><path d={SHORTS} /></clipPath>
      </defs>

      {/* Mat, with contact shadows */}
      <path d="M150 742 L1190 728 L1255 776 L84 782Z" fill="var(--art-mat)" />
      <path d="M84 782 L1255 776 V786 L84 792Z" fill="var(--art-mat-edge)" />
      <ellipse cx="640" cy="766" rx="440" ry="10" fill="black" opacity=".28" />
      <ellipse cx="220" cy="772" rx="90" ry="8" fill="black" opacity=".4" />
      <ellipse cx="1030" cy="766" rx="80" ry="8" fill="black" opacity=".4" />

      {/* Far side, darkened */}
      <g style={{ filter: "brightness(.5)" }}>
        <g transform={`translate(${FAR_LEG.x - ANKLE.x} ${FAR_LEG.y - ANKLE.y})`}><Shoe /></g>
        <g data-part="far-leg" transform={at(FAR_LEG, REST.bodyDeg - 0.6)}>
          <g transform="scale(.92)"><Leg /></g>
        </g>
        <Hand {...FAR_HAND} />
        <Forearm id="far" arm={REST.far} />
        <UpperArm id="far" arm={REST.far} />
      </g>

      {/* Ankle → shoulder moves as one straight plank, pivoting at the ankle */}
      <g data-part="body" transform={at(ANKLE, REST.bodyDeg)}>
        <Leg />
        <Rim d="M14 -26 C40 -30 62 -38 84 -46 C124 -60 168 -58 208 -44 C232 -38 254 -36 276 -38 C302 -44 328 -50 352 -55" />

        <g data-part="head" transform={headTransform(REST)}>
          {/* Neck */}
          <path d="M850 -76 C880 -70 914 -62 946 -66 L990 -30 L978 4 C950 14 926 26 900 50 L850 40Z" fill="url(#ath-neck)" />
          <path d="M884 18 C912 10 934 -8 952 -34" {...LINE} strokeOpacity={0.35} />
          <Soft x={946} y={10} rx={48} ry={30} deg={-20} tone="dark" opacity={0.7} />
          <Head />
        </g>

        {/* Fitted training top */}
        <path d={TOP} fill="url(#ath-top)" />
        <g clipPath="url(#ath-clip-top)">
          <Soft x={760} y={-62} rx={130} ry={24} deg={-5} tone="light" opacity={0.2} />
          <path d="M600 -30 C670 -22 740 -34 800 -58 M690 60 C700 30 730 6 776 -4 M566 24 C596 34 640 34 676 48 M556 2 C580 8 604 10 628 8 M572 -44 C592 -36 616 -34 640 -36" fill="none" stroke="var(--ath-top-dark)" strokeOpacity=".4" strokeWidth="3" strokeLinecap="round" />
          <path d="M606 -24 C672 -15 744 -27 806 -50 M572 30 C600 41 640 41 670 54" fill="none" stroke="white" strokeOpacity=".05" strokeWidth="4" strokeLinecap="round" />
          {/* Chest, highlighted through the fabric */}
          <Soft x={822} y={44} rx={112} ry={54} deg={-8} tone="muscle" opacity={0.95} />
          <path d="M734 70 C758 48 800 34 850 34 M760 76 C796 58 830 52 872 48" fill="none" stroke="var(--art-muscle-line)" strokeOpacity=".35" strokeWidth="3" strokeLinecap="round" />
        </g>
        <Rim d="M576 -59 C606 -55 634 -55 660 -58 C710 -66 756 -82 806 -84 C836 -84 862 -78 886 -67" />

        {/* Shorts */}
        <path d={SHORTS} fill="url(#ath-shorts)" />
        <g clipPath="url(#ath-clip-shorts)">
          <path d="M340 24 C410 10 470 6 580 4 L580 14 C470 16 410 20 342 36Z" fill="var(--color-brand-accent)" opacity=".75" />
          <path d="M366 -54 C362 -14 366 30 376 70 M420 -70 C426 -40 448 -20 476 -12 M548 56 C520 44 496 26 486 4 M402 72 C410 50 424 36 444 28" fill="none" stroke="black" strokeOpacity=".28" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M430 -74 C438 -48 458 -32 486 -24 M512 -84 C520 -66 534 -54 552 -50" fill="none" stroke="white" strokeOpacity=".09" strokeWidth="5" strokeLinecap="round" />
          <path d="M556 -80 L580 -70 L580 70 L558 70Z" fill="var(--art-shorts-band)" />
        </g>
        <Rim d="M356 -63 C400 -74 432 -90 474 -94 C514 -94 544 -80 570 -65" />
      </g>
      <Shoe />

      <Hand {...NEAR_HAND} />
      <Forearm id="near" arm={REST.near} />
      <UpperArm id="near" arm={REST.near} />

      {/* Pose tracking, styled like the live camera overlay */}
      <g aria-hidden="true">
        <polyline data-part="bones" points={points(...joints)} fill="none" stroke="var(--color-brand-accent)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" opacity=".9" />
        {joints.map((p, i) => (
          <g key={i} data-part={`joint-${i}`} transform={`translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})`}>
            <circle r="15" fill="var(--color-brand-accent)" opacity=".3" />
            <circle r="7" fill="white" stroke="var(--color-brand-accent)" strokeWidth="3" />
          </g>
        ))}
        <g data-part="angle" transform={`translate(${(elbow.x - 118).toFixed(2)} ${(elbow.y - 22).toFixed(2)})`}>
          <rect width="86" height="44" rx="22" fill="var(--color-brand-ink)" fillOpacity=".85" stroke="var(--color-brand-accent)" strokeWidth="2" />
          <text data-part="angle-text" x="45" y="30" textAnchor="middle" fontSize="23" fontWeight="600" fill="white">
            {Math.round(REST.elbowAngle)}°
          </text>
        </g>
      </g>
    </svg>
  );
}
