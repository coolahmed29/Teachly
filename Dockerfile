FROM node:22-bookworm-slim AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@9.15.9 --activate
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV DATABASE_URL=postgresql://teachly:teachly@localhost:5432/teachly
ENV BETTER_AUTH_SECRET=replace-with-a-secret-at-least-32-chars
ENV APP_URL=http://localhost:3000
ENV GOOGLE_CLIENT_ID=
ENV GOOGLE_CLIENT_SECRET=
ENV FACEBOOK_ENABLED=false
ENV FACEBOOK_CLIENT_ID=
ENV FACEBOOK_CLIENT_SECRET=
ENV S3_ENDPOINT=http://localhost:9000
ENV S3_REGION=us-east-1
ENV S3_BUCKET=teachly
ENV S3_ACCESS_KEY=teachly
ENV S3_SECRET_KEY=teachlysecret
ENV EMAIL_PROVIDER=smtp
ENV EMAIL_FROM=Teachly <noreply@teachly.test>
ENV RESEND_API_KEY=
ENV AWS_SES_REGION=me-central-1
ENV SMTP_HOST=localhost
ENV SMTP_PORT=1025
ENV SMTP_USER=
ENV SMTP_PASS=
ENV GOOGLE_SERVICE_ACCOUNT_JSON={}
ENV MEET_ORGANIZER_EMAIL=organizer@teachly.test
ENV MEET_PROVIDER=fake
ENV PAYMENT_PROVIDER=fake
ENV FAYSAL_MERCHANT_ID=
ENV FAYSAL_SECRET=
ENV FAYSAL_BASE_URL=
ENV ENCRYPTION_KEY=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef
ENV SENTRY_DSN=
ENV SEED_DEMO=false
ENV ADMIN_EMAIL=admin@teachly.test
ENV ADMIN_PASSWORD=ChangeMeNow!123
RUN pnpm exec prisma generate --config prisma7.config.ts && pnpm exec next build

FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
EXPOSE 3000
CMD ["node", "server.js"]
