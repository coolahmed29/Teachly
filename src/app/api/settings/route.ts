/** Read and update the single settings row. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { AppError } from "@/lib/api/errors";
import { errors } from "@/lib/messages";
import { settingsPatchSchema } from "@/features/settings/schema";
import { findSettings } from "@/features/settings/queries";
import { updateSettings } from "@/features/settings/service";
import { settingsSnapshot } from "@/features/settings/logic";

export const GET = withAuth(
  async () => {
    const settings = await findSettings();
    if (!settings) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
    return ok({ ...settingsSnapshot(settings), version: settings.version });
  },
  { perm: "settings.view" },
);

export const PATCH = withAuth(
  async ({ user, body, ip }) => {
    const updated = await updateSettings(user!.id, body, ip);
    return ok({ ...settingsSnapshot(updated), version: updated.version });
  },
  { perm: "settings.edit", body: settingsPatchSchema },
);
