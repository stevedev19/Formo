"use client";

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type ChangeEvent } from "react";
import { Camera, Image as ImageIcon, RotateCcw, Zap } from "lucide-react";
import ScanResultRow from "@/components/food/ScanResultRow";
import { BUTTON_PRIMARY, BUTTON_QUIET } from "@/components/ui";
import { fileToPhoto, toPhoto, type Photo } from "@/lib/nutrition/photo";
import { tagPosition, type ScannedFood, type ScanResponse } from "@/lib/nutrition/scan";

type State =
  | { phase: "idle" | "starting" | "live" }
  | { phase: "photo" | "sending"; photo: Photo }
  | { phase: "result"; photo: Photo; foods: ScannedFood[] };

const FRAME_ASPECT = 3 / 4;
const FAILED = "Photo scanning isn’t available right now. You can search for the food instead.";
const NO_CAMERA = "Your camera isn’t available. Allow it for this site, or choose a photo instead.";
const BAD_PHOTO = "That photo couldn’t be opened. Try a JPEG or PNG.";

const ROUND = "focus-ring flex h-14 w-14 items-center justify-center rounded-full bg-surface-base/80 text-white";

/** `torch` isn't in the DOM types yet, and some browsers lack getCapabilities. */
const hasTorch = (track: MediaStreamTrack) =>
  Boolean((track.getCapabilities?.() as { torch?: boolean } | undefined)?.torch);

type FoodScannerProps = { onAdd: (food: ScannedFood, name: string, grams: number) => void };

/** Two buttons; the camera or photo opens under them. */
export default function FoodScanner({ onAdd }: FoodScannerProps) {
  const [state, setState] = useState<State>({ phase: "idle" });
  const [problem, setProblem] = useState<string | null>(null);
  const [torch, setTorch] = useState<"none" | "off" | "on">("none");
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const requestRef = useRef<AbortController | null>(null);
  /** Goes up whenever the camera should be off, so a slow start knows it's stale. */
  const turnRef = useRef(0);
  const resultsRef = useRef<HTMLHeadingElement>(null);

  const photoUrl = "photo" in state ? state.photo.url : null;
  useEffect(() => () => { if (photoUrl) URL.revokeObjectURL(photoUrl); }, [photoUrl]);

  const stopCamera = () => {
    turnRef.current++;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setTorch("none");
  };
  const reset = () => {
    stopCamera();
    requestRef.current?.abort();
    setProblem(null);
    setState({ phase: "idle" });
  };

  // Next keeps this page alive but hidden after navigation: the camera goes off here too.
  const onHide = useEffectEvent(reset);
  useLayoutEffect(() => () => onHide(), []);
  useEffect(() => {
    const stopWhenHidden = () => { if (document.hidden && streamRef.current) reset(); };
    document.addEventListener("visibilitychange", stopWhenHidden);
    return () => document.removeEventListener("visibilitychange", stopWhenHidden);
  });
  useEffect(() => {
    if (state.phase === "result") resultsRef.current?.focus();
  }, [state.phase]);

  const startCamera = async () => {
    reset();
    const turn = turnRef.current;
    setState({ phase: "starting" });
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 1280 } },
        audio: false,
      });
      if (turn !== turnRef.current || !videoRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      setTorch(hasTorch(stream.getVideoTracks()[0]) ? "off" : "none");
      setState({ phase: "live" });
      await videoRef.current.play();
    } catch {
      if (turn !== turnRef.current) return;
      reset();
      setProblem(NO_CAMERA);
    }
  };

  const toggleTorch = async () => {
    const on = torch !== "on";
    try {
      await streamRef.current?.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] });
      setTorch(on ? "on" : "off");
    } catch {
      setTorch("none");
    }
  };

  const takePhoto = async () => {
    const video = videoRef.current;
    if (!video) return;
    const turn = turnRef.current;
    try {
      const photo = await toPhoto(video, video.videoWidth, video.videoHeight);
      if (turn !== turnRef.current) return URL.revokeObjectURL(photo.url);
      stopCamera();
      setState({ phase: "photo", photo });
    } catch {
      setProblem("The camera isn’t ready yet. Try again in a second.");
    }
  };

  const choosePhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // the same file can be chosen again
    if (!file) return;
    reset();
    const turn = turnRef.current;
    try {
      const photo = await fileToPhoto(file);
      if (turn !== turnRef.current) return URL.revokeObjectURL(photo.url);
      setState({ phase: "photo", photo });
    } catch {
      setProblem(BAD_PHOTO);
    }
  };

  const analyze = async (photo: Photo) => {
    const request = new AbortController();
    requestRef.current = request;
    setProblem(null);
    setState({ phase: "sending", photo });
    let result: ScanResponse = { foods: [], message: FAILED };
    try {
      const response = await fetch("/api/food/scan", {
        method: "POST",
        headers: { "Content-Type": "image/jpeg" },
        body: photo.blob,
        signal: request.signal,
      });
      result = (await response.json()) as ScanResponse;
    } catch {
      // Keeps the friendly message.
    }
    if (request.signal.aborted) return;
    if (result.message || result.foods.length === 0) {
      setProblem(result.message ?? "No food was recognised. Try a clearer photo, or search instead.");
      setState({ phase: "photo", photo });
    } else {
      setState({ phase: "result", photo, foods: result.foods });
    }
  };

  const camera = state.phase === "starting" || state.phase === "live";
  return (
    <div>
      {state.phase === "idle" && (
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={startCamera} className={`${BUTTON_QUIET} flex items-center gap-2`}><Camera aria-hidden="true" className="h-5 w-5" />Scan food</button>
          <button type="button" onClick={() => fileRef.current?.click()} className={`${BUTTON_QUIET} flex items-center gap-2`}><ImageIcon aria-hidden="true" className="h-5 w-5" />Choose photo</button>
        </div>
      )}
      {state.phase === "idle" && problem && <p role="alert" className="mt-3 text-sm font-semibold">{problem}</p>}
      <input ref={fileRef} type="file" accept="image/*" hidden aria-label="Food photo" onChange={choosePhoto} />

      {/* Stays mounted: the video element must exist before the camera starts. */}
      <section aria-label="Food scanner" hidden={state.phase === "idle"} className="relative mx-auto aspect-[3/4] w-full max-w-[460px] overflow-hidden rounded-card bg-camera">
        <video ref={videoRef} playsInline muted aria-label="Camera view" className={`absolute inset-0 h-full w-full bg-camera object-cover ${camera ? "" : "hidden"}`} />
        {/* A local blob: next/image has nothing to optimise. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {photoUrl && <img src={photoUrl} alt="Your food photo" className="absolute inset-0 h-full w-full object-cover" />}
        {state.phase !== "result" && <Corners />}

        {state.phase === "result" &&
          state.foods.slice(0, 5).map((food, i) => {
            const { left, top } = tagPosition(food, state.photo.aspect, FRAME_ASPECT);
            return (
              <div key={i} aria-hidden="true" style={{ left: `${left}%`, top: `${top}%` }} className="absolute max-w-[40%] -translate-x-1/2 -translate-y-1/2 rounded-button bg-white px-3 py-1.5 text-ink shadow-float">
                <p className="text-base font-semibold leading-tight tabular-nums">≈ {Math.round((food.kcalPer100g * food.grams) / 100)}</p>
                <p className="truncate text-sm leading-tight text-text-muted">{food.name}</p>
              </div>
            );
          })}

        <div className="absolute inset-x-0 bottom-0 bg-surface-base/85 p-4 text-white">
          {state.phase !== "idle" && problem && <p role="alert" className="mb-3 text-center text-sm">{problem}</p>}
          {state.phase === "starting" && (
            <div className="flex items-center justify-between gap-3">
              <p role="status">Starting camera…</p>
              <button type="button" onClick={reset} className={BUTTON_QUIET}>Cancel</button>
            </div>
          )}
          {state.phase === "live" && (
            <>
              <div className="grid grid-cols-3 items-center justify-items-center">
                <button type="button" aria-label="Choose a photo" onClick={() => fileRef.current?.click()} className={ROUND}><ImageIcon aria-hidden="true" className="h-6 w-6" /></button>
                <button type="button" aria-label="Take photo" onClick={takePhoto} className="focus-ring flex h-20 w-20 items-center justify-center rounded-full border-4 border-white">
                  <span className="h-16 w-16 rounded-full bg-white" />
                </button>
                {torch !== "none" && (
                  <button type="button" aria-label="Flash" aria-pressed={torch === "on"} onClick={toggleTorch} className={`${ROUND} ${torch === "on" ? "border-2 border-white" : ""}`}><Zap aria-hidden="true" className="h-6 w-6" /></button>
                )}
              </div>
              <button type="button" onClick={reset} className="focus-ring mx-auto mt-2 block min-h-11 rounded px-3 text-sm underline underline-offset-4">Turn camera off</button>
            </>
          )}
          {state.phase === "photo" && (
            <>
              <p className="mb-3 text-center text-sm">Analyzing sends this photo to our server and to Anthropic’s AI. Keep people out of the picture.</p>
              <div className="flex flex-wrap justify-center gap-3">
                <button type="button" onClick={reset} className={BUTTON_QUIET}>Discard</button>
                <button type="button" onClick={() => analyze(state.photo)} className={BUTTON_PRIMARY}>Analyze photo</button>
              </div>
            </>
          )}
          {state.phase === "sending" && (
            <div className="flex items-center justify-between gap-3">
              <p role="status">Looking at your food…</p>
              <button type="button" onClick={reset} className={BUTTON_QUIET}>Cancel</button>
            </div>
          )}
          {state.phase === "result" && (
            <button type="button" onClick={reset} className={`${BUTTON_QUIET} flex w-full items-center justify-center gap-2`}><RotateCcw aria-hidden="true" className="h-5 w-5" />Scan again</button>
          )}
        </div>
      </section>

      {state.phase === "result" && (
        <section aria-labelledby="results-heading" className="mt-5">
          <h3 ref={resultsRef} tabIndex={-1} id="results-heading" className="text-xl font-bold tracking-tight outline-none">Check before adding</h3>
          <p className="mt-1 text-sm leading-normal text-text-muted dark:text-zinc-400">
            AI guesses from your photo. Names, amounts and calories can be well off, so correct them first. Don’t use this to check for allergens.
          </p>
          <ul className="mt-2">
            {state.foods.map((food, i) => (
              <ScanResultRow key={i} food={food} onAdd={(name, grams) => onAdd(food, name, grams)} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Corners() {
  return (
    <svg viewBox="0 0 300 400" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
      <path d="M62 40 H44 Q28 40 28 56 V88 M238 40 H256 Q272 40 272 56 V88 M62 280 H44 Q28 280 28 264 V232 M238 280 H256 Q272 280 272 264 V232" fill="none" stroke="white" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
