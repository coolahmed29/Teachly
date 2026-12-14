/** Own-teacher access: another teacher is hidden, other roles are forbidden. */
import { AppError } from "@/lib/api/errors";
import { assertCan, can } from "@/lib/authz/registry";
import { errors } from "@/lib/messages";

export function assertTeacherResource(user: { id: string; role: string }, action: string, ownerId: string) {
  if (user.role === "STUDENT" || user.role === "ORG_ADMIN") {
    throw new AppError("FORBIDDEN", errors.FORBIDDEN);
  }
  if (user.role === "TEACHER") {
    if (!can(user, action)) throw new AppError("FORBIDDEN", errors.FORBIDDEN);
    if (user.id !== ownerId) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
    return;
  }
  assertCan(user, action);
}
