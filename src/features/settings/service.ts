/** Versioned settings update with an audit row inside the same transaction. */
import { prisma } from "@/lib/prisma";
import { writeAudit } from "@/lib/audit";
import { AppError } from "@/lib/api/errors";
import { errors } from "@/lib/messages";
import { assertVersion, isUnchanged } from "@/lib/version";
import { settingsSnapshot } from "@/features/settings/logic";
import type { SettingsPatch } from "@/features/settings/schema";

export async function updateSettings(actorId: string, patch: SettingsPatch, ip: string | null) {
  return prisma.$transaction(async (tx) => {
    const current = await tx.settings.findUnique({ where: { id: 1 } });
    if (!current) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
    assertVersion(current.version, patch.version);
    const { version, ...next } = patch;
    void version;
    if (isUnchanged(settingsSnapshot(current), next)) return current;
    const updated = await tx.settings.update({
      where: { id: 1 },
      data: {
        ...next,
        commissionRate: next.commissionRate.toFixed(2),
        version: { increment: 1 },
        updatedById: actorId,
      },
    });
    await writeAudit(tx, {
      actorId,
      module: "settings",
      action: "edit",
      entity: "settings",
      entityId: "1",
      before: settingsSnapshot(current),
      after: settingsSnapshot(updated),
      ip,
    });
    return updated;
  });
}
