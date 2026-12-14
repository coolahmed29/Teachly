/** Available, pending, and requested balances. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { readEarnings } from "@/features/teacher/payoutService";

export const GET = withAuth(async ({ user }) => ok(await readEarnings(user!.id)), { perm: "earnings.view" });
