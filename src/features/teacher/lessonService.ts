/** Demo requests, lesson reports, and the held-lesson journal. */
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/errors";
import { errors } from "@/lib/messages";
import { assertOwner } from "@/lib/api/handler";
import { writeAudit } from "@/lib/audit";
import { now } from "@/lib/time";
import { getMeetAdapter, type MeetAdapter } from "@/lib/meet";
import { sendEmail } from "@/lib/email";
import { getEnv } from "@/lib/env";
import { plainText, requireVerifiedTeacher } from "@/features/teacher/context";
import { assertLessonTransition } from "@/features/teacher/teacherTransitions";
import { availableSlots } from "@/features/teacher/availability";
import { lessonHeldJournal } from "@/features/teacher/ledgerPostings";
import { notifyInApp, notifyTeacher } from "@/features/teacher/notify";

const BLOCKING = ["REQUESTED", "RESCHEDULE_PROPOSED", "SCHEDULED"] as const;

async function ownLesson(userId: string, lessonId: string) {
  const lesson = await prisma.lesson.findUnique({ where: { id: lessonId }, include: { teacher: true, student: true, offer: true } });
  if (!lesson) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
  assertOwner(userId, lesson.teacherId);
  return lesson;
}

export async function listLessons(userId: string, filter?: { status?: string; from?: string; to?: string }) {
  await requireVerifiedTeacher(userId);
  return prisma.lesson.findMany({
    where: {
      teacherId: userId,
      status: filter?.status as "SCHEDULED" | undefined,
      startsAt: filter?.from || filter?.to ? { gte: filter.from ? new Date(filter.from) : undefined, lte: filter.to ? new Date(filter.to) : undefined } : undefined,
    },
    orderBy: { startsAt: "desc" },
    include: { offer: { select: { title: true } }, student: { select: { name: true } } },
  });
}

export async function getLesson(userId: string, lessonId: string) {
  return ownLesson(userId, lessonId);
}

export async function acceptDemo(userId: string, lessonId: string, ip: string | null, meet: MeetAdapter = getMeetAdapter()) {
  await requireVerifiedTeacher(userId);
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`lesson:${lessonId}`}))`;
    const lesson = await tx.lesson.findUnique({ where: { id: lessonId }, include: { teacher: true, student: true, offer: true } });
    if (!lesson) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
    assertOwner(userId, lesson.teacherId);
    assertLessonTransition(lesson.status, "SCHEDULED", "teacher");
    let meeting: { eventId: string; meetUrl: string };
    try {
      meeting = await meet.createMeeting({
        title: lesson.offer.title,
        startsAt: lesson.startsAt,
        endsAt: lesson.endsAt,
        attendees: [lesson.teacher.email, lesson.student.email],
      });
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError("MEET_UNAVAILABLE", errors.MEET_UNAVAILABLE);
    }
    const saved = await tx.lesson.update({
      where: { id: lesson.id },
      data: { status: "SCHEDULED", meetEventId: meeting.eventId, meetUrl: meeting.meetUrl, version: { increment: 1 } },
    });
    await writeAudit(tx, { actorId: userId, module: "LESSON", action: "accept", entity: "Lesson", entityId: lesson.id, ip, after: { meetUrl: meeting.meetUrl } });
    return { saved, teacherId: lesson.teacherId, studentId: lesson.studentId, meetUrl: meeting.meetUrl };
  }).then(async (result) => {
    const notice = { type: "lesson.scheduled", title: "Your lesson is scheduled", body: `Join with ${result.meetUrl}`, link: `/teacher/lessons/${lessonId}` };
    await notifyTeacher(result.teacherId, notice);
    await notifyInApp([result.studentId], { ...notice, link: `/student/lessons/${lessonId}` });
    const student = await prisma.user.findUnique({ where: { id: result.studentId } });
    if (student) {
      await sendEmail("notification", student.email, {
        name: student.name,
        url: new URL(`/student/lessons/${lessonId}`, getEnv().APP_URL).toString(),
        title: notice.title,
        body: notice.body,
      });
    }
    return result.saved;
  });
}

export async function proposeNewTime(userId: string, lessonId: string, proposedStartsAt: Date, ip: string | null) {
  const { profile } = await requireVerifiedTeacher(userId);
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`lesson:${lessonId}`}))`;
    const lesson = await tx.lesson.findUnique({ where: { id: lessonId } });
    if (!lesson) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
    assertOwner(userId, lesson.teacherId);
    assertLessonTransition(lesson.status, "RESCHEDULE_PROPOSED", "teacher");
    const settings = await tx.settings.findUnique({ where: { id: 1 } });
    const rules = await tx.availabilityRule.findMany({ where: { teacherId: userId } });
    const timeOff = await tx.timeOff.findMany({ where: { teacherId: userId } });
    const lessons = await tx.lesson.findMany({
      where: { teacherId: userId, id: { not: lessonId }, status: { in: [...BLOCKING] } },
    });
    const slots = availableSlots({
      rules,
      timeOff,
      lessons,
      tz: profile.timezone,
      from: proposedStartsAt,
      to: new Date(proposedStartsAt.getTime() + 60 * 60 * 1000),
      now: now(),
      noticeHours: settings?.bookingNoticeHours ?? 24,
      kind: lesson.kind,
    });
    if (!slots.some((slot) => slot.getTime() === proposedStartsAt.getTime())) {
      throw new AppError("SLOT_UNAVAILABLE", errors.SLOT_UNAVAILABLE);
    }
    const saved = await tx.lesson.update({
      where: { id: lesson.id },
      data: { status: "RESCHEDULE_PROPOSED", proposedStartsAt, version: { increment: 1 } },
    });
    await writeAudit(tx, { actorId: userId, module: "LESSON", action: "propose", entity: "Lesson", entityId: lesson.id, ip });
    return saved;
  });
}

export async function openReportsDue(at = now()) {
  const due = await prisma.lesson.findMany({ where: { status: "SCHEDULED", endsAt: { lte: at } } });
  for (const lesson of due) {
    const reportDueAt = new Date(lesson.endsAt.getTime() + 24 * 60 * 60 * 1000);
    await prisma.lesson.update({
      where: { id: lesson.id },
      data: { status: "AWAITING_REPORT", reportDueAt, version: { increment: 1 } },
    });
  }
  return due.length;
}

export async function remindReportsDue(at = now()) {
  const soon = new Date(at.getTime() + 2 * 60 * 60 * 1000);
  const lessons = await prisma.lesson.findMany({
    where: { status: "AWAITING_REPORT", report: null, reportDueAt: { gt: at, lte: soon } },
  });
  for (const lesson of lessons) {
    await notifyTeacher(lesson.teacherId, {
      type: "lesson.report_due",
      title: "A lesson report is due soon",
      body: "Submit the report within two hours.",
      link: `/teacher/lessons/${lesson.id}`,
    });
  }
  return lessons.length;
}

type Progress = { skill: string; score: number };

function assertProgress(progress: Progress[]) {
  if (progress.length > 6) throw new AppError("VALIDATION", errors.VALIDATION, { fields: { progress: errors.VALIDATION } });
  for (const item of progress) {
    if (!item.skill.trim() || item.skill.trim().length > 40 || item.score < 1 || item.score > 5) {
      throw new AppError("VALIDATION", errors.VALIDATION, { fields: { progress: errors.VALIDATION } });
    }
  }
}

export async function submitReport(
  userId: string,
  lessonId: string,
  input: { attendance: "HELD" | "STUDENT_ABSENT" | "TEACHER_ABSENT"; notes?: string | null; progress: Progress[]; homeworkTitle?: string | null; homeworkDueAt?: string | null },
  ip: string | null,
) {
  await requireVerifiedTeacher(userId);
  const lesson = await ownLesson(userId, lessonId);
  const existingReport = await prisma.lessonReport.findUnique({ where: { lessonId } });
  if (existingReport) throw new AppError("REPORT_EXISTS", errors.REPORT_EXISTS);
  if (now().getTime() < lesson.endsAt.getTime()) throw new AppError("LESSON_NOT_ENDED", errors.LESSON_NOT_ENDED);
  const next = input.attendance === "HELD" ? "COMPLETED" : input.attendance === "STUDENT_ABSENT" ? "STUDENT_ABSENT_REVIEW" : "TEACHER_ABSENT";
  assertLessonTransition(lesson.status, next, "teacher");
  assertProgress(input.progress);
  const notes = input.notes ? plainText(input.notes) : null;
  if (notes && notes.length > 2000) throw new AppError("VALIDATION", errors.VALIDATION, { fields: { notes: errors.VALIDATION } });
  const late = Boolean(lesson.reportDueAt && now().getTime() > lesson.reportDueAt.getTime());
  const rate = Number(lesson.commissionRateSnapshot);
  return prisma.$transaction(async (tx) => {
    await tx.lesson.update({ where: { id: lesson.id }, data: { status: next, version: { increment: 1 } } });
    await tx.lessonReport.create({
      data: {
        lessonId: lesson.id,
        attendance: input.attendance,
        notes,
        progress: input.progress,
        homeworkTitle: input.homeworkTitle ?? null,
        homeworkDueAt: input.homeworkDueAt ? new Date(input.homeworkDueAt) : null,
        submittedById: userId,
        submittedAt: now(),
      },
    });
    if (input.attendance === "HELD") {
      const draft = lessonHeldJournal({ id: lesson.id, teacherId: lesson.teacherId, priceCents: lesson.priceCents, commissionRate: rate });
      if (draft) {
        const journal = await tx.journal.create({
          data: { kind: draft.kind, sourceKey: draft.sourceKey, createdById: userId, memo: lesson.offer.title },
        });
        await tx.ledgerLine.createMany({
          data: draft.lines.map((line) => ({ journalId: journal.id, account: line.account, teacherId: line.teacherId, amountCents: line.amountCents })),
        });
      }
    }
    await writeAudit(tx, {
      actorId: userId,
      module: "LESSON",
      action: "report",
      entity: "Lesson",
      entityId: lesson.id,
      ip,
      after: { attendance: input.attendance, late },
    });
    return { status: next, late };
  });
}
