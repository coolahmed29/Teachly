/** Public tutor profile. Suspended and unapproved profiles stay hidden. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { getPublicTeacher } from "@/features/teacher/publicProfile";

export const GET = withAuth(async ({ params }) => ok(await getPublicTeacher(params.slug!)), { public: true });
