import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { TRAINER_URL } from "@/lib/landing/trainer";

let pending: Promise<GLTF> | null = null;

/** Downloads the model once, however many figures are on the page. */
export function loadTrainer(): Promise<GLTF> {
  pending ??= new GLTFLoader().loadAsync(TRAINER_URL).catch((error) => {
    pending = null; // let a later figure try again
    throw error;
  });
  return pending;
}
