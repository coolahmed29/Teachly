/** Create a pending file row and a presigned upload URL. */
import { z } from "zod";
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { presignUpload } from "@/lib/storage";

const bodySchema = z.object({
  kind: z.enum(["AVATAR", "ID_DOCUMENT", "CERTIFICATE", "DEMO_VIDEO", "LESSON_MATERIAL"]),
  mime: z.string().min(1),
  size: z.number().int().positive(),
});

export const POST = withAuth(
  async ({ user, body }) => ok(await presignUpload(user!.id, body)),
  { body: bodySchema },
);
