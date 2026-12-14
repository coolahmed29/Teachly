/** Weekly hours and time off. Existing lessons stay booked. */
import { formatInTimeZone } from "date-fns-tz";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/errors";
import { errors } from "@/lib/messages";
import { assertOwner } from "@/lib/api/handler";
import { writeAudit } from "@/lib/audit";
import { now, toZoned } from "@/lib/time";
import { assertWeeklyRules, availableSlots, type WeeklyWindow } from "@/features/teacher/availability";
import { requireVerifiedTeacher } from "@/features/teacher/context";

const BLOCKING = ["REQUESTED", "RESCHEDULE_PROPOSED", "SCHEDULED"] as const;
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

function specWeekday(instant: Date, tz: string) {
  const iso = Number(formatInTimeZone(instant, tz, "i"));
  return (iso + 6) % 7;
}

function covers(rules: WeeklyWindow[], instant: Date, tz: string) {
  const local = toZoned(instant, tz);
  const minute = local.getUTCHours() * 60 + local.getUTCMinutes();
  const weekday = specWeekday(instant, tz);
  return rules.some((rule) => rule.weekday === weekday && minute >= rule.startMin && minute < rule.endMin);
}

export async function readAvailability(userId: string, from = now()) {
  const { profile } = await requireVerifiedTeacher(userId);
  const to = new Date(from.getTime() + 7 * DAY);
  const [rules, timeOff, lessons] = await Promise.all([
    prisma.availabilityRule.findMany({ where: { teacherId: userId }, orderBy: [{ weekday: "asc" }, { startMin: "asc" }] }),
    prisma.timeOff.findMany({ where: { teacherId: userId, endsAt: { gt: from } }, orderBy: { startsAt: "asc" } }),
    prisma.lesson.findMany({
      where: { teacherId: userId, startsAt: { gte: from, lt: to }, status: { in: [...BLOCKING] } },
    }),
  ]);
  const windows = rules.map((rule) => ({ weekday: rule.weekday, startMin: rule.startMin, endMin: rule.endMin }));
  const free = new Set(
    availableSlots({ rules: windows, timeOff: [], lessons: [], tz: profile.timezone, from, to, now: now(), noticeHours: 0 }).map((slot) => slot.toISOString()),
  );
  const slots = [...free].map((start) => {
    const instant = new Date(start);
    const end = new Date(instant.getTime() + HOUR);
    const off = timeOff.some((item) => instant < item.endsAt && item.startsAt < end);
    const lesson = lessons.find((item) => instant < item.endsAt && item.startsAt < end);
    const state = off ? "OFF" : lesson?.kind === "DEMO" ? "DEMO" : lesson ? "BOOKED" : "FREE";
    return { start, state };
  });
  return { timezone: profile.timezone, rules: windows, timeOff, slots };
}

export async function setWeeklyRules(userId: string, rules: WeeklyWindow[], ip: string | null) {
  const { profile } = await requireVerifiedTeacher(userId);
  assertWeeklyRules(rules);
  const lessons = await prisma.lesson.findMany({
    where: { teacherId: userId, startsAt: { gt: now() }, status: { in: [...BLOCKING] } },
  });
  const kept = lessons.filter((lesson) => !covers(rules, lesson.startsAt, profile.timezone)).length;
  await prisma.$transaction(async (tx) => {
    await tx.availabilityRule.deleteMany({ where: { teacherId: userId } });
    if (rules.length) {
      await tx.availabilityRule.createMany({
        data: rules.map((rule) => ({ teacherId: userId, weekday: rule.weekday, startMin: rule.startMin, endMin: rule.endMin })),
      });
    }
    await writeAudit(tx, { actorId: userId, module: "TEACHER", action: "availability.set", entity: "User", entityId: userId, ip, after: { rules: rules.length, kept } });
  });
  return { kept };
}

export async function addTimeOff(userId: string, input: { startsAt: string; endsAt: string; reason?: string | null }, ip: string | null) {
  await requireVerifiedTeacher(userId);
  const startsAt = new Date(input.startsAt);
  const endsAt = new Date(input.endsAt);
  const duration = endsAt.getTime() - startsAt.getTime();
  if (Number.isNaN(duration) || startsAt < now() || duration < HOUR || duration > 60 * DAY) {
    throw new AppError("VALIDATION", errors.VALIDATION, { fields: { startsAt: errors.VALIDATION } });
  }
  return prisma.$transaction(async (tx) => {
    const row = await tx.timeOff.create({ data: { teacherId: userId, startsAt, endsAt, reason: input.reason ?? null } });
    await writeAudit(tx, { actorId: userId, module: "TEACHER", action: "time_off.add", entity: "TimeOff", entityId: row.id, ip });
    return row;
  });
}

export async function removeTimeOff(userId: string, timeOffId: string, ip: string | null) {
  await requireVerifiedTeacher(userId);
  const row = await prisma.timeOff.findUnique({ where: { id: timeOffId } });
  if (!row) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
  assertOwner(userId, row.teacherId);
  await prisma.$transaction(async (tx) => {
    await tx.timeOff.delete({ where: { id: row.id } });
    await writeAudit(tx, { actorId: userId, module: "TEACHER", action: "time_off.remove", entity: "TimeOff", entityId: row.id, ip });
  });
  return { id: timeOffId };
}
