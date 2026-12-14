/** Session, permission, validation, and idempotency wrapper for route handlers. */
import { createHash } from "node:crypto";
import { ZodError, type ZodType } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/errors";
import { fail } from "@/lib/api/envelope";
import { errors } from "@/lib/messages";
import { assertCan, type Permission, type Role } from "@/lib/authz/registry";
import { consumeRateLimit, limitForPath } from "@/lib/rateLimit";
import { logWithRequest } from "@/lib/log";

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  status: "ACTIVE" | "SUSPENDED";
  timezone: string;
  version: number;
};

export type HandlerContext<TBody, TQuery> = {
  req: Request;
  user: AuthUser | null;
  body: TBody;
  query: TQuery;
  params: Record<string, string>;
  ip: string;
  requestId: string;
};

type Options<TBody, TQuery> = {
  perm?: Permission;
  public?: boolean;
  rateLimit?: { limit: number; windowMs: number };
  body?: ZodType<TBody>;
  query?: ZodType<TQuery>;
};

export function assertOwner(actorId: string, ownerId: string) {
  if (actorId !== ownerId) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
}

function requestHash(body: unknown) {
  return createHash("sha256").update(JSON.stringify(body ?? null)).digest("hex");
}

function isUnique(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && (error as { code: string }).code === "P2002";
}

function clientIp(req: Request) {
  return (req.headers.get("x-forwarded-for") ?? "unknown").split(",")[0]!.trim() || "unknown";
}

export function withAuth<TBody = undefined, TQuery = undefined>(
  handler: (ctx: HandlerContext<TBody, TQuery>) => Promise<Response>,
  options: Options<TBody, TQuery> = {},
) {
  return async (req: Request, routeCtx?: { params?: Promise<Record<string, string>> }) => {
    const requestId = req.headers.get("x-request-id") ?? crypto.randomUUID();
    const log = logWithRequest(requestId);
    const url = new URL(req.url);
    const ip = clientIp(req);
    try {
      const rule = options.rateLimit ?? limitForPath(url.pathname);
      await consumeRateLimit(`${ip}:${url.pathname}`, rule.limit, rule.windowMs);
      const user = options.public ? null : await requireUser(req, options.perm);
      const params = routeCtx?.params ? await routeCtx.params : {};
      const query = options.query
        ? options.query.parse(Object.fromEntries(url.searchParams.entries()))
        : (undefined as TQuery);
      const raw = await readBody(req);
      if ((req.method === "POST" || req.method === "PATCH") && user) {
        const replay = await replayOrStore(req, url.pathname, user.id, raw, async (body) =>
          handler({ req, user, body: body as TBody, query, params, ip, requestId }),
          options.body,
        );
        if (replay) return replay;
      }
      const body = options.body && req.method !== "GET" && req.method !== "HEAD"
        ? options.body.parse(raw ?? {})
        : (raw as TBody);
      return await handler({ req, user, body, query, params, ip, requestId });
    } catch (error) {
      if (!(error instanceof AppError) && !(error instanceof ZodError)) log.error({ err: error }, "request failed");
      if (error instanceof ZodError) {
        const fields: Record<string, string> = {};
        for (const issue of error.issues) {
          const key = issue.path.join(".") || "body";
          if (!fields[key]) fields[key] = issue.message;
        }
        return fail("VALIDATION", errors.VALIDATION, { fields });
      }
      if (error instanceof AppError) return fail(error.code, error.message, { fields: error.fields, meta: error.meta });
      return fail("INTERNAL", errors.INTERNAL);
    }
  };
}

async function requireUser(req: Request, perm?: Permission): Promise<AuthUser> {
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session?.user) throw new AppError("UNAUTHENTICATED", errors.UNAUTHENTICATED);
  const row = session.user as AuthUser;
  if (row.status === "SUSPENDED") throw new AppError("FORBIDDEN", errors.SUSPENDED);
  if (perm) assertCan(row, perm);
  return row;
}

async function readBody(req: Request) {
  if (req.method === "GET" || req.method === "HEAD") return undefined;
  const text = await req.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new AppError("VALIDATION", errors.INVALID_JSON, { fields: { body: errors.INVALID_JSON } });
  }
}

async function replayOrStore(
  req: Request,
  route: string,
  userId: string,
  raw: unknown,
  run: (body: unknown) => Promise<Response>,
  schema?: ZodType,
) {
  const key = req.headers.get("idempotency-key");
  if (!key) return null;
  const hash = requestHash(raw);
  const existing = await prisma.idempotencyKey.findUnique({ where: { key_userId: { key, userId } } });
  if (existing) {
    if (existing.requestHash !== hash) throw new AppError("VALIDATION", errors.IDEMPOTENCY_MISMATCH);
    return Response.json(existing.response, { status: existing.statusCode });
  }
  const body = schema ? schema.parse(raw ?? {}) : raw;
  const response = await run(body);
  const statusCode = response.status;
  const payload = (await response.clone().json()) as object;
  try {
    await prisma.idempotencyKey.create({
      data: { key, userId, route, requestHash: hash, response: payload, statusCode },
    });
  } catch (error) {
    if (!isUnique(error)) throw error;
    const winner = await prisma.idempotencyKey.findUnique({ where: { key_userId: { key, userId } } });
    if (winner) return Response.json(winner.response, { status: winner.statusCode });
  }
  return Response.json(payload, { status: statusCode });
}
