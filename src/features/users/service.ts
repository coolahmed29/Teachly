/** Profile reads. Someone else's id is hidden as not found. */
import { assertOwner } from "@/lib/api/handler";
import { AppError } from "@/lib/api/errors";
import { errors } from "@/lib/messages";
import { can } from "@/lib/authz/registry";
import { findUser } from "@/features/users/queries";

export async function readUser(actor: { id: string; role: string }, id: string) {
  if (actor.id !== id && !can(actor, "users.view")) assertOwner(actor.id, id);
  const user = await findUser(id);
  if (!user) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
  return user;
}
