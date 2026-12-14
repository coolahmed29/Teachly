/** Verified teacher lookup and stored completeness. */
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/errors";
import { errors } from "@/lib/messages";
import { sanitize } from "@/lib/sanitize";
import { calcCompleteness } from "@/features/teacher/completeness";

export function plainText(value: string) {
  return sanitize(value).replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();
}

export function assertZone(timezone: string) {
  try {
    Intl.DateTimeFormat("en-US", { timeZone: timezone }).format(new Date());
  } catch {
    throw new AppError("VALIDATION", errors.VALIDATION, { fields: { timezone: errors.VALIDATION } });
  }
}

export async function requireVerifiedTeacher(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.role !== "TEACHER") throw new AppError("NOT_FOUND", errors.NOT_FOUND);
  if (!user.emailVerified) throw new AppError("FORBIDDEN", errors.FORBIDDEN);
  const profile = await prisma.teacherProfile.findUnique({ where: { userId } });
  if (!profile) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
  return { user, profile };
}

export async function recomputeCompleteness(tx: Prisma.TransactionClient, profileId: string) {
  const profile = await tx.teacherProfile.findUniqueOrThrow({
    where: { id: profileId },
    include: { subjects: true, levels: true, documents: true },
  });
  const result = calcCompleteness(
    {
      photoFileId: profile.photoFileId,
      headline: profile.headline,
      about: profile.about,
      country: profile.country,
      city: profile.city,
      timezone: profile.timezone,
      languages: profile.languages,
      highestDegree: profile.highestDegree,
      isFresh: profile.isFresh,
    },
    {
      subjects: profile.subjects.length,
      levels: profile.levels.length,
      hasId: profile.documents.some((doc) => doc.kind === "ID" && doc.status !== "REJECTED"),
      hasDemoVideo: profile.documents.some((doc) => doc.kind === "DEMO_VIDEO" && doc.status !== "REJECTED"),
    },
  );
  await tx.teacherProfile.update({ where: { id: profileId }, data: { completeness: result.score } });
  return result;
}
