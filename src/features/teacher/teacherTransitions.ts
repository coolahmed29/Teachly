/** Legal status maps for profiles, offers, lessons, and payouts. */
import { AppError } from "@/lib/api/errors";
import { errors } from "@/lib/messages";

export type Actor = "teacher" | "reviewer" | "admin";

type Edge = { from: string; to: string; actor: Actor };

const profileEdges: Edge[] = [
  { from: "DRAFT", to: "SUBMITTED", actor: "teacher" },
  { from: "CHANGES_REQUESTED", to: "SUBMITTED", actor: "teacher" },
  { from: "SUBMITTED", to: "IN_REVIEW", actor: "reviewer" },
  { from: "IN_REVIEW", to: "APPROVED", actor: "reviewer" },
  { from: "IN_REVIEW", to: "CHANGES_REQUESTED", actor: "reviewer" },
  { from: "APPROVED", to: "SUSPENDED", actor: "admin" },
  { from: "SUSPENDED", to: "APPROVED", actor: "admin" },
];

const offerEdges: Edge[] = [
  { from: "DRAFT", to: "PENDING_REVIEW", actor: "teacher" },
  { from: "PENDING_REVIEW", to: "LIVE", actor: "reviewer" },
  { from: "PENDING_REVIEW", to: "REJECTED", actor: "reviewer" },
  { from: "REJECTED", to: "PENDING_REVIEW", actor: "teacher" },
  { from: "LIVE", to: "PAUSED", actor: "teacher" },
  { from: "PAUSED", to: "LIVE", actor: "teacher" },
  { from: "LIVE", to: "PENDING_REVIEW", actor: "teacher" },
  { from: "DRAFT", to: "ARCHIVED", actor: "teacher" },
  { from: "PENDING_REVIEW", to: "ARCHIVED", actor: "teacher" },
  { from: "LIVE", to: "ARCHIVED", actor: "teacher" },
  { from: "REJECTED", to: "ARCHIVED", actor: "teacher" },
  { from: "PAUSED", to: "ARCHIVED", actor: "teacher" },
];

const lessonEdges: Edge[] = [
  { from: "REQUESTED", to: "SCHEDULED", actor: "teacher" },
  { from: "REQUESTED", to: "RESCHEDULE_PROPOSED", actor: "teacher" },
  { from: "RESCHEDULE_PROPOSED", to: "SCHEDULED", actor: "teacher" },
  { from: "SCHEDULED", to: "AWAITING_REPORT", actor: "teacher" },
  { from: "AWAITING_REPORT", to: "COMPLETED", actor: "teacher" },
  { from: "AWAITING_REPORT", to: "STUDENT_ABSENT_REVIEW", actor: "teacher" },
  { from: "AWAITING_REPORT", to: "TEACHER_ABSENT", actor: "teacher" },
  { from: "SCHEDULED", to: "CANCELLED", actor: "teacher" },
];

const payoutEdges: Edge[] = [
  { from: "REQUESTED", to: "PAID", actor: "admin" },
  { from: "REQUESTED", to: "REJECTED", actor: "admin" },
  { from: "REQUESTED", to: "CANCELLED", actor: "teacher" },
];

function actorAllowed(actor: Actor, required: Actor) {
  return actor === "admin" || actor === required;
}

function assertEdge(edges: Edge[], from: string, to: string, actor: Actor) {
  const edge = edges.find((item) => item.from === from && item.to === to);
  if (!edge || !actorAllowed(actor, edge.actor)) {
    throw new AppError("INVALID_TRANSITION", errors.INVALID_TRANSITION);
  }
}

export function assertProfileTransition(from: string, to: string, actor: Actor) {
  assertEdge(profileEdges, from, to, actor);
}

export function assertOfferTransition(
  from: string,
  to: string,
  actor: Actor,
  options?: { profileApproved?: boolean; hasUpcomingLessons?: boolean },
) {
  if (from === "LIVE" && to === "ARCHIVED" && options?.hasUpcomingLessons) {
    throw new AppError("OFFER_HAS_UPCOMING_LESSONS", errors.OFFER_HAS_UPCOMING_LESSONS);
  }
  if (from === "PENDING_REVIEW" && to === "LIVE" && options?.profileApproved === false) {
    throw new AppError("INVALID_TRANSITION", errors.INVALID_TRANSITION);
  }
  assertEdge(offerEdges, from, to, actor);
}

export function offerStatusAfterEdit(
  status: string,
  changed: { title?: boolean; subject?: boolean; video?: boolean; price?: boolean; discount?: boolean },
) {
  if (status === "LIVE" && (changed.title || changed.subject || changed.video)) return "PENDING_REVIEW";
  return status;
}

export function assertLessonTransition(from: string, to: string, actor: Actor) {
  assertEdge(lessonEdges, from, to, actor);
}

export function assertPayoutTransition(from: string, to: string, actor: Actor) {
  assertEdge(payoutEdges, from, to, actor);
}

export const legalProfileEdges = profileEdges;
export const legalOfferEdges = offerEdges;
export const legalLessonEdges = lessonEdges;
export const legalPayoutEdges = payoutEdges;
