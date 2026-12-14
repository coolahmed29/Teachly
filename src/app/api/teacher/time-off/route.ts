/** Add a block of time off. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { addTimeOff } from "@/features/teacher/availabilityService";
import { timeOffSchema } from "@/features/teacher/schema";

export const POST = withAuth(
  async ({ user, body, ip }) => ok(await addTimeOff(user!.id, body, ip), 201),
  { perm: "availability.edit", body: timeOffSchema },
);
