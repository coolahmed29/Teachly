/** Signed download for a teacher document. Staff opens are audited. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { openReviewDocument } from "@/features/teacher/reviewService";

export const GET = withAuth(async ({ user, params, ip }) => ok(await openReviewDocument(user!, params.id!, ip)), {});
