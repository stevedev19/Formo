import { scrubFood } from "./scrubFood";
import { filterSentryEvent, type FilterableEvent } from "./sentryFilter";

/** Sentry options shared by the browser, server and edge runtimes. */
export const sentryOptions = {
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  // No DSN (local dev, CI) → SDK stays off.
  enabled: Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN),
  tracesSampleRate: 0.1,
  // No session replays: they could capture the camera view.
  replaysSessionSampleRate: 0,
  replaysOnErrorSampleRate: 0,
  // Don't attach IP addresses, cookies or user identifiers.
  sendDefaultPii: false,
  beforeSend: <E extends FilterableEvent>(event: E): E | null => {
    const kept = filterSentryEvent(event);
    return kept && scrubFood(kept);
  },
  beforeSendSpan: <S>(span: S): S => scrubFood(span),
};
