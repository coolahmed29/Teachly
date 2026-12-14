/** Offer student price and the monthly earnings estimate. */
import { applyDiscount, splitEarning } from "@/lib/money";

export function calcEarningsEstimate(input: { rateCents: number; lessonsPerWeek: number; commissionRate?: number }) {
  const commissionRate = input.commissionRate ?? 30;
  const lessons = input.lessonsPerWeek * 4;
  const grossCents = input.rateCents * lessons;
  const perLesson = splitEarning(input.rateCents, commissionRate).teacherCents;
  const netCents = perLesson * lessons;
  return { grossCents, feeCents: grossCents - netCents, netCents };
}

export function offerStudentPrice(offer: {
  format: "ONE_TO_ONE" | "GROUP";
  priceCents: number;
  groupDiscountPct?: number | null;
}) {
  if (offer.format === "GROUP") return applyDiscount(offer.priceCents, offer.groupDiscountPct ?? 0);
  return offer.priceCents;
}

export function offerTeacherCents(
  offer: { format: "ONE_TO_ONE" | "GROUP"; priceCents: number; groupDiscountPct?: number | null },
  commissionRate: number,
  students = 1,
) {
  return splitEarning(offerStudentPrice(offer), commissionRate).teacherCents * students;
}
