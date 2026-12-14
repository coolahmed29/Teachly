/** CSV statement for one calendar month. */
import { z } from "zod";
import { withAuth } from "@/lib/api/handler";
import { exportStatement } from "@/features/teacher/statement";

export const GET = withAuth(
  async ({ user, query }) => {
    const csv = await exportStatement(user!.id, query.month);
    return new Response(csv, {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="statement-${query.month}.csv"`,
      },
    });
  },
  { perm: "earnings.export", query: z.object({ month: z.string().regex(/^\d{4}-\d{2}$/) }) },
);
