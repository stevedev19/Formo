"use client";

import { useEffect, useRef, useState } from "react";
import { runClip } from "@/components/eval/runClip";
import { BUTTON_PRIMARY, BUTTON_QUIET, CARD } from "@/components/ui";
import { summarize, toCsv, type ClipResult } from "@/lib/eval/summary";
import { EXERCISES, EXERCISE_IDS, type ExerciseId } from "@/lib/exercises/registry";

type Clip = {
  id: number;
  file: File;
  exercise: ExerciseId;
  expectedFull: number;
  expectedPartial: number;
  status: "queued" | "running" | "done" | "failed";
  countedFull?: number;
  countedPartial?: number;
  skippedFrames?: number;
  message?: string;
};

const FIELD = "focus-ring mt-1 block min-h-11 w-full rounded-button border border-black/20 bg-white px-3 text-ink dark:border-white/20 dark:bg-white/5 dark:text-white";
const CELL = "px-3 py-2 text-left tabular-nums";
const toCount = (value: FormDataEntryValue | null) => Math.max(0, Math.floor(Number(value) || 0));
const mark = (expected: number, counted?: number) => (counted === undefined ? "–" : expected === counted ? "Match" : "No match");

/** Development only: counts reps in recorded clips with the live app's model and trackers. */
export default function EvalScreen() {
  const [clips, setClips] = useState<Clip[]>([]);
  const [running, setRunning] = useState(false);
  const [note, setNote] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const nextId = useRef(0);

  useEffect(() => () => abortRef.current?.abort(), []);

  const patch = (id: number, change: Partial<Clip>) => setClips((all) => all.map((c) => (c.id === id ? { ...c, ...change } : c)));

  const add = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get("file");
    if (!(file instanceof File) || file.size === 0) return;
    const clip: Clip = {
      id: nextId.current++, file, exercise: data.get("exercise") as ExerciseId,
      expectedFull: toCount(data.get("full")), expectedPartial: toCount(data.get("partial")), status: "queued",
    };
    setClips((all) => [...all, clip]);
    (form.elements.namedItem("file") as HTMLInputElement).value = "";
  };

  const run = async () => {
    const video = videoRef.current;
    if (!video) return;
    const abort = (abortRef.current = new AbortController());
    setRunning(true);
    for (const clip of clips.filter((c) => c.status !== "done")) {
      patch(clip.id, { status: "running", message: undefined });
      try {
        const { full, partial, skippedFrames } = await runClip(video, clip.file, clip.exercise, abort.signal);
        patch(clip.id, { status: "done", countedFull: full, countedPartial: partial, skippedFrames });
      } catch (error) {
        if (abort.signal.aborted) {
          patch(clip.id, { status: "queued" });
          break;
        }
        patch(clip.id, { status: "failed", message: error instanceof Error ? error.message : "Failed" });
      }
    }
    setRunning(false);
  };

  const results: ClipResult[] = clips.flatMap((c) =>
    c.status === "done" && c.countedFull !== undefined && c.countedPartial !== undefined
      ? [{ fileName: c.file.name, exercise: c.exercise, expectedFull: c.expectedFull, countedFull: c.countedFull, expectedPartial: c.expectedPartial, countedPartial: c.countedPartial }]
      : [],
  );
  const copy = () => navigator.clipboard.writeText(toCsv(results)).then(() => setNote("Copied."), () => setNote("Couldn’t copy."));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Rep accuracy test</h1>
        <p className="mt-2 text-text-muted dark:text-zinc-400">
          Development only. Clips stay in this browser and use the default thresholds, without calibration. Keep this tab visible while clips play.
        </p>
      </div>

      <form onSubmit={add} className={`${CARD} grid gap-4 p-6 md:grid-cols-[2fr_1fr_1fr_1fr_auto] md:items-end`}>
        <label>Video file<input name="file" type="file" accept="video/*" required className={`${FIELD} py-2`} /></label>
        <label>Exercise
          <select name="exercise" className={FIELD}>{EXERCISE_IDS.map((id) => <option key={id} value={id}>{EXERCISES[id].label}</option>)}</select>
        </label>
        <label>Expected full reps<input name="full" type="number" min="0" step="1" required className={FIELD} /></label>
        <label>Expected partial reps<input name="partial" type="number" min="0" step="1" defaultValue="0" required className={FIELD} /></label>
        <button type="submit" className={BUTTON_QUIET}>Add clip</button>
      </form>

      <video ref={videoRef} playsInline muted aria-label="Clip being tested" className="aspect-video w-full max-w-xl rounded-card bg-camera object-contain" />

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={run} disabled={running || !clips.some((c) => c.status !== "done")} className={BUTTON_PRIMARY}>Run queue</button>
        <button type="button" onClick={() => abortRef.current?.abort()} disabled={!running} className={BUTTON_QUIET}>Stop</button>
        <button type="button" onClick={copy} disabled={results.length === 0} className={BUTTON_QUIET}>Copy results as CSV</button>
        <p role="status">{note}</p>
      </div>

      {clips.length > 0 && (
        <div className={`${CARD} overflow-x-auto p-4`}>
          <table className="w-full text-sm">
            <caption className="pb-2 text-left text-base font-semibold">Clips</caption>
            <thead><tr>{["File", "Exercise", "Full expected", "Full counted", "Full", "Partial expected", "Partial counted", "Partial", "Skipped frames", "Status"].map((h) => <th key={h} scope="col" className={CELL}>{h}</th>)}</tr></thead>
            <tbody>
              {clips.map((c) => (
                <tr key={c.id} className="border-t border-line dark:border-white/8">
                  <td className={CELL}>{c.file.name}</td>
                  <td className={CELL}>{EXERCISES[c.exercise].label}</td>
                  <td className={CELL}>{c.expectedFull}</td>
                  <td className={CELL}>{c.countedFull ?? "–"}</td>
                  <td className={CELL}>{mark(c.expectedFull, c.countedFull)}</td>
                  <td className={CELL}>{c.expectedPartial}</td>
                  <td className={CELL}>{c.countedPartial ?? "–"}</td>
                  <td className={CELL}>{mark(c.expectedPartial, c.countedPartial)}</td>
                  <td className={CELL}>{c.skippedFrames ?? "–"}</td>
                  <td className={CELL}>{c.message ?? c.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {results.length > 0 && !running && (
        <div className={`${CARD} overflow-x-auto p-4`}>
          <table className="w-full text-sm">
            <caption className="pb-2 text-left text-base font-semibold">Totals</caption>
            <thead><tr>{["Exercise", "Clips", "Full expected", "Full counted", "Full counted correctly", "Partial expected", "Partial counted"].map((h) => <th key={h} scope="col" className={CELL}>{h}</th>)}</tr></thead>
            <tbody>
              {summarize(results).map((t) => (
                <tr key={t.exercise} className="border-t border-line dark:border-white/8">
                  <td className={CELL}>{EXERCISES[t.exercise].label}</td>
                  <td className={CELL}>{t.clips}</td>
                  <td className={CELL}>{t.expectedFull}</td>
                  <td className={CELL}>{t.countedFull}</td>
                  <td className={CELL}>{t.fullPercent === null ? "–" : `${t.fullPercent}%`}</td>
                  <td className={CELL}>{t.expectedPartial}</td>
                  <td className={CELL}>{t.countedPartial}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
