/** Clock, timezone round-trip, and weekly expansion across DST. */
import { formatInTimeZone } from "date-fns-tz";
import { describe, expect, it } from "vitest";
import { expandWeekly, fromZoned, now, resetClock, setClock, toZoned } from "@/lib/time";

describe("time", () => {
  it("uses an injectable clock", () => {
    const fixed = new Date("2026-01-02T03:04:05.000Z");
    setClock(() => fixed);
    expect(now()).toBe(fixed);
    resetClock();
    expect(now()).not.toBe(fixed);
  });

  it("round-trips a UTC instant through a zone", () => {
    const utc = new Date("2026-06-15T12:00:00.000Z");
    expect(fromZoned(toZoned(utc, "Asia/Karachi"), "Asia/Karachi").toISOString()).toBe(utc.toISOString());
    expect(fromZoned(toZoned(utc, "UTC"), "UTC").toISOString()).toBe(utc.toISOString());
    expect(fromZoned(toZoned(utc, "Europe/London"), "Europe/London").toISOString()).toBe(utc.toISOString());
  });

  it("keeps 18:00 local across the London DST change", () => {
    const dates = expandWeekly(
      [{ weekday: 1, time: "18:00" }],
      "Europe/London",
      new Date("2026-03-20T00:00:00.000Z"),
      new Date("2026-04-06T00:00:00.000Z"),
    );
    expect(dates.length).toBeGreaterThan(1);
    for (const date of dates) {
      expect(formatInTimeZone(date, "Europe/London", "HH:mm")).toBe("18:00");
    }
    const utcHours = new Set(dates.map((date) => date.getUTCHours()));
    expect(utcHours.size).toBeGreaterThan(1);
  });

  it("keeps a fixed UTC offset in Asia/Karachi", () => {
    const dates = expandWeekly(
      [{ weekday: 1, time: "18:00" }],
      "Asia/Karachi",
      new Date("2026-03-01T00:00:00.000Z"),
      new Date("2026-04-30T00:00:00.000Z"),
    );
    expect(dates.length).toBeGreaterThan(4);
    expect(new Set(dates.map((date) => date.getUTCHours()))).toEqual(new Set([13]));
    for (const date of dates) {
      expect(formatInTimeZone(date, "Asia/Karachi", "HH:mm")).toBe("18:00");
    }
  });
});
