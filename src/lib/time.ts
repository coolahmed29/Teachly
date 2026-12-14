/** UTC storage, an injectable clock, and DST-safe weekly expansion. */
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";

export type WeeklyRule = {
  weekday: number;
  time: string;
};

export type DurationSettings = {
  demoMinutes: number;
  lessonMinutes: number;
};

let clock: () => Date = () => new Date();

export function now(): Date {
  return clock();
}

export function setClock(next: () => Date) {
  clock = next;
}

export function resetClock() {
  clock = () => new Date();
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function parts(utc: Date, tz: string) {
  const [date, time] = formatInTimeZone(utc, tz, "yyyy-MM-dd'T'HH:mm:ss.SSS").split("T");
  const [year, month, day] = date!.split("-").map(Number);
  const [hour, minute, rest] = time!.split(":");
  const [second, millisecond] = rest!.split(".");
  return {
    year: year!,
    month: month!,
    day: day!,
    hour: Number(hour),
    minute: Number(minute),
    second: Number(second),
    millisecond: Number(millisecond),
  };
}

function shiftDay(year: number, month: number, day: number, days: number) {
  const next = new Date(Date.UTC(year, month - 1, day + days));
  return { year: next.getUTCFullYear(), month: next.getUTCMonth() + 1, day: next.getUTCDate() };
}

function compareDay(
  left: { year: number; month: number; day: number },
  right: { year: number; month: number; day: number },
) {
  return left.year - right.year || left.month - right.month || left.day - right.day;
}

export function toZoned(utc: Date, tz: string): Date {
  const value = parts(utc, tz);
  return new Date(
    Date.UTC(value.year, value.month - 1, value.day, value.hour, value.minute, value.second, value.millisecond),
  );
}

export function fromZoned(zoned: Date, tz: string): Date {
  const stamp = `${zoned.getUTCFullYear()}-${pad(zoned.getUTCMonth() + 1)}-${pad(zoned.getUTCDate())}T${pad(zoned.getUTCHours())}:${pad(zoned.getUTCMinutes())}:${pad(zoned.getUTCSeconds())}.${String(zoned.getUTCMilliseconds()).padStart(3, "0")}`;
  return fromZonedTime(stamp, tz);
}

export function expandWeekly(rules: WeeklyRule[], tz: string, fromUTC: Date, toUTC: Date): Date[] {
  const origin = parts(fromUTC, tz);
  const finish = parts(toUTC, tz);
  let cursor = shiftDay(origin.year, origin.month, origin.day, -1);
  const end = shiftDay(finish.year, finish.month, finish.day, 1);
  const found: Date[] = [];
  while (compareDay(cursor, end) <= 0) {
    const noon = fromZonedTime(`${cursor.year}-${pad(cursor.month)}-${pad(cursor.day)}T12:00:00`, tz);
    const weekday = Number(formatInTimeZone(noon, tz, "i")) % 7;
    for (const rule of rules) {
      if (rule.weekday !== weekday) continue;
      const [hour, minute] = rule.time.split(":").map(Number);
      const instant = fromZonedTime(
        `${cursor.year}-${pad(cursor.month)}-${pad(cursor.day)}T${pad(hour!)}:${pad(minute!)}:00`,
        tz,
      );
      if (instant >= fromUTC && instant < toUTC) found.push(instant);
    }
    cursor = shiftDay(cursor.year, cursor.month, cursor.day, 1);
  }
  found.sort((left, right) => left.getTime() - right.getTime());
  return found;
}

export function durationMinutes(settings: DurationSettings) {
  return { demo: settings.demoMinutes, lesson: settings.lessonMinutes };
}
