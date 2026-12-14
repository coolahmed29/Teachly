/** Permission matrix for platform roles. */
import { describe, expect, it } from "vitest";
import { PERMISSIONS, assertCan, can } from "@/lib/authz/registry";

const roles = ["STUDENT", "TEACHER", "ORG_ADMIN", "REVIEWER", "ADMIN"] as const;
const phase0 = ["users.view", "users.edit", "settings.view", "settings.edit", "audit.view"] as const;

describe("registry", () => {
  it("grants every action to admin and review access to reviewers", () => {
    for (const action of PERMISSIONS) {
      expect(can({ role: "ADMIN" }, action)).toBe(true);
    }
    expect(can({ role: "REVIEWER" }, "users.view")).toBe(true);
    expect(can({ role: "REVIEWER" }, "teacher_review.view")).toBe(true);
    expect(can({ role: "REVIEWER" }, "teacher_review.approve")).toBe(true);
    expect(can({ role: "REVIEWER" }, "users.edit")).toBe(false);
    expect(can({ role: "REVIEWER" }, "settings.view")).toBe(false);
    expect(can({ role: "REVIEWER" }, "audit.view")).toBe(false);
    expect(can({ role: "REVIEWER" }, "earnings.view")).toBe(false);
    expect(can({ role: "REVIEWER" }, "payouts.request")).toBe(false);
    expect(can({ role: "REVIEWER" }, "payouts_admin.process")).toBe(false);
    for (const role of ["STUDENT", "ORG_ADMIN"] as const) {
      for (const action of PERMISSIONS) expect(can({ role }, action)).toBe(false);
    }
    for (const action of phase0) expect(can({ role: "TEACHER" }, action)).toBe(false);
    expect(can({ role: "TEACHER" }, "teacher_profile.edit")).toBe(true);
    expect(can({ role: "TEACHER" }, "payouts_admin.view")).toBe(false);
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
