/** Draft teacher profile for a new TEACHER account, created once. */
import { prisma } from "@/lib/prisma";

function slugify(name: string) {
  const base = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
  return base || "teacher";
}

async function uniqueSlug(name: string) {
  const base = slugify(name);
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const slug = attempt === 0 ? base : `${base}-${attempt + 1}`;
    const taken = await prisma.teacherProfile.findUnique({ where: { slug } });
    if (!taken) return slug;
  }
  return `${base}-${Date.now().toString(36)}`;
}

export async function ensureTeacherProfile(user: { id: string; name: string; country?: string | null; timezone?: string | null }) {
  const existing = await prisma.teacherProfile.findUnique({ where: { userId: user.id } });
  if (existing) return existing;
  return prisma.teacherProfile.create({
    data: {
      userId: user.id,
      slug: await uniqueSlug(user.name),
      timezone: user.timezone || "UTC",
      country: user.country ?? null,
      languages: [],
      teachModes: [],
      commissionAckAt: new Date(),
    },
  });
}
