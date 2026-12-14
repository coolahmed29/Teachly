/** Payout queue for platform admins. */
import { z } from "zod";
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { prisma } from "@/lib/prisma";

export const GET = withAuth(
  async ({ query }) =>
    ok(
      await prisma.payout.findMany({
        where: query.status ? { status: query.status as "REQUESTED" } : undefined,
        orderBy: { requestedAt: "asc" },
        select: { id: true, payoutNo: true, teacherId: true, amountCents: true, status: true, requestedAt: true },
      }),
    ),
  { perm: "payouts_admin.view", query: z.object({ status: z.string().optional() }) },
);
