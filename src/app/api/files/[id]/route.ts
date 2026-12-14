/** Short-lived download URL for a ready file the caller owns. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { can } from "@/lib/authz/registry";
import { signedGet } from "@/lib/storage";

export const GET = withAuth(async ({ user, params }) => {
  return ok(await signedGet(user!.id, params.id!, undefined, can(user!, "users.view")));
}, {});
