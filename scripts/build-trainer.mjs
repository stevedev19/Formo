/**
 * Generates the trainer: public/models/trainer.glb (rigged mannequin, clips "pushup", "squat" and
 * "curl") and the matching stills in public/images. Run: node scripts/build-trainer.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { CylinderGeometry, Matrix4, Quaternion, Vector3 } from "three";
import { edgeTable, triTable } from "three/examples/jsm/objects/MarchingCubes.js";

const sharp = createRequire(import.meta.url)("sharp");
const PUBLIC = new URL("../public/", import.meta.url);
const V = (x, y, z) => new Vector3(x, y, z);

// ---- Skeleton. Bind pose: standing, facing +z, arms lowered 40° from horizontal. Metres.
const ARM = V(Math.cos(0.7), -Math.sin(0.7), 0);
const UPPER = 0.29, FORE = 0.26, THIGH = 0.42, SHIN = 0.41;
const bones = [];
const add = (name, parent, at, tip, radius) => bones.push({ name, parent, at, tip, radius });
add("Hips", null, V(0, 0.95, 0), V(0, 1.05, 0), 0.13);
add("Spine", "Hips", V(0, 1.06, 0), V(0, 1.2, 0), 0.12);
add("Chest", "Spine", V(0, 1.22, 0), V(0, 1.42, 0), 0.13);
add("Neck", "Chest", V(0, 1.46, 0), V(0, 1.54, 0.01), 0.055);
add("Head", "Neck", V(0, 1.55, 0.01), V(0, 1.68, 0.02), 0.1);
for (const [side, s] of [["Left", 1], ["Right", -1]]) {
  const flip = (v) => V(v.x * s, v.y, v.z);
  const shoulder = V(0.19 * s, 1.42, 0);
  const elbow = shoulder.clone().addScaledVector(flip(ARM), UPPER);
  const wrist = elbow.clone().addScaledVector(flip(ARM), FORE);
  add(`${side}UpperArm`, "Chest", shoulder, elbow, 0.05);
  add(`${side}ForeArm`, `${side}UpperArm`, elbow, wrist, 0.04);
  const hand = (d) => wrist.clone().addScaledVector(flip(ARM), d);
  add(`${side}Hand`, `${side}ForeArm`, wrist, hand(0.085), 0.03);
  add(`${side}Fingers`, `${side}Hand`, hand(0.085), hand(0.125), 0.012);
  add(`${side}Fingertips`, `${side}Fingers`, hand(0.125), hand(0.17), 0.012);
  const hip = V(0.1 * s, 0.92, 0), knee = V(0.1 * s, 0.92 - THIGH, 0), ankle = V(0.1 * s, 0.92 - THIGH - SHIN, 0);
  add(`${side}Thigh`, "Hips", hip, knee, 0.08);
  add(`${side}Shin`, `${side}Thigh`, knee, ankle, 0.05);
  add(`${side}Foot`, `${side}Shin`, ankle, V(0.1 * s, 0.03, 0.17), 0.04);
}
const B = Object.fromEntries(bones.map((b, i) => [b.name, Object.assign(b, { i })]));

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---- Body surface as a signed distance field (modelled for x >= 0, mirrored).
const capsule = (p, a, b, ra, rb) => {
  const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z;
  const t = Math.min(1, Math.max(0, ((p.x - a.x) * abx + (p.y - a.y) * aby + (p.z - a.z) * abz) / (abx * abx + aby * aby + abz * abz)));
  return Math.hypot(p.x - a.x - abx * t, p.y - a.y - aby * t, p.z - a.z - abz * t) - (ra + (rb - ra) * t);
};
const ellipsoid = (p, c, r) => {
  const x = (p.x - c.x) / r.x, y = (p.y - c.y) / r.y, z = (p.z - c.z) / r.z;
  const k0 = Math.hypot(x, y, z), k1 = Math.hypot(x / r.x, y / r.y, z / r.z);
  return k1 === 0 ? -Math.min(r.x, r.y, r.z) : (k0 * (k0 - 1)) / k1;
};
const join = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - (h * h * k) / 4;
};
const { at: SH, tip: EL } = B.LeftUpperArm;
const WR = B.LeftForeArm.tip, HIP = B.LeftThigh.at, KN = B.LeftThigh.tip, AN = B.LeftShin.tip;
const FINGERTIP = B.LeftFingertips.tip;
const along = (a, b, t, off = V(0, 0, 0)) => a.clone().lerp(b, t).add(off);
const fingers = [-0.026, -0.009, 0.009, 0.026];
const parts = [
  // torso
  (p) => ellipsoid(p, V(0, 1.27, -0.005), V(0.168, 0.2, 0.112)), (p) => ellipsoid(p, V(0, 1.08, 0), V(0.132, 0.16, 0.092)),
  (p) => ellipsoid(p, V(0, 0.95, -0.005), V(0.158, 0.12, 0.108)), (p) => ellipsoid(p, V(0.075, 0.91, -0.06), V(0.085, 0.09, 0.075)),
  (p) => ellipsoid(p, V(0.11, 1.28, -0.06), V(0.07, 0.15, 0.055)),
  (p) => capsule(p, V(0, 1.47, -0.02), V(0.16, 1.42, -0.01), 0.062, 0.05),
  // neck, head
  (p) => capsule(p, V(0, 1.42, -0.01), V(0, 1.57, 0.01), 0.062, 0.054),
  // arm
  (p) => ellipsoid(p, along(SH, EL, 0.08, V(0, 0.005, 0)), V(0.075, 0.08, 0.074)), (p) => capsule(p, SH, EL, 0.055, 0.041),
  (p) => capsule(p, along(SH, EL, 0.4, V(0, 0, 0.018)), along(SH, EL, 0.75, V(0, 0, 0.014)), 0.042, 0.034),
  (p) => capsule(p, along(SH, EL, 0.35, V(0, 0, -0.02)), along(SH, EL, 0.7, V(0, 0, -0.014)), 0.042, 0.034),
  (p) => capsule(p, EL, along(EL, WR, 0.35), 0.04, 0.046), (p) => capsule(p, along(EL, WR, 0.35), WR, 0.046, 0.027),
  // leg
  (p) => capsule(p, HIP, KN, 0.092, 0.056), (p) => ellipsoid(p, along(HIP, KN, 0.45, V(0.008, 0, 0.022)), V(0.078, 0.2, 0.072)),
  (p) => ellipsoid(p, along(HIP, KN, 0.5, V(0, 0, -0.022)), V(0.066, 0.18, 0.06)),
  (p) => capsule(p, KN, AN, 0.052, 0.034), (p) => ellipsoid(p, along(KN, AN, 0.3, V(0, 0, -0.024)), V(0.055, 0.13, 0.052)),
  // foot
  (p) => capsule(p, along(AN, AN, 0, V(0, -0.045, -0.03)), V(0.105, 0.032, 0.1), 0.04, 0.036), (p) => capsule(p, V(0.092, 0.026, 0.09), V(0.112, 0.024, 0.165), 0.028, 0.022),
  (p) => capsule(p, AN, V(0.1, 0.04, 0.06), 0.036, 0.034),
];
const detail = [
  // pecs and abs: blended less, so they keep their outline
  (p) => ellipsoid(p, V(0.083, 1.335, 0.072), V(0.092, 0.07, 0.054)),
  ...[1.2, 1.135, 1.07].map((y) => (p) => ellipsoid(p, V(0.038, y, 0.078), V(0.036, 0.033, 0.026))),
];
const PALM = along(WR, FINGERTIP, 0.3);
const hand = [
  (p) => capsule(p, WR, PALM, 0.027, 0.028), (p) => capsule(p, along(PALM, PALM, 0, V(0, 0, -0.016)), along(PALM, PALM, 0, V(0, 0, 0.016)), 0.024, 0.024),
  ...fingers.map((z, i) => (p) => capsule(p, along(WR, FINGERTIP, 0.4, V(0, 0, z * 0.9)), along(WR, FINGERTIP, i === 0 || i === 3 ? 0.88 : 0.98, V(0, 0, z * 1.25)), 0.012, 0.009)),
  (p) => capsule(p, along(WR, PALM, 0.5, V(0, 0, 0.022)), along(WR, FINGERTIP, 0.52, V(0, 0, 0.062)), 0.014, 0.011),
];
const SHORT_TOP = 1.0, SHORT_LEG = 0.7;
/** 0 on skin to 1 on the shorts, with a soft hem. */
const cloth = (p) => (p.x < 0.3 ? smooth(SHORT_TOP + 0.008, SHORT_TOP - 0.008, p.y) * smooth(SHORT_LEG - 0.008, SHORT_LEG + 0.008, p.y) : 0);
function body(x, y, z) {
  const p = { x: Math.abs(x), y, z };
  let d = 1;
  for (const f of parts) d = join(d, f(p), 0.035);
  for (const f of detail) d = join(d, f(p), 0.016);
  for (const f of hand) d = join(d, f(p), 0.01);
  const head = join(ellipsoid(p, V(0, 1.665, 0.01), V(0.083, 0.11, 0.1)), capsule(p, V(0, 1.6, 0.04), V(0, 1.6, 0.045), 0.055, 0.055), 0.05);
  d = join(d, head, 0.03);
  d = join(d, ellipsoid(p, V(0.085, 1.645, 0.0), V(0.007, 0.026, 0.016)), 0.012);
  const c = cloth(p);
  if (c) d -= c * (0.009 + 0.01 * Math.max(0, (0.82 - y) / 0.12));
  return d;
}

// ---- Marching cubes
const STEP = 0.0128;
const min = V(-0.74, -0.02, -0.2), nx = Math.ceil(1.48 / STEP), ny = Math.ceil(1.84 / STEP), nz = Math.ceil(0.46 / STEP);
const field = new Float32Array((nx + 1) * (ny + 1) * (nz + 1));
const at = (i, j, k) => i + (nx + 1) * (j + (ny + 1) * k);
const gx = (i) => min.x + i * STEP, gy = (j) => min.y + j * STEP, gz = (k) => min.z + k * STEP;
for (let k = 0; k <= nz; k++) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) field[at(i, j, k)] = body(gx(i), gy(j), gz(k));
const CORNER = [[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
const EDGE = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
const positions = [], index = [], seen = new Map();
for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
  const c = CORNER.map(([a, b, d]) => at(i + a, j + b, k + d));
  let code = 0;
  // Three's tables number corners 2,3 and 6,7 in this same ring order.
  c.forEach((n, q) => { if (field[n] < 0) code |= 1 << q; });
  if (!edgeTable[code]) continue;
  const vert = (e) => {
    const [a, b] = EDGE[e], key = c[a] < c[b] ? c[a] * 1e7 + c[b] : c[b] * 1e7 + c[a];
    if (!seen.has(key)) {
      const t = field[c[a]] / (field[c[a]] - field[c[b]]), A = CORNER[a], D = CORNER[b];
      seen.set(key, positions.length);
      positions.push(V(gx(i + A[0] + (D[0] - A[0]) * t), gy(j + A[1] + (D[1] - A[1]) * t), gz(k + A[2] + (D[2] - A[2]) * t)));
    }
    return seen.get(key);
  };
  for (let q = code * 16; triTable[q] !== -1; q += 3) index.push(vert(triTable[q]), vert(triTable[q + 1]), vert(triTable[q + 2]));
}
const normals = positions.map((p) => {
  const e = 0.004;
  return V(body(p.x + e, p.y, p.z) - body(p.x - e, p.y, p.z), body(p.x, p.y + e, p.z) - body(p.x, p.y - e, p.z), body(p.x, p.y, p.z + e) - body(p.x, p.y, p.z - e)).normalize();
});
// Make every triangle face outwards.
for (let t = 0; t < index.length; t += 3) {
  const [a, b, c] = [positions[index[t]], positions[index[t + 1]], positions[index[t + 2]]];
  if (b.clone().sub(a).cross(c.clone().sub(a)).dot(normals[index[t]]) < 0) [index[t + 1], index[t + 2]] = [index[t + 2], index[t + 1]];
}
const n = positions.length;
/** Highlight strength per clip, in the order of MUSCLES: chest, quads, biceps. */
const muscle = positions.map((q) => {
  const p = { x: Math.abs(q.x), y: q.y, z: q.z };
  const chest = smooth(0.03, -0.012, ellipsoid(p, V(0.085, 1.34, 0.09), V(0.1, 0.075, 0.06))) * smooth(0.02, 0.06, q.z);
  const quads = smooth(0.02, -0.015, ellipsoid(p, along(HIP, KN, 0.66, V(0.005, 0, 0.06)), V(0.075, 0.13, 0.06))) * (1 - cloth(p));
  const biceps = smooth(0.018, -0.012, ellipsoid(p, along(SH, EL, 0.58, V(0, 0, 0.045)), V(0.07, 0.085, 0.045)));
  return [chest, quads, biceps];
});
const SKIN = [0.86, 0.865, 0.88], SHORTS = [0.03, 0.033, 0.042];
const color = positions.map((q) => SKIN.map((v, i) => v + (SHORTS[i] - v) * cloth({ x: Math.abs(q.x), y: q.y, z: q.z })));
const skin = positions.map((p) => {
  const d = bones.map((b) => capsule(p, b.at, b.tip, b.radius, b.radius) );
  bones.forEach((b, i) => {
    // Arms and legs never pull on the far side of the body.
    if ((b.name.startsWith("Left") && p.x < -0.01) || (b.name.startsWith("Right") && p.x > 0.01)) d[i] += 0.2;
    // The trunk doesn't follow a lowered hand.
    if (/Hand|Finger|ForeArm/.test(b.name) && Math.abs(p.x) < 0.3) d[i] += 0.2;
  });
  const near = Math.min(...d);
  const top = d.map((v, i) => [i, Math.exp(-(v - near) / 0.022)]).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const sum = top.reduce((s, t) => s + t[1], 0);
  const w = top.map((t) => Math.round((t[1] / sum) * 255));
  w[0] += 255 - w.reduce((s, v) => s + v, 0);
  return { j: top.map((t) => t[0]), w };
});

// ---- Poses: a target world rotation per bone, converted to local rotations.
const frame = (dir, ref) => {
  const x = dir.clone().normalize(), y = ref.clone().addScaledVector(x, -ref.dot(x)).normalize();
  return new Matrix4().makeBasis(x, y, x.clone().cross(y));
};
const turn = (d0, r0, d1, r1) => new Quaternion().setFromRotationMatrix(frame(d1, r1).multiply(frame(d0, r0).transpose()));
const side = (name) => (name.startsWith("Right") ? -1 : 1);
const bindDir = (name) => B[name].tip.clone().sub(B[name].at).normalize();
const BEND = { UpperArm: V(0, 0, -1), ForeArm: V(0, 0, -1), Thigh: V(0, 0, 1), Shin: V(0, 0, 1) };
const part = (name) => name.replace(/Left|Right/, "");
/** Point a limb bone along `dir`, with its elbow or knee towards `pole`. */
const aim = (name, dir, pole) => turn(bindDir(name), BEND[part(name)], dir, pole);
/** Two-bone IK: where the elbow or knee goes. */
const bend = (a, c, l1, l2, pole) => {
  const line = c.clone().sub(a), d = Math.min(line.length(), l1 + l2 - 1e-4);
  line.normalize();
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const up = pole.clone().addScaledVector(line, -pole.dot(line)).normalize();
  return a.clone().addScaledVector(line, x).addScaledVector(up, Math.sqrt(Math.max(0, l1 * l1 - x * x)));
};
/** Turns `{ hips, world }` into local rotations, bone by bone. Unset bones keep their parent's rotation. */
function solve({ hips, trunk, set }) {
  const world = {}, pos = {}, local = {};
  for (const b of bones) {
    const pw = b.parent ? world[b.parent] : new Quaternion();
    pos[b.name] = b.parent ? B[b.name].at.clone().sub(B[b.parent].at).applyQuaternion(pw).add(pos[b.parent]) : hips.clone();
    world[b.name] = trunk[b.name] ?? set(b.name, pos, world) ?? pw.clone();
    local[b.name] = pw.clone().invert().multiply(world[b.name]);
  }
  return { hips, local, world, pos };
}
const limb = (name, pos, upper, lower, l1, l2, target, pole) => {
  const s = name.replace(upper, "").replace(lower, "");
  const a = pos[s + upper], mid = bend(a, target, l1, l2, pole);
  return name.endsWith(upper) ? aim(name, mid.clone().sub(a), pole) : aim(name, target.clone().sub(mid), pole);
};
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const tilt = (a) => new Quaternion().setFromAxisAngle(X, a);
const handTurn = (name, dir, palm) => turn(bindDir(name), V(-Math.sin(0.7) * side(name), -Math.cos(0.7), 0), dir, palm);
const footTurn = (name, dir, up) => turn(Z, Y, dir, up);

/** Head points +x. depth 0 = arms straight, 1 = chest near the floor. */
function pushup(depth) {
  const ankle = V(0, 0.17, 0), reach = 1.34, height = 0.585 - 0.32 * depth;
  const a = Math.asin((height - ankle.y) / reach), u = V(Math.cos(a), Math.sin(a), 0), f = V(Math.sin(a), -Math.cos(a), 0);
  const q = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(Y.clone().copy(u).cross(f), u, f));
  // q maps standing (x, y, z) to (side, towards head, towards floor).
  const hips = ankle.clone().addScaledVector(u, 0.95 - 0.09);
  const handX = ankle.x + reach * Math.cos(Math.asin((0.585 - ankle.y) / reach)) + 0.02;
  return solve({ hips, trunk: { Hips: q, Head: q.clone().multiply(tilt(-0.3)) }, set: (name, pos) => {
    const s = side(name), z = -s; // the left arm lies on -z when the head points +x
    if (/Arm$/.test(name)) return limb(name, pos, "UpperArm", "ForeArm", UPPER, FORE, V(handX, 0.045, 0.255 * z), V(-0.75, 0.1, 0.65 * z));
    if (/Hand$/.test(name)) return handTurn(name, V(1, -0.06, 0.12 * z), V(0, -1, 0));
    if (/Foot$/.test(name)) return footTurn(name, V(0.3, -0.95, 0), V(0.95, 0.3, 0));
    return null;
  } });
}
function squat(depth) {
  const hips = V(0, 0.94 - 0.43 * depth, -0.26 * depth), lean = 0.1 + 0.6 * depth;
  return solve({ hips, trunk: { Hips: tilt(lean), Chest: tilt(lean * 0.9), Head: tilt(lean * 0.25), Neck: tilt(lean * 0.5) }, set: (name, pos) => {
    const s = side(name), foot = V(0.15 * s, 0.09, 0.02);
    if (/Thigh$|Shin$/.test(name)) return limb(name, pos, "Thigh", "Shin", THIGH, SHIN, foot, V(0.35 * s, 0, 1));
    if (/Foot$/.test(name)) return footTurn(name, V(0.25 * s, 0, 1), Y);
    if (/Arm$/.test(name)) return limb(name, pos, "UpperArm", "ForeArm", UPPER, FORE, pos[`${s > 0 ? "Left" : "Right"}UpperArm`].clone().add(V(-0.06 * s, -0.36 + 0.36 * depth, 0.2 + 0.3 * depth)), V(0.6 * s, -0.5, -0.5));
    if (/Hand$/.test(name)) return handTurn(name, V(-0.1 * s, -0.5 + 0.5 * depth, 1), V(0, -1, -0.4));
    return null;
  } });
}
function curl(depth) {
  const flex = 0.25 + 2.1 * depth;
  return solve({ hips: V(0, 0.948, 0), trunk: { Hips: new Quaternion() }, set: (name, pos, world) => {
    const s = side(name);
    if (/Thigh$|Shin$/.test(name)) return limb(name, pos, "Thigh", "Shin", THIGH, SHIN, V(0.13 * s, 0.09, 0), V(0.15 * s, 0, 1));
    if (/Foot$/.test(name)) return footTurn(name, V(0.15 * s, 0, 1), Y);
    const fore = V(0.06 * s, -Math.cos(flex), Math.sin(flex));
    if (/UpperArm$/.test(name)) return aim(name, V(0.2 * s, -1, 0.02), Z.clone().negate());
    if (/ForeArm$/.test(name)) return aim(name, fore, V(0, -Math.sin(flex), -Math.cos(flex)));
    if (/Hand$/.test(name)) return handTurn(name, fore, V(0, Math.sin(flex), Math.cos(flex)));
    // Closed around the bar: each finger joint folds further towards the palm.
    const fold = /Fingers$/.test(name) ? 1.35 : /Fingertips$/.test(name) ? 2.75 : 0;
    if (fold) return new Quaternion().setFromAxisAngle(X, -fold).multiply(world[`${s > 0 ? "Left" : "Right"}Hand`]);
    return null;
  } });
}
/** Where the bar sits in a curl: across both palms. */
function barAt({ pos, world }) {
  const palm = V(-Math.sin(0.7), -Math.cos(0.7), 0).applyQuaternion(world.LeftHand);
  const p = pos.LeftHand.clone().lerp(pos.LeftFingers, 0.95).addScaledVector(palm, 0.036);
  return V(0, p.y, p.z);
}
/** Barbell along x: [material, radius, length, centre]. */
const STEEL = 0, RUBBER = 1;
const BAR = [[STEEL, 0.013, 1.12, 0], ...[-1, 1].flatMap((s) => [[STEEL, 0.02, 0.03, 0.405 * s], [RUBBER, 0.095, 0.035, 0.44 * s], [RUBBER, 0.078, 0.03, 0.475 * s]])].map(([material, r, length, x]) => {
  const g = new CylinderGeometry(r, r, length, 32).rotateZ(Math.PI / 2).translate(x, 0, 0);
  return { material, g, list: (k) => Array.from({ length: g.attributes.position.count }, (_, i) => V(0, 0, 0).fromBufferAttribute(g.attributes[k], i)) };
});
const BAR_COLOR = [[0.55, 0.57, 0.6], [0.03, 0.033, 0.042]];
const FRAMES = 36, SECONDS = 1.8;
const ease = (t) => (1 - Math.cos(2 * Math.PI * t)) / 2;
const CLIPS = { pushup, squat, curl };

// ---- GLB
const chunks = [], bufferViews = [], accessors = [];
let size = 0;
const TYPES = { SCALAR: 1, VEC3: 3, VEC4: 4, MAT4: 16 };
function accessor(array, type, extra = {}, target) {
  const data = Buffer.from(array.buffer, array.byteOffset, array.byteLength), pad = (4 - (data.length % 4)) % 4;
  bufferViews.push({ buffer: 0, byteOffset: size, byteLength: data.length, ...(target && { target }) });
  chunks.push(data, Buffer.alloc(pad));
  size += data.length + pad;
  const componentType = { Float32Array: 5126, Uint16Array: 5123, Uint32Array: 5125, Uint8Array: 5121 }[array.constructor.name];
  accessors.push({ bufferView: bufferViews.length - 1, componentType, count: array.length / TYPES[type], type, ...extra });
  return accessors.length - 1;
}
const flat = (list) => new Float32Array(list.flatMap((v) => v.toArray()));
const bounds = (pick) => ["x", "y", "z"].map((k) => positions.reduce((m, p) => pick(m, p[k]), positions[0][k]));
const bytes = (list) => new Uint8Array(list.flatMap((v) => [...v.map((x) => Math.round(x * 255)), 255]));
const attributes = {
  POSITION: accessor(flat(positions), "VEC3", { min: bounds(Math.min), max: bounds(Math.max) }, 34962),
  NORMAL: accessor(flat(normals), "VEC3", {}, 34962),
  COLOR_0: accessor(bytes(color), "VEC4", { normalized: true }, 34962),
  _MUSCLE: accessor(bytes(muscle), "VEC4", { normalized: true }, 34962),
  JOINTS_0: accessor(new Uint8Array(skin.flatMap((s) => s.j)), "VEC4", {}, 34962),
  WEIGHTS_0: accessor(new Uint8Array(skin.flatMap((s) => s.w)), "VEC4", { normalized: true }, 34962),
};
const indices = accessor(n < 65536 ? new Uint16Array(index) : new Uint32Array(index), "SCALAR", {}, 34963);
const inverse = accessor(new Float32Array(bones.flatMap((b) => new Matrix4().makeTranslation(-b.at.x, -b.at.y, -b.at.z).elements)), "MAT4");
const times = accessor(new Float32Array(Array.from({ length: FRAMES + 1 }, (_, i) => (i / FRAMES) * SECONDS)), "SCALAR", { min: [0], max: [SECONDS] });
const animations = Object.entries(CLIPS).map(([name, pose]) => {
  const poses = Array.from({ length: FRAMES + 1 }, (_, i) => pose(ease(i / FRAMES)));
  const samplers = [], channels = [];
  const channel = (node, path, array, type) => {
    samplers.push({ input: times, output: accessor(array, type), interpolation: "LINEAR" });
    channels.push({ sampler: samplers.length - 1, target: { node, path } });
  };
  channel(0, "translation", flat(poses.map((p) => p.hips)), "VEC3");
  bones.forEach((b, i) => {
    let last = null;
    channel(i, "rotation", flat(poses.map((p) => {
      const q = p.local[b.name].clone();
      if (last && q.dot(last) < 0) q.set(-q.x, -q.y, -q.z, -q.w);
      return (last = q);
    })), "VEC4");
  });
  if (name === "curl") channel(bones.length + 1, "translation", flat(poses.map(barAt)), "VEC3");
  return { name, samplers, channels };
});
const nodes = bones.map((b) => {
  const children = bones.flatMap((c, j) => (c.parent === b.name ? [j] : []));
  return { name: b.name, translation: (b.parent ? b.at.clone().sub(B[b.parent].at) : b.at).toArray(), ...(children.length && { children }) };
});
nodes.push({ name: "Trainer", mesh: 0, skin: 0 }, { name: "Barbell", mesh: 1 });
const barbell = BAR.map(({ material, g, list }) => {
  const at = list("position"), box = (pick) => ["x", "y", "z"].map((k) => Math.fround(pick(...at.map((p) => p[k]))));
  return {
    attributes: { POSITION: accessor(flat(at), "VEC3", { min: box(Math.min), max: box(Math.max) }, 34962), NORMAL: accessor(flat(list("normal")), "VEC3", {}, 34962) },
    indices: accessor(new Uint16Array(g.index.array), "SCALAR", {}, 34963), material: material + 1,
  };
});
const json = {
  asset: { version: "2.0", generator: "scripts/build-trainer.mjs" }, scene: 0, scenes: [{ nodes: [0, bones.length, bones.length + 1] }], nodes,
  meshes: [{ primitives: [{ attributes, indices, material: 0 }] }, { primitives: barbell }],
  materials: [{ name: "Mannequin", pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 0.55 } }, ...BAR_COLOR.map((c, i) => ({ name: ["Steel", "Rubber"][i], pbrMetallicRoughness: { baseColorFactor: [...c, 1], metallicFactor: 0, roughnessFactor: [0.25, 0.6][i] } }))],
  skins: [{ joints: bones.map((_, i) => i), inverseBindMatrices: inverse, skeleton: 0 }],
  animations, accessors, bufferViews, buffers: [{ byteLength: size }],
};
const text = Buffer.from(JSON.stringify(json)), head = Buffer.alloc(20), jsonPad = Buffer.alloc((4 - (text.length % 4)) % 4, 32), binHead = Buffer.alloc(8);
head.write("glTF"); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + text.length + jsonPad.length + size, 8);
head.writeUInt32LE(text.length + jsonPad.length, 12); head.write("JSON", 16);
binHead.writeUInt32LE(size, 0); binHead.write("BIN\0", 4);
mkdirSync(new URL("models/", PUBLIC), { recursive: true });
mkdirSync(new URL("images/", PUBLIC), { recursive: true });
const glb = Buffer.concat([head, text, jsonPad, binHead, ...chunks]);
writeFileSync(new URL("models/trainer.glb", PUBLIC), glb);
console.log(`trainer.glb ${(glb.length / 1000).toFixed(0)} kB, ${n} vertices, ${index.length / 3} triangles`);

// ---- Stills: the middle frame of each clip, drawn on the CPU. Keep the view in step with lib/landing/trainer.ts.
const LIME = [0.66, 1, 0.08], ORANGE = [0.93, 0.19, 0.02], BLUE = [0.3, 0.37, 1];
async function render(pose, which, [dx, dy, dz], W, H, flatView = false, full = which === 2) {
  // The curl pictures (except the muscle picker) have the bar, orange biceps and a blue edge.
  const glow = full ? ORANGE : LIME, edge = full ? BLUE : LIME;
  const p = pose, mats = bones.map((b) => new Matrix4().compose(p.pos[b.name], p.world[b.name], V(1, 1, 1)).multiply(new Matrix4().makeTranslation(-b.at.x, -b.at.y, -b.at.z)));
  const pts = [], nrm = [];
  positions.forEach((v, i) => {
    const a = V(0, 0, 0), m = V(0, 0, 0);
    skin[i].j.forEach((j, k) => {
      const w = skin[i].w[k] / 255;
      if (!w) return;
      a.addScaledVector(v.clone().applyMatrix4(mats[j]), w);
      m.addScaledVector(normals[i].clone().transformDirection(mats[j]), w);
    });
    pts.push(a); nrm.push(m.normalize());
  });
  const tris = [...index], paint = [...color];
  if (full) for (const { material, g, list } of BAR) {
    const base = pts.length;
    list("position").forEach((q) => { pts.push(q.add(barAt(p))); paint.push(BAR_COLOR[material]); });
    nrm.push(...list("normal"));
    for (const i of g.index.array) tris.push(base + i);
  }
  const dir = V(dx, dy, dz).normalize(), right = Y.clone().cross(dir).normalize(), up = dir.clone().cross(right);
  const box = { l: 9, r: -9, b: 9, t: -9 };
  pts.forEach((q) => { box.l = Math.min(box.l, q.dot(right)); box.r = Math.max(box.r, q.dot(right)); box.b = Math.min(box.b, q.dot(up)); box.t = Math.max(box.t, q.dot(up)); });
  const S = 2, w = W * S, h = H * S, scale = Math.min(w / (box.r - box.l), h / (box.t - box.b)) * (flatView ? 0.99 : 0.88);
  const cx = (box.l + box.r) / 2, cy = (box.b + box.t) / 2, depth = new Float32Array(w * h).fill(-1e9), out = Buffer.alloc(w * h * 4);
  const scr = pts.map((q) => [w / 2 + (q.dot(right) - cx) * scale, h / 2 - (q.dot(up) - cy) * scale, q.dot(dir)]);
  const key = right.clone().multiplyScalar(-0.35).add(up.clone().multiplyScalar(0.8)).addScaledVector(dir, 0.7).normalize(), rim = right.clone().multiplyScalar(0.7).addScaledVector(dir, -0.7).normalize();
  const shade = pts.map((_, i) => {
    const k = Math.max(0, nrm[i].dot(key)), r = Math.max(0, nrm[i].dot(rim)), m = muscle[i]?.[which] ?? 0;
    const f = full && i < n ? 0.7 * Math.pow(1 - Math.abs(nrm[i].dot(dir)), 3) : 0;
    return paint[i].map((c, j) => 255 * Math.pow(Math.min(1, (c + (glow[j] - c) * m) * (0.2 + 0.72 * k) + edge[j] * (0.22 * r + f) + glow[j] * 0.16 * m), 1 / 2.2));
  });
  for (let t = 0; t < tris.length; t += 3) {
    const [a, b, c] = [tris[t], tris[t + 1], tris[t + 2]], A = scr[a], D = scr[b], C = scr[c];
    const area = (D[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (D[1] - A[1]);
    if (!area) continue;
    for (let y = Math.max(0, Math.floor(Math.min(A[1], D[1], C[1]))); y <= Math.min(h - 1, Math.max(A[1], D[1], C[1])); y++)
      for (let x = Math.max(0, Math.floor(Math.min(A[0], D[0], C[0]))); x <= Math.min(w - 1, Math.max(A[0], D[0], C[0])); x++) {
        const wb = ((x - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (y - A[1])) / area, wc = ((D[0] - A[0]) * (y - A[1]) - (x - A[0]) * (D[1] - A[1])) / area, wa = 1 - wb - wc;
        if (wa < -1e-6 || wb < -1e-6 || wc < -1e-6) continue;
        const z = wa * A[2] + wb * D[2] + wc * C[2], o = y * w + x;
        if (z <= depth[o]) continue;
        depth[o] = z;
        for (let j = 0; j < 3; j++) out[o * 4 + j] = wa * shade[a][j] + wb * shade[b][j] + wc * shade[c][j];
        out[o * 4 + 3] = 255;
      }
  }
  const image = sharp(out, { raw: { width: w, height: h, channels: 4 } }).resize(W, H);
  // Cut-outs lose their empty edges, so they can stand on a floor line.
  return flatView ? sharp(await image.png().toBuffer()).trim() : image;
}
const VIEW = { pushup: [0.62, 0.3, 1], squat: [0.95, 0.18, 0.75], curl: [-0.6, 0.12, 1] };
for (const [i, name] of Object.keys(CLIPS).entries()) {
  const mid = CLIPS[name](1), file = (f) => new URL(`images/${f}.webp`, PUBLIC).pathname;
  await (await render(mid, i, VIEW[name], 960, 720)).webp({ quality: 86 }).toFile(file(`trainer-${name}`));
  // Side-on (front-on for curls) cut-outs for the camera placement diagram.
  await (await render(mid, i, name === "curl" ? [1, 0, 0.25] : name === "pushup" ? [0, 0, 1] : [1, 0, 0], name === "pushup" ? 480 : 220, name === "pushup" ? 160 : 380, true)).webp({ quality: 86 }).toFile(file(`trainer-${name}-setup`));
  // Muscle picker: the standing figure from the front, cropped to the chest and arms or to the legs.
  const front = await (await render(curl(0), i, [0, 0, 1], 420, 760, true, false)).png().toBuffer({ resolveWithObject: true });
  const [top, side] = name === "squat" ? [0.46, 0.36] : [0.1, 0.36];
  const edge = Math.min(Math.round(front.info.height * side), front.info.width);
  await sharp(front.data).extract({ left: Math.round((front.info.width - edge) / 2), top: Math.round(front.info.height * top), width: edge, height: edge }).resize(192, 192).webp({ quality: 86 }).toFile(file(`trainer-${name}-muscle`));
  if (process.argv[2]) for (const d of [0, 0.5]) await (await render(CLIPS[name](d), i, VIEW[name], 480, 360)).png().toFile(`${process.argv[2]}/${name}${d}.png`);
}
