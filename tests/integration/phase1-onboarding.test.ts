/** Teacher registration, onboarding, subject test, and staff review. */
import { randomUUID } from "node:crypto";
import { afterAll, expect, test } from "vitest";
import { hashPassword } from "better-auth/crypto";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/errors";
import { stopQueue } from "@/lib/jobs";
import { resetClock, setClock } from "@/lib/time";
import { confirmUpload, createMemoryStore, presignUpload } from "@/lib/storage";
import { registerTeacher } from "@/features/teacher/register";
import { createDocument, submitForReview, updateProfile, updateQualifications } from "@/features/teacher/profileService";
import { startTest, submitTest } from "@/features/teacher/testService";
import { approveReview, openReviewDocument, requestChanges, startReview, suspendTeacher } from "@/features/teacher/reviewService";
import { getPublicTeacher } from "@/features/teacher/publicProfile";
import { POST as registerRoute } from "@/app/api/auth/register/teacher/route";

const userIds: string[] = [];
const subjectIds: string[] = [];
const levelIds: string[] = [];

async function verifiedTeacher(name: string) {
  const email = `teacher-${randomUUID()}@teachly.test`;
  const password = "TeacherPass!123";
  const created = await registerTeacher(
    { name, email, password, country: "PK", timezone: "Asia/Karachi", acceptPolicies: true, acknowledgeCommission: true },
    null,
  );
  userIds.push(created.userId);
  await prisma.user.update({ where: { id: created.userId }, data: { emailVerified: true } });
  return { ...created, email, password };
}

afterAll(async () => {
  resetClock();
  if (userIds.length) {
    await prisma.reviewAction.deleteMany({ where: { teacher: { userId: { in: userIds } } } });
    await prisma.testAttempt.deleteMany({ where: { teacherId: { in: userIds } } });
    await prisma.teacherDocument.deleteMany({ where: { teacherId: { in: userIds } } });
    await prisma.offer.deleteMany({ where: { teacherId: { in: userIds } } });
    await prisma.teacherProfile.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.file.deleteMany({ where: { ownerId: { in: userIds } } });
    await prisma.notification.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.auditLog.deleteMany({ where: { actorId: { in: userIds } } });
    await prisma.session.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.account.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  }
  if (subjectIds.length) {
    await prisma.testQuestion.deleteMany({ where: { test: { subjectId: { in: subjectIds } } } });
    await prisma.subjectTest.deleteMany({ where: { subjectId: { in: subjectIds } } });
    await prisma.subject.deleteMany({ where: { id: { in: subjectIds } } });
  }
  if (levelIds.length) await prisma.level.deleteMany({ where: { id: { in: levelIds } } });
  await stopQueue();
  await prisma.$disconnect();
});

test("registration requires both checkboxes, rejects a duplicate email, and suffixes a clashing slug", async () => {
  await expect(
    registerTeacher(
      { name: "No Policy", email: "no-policy@teachly.test", password: "TeacherPass!123", country: "PK", timezone: "UTC", acceptPolicies: false, acknowledgeCommission: true },
      null,
    ),
  ).rejects.toMatchObject({ code: "POLICIES_REQUIRED" });
  await expect(
    registerTeacher(
      { name: "No Commission", email: "no-fee@teachly.test", password: "TeacherPass!123", country: "PK", timezone: "UTC", acceptPolicies: true, acknowledgeCommission: false },
      null,
    ),
  ).rejects.toMatchObject({ code: "COMMISSION_ACK_REQUIRED" });
  const slugName = `Slug ${randomUUID().slice(0, 8)}`;
  const email = `dup-${randomUUID()}@teachly.test`;
  const first = await registerTeacher(
    { name: slugName, email, password: "TeacherPass!123", country: "AE", timezone: "Asia/Dubai", acceptPolicies: true, acknowledgeCommission: true },
    "203.0.113.20",
  );
  userIds.push(first.userId);
  await expect(
    registerTeacher(
      { name: slugName, email, password: "TeacherPass!123", country: "AE", timezone: "Asia/Dubai", acceptPolicies: true, acknowledgeCommission: true },
      null,
    ),
  ).rejects.toMatchObject({ code: "EMAIL_IN_USE" });
  const second = await registerTeacher(
    { name: slugName, email: `slug-${randomUUID()}@teachly.test`, password: "TeacherPass!123", country: "AE", timezone: "Asia/Dubai", acceptPolicies: true, acknowledgeCommission: true },
    null,
  );
  userIds.push(second.userId);
  expect(second.slug).toBe(`${first.slug}-2`);
  const profile = await prisma.teacherProfile.findUniqueOrThrow({ where: { userId: first.userId } });
  expect(profile.status).toBe("DRAFT");
  expect(profile.commissionAckAt).toBeTruthy();
  const route = await registerRoute(
    new Request("http://localhost:3000/api/auth/register/teacher", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "http://localhost:3000", "x-forwarded-for": "203.0.113.21" },
      body: JSON.stringify({
        name: "Route Teacher",
        email: `route-${randomUUID()}@teachly.test`,
        password: "TeacherPass!123",
        country: "GB",
        timezone: "Europe/London",
        acceptPolicies: false,
        acknowledgeCommission: true,
      }),
    }),
  );
  expect(route.status).toBe(422);
  const body = (await route.json()) as { error: { code: string } };
  expect(body.error.code).toBe("POLICIES_REQUIRED");
});

test("an unverified teacher cannot update the profile", async () => {
  const created = await registerTeacher(
    { name: "Unverified Teacher", email: `unverified-${randomUUID()}@teachly.test`, password: "TeacherPass!123", country: "PK", timezone: "Asia/Karachi", acceptPolicies: true, acknowledgeCommission: true },
    null,
  );
  userIds.push(created.userId);
  await expect(updateProfile(created.userId, { version: 1, city: "Karachi" }, null)).rejects.toBeInstanceOf(AppError);
  await expect(updateProfile(created.userId, { version: 1, city: "Karachi" }, null)).rejects.toMatchObject({ code: "FORBIDDEN" });
});

test("profile limits persist completeness, documents keep history, and a foreign file is hidden", async () => {
  const teacher = await verifiedTeacher("Profile Teacher");
  const profile = await prisma.teacherProfile.findUniqueOrThrow({ where: { userId: teacher.userId } });
  await expect(updateProfile(teacher.userId, { version: profile.version, headline: "Too short" }, null)).rejects.toBeInstanceOf(AppError);
  const about = "I teach live English lessons with clear goals and homework after every class. Students leave knowing the next step.";
  const saved = await updateProfile(
    teacher.userId,
    { version: profile.version, headline: "English for adults", about, city: "Karachi", languages: ["en"] },
    null,
  );
  expect(saved.completeness).toBeGreaterThan(0);
  const stored = await prisma.teacherProfile.findUniqueOrThrow({ where: { id: profile.id } });
  expect(stored.completeness).toBe(saved.completeness);
  expect(stored.about).not.toContain("<");

  const subject = await prisma.subject.create({ data: { name: `English ${randomUUID().slice(0, 8)}`, slug: `eng-${randomUUID().slice(0, 8)}`, active: true, hasTest: false } });
  const inactive = await prisma.subject.create({ data: { name: `Old ${randomUUID().slice(0, 8)}`, slug: `old-${randomUUID().slice(0, 8)}`, active: false } });
  const level = await prisma.level.create({ data: { name: `Intermediate ${randomUUID().slice(0, 6)}`, slug: `lvl-${randomUUID().slice(0, 8)}` } });
  subjectIds.push(subject.id, inactive.id);
  levelIds.push(level.id);
  await expect(
    updateQualifications(
      teacher.userId,
      { version: stored.version, subjectIds: [inactive.id], levelIds: [level.id], systemIds: [], teachModes: ["ONLINE"], yearsExperience: "Y3_5", highestDegree: "BA", institute: "Karachi University", isFresh: false },
      null,
    ),
  ).rejects.toMatchObject({ code: "SUBJECT_INACTIVE" });
  const qualified = await updateQualifications(
    teacher.userId,
    { version: stored.version, subjectIds: [subject.id], levelIds: [level.id], systemIds: [], teachModes: ["ONLINE"], yearsExperience: "Y3_5", highestDegree: "BA", institute: "Karachi University", isFresh: false },
    null,
  );
  expect(qualified.completeness).toBeGreaterThan(stored.completeness);

  const store = createMemoryStore();
  await expect(presignUpload(teacher.userId, { kind: "ID_DOCUMENT", mime: "image/jpeg", size: 11 * 1024 * 1024 }, store)).rejects.toBeInstanceOf(AppError);
  const good = await presignUpload(teacher.userId, { kind: "ID_DOCUMENT", mime: "image/jpeg", size: 1200 }, store);
  store.put(good.storageKey, "image/jpeg", 1200);
  await confirmUpload(teacher.userId, good.fileId, store);
  const idDoc = await createDocument(teacher.userId, { kind: "ID", fileId: good.fileId }, null);
  const stranger = await verifiedTeacher("Other Teacher");
  await expect(createDocument(stranger.userId, { kind: "ID", fileId: good.fileId }, null)).rejects.toMatchObject({ code: "NOT_FOUND" });
  await prisma.teacherDocument.update({ where: { id: idDoc.documentId }, data: { status: "REJECTED", rejectReason: "Blurry scan" } });
  const replacement = await presignUpload(teacher.userId, { kind: "ID_DOCUMENT", mime: "image/png", size: 1400 }, store);
  store.put(replacement.storageKey, "image/png", 1400);
  await confirmUpload(teacher.userId, replacement.fileId, store);
  await createDocument(teacher.userId, { kind: "ID", fileId: replacement.fileId }, null);
  expect(await prisma.teacherDocument.count({ where: { teacherId: teacher.userId, kind: "ID" } })).toBe(2);
});

test("the subject test hides answers, enforces the deadline and pass mark, and stops after two attempts", async () => {
  const teacher = await verifiedTeacher("Test Teacher");
  const subject = await prisma.subject.create({
    data: { name: `IELTS ${randomUUID().slice(0, 8)}`, slug: `ielts-${randomUUID().slice(0, 8)}`, hasTest: true, active: true },
  });
  subjectIds.push(subject.id);
  const testRow = await prisma.subjectTest.create({ data: { subjectId: subject.id, questionCount: 2, durationMin: 30, active: true } });
  await prisma.testQuestion.createMany({
    data: [0, 1, 2, 3].map((index) => ({
      testId: testRow.id,
      prompt: `Question ${index}`,
      options: ["alpha", "beta", "gamma", "delta"],
      correctIndex: 1,
      active: true,
    })),
  });
  const started = await startTest(teacher.userId, subject.id);
  expect(started.questions).toHaveLength(2);
  for (const question of started.questions) {
    expect(Object.keys(question).sort()).toEqual(["id", "options", "prompt"]);
  }
  const passed = await submitTest(
    teacher.userId,
    started.attemptId,
    started.questions.map(() => 1),
  );
  expect(passed.passed).toBe(true);
  expect(passed.scorePct).toBe(100);
  const second = await startTest(teacher.userId, subject.id);
  setClock(() => new Date(second.deadlineAt.getTime() + 1000));
  await expect(submitTest(teacher.userId, second.attemptId, [1, 1])).rejects.toMatchObject({ code: "TEST_DEADLINE_PASSED" });
  resetClock();
  const late = await prisma.testAttempt.findUniqueOrThrow({ where: { id: second.attemptId } });
  expect(late.answers).toBeNull();
  await expect(startTest(teacher.userId, subject.id)).rejects.toMatchObject({ code: "TEST_ATTEMPTS_EXHAUSTED" });
});

test("submit moves draft offers in the same transaction, and review approval publishes them", async () => {
  const teacher = await verifiedTeacher("Review Teacher");
  const subject = await prisma.subject.create({ data: { name: `Math ${randomUUID().slice(0, 8)}`, slug: `math-${randomUUID().slice(0, 8)}`, hasTest: true, active: true } });
  const level = await prisma.level.create({ data: { name: `Advanced ${randomUUID().slice(0, 6)}`, slug: `adv-${randomUUID().slice(0, 8)}` } });
  subjectIds.push(subject.id);
  levelIds.push(level.id);
  const testRow = await prisma.subjectTest.create({ data: { subjectId: subject.id, questionCount: 1, durationMin: 30, active: true } });
  const question = await prisma.testQuestion.create({
    data: { testId: testRow.id, prompt: "Two plus two", options: ["3", "4", "5", "6"], correctIndex: 1, active: true },
  });
  const profile = await prisma.teacherProfile.findUniqueOrThrow({ where: { userId: teacher.userId } });
  await updateProfile(teacher.userId, { version: profile.version, headline: "Mathematics tutor", about: "A".repeat(100), city: "London", languages: ["en"] }, null);
  const afterProfile = await prisma.teacherProfile.findUniqueOrThrow({ where: { id: profile.id } });
  await updateQualifications(
    teacher.userId,
    { version: afterProfile.version, subjectIds: [subject.id], levelIds: [level.id], systemIds: [], teachModes: ["ONLINE"], yearsExperience: "Y5_10", isFresh: true },
    null,
  );
  const store = createMemoryStore();
  const idFile = await presignUpload(teacher.userId, { kind: "ID_DOCUMENT", mime: "application/pdf", size: 2000 }, store);
  store.put(idFile.storageKey, "application/pdf", 2000);
  await confirmUpload(teacher.userId, idFile.fileId, store);
  const idDoc = await createDocument(teacher.userId, { kind: "ID", fileId: idFile.fileId }, null);
  const video = await presignUpload(teacher.userId, { kind: "DEMO_VIDEO", mime: "video/mp4", size: 4000 }, store);
  store.put(video.storageKey, "video/mp4", 4000);
  await confirmUpload(teacher.userId, video.fileId, store);
  const videoDoc = await createDocument(teacher.userId, { kind: "DEMO_VIDEO", fileId: video.fileId }, null);
  const photo = await presignUpload(teacher.userId, { kind: "AVATAR", mime: "image/jpeg", size: 800 }, store);
  store.put(photo.storageKey, "image/jpeg", 800);
  await confirmUpload(teacher.userId, photo.fileId, store);
  const withPhoto = await prisma.teacherProfile.findUniqueOrThrow({ where: { id: profile.id } });
  await updateProfile(teacher.userId, { version: withPhoto.version, photoFileId: photo.fileId }, null);
  const ready = await prisma.teacherProfile.findUniqueOrThrow({ where: { id: profile.id } });
  await expect(submitForReview(teacher.userId, ready.version, null)).rejects.toMatchObject({ code: "TEST_REQUIRED" });
  const attempt = await startTest(teacher.userId, subject.id);
  expect(attempt.questions[0]?.id).toBe(question.id);
  await submitTest(teacher.userId, attempt.attemptId, [1]);
  const beforeOffer = await prisma.teacherProfile.findUniqueOrThrow({ where: { id: profile.id } });
  await expect(submitForReview(teacher.userId, beforeOffer.version, null)).rejects.toMatchObject({ code: "TEACHER_PROFILE_INCOMPLETE" });
  await prisma.offer.create({
    data: { teacherId: teacher.userId, title: "Algebra foundations", subjectId: subject.id, levelId: level.id, format: "ONE_TO_ONE", mode: "ONLINE", priceCents: 2400, status: "DRAFT" },
  });
  const submitted = await submitForReview(teacher.userId, beforeOffer.version, null);
  expect(submitted.status).toBe("SUBMITTED");
  expect(await prisma.offer.findFirstOrThrow({ where: { teacherId: teacher.userId } })).toMatchObject({ status: "PENDING_REVIEW" });

  const reviewerId = randomUUID();
  const adminId = randomUUID();
  userIds.push(reviewerId, adminId);
  await prisma.user.create({ data: { id: reviewerId, name: "Reviewer", email: `reviewer-${reviewerId}@teachly.test`, emailVerified: true, role: "REVIEWER", timezone: "UTC", accounts: { create: { id: randomUUID(), accountId: reviewerId, providerId: "credential", password: await hashPassword("ReviewerPass!123") } } } });
  await prisma.user.create({ data: { id: adminId, name: "Admin", email: `admin-${adminId}@teachly.test`, emailVerified: true, role: "ADMIN", timezone: "UTC" } });
  const reviewer = { id: reviewerId, role: "REVIEWER" };
  await expect(approveReview(reviewer, profile.id, undefined, null)).rejects.toMatchObject({ code: "INVALID_TRANSITION" });
  await startReview(reviewer, profile.id, null);
  await expect(approveReview(reviewer, profile.id, undefined, null)).rejects.toMatchObject({ code: "VALIDATION" });
  await requestChanges(reviewer, profile.id, [{ item: "video", note: "Record the demo in landscape." }, { item: "headline", note: "Say who the lessons are for." }], [{ documentId: videoDoc.documentId, status: "REJECTED", reason: "Too dark to see the board." }], null);
  const notes = await prisma.reviewAction.findFirstOrThrow({ where: { teacherId: profile.id, action: "REQUEST_CHANGES" } });
  expect(notes.items).toMatchObject([{ item: "video" }, { item: "headline" }]);
  await prisma.teacherDocument.update({ where: { id: videoDoc.documentId }, data: { status: "ACCEPTED", rejectReason: null } });
  await prisma.teacherProfile.update({ where: { id: profile.id }, data: { status: "IN_REVIEW" } });
  await approveReview(reviewer, profile.id, [{ documentId: idDoc.documentId, status: "ACCEPTED" }, { documentId: videoDoc.documentId, status: "ACCEPTED" }], null);
  expect((await prisma.offer.findFirstOrThrow({ where: { teacherId: teacher.userId } })).status).toBe("LIVE");
  const visible = await getPublicTeacher(profile.slug);
  expect(visible.offers).toHaveLength(1);
  expect(JSON.stringify(visible)).not.toContain(teacher.email);
  const opensBefore = await prisma.auditLog.count({ where: { entityId: idDoc.documentId, action: "document.open" } });
  await openReviewDocument(reviewer, idDoc.documentId, "203.0.113.30", store);
  expect(await prisma.auditLog.count({ where: { entityId: idDoc.documentId, action: "document.open" } })).toBe(opensBefore + 1);
  await suspendTeacher({ id: adminId, role: "ADMIN" }, profile.id, "Policy breach on the demo.", null);
  await expect(getPublicTeacher(profile.slug)).rejects.toMatchObject({ code: "NOT_FOUND" });
  expect((await prisma.offer.findFirstOrThrow({ where: { teacherId: teacher.userId } })).status).toBe("LIVE");
});
