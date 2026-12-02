/** The workout page publishes its session time here so the shared header can show it. */
export interface SessionClock {
  elapsedSeconds: number;
  running: boolean;
}

const IDLE: SessionClock = { elapsedSeconds: 0, running: false };
let current = IDLE;
const listeners = new Set<() => void>();

export function publishClock(next: SessionClock) {
  if (next.elapsedSeconds === current.elapsedSeconds && next.running === current.running) return;
  current = next;
  listeners.forEach((listener) => listener());
}
export const resetClock = () => publishClock(IDLE);
export const readClock = () => current;
export const readServerClock = () => IDLE;
export function subscribeClock(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
