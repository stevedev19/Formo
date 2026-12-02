"use client";

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import CameraPanel, { type CameraGlow } from "@/components/CameraPanel";
import ExerciseTabs from "@/components/motion/ExerciseTabs";
import { useTheme } from "@/components/layout/ThemeProvider";
import { usePlan } from "@/components/PlanProvider";
import SettingsMenu from "@/components/SettingsMenu";
import StatsPanel from "@/components/StatsPanel";
import StatusCard from "@/components/StatusCard";
import { BUTTON_PRIMARY, CARD } from "@/components/ui";
import { usePoseSession } from "@/hooks/usePoseSession";
import { consistencyPercent } from "@/lib/exercises/consistency";
import { EXERCISES, EXERCISE_IDS, type ExerciseId } from "@/lib/exercises/registry";
import { publishClock, resetClock } from "@/lib/session/clock";
import { bestDepth, saveLastSession } from "@/lib/session/lastSession";
import { summarizeSession } from "@/lib/session/summary";
import { planProgress } from "@/lib/session/plan";
import { createRestTimer, type RestTimerState } from "@/lib/session/restTimer";
import { trackEvent } from "@/lib/analytics";
import { playBeep, unlockAudio } from "@/lib/audio/beep";
import { isSupported } from "@/lib/support";

/**
 * Session clock that only advances while `active` is true. `reset()` works
 * while running too (used when switching exercises mid-session): the
 * running segment restarts from now.
 */
function useSessionTimer(active: boolean) {
  const [elapsedMs, setElapsedMs] = useState(0);
  const accumulatedRef = useRef(0);
  const segmentStartRef = useRef<number | null>(null);

  useEffect(() => {
    if (!active) return;
    segmentStartRef.current = performance.now();
    const id = setInterval(() => {
      const start = segmentStartRef.current ?? performance.now();
      setElapsedMs(accumulatedRef.current + performance.now() - start);
    }, 250);
    return () => {
      clearInterval(id);
      if (segmentStartRef.current !== null) {
        accumulatedRef.current += performance.now() - segmentStartRef.current;
      }
      segmentStartRef.current = null;
    };
  }, [active]);

  const reset = () => {
    accumulatedRef.current = 0;
    if (segmentStartRef.current !== null) segmentStartRef.current = performance.now();
    setElapsedMs(0);
  };

  return { elapsedMs, reset };
}

/** Title and advice for a failed start, by the step that failed. */
function startErrorCopy(stage: string | null, message: string) {
  if (stage !== "camera_permission") {
    return { title: "The pose model didn’t load", body: message, action: "Retry" };
  }
  return {
    title: "Your camera isn’t available",
    body: `${message}. Allow the camera for this site in your browser, and close other apps using it.`,
    action: "Try again",
  };
}

export default function WorkoutScreen() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { exerciseId, plan, selectExercise: selectPlanExercise, consumeStart } = usePlan();
  const session = usePoseSession({
    initialExercise: exerciseId,
    onRepCounted: (totalReps) => handleRepCounted(totalReps),
  });
  const { snapshot, isRunning, isLoading, isPaused, error, errorStage } = session;
  const exercise = EXERCISES[exerciseId];
  const [soundOn, setSoundOn] = useState(true);
  const [showTechnical, setShowTechnical] = useState(false);
  const [completedSets, setCompletedSets] = useState(0);
  // The tracker's rep count is cumulative; reps this set = total − count when the set started.
  const [setBaseline, setSetBaseline] = useState(0);
  const progress = planProgress(plan, snapshot.reps - setBaseline, completedSets);

  // Rest between sets. The rep loop is paused (camera keeps running) while resting.
  const [restTimer] = useState(() => createRestTimer(plan.restSeconds));
  const [rest, setRest] = useState<RestTimerState | null>(null);
  const resting = rest !== null;

  // The session clock keeps running through rest, but stops when the user pauses.
  const timer = useSessionTimer(isRunning && (!isPaused || resting));
  const consistency = consistencyPercent(session.attempts);

  const clearRest = () => {
    restTimer.reset(plan.restSeconds);
    setRest(null);
  };

  const resetPlanProgress = () => {
    clearRest();
    setCompletedSets(0);
    setSetBaseline(0);
  };

  const visibleRef = useRef(false);
  const startingRef = useRef(false);

  const start = async () => {
    if (startingRef.current) return; // one start at a time, or a stream could leak
    startingRef.current = true;
    session.selectExercise(exerciseId); // no-op unless it changed on another page
    resetPlanProgress();
    timer.reset();
    await session.startCamera();
    startingRef.current = false;
    // The user left while the model or camera was still starting.
    if (!visibleRef.current) session.stopCamera();
  };

  const onShow = useEffectEvent(() => {
    if (!isSupported()) router.replace("/not-supported");
    else if (consumeStart()) void start();
  });
  const onHide = useEffectEvent(() => {
    clearRest();
    session.stopCamera();
    resetClock();
  });

  // Next keeps this page alive but hidden after navigation, so the camera is
  // released here and not only on unmount. A layout effect's cleanup runs
  // before the session hook's own cleanup.
  useLayoutEffect(() => {
    visibleRef.current = true;
    return () => {
      visibleRef.current = false;
      onHide();
    };
  }, []);
  useEffect(() => onShow(), []);

  const elapsedSeconds = Math.floor(timer.elapsedMs / 1000);
  useEffect(() => publishClock({ elapsedSeconds, running: isRunning }), [elapsedSeconds, isRunning]);

  /** Ends the rest: optional beep, then rep counting resumes for the next set. */
  const finishRest = (withSound: boolean) => {
    clearRest();
    if (withSound && soundOn) playBeep();
    session.resume();
  };

  const end = () => {
    clearRest();
    // Read the live values: the UI snapshot can lag the final rep by up to 100 ms.
    const latest = session.readLatest();
    // Sent once per session: End workout goes away when the camera stops.
    const summary = summarizeSession({
      exerciseId,
      reps: latest.snapshot.reps,
      durationSec: timer.elapsedMs / 1000,
      repLog: latest.repLog,
    });
    trackEvent("workout_ended", {
      exercise: exerciseId,
      reps: summary.totalReps,
      duration_seconds: Math.round(timer.elapsedMs / 1000),
      form_score: summary.averageFormScore === "—" ? null : summary.averageFormScore,
    });
    saveLastSession({
      exerciseId,
      reps: summary.totalReps,
      durationSec: Math.round(timer.elapsedMs / 1000),
      averageForm: summary.averageFormScore === "—" ? null : summary.averageFormScore,
      bestDepth: bestDepth(latest.repLog),
    });
    session.stopCamera();
    router.push("/summary");
  };

  const togglePause = () => (isPaused ? session.resume() : session.pause());

  /** Switching exercise resets the tracker, reps and timer; the camera keeps running. */
  const selectExercise = (id: ExerciseId) => {
    if (id === exerciseId) return;
    trackEvent("exercise_switched", { from: exerciseId, to: id });
    const wasResting = resting;
    selectPlanExercise(id);
    session.selectExercise(id);
    resetPlanProgress();
    if (wasResting) session.resume(); // rest paused the rep loop
    timer.reset();
  };

  // Called by the session on each counted rep. When the set reaches its target,
  // start the rest, or finish the workout if it was the last set.
  function handleRepCounted(totalReps: number) {
    if (!isRunning || resting) return;
    if (!planProgress(plan, totalReps - setBaseline, completedSets).setsComplete) return;

    const done = completedSets + 1;
    setCompletedSets(done);
    if (done >= plan.setsTarget) {
      end();
      return;
    }
    session.pause(); // stop counting reps; the camera stays on
    setSetBaseline(totalReps);
    const now = performance.now();
    restTimer.reset(plan.restSeconds);
    restTimer.start(now);
    setRest(restTimer.tick(now));
  }

  const onRestTick = useEffectEvent(() => {
    const state = restTimer.tick(performance.now());
    if (state.phase === "done") finishRest(true);
    else setRest(state);
  });

  useEffect(() => {
    if (!resting) return;
    const id = setInterval(onRestTick, 250);
    return () => clearInterval(id);
  }, [resting]);

  const stats = {
    reps: progress.repsThisSet,
    repsTarget: plan.repsTarget,
    angle: snapshot.primaryAngle,
    angleLabel: exercise.angleLabel,
    consistency,
    feedback: snapshot.feedback,
    showTechnical,
    rest: rest
      ? {
          secondsLeft: rest.secondsLeft,
          totalSeconds: plan.restSeconds,
          nextSet: progress.currentSet,
          setsTarget: plan.setsTarget,
          onSkip: () => finishRest(false),
        }
      : null,
    isPaused: isPaused && !resting,
    pauseDisabled: resting,
    onTogglePause: togglePause,
    onEnd: end,
  };

  // Presentation only: reads the tracker state to pick the camera border glow.
  const cameraGlow: CameraGlow =
    resting || isPaused
      ? "idle"
      : !snapshot.tracking
        ? "lost"
        : snapshot.state !== exercise.restState
          ? "moving"
          : "idle";

  const failure = error !== null && !isLoading ? startErrorCopy(errorStage, error) : null;

  const startButton = (label: string) => (
    <button
      type="button"
      onClick={() => {
        unlockAudio(); // user click: allowed to create the audio context now
        void start();
      }}
      className={BUTTON_PRIMARY}
    >
      {label}
    </button>
  );

  return (
    <>
      <h1 className="sr-only">{exercise.label} workout</h1>
      <div className="mb-3 flex items-center justify-between gap-3 px-4 md:mb-4 md:px-0 short:mb-2">
        <div className="min-w-0 overflow-x-auto">
          <ExerciseTabs
            ids={EXERCISE_IDS}
            selected={exerciseId}
            labelFor={(id) => EXERCISES[id].label}
            onSelect={selectExercise}
            className="flex w-max"
          />
        </div>
        <SettingsMenu
          soundOn={soundOn}
          onToggleSound={() => {
            unlockAudio();
            setSoundOn((on) => !on);
          }}
          showTechnical={showTechnical}
          onToggleTechnical={() => setShowTechnical((on) => !on)}
          darkTheme={theme === "dark"}
          onToggleTheme={toggleTheme}
        />
      </div>

      <div className="min-h-0 flex-1">
        {!isRunning && (
          <div className="px-4 md:px-0">
            {isLoading ? (
              <StatusCard title="Starting camera…">Loading the pose model. This can take a few seconds.</StatusCard>
            ) : failure ? (
              <StatusCard tone="error" title={failure.title} action={startButton(failure.action)}>
                {failure.body}
              </StatusCard>
            ) : (
              <StatusCard title={`Ready for ${exercise.label.toLowerCase()}?`} action={startButton("Start camera")}>
                {exercise.instructions}
              </StatusCard>
            )}
          </div>
        )}

        {isRunning && (
            <div className="flex flex-col md:h-full short:h-full">
            {/* On a sideways phone the set count sits in the header row */}
            <div className="mb-3 flex items-center gap-3 px-4 md:mb-4 md:px-0 short:absolute short:left-1/2 short:top-0 short:mb-0 short:h-12 short:-translate-x-1/2 short:whitespace-nowrap short:px-0">
              {/* Re-keyed when a set completes: the done dots fill in with a
                  120 ms stagger. No animation at the start (0 sets done). */}
              <div key={completedSets} aria-hidden="true" className="flex gap-1.5 short:hidden">
                {Array.from({ length: plan.setsTarget }, (_, i) => (
                  <span
                    key={i}
                    className={`relative h-1.5 w-8 overflow-hidden rounded-full ${
                      i === completedSets ? "bg-ink/40 dark:bg-white/50" : "bg-black/10 dark:bg-white/10"
                    }`}
                  >
                    {i < completedSets && (
                      <span
                        className="fx-fill absolute inset-0 rounded-full bg-brand"
                        style={{ animationDelay: `${i * 120}ms` }}
                      />
                    )}
                  </span>
                ))}
              </div>
              <p aria-live="polite" className="text-base font-semibold tabular-nums">
                <span
                  key={completedSets}
                  className={`inline-block origin-left ${completedSets > 0 ? "fx-set-pulse" : ""}`}
                >
                  {resting
                    ? `Rest · Next: set ${progress.currentSet} of ${plan.setsTarget}`
                    : `Set ${progress.currentSet} of ${plan.setsTarget} · ${progress.repsThisSet} of ${plan.repsTarget} reps`}
                </span>
              </p>
            </div>
            <div className="flex min-h-0 flex-1 flex-col md:grid md:grid-cols-[minmax(0,1fr)_300px] md:gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-6 max-md:short:px-4 short:grid short:grid-cols-[minmax(0,1fr)_300px] short:grid-rows-[minmax(0,1fr)] short:gap-3">
              <div className="flex min-h-0 flex-col gap-4">
                <CameraPanel
                  videoRef={session.videoRef}
                  canvasRef={session.canvasRef}
                  tracking={snapshot.tracking}
                  trackingLabel={exercise.trackingLabel}
                  viewLabel={exercise.landmarkSide === "side" ? "Side view" : "Front view"}
                  feedback={snapshot.feedback}
                  showTechnical={showTechnical}
                  overlay={resting ? "Resting" : isPaused ? "Paused" : null}
                  glow={cameraGlow}
                  className="mx-4 h-[clamp(220px,calc(100dvh-460px),400px)] md:mx-0 md:h-auto md:min-h-0 md:flex-1 short:mx-0 short:h-auto short:min-h-0 short:flex-1"
                />
                <p className={`${CARD} hidden rounded-2xl px-5 py-4 text-base leading-normal text-zinc-600 md:block short:hidden dark:text-zinc-300`}>
                  {exercise.instructions}
                </p>
              </div>

              <StatsPanel variant="side" {...stats} />
              <StatsPanel variant="sheet" {...stats} />
            </div>
            </div>
        )}
      </div>
    </>
  );
}
