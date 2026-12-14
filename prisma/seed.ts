/** Idempotent settings, staff accounts, and reference lists. */
import "dotenv/config";
import { hashPassword } from "better-auth/crypto";
import { prisma } from "../src/lib/prisma";
import { getEnv } from "../src/lib/env";

const subjects = ["English", "ESL", "IELTS", "Arabic", "Mathematics", "Physics", "Chemistry", "Biology", "History", "English Literature"];
const levels = ["Beginner", "Elementary", "Intermediate", "Upper Intermediate", "Advanced"];
const systems = ["British", "American", "IB", "Irish", "New Zealand Curriculum", "Pakistan National", "CBSE"];

function slug(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

async function ensureUser(email: string, password: string, name: string, role: string) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    if (existing.role !== role) await prisma.user.update({ where: { id: existing.id }, data: { role } });
    return;
  }
  const id = crypto.randomUUID();
  await prisma.user.create({
    data: {
      id,
      name,
      email,
      emailVerified: true,
      role,
      status: "ACTIVE",
      timezone: "UTC",
      policiesAcceptedAt: new Date(),
      accounts: {
        create: {
          id: crypto.randomUUID(),
          accountId: id,
          providerId: "credential",
          password: await hashPassword(password),
        },
      },
    },
  });
}

const env = getEnv();
const existingSettings = await prisma.settings.findUnique({ where: { id: 1 } });
if (!existingSettings) await prisma.settings.create({ data: { id: 1 } });

await ensureUser(env.ADMIN_EMAIL.toLowerCase(), env.ADMIN_PASSWORD, "Teachly Admin", "ADMIN");
if (env.seedDemo) await ensureUser("reviewer@teachly.test", "ReviewerDemo!123", "Teachly Reviewer", "REVIEWER");

for (const name of subjects) {
  await prisma.subject.upsert({
    where: { slug: slug(name) },
    update: { name },
    create: { id: crypto.randomUUID(), name, slug: slug(name) },
  });
}
for (const [index, name] of levels.entries()) {
  await prisma.level.upsert({
    where: { slug: slug(name) },
    update: { name, sort: index },
    create: { id: crypto.randomUUID(), name, slug: slug(name), sort: index },
  });
}
for (const name of systems) {
  await prisma.educationSystem.upsert({
    where: { slug: slug(name) },
    update: { name },
    create: { id: crypto.randomUUID(), name, slug: slug(name) },
  });
}

await prisma.$disconnect();
console.log("seed ok");
