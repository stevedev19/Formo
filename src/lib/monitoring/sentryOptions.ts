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
  // Collect nothing beyond the error itself. Sentry 11 ignores sendDefaultPii and
  // collects all of this by default, including request bodies and AI inputs (food photos).
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
    graphQL: { document: false, variables: false },
    genAI: { inputs: false, outputs: false },
    mcp: { inputs: false, outputs: false },
    databaseQueryData: false,
    queues: false,
    stackFrameVariables: false,
  },
  beforeSend: <E extends FilterableEvent>(event: E): E | null => {
    const kept = filterSentryEvent(event);
    return kept && scrubFood(kept);
  },
  beforeSendSpan: <S>(span: S): S => scrubFood(span),
};
