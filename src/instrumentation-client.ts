// Browser-side Sentry. Loaded by Next.js before the app becomes interactive.
// No Replay integration is added, so session replay is off regardless of sample rates.
import * as Sentry from "@sentry/nextjs";
import { sentryOptions } from "@/lib/monitoring/sentryOptions";

Sentry.init(sentryOptions);
