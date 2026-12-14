/** Lessons taught by the signed-in teacher. */
import { z } from "zod";
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { listLessons } from "@/features/teacher/lessonService";

export const GET = withAuth(
  async ({ user, query }) => ok(await listLessons(user!.id, query)),
  { perm: "lessons.view", query: z.object({ status: z.string().optional(), from: z.string().optional(), to: z.string().optional() }) },
);
