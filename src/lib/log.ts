/** Pino logger that can bind a request id. */
import pino from "pino";

export const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
});

export function logWithRequest(requestId: string) {
  return logger.child({ requestId });
}
