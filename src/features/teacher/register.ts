/** Public teacher sign-up: account and draft profile. */
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/errors";
import { errors } from "@/lib/messages";
import { writeAudit } from "@/lib/audit";
import { ensureTeacherProfile } from "@/features/teacher/bootstrap";
import type { RegisterTeacherInput } from "@/features/teacher/schema";

export async function registerTeacher(input: RegisterTeacherInput, ip: string | null) {
  if (!input.acceptPolicies) throw new AppError("POLICIES_REQUIRED", errors.POLICIES_REQUIRED);
  if (!input.acknowledgeCommission) throw new AppError("COMMISSION_ACK_REQUIRED", errors.COMMISSION_ACK_REQUIRED);
  const email = input.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new AppError("EMAIL_IN_USE", errors.EMAIL_IN_USE);
  try {
    await auth.api.signUpEmail({
      body: {
        name: input.name,
        email,
        password: input.password,
        role: "TEACHER",
        country: input.country,
        timezone: input.timezone,
        policiesAcceptedAt: new Date(),
      },
    } as never);
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (/exist|already|unique/i.test(message)) throw new AppError("EMAIL_IN_USE", errors.EMAIL_IN_USE);
    throw error;
  }
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new AppError("INTERNAL", errors.INTERNAL);
  await prisma.user.update({
    where: { id: user.id },
    data: { role: "TEACHER", country: input.country, timezone: input.timezone, policiesAcceptedAt: user.policiesAcceptedAt ?? new Date() },
  });
  const profile = await ensureTeacherProfile({ id: user.id, name: input.name, country: input.country, timezone: input.timezone });
  const slug = profile.slug;
  await writeAudit(prisma, {
    actorId: user.id,
    module: "TEACHER",
    action: "register",
    entity: "TeacherProfile",
    entityId: profile.id,
    ip,
    after: { slug, country: input.country },
  });
  return { userId: user.id, slug, message: errors.TEACHER_REGISTERED };
}
