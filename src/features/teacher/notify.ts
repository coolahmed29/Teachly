/** In-app notices, with email for the teacher on review events. */
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { getEnv } from "@/lib/env";

export async function notifyInApp(userIds: string[], notice: { type: string; title: string; body: string; link: string }) {
  if (userIds.length === 0) return;
  await prisma.notification.createMany({
    data: userIds.map((userId) => ({ userId, type: notice.type, title: notice.title, body: notice.body, link: notice.link })),
  });
}

export async function notifyTeacher(userId: string, notice: { type: string; title: string; body: string; link: string }) {
  await notifyInApp([userId], notice);
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return;
  const url = new URL(notice.link, getEnv().APP_URL).toString();
  await sendEmail("notification", user.email, { name: user.name, url, title: notice.title, body: notice.body });
}
