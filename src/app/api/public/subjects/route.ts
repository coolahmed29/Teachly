/** Active subjects for public forms. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { listPublicSubjects } from "@/features/teacher/publicProfile";

export const GET = withAuth(async () => ok(await listPublicSubjects()), { public: true });
