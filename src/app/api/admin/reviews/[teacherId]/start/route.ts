/** Move a submitted profile into review. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { startReview } from "@/features/teacher/reviewService";

export const POST = withAuth(
  async ({ user, params, ip }) => ok(await startReview(user!, params.teacherId!, ip)),
  { perm: "teacher_review.approve" },
);
