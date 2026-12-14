/** Approve a profile once the ID and demo video are accepted. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { approveReview } from "@/features/teacher/reviewService";
import { approveReviewSchema } from "@/features/teacher/schema";

export const POST = withAuth(
  async ({ user, params, body, ip }) => ok(await approveReview(user!, params.teacherId!, body.documents, ip)),
  { perm: "teacher_review.approve", body: approveReviewSchema },
);
