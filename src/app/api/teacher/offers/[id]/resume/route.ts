/** Resume a paused offer. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { resumeOffer } from "@/features/teacher/offerService";

export const POST = withAuth(async ({ user, params, ip }) => ok(await resumeOffer(user!.id, params.id!, ip)), { perm: "offers.edit" });
