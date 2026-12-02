"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";
import { POSE_CONNECTIONS } from "@/lib/pose/landmarks";
import type { Landmark } from "@/lib/pose/angles";
import { attemptOutcome, pushAttempt } from "@/lib/exercises/consistency";
import { EXERCISES, type ExerciseId } from "@/lib/exercises/registry";
import type { ExerciseSnapshot, ExerciseTracker } from "@/lib/exercises/types";
import type { RepRecord } from "@/lib/session/summary";
import { trackEvent } from "@/lib/analytics";
import { hasWebGL } from "@/lib/webgl";
import { reportError, setErrorExercise, type ErrorStage } from "@/lib/monitoring/errors";

const SNAPSHOT_INTERVAL_MS = 100;

/** MediaPipe pose landmarks 0–10 are the face (nose, eyes, ears, mouth). */
const LAST_FACE_LANDMARK = 10;
const isFaceLandmark = (index: number) => index <= LAST_FACE_LANDMARK;

export function initialSnapshot(exerciseId: ExerciseId): ExerciseSnapshot {
  return {
    state: EXERCISES[exerciseId].restState,
    reps: 0,
    primaryAngle: null,
    minAngleThisRep: null,
    feedback: null,
    tracking: false,
    formScore: null,
  };
}

const DEFAULT_EXERCISE: ExerciseId = "squats";

const WEBGL_ERROR =
  "WebGL is unavailable in this browser. Enable hardware acceleration (chrome://settings/system), then restart the browser.";

/**
 * Owns the camera stream, the MediaPipe landmarker, the render loop, the
 * active exercise tracker and its snapshot. UI components receive
 * `videoRef` / `canvasRef` and data.
 */
export interface PoseSessionOptions {
  /** Exercise selected at first. Read once, on mount. */
  initialExercise?: ExerciseId;
  /**
   * Called each time the tracker counts a rep, with the cumulative rep count.
   * Runs on a microtask after the frame, so it may safely pause or stop the session.
   */
  onRepCounted?: (totalReps: number) => void;
}

export function usePoseSession(options: PoseSessionOptions = {}) {
  const { initialExercise = DEFAULT_EXERCISE } = options;
  // Latest callback, so the long-lived render loop never calls a stale one.
  const onRepCountedRef = useRef(options.onRepCounted);
  useEffect(() => {
    onRepCountedRef.current = options.onRepCounted;
  });

  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationRef = useRef<number | null>(null);
  const exerciseRef = useRef<ExerciseId>(initialExercise);
  const trackerRef = useRef<ExerciseTracker | null>(null);
  const prevSnapshotRef = useRef<ExerciseSnapshot>(initialSnapshot(initialExercise));

  const [isRunning, setIsRunning] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorStage, setErrorStage] = useState<ErrorStage | null>(null);
  const [exerciseId, setExerciseId] = useState<ExerciseId>(initialExercise);
  const [snapshot, setSnapshot] = useState<ExerciseSnapshot>(() => initialSnapshot(initialExercise));
  const [attempts, setAttempts] = useState<boolean[]>([]);
  const [repLog, setRepLog] = useState<RepRecord[]>([]);
  // Mirrors repLog synchronously, for handlers that run before React re-renders.
  const repLogRef = useRef<RepRecord[]>([]);

  /** The active exercise's tracker, created on first use. */
  const getTracker = () => {
    trackerRef.current ??= EXERCISES[exerciseRef.current].createTracker();
    return trackerRef.current;
  };

  /** Clears reps, attempts, the rep log and the tracker's internal state. */
  const resetExerciseData = () => {
    getTracker().reset();
    prevSnapshotRef.current = initialSnapshot(exerciseRef.current);
    setSnapshot(initialSnapshot(exerciseRef.current));
    setAttempts([]);
    setRepLog([]);
    repLogRef.current = [];
  };

  /** Latest tracker snapshot and rep log, without waiting for the throttled UI state. */
  const readLatest = () => ({ snapshot: prevSnapshotRef.current, repLog: repLogRef.current });

  // Callback ref so the <video> can move between the onboarding and workout
  // views: whichever element mounts gets the live stream re-attached.
  const videoRef = useCallback((el: HTMLVideoElement | null) => {
    videoElRef.current = el;
    const stream = streamRef.current;
    if (el && stream && el.srcObject !== stream) {
      el.srcObject = stream;
      el.play().catch(() => {});
    }
  }, []);

  const drawPose = (landmarks: Landmark[], width: number, height: number) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    canvas.width = width;
    canvas.height = height;
    ctx.clearRect(0, 0, width, height);

    ctx.strokeStyle = "#22c55e";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    for (const [start, end] of POSE_CONNECTIONS) {
      if (isFaceLandmark(start) || isFaceLandmark(end)) continue;
      const a = landmarks[start];
      const b = landmarks[end];
      if (!a || !b) continue;
      if ((a.visibility ?? 1) < 0.5 || (b.visibility ?? 1) < 0.5) continue;
      ctx.beginPath();
      ctx.moveTo(a.x * width, a.y * height);
      ctx.lineTo(b.x * width, b.y * height);
      ctx.stroke();
    }

    landmarks.forEach((point, index) => {
      if (isFaceLandmark(index)) return;
      if ((point.visibility ?? 1) < 0.5) return;
      const x = point.x * width;
      const y = point.y * height;

      // Soft outer ring so joints stand out against busy video.
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(34, 197, 94, 0.28)";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#22c55e";
      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();
    });
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
  };

  const stopLoop = () => {
    if (animationRef.current !== null) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
  };

  const stopCamera = () => {
    stopLoop();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    landmarkerRef.current?.close();
    landmarkerRef.current = null;

    const video = videoElRef.current;
    if (video) video.srcObject = null;

    clearCanvas();
    setSnapshot(prevSnapshotRef.current); // flush the last throttled update
    setIsRunning(false);
    setIsPaused(false);
  };

  const startLoop = () => {
    stopLoop();
    let previousTime = -1;
    let lastSnapshotUpdate = 0;

    const renderLoop = () => {
      const currentVideo = videoElRef.current;
      const detector = landmarkerRef.current;

      if (!currentVideo || !detector || currentVideo.readyState < 2) {
        animationRef.current = requestAnimationFrame(renderLoop);
        return;
      }

      const now = performance.now();

      if (currentVideo.currentTime !== previousTime) {
        let result: ReturnType<PoseLandmarker["detectForVideo"]>;
        try {
          result = detector.detectForVideo(currentVideo, now);
        } catch (detectError) {
          console.error("Pose detection failed on a frame.", detectError);
          reportError(detectError, "frame_detect", exerciseRef.current);
          stopCamera();
          setError(
            detectError instanceof Error
              ? `Pose detection failed: ${detectError.message}`
              : "Pose detection failed"
          );
          return; // don't schedule another frame
        }
        const landmarks = result.landmarks[0];

        // No person detected → empty list, which the tracker reports as "not tracking".
        const next = getTracker().update(landmarks ?? [], now);
        const prev = prevSnapshotRef.current;
        prevSnapshotRef.current = next;

        const def = EXERCISES[exerciseRef.current];
        const outcome = attemptOutcome(prev, next, def.restState, def.silentAbortStates);
        if (outcome !== null) setAttempts((history) => pushAttempt(history, outcome));
        if (next.reps > prev.reps) {
          const record: RepRecord = { minAngle: next.minAngleThisRep };
          if (next.formScore !== null) record.formScore = next.formScore;
          repLogRef.current = [...repLogRef.current, record];
          setRepLog(repLogRef.current);
          const totalReps = next.reps;
          queueMicrotask(() => onRepCountedRef.current?.(totalReps));
        }

        if (now - lastSnapshotUpdate >= SNAPSHOT_INTERVAL_MS) {
          setSnapshot(next);
          lastSnapshotUpdate = now;
        }

        if (landmarks) {
          drawPose(landmarks, currentVideo.videoWidth, currentVideo.videoHeight);
        } else {
          clearCanvas();
        }

        previousTime = currentVideo.currentTime;
      }

      animationRef.current = requestAnimationFrame(renderLoop);
    };

    animationRef.current = requestAnimationFrame(renderLoop);
  };

  const startCamera = async () => {
    // Which step is running, so a failure can be tagged with where it happened.
    let stage: ErrorStage = "model_load";
    let delegate: "GPU" | "CPU" = "GPU";
    setErrorExercise(exerciseRef.current);
    try {
      setIsLoading(true);
      setError(null);
      resetExerciseData();

      if (!hasWebGL()) throw new Error(WEBGL_ERROR);

      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
      );

      const modelAssetPath =
        "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

      let landmarker: PoseLandmarker;
      try {
        landmarker = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath, delegate: "GPU" },
          runningMode: "VIDEO",
          numPoses: 1,
          minPoseDetectionConfidence: 0.5,
          minPosePresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
      } catch (gpuError) {
        console.warn("GPU initialization failed. Trying CPU.", gpuError);
        trackEvent("model_load_failed", { delegate: "GPU" });
        delegate = "CPU";
        landmarker = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath, delegate: "CPU" },
          runningMode: "VIDEO",
          numPoses: 1,
        });
      }
      landmarkerRef.current = landmarker;

      stage = "camera_permission";
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;

      // If no <video> is mounted yet, the callback ref attaches the stream on mount.
      const video = videoElRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();
      }

      setIsRunning(true);
      setIsPaused(false);
      startLoop();
      trackEvent("workout_started", { exercise: exerciseRef.current });
    } catch (startError) {
      console.error(startError);
      const errorName = startError instanceof Error ? startError.name : "";
      const permissionDenied =
        stage === "camera_permission" &&
        (errorName === "NotAllowedError" || errorName === "SecurityError");
      if (permissionDenied) {
        // A user choice, not a bug: analytics only.
        trackEvent("camera_permission_denied", {});
      } else {
        if (stage === "model_load" && delegate === "CPU") {
          trackEvent("model_load_failed", { delegate: "CPU" });
        }
        reportError(startError, stage, exerciseRef.current);
      }
      // stopCamera() resets running state, so set the error after it.
      stopCamera();
      setErrorStage(stage);
      setError(
        startError instanceof Error ? startError.message : "Could not start pose detection"
      );
    } finally {
      setIsLoading(false);
    }
  };

  /** Stops the rep loop but keeps the camera stream and model alive. */
  const pause = () => {
    stopLoop();
    clearCanvas();
    setSnapshot(prevSnapshotRef.current); // flush the last throttled update
    setIsPaused(true);
  };

  const resume = () => {
    if (!streamRef.current || !landmarkerRef.current) return;
    setIsPaused(false);
    startLoop();
  };

  /** Switches the active exercise: new tracker, cleared reps. The camera keeps running. */
  const selectExercise = (id: ExerciseId) => {
    if (id === exerciseRef.current) return;
    exerciseRef.current = id;
    setErrorExercise(id);
    trackerRef.current = EXERCISES[id].createTracker();
    setExerciseId(id);
    resetExerciseData();
  };

  useEffect(() => {
    return () => {
      if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      landmarkerRef.current?.close();
    };
  }, []);

  return {
    videoRef,
    canvasRef,
    isRunning,
    isLoading,
    isPaused,
    error,
    errorStage,
    exerciseId,
    snapshot,
    attempts,
    repLog,
    readLatest,
    selectExercise,
    startCamera,
    stopCamera,
    pause,
    resume,
  };
}
