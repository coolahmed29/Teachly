/** Completeness, pricing, slots, status maps, ledger, and teacher access. */
import { describe, expect, it } from "vitest";
import { assertTeacherResource } from "@/features/teacher/access";
import { assertWeeklyRules, availableSlots } from "@/features/teacher/availability";
import { calcCompleteness, type CompletenessCounts, type CompletenessProfile } from "@/features/teacher/completeness";
import { deriveBalances, journalSum, lessonHeldJournal, payoutPaidJournal } from "@/features/teacher/ledgerPostings";
import { calcEarningsEstimate, offerStudentPrice, offerTeacherCents } from "@/features/teacher/pricing";
import {
  assertLessonTransition,
  assertOfferTransition,
  assertPayoutTransition,
  assertProfileTransition,
  legalLessonEdges,
  legalOfferEdges,
  legalPayoutEdges,
  legalProfileEdges,
  offerStatusAfterEdit,
} from "@/features/teacher/teacherTransitions";

const fullProfile: CompletenessProfile = {
  photoFileId: "photo",
  headline: "IELTS speaking coach",
  about: "A".repeat(100),
  country: "PK",
  city: "Karachi",
  timezone: "Asia/Karachi",
  languages: ["en"],
  highestDegree: "BA",
  isFresh: false,
};
const fullCounts: CompletenessCounts = { subjects: 1, levels: 1, hasId: true, hasDemoVideo: true };

describe("completeness", () => {
  it("scores 100 when every item is present and drops each weight", () => {
    expect(calcCompleteness(fullProfile, fullCounts)).toEqual({ score: 100, missing: [] });
    const cases: { patch: Partial<CompletenessProfile>; counts?: Partial<CompletenessCounts>; key: string; weight: number }[] = [
      { patch: { photoFileId: null }, key: "photo", weight: 15 },
      { patch: { headline: "  " }, key: "headline", weight: 10 },
      { patch: { about: "short" }, key: "about", weight: 15 },
      { patch: { city: "" }, key: "location", weight: 10 },
      { patch: { languages: [] }, key: "languages", weight: 5 },
      { patch: {}, counts: { subjects: 0 }, key: "teaching", weight: 15 },
      { patch: { highestDegree: null, isFresh: false }, key: "qualification", weight: 10 },
      { patch: {}, counts: { hasId: false }, key: "idDocument", weight: 10 },
      { patch: {}, counts: { hasDemoVideo: false }, key: "demoVideo", weight: 10 },
    ];
    for (const item of cases) {
      const result = calcCompleteness({ ...fullProfile, ...item.patch }, { ...fullCounts, ...item.counts });
      expect(result.score).toBe(100 - item.weight);
      expect(result.missing).toEqual([item.key]);
    }
    expect(calcCompleteness({ ...fullProfile, highestDegree: null, isFresh: true }, fullCounts).score).toBe(100);
  });
});

describe("pricing", () => {
  it("matches the monthly estimate and group split fixtures", () => {
    expect(calcEarningsEstimate({ rateCents: 2000, lessonsPerWeek: 10 })).toEqual({
      grossCents: 80000,
      feeCents: 24000,
      netCents: 56000,
    });
    expect(calcEarningsEstimate({ rateCents: 2500, lessonsPerWeek: 15 })).toEqual({
      grossCents: 150000,
      feeCents: 45000,
      netCents: 105000,
    });
    const group = { format: "GROUP" as const, priceCents: 2400, groupDiscountPct: 20 };
    expect(offerStudentPrice(group)).toBe(1920);
    expect(offerTeacherCents(group, 30)).toBe(1344);
    expect(offerTeacherCents(group, 30, 3)).toBe(4032);
    expect(offerStudentPrice({ format: "ONE_TO_ONE", priceCents: 2400 })).toBe(2400);
  });
});

describe("availability", () => {
  const monday = [{ weekday: 0, startMin: 9 * 60, endMin: 11 * 60 }];

  it("applies notice, time off, bookings, and a demo that occupies the hour", () => {
    const from = new Date("2026-06-08T00:00:00.000Z");
    const to = new Date("2026-06-09T00:00:00.000Z");
    const base = { rules: monday, timeOff: [], lessons: [], tz: "UTC", from, to, now: new Date("2026-06-01T00:00:00.000Z"), noticeHours: 24 };
    const nine = new Date("2026-06-08T09:00:00.000Z");
    const ten = new Date("2026-06-08T10:00:00.000Z");
    expect(availableSlots(base).map((slot) => slot.toISOString())).toEqual([nine.toISOString(), ten.toISOString()]);
    expect(availableSlots({ ...base, now: new Date("2026-06-08T00:00:00.000Z") })).toEqual([]);
    expect(availableSlots({ ...base, timeOff: [{ startsAt: nine, endsAt: ten }] }).map((slot) => slot.toISOString())).toEqual([ten.toISOString()]);
    expect(
      availableSlots({
        ...base,
        lessons: [{ startsAt: ten, endsAt: new Date("2026-06-08T10:50:00.000Z"), status: "SCHEDULED" }],
      }).map((slot) => slot.toISOString()),
    ).toEqual([nine.toISOString()]);
    expect(
      availableSlots({
        ...base,
        lessons: [{ startsAt: nine, endsAt: new Date("2026-06-08T09:25:00.000Z"), status: "REQUESTED" }],
      }).map((slot) => slot.toISOString()),
    ).toEqual([ten.toISOString()]);
    expect(
      availableSlots({
        ...base,
        lessons: [{ startsAt: nine, endsAt: new Date("2026-06-08T09:25:00.000Z"), status: "CANCELLED" }],
      }),
    ).toHaveLength(2);
  });

  it("keeps local 18:00 across a London DST week and Dubai offset", () => {
    const evening = [{ weekday: 0, startMin: 18 * 60, endMin: 19 * 60 }];
    const london = availableSlots({
      rules: evening,
      timeOff: [],
      lessons: [],
      tz: "Europe/London",
      from: new Date("2026-03-23T00:00:00.000Z"),
      to: new Date("2026-04-07T00:00:00.000Z"),
      now: new Date("2026-01-01T00:00:00.000Z"),
      noticeHours: 24,
    }).map((slot) => slot.toISOString());
    expect(london).toEqual(["2026-03-23T18:00:00.000Z", "2026-03-30T17:00:00.000Z", "2026-04-06T17:00:00.000Z"]);
    const dubai = availableSlots({
      rules: evening,
      timeOff: [],
      lessons: [],
      tz: "Asia/Dubai",
      from: new Date("2026-06-01T00:00:00.000Z"),
      to: new Date("2026-06-08T00:00:00.000Z"),
      now: new Date("2026-01-01T00:00:00.000Z"),
      noticeHours: 24,
    }).map((slot) => slot.toISOString());
    expect(dubai).toEqual(["2026-06-01T14:00:00.000Z"]);
  });

  it("refuses overlaps and weeks over 84 hours", () => {
    expect(() => assertWeeklyRules([{ weekday: 0, startMin: 9 * 60, endMin: 11 * 60 }, { weekday: 0, startMin: 10 * 60, endMin: 12 * 60 }])).toThrow(/highlighted/i);
    const full = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, startMin: 8 * 60, endMin: 20 * 60 }));
    expect(() => assertWeeklyRules(full)).not.toThrow();
    expect(() => assertWeeklyRules([...full.slice(0, 6), { weekday: 6, startMin: 8 * 60, endMin: 21 * 60 }])).toThrow(/highlighted/i);
  });
});

describe("status machines", () => {
  it("accepts every legal edge and rejects an illegal one", () => {
    for (const edge of legalProfileEdges) expect(() => assertProfileTransition(edge.from, edge.to, edge.actor)).not.toThrow();
    expect(() => assertProfileTransition("DRAFT", "APPROVED", "teacher")).toThrow(/not allowed/i);
    expect(() => assertProfileTransition("APPROVED", "SUSPENDED", "teacher")).toThrow(/not allowed/i);
    for (const edge of legalOfferEdges) {
      expect(() => assertOfferTransition(edge.from, edge.to, edge.actor, { profileApproved: true })).not.toThrow();
    }
    expect(() => assertOfferTransition("PENDING_REVIEW", "LIVE", "reviewer", { profileApproved: false })).toThrow(/not allowed/i);
    expect(() => assertOfferTransition("LIVE", "ARCHIVED", "teacher", { hasUpcomingLessons: true })).toThrow(/upcoming/i);
    expect(() => assertOfferTransition("ARCHIVED", "LIVE", "teacher")).toThrow(/not allowed/i);
    expect(offerStatusAfterEdit("LIVE", { title: true })).toBe("PENDING_REVIEW");
    expect(offerStatusAfterEdit("LIVE", { price: true })).toBe("LIVE");
    for (const edge of legalLessonEdges) expect(() => assertLessonTransition(edge.from, edge.to, edge.actor)).not.toThrow();
    expect(() => assertLessonTransition("REQUESTED", "COMPLETED", "teacher")).toThrow(/not allowed/i);
    for (const edge of legalPayoutEdges) expect(() => assertPayoutTransition(edge.from, edge.to, edge.actor)).not.toThrow();
    expect(() => assertPayoutTransition("PAID", "REQUESTED", "admin")).toThrow(/not allowed/i);
    expect(() => assertPayoutTransition("REQUESTED", "PAID", "teacher")).toThrow(/not allowed/i);
  });
});

describe("ledger", () => {
  it("balances a held lesson, skips demos, and derives balances", () => {
    const held = lessonHeldJournal({ id: "les-1", teacherId: "tea-1", priceCents: 2400, commissionRate: 30 });
    expect(held?.lines.map((line) => line.amountCents)).toEqual([2400, -1680, -720]);
    expect(journalSum(held!.lines)).toBe(0);
    expect(lessonHeldJournal({ id: "demo", teacherId: "tea-1", priceCents: 0, commissionRate: 30 })).toBeNull();
    const paid = payoutPaidJournal({ id: "po-1", teacherId: "tea-1", amountCents: 5000 });
    expect(journalSum(paid.lines)).toBe(0);
    expect(
      deriveBalances({
        teacherId: "tea-1",
        lines: held!.lines,
        pendingLessons: [{ priceCents: 2400, commissionRate: 30 }],
        requestedCents: 500,
      }),
    ).toEqual({ availableCents: 1680, pendingCents: 1680, requestedCents: 500, withdrawableCents: 1180 });
  });
});

describe("teacher access", () => {
  it("hides another teacher, blocks students, and keeps reviewer money closed", () => {
    expect(() => assertTeacherResource({ id: "tea-1", role: "TEACHER" }, "earnings.view", "tea-1")).not.toThrow();
    expect(() => assertTeacherResource({ id: "tea-1", role: "TEACHER" }, "earnings.view", "tea-2")).toThrow(/could not find/i);
    expect(() => assertTeacherResource({ id: "stu-1", role: "STUDENT" }, "offers.view", "tea-1")).toThrow(/do not have access/i);
    expect(() => assertTeacherResource({ id: "org-1", role: "ORG_ADMIN" }, "offers.view", "tea-1")).toThrow(/do not have access/i);
    expect(() => assertTeacherResource({ id: "rev-1", role: "REVIEWER" }, "earnings.view", "tea-1")).toThrow(/do not have access/i);
    expect(() => assertTeacherResource({ id: "rev-1", role: "REVIEWER" }, "teacher_review.view", "tea-1")).not.toThrow();
    expect(() => assertTeacherResource({ id: "adm-1", role: "ADMIN" }, "payouts_admin.process", "tea-1")).not.toThrow();
  });
});
