/** One lesson, including its meeting link and report. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { getLesson } from "@/features/teacher/lessonService";

export const GET = withAuth(async ({ user, params }) => ok(await getLesson(user!.id, params.id!)), { perm: "lessons.view" });
