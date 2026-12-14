/** Security headers, origin checks, and portal sign-in redirects. */
import { NextResponse, type NextRequest } from "next/server";
import { errors } from "@/lib/messages";
import { fail } from "@/lib/api/envelope";

const PROTECTED = [/^\/teacher(?:\/|$)/, /^\/student(?:\/|$)/, /^\/admin(?:\/|$)/, /^\/onboarding(?:\/|$)/];

export function applySecurityHeaders(response: Response) {
  const headers = response.headers;
  headers.set(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'",
  );
  headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  headers.set("X-Frame-Options", "SAMEORIGIN");
  return response;
}

export function originBlocked(request: NextRequest) {
  const method = request.method.toUpperCase();
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(method)) return null;
  const origin = request.headers.get("origin");
  if (!origin) return null;
  const allowed = new URL(process.env.APP_URL ?? "http://localhost:3000");
  let host = "";
  try {
    host = new URL(origin).host;
  } catch {
    host = "";
  }
  if (host === allowed.host) return null;
  return fail("FORBIDDEN", errors.ORIGIN);
}

export function redirectToSignIn(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (!PROTECTED.some((pattern) => pattern.test(pathname))) return null;
  const signedIn = request.cookies.getAll().some((cookie) => cookie.name.includes("session_token"));
  if (signedIn) return null;
  const url = request.nextUrl.clone();
  url.pathname = "/sign-in";
  url.search = `?next=${encodeURIComponent(`${pathname}${search}`)}`;
  return NextResponse.redirect(url);
}
