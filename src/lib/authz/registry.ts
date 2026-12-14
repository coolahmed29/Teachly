/** Role grants. Admin-only actions never leak to other roles. */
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
  "teacher_profile.view",
  "teacher_profile.edit",
  "offers.view",
  "offers.create",
  "offers.edit",
  "availability.view",
  "availability.edit",
  "lessons.view",
  "lessons.report",
  "earnings.view",
  "earnings.export",
  "payouts.request",
  "teacher_review.view",
  "teacher_review.approve",
  "payouts_admin.view",
  "payouts_admin.process",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const adminOnly = new Set<Permission>([
  "users.edit",
  "settings.view",
  "settings.edit",
  "audit.view",
  "payouts_admin.view",
  "payouts_admin.process",
]);

const teacherOwn: Permission[] = [
  "teacher_profile.view",
  "teacher_profile.edit",
  "offers.view",
  "offers.create",
  "offers.edit",
  "availability.view",
  "availability.edit",
  "lessons.view",
  "lessons.report",
  "earnings.view",
  "earnings.export",
  "payouts.request",
];

const grants: Record<Role, ReadonlySet<Permission>> = {
  ADMIN: new Set(PERMISSIONS),
  REVIEWER: new Set<Permission>(["users.view", "teacher_review.view", "teacher_review.approve"]),
  STUDENT: new Set(),
  TEACHER: new Set(teacherOwn),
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
