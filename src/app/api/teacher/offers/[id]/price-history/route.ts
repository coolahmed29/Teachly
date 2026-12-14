/** Price and discount changes for one offer. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { priceHistory } from "@/features/teacher/offerService";

export const GET = withAuth(async ({ user, params }) => ok(await priceHistory(user!.id, params.id!)), { perm: "offers.view" });
