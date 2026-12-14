/** Suspend an approved teacher. Admin only. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { suspendTeacher } from "@/features/teacher/reviewService";
import { suspendSchema } from "@/features/teacher/schema";

export const POST = withAuth(
  async ({ user, params, body, ip }) => ok(await suspendTeacher(user!, params.teacherId!, body.reason, ip)),
  { perm: "teacher_review.approve", body: suspendSchema },
);
