/** Mark an uploaded teacher document as ready. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { confirmDocument } from "@/features/teacher/profileService";

export const POST = withAuth(async ({ user, params }) => ok(await confirmDocument(user!.id, params.id!)), {
  perm: "teacher_profile.edit",
});
