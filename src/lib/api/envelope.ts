/** JSON success and error envelopes, with the platform HTTP status map. */
import { AppError } from "@/lib/api/errors";

const STATUS: Record<string, number> = {
  VALIDATION: 422,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  RATE_LIMITED: 429,
  INTERNAL: 500,
  POLICIES_REQUIRED: 422,
  COMMISSION_ACK_REQUIRED: 422,
  EMAIL_IN_USE: 409,
  TEACHER_PROFILE_INCOMPLETE: 422,
  SUBJECT_INACTIVE: 422,
  TEST_ATTEMPTS_EXHAUSTED: 422,
  TEST_DEADLINE_PASSED: 422,
  TEST_REQUIRED: 422,
  INVALID_TRANSITION: 409,
  OFFER_PRICE_RANGE: 422,
  OFFER_LIMIT: 409,
  OFFER_HAS_UPCOMING_LESSONS: 409,
  SLOT_UNAVAILABLE: 422,
  MEET_UNAVAILABLE: 409,
  LESSON_NOT_ENDED: 422,
  REPORT_EXISTS: 409,
  PAYOUT_ACCOUNT_REQUIRED: 422,
  PAYOUT_BELOW_MINIMUM: 422,
  PAYOUT_EXCEEDS_BALANCE: 422,
  PAYOUT_ALREADY_REQUESTED: 409,
  PAYOUT_PENDING_LOCK: 409,
};

export function statusFor(code: string): number {
  return STATUS[code] ?? 500;
}

export function ok<T>(data: T, status = 200) {
  return Response.json({ ok: true as const, data }, { status });
}

export function fail(
  code: string,
  message: string,
  extra?: { fields?: Record<string, string>; meta?: Record<string, unknown> },
) {
  const error: { code: string; message: string; fields?: Record<string, string>; meta?: Record<string, unknown> } = {
    code,
    message,
  };
  if (extra?.fields) error.fields = extra.fields;
  if (extra?.meta) error.meta = extra.meta;
  return Response.json({ ok: false as const, error }, { status: statusFor(code) });
}

export function fromError(error: unknown) {
  if (error instanceof AppError) return fail(error.code, error.message, { fields: error.fields, meta: error.meta });
  return fail("INTERNAL", "Something went wrong. Try again.");
}
