/** Balanced journal lines and teacher balance derivation. */
import { splitEarning } from "@/lib/money";

export type LedgerAccountName = "STUDENT_PREPAID" | "TEACHER_AVAILABLE" | "TEACHER_PAID_OUT" | "PLATFORM_COMMISSION";

export type LedgerLineDraft = {
  account: LedgerAccountName;
  teacherId: string | null;
  amountCents: number;
};

export type JournalDraft = {
  kind: "LESSON_HELD" | "PAYOUT_PAID";
  sourceKey: string;
  lines: LedgerLineDraft[];
};

export function lessonHeldJournal(lesson: {
  id: string;
  teacherId: string;
  priceCents: number;
  commissionRate: number;
}): JournalDraft | null {
  if (lesson.priceCents === 0) return null;
  const { teacherCents, commissionCents } = splitEarning(lesson.priceCents, lesson.commissionRate);
  return {
    kind: "LESSON_HELD",
    sourceKey: `LESSON:${lesson.id}:held`,
    lines: [
      { account: "STUDENT_PREPAID", teacherId: null, amountCents: lesson.priceCents },
      { account: "TEACHER_AVAILABLE", teacherId: lesson.teacherId, amountCents: -teacherCents },
      { account: "PLATFORM_COMMISSION", teacherId: null, amountCents: -commissionCents },
    ],
  };
}

export function payoutPaidJournal(payout: { id: string; teacherId: string; amountCents: number }): JournalDraft {
  return {
    kind: "PAYOUT_PAID",
    sourceKey: `PAYOUT:${payout.id}:paid`,
    lines: [
      { account: "TEACHER_AVAILABLE", teacherId: payout.teacherId, amountCents: payout.amountCents },
      { account: "TEACHER_PAID_OUT", teacherId: payout.teacherId, amountCents: -payout.amountCents },
    ],
  };
}

export function journalSum(lines: { amountCents: number }[]) {
  return lines.reduce((sum, line) => sum + line.amountCents, 0);
}

export function deriveBalances(input: {
  teacherId: string;
  lines: { account: string; teacherId: string | null; amountCents: number }[];
  pendingLessons: { priceCents: number; commissionRate: number }[];
  requestedCents: number;
}) {
  const availableCents = -input.lines
    .filter((line) => line.account === "TEACHER_AVAILABLE" && line.teacherId === input.teacherId)
    .reduce((sum, line) => sum + line.amountCents, 0);
  const pendingCents = input.pendingLessons.reduce(
    (sum, lesson) => sum + splitEarning(lesson.priceCents, lesson.commissionRate).teacherCents,
    0,
  );
  return {
    availableCents,
    pendingCents,
    requestedCents: input.requestedCents,
    withdrawableCents: availableCents - input.requestedCents,
  };
}
