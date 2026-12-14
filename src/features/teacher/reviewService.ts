/** Staff review, document decisions, suspend, and reinstate. */
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/errors";
import { errors } from "@/lib/messages";
import { assertCan } from "@/lib/authz/registry";
import { assertOwner } from "@/lib/api/handler";
import { writeAudit } from "@/lib/audit";
import { signedGet, type ObjectStore } from "@/lib/storage";
import { now } from "@/lib/time";
import { assertProfileTransition } from "@/features/teacher/teacherTransitions";
import { notifyTeacher } from "@/features/teacher/notify";

type Staff = { id: string; role: string };
type Decision = { documentId: string; status: "ACCEPTED" | "REJECTED"; reason?: string };

async function loadProfile(profileId: string) {
  const profile = await prisma.teacherProfile.findUnique({ where: { id: profileId }, include: { user: true } });
  if (!profile) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
  return profile;
}

async function applyDecisions(reviewerId: string, profileId: string, decisions: Decision[]) {
  for (const decision of decisions) {
    if (decision.status === "REJECTED" && (decision.reason?.trim().length ?? 0) < 3) {
      throw new AppError("VALIDATION", errors.VALIDATION, { fields: { reason: errors.VALIDATION } });
    }
    const document = await prisma.teacherDocument.findUnique({ where: { id: decision.documentId } });
    if (!document || document.profileId !== profileId) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
    await prisma.teacherDocument.update({
      where: { id: document.id },
      data: {
        status: decision.status,
        rejectReason: decision.status === "REJECTED" ? decision.reason : null,
        reviewedById: reviewerId,
        reviewedAt: now(),
      },
    });
  }
}

async function latestAccepted(profileId: string, kind: "ID" | "DEMO_VIDEO") {
  const document = await prisma.teacherDocument.findFirst({
    where: { profileId, kind },
    orderBy: { createdAt: "desc" },
  });
  return document?.status === "ACCEPTED";
}

export async function listReviews(actor: Staff, status?: string) {
  assertCan(actor, "teacher_review.view");
  return prisma.teacherProfile.findMany({
    where: status ? { status: status as "SUBMITTED" } : { status: { in: ["SUBMITTED", "IN_REVIEW", "CHANGES_REQUESTED"] } },
    orderBy: { submittedAt: "asc" },
    select: { id: true, slug: true, status: true, submittedAt: true, user: { select: { name: true } } },
  });
}

export async function readReview(actor: Staff, profileId: string) {
  assertCan(actor, "teacher_review.view");
  const profile = await prisma.teacherProfile.findUnique({
    where: { id: profileId },
    include: {
      subjects: { include: { subject: true } },
      levels: { include: { level: true } },
      documents: true,
      reviews: { orderBy: { createdAt: "desc" } },
      user: {
        select: {
          id: true,
          name: true,
          country: true,
          timezone: true,
          offers: { select: { id: true, title: true, status: true, priceCents: true, format: true } },
        },
      },
    },
  });
  if (!profile) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
  const attempts = await prisma.testAttempt.findMany({
    where: { teacherId: profile.userId, submittedAt: { not: null } },
    select: { id: true, testId: true, scorePct: true, passed: true, submittedAt: true },
  });
  return { profile, attempts };
}

export async function openReviewDocument(actor: Staff, documentId: string, ip: string | null, store?: ObjectStore) {
  const document = await prisma.teacherDocument.findUnique({ where: { id: documentId } });
  if (!document) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
  if (actor.role === "TEACHER") {
    assertOwner(actor.id, document.teacherId);
    return signedGet(actor.id, document.fileId, store);
  }
  assertCan(actor, "teacher_review.view");
  const url = await signedGet(actor.id, document.fileId, store, true);
  await writeAudit(prisma, {
    actorId: actor.id,
    module: "TEACHER",
    action: "document.open",
    entity: "TeacherDocument",
    entityId: document.id,
    ip,
  });
  return url;
}

export async function startReview(actor: Staff, profileId: string, ip: string | null) {
  assertCan(actor, "teacher_review.approve");
  const profile = await loadProfile(profileId);
  assertProfileTransition(profile.status, "IN_REVIEW", "reviewer");
  await prisma.$transaction(async (tx) => {
    await tx.teacherProfile.update({ where: { id: profile.id }, data: { status: "IN_REVIEW", version: { increment: 1 } } });
    await tx.reviewAction.create({ data: { teacherId: profile.id, reviewerId: actor.id, action: "START" } });
    await writeAudit(tx, { actorId: actor.id, module: "TEACHER", action: "review.start", entity: "TeacherProfile", entityId: profile.id, ip });
  });
  await notifyTeacher(profile.userId, {
    type: "teacher.review.started",
    title: "Your profile is in review",
    body: "A reviewer has started looking at your teacher profile.",
    link: "/teacher",
  });
  return { status: "IN_REVIEW" as const };
}

export async function approveReview(actor: Staff, profileId: string, documents: Decision[] | undefined, ip: string | null) {
  assertCan(actor, "teacher_review.approve");
  const profile = await loadProfile(profileId);
  assertProfileTransition(profile.status, "APPROVED", "reviewer");
  if (documents?.length) await applyDecisions(actor.id, profile.id, documents);
  const idOk = await latestAccepted(profile.id, "ID");
  const videoOk = await latestAccepted(profile.id, "DEMO_VIDEO");
  if (!idOk || !videoOk) throw new AppError("VALIDATION", errors.VALIDATION, { fields: { documents: errors.VALIDATION } });
  await prisma.$transaction(async (tx) => {
    await tx.teacherProfile.update({
      where: { id: profile.id },
      data: { status: "APPROVED", approvedAt: now(), approvedById: actor.id, suspendedReason: null, version: { increment: 1 } },
    });
    await tx.offer.updateMany({ where: { teacherId: profile.userId, status: "PENDING_REVIEW" }, data: { status: "LIVE", version: { increment: 1 } } });
    await tx.reviewAction.create({ data: { teacherId: profile.id, reviewerId: actor.id, action: "APPROVE" } });
    await writeAudit(tx, { actorId: actor.id, module: "TEACHER", action: "review.approve", entity: "TeacherProfile", entityId: profile.id, ip });
  });
  await notifyTeacher(profile.userId, {
    type: "teacher.review.approved",
    title: "Your teacher profile is approved",
    body: "Students can now see your live offers. Set your hours when you are ready.",
    link: "/teacher",
  });
  return { status: "APPROVED" as const };
}

export async function requestChanges(actor: Staff, profileId: string, items: { item: string; note: string }[], documents: Decision[] | undefined, ip: string | null) {
  assertCan(actor, "teacher_review.approve");
  if (items.length < 1) throw new AppError("VALIDATION", errors.VALIDATION);
  const profile = await loadProfile(profileId);
  assertProfileTransition(profile.status, "CHANGES_REQUESTED", "reviewer");
  if (documents?.length) await applyDecisions(actor.id, profile.id, documents);
  const notes = items.map((item) => `${item.item}: ${item.note}`).join(" ");
  await prisma.$transaction(async (tx) => {
    await tx.teacherProfile.update({ where: { id: profile.id }, data: { status: "CHANGES_REQUESTED", version: { increment: 1 } } });
    await tx.reviewAction.create({ data: { teacherId: profile.id, reviewerId: actor.id, action: "REQUEST_CHANGES", items } });
    await writeAudit(tx, {
      actorId: actor.id,
      module: "TEACHER",
      action: "review.changes",
      entity: "TeacherProfile",
      entityId: profile.id,
      ip,
      after: { items },
    });
  });
  await notifyTeacher(profile.userId, {
    type: "teacher.review.changes",
    title: "Changes requested on your profile",
    body: notes,
    link: "/teacher/onboarding/verification",
  });
  return { status: "CHANGES_REQUESTED" as const };
}

export async function suspendTeacher(actor: Staff, profileId: string, reason: string, ip: string | null) {
  if (actor.role !== "ADMIN") throw new AppError("FORBIDDEN", errors.FORBIDDEN);
  const profile = await loadProfile(profileId);
  assertProfileTransition(profile.status, "SUSPENDED", "admin");
  await prisma.$transaction(async (tx) => {
    await tx.teacherProfile.update({
      where: { id: profile.id },
      data: { status: "SUSPENDED", suspendedReason: reason, version: { increment: 1 } },
    });
    await tx.reviewAction.create({ data: { teacherId: profile.id, reviewerId: actor.id, action: "SUSPEND", reason } });
    await writeAudit(tx, { actorId: actor.id, module: "TEACHER", action: "review.suspend", entity: "TeacherProfile", entityId: profile.id, ip, after: { reason } });
  });
  await notifyTeacher(profile.userId, {
    type: "teacher.suspended",
    title: "Your teacher profile is suspended",
    body: reason,
    link: "/teacher",
  });
  return { status: "SUSPENDED" as const };
}

export async function reinstateTeacher(actor: Staff, profileId: string, ip: string | null) {
  if (actor.role !== "ADMIN") throw new AppError("FORBIDDEN", errors.FORBIDDEN);
  const profile = await loadProfile(profileId);
  assertProfileTransition(profile.status, "APPROVED", "admin");
  await prisma.$transaction(async (tx) => {
    await tx.teacherProfile.update({
      where: { id: profile.id },
      data: { status: "APPROVED", suspendedReason: null, version: { increment: 1 } },
    });
    await tx.reviewAction.create({ data: { teacherId: profile.id, reviewerId: actor.id, action: "REINSTATE" } });
    await writeAudit(tx, { actorId: actor.id, module: "TEACHER", action: "review.reinstate", entity: "TeacherProfile", entityId: profile.id, ip });
  });
  await notifyTeacher(profile.userId, {
    type: "teacher.reinstated",
    title: "Your teacher profile is active again",
    body: "Your profile is approved again.",
    link: "/teacher",
  });
  return { status: "APPROVED" as const };
}
