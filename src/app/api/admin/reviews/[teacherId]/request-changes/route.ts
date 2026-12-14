/** Send a profile back with at least one item note. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { requestChanges } from "@/features/teacher/reviewService";
import { requestChangesSchema } from "@/features/teacher/schema";

export const POST = withAuth(
  async ({ user, params, body, ip }) => ok(await requestChanges(user!, params.teacherId!, body.items, body.documents, ip)),
  { perm: "teacher_review.approve", body: requestChangesSchema },
);
