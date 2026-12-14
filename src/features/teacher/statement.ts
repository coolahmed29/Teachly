/** Monthly CSV of held lessons and payouts. */
import { formatInTimeZone } from "date-fns-tz";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/errors";
import { errors } from "@/lib/messages";
import { splitEarning } from "@/lib/money";
import { requireVerifiedTeacher } from "@/features/teacher/context";

function cell(value: string | number) {
  const text = String(value);
  if (/[",\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
  return text;
}

function studentLabel(name: string) {
  const parts = name.trim().split(/\s+/);
  const first = parts[0] ?? "Student";
  const initial = parts[1]?.[0];
  return initial ? `${first} ${initial}.` : first;
}

function dollars(cents: number) {
  return (cents / 100).toFixed(2);
}

export async function exportStatement(userId: string, month: string) {
  if (!/^\d{4}-\d{2}$/.test(month)) throw new AppError("VALIDATION", errors.VALIDATION, { fields: { month: errors.VALIDATION } });
  const { profile } = await requireVerifiedTeacher(userId);
  const [year, mon] = month.split("-").map(Number) as [number, number];
  const from = new Date(Date.UTC(year, mon - 1, 1));
  const to = new Date(Date.UTC(year, mon, 1));
  const [lessons, payouts] = await Promise.all([
    prisma.lesson.findMany({
      where: { teacherId: userId, status: "COMPLETED", startsAt: { gte: from, lt: to } },
      orderBy: { startsAt: "asc" },
      include: { student: { select: { name: true } } },
    }),
    prisma.payout.findMany({
      where: { teacherId: userId, requestedAt: { gte: from, lt: to } },
      orderBy: { requestedAt: "asc" },
    }),
  ]);
  let price = 0;
  let commission = 0;
  let earned = 0;
  const rows = ["date,student,kind,price,commission,earned"];
  for (const lesson of lessons) {
    const split = splitEarning(lesson.priceCents, Number(lesson.commissionRateSnapshot));
    price += lesson.priceCents;
    commission += split.commissionCents;
    earned += split.teacherCents;
    rows.push(
      [
        formatInTimeZone(lesson.startsAt, profile.timezone, "yyyy-MM-dd"),
        studentLabel(lesson.student.name),
        lesson.kind,
        dollars(lesson.priceCents),
        dollars(split.commissionCents),
        dollars(split.teacherCents),
      ].map(cell).join(","),
    );
  }
  rows.push("payout,number,status,amount");
  for (const payout of payouts) {
    rows.push(["payout", payout.payoutNo, payout.status, dollars(payout.amountCents)].map(cell).join(","));
  }
  rows.push(["totals", "", "", dollars(price), dollars(commission), dollars(earned)].map(cell).join(","));
  return rows.join("\n");
}
