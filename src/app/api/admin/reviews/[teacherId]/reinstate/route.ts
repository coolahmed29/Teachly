/** Return a suspended teacher to approved. Admin only. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { reinstateTeacher } from "@/features/teacher/reviewService";

export const POST = withAuth(
  async ({ user, params, ip }) => ok(await reinstateTeacher(user!, params.teacherId!, ip)),
  { perm: "teacher_review.approve" },
);
