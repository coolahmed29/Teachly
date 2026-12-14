/** Profile, qualifications, documents, and submit-for-review. */
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/errors";
import { errors, fill } from "@/lib/messages";
import { assertOwner } from "@/lib/api/handler";
import { assertVersion } from "@/lib/version";
import { writeAudit } from "@/lib/audit";
import { FILE_RULES, confirmUpload, presignUpload, type ObjectStore } from "@/lib/storage";
import { now } from "@/lib/time";
import { assertZone, plainText, recomputeCompleteness, requireVerifiedTeacher } from "@/features/teacher/context";
import { assertProfileTransition } from "@/features/teacher/teacherTransitions";
import { notifyInApp } from "@/features/teacher/notify";
import type { CreateDocumentInput, ProfilePatch, QualificationsInput } from "@/features/teacher/schema";

const EDITABLE = new Set(["DRAFT", "CHANGES_REQUESTED", "APPROVED"]);
const FILE_KIND = { ID: "ID_DOCUMENT", CERTIFICATE: "CERTIFICATE", DEMO_VIDEO: "DEMO_VIDEO" } as const;

function sameList(left: string[], right: string[]) {
  return left.length === right.length && left.every((item, index) => item === right[index]);
}

async function ownedReadyFile(userId: string, fileId: string, kind: "AVATAR" | "ID_DOCUMENT" | "CERTIFICATE" | "DEMO_VIDEO") {
  const file = await prisma.file.findUnique({ where: { id: fileId } });
  if (!file || file.status !== "READY") throw new AppError("NOT_FOUND", errors.NOT_FOUND);
  assertOwner(userId, file.ownerId);
  const rule = FILE_RULES[kind];
  if (file.kind !== kind || !rule.mimes.includes(file.mime)) {
    throw new AppError("VALIDATION", fill(errors.FILE_TYPE, { kind }));
  }
  if (file.sizeBytes > rule.maxBytes) {
    throw new AppError("VALIDATION", fill(errors.FILE_SIZE, { kind, limit: `${Math.round(rule.maxBytes / (1024 * 1024))} MB` }));
  }
  return file;
}

export async function readProfile(userId: string) {
  const { profile } = await requireVerifiedTeacher(userId);
  const result = await recomputeCompleteness(prisma, profile.id);
  return { ...profile, completeness: result.score, missing: result.missing };
}

export async function updateProfile(userId: string, patch: ProfilePatch, ip: string | null) {
  const { profile } = await requireVerifiedTeacher(userId);
  if (!EDITABLE.has(profile.status)) throw new AppError("INVALID_TRANSITION", errors.INVALID_TRANSITION);
  assertVersion(profile.version, patch.version);
  if (patch.headline !== undefined && (patch.headline.trim().length < 10 || patch.headline.trim().length > 120)) {
    throw new AppError("VALIDATION", errors.VALIDATION, { fields: { headline: errors.VALIDATION } });
  }
  if (patch.timezone) assertZone(patch.timezone);
  if (patch.photoFileId) await ownedReadyFile(userId, patch.photoFileId, "AVATAR");
  const about = patch.about === undefined ? profile.about : plainText(patch.about);
  if (patch.about !== undefined && ((about?.length ?? 0) < 100 || (about?.length ?? 0) > 2000)) {
    throw new AppError("VALIDATION", errors.VALIDATION, { fields: { about: errors.VALIDATION } });
  }
  const next = {
    headline: patch.headline ?? profile.headline,
    about,
    photoFileId: patch.photoFileId === undefined ? profile.photoFileId : patch.photoFileId,
    country: patch.country ?? profile.country,
    city: patch.city ?? profile.city,
    timezone: patch.timezone ?? profile.timezone,
    languages: patch.languages ?? profile.languages,
  };
  const unchanged =
    next.headline === profile.headline &&
    next.about === profile.about &&
    next.photoFileId === profile.photoFileId &&
    next.country === profile.country &&
    next.city === profile.city &&
    next.timezone === profile.timezone &&
    sameList(next.languages, profile.languages);
  if (unchanged) return profile;
  return prisma.$transaction(async (tx) => {
    await tx.teacherProfile.update({
      where: { id: profile.id },
      data: { ...next, version: { increment: 1 } },
    });
    await tx.user.update({
      where: { id: userId },
      data: { country: next.country, timezone: next.timezone ?? undefined },
    });
    const result = await recomputeCompleteness(tx, profile.id);
    await writeAudit(tx, {
      actorId: userId,
      module: "TEACHER",
      action: "profile.update",
      entity: "TeacherProfile",
      entityId: profile.id,
      ip,
      after: { headline: next.headline, completeness: result.score },
    });
    const saved = await tx.teacherProfile.findUniqueOrThrow({ where: { id: profile.id } });
    return { ...saved, missing: result.missing };
  });
}

export async function updateQualifications(userId: string, input: QualificationsInput, ip: string | null) {
  const { profile } = await requireVerifiedTeacher(userId);
  if (!EDITABLE.has(profile.status)) throw new AppError("INVALID_TRANSITION", errors.INVALID_TRANSITION);
  assertVersion(profile.version, input.version);
  const subjectIds = [...new Set(input.subjectIds)];
  const levelIds = [...new Set(input.levelIds)];
  const systemIds = [...new Set(input.systemIds)];
  const subjects = await prisma.subject.findMany({ where: { id: { in: subjectIds } } });
  if (subjects.length !== subjectIds.length) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
  if (subjects.some((subject) => !subject.active)) throw new AppError("SUBJECT_INACTIVE", errors.SUBJECT_INACTIVE);
  const levels = await prisma.level.count({ where: { id: { in: levelIds } } });
  if (levels !== levelIds.length) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
  if (systemIds.length) {
    const systems = await prisma.educationSystem.count({ where: { id: { in: systemIds } } });
    if (systems !== systemIds.length) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
  }
  return prisma.$transaction(async (tx) => {
    await tx.teacherSubject.deleteMany({ where: { teacherId: profile.id } });
    await tx.teacherLevel.deleteMany({ where: { teacherId: profile.id } });
    await tx.teacherEducationSystem.deleteMany({ where: { teacherId: profile.id } });
    await tx.teacherSubject.createMany({ data: subjectIds.map((subjectId) => ({ teacherId: profile.id, subjectId })) });
    await tx.teacherLevel.createMany({ data: levelIds.map((levelId) => ({ teacherId: profile.id, levelId })) });
    if (systemIds.length) {
      await tx.teacherEducationSystem.createMany({ data: systemIds.map((systemId) => ({ teacherId: profile.id, systemId })) });
    }
    await tx.teacherProfile.update({
      where: { id: profile.id },
      data: {
        teachModes: input.teachModes,
        yearsExperience: input.yearsExperience,
        highestDegree: input.isFresh ? null : (input.highestDegree ?? null),
        institute: input.isFresh ? null : (input.institute ?? null),
        isFresh: input.isFresh,
        version: { increment: 1 },
      },
    });
    const result = await recomputeCompleteness(tx, profile.id);
    await writeAudit(tx, {
      actorId: userId,
      module: "TEACHER",
      action: "qualifications.update",
      entity: "TeacherProfile",
      entityId: profile.id,
      ip,
      after: { subjects: subjectIds.length, isFresh: input.isFresh, completeness: result.score },
    });
    return { completeness: result.score, missing: result.missing };
  });
}

async function assertDocumentSlot(profileId: string, kind: "ID" | "CERTIFICATE" | "DEMO_VIDEO") {
  const current = await prisma.teacherDocument.count({
    where: { profileId, kind, status: { not: "REJECTED" } },
  });
  if ((kind === "ID" || kind === "DEMO_VIDEO") && current >= 1) {
    throw new AppError("VALIDATION", errors.VALIDATION);
  }
  if (kind === "CERTIFICATE" && current >= 5) throw new AppError("VALIDATION", errors.VALIDATION);
}

export async function createDocument(userId: string, input: CreateDocumentInput, ip: string | null, store?: ObjectStore) {
  const { profile } = await requireVerifiedTeacher(userId);
  if (!EDITABLE.has(profile.status)) throw new AppError("INVALID_TRANSITION", errors.INVALID_TRANSITION);
  await assertDocumentSlot(profile.id, input.kind);
  let fileId: string;
  let uploadUrl: string | null = null;
  if ("fileId" in input) {
    const file = await ownedReadyFile(userId, input.fileId, FILE_KIND[input.kind]);
    fileId = file.id;
  } else {
    const presigned = await presignUpload(userId, { kind: FILE_KIND[input.kind], mime: input.mime, size: input.size }, store);
    fileId = presigned.fileId;
    uploadUrl = presigned.uploadUrl;
  }
  const document = await prisma.$transaction(async (tx) => {
    const created = await tx.teacherDocument.create({
      data: { teacherId: userId, profileId: profile.id, kind: input.kind, fileId },
    });
    if ("fileId" in input) await recomputeCompleteness(tx, profile.id);
    await writeAudit(tx, {
      actorId: userId,
      module: "TEACHER",
      action: "document.add",
      entity: "TeacherDocument",
      entityId: created.id,
      ip,
      after: { kind: input.kind },
    });
    return created;
  });
  return { documentId: document.id, fileId, uploadUrl };
}

export async function confirmDocument(userId: string, documentId: string, store?: ObjectStore) {
  const { profile } = await requireVerifiedTeacher(userId);
  const document = await prisma.teacherDocument.findUnique({ where: { id: documentId } });
  if (!document) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
  assertOwner(userId, document.teacherId);
  await confirmUpload(userId, document.fileId, store);
  await prisma.$transaction(async (tx) => {
    await recomputeCompleteness(tx, profile.id);
  });
  return { documentId: document.id, status: "PENDING" as const };
}

export async function submitForReview(userId: string, version: number, ip: string | null) {
  const { profile } = await requireVerifiedTeacher(userId);
  assertVersion(profile.version, version);
  assertProfileTransition(profile.status, "SUBMITTED", "teacher");
  const result = await recomputeCompleteness(prisma, profile.id);
  if (result.score < 100) {
    throw new AppError("TEACHER_PROFILE_INCOMPLETE", errors.TEACHER_PROFILE_INCOMPLETE, { meta: { missing: result.missing } });
  }
  const links = await prisma.teacherSubject.findMany({ where: { teacherId: profile.id }, include: { subject: true } });
  for (const link of links) {
    if (!link.subject.hasTest || !link.subject.active) continue;
    const test = await prisma.subjectTest.findUnique({ where: { subjectId: link.subjectId } });
    if (!test) throw new AppError("TEST_REQUIRED", fill(errors.TEST_REQUIRED, { subject: link.subject.name }), { meta: { subject: link.subject.name } });
    const passed = await prisma.testAttempt.findFirst({ where: { teacherId: userId, testId: test.id, passed: true } });
    if (!passed) {
      throw new AppError("TEST_REQUIRED", fill(errors.TEST_REQUIRED, { subject: link.subject.name }), { meta: { subject: link.subject.name } });
    }
  }
  const drafts = await prisma.offer.count({ where: { teacherId: userId, status: "DRAFT" } });
  if (drafts < 1) {
    throw new AppError("TEACHER_PROFILE_INCOMPLETE", errors.TEACHER_PROFILE_INCOMPLETE, { meta: { missing: ["offer"] } });
  }
  await prisma.$transaction(async (tx) => {
    await tx.teacherProfile.update({
      where: { id: profile.id },
      data: { status: "SUBMITTED", submittedAt: now(), version: { increment: 1 } },
    });
    await tx.offer.updateMany({ where: { teacherId: userId, status: "DRAFT" }, data: { status: "PENDING_REVIEW", version: { increment: 1 } } });
    await writeAudit(tx, {
      actorId: userId,
      module: "TEACHER",
      action: "submit",
      entity: "TeacherProfile",
      entityId: profile.id,
      ip,
      after: { status: "SUBMITTED" },
    });
  });
  const reviewers = await prisma.user.findMany({ where: { role: "REVIEWER", status: "ACTIVE" }, select: { id: true } });
  await notifyInApp(reviewers.map((reviewer) => reviewer.id), {
    type: "teacher.submitted",
    title: "A teacher profile is ready for review",
    body: "A teacher submitted a profile for review.",
    link: `/admin/reviews/${profile.id}`,
  });
  return { status: "SUBMITTED" as const };
}
