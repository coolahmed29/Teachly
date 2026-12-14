/** Read the single platform settings row. */
import { prisma } from "@/lib/prisma";

export function findSettings() {
  return prisma.settings.findUnique({ where: { id: 1 } });
}
