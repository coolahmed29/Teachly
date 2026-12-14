/** Cancel the teacher's own open payout request. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { cancelPayout } from "@/features/teacher/payoutService";

export const POST = withAuth(async ({ user, params, ip }) => ok(await cancelPayout(user!.id, params.id!, ip)), { perm: "payouts.request" });
