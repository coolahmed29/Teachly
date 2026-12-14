/** Reveal a decrypted payout account. The open is audited. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { AppError } from "@/lib/api/errors";
import { errors } from "@/lib/messages";
import { revealPayoutAccount } from "@/features/teacher/payoutService";
import { prisma } from "@/lib/prisma";

export const POST = withAuth(
  async ({ user, params, ip }) => {
    const payout = await prisma.payout.findUnique({ where: { id: params.id } });
    if (!payout) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
    return ok(await revealPayoutAccount(user!, payout.teacherId, ip));
  },
  { perm: "payouts_admin.process" },
);
