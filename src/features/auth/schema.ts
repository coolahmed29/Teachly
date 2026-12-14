/** Sign-in, sign-up, and password reset payloads. */
import { z } from "zod";
import { labels } from "@/lib/messages";

export const accountTypes = ["STUDENT", "TEACHER", "ORG_ADMIN"] as const;

export const signInSchema = z.object({
  email: z.email(labels.emailInvalid),
  password: z.string().min(8, labels.passwordShort),
});

export const signUpSchema = signInSchema.extend({
  name: z.string().trim().min(1, labels.nameRequired),
  role: z.enum(accountTypes),
  timezone: z.string().min(1),
  acceptPolicies: z.literal(true, { error: labels.policiesRequired }),
});

export const resetRequestSchema = z.object({
  email: z.email(labels.emailInvalid),
});
