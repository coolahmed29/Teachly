/** Mark every unread notice as read. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { prisma } from "@/lib/prisma";
import { now } from "@/lib/time";

export const POST = withAuth(async ({ user }) => {
  await prisma.notification.updateMany({ where: { userId: user!.id, readAt: null }, data: { readAt: now() } });
  return ok({ read: true });
});
