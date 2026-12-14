/** Replace subjects, levels, and qualification details. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { updateQualifications } from "@/features/teacher/profileService";
import { qualificationsSchema } from "@/features/teacher/schema";

export const PATCH = withAuth(
  async ({ user, body, ip }) => ok(await updateQualifications(user!.id, body, ip)),
  { perm: "teacher_profile.edit", body: qualificationsSchema },
);
