/** Offers, weekly hours, and the public teacher profile. */
import { randomUUID } from "node:crypto";
import { afterAll, expect, test } from "vitest";
import { prisma } from "@/lib/prisma";
import { stopQueue } from "@/lib/jobs";
import { archiveOffer, createOffer, updateOffer } from "@/features/teacher/offerService";
import { addTimeOff, removeTimeOff, setWeeklyRules } from "@/features/teacher/availabilityService";
import { getPublicTeacher, previewAsStudent } from "@/features/teacher/publicProfile";
import { GET as calculator } from "@/app/api/public/calculator/route";

const userIds: string[] = [];
const subjectIds: string[] = [];
const levelIds: string[] = [];

async function teacher(status: "DRAFT" | "APPROVED" = "DRAFT") {
  const id = randomUUID();
  const slug = `tutor-${id.slice(0, 8)}`;
  await prisma.user.create({
    data: { id, name: "Offer Teacher", email: `offer-${id}@teachly.test`, emailVerified: true, role: "TEACHER", timezone: "Asia/Karachi", country: "PK" },
  });
  await prisma.teacherProfile.create({
    data: {
      userId: id,
      slug,
      status,
      timezone: "Asia/Karachi",
      country: "PK",
      city: "Karachi",
      languages: ["en"],
      teachModes: ["ONLINE"],
      commissionAckAt: new Date(),
    },
  });
  userIds.push(id);
  return { id, slug };
}

afterAll(async () => {
  if (userIds.length) {
    await prisma.lesson.deleteMany({ where: { teacherId: { in: userIds } } });
    await prisma.offerPriceHistory.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.offer.deleteMany({ where: { teacherId: { in: userIds } } });
    await prisma.timeOff.deleteMany({ where: { teacherId: { in: userIds } } });
    await prisma.availabilityRule.deleteMany({ where: { teacherId: { in: userIds } } });
    await prisma.teacherProfile.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.auditLog.deleteMany({ where: { actorId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  }
  if (subjectIds.length) await prisma.subject.deleteMany({ where: { id: { in: subjectIds } } });
  if (levelIds.length) await prisma.level.deleteMany({ where: { id: { in: levelIds } } });
  await stopQueue();
  await prisma.$disconnect();
});

test("offers enforce price, group rules, history, the ten-offer cap, and upcoming lessons", async () => {
  const owner = await teacher("APPROVED");
  const studentId = randomUUID();
  userIds.push(studentId);
  await prisma.user.create({ data: { id: studentId, name: "Student", email: `student-${studentId}@teachly.test`, role: "STUDENT", timezone: "UTC" } });
  const subject = await prisma.subject.create({ data: { name: `Physics ${randomUUID().slice(0, 6)}`, slug: `phy-${randomUUID().slice(0, 8)}`, active: true } });
  const level = await prisma.level.create({ data: { name: `Beginner ${randomUUID().slice(0, 6)}`, slug: `beg-${randomUUID().slice(0, 8)}` } });
  subjectIds.push(subject.id);
  levelIds.push(level.id);
  const base = { subjectId: subject.id, levelId: level.id, mode: "ONLINE" as const, description: null, demoVideoFileId: null };
  await expect(createOffer(owner.id, { ...base, title: "Physics hour one", format: "ONE_TO_ONE", price: "4.00" }, null)).rejects.toMatchObject({ code: "OFFER_PRICE_RANGE" });
  await expect(createOffer(owner.id, { ...base, title: "Physics hour one", format: "ONE_TO_ONE", price: "24.555" }, null)).rejects.toMatchObject({ code: "VALIDATION" });
  await expect(createOffer(owner.id, { ...base, title: "Physics hour one", format: "GROUP", price: "24.00", groupDiscountPct: null, groupMax: null }, null)).rejects.toMatchObject({ code: "VALIDATION" });
  const created = await createOffer(owner.id, { ...base, title: "Physics hour one", format: "ONE_TO_ONE", price: "24.00" }, null);
  await prisma.offer.update({ where: { id: created.id }, data: { status: "LIVE" } });
  const lessonStart = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
  await prisma.lesson.create({
    data: {
      teacherId: owner.id,
      studentId,
      offerId: created.id,
      kind: "LESSON",
      format: "ONE_TO_ONE",
      startsAt: lessonStart,
      endsAt: new Date(lessonStart.getTime() + 50 * 60 * 1000),
      status: "SCHEDULED",
      priceCents: 2400,
      commissionRateSnapshot: "30.00",
    },
  });
  const priced = await updateOffer(owner.id, created.id, { ...base, title: "Physics hour one", format: "ONE_TO_ONE", price: "30.00", version: created.version }, null);
  expect(priced.status).toBe("LIVE");
  expect(await prisma.offerPriceHistory.count({ where: { offerId: created.id } })).toBe(1);
  expect((await prisma.lesson.findFirstOrThrow({ where: { offerId: created.id } })).priceCents).toBe(2400);
  const titled = await updateOffer(owner.id, created.id, { ...base, title: "Physics hour renamed", format: "ONE_TO_ONE", price: "30.00", version: priced.version }, null);
  expect(titled.status).toBe("PENDING_REVIEW");
  await prisma.offer.update({ where: { id: created.id }, data: { status: "LIVE" } });
  await expect(archiveOffer(owner.id, created.id, null)).rejects.toMatchObject({ code: "OFFER_HAS_UPCOMING_LESSONS" });
  expect(await prisma.lesson.count({ where: { offerId: created.id } })).toBe(1);
  for (let index = 0; index < 9; index += 1) {
    await createOffer(owner.id, { ...base, title: `Physics extra ${index} ok`, format: "ONE_TO_ONE", price: "20.00" }, null);
  }
  await expect(createOffer(owner.id, { ...base, title: "Physics over the cap", format: "ONE_TO_ONE", price: "20.00" }, null)).rejects.toMatchObject({ code: "OFFER_LIMIT" });
});

test("availability keeps booked lessons, and the public profile hides drafts", async () => {
  const owner = await teacher("DRAFT");
  await expect(setWeeklyRules(owner.id, [{ weekday: 0, startMin: 9 * 60, endMin: 12 * 60 }, { weekday: 0, startMin: 11 * 60, endMin: 13 * 60 }], null)).rejects.toMatchObject({ code: "VALIDATION" });
  await setWeeklyRules(owner.id, [{ weekday: 1, startMin: 18 * 60, endMin: 20 * 60 }], null);
  const studentId = randomUUID();
  userIds.push(studentId);
  await prisma.user.create({ data: { id: studentId, name: "Learner", email: `learner-${studentId}@teachly.test`, role: "STUDENT", timezone: "UTC" } });
  const subject = await prisma.subject.create({ data: { name: `Chem ${randomUUID().slice(0, 6)}`, slug: `chem-${randomUUID().slice(0, 8)}`, active: true } });
  const level = await prisma.level.create({ data: { name: `Level ${randomUUID().slice(0, 6)}`, slug: `lv-${randomUUID().slice(0, 8)}` } });
  subjectIds.push(subject.id);
  levelIds.push(level.id);
  const offer = await createOffer(owner.id, { title: "Chemistry hour", subjectId: subject.id, levelId: level.id, format: "ONE_TO_ONE", mode: "ONLINE", price: "24.00", description: null, demoVideoFileId: null }, null);
  const startsAt = new Date(Date.now() + 8 * 24 * 60 * 60 * 1000);
  await prisma.lesson.create({
    data: {
      teacherId: owner.id,
      studentId,
      offerId: offer.id,
      kind: "LESSON",
      format: "ONE_TO_ONE",
      startsAt,
      endsAt: new Date(startsAt.getTime() + 50 * 60 * 1000),
      status: "SCHEDULED",
      priceCents: 2400,
      commissionRateSnapshot: "30.00",
    },
  });
  const cleared = await setWeeklyRules(owner.id, [], null);
  expect(cleared.kept).toBe(1);
  expect(await prisma.lesson.count({ where: { offerId: offer.id, status: "SCHEDULED" } })).toBe(1);
  const past = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
  await expect(addTimeOff(owner.id, { startsAt: past, endsAt: new Date().toISOString() }, null)).rejects.toMatchObject({ code: "VALIDATION" });
  const start = new Date(Date.now() + 3 * 60 * 60 * 1000);
  const block = await addTimeOff(owner.id, { startsAt: start.toISOString(), endsAt: new Date(start.getTime() + 2 * 60 * 60 * 1000).toISOString(), reason: "Travel" }, null);
  await removeTimeOff(owner.id, block.id, null);
  expect(await prisma.timeOff.count({ where: { teacherId: owner.id } })).toBe(0);
  const preview = await previewAsStudent(owner.id);
  expect(preview.preview).toBe(true);
  await expect(getPublicTeacher(owner.slug)).rejects.toMatchObject({ code: "NOT_FOUND" });
  await prisma.teacherProfile.update({ where: { userId: owner.id }, data: { status: "APPROVED" } });
  await prisma.offer.update({ where: { id: offer.id }, data: { status: "LIVE" } });
  const visible = await getPublicTeacher(owner.slug);
  expect(visible.city).toBeNull();
  expect(visible.offers[0]?.studentPriceCents).toBe(2400);
  expect(JSON.stringify(visible)).not.toContain(`offer-${owner.id}`);
  const quote = await calculator(new Request("http://localhost/api/public/calculator?rate=20&lessons=10"));
  expect(quote.status).toBe(200);
  const body = (await quote.json()) as { data: { netCents: number; grossCents: number } };
  expect(body.data.grossCents).toBe(80000);
  expect(body.data.netCents).toBe(56000);
});
