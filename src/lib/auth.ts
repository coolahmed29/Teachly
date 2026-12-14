/** Better Auth: email, Google, and optional Facebook, with HTTP-only cookies. */
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "@/lib/prisma";
import { getEnv } from "@/lib/env";
import { sendEmail } from "@/lib/email";
import { ensureTeacherProfile } from "@/features/teacher/bootstrap";

const env = getEnv();
const publicRoles = new Set(["STUDENT", "TEACHER", "ORG_ADMIN"]);

const socialProviders: NonNullable<Parameters<typeof betterAuth>[0]["socialProviders"]> = {};
if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
  socialProviders.google = { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET };
}
if (env.facebookEnabled && env.FACEBOOK_CLIENT_ID && env.FACEBOOK_CLIENT_SECRET) {
  socialProviders.facebook = { clientId: env.FACEBOOK_CLIENT_ID, clientSecret: env.FACEBOOK_CLIENT_SECRET };
}

export const auth = betterAuth({
  baseURL: env.APP_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [env.APP_URL],
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  rateLimit: { enabled: false },
  advanced: {
    database: { generateId: "uuid" },
    defaultCookieAttributes: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    },
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    autoSignIn: true,
    minPasswordLength: 8,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail("reset-password", user.email, { name: user.name, url });
    },
  },
  socialProviders,
  user: {
    additionalFields: {
      role: { type: "string", required: false, defaultValue: "STUDENT", input: true },
      status: { type: "string", required: false, defaultValue: "ACTIVE", input: false },
      country: { type: "string", required: false, input: true },
      timezone: { type: "string", required: false, defaultValue: "UTC", input: true },
      imageFileId: { type: "string", required: false, input: false },
      policiesAcceptedAt: { type: "date", required: false, input: true },
      version: { type: "number", required: false, defaultValue: 1, input: false },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const requested = typeof user.role === "string" ? user.role : "STUDENT";
          return {
            data: {
              ...user,
              role: publicRoles.has(requested) ? requested : "STUDENT",
              status: "ACTIVE",
              emailVerified: true,
              timezone: user.timezone || "UTC",
            },
          };
        },
        after: async (user) => {
          if (user.role === "TEACHER") {
            await ensureTeacherProfile({
              id: user.id,
              name: user.name,
              country: typeof user.country === "string" ? user.country : null,
              timezone: typeof user.timezone === "string" ? user.timezone : "UTC",
            });
          }
        },
      },
    },
  },
});
