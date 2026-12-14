/** HTTP status map for the API envelope. */
import { describe, expect, it } from "vitest";
import { fail, ok, statusFor } from "@/lib/api/envelope";

describe("envelope", () => {
  it("maps platform error codes to HTTP statuses", () => {
    expect(statusFor("VALIDATION")).toBe(422);
    expect(statusFor("UNAUTHENTICATED")).toBe(401);
    expect(statusFor("FORBIDDEN")).toBe(403);
    expect(statusFor("NOT_FOUND")).toBe(404);
    expect(statusFor("CONFLICT")).toBe(409);
    expect(statusFor("RATE_LIMITED")).toBe(429);
    expect(statusFor("INTERNAL")).toBe(500);
    expect(statusFor("UNKNOWN")).toBe(500);
  });

  it("wraps success and failure bodies", async () => {
    const success = await ok({ id: "1" }).json();
    expect(success).toEqual({ ok: true, data: { id: "1" } });
    const error = fail("NOT_FOUND", "We could not find that.");
    expect(error.status).toBe(404);
    expect(await error.json()).toEqual({
      ok: false,
      error: { code: "NOT_FOUND", message: "We could not find that." },
    });
  });
});
