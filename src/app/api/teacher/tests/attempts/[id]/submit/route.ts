/** Score a subject-test attempt against the server deadline. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { submitTest } from "@/features/teacher/testService";
import { submitTestSchema } from "@/features/teacher/schema";

export const POST = withAuth(
  async ({ user, params, body }) => ok(await submitTest(user!.id, params.id!, body.answers)),
  { perm: "teacher_profile.edit", body: submitTestSchema },
);
