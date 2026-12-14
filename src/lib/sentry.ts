/** Sentry for the Next.js server. Empty DSN leaves it disabled. */
import * as Sentry from "@sentry/nextjs";

export function initWebSentry() {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;
  Sentry.init({ dsn, tracesSampleRate: 0 });
}
