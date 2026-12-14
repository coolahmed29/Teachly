/** Archive an offer that has no upcoming lessons. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { archiveOffer } from "@/features/teacher/offerService";

export const POST = withAuth(async ({ user, params, ip }) => ok(await archiveOffer(user!.id, params.id!, ip)), { perm: "offers.edit" });
