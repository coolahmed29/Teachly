/** Read one user. Foreign ids return not found. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { readUser } from "@/features/users/service";

export const GET = withAuth(async ({ user, params }) => ok(await readUser(user!, params.id!)), {});
