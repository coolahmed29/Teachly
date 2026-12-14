/** Read or replace the encrypted payout account. Only the last four digits come back. */
import { z } from "zod";
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { readPayoutAccount, upsertPayoutAccount } from "@/features/teacher/payoutService";

const bodySchema = z.object({
  holderName: z.string().trim().min(2).max(80),
  bankName: z.string().trim().min(2).max(80),
  country: z.string().regex(/^[A-Z]{2}$/),
  account: z.string().trim().min(6).max(34),
  swift: z.string().trim().nullable().optional(),
  version: z.number().int().optional(),
});

export const GET = withAuth(async ({ user }) => ok(await readPayoutAccount(user!.id)), { perm: "payouts.request" });

export const PUT = withAuth(
  async ({ user, body, ip }) => ok(await upsertPayoutAccount(user!.id, body, ip)),
  { perm: "payouts.request", body: bodySchema },
);
