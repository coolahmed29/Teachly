/** Start a subject test. Correct answers stay on the server. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { startTest } from "@/features/teacher/testService";

export const POST = withAuth(async ({ user, params }) => ok(await startTest(user!.id, params.subjectId!)), {
  perm: "teacher_profile.edit",
});
