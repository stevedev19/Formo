/**
 * Tiny Web Audio beep, so no audio file is needed. Browsers only allow audio
 * after a user gesture: call `unlockAudio()` from a click handler first;
 * `playBeep()` stays silent until then.
 */

let context: AudioContext | null = null;

export function unlockAudio(): void {
  if (typeof window === "undefined" || typeof window.AudioContext === "undefined") return;
  context ??= new window.AudioContext();
  if (context.state === "suspended") void context.resume();
}

/** Two short soft tones (~0.3 s total). No-op if audio hasn't been unlocked. */
export function playBeep(): void {
  if (!context || context.state !== "running") return;
  const start = context.currentTime;
  [880, 1175].forEach((frequency, i) => {
    const t = start + i * 0.16;
    const osc = context!.createOscillator();
    const gain = context!.createGain();
    osc.type = "sine";
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.2, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    osc.connect(gain).connect(context!.destination);
    osc.start(t);
    osc.stop(t + 0.15);
  });
}
