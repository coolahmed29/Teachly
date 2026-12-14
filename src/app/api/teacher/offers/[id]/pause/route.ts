/** Pause a live offer. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { pauseOffer } from "@/features/teacher/offerService";

export const POST = withAuth(async ({ user, params, ip }) => ok(await pauseOffer(user!.id, params.id!, ip)), { perm: "offers.edit" });
