/** Sentry for the background worker, including dead-letter reports. */
import * as Sentry from "@sentry/node";
import { logger } from "@/lib/log";

export function initWorkerSentry() {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;
  Sentry.init({ dsn, tracesSampleRate: 0 });
}

export function captureDeadLetter(payload: unknown) {
  logger.error({ payload }, "dead letter");
  if (process.env.SENTRY_DSN) Sentry.captureMessage("dead letter", { extra: { payload } });
}
