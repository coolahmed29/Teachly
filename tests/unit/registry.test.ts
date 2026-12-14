/** Permission matrix for Phase 0 roles. */
import { describe, expect, it } from "vitest";
import { PERMISSIONS, assertCan, can } from "@/lib/authz/registry";

const roles = ["STUDENT", "TEACHER", "ORG_ADMIN", "REVIEWER", "ADMIN"] as const;

describe("registry", () => {
  it("grants every Phase 0 action to admin and only users.view to reviewers", () => {
    for (const action of PERMISSIONS) {
      expect(can({ role: "ADMIN" }, action)).toBe(true);
    }
    expect(can({ role: "REVIEWER" }, "users.view")).toBe(true);
    expect(can({ role: "REVIEWER" }, "users.edit")).toBe(false);
    expect(can({ role: "REVIEWER" }, "settings.view")).toBe(false);
    expect(can({ role: "REVIEWER" }, "audit.view")).toBe(false);
    for (const role of ["STUDENT", "TEACHER", "ORG_ADMIN"] as const) {
      for (const action of PERMISSIONS) expect(can({ role }, action)).toBe(false);
    }
  });

  it("rejects unknown actions and roles", () => {
    expect(can({ role: "ADMIN" }, "billing.refund")).toBe(false);
    expect(can({ role: "GUEST" }, "users.view")).toBe(false);
    expect(roles).toHaveLength(5);
  });

  it("throws when assertCan fails", () => {
    expect(() => assertCan({ role: "STUDENT" }, "settings.edit")).toThrow(/access/i);
    expect(() => assertCan({ role: "ADMIN" }, "audit.view")).not.toThrow();
  });
});
