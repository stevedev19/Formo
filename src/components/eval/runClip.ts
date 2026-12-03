import type { ExerciseId } from "@/lib/exercises/registry";
import { createRepCounter } from "@/lib/eval/counter";
import { createPoseLandmarker } from "@/lib/pose/landmarker";

export interface ClipRun {
  full: number;
  partial: number;
  /** Video frames the browser showed while the model was still busy, as in the live app. */
  skippedFrames: number;
}

/** Plays a local clip once and counts its reps, timed by the video itself. Nothing leaves the browser. */
export async function runClip(video: HTMLVideoElement, file: File, exercise: ExerciseId, signal: AbortSignal): Promise<ClipRun> {
  if (!("requestVideoFrameCallback" in HTMLVideoElement.prototype)) throw new Error("This browser can't step through video frames.");
  // A fresh model per clip, so nothing carries over and each clip's clock can start at zero.
  const landmarker = await createPoseLandmarker();
  const url = URL.createObjectURL(file);
  const counter = createRepCounter(exercise);
  let handle = 0;
  try {
    signal.throwIfAborted();
    video.src = url;
    video.muted = true;
    video.playbackRate = 1;
    return await new Promise<ClipRun>((resolve, reject) => {
      let previousTime = -1;
      let lastPresented: number | null = null;
      let skippedFrames = 0;
      const onFrame: VideoFrameRequestCallback = (_now, { mediaTime, presentedFrames }) => {
        if (lastPresented !== null) skippedFrames += presentedFrames - lastPresented - 1;
        lastPresented = presentedFrames;
        try {
          // The live app's rule: skip when the video hasn't advanced.
          if (mediaTime > previousTime) {
            previousTime = mediaTime;
            const timestampMs = mediaTime * 1000;
            counter.update(landmarker.detectForVideo(video, timestampMs).landmarks[0] ?? [], timestampMs);
          }
        } catch (error) {
          reject(error);
          return;
        }
        handle = video.requestVideoFrameCallback(onFrame);
      };
      handle = video.requestVideoFrameCallback(onFrame);
      const events = { signal };
      video.addEventListener("ended", () => resolve({ ...counter.counts(), skippedFrames }), { ...events, once: true });
      video.addEventListener("error", () => reject(new Error("This video can't be played.")), { ...events, once: true });
      signal.addEventListener("abort", () => reject(signal.reason), { once: true });
      video.play().catch(reject);
    });
  } finally {
    video.cancelVideoFrameCallback(handle);
    video.pause();
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
    landmarker.close();
  }
}
