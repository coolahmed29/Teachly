/** Validated environment. Missing keys stop the process. */
import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  BETTER_AUTH_SECRET: z.string().min(32),
  APP_URL: z.url(),
  GOOGLE_CLIENT_ID: z.string(),
  GOOGLE_CLIENT_SECRET: z.string(),
  FACEBOOK_ENABLED: z.enum(["true", "false"]),
  FACEBOOK_CLIENT_ID: z.string(),
  FACEBOOK_CLIENT_SECRET: z.string(),
  S3_ENDPOINT: z.string().min(1),
  S3_REGION: z.string().min(1),
  S3_BUCKET: z.string().min(1),
  S3_ACCESS_KEY: z.string().min(1),
  S3_SECRET_KEY: z.string().min(1),
  EMAIL_PROVIDER: z.enum(["resend", "ses", "smtp"]),
  EMAIL_FROM: z.string().min(1),
  RESEND_API_KEY: z.string(),
  AWS_SES_REGION: z.string().min(1),
  SMTP_HOST: z.string().min(1),
  SMTP_PORT: z.string().regex(/^\d+$/).transform(Number),
  SMTP_USER: z.string(),
  SMTP_PASS: z.string(),
  GOOGLE_SERVICE_ACCOUNT_JSON: z.string(),
  MEET_ORGANIZER_EMAIL: z.string().min(1),
  MEET_PROVIDER: z.enum(["google", "fake"]),
  PAYMENT_PROVIDER: z.enum(["faysal", "fake"]),
  FAYSAL_MERCHANT_ID: z.string(),
  FAYSAL_SECRET: z.string(),
  FAYSAL_BASE_URL: z.string(),
  ENCRYPTION_KEY: z.string().regex(/^[0-9a-fA-F]{64}$/),
  SENTRY_DSN: z.string(),
  SEED_DEMO: z.enum(["true", "false"]),
  ADMIN_EMAIL: z.email(),
  ADMIN_PASSWORD: z.string().min(8),
});

export type Env = z.infer<typeof schema> & {
  facebookEnabled: boolean;
  seedDemo: boolean;
};

let cached: Env | undefined;

export function getEnv(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const keys = parsed.error.issues.map((issue) => issue.path.join(".") || "env").join(", ");
    throw new Error(`Invalid environment: ${keys}`);
  }
  cached = {
    ...parsed.data,
    facebookEnabled: parsed.data.FACEBOOK_ENABLED === "true",
    seedDemo: parsed.data.SEED_DEMO === "true",
  };
  return cached;
}

export function resetEnvCache() {
  cached = undefined;
}
