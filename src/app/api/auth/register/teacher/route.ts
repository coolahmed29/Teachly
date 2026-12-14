/** Public teacher registration. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { registerTeacher } from "@/features/teacher/register";
import { registerTeacherSchema } from "@/features/teacher/schema";

export const POST = withAuth(
  async ({ body, ip }) => ok(await registerTeacher(body, ip), 201),
  { public: true, body: registerTeacherSchema, rateLimit: { limit: 10, windowMs: 60_000 } },
);
