/** Status words, money, and local times for teacher screens. */
import { labels } from "@/lib/messages";
import { formatUSD, splitEarning } from "@/lib/money";

const words: Record<string, string> = {
  DRAFT: labels.statusDraft,
  SUBMITTED: labels.statusSubmitted,
  IN_REVIEW: labels.statusInReview,
  CHANGES_REQUESTED: labels.statusChanges,
  APPROVED: labels.statusApproved,
  SUSPENDED: labels.statusSuspended,
  LIVE: labels.statusLive,
  PAUSED: labels.statusPaused,
  REJECTED: labels.statusRejected,
  ARCHIVED: labels.statusArchived,
  PENDING_REVIEW: labels.statusPending,
  PENDING: labels.statusPending,
  ACCEPTED: labels.statusApproved,
  REQUESTED: labels.requested,
  SCHEDULED: labels.upcomingLessons,
  AWAITING_REPORT: labels.awaitingReport,
  COMPLETED: labels.held,
  STUDENT_ABSENT_REVIEW: labels.studentAbsent,
  TEACHER_ABSENT: labels.couldNotTeach,
  CANCELLED: labels.cancelled,
  PAID: labels.paid,
  DEMO: labels.freeDemo,
  LESSON: labels.lessons,
  ONE_TO_ONE: labels.oneToOne,
  GROUP: labels.group,
  ONLINE: labels.online,
  ONSITE: labels.onsite,
};

export function statusLabel(status: string) {
  return words[status] ?? status.replaceAll("_", " ").toLowerCase();
}

export function statusTone(status: string): "good" | "bad" | "neutral" {
  if (["APPROVED", "LIVE", "COMPLETED", "PAID", "ACCEPTED", "HELD"].includes(status)) return "good";
  if (["SUSPENDED", "REJECTED", "TEACHER_ABSENT", "CANCELLED", "STUDENT_ABSENT_REVIEW"].includes(status)) return "bad";
  return "neutral";
}

export function money(cents: number) {
  return formatUSD(cents);
}

export function earnedCents(priceCents: number, commissionRate: number) {
  return splitEarning(priceCents, commissionRate).teacherCents;
}

export function when(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function dayKey(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
}
