/** Safe post-login path. Only same-site relative URLs are honored. */
import type { Role } from "@/lib/authz/registry";

export function landingPath(role: Role | string, next?: string | null) {
  if (next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\")) return next;
  if (role === "TEACHER") return "/teacher";
  if (role === "ADMIN" || role === "REVIEWER") return "/admin";
  if (role === "ORG_ADMIN") return "/onboarding";
  return "/student";
}

export function authErrorMessage(error: unknown, fallback: string) {
  const value = error as { message?: unknown; error?: { message?: unknown } } | null;
  if (typeof value?.message === "string" && value.message) return value.message;
  if (typeof value?.error?.message === "string" && value.error.message) return value.error.message;
  return fallback;
}
