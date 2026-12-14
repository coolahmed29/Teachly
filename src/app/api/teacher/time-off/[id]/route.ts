/** Remove one time-off block. Lessons and payouts are never deleted. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { removeTimeOff } from "@/features/teacher/availabilityService";

export const DELETE = withAuth(async ({ user, params, ip }) => ok(await removeTimeOff(user!.id, params.id!, ip)), {
  perm: "availability.edit",
});
