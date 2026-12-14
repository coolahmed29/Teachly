/** Liveness probe. */
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";

export const routeMeta = { public: true };

export const GET = withAuth(async () => ok({ status: "ok" }), { public: true });
