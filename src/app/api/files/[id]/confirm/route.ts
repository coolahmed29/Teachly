/** Mark an upload ready after the object is present in the bucket. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { can } from "@/lib/authz/registry";
import { confirmUpload } from "@/lib/storage";

export const POST = withAuth(async ({ user, params }) => {
  const file = await confirmUpload(user!.id, params.id!, undefined, can(user!, "users.edit"));
  return ok({ id: file.id, status: file.status });
}, {});
