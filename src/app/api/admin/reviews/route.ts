/** Review queue for submitted teacher profiles. */
import { z } from "zod";
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { listReviews } from "@/features/teacher/reviewService";

export const GET = withAuth(
  async ({ user, query }) => ok(await listReviews(user!, query.status)),
  { perm: "teacher_review.view", query: z.object({ status: z.string().optional() }) },
);
