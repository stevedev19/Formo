import { readFileSync } from "node:fs";
import { AnimationMixer, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { describe, expect, it } from "vitest";
import { EXERCISE_IDS } from "../exercises/registry";
import * as curl from "../exercises/bicepCurl";
import * as pushup from "../exercises/pushup";
import * as squat from "../exercises/squat";
import { TRAINER_CLIPS, fitDistance, jointAngle, toScreen } from "./trainer";

describe("trainer model file", () => {
  const glb = readFileSync(new URL("../../../public/models/trainer.glb", import.meta.url));
  const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString());
  const names = json.nodes.map((n: { name: string }) => n.name);

  it("has every clip and bone the page uses", () => {
    expect(json.animations.map((a: { name: string }) => a.name)).toEqual(["pushup", "squat", "curl"]);
    for (const { clip, chain } of Object.values(TRAINER_CLIPS)) {
      expect(json.animations.some((a: { name: string }) => a.name === clip)).toBe(true);
      for (const bone of chain) expect(names).toContain(bone);
    }
  });
  it("loops in 1.5 to 2 seconds", () => {
    const { samplers } = json.animations[0];
    const [seconds] = json.accessors[samplers[0].input].max;
    expect(seconds).toBeGreaterThanOrEqual(1.5);
    expect(seconds).toBeLessThanOrEqual(2);
  });
});

it("measures joint angles", () => {
  expect(jointAngle([0, 1, 0], [0, 0, 0], [1, 0, 0])).toBe(90);
  expect(jointAngle([0, 1, 0], [0, 0, 0], [0, -1, 0])).toBe(180);
});
it("fits points to the tighter side of the view", () => {
  expect(fitDistance([[1, 0, 0]], 90, 1)).toBeCloseTo(1);
  expect(fitDistance([[1, 0, 0]], 90, 0.5)).toBeCloseTo(2);
  expect(fitDistance([[0, 1, 0.5]], 90, 2)).toBeCloseTo(1.5);
});
it("maps device coordinates to pixels", () => {
  expect(toScreen(0, 0, 200, 100)).toEqual([100, 50]);
  expect(toScreen(-1, 1, 200, 100)).toEqual([0, 0]);
});

it("shows reps the coach would count", async () => {
  const file = readFileSync(new URL("../../../public/models/trainer.glb", import.meta.url));
  const gltf = await new GLTFLoader().parseAsync(new Uint8Array(file).buffer, "");
  const range = Object.fromEntries(EXERCISE_IDS.map((id) => {
    const { clip, chain, angleAt } = TRAINER_CLIPS[id];
    const mixer = new AnimationMixer(gltf.scene), animation = gltf.animations.find((a) => a.name === clip)!;
    mixer.clipAction(animation).play();
    const at = (time: number) => {
      mixer.setTime(time);
      gltf.scene.updateMatrixWorld(true);
      const [a, b, c] = [-1, 0, 1].map((k) => gltf.scene.getObjectByName(chain[angleAt + k])!.getWorldPosition(new Vector3()).toArray());
      return jointAngle(a, b, c);
    };
    const result = [at(0), at(animation.duration / 2)];
    mixer.stopAllAction();
    return [id, result];
  }));
  const reps = { pushups: [pushup.UP_ANGLE, pushup.BOTTOM_ANGLE], squats: [squat.TOP_ANGLE, squat.BOTTOM_ANGLE], bicepCurls: [curl.EXTENDED_ANGLE, curl.TOP_ANGLE] };
  for (const id of EXERCISE_IDS) {
    expect(range[id][0], `${id} start`).toBeGreaterThanOrEqual(reps[id][0]);
    expect(range[id][1], `${id} middle`).toBeLessThanOrEqual(reps[id][1]);
  }
});
