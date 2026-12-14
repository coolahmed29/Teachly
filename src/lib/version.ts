/** Optimistic version check. A no-op update does not bump the version. */
import { AppError } from "@/lib/api/errors";
import { errors } from "@/lib/messages";

export function assertVersion(current: number, incoming: number) {
  if (current !== incoming) throw new AppError("CONFLICT", errors.CONFLICT);
}

export function isUnchanged(current: Record<string, unknown>, patch: Record<string, unknown>) {
  return Object.entries(patch).every(([key, value]) => Object.is(current[key], value));
}
