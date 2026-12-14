/** Attach an ID, certificate, or demo video. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { createDocument } from "@/features/teacher/profileService";
import { createDocumentSchema } from "@/features/teacher/schema";

export const POST = withAuth(
  async ({ user, body, ip }) => ok(await createDocument(user!.id, body, ip), 201),
  { perm: "teacher_profile.edit", body: createDocumentSchema },
);
