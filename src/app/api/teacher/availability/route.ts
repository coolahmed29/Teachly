/** Read and replace weekly teaching hours. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { readAvailability, setWeeklyRules } from "@/features/teacher/availabilityService";
import { weeklyRulesSchema } from "@/features/teacher/schema";

export const GET = withAuth(async ({ user }) => ok(await readAvailability(user!.id)), { perm: "availability.view" });

export const PUT = withAuth(
  async ({ user, body, ip }) => ok(await setWeeklyRules(user!.id, body.rules, ip)),
  { perm: "availability.edit", body: weeklyRulesSchema },
);
