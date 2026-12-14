/** Public teacher page: approved profiles and live offers only. */
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/errors";
import { errors } from "@/lib/messages";
import { toCents } from "@/lib/money";
import { calcEarningsEstimate, offerStudentPrice } from "@/features/teacher/pricing";
import { requireVerifiedTeacher } from "@/features/teacher/context";

async function loadTeacher(where: { slug: string } | { userId: string }, preview: boolean) {
  const profile = await prisma.teacherProfile.findUnique({
    where,
    include: {
      user: {
        select: {
          name: true,
          offers: { where: { status: "LIVE" }, include: { subject: true, level: true } },
        },
      },
    },
  });
  if (!profile || (!preview && profile.status !== "APPROVED")) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
  return profile;
}

export async function getPublicTeacher(slug: string) {
  const profile = await loadTeacher({ slug }, false);
  const onlineOnly = profile.teachModes.length > 0 && profile.teachModes.every((mode) => mode === "ONLINE");
  return {
    slug: profile.slug,
    name: profile.user.name,
    headline: profile.headline,
    about: profile.about,
    country: profile.country,
    city: onlineOnly ? null : profile.city,
    languages: profile.languages,
    teachModes: profile.teachModes,
    offers: profile.user.offers.map((offer) => ({
      id: offer.id,
      title: offer.title,
      format: offer.format,
      mode: offer.mode,
      studentPriceCents: offerStudentPrice({
        format: offer.format,
        priceCents: offer.priceCents,
        groupDiscountPct: offer.groupDiscountPct,
      }),
      subject: offer.subject.name,
      level: offer.level.name,
    })),
  };
}

export async function previewAsStudent(userId: string) {
  await requireVerifiedTeacher(userId);
  const profile = await loadTeacher({ userId }, true);
  const onlineOnly = profile.teachModes.length > 0 && profile.teachModes.every((mode) => mode === "ONLINE");
  return {
    preview: true as const,
    slug: profile.slug,
    name: profile.user.name,
    headline: profile.headline,
    about: profile.about,
    country: profile.country,
    city: onlineOnly ? null : profile.city,
    languages: profile.languages,
    teachModes: profile.teachModes,
    offers: profile.user.offers.map((offer) => ({
      id: offer.id,
      title: offer.title,
      format: offer.format,
      mode: offer.mode,
      studentPriceCents: offerStudentPrice({
        format: offer.format,
        priceCents: offer.priceCents,
        groupDiscountPct: offer.groupDiscountPct,
      }),
      subject: offer.subject.name,
      level: offer.level.name,
    })),
  };
}

export async function listPublicSubjects() {
  return prisma.subject.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { id: true, name: true, slug: true, hasTest: true } });
}

export async function earningsQuote(rate: string, lessons: number) {
  let rateCents = 0;
  try {
    rateCents = toCents(rate);
  } catch {
    throw new AppError("VALIDATION", errors.VALIDATION, { fields: { rate: errors.VALIDATION } });
  }
  if (!Number.isInteger(lessons) || lessons < 1 || lessons > 40) {
    throw new AppError("VALIDATION", errors.VALIDATION, { fields: { lessons: errors.VALIDATION } });
  }
  const settings = await prisma.settings.findUnique({ where: { id: 1 } });
  const commissionRate = Number(settings?.commissionRate ?? 30);
  return { commissionRate, ...calcEarningsEstimate({ rateCents, lessonsPerWeek: lessons, commissionRate }) };
}
