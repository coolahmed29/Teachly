/** Suggest another free time for a demo request. */
import { z } from "zod";
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { proposeNewTime } from "@/features/teacher/lessonService";

export const POST = withAuth(
  async ({ user, params, body, ip }) => ok(await proposeNewTime(user!.id, params.id!, new Date(body.proposedStartsAt), ip)),
  { perm: "lessons.view", body: z.object({ proposedStartsAt: z.string().min(1) }) },
);
