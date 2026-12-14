/** Monthly earnings estimate from an hourly rate and lessons per week. */
import { z } from "zod";
import { ok } from "@/lib/api/envelope";
import { withAuth } from "@/lib/api/handler";
import { earningsQuote } from "@/features/teacher/publicProfile";

export const GET = withAuth(
  async ({ query }) => ok(await earningsQuote(query.rate, Number(query.lessons))),
  { public: true, query: z.object({ rate: z.string().min(1), lessons: z.string().regex(/^\d+$/) }) },
);
