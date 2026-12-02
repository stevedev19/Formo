import { hasWebGL } from "./webgl";

/** True when the browser offers a camera API and WebGL. Doesn't ask for or open the camera. */
export function isSupported(): boolean {
  return typeof navigator.mediaDevices?.getUserMedia === "function" && hasWebGL();
}
