/** Owner preview of the public profile, including drafts. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { previewAsStudent } from "@/features/teacher/publicProfile";

export const GET = withAuth(async ({ user }) => ok(await previewAsStudent(user!.id)), { perm: "teacher_profile.view" });
