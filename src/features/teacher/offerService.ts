/** Teacher offers: price history, pause, and archive. */
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/errors";
import { errors, fill } from "@/lib/messages";
import { assertOwner } from "@/lib/api/handler";
import { assertVersion } from "@/lib/version";
import { writeAudit } from "@/lib/audit";
import { toCents } from "@/lib/money";
import { sanitize } from "@/lib/sanitize";
import { now } from "@/lib/time";
import { FILE_RULES } from "@/lib/storage";
import { requireVerifiedTeacher } from "@/features/teacher/context";
import { assertOfferTransition, offerStatusAfterEdit } from "@/features/teacher/teacherTransitions";
import type { OfferWrite } from "@/features/teacher/schema";

const UPCOMING = ["REQUESTED", "RESCHEDULE_PROPOSED", "SCHEDULED"] as const;

function parsePrice(price: string) {
  let cents = 0;
  try {
    cents = toCents(price);
  } catch {
    throw new AppError("VALIDATION", errors.VALIDATION, { fields: { price: errors.VALIDATION } });
  }
  if (cents < 500 || cents > 20000) {
    throw new AppError("OFFER_PRICE_RANGE", fill(errors.OFFER_PRICE_RANGE, { min: "$5.00", max: "$200.00" }), {
      meta: { min: 500, max: 20000 },
    });
  }
  return cents;
}

function groupFields(input: OfferWrite) {
  if (input.format === "ONE_TO_ONE") {
    if (input.groupDiscountPct != null || input.groupMax != null) {
      throw new AppError("VALIDATION", errors.VALIDATION, { fields: { format: errors.VALIDATION } });
    }
    return { groupDiscountPct: null, groupMax: null };
  }
  if (input.groupDiscountPct == null || input.groupMax == null) {
    throw new AppError("VALIDATION", errors.VALIDATION, { fields: { groupDiscountPct: errors.VALIDATION } });
  }
  return { groupDiscountPct: input.groupDiscountPct, groupMax: input.groupMax };
}

async function assertOfferRefs(userId: string, input: OfferWrite) {
  const subject = await prisma.subject.findUnique({ where: { id: input.subjectId } });
  if (!subject) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
  if (!subject.active) throw new AppError("SUBJECT_INACTIVE", errors.SUBJECT_INACTIVE);
  const level = await prisma.level.findUnique({ where: { id: input.levelId } });
  if (!level) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
  if (input.demoVideoFileId) {
    const file = await prisma.file.findUnique({ where: { id: input.demoVideoFileId } });
    if (!file || file.status !== "READY") throw new AppError("NOT_FOUND", errors.NOT_FOUND);
    assertOwner(userId, file.ownerId);
    if (file.kind !== "DEMO_VIDEO" || !FILE_RULES.DEMO_VIDEO.mimes.includes(file.mime)) {
      throw new AppError("VALIDATION", errors.VALIDATION);
    }
  }
}

function cleanDescription(value?: string | null) {
  if (!value) return null;
  const clean = sanitize(value);
  if (clean.length > 1500) throw new AppError("VALIDATION", errors.VALIDATION, { fields: { description: errors.VALIDATION } });
  return clean;
}

async function ownOffer(userId: string, offerId: string) {
  const offer = await prisma.offer.findUnique({ where: { id: offerId } });
  if (!offer) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
  assertOwner(userId, offer.teacherId);
  return offer;
}

export async function getOffer(userId: string, offerId: string) {
  await requireVerifiedTeacher(userId);
  return ownOffer(userId, offerId);
}

export async function listOffers(userId: string) {
  await requireVerifiedTeacher(userId);
  return prisma.offer.findMany({ where: { teacherId: userId }, orderBy: { createdAt: "desc" } });
}

export async function createOffer(userId: string, input: OfferWrite, ip: string | null) {
  await requireVerifiedTeacher(userId);
  const priceCents = parsePrice(input.price);
  const group = groupFields(input);
  await assertOfferRefs(userId, input);
  const active = await prisma.offer.count({ where: { teacherId: userId, status: { not: "ARCHIVED" } } });
  if (active >= 10) throw new AppError("OFFER_LIMIT", errors.OFFER_LIMIT);
  return prisma.$transaction(async (tx) => {
    const offer = await tx.offer.create({
      data: {
        teacherId: userId,
        title: input.title.trim(),
        subjectId: input.subjectId,
        levelId: input.levelId,
        format: input.format,
        mode: input.mode,
        priceCents,
        groupDiscountPct: group.groupDiscountPct,
        groupMax: group.groupMax,
        description: cleanDescription(input.description),
        demoVideoFileId: input.demoVideoFileId ?? null,
        status: "DRAFT",
      },
    });
    await writeAudit(tx, { actorId: userId, module: "OFFER", action: "create", entity: "Offer", entityId: offer.id, ip, after: { priceCents } });
    return offer;
  });
}

export async function updateOffer(userId: string, offerId: string, input: OfferWrite & { version: number }, ip: string | null) {
  await requireVerifiedTeacher(userId);
  const offer = await ownOffer(userId, offerId);
  if (offer.status === "ARCHIVED") throw new AppError("INVALID_TRANSITION", errors.INVALID_TRANSITION);
  assertVersion(offer.version, input.version);
  const priceCents = parsePrice(input.price);
  const group = groupFields(input);
  await assertOfferRefs(userId, input);
  const description = cleanDescription(input.description);
  const changed = {
    title: input.title.trim() !== offer.title,
    subject: input.subjectId !== offer.subjectId,
    video: (input.demoVideoFileId ?? null) !== offer.demoVideoFileId,
    price: priceCents !== offer.priceCents,
    discount: group.groupDiscountPct !== offer.groupDiscountPct,
  };
  let status = offerStatusAfterEdit(offer.status, changed);
  if (offer.status === "REJECTED" && Object.values(changed).some(Boolean)) status = "PENDING_REVIEW";
  if (status !== offer.status) assertOfferTransition(offer.status, status, "teacher", { profileApproved: true });
  return prisma.$transaction(async (tx) => {
    const saved = await tx.offer.update({
      where: { id: offer.id },
      data: {
        title: input.title.trim(),
        subjectId: input.subjectId,
        levelId: input.levelId,
        format: input.format,
        mode: input.mode,
        priceCents,
        groupDiscountPct: group.groupDiscountPct,
        groupMax: group.groupMax,
        description,
        demoVideoFileId: input.demoVideoFileId ?? null,
        status: status as "DRAFT",
        version: { increment: 1 },
      },
    });
    if (changed.price || changed.discount) {
      await tx.offerPriceHistory.create({
        data: {
          offerId: offer.id,
          oldPriceCents: offer.priceCents,
          newPriceCents: priceCents,
          oldDiscountPct: offer.groupDiscountPct,
          newDiscountPct: group.groupDiscountPct,
          userId,
        },
      });
    }
    await writeAudit(tx, { actorId: userId, module: "OFFER", action: "update", entity: "Offer", entityId: offer.id, ip, before: { status: offer.status, priceCents: offer.priceCents }, after: { status, priceCents } });
    return saved;
  });
}

async function move(userId: string, offerId: string, to: "PAUSED" | "LIVE" | "ARCHIVED", ip: string | null) {
  await requireVerifiedTeacher(userId);
  const offer = await ownOffer(userId, offerId);
  const upcoming = await prisma.lesson.count({
    where: { offerId: offer.id, startsAt: { gt: now() }, status: { in: [...UPCOMING] } },
  });
  const profile = await prisma.teacherProfile.findUnique({ where: { userId } });
  assertOfferTransition(offer.status, to, "teacher", { profileApproved: profile?.status === "APPROVED", hasUpcomingLessons: upcoming > 0 });
  return prisma.$transaction(async (tx) => {
    const saved = await tx.offer.update({ where: { id: offer.id }, data: { status: to, version: { increment: 1 } } });
    await writeAudit(tx, { actorId: userId, module: "OFFER", action: to.toLowerCase(), entity: "Offer", entityId: offer.id, ip, after: { status: to } });
    return saved;
  });
}

export function pauseOffer(userId: string, offerId: string, ip: string | null) {
  return move(userId, offerId, "PAUSED", ip);
}

export function resumeOffer(userId: string, offerId: string, ip: string | null) {
  return move(userId, offerId, "LIVE", ip);
}

export function archiveOffer(userId: string, offerId: string, ip: string | null) {
  return move(userId, offerId, "ARCHIVED", ip);
}

export async function priceHistory(userId: string, offerId: string) {
  await ownOffer(userId, offerId);
  return prisma.offerPriceHistory.findMany({ where: { offerId }, orderBy: { createdAt: "desc" } });
}
