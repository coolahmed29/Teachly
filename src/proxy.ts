/** Next.js proxy: headers, origin, auth-route limits, and portal redirects. */
import { NextResponse, type NextRequest } from "next/server";
import { applySecurityHeaders, originBlocked, redirectToSignIn } from "@/lib/middleware";
import { consumeRateLimit, limitForPath } from "@/lib/rateLimit";
import { errors } from "@/lib/messages";
import { fail } from "@/lib/api/envelope";
import { AppError } from "@/lib/api/errors";
import { logger } from "@/lib/log";

export async function proxy(request: NextRequest) {
  const blocked = originBlocked(request);
  if (blocked) return applySecurityHeaders(blocked);
  if (request.nextUrl.pathname.startsWith("/api/auth")) {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const rule = limitForPath(request.nextUrl.pathname);
    try {
      await consumeRateLimit(`${ip}:${request.nextUrl.pathname}`, rule.limit, rule.windowMs);
    } catch (error) {
      if (error instanceof AppError && error.code === "RATE_LIMITED") {
        return applySecurityHeaders(fail("RATE_LIMITED", errors.RATE_LIMITED));
      }
      logger.error({ err: error }, "rate limit check failed");
    }
  }
  const redirect = redirectToSignIn(request);
  if (redirect) return applySecurityHeaders(redirect);
  const headers = new Headers(request.headers);
  headers.set("x-pathname", request.nextUrl.pathname);
  return applySecurityHeaders(NextResponse.next({ request: { headers } }));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|brand/).*)"],
};
