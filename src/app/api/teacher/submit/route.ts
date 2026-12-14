/** Submit a complete profile and move draft offers into review. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { submitForReview } from "@/features/teacher/profileService";
import { versionSchema } from "@/features/teacher/schema";

export const POST = withAuth(
  async ({ user, body, ip }) => ok(await submitForReview(user!.id, body.version, ip)),
  { perm: "teacher_profile.edit", body: versionSchema },
);
