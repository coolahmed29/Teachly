/** Public teacher page: approved profiles and live offers only. */
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/errors";
import { errors } from "@/lib/messages";
import { offerStudentPrice } from "@/features/teacher/pricing";

export async function getPublicTeacher(slug: string) {
  const profile = await prisma.teacherProfile.findUnique({
    where: { slug },
    include: {
      user: {
        select: {
          name: true,
          offers: { where: { status: "LIVE" }, include: { subject: true, level: true } },
        },
      },
    },
  });
  if (!profile || profile.status !== "APPROVED") throw new AppError("NOT_FOUND", errors.NOT_FOUND);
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
