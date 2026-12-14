/** One payload for every signed-in teacher screen. */
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { recomputeCompleteness, requireVerifiedTeacher } from "@/features/teacher/context";
import { readAvailability } from "@/features/teacher/availabilityService";
import { readEarnings, readPayoutAccount, listPayouts } from "@/features/teacher/payoutService";
import type { TeacherDesk } from "@/features/teacher/types";

function iso(value: Date | null | undefined) {
  return value ? value.toISOString() : null;
}

function notes(items: Prisma.JsonValue | null): { item: string; note: string }[] {
  if (!Array.isArray(items)) return [];
  return items.flatMap((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const row = item as { item?: unknown; note?: unknown };
    if (typeof row.item !== "string" || typeof row.note !== "string") return [];
    return [{ item: row.item, note: row.note }];
  });
}

export async function loadTeacherDesk(userId: string): Promise<TeacherDesk> {
  const { user } = await requireVerifiedTeacher(userId);
  const profile = await prisma.teacherProfile.findUniqueOrThrow({ where: { userId } });
  const completeness = await recomputeCompleteness(prisma, profile.id);
  const full = await prisma.teacherProfile.findUniqueOrThrow({
    where: { id: profile.id },
    include: {
      subjects: true,
      levels: true,
      systems: true,
      documents: { orderBy: { createdAt: "desc" } },
      reviews: { orderBy: { createdAt: "desc" }, take: 8 },
    },
  });
  const [offers, lessons, earnings, payoutAccount, payouts, availability, subjects, levels, systems, attempts, notifications] = await Promise.all([
    prisma.offer.findMany({ where: { teacherId: userId }, orderBy: { createdAt: "desc" } }),
    prisma.lesson.findMany({
      where: { teacherId: userId },
      orderBy: { startsAt: "desc" },
      include: { offer: { select: { title: true } }, student: { select: { name: true } } },
    }),
    readEarnings(userId),
    readPayoutAccount(userId),
    listPayouts(userId),
    readAvailability(userId),
    prisma.subject.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { id: true, name: true, hasTest: true } }),
    prisma.level.findMany({ orderBy: { sort: "asc" }, select: { id: true, name: true } }),
    prisma.educationSystem.findMany({ orderBy: { sort: "asc" }, select: { id: true, name: true } }),
    prisma.testAttempt.findMany({
      where: { teacherId: userId, submittedAt: { not: null } },
      include: { test: { include: { subject: { select: { id: true, name: true } } } } },
      orderBy: { submittedAt: "desc" },
    }),
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 12,
      select: { id: true, title: true, body: true, link: true, readAt: true },
    }),
  ]);
  const change = full.reviews.find((review) => review.action === "REQUEST_CHANGES");
  return {
    name: user.name,
    emailVerified: user.emailVerified,
    profile: {
      id: full.id,
      slug: full.slug,
      status: full.status,
      headline: full.headline,
      about: full.about,
      country: full.country,
      city: full.city,
      timezone: full.timezone,
      languages: full.languages,
      teachModes: full.teachModes,
      yearsExperience: full.yearsExperience,
      highestDegree: full.highestDegree,
      institute: full.institute,
      isFresh: full.isFresh,
      completeness: completeness.score,
      missing: completeness.missing,
      version: full.version,
      submittedAt: iso(full.submittedAt),
      approvedAt: iso(full.approvedAt),
      suspendedReason: full.suspendedReason,
      subjectIds: full.subjects.map((row) => row.subjectId),
      levelIds: full.levels.map((row) => row.levelId),
      systemIds: full.systems.map((row) => row.systemId),
    },
    documents: full.documents.map((doc) => ({ id: doc.id, kind: doc.kind, status: doc.status, rejectReason: doc.rejectReason })),
    changeNotes: notes(change?.items ?? null),
    offers: offers.map((offer) => ({
      id: offer.id,
      title: offer.title,
      status: offer.status,
      priceCents: offer.priceCents,
      format: offer.format,
      mode: offer.mode,
      version: offer.version,
      subjectId: offer.subjectId,
      levelId: offer.levelId,
      groupDiscountPct: offer.groupDiscountPct,
      groupMax: offer.groupMax,
      description: offer.description,
    })),
    lessons: lessons.map((lesson) => ({
      id: lesson.id,
      status: lesson.status,
      kind: lesson.kind,
      format: lesson.format,
      startsAt: lesson.startsAt.toISOString(),
      endsAt: lesson.endsAt.toISOString(),
      proposedStartsAt: iso(lesson.proposedStartsAt),
      meetUrl: lesson.meetUrl,
      priceCents: lesson.priceCents,
      commissionRate: Number(lesson.commissionRateSnapshot),
      reportDueAt: iso(lesson.reportDueAt),
      studentName: lesson.student.name,
      offerTitle: lesson.offer.title,
    })),
    earnings,
    payoutAccount,
    payouts: payouts.map((payout) => ({
      id: payout.id,
      payoutNo: payout.payoutNo,
      amountCents: payout.amountCents,
      status: payout.status,
      requestedAt: payout.requestedAt.toISOString(),
      processedAt: iso(payout.processedAt),
      reference: payout.reference,
      rejectReason: payout.rejectReason,
    })),
    catalog: { subjects, levels, systems },
    attempts: attempts.map((attempt) => ({
      subjectId: attempt.test.subject.id,
      subjectName: attempt.test.subject.name,
      passed: Boolean(attempt.passed),
      scorePct: attempt.scorePct,
    })),
    availability: {
      timezone: availability.timezone,
      rules: availability.rules,
      timeOff: availability.timeOff.map((item) => ({
        id: item.id,
        startsAt: item.startsAt.toISOString(),
        endsAt: item.endsAt.toISOString(),
        reason: item.reason,
      })),
      slots: availability.slots,
    },
    notifications: notifications.map((notice) => ({
      id: notice.id,
      title: notice.title,
      body: notice.body,
      link: notice.link,
      readAt: iso(notice.readAt),
    })),
  };
}
