/** Demo meetings, lesson journals, and payout requests. */
import { randomUUID } from "node:crypto";
import { afterAll, expect, test } from "vitest";
import { formatInTimeZone } from "date-fns-tz";
import { prisma } from "@/lib/prisma";
import { stopQueue } from "@/lib/jobs";
import type { MeetAdapter } from "@/lib/meet";
import { setWeeklyRules } from "@/features/teacher/availabilityService";
import { acceptDemo, proposeNewTime, submitReport } from "@/features/teacher/lessonService";
import { markPayoutPaid, readPayoutAccount, rejectPayout, requestPayout, revealPayoutAccount, upsertPayoutAccount } from "@/features/teacher/payoutService";

const userIds: string[] = [];
const subjectIds: string[] = [];
const levelIds: string[] = [];

const failingMeet: MeetAdapter = {
  async createMeeting() {
    throw new Error("meet down");
  },
  async updateMeeting() {
    throw new Error("meet down");
  },
  async cancelMeeting() {
    return undefined;
  },
};

async function people() {
  const teacherId = randomUUID();
  const studentId = randomUUID();
  const adminId = randomUUID();
  userIds.push(teacherId, studentId, adminId);
  await prisma.user.create({ data: { id: teacherId, name: "Money Teacher", email: `money-${teacherId}@teachly.test`, emailVerified: true, role: "TEACHER", timezone: "UTC", country: "PK" } });
  await prisma.user.create({ data: { id: studentId, name: "Money Student", email: `money-student-${studentId}@teachly.test`, emailVerified: true, role: "STUDENT", timezone: "UTC" } });
  await prisma.user.create({ data: { id: adminId, name: "Money Admin", email: `money-admin-${adminId}@teachly.test`, emailVerified: true, role: "ADMIN", timezone: "UTC" } });
  await prisma.teacherProfile.create({
    data: { userId: teacherId, slug: `money-${teacherId.slice(0, 8)}`, status: "APPROVED", timezone: "UTC", country: "PK", languages: ["en"], teachModes: ["ONLINE"], commissionAckAt: new Date(), approvedAt: new Date() },
  });
  const subject = await prisma.subject.create({ data: { name: `Money ${randomUUID().slice(0, 6)}`, slug: `money-${randomUUID().slice(0, 8)}`, active: true } });
  const level = await prisma.level.create({ data: { name: `Money level ${randomUUID().slice(0, 4)}`, slug: `ml-${randomUUID().slice(0, 8)}` } });
  subjectIds.push(subject.id);
  levelIds.push(level.id);
  const offer = await prisma.offer.create({
    data: { teacherId, title: "Paid conversation hour", subjectId: subject.id, levelId: level.id, format: "ONE_TO_ONE", mode: "ONLINE", priceCents: 4000, status: "LIVE" },
  });
  return { teacherId, studentId, adminId, offerId: offer.id };
}

async function lesson(input: { teacherId: string; studentId: string; offerId: string; kind: "DEMO" | "LESSON"; status: "REQUESTED" | "AWAITING_REPORT"; priceCents: number; startsAt: Date }) {
  const endsAt = new Date(input.startsAt.getTime() + (input.kind === "DEMO" ? 25 : 50) * 60 * 1000);
  return prisma.lesson.create({
    data: {
      teacherId: input.teacherId,
      studentId: input.studentId,
      offerId: input.offerId,
      kind: input.kind,
      format: "ONE_TO_ONE",
      startsAt: input.startsAt,
      endsAt,
      status: input.status,
      priceCents: input.priceCents,
      commissionRateSnapshot: "30.00",
      reportDueAt: input.status === "AWAITING_REPORT" ? new Date(endsAt.getTime() + 24 * 60 * 60 * 1000) : null,
    },
  });
}

afterAll(async () => {
  if (userIds.length) {
    const journals = await prisma.journal.findMany({ where: { createdById: { in: userIds } }, select: { id: true } });
    const journalIds = journals.map((journal) => journal.id);
    if (journalIds.length) await prisma.ledgerLine.deleteMany({ where: { journalId: { in: journalIds } } });
    await prisma.payout.deleteMany({ where: { teacherId: { in: userIds } } });
    if (journalIds.length) await prisma.journal.deleteMany({ where: { id: { in: journalIds } } });
    await prisma.lessonReport.deleteMany({ where: { submittedById: { in: userIds } } });
    await prisma.lesson.deleteMany({ where: { teacherId: { in: userIds } } });
    await prisma.offer.deleteMany({ where: { teacherId: { in: userIds } } });
    await prisma.availabilityRule.deleteMany({ where: { teacherId: { in: userIds } } });
    await prisma.payoutAccount.deleteMany({ where: { teacherId: { in: userIds } } });
    await prisma.teacherProfile.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.notification.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.auditLog.deleteMany({ where: { actorId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  }
  if (subjectIds.length) await prisma.subject.deleteMany({ where: { id: { in: subjectIds } } });
  if (levelIds.length) await prisma.level.deleteMany({ where: { id: { in: levelIds } } });
  await stopQueue();
  await prisma.$disconnect();
});

test("demo accept, reports, and payouts keep the ledger balanced", async () => {
  const { teacherId, studentId, adminId, offerId } = await people();
  const demo = await lesson({ teacherId, studentId, offerId, kind: "DEMO", status: "REQUESTED", priceCents: 0, startsAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000) });
  await expect(acceptDemo(teacherId, demo.id, null, failingMeet)).rejects.toMatchObject({ code: "MEET_UNAVAILABLE" });
  expect((await prisma.lesson.findUniqueOrThrow({ where: { id: demo.id } })).status).toBe("REQUESTED");
  const scheduled = await acceptDemo(teacherId, demo.id, null);
  expect(scheduled.meetUrl).toContain("meet.fake.teachly");

  const proposed = new Date(Date.now() + 50 * 60 * 60 * 1000);
  proposed.setUTCMinutes(0, 0, 0);
  const weekday = (Number(formatInTimeZone(proposed, "UTC", "i")) + 6) % 7;
  await setWeeklyRules(teacherId, [{ weekday, startMin: proposed.getUTCHours() * 60, endMin: (proposed.getUTCHours() + 1) * 60 }], null);
  const race = await lesson({ teacherId, studentId, offerId, kind: "DEMO", status: "REQUESTED", priceCents: 0, startsAt: proposed });
  const raced = await Promise.allSettled([acceptDemo(teacherId, race.id, null), proposeNewTime(teacherId, race.id, proposed, null)]);
  expect(raced.filter((item) => item.status === "fulfilled")).toHaveLength(1);

  const futureEnd = new Date(Date.now() + 60 * 60 * 1000);
  const tooEarly = await prisma.lesson.create({
    data: {
      teacherId, studentId, offerId, kind: "LESSON", format: "ONE_TO_ONE", startsAt: new Date(), endsAt: futureEnd, status: "AWAITING_REPORT", priceCents: 2400, commissionRateSnapshot: "30.00",
    },
  });
  await expect(submitReport(teacherId, tooEarly.id, { attendance: "HELD", progress: [] }, null)).rejects.toMatchObject({ code: "LESSON_NOT_ENDED" });

  const paid = await lesson({ teacherId, studentId, offerId, kind: "LESSON", status: "AWAITING_REPORT", priceCents: 4000, startsAt: new Date(Date.now() - 2 * 60 * 60 * 1000) });
  const held = await submitReport(teacherId, paid.id, { attendance: "HELD", notes: "Solid hour", progress: [{ skill: "Speaking", score: 4 }] }, null);
  expect(held.status).toBe("COMPLETED");
  const lines = await prisma.ledgerLine.findMany({ where: { journal: { sourceKey: `LESSON:${paid.id}:held` } } });
  expect(lines.reduce((sum, line) => sum + line.amountCents, 0)).toBe(0);
  expect(lines.find((line) => line.account === "TEACHER_AVAILABLE")?.amountCents).toBe(-2800);
  await expect(submitReport(teacherId, paid.id, { attendance: "HELD", progress: [] }, null)).rejects.toMatchObject({ code: "REPORT_EXISTS" });
  expect(await prisma.journal.count({ where: { sourceKey: `LESSON:${paid.id}:held` } })).toBe(1);

  const absent = await lesson({ teacherId, studentId, offerId, kind: "LESSON", status: "AWAITING_REPORT", priceCents: 2400, startsAt: new Date(Date.now() - 3 * 60 * 60 * 1000) });
  await submitReport(teacherId, absent.id, { attendance: "STUDENT_ABSENT", progress: [] }, null);
  expect(await prisma.journal.count({ where: { sourceKey: `LESSON:${absent.id}:held` } })).toBe(0);

  const iban = "PK00TESTACCOUNT1234";
  const account = await upsertPayoutAccount(teacherId, { holderName: "Money Teacher", bankName: "Test Bank", country: "PK", account: iban, swift: "TESTPKKA" }, null);
  expect(account.accountLast4).toBe("1234");
  expect(JSON.stringify(await readPayoutAccount(teacherId))).not.toContain(iban);
  await expect(requestPayout(teacherId, 1000, null)).rejects.toMatchObject({ code: "PAYOUT_BELOW_MINIMUM" });
  await expect(requestPayout(teacherId, 5000, null)).rejects.toMatchObject({ code: "PAYOUT_EXCEEDS_BALANCE" });
  const parallel = await Promise.allSettled([requestPayout(teacherId, 2000, null), requestPayout(teacherId, 2000, null)]);
  expect(parallel.filter((item) => item.status === "fulfilled")).toHaveLength(1);
  await expect(upsertPayoutAccount(teacherId, { holderName: "Money Teacher", bankName: "Test Bank", country: "PK", account: "PK00CHANGEDACCOUNT99", version: account.version }, null)).rejects.toMatchObject({ code: "PAYOUT_PENDING_LOCK" });
  const open = await prisma.payout.findFirstOrThrow({ where: { teacherId, status: "REQUESTED" } });
  await rejectPayout({ id: adminId, role: "ADMIN" }, open.id, "Name mismatch", null);
  expect(await prisma.journal.count({ where: { sourceKey: `PAYOUT:${open.id}:paid` } })).toBe(0);
  const again = await requestPayout(teacherId, 2000, null);
  const paidOut = await markPayoutPaid({ id: adminId, role: "ADMIN" }, again.id, "BANK-100", null);
  const payoutLines = await prisma.ledgerLine.findMany({ where: { journalId: paidOut.journalId! } });
  expect(payoutLines.reduce((sum, line) => sum + line.amountCents, 0)).toBe(0);
  const revealed = await revealPayoutAccount({ id: adminId, role: "ADMIN" }, teacherId, null);
  expect(revealed.account).toBe(iban);
  expect(await prisma.auditLog.count({ where: { entityId: account.id, action: "account.reveal" } })).toBe(1);
});
