/** Mark a payout paid and post the ledger journal. */
import { z } from "zod";
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { markPayoutPaid } from "@/features/teacher/payoutService";

export const POST = withAuth(
  async ({ user, params, body, ip }) => ok(await markPayoutPaid(user!, params.id!, body.reference, ip)),
  { perm: "payouts_admin.process", body: z.object({ reference: z.string().trim().min(3).max(60) }) },
);
