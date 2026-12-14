/** One teacher profile prepared for staff review. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { readReview } from "@/features/teacher/reviewService";

export const GET = withAuth(
  async ({ user, params }) => ok(await readReview(user!, params.teacherId!)),
  { perm: "teacher_review.view" },
);
