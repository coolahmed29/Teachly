/** Demo teacher data: students, offers, lessons in every state, reports, earnings, and payouts. Run: pnpm db:seed:demo [--teacher=email] */
import "dotenv/config";
import { hashPassword } from "better-auth/crypto";
import { prisma } from "../src/lib/prisma";
import { getEnv } from "../src/lib/env";
import { stopQueue } from "../src/lib/jobs";
import { FakeMeetAdapter } from "../src/lib/meet";
import { ensureTeacherProfile } from "../src/features/teacher/bootstrap";
import { recomputeCompleteness } from "../src/features/teacher/context";
import { createOffer, updateOffer } from "../src/features/teacher/offerService";
import { addTimeOff, setWeeklyRules } from "../src/features/teacher/availabilityService";
import { acceptDemo, openReportsDue, submitReport } from "../src/features/teacher/lessonService";
import { markPayoutPaid, requestPayout, upsertPayoutAccount } from "../src/features/teacher/payoutService";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const meet = new FakeMeetAdapter();

async function ensureUser(email: string, password: string, name: string, role: string, timezone: string) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return existing;
  const id = crypto.randomUUID();
  return prisma.user.create({
    data: {
      id,
      name,
      email,
      emailVerified: true,
      role,
      status: "ACTIVE",
      timezone,
      country: "PK",
      policiesAcceptedAt: new Date(),
      accounts: { create: { id: crypto.randomUUID(), accountId: id, providerId: "credential", password: await hashPassword(password) } },
    },
  });
}

const env = getEnv();
const teacherArg = process.argv.find((arg) => arg.startsWith("--teacher="))?.slice("--teacher=".length).toLowerCase();

const admin = await prisma.user.findUniqueOrThrow({ where: { email: env.ADMIN_EMAIL.toLowerCase() } });
const settings = await prisma.settings.findUniqueOrThrow({ where: { id: 1 } });

let teacher: Awaited<ReturnType<typeof ensureUser>>;
if (teacherArg) {
  const found = await prisma.user.findUnique({ where: { email: teacherArg } });
  if (!found) throw new Error(`No user with email ${teacherArg}. Register first, then run again.`);
  teacher = await prisma.user.update({ where: { id: found.id }, data: { role: "TEACHER", emailVerified: true } });
} else {
  teacher = await ensureUser("teacher@teachly.test", "TeacherDemo!123", "Sana Malik", "TEACHER", "Asia/Karachi");
}

if ((await prisma.lesson.count({ where: { teacherId: teacher.id } })) > 0) {
  console.log(`demo data already exists for ${teacher.email}; nothing to do`);
  await stopQueue();
  await prisma.$disconnect();
  process.exit(0);
}

const profile = await ensureTeacherProfile(teacher);
const subjects = await prisma.subject.findMany({ where: { slug: { in: ["english", "ielts", "mathematics"] } } });
const levels = await prisma.level.findMany({ where: { slug: { in: ["intermediate", "advanced", "upper-intermediate"] } } });
const bySubject = (slug: string) => subjects.find((s) => s.slug === slug)!.id;
const byLevel = (slug: string) => levels.find((l) => l.slug === slug)!.id;

await prisma.$transaction(async (tx) => {
  await tx.teacherProfile.update({
    where: { id: profile.id },
    data: {
      status: "APPROVED",
      headline: "IELTS and spoken English coach for adults",
      about: "I help adult learners speak with confidence and reach their IELTS band. Every lesson has a clear goal, live practice, and homework you can finish in twenty minutes.",
      country: "PK",
      city: "Lahore",
      timezone: "Asia/Karachi",
      languages: ["en", "ur"],
      teachModes: ["ONLINE"],
      yearsExperience: "Y3_5",
      highestDegree: "MA English Linguistics",
      institute: "University of the Punjab",
      submittedAt: new Date(Date.now() - 20 * DAY),
      approvedAt: new Date(Date.now() - 18 * DAY),
      approvedById: admin.id,
    },
  });
  await tx.teacherSubject.createMany({ data: subjects.map((s) => ({ teacherId: profile.id, subjectId: s.id })), skipDuplicates: true });
  await tx.teacherLevel.createMany({ data: levels.map((l) => ({ teacherId: profile.id, levelId: l.id })), skipDuplicates: true });
  await recomputeCompleteness(tx, profile.id);
});

const weekly = [1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, startMin: 9 * 60, endMin: 21 * 60 }));
await setWeeklyRules(teacher.id, weekly, null);
await addTimeOff(teacher.id, { startsAt: new Date(Date.now() + 10 * DAY).toISOString(), endsAt: new Date(Date.now() + 12 * DAY).toISOString(), reason: "Family wedding" }, null);

async function offer(input: Parameters<typeof createOffer>[1], status: "LIVE" | "PAUSED" | "PENDING_REVIEW") {
  const created = await createOffer(teacher.id, input, null);
  return prisma.offer.update({ where: { id: created.id }, data: { status } });
}

const ielts = await offer({ title: "IELTS Speaking and Writing Coaching", subjectId: bySubject("ielts"), levelId: byLevel("advanced"), format: "ONE_TO_ONE", mode: "ONLINE", price: "25", description: "Band 6.5 to 7.5: mock tests, feedback on every answer, and a weekly writing task." }, "LIVE");
let spoken = await offer({ title: "Conversational English for Adults", subjectId: bySubject("english"), levelId: byLevel("intermediate"), format: "ONE_TO_ONE", mode: "ONLINE", price: "15", description: "Everyday conversation, pronunciation, and confidence for work and travel." }, "LIVE");
spoken = await updateOffer(teacher.id, spoken.id, { title: spoken.title, subjectId: spoken.subjectId, levelId: spoken.levelId, format: "ONE_TO_ONE", mode: "ONLINE", price: "18", description: spoken.description, version: spoken.version }, null);
const maths = await offer({ title: "Group Maths Revision for O Levels", subjectId: bySubject("mathematics"), levelId: byLevel("intermediate"), format: "GROUP", mode: "ONLINE", price: "15", groupDiscountPct: 20, groupMax: 4, description: "Past papers and exam technique in a small group." }, "LIVE");
await offer({ title: "Advanced Grammar Workshop for Writers", subjectId: bySubject("english"), levelId: byLevel("advanced"), format: "ONE_TO_ONE", mode: "ONLINE", price: "22" }, "PAUSED");
await offer({ title: "A Level Mathematics Exam Preparation", subjectId: bySubject("mathematics"), levelId: byLevel("upper-intermediate"), format: "ONE_TO_ONE", mode: "ONLINE", price: "28" }, "PENDING_REVIEW");

const names = ["Ali Raza", "Fatima Khan", "Hamza Siddiqui", "Ayesha Noor", "Bilal Ahmed", "Zainab Hussain"];
const students: Awaited<ReturnType<typeof ensureUser>>[] = [];
for (const [index, name] of names.entries()) {
  students.push(await ensureUser(`student${index + 1}@teachly.test`, "StudentDemo!123", name, "STUDENT", "Asia/Karachi"));
}

type OfferRow = { id: string; priceCents: number; format: "ONE_TO_ONE" | "GROUP"; title: string };
async function lesson(o: OfferRow, studentIndex: number, startsAt: Date, kind: "DEMO" | "LESSON", status: "REQUESTED" | "RESCHEDULE_PROPOSED" | "SCHEDULED" | "CANCELLED", extra: { proposedStartsAt?: Date } = {}) {
  const minutes = kind === "DEMO" ? settings.demoMinutes : settings.lessonMinutes;
  const endsAt = new Date(startsAt.getTime() + minutes * 60 * 1000);
  const meeting = status === "SCHEDULED" ? await meet.createMeeting({ title: o.title, startsAt, endsAt, attendees: [teacher.email, students[studentIndex].email] }) : null;
  return prisma.lesson.create({
    data: {
      teacherId: teacher.id,
      studentId: students[studentIndex].id,
      offerId: o.id,
      kind,
      format: o.format,
      startsAt,
      endsAt,
      status,
      proposedStartsAt: extra.proposedStartsAt ?? null,
      priceCents: kind === "DEMO" ? 0 : o.priceCents,
      commissionRateSnapshot: settings.commissionRate,
      meetEventId: meeting?.eventId ?? null,
      meetUrl: meeting?.meetUrl ?? null,
    },
  });
}

function at(daysFromNow: number, hourUtc: number) {
  const d = new Date(Date.now() + daysFromNow * DAY);
  d.setUTCHours(hourUtc, 0, 0, 0);
  return d;
}

// Upcoming: demo requests to accept or move, one accepted demo, lessons soon.
await lesson(ielts, 0, at(2, 10), "DEMO", "REQUESTED");
await lesson(spoken, 1, at(3, 12), "DEMO", "REQUESTED");
const toAccept = await lesson(ielts, 2, at(4, 11), "DEMO", "REQUESTED");
await acceptDemo(teacher.id, toAccept.id, null, meet);
await lesson(spoken, 3, at(5, 13), "DEMO", "RESCHEDULE_PROPOSED", { proposedStartsAt: at(6, 13) });
const soon = new Date(Math.ceil((Date.now() + 15 * 60 * 1000) / (5 * 60 * 1000)) * 5 * 60 * 1000);
await lesson(ielts, 0, soon, "LESSON", "SCHEDULED");
await lesson(spoken, 1, at(1, 9), "LESSON", "SCHEDULED");
await lesson(maths, 4, at(1, 14), "LESSON", "SCHEDULED");
await lesson(ielts, 5, at(4, 15), "LESSON", "SCHEDULED");
await lesson(spoken, 2, at(7, 10), "LESSON", "CANCELLED");

// Past lessons: scheduled in the past, then moved to AWAITING_REPORT by the real job.
const past = [
  { o: ielts, s: 0, start: new Date(Date.now() - 26 * DAY), report: "HELD" },
  { o: spoken, s: 1, start: new Date(Date.now() - 23 * DAY), report: "HELD" },
  { o: ielts, s: 2, start: new Date(Date.now() - 19 * DAY), report: "HELD" },
  { o: maths, s: 4, start: new Date(Date.now() - 16 * DAY), report: "HELD" },
  { o: ielts, s: 0, start: new Date(Date.now() - 12 * DAY), report: "HELD" },
  { o: spoken, s: 3, start: new Date(Date.now() - 9 * DAY), report: "STUDENT_ABSENT" },
  { o: ielts, s: 5, start: new Date(Date.now() - 7 * DAY), report: "HELD" },
  { o: spoken, s: 1, start: new Date(Date.now() - 5 * DAY), report: "HELD" },
  { o: maths, s: 4, start: new Date(Date.now() - 4 * DAY), report: "TEACHER_ABSENT" },
  { o: ielts, s: 2, start: new Date(Date.now() - 3 * DAY), report: "HELD" },
  { o: spoken, s: 3, start: new Date(Date.now() - 30 * HOUR), report: null },
  { o: ielts, s: 5, start: new Date(Date.now() - 6 * HOUR), report: null },
  { o: maths, s: 4, start: new Date(Date.now() - 3 * HOUR), report: null },
] as const;
const pastLessons = [];
for (const row of past) {
  const start = new Date(Math.floor(row.start.getTime() / HOUR) * HOUR);
  pastLessons.push({ row, lesson: await lesson(row.o, row.s, start, "LESSON", "SCHEDULED") });
}
await openReportsDue();

const notes = [
  "Worked on Part 2 cue cards. Fluency is better; still pausing before complex answers.",
  "Practised small talk and phrasal verbs for the office. Good energy today.",
  "Timed Task 2 essay. Ideas are strong; paragraph linking needs work.",
  "Simultaneous equations and quadratics past paper. Two careless sign errors.",
];
let n = 0;
for (const { row, lesson: l } of pastLessons) {
  if (!row.report) continue;
  await submitReport(
    teacher.id,
    l.id,
    row.report === "HELD"
      ? {
          attendance: "HELD",
          notes: notes[n % notes.length],
          progress: [
            { skill: "Speaking", score: 3 + (n % 3) },
            { skill: "Vocabulary", score: 2 + (n % 4) },
          ],
          homeworkTitle: "Write a 250-word opinion essay",
          homeworkDueAt: new Date(l.endsAt.getTime() + 3 * DAY).toISOString(),
        }
      : { attendance: row.report, notes: row.report === "STUDENT_ABSENT" ? "Student did not join; waited 15 minutes." : "Power cut; could not teach.", progress: [] },
    null,
  );
  n += 1;
}

// Payouts: one paid by admin, one waiting for admin.
await upsertPayoutAccount(teacher.id, { holderName: teacher.name, bankName: "Meezan Bank", country: "PK", account: "PK36MEZN0001230104567890", swift: "MEZNPKKA" }, null);
const first = await requestPayout(teacher.id, 5000, null);
await markPayoutPaid({ id: admin.id, role: admin.role }, first.id, "TRX-DEMO-0001", null);
await requestPayout(teacher.id, 3000, null);

const counts = await prisma.lesson.groupBy({ by: ["status"], where: { teacherId: teacher.id }, _count: true });
console.log(`demo data ready for ${teacher.email}`);
for (const c of counts) console.log(`  ${c.status}: ${c._count}`);

await stopQueue();
await prisma.$disconnect();
