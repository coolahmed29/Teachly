/** Accept a demo request and create the meeting. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { acceptDemo } from "@/features/teacher/lessonService";

export const POST = withAuth(async ({ user, params, ip }) => ok(await acceptDemo(user!.id, params.id!, ip)), { perm: "lessons.view" });
