/**
 * Privacy filter for Sentry events (used as `beforeSend`).
 *
 * Drops the whole event if its breadcrumbs, extra data or custom contexts
 * contain any field whose name mentions landmarks, video or images. Pose
 * data and camera frames must never leave the browser.
 *
 * Only these user-controlled areas are scanned. Sentry's own `debug_meta.images`
 * (symbolication metadata) is deliberately not scanned, or every event would drop.
 */

export const SENSITIVE_KEY_PATTERN = /landmark|video|image/i;
const MAX_DEPTH = 6;

/** The subset of a Sentry event this filter inspects. */
export interface FilterableEvent {
  extra?: Record<string, unknown>;
  contexts?: Record<string, unknown>;
  breadcrumbs?: { data?: Record<string, unknown> }[];
}

export function containsSensitiveKey(value: unknown, depth = 0): boolean {
  if (depth > MAX_DEPTH || value === null || typeof value !== "object") return false;
  if (Array.isArray(value)) return value.some((item) => containsSensitiveKey(item, depth + 1));
  return Object.entries(value).some(
    ([key, child]) => SENSITIVE_KEY_PATTERN.test(key) || containsSensitiveKey(child, depth + 1)
  );
}

export function filterSentryEvent<E extends FilterableEvent>(event: E): E | null {
  if (containsSensitiveKey(event.extra)) return null;
  if (containsSensitiveKey(event.contexts)) return null;
  if (event.breadcrumbs?.some((crumb) => containsSensitiveKey(crumb.data))) return null;
  return event;
}
