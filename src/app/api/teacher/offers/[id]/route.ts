/** Read and edit one offer. Price edits keep the offer live. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { getOffer, updateOffer } from "@/features/teacher/offerService";
import { offerUpdateSchema } from "@/features/teacher/schema";

export const GET = withAuth(async ({ user, params }) => ok(await getOffer(user!.id, params.id!)), { perm: "offers.view" });

export const PATCH = withAuth(
  async ({ user, params, body, ip }) => ok(await updateOffer(user!.id, params.id!, body, ip)),
  { perm: "offers.edit", body: offerUpdateSchema },
);
