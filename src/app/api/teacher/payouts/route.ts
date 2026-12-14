/** List payout requests and create one. */
import { z } from "zod";
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { listPayouts, requestPayout } from "@/features/teacher/payoutService";

export const GET = withAuth(async ({ user }) => ok(await listPayouts(user!.id)), { perm: "payouts.request" });

export const POST = withAuth(
  async ({ user, body, ip }) => ok(await requestPayout(user!.id, body.amountCents, ip), 201),
  { perm: "payouts.request", body: z.object({ amountCents: z.number().int().positive() }) },
);
