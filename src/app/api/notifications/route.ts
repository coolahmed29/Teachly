/** In-app notices for the signed-in user. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { prisma } from "@/lib/prisma";

export const GET = withAuth(async ({ user }) =>
  ok(
    await prisma.notification.findMany({
      where: { userId: user!.id },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: { id: true, type: true, title: true, body: true, link: true, readAt: true, createdAt: true },
    }),
  ),
);
