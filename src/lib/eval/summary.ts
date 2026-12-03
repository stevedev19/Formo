import { EXERCISE_IDS, type ExerciseId } from "../exercises/registry";

/** One clip's result. Counts only: never landmarks or frames. */
export interface ClipResult {
  fileName: string;
  exercise: ExerciseId;
  expectedFull: number;
  countedFull: number;
  expectedPartial: number;
  countedPartial: number;
}

export interface ExerciseTotals {
  exercise: ExerciseId;
  clips: number;
  expectedFull: number;
  countedFull: number;
  expectedPartial: number;
  countedPartial: number;
  /**
   * Expected full reps that were counted, in percent. Worked out per clip, so extra reps in one clip
   * can't hide missed reps in another. Null when no full reps were expected.
   */
  fullPercent: number | null;
}

/** Totals per exercise, for the exercises that have results. */
export function summarize(results: readonly ClipResult[]): ExerciseTotals[] {
  return EXERCISE_IDS.flatMap((exercise) => {
    const rows = results.filter((r) => r.exercise === exercise);
    if (rows.length === 0) return [];
    const sum = (pick: (r: ClipResult) => number) => rows.reduce((total, r) => total + pick(r), 0);
    const expectedFull = sum((r) => r.expectedFull);
    const correct = sum((r) => Math.min(r.expectedFull, r.countedFull));
    return [{
      exercise,
      clips: rows.length,
      expectedFull,
      countedFull: sum((r) => r.countedFull),
      expectedPartial: sum((r) => r.expectedPartial),
      countedPartial: sum((r) => r.countedPartial),
      fullPercent: expectedFull === 0 ? null : Math.round((correct / expectedFull) * 1000) / 10,
    }];
  });
}

/** Quoted for CSV, and not runnable as a formula in a spreadsheet. */
const cell = (text: string) => `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`;

export function toCsv(results: readonly ClipResult[]): string {
  const rows = results.map((r) =>
    [cell(r.fileName), r.exercise, r.expectedFull, r.countedFull, r.expectedPartial, r.countedPartial].join(","),
  );
  return ["file_name,exercise,expected_full,counted_full,expected_partial,counted_partial", ...rows].join("\n");
}
