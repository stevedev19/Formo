// MediaPipe needs WebGL even with the CPU delegate (it uploads each video
// frame as a GL texture), so detect a missing context before loading the model.
export function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}
