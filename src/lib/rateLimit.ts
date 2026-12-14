/** Postgres token bucket keyed by caller and route. */
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/errors";
import { errors } from "@/lib/messages";

export function limitForPath(pathname: string) {
  if (pathname.startsWith("/api/auth")) return { limit: 10, windowMs: 60_000 };
  if (pathname.includes("/files") || pathname.includes("/upload")) return { limit: 30, windowMs: 60_000 };
  return { limit: 120, windowMs: 60_000 };
}

export async function consumeRateLimit(bucketKey: string, limit: number, windowMs: number) {
  const now = new Date();
  await prisma.$transaction(async (tx) => {
    const row = await tx.rateLimitBucket.findUnique({ where: { bucketKey } });
    let tokens = limit;
    if (row) {
      const elapsed = Math.max(0, now.getTime() - row.updatedAt.getTime());
      tokens = Math.min(limit, row.tokens + (elapsed / windowMs) * limit);
    }
    if (tokens < 1) throw new AppError("RATE_LIMITED", errors.RATE_LIMITED);
    await tx.rateLimitBucket.upsert({
      where: { bucketKey },
      create: { bucketKey, tokens: tokens - 1 },
      update: { tokens: tokens - 1 },
    });
  });
}
