/** Role grants for Phase 0 modules. Admin-only actions never leak to other roles. */
import { AppError } from "@/lib/api/errors";
import { errors } from "@/lib/messages";

export const ROLES = ["STUDENT", "TEACHER", "ORG_ADMIN", "REVIEWER", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  "users.view",
  "users.edit",
  "settings.view",
  "settings.edit",
  "audit.view",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const adminOnly = new Set<Permission>(["users.edit", "settings.view", "settings.edit", "audit.view"]);

const grants: Record<Role, ReadonlySet<Permission>> = {
  ADMIN: new Set(PERMISSIONS),
  REVIEWER: new Set<Permission>(["users.view"]),
  STUDENT: new Set(),
  TEACHER: new Set(),
  ORG_ADMIN: new Set(),
};

export function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value);
}

export function isPermission(value: string): value is Permission {
  return (PERMISSIONS as readonly string[]).includes(value);
}

export function can(user: { role: string }, action: string): boolean {
  if (!isRole(user.role) || !isPermission(action)) return false;
  if (adminOnly.has(action) && user.role !== "ADMIN") return false;
  return grants[user.role].has(action);
}

export function assertCan(user: { role: string }, action: string) {
  if (!can(user, action)) throw new AppError("FORBIDDEN", errors.FORBIDDEN);
}
