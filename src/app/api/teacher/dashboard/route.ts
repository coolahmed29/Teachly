/** Aggregated teacher desk for the signed-in teacher screens. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { loadTeacherDesk } from "@/features/teacher/desk";

export const GET = withAuth(async ({ user }) => ok(await loadTeacherDesk(user!.id)), { perm: "teacher_profile.view" });
