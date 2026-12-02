import type { Ref } from "react";
import { ANKLE, FAR_HAND, NEAR_HAND, pushupPose, type ArmPose, type PushupPose } from "@/lib/landing/pushupPose";

/** Resting (arms straight) pose: what the server renders and what reduced motion shows. */
const REST = pushupPose(0);

/** Muscle shadow and highlight strokes. */
const SHADE = { fill: "none", stroke: "#2b3140", strokeOpacity: 0.28, strokeWidth: 5, strokeLinecap: "round" } as const;
const LIGHT = { fill: "none", stroke: "#ffffff", strokeOpacity: 0.4, strokeWidth: 7, strokeLinecap: "round" } as const;

/** Cool light along the upper edges: a wide soft stroke under a thin bright one (cheaper than a blur per frame). */
function Rim({ d }: { d: string }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke="#6d6bff" strokeOpacity=".22" strokeWidth="22" />
      <path d={d} stroke="#8b8aff" strokeOpacity=".45" strokeWidth="11" />
      <path d={d} stroke="#dfe3ff" strokeWidth="4" />
    </g>
  );
}

const at = (p: { x: number; y: number }, deg: number) =>
  `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${deg.toFixed(3)})`;
const points = (...ps: { x: number; y: number }[]) =>
  ps.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

/** Head tilts back slightly on the way down so the gaze stays ahead. */
const headTransform = (pose: PushupPose) => `rotate(${(-(pose.bodyDeg - REST.bodyDeg) * 0.8).toFixed(2)} 885 -18)`;

/** Writes a pose straight to the SVG, so a frame doesn't cost a React render. */
export function applyPose(svg: SVGSVGElement, pose: PushupPose) {
  const set = (part: string, name: string, value: string) =>
    svg.querySelector(`[data-part="${part}"]`)?.setAttribute(name, value);
  set("body", "transform", at(ANKLE, pose.bodyDeg));
  set("far-leg", "transform", at({ x: ANKLE.x + 78, y: ANKLE.y - 12 }, pose.bodyDeg - 0.6));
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

function Forearm({ id, arm }: { id: string; arm: ArmPose }) {
  return (
    <g data-part={`${id}-fore`} transform={at(arm.elbow, arm.foreDeg)}>
      <path d="M-24 -24 C5 -42 50 -44 85 -32 C120 -22 150 -18 182 -18 L182 18 C145 20 110 28 75 34 C35 40 0 36 -20 22 C-32 8 -32 -12 -24 -24Z" fill="url(#ath-arm)" />
      <path d="M8 -20 C50 -30 95 -20 150 -8" {...SHADE} />
      <path d="M5 20 C45 29 90 22 140 12" {...LIGHT} />
    </g>
  );
}

function UpperArm({ id, arm }: { id: string; arm: ArmPose }) {
  return (
    <g data-part={`${id}-upper`} transform={at(arm.shoulder, arm.upperDeg)}>
      <path d="M-52 -22 C-50 -54 -14 -64 22 -55 C62 -48 88 -44 120 -42 C152 -38 180 -30 200 -20 C206 -6 204 12 196 22 C165 34 140 40 108 42 C75 46 50 46 20 50 C-20 56 -54 34 -52 -22Z" fill="url(#ath-arm)" />
      {/* deltoid, triceps and biceps separation */}
      <path d="M-20 44 C20 38 55 22 78 -2 C56 -26 24 -44 -14 -50" {...SHADE} />
      <path d="M78 -2 C110 4 145 4 182 -2" {...SHADE} />
      <path d="M-48 -16 C-46 -48 -14 -59 20 -51 C48 -45 70 -26 78 -2 C56 24 18 42 -16 45 C-42 40 -50 12 -48 -16Z" fill="url(#ath-muscle)" />
      <path d="M-30 -26 C0 -36 30 -24 62 -2 M-34 2 C-4 -8 26 -4 58 0 M-26 28 C0 24 28 14 58 4" fill="none" stroke="#7c2d12" strokeOpacity=".35" strokeWidth="3" strokeLinecap="round" />
      <path d="M-34 22 C-10 36 22 34 46 20" {...LIGHT} />
      <path d="M92 26 C120 28 142 24 164 16" {...LIGHT} />
    </g>
  );
}

/** Fist planted on the mat. */
function Fist({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-30 -26 C-18 -38 20 -38 31 -24 L34 16 C26 30 -24 30 -33 16Z" fill="url(#ath-arm)" />
      <path d="M-16 -4 V22 M0 -4 V24 M16 -4 V22" {...SHADE} />
      <path d="M-30 -8 C-12 -16 10 -15 22 -6" {...LIGHT} />
    </g>
  );
}

function Foot() {
  return (
    <g>
      <path d="M176 640 L238 652 C236 678 240 704 254 724 C268 740 286 746 288 760 C288 768 280 772 270 772 L236 772 C206 766 164 738 148 704 C142 680 158 652 176 640Z" fill="url(#ath-foot)" />
      <path d="M172 676 C182 706 204 734 238 752 M256 748 L262 770 M270 750 L276 770" {...SHADE} />
    </g>
  );
}

const LEG =
  "M-14 -24 C30 -30 75 -50 130 -64 C185 -72 235 -50 285 -42 C340 -50 400 -70 470 -82 L500 60 C430 72 350 62 285 42 C230 38 180 42 125 32 C80 26 30 26 -14 26 C-30 14 -30 -12 -14 -24Z";

export default function Athlete({ ref, className = "" }: { ref?: Ref<SVGSVGElement>; className?: string }) {
  const { shoulder, elbow, wrist } = REST.near;
  const joints = [ANKLE, REST.knee, REST.hip, shoulder, elbow, wrist];
  return (
    <svg
      ref={ref}
      viewBox="80 90 1180 710"
      className={className}
      role="img"
      aria-label="Illustration of an athlete doing push-ups with the chest and shoulders highlighted and FitVision's pose tracking drawn over the body"
    >
      <defs>
        <linearGradient id="ath-skin" x1="0" y1="-90" x2="0" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#f4f7fb" />
          <stop offset=".35" stopColor="#c6ccd6" />
          <stop offset=".75" stopColor="#8b93a1" />
          <stop offset="1" stopColor="#565e6c" />
        </linearGradient>
        <linearGradient id="ath-arm" x1="0" y1="-55" x2="0" y2="55" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#78808e" />
          <stop offset=".45" stopColor="#b6bdc8" />
          <stop offset="1" stopColor="#eef2f7" />
        </linearGradient>
        <linearGradient id="ath-leg" x1="0" y1="-75" x2="0" y2="65" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#f4f7fb" />
          <stop offset=".35" stopColor="#c6ccd6" />
          <stop offset=".75" stopColor="#8b93a1" />
          <stop offset="1" stopColor="#565e6c" />
        </linearGradient>
        <linearGradient id="ath-shorts" x1="0" y1="-100" x2="0" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#4b5160" />
          <stop offset=".35" stopColor="#23262f" />
          <stop offset="1" stopColor="#101218" />
        </linearGradient>
        <linearGradient id="ath-foot" x1="150" y1="650" x2="290" y2="770" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#f4f7fb" />
          <stop offset=".35" stopColor="#c6ccd6" />
          <stop offset=".75" stopColor="#8b93a1" />
          <stop offset="1" stopColor="#565e6c" />
        </linearGradient>
        <linearGradient id="ath-muscle" x1="0" y1="-60" x2="0" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ff9a5c" />
          <stop offset=".5" stopColor="#f26522" />
          <stop offset="1" stopColor="#b93d0b" />
        </linearGradient>
      </defs>

      {/* Mat, with contact shadows */}
      <path d="M150 742 L1190 728 L1255 776 L84 782Z" fill="#3a3e49" />
      <path d="M84 782 L1255 776 V786 L84 792Z" fill="#191c24" />
      <ellipse cx="640" cy="766" rx="440" ry="10" fill="#000" opacity=".28" />
      <ellipse cx="220" cy="772" rx="90" ry="8" fill="#000" opacity=".4" />
      <ellipse cx="1030" cy="766" rx="80" ry="8" fill="#000" opacity=".4" />

      {/* Far side, darkened */}
      <g style={{ filter: "brightness(.58)" }}>
        <g transform="translate(78 -12)"><Foot /></g>
        <g data-part="far-leg" transform={at({ x: ANKLE.x + 78, y: ANKLE.y - 12 }, REST.bodyDeg - 0.6)}>
          <path d={LEG} transform="scale(.7 .9)" fill="url(#ath-leg)" />
        </g>
        
        <UpperArm id="far" arm={REST.far} />
        <Forearm id="far" arm={REST.far} />
        <Fist {...FAR_HAND} />
      </g>

      <Foot />
      {/* Ankle → shoulder moves as one straight plank, pivoting at the ankle */}
      <g data-part="body" transform={at(ANKLE, REST.bodyDeg)}>
        <path d={LEG} fill="url(#ath-leg)" />
        <path d="M60 -38 C120 -58 180 -62 250 -40" {...LIGHT} />
        <path d="M262 -22 C280 -8 282 14 270 30" {...SHADE} />
        <Rim d="M-8 -26 C30 -32 75 -52 130 -66 C185 -74 235 -52 285 -44 C305 -47 322 -54 338 -62" />

        <g data-part="head" transform={headTransform(REST)}>
          <path d="M850 -70 C885 -66 910 -58 945 -50 L950 30 C915 24 885 34 850 50Z" fill="url(#ath-skin)" />
          <path d="M862 10 C892 4 915 -8 940 -30" {...SHADE} />
          <path d="M928 -44 C944 -84 996 -100 1034 -76 C1066 -54 1070 -8 1052 30 C1038 62 1000 82 968 76 C940 68 926 34 922 4 C920 -14 922 -30 928 -44Z" fill="url(#ath-skin)" />
          <path d="M956 62 C940 44 932 20 932 -4" {...SHADE} />
          <Rim d="M900 -60 C920 -56 930 -58 940 -66 C966 -92 1008 -96 1036 -76 C1050 -66 1058 -52 1062 -36" />
        </g>

        {/* Torso */}
        <path d="M535 -74 C580 -70 610 -62 645 -60 C690 -64 720 -82 765 -90 C810 -98 850 -88 895 -64 C918 -40 916 10 898 34 C882 62 840 86 790 88 C745 88 710 70 660 60 C610 54 575 58 535 62Z" fill="url(#ath-skin)" />
        <path d="M640 -44 C690 -40 740 -20 790 -34 C824 -44 850 -58 872 -56" {...SHADE} />
        <path d="M700 -24 C730 10 770 22 812 10" {...SHADE} />
        <path d="M730 72 C745 44 780 34 820 42 C850 46 872 38 886 24" {...SHADE} />
        <path d="M618 12 C640 16 655 30 660 50 M655 6 C680 12 696 30 702 56 M692 2 C716 10 732 28 738 50" {...SHADE} />
        <path d="M590 -50 C620 -44 650 -46 690 -54" {...SHADE} />
        <path d="M720 -76 C760 -90 815 -88 860 -70" {...LIGHT} />

        <path d="M726 70 C738 40 782 26 824 32 C856 36 884 28 900 12 C908 40 884 66 852 78 C810 92 758 88 726 70Z" fill="url(#ath-muscle)" />
        <path d="M748 70 C790 66 840 58 886 34 M760 54 C800 46 850 46 892 26" fill="none" stroke="#7c2d12" strokeOpacity=".35" strokeWidth="3" strokeLinecap="round" />
        <Rim d="M594 -67 C615 -63 630 -61 645 -62 C690 -66 720 -84 765 -92 C810 -100 850 -90 893 -66" />

        {/* Shorts */}
        <path d="M332 -60 C390 -84 450 -108 510 -98 C540 -92 566 -80 588 -72 L586 62 C560 66 530 68 505 70 C470 84 420 98 372 98 C352 56 334 -4 332 -60Z" fill="url(#ath-shorts)" />
        <path d="M568 -80 L590 -72 L588 62 L566 66Z" fill="#0b0d12" />
        <path d="M360 -50 C380 -6 390 40 400 86 M430 -70 C440 -30 470 0 500 14 M540 -40 C500 -20 480 10 470 60 M460 -92 C480 -70 500 -60 530 -56" stroke="#fff" strokeOpacity=".08" strokeWidth="6" fill="none" strokeLinecap="round" />
      </g>

      
      <UpperArm id="near" arm={REST.near} />
      <Forearm id="near" arm={REST.near} />
      <Fist {...NEAR_HAND} />

      {/* Pose tracking, styled like the live camera overlay */}
      <g aria-hidden="true">
        <polyline data-part="bones" points={points(...joints)} fill="none" stroke="#4ade80" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" opacity=".9" />
        {joints.map((p, i) => (
          <g key={i} data-part={`joint-${i}`} transform={`translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})`}>
            <circle r="15" fill="#22c55e" opacity=".3" />
            <circle r="7" fill="#fff" stroke="#22c55e" strokeWidth="3" />
          </g>
        ))}
        <g data-part="angle" transform={`translate(${(elbow.x - 118).toFixed(2)} ${(elbow.y - 22).toFixed(2)})`}>
          <rect width="86" height="44" rx="22" fill="#052e16" fillOpacity=".85" stroke="#4ade80" strokeWidth="2" />
          <text data-part="angle-text" x="45" y="30" textAnchor="middle" fontSize="23" fontWeight="600" fill="#fff">
            {Math.round(REST.elbowAngle)}°
          </text>
        </g>
      </g>
    </svg>
  );
}
