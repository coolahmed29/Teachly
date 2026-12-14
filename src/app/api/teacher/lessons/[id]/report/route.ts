/** Submit attendance and post a held-lesson journal. */
import { z } from "zod";
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { submitReport } from "@/features/teacher/lessonService";

const bodySchema = z.object({
  attendance: z.enum(["HELD", "STUDENT_ABSENT", "TEACHER_ABSENT"]),
  notes: z.string().max(4000).nullable().optional(),
  progress: z.array(z.object({ skill: z.string().min(1).max(40), score: z.number().int().min(1).max(5) })).max(6),
  homeworkTitle: z.string().max(120).nullable().optional(),
  homeworkDueAt: z.string().nullable().optional(),
});

export const POST = withAuth(
  async ({ user, params, body, ip }) => ok(await submitReport(user!.id, params.id!, body, ip)),
  { perm: "lessons.report", body: bodySchema },
);
