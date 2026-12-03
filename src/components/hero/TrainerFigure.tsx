"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { AnimationClip, AnimationMixer, Color, Float32BufferAttribute, Group, Mesh, Vector3, type Object3D } from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { loadTrainer } from "@/components/hero/loadTrainer";
import { fitDistance, jointAngle, toScreen, type TrainerClip, type Vec3 } from "@/lib/landing/trainer";

const FOV = 24;
/** Bones are joints, so leave room for the head, hands and feet around them. */
const MARGIN = 0.2;
const ORBIT = (2.5 * Math.PI) / 180; // either way: 5 degrees in all
const ORBIT_SECONDS = 16;

export type FigureProps = {
  spec: TrainerClip;
  /** Advance the animation. */
  playing: boolean;
  /** Reduced motion: hold the middle frame and the camera. */
  frozen: boolean;
  overlayRef: RefObject<SVGSVGElement | null>;
  onReady: () => void;
  onFail: () => void;
};

type Loaded = { root: Object3D; mixer: AnimationMixer; duration: number; chain: Object3D[]; points: Vector3[]; center: Vector3 };

/** Tints the clip's muscle lime, on a copy of the geometry. */
function tint(mesh: Mesh, muscle: number) {
  const { color, _muscle: mask } = mesh.geometry.attributes;
  if (!color || !mask) return;
  mesh.geometry = mesh.geometry.clone();
  const lime = new Color("#d4ff4f"), out: number[] = [];
  for (let i = 0; i < color.count; i++) {
    const m = mask.getComponent(i, muscle);
    out.push(...[lime.r, lime.g, lime.b].map((l, k) => color.getComponent(i, k) * (1 - m) + l * m));
  }
  mesh.geometry.setAttribute("color", new Float32BufferAttribute(out, 3));
}

function prepare(source: Object3D, clips: AnimationClip[], spec: TrainerClip): Loaded {
  const clip = AnimationClip.findByName(clips, spec.clip);
  if (!clip) throw new Error(`No "${spec.clip}" clip. Found: ${clips.map((c) => c.name).join(", ") || "none"}`);
  const root = clone(source);
  const chain = spec.chain.map((name) => {
    const bone = root.getObjectByName(name);
    if (!bone) throw new Error(`No "${name}" bone`);
    return bone;
  });
  root.traverse((o) => {
    if (!(o as Mesh).isMesh) return;
    o.frustumCulled = false; // its bounds are those of the bind pose
    o.castShadow = true;
    tint(o as Mesh, spec.muscle);
  });
  const mixer = new AnimationMixer(root);
  mixer.clipAction(clip).play();
  // Everywhere the bones go, so the camera can frame the whole rep once.
  const points: Vector3[] = [];
  for (let i = 0; i <= 4; i++) {
    mixer.setTime((clip.duration / 2) * (i / 4));
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      if ((o as { isBone?: boolean }).isBone) points.push(o.getWorldPosition(new Vector3()));
    });
  }
  const min = points.reduce((m, p) => m.min(p), new Vector3(9, 9, 9)), max = points.reduce((m, p) => m.max(p), new Vector3(-9, -9, -9));
  mixer.setTime(0);
  return { root, mixer, duration: clip.duration, chain, points, center: min.add(max).multiplyScalar(0.5) };
}

/** Draws the skeleton and the angle from where the bones are on screen right now. */
function drawOverlay(svg: SVGSVGElement, spec: TrainerClip, world: Vector3[], screen: [number, number][]) {
  svg.querySelector("polyline")?.setAttribute("points", screen.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" "));
  svg.querySelectorAll("circle").forEach((c, i) => {
    c.setAttribute("cx", screen[i][0].toFixed(1));
    c.setAttribute("cy", screen[i][1].toFixed(1));
  });
  const i = spec.angleAt, at = (k: number): Vec3 => world[k].toArray();
  const label = svg.querySelector("g");
  const text = svg.querySelector("text");
  if (text) text.textContent = `${jointAngle(at(i - 1), at(i), at(i + 1))}°`;
  label?.setAttribute("transform", `translate(${(screen[i][0] + 14).toFixed(1)} ${(screen[i][1] - 14).toFixed(1)})`);
  svg.style.opacity = "1";
}

export function Scene({ spec, playing, frozen, overlayRef, onReady, onFail }: FigureProps) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);
  const orbit = useRef(0);
  const scratch = useMemo(() => ({ world: spec.chain.map(() => new Vector3()), ndc: new Vector3() }), [spec]);

  useEffect(() => {
    let gone = false;
    let mine: Loaded | null = null;
    loadTrainer()
      .then((gltf) => {
        if (gone) return;
        mine = prepare(gltf.scene, gltf.animations, spec);
        setLoaded(mine);
      })
      .catch((error) => {
        console.warn("Trainer model:", error);
        if (!gone) onFail();
      });
    return () => {
      gone = true;
      mine?.mixer.stopAllAction();
      mine?.root.traverse((o) => (o as Mesh).isMesh && (o as Mesh).geometry.dispose());
    };
  }, [spec, onFail]);

  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextlost", onFail);
    return () => canvas.removeEventListener("webglcontextlost", onFail);
  }, [gl, onFail]);

  useEffect(() => {
    if (!loaded) return;
    if (frozen) loaded.mixer.setTime(loaded.duration / 2);
    invalidate();
    onReady();
  }, [loaded, frozen, invalidate, onReady]);

  useFrame((state, delta) => {
    if (!loaded) return;
    const { root, mixer, chain, points, center } = loaded;
    if (playing && !frozen) {
      const step = Math.min(delta, 0.05); // no jump after a pause
      mixer.update(step);
      orbit.current += step;
    }
    const { camera, size } = state;
    const dir = new Vector3(...spec.view).normalize();
    if (!frozen) dir.applyAxisAngle(new Vector3(0, 1, 0), Math.sin((orbit.current / ORBIT_SECONDS) * 2 * Math.PI) * ORBIT);
    const right = new Vector3(0, 1, 0).cross(dir).normalize(), up = dir.clone().cross(right);
    const rel = points.map((p): Vec3 => {
      const d = p.clone().sub(center);
      const grow = (v: number) => v + Math.sign(v) * MARGIN;
      return [grow(d.dot(right)), grow(d.dot(up)), d.dot(dir) + MARGIN];
    });
    camera.position.copy(center).addScaledVector(dir, fitDistance(rel, FOV, size.width / size.height));
    camera.lookAt(center);
    camera.updateMatrixWorld();
    root.updateMatrixWorld(true);
    if (overlayRef.current) {
      const screen = chain.map((bone, i) => {
        bone.getWorldPosition(scratch.world[i]);
        scratch.ndc.copy(scratch.world[i]).project(camera);
        return toScreen(scratch.ndc.x, scratch.ndc.y, size.width, size.height);
      });
      drawOverlay(overlayRef.current, spec, scratch.world, screen);
    }
  });

  return (
    <group>
      <hemisphereLight args={["#ffffff", "#1a1d27", 0.9]} />
      <directionalLight position={[-1, 4, 3]} intensity={2.2} castShadow shadow-mapSize={[1024, 1024]} shadow-radius={6} shadow-bias={-0.0005} shadow-normalBias={0.02}>
        <orthographicCamera attach="shadow-camera" args={[-2.2, 2.2, 2.2, -2.2, 0.1, 10]} />
      </directionalLight>
      <directionalLight position={[2, 1.5, -3]} intensity={0.9} color="#d4ff4f" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[8, 8]} />
        <shadowMaterial opacity={0.35} />
      </mesh>
      {loaded && <primitive object={loaded.root as Group} />}
    </group>
  );
}

/** The WebGL half of TrainerModel, loaded on demand. */
export default function TrainerFigure(props: FigureProps) {
  return (
    <Canvas
      aria-hidden="true"
      // Off-screen, paused or frozen figures only draw when something changes.
      frameloop={props.playing && !props.frozen ? "always" : "demand"}
      dpr={Math.min(window.devicePixelRatio, 1.5)}
      camera={{ fov: FOV, near: 0.1, far: 40 }}
      gl={{ alpha: true, antialias: true }}
      shadows
      // Layout size: a tilted or scaled card must not stretch the drawing.
      resize={{ offsetSize: true }}
      className="!pointer-events-none"
    >
      <Scene {...props} />
    </Canvas>
  );
}
