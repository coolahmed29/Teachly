/** Reject a payout without posting a journal. */
import { z } from "zod";
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { rejectPayout } from "@/features/teacher/payoutService";

export const POST = withAuth(
  async ({ user, params, body, ip }) => ok(await rejectPayout(user!, params.id!, body.reason, ip)),
  { perm: "payouts_admin.process", body: z.object({ reason: z.string().trim().min(3).max(300) }) },
);
