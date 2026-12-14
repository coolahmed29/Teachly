/** Weekly hour rules and bookable slot expansion. */
import { AppError } from "@/lib/api/errors";
import { errors } from "@/lib/messages";
import { expandWeekly, type WeeklyRule } from "@/lib/time";

export type WeeklyWindow = {
  weekday: number;
  startMin: number;
  endMin: number;
};

const HOUR_MS = 60 * 60 * 1000;
const BLOCKING = new Set(["SCHEDULED", "REQUESTED", "RESCHEDULE_PROPOSED"]);

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function overlaps(start: Date, end: Date, otherStart: Date, otherEnd: Date) {
  return start < otherEnd && otherStart < end;
}

export function assertWeeklyRules(rules: WeeklyWindow[]) {
  let minutes = 0;
  const byDay = new Map<number, WeeklyWindow[]>();
  for (const rule of rules) {
    const invalid =
      rule.weekday < 0 ||
      rule.weekday > 6 ||
      rule.startMin < 0 ||
      rule.endMin > 1440 ||
      rule.endMin <= rule.startMin ||
      rule.startMin % 60 !== 0 ||
      rule.endMin % 60 !== 0;
    if (invalid) throw new AppError("VALIDATION", errors.VALIDATION);
    minutes += rule.endMin - rule.startMin;
    const existing = byDay.get(rule.weekday) ?? [];
    if (existing.some((other) => rule.startMin < other.endMin && other.startMin < rule.endMin)) {
      throw new AppError("VALIDATION", errors.VALIDATION, { meta: { reason: "overlap" } });
    }
    existing.push(rule);
    byDay.set(rule.weekday, existing);
  }
  if (minutes > 84 * 60) throw new AppError("VALIDATION", errors.VALIDATION, { meta: { reason: "week-limit" } });
}

function toPointRules(rules: WeeklyWindow[]): WeeklyRule[] {
  const points: WeeklyRule[] = [];
  for (const rule of rules) {
    for (let minute = rule.startMin; minute < rule.endMin; minute += 60) {
      points.push({
        weekday: (rule.weekday + 1) % 7,
        time: `${pad(Math.floor(minute / 60))}:00`,
      });
    }
  }
  return points;
}

export function availableSlots(input: {
  rules: WeeklyWindow[];
  timeOff: { startsAt: Date; endsAt: Date }[];
  lessons: { startsAt: Date; endsAt: Date; status: string }[];
  tz: string;
  from: Date;
  to: Date;
  now: Date;
  noticeHours: number;
  kind?: "DEMO" | "LESSON";
}) {
  void input.kind;
  const cutoff = new Date(input.now.getTime() + input.noticeHours * HOUR_MS);
  const blocking = input.lessons.filter((lesson) => BLOCKING.has(lesson.status));
  return expandWeekly(toPointRules(input.rules), input.tz, input.from, input.to).filter((start) => {
    if (start < cutoff) return false;
    const end = new Date(start.getTime() + HOUR_MS);
    if (input.timeOff.some((off) => overlaps(start, end, off.startsAt, off.endsAt))) return false;
    if (blocking.some((lesson) => overlaps(start, end, lesson.startsAt, lesson.endsAt))) return false;
    return true;
  });
}
