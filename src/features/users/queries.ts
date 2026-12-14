/** User reads that never include credential secrets. */
import { prisma } from "@/lib/prisma";

const profile = {
  id: true,
  name: true,
  email: true,
  role: true,
  status: true,
  country: true,
  timezone: true,
  version: true,
  emailVerified: true,
} as const;

export function findUser(id: string) {
  return prisma.user.findUnique({ where: { id }, select: profile });
}
