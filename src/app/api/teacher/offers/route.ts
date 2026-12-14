/** List and create the signed-in teacher's offers. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { createOffer, listOffers } from "@/features/teacher/offerService";
import { offerWriteSchema } from "@/features/teacher/schema";

export const GET = withAuth(async ({ user }) => ok(await listOffers(user!.id)), { perm: "offers.view" });

export const POST = withAuth(
  async ({ user, body, ip }) => ok(await createOffer(user!.id, body, ip), 201),
  { perm: "offers.create", body: offerWriteSchema },
);
