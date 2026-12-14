/** Render a template and send it through the configured transport, via the email job. */
import { render } from "@react-email/render";
import { SESv2Client, SendEmailCommand } from "@aws-sdk/client-sesv2";
import { Resend } from "resend";
import nodemailer from "nodemailer";
import { VerifyEmail } from "@/emails/verify-email";
import { ResetPasswordEmail } from "@/emails/reset-password";
import { NotificationEmail } from "@/emails/notification";
import { enqueue } from "@/lib/jobs";
import { getEnv } from "@/lib/env";

export type EmailTemplate = "verify-email" | "reset-password" | "notification";
export type EmailProps = { name: string; url: string; title?: string; body?: string };
export type OutboundEmail = { to: string; subject: string; html: string };

export interface MailTransport {
  send: (message: OutboundEmail) => Promise<void>;
}

const subjects: Record<EmailTemplate, string> = {
  "verify-email": "Verify your Teachly email",
  "reset-password": "Reset your Teachly password",
  notification: "A Teachly update",
};

export async function renderEmail(template: EmailTemplate, props: EmailProps): Promise<OutboundEmail> {
  const element =
    template === "verify-email"
      ? VerifyEmail(props)
      : template === "reset-password"
        ? ResetPasswordEmail(props)
        : NotificationEmail(props);
  const html = await render(element);
  const subject = template === "notification" && props.title ? props.title : subjects[template];
  return { to: "", subject, html };
}

export function createCaptureTransport() {
  const sent: OutboundEmail[] = [];
  const transport: MailTransport = {
    async send(message) {
      sent.push(message);
    },
  };
  return { transport, sent };
}

export function createTransport(): MailTransport {
  const env = getEnv();
  if (env.EMAIL_PROVIDER === "resend") {
    const resend = new Resend(env.RESEND_API_KEY);
    return {
      async send(message) {
        await resend.emails.send({ from: env.EMAIL_FROM, to: message.to, subject: message.subject, html: message.html });
      },
    };
  }
  if (env.EMAIL_PROVIDER === "ses") {
    const client = new SESv2Client({ region: env.AWS_SES_REGION });
    return {
      async send(message) {
        await client.send(
          new SendEmailCommand({
            FromEmailAddress: env.EMAIL_FROM,
            Destination: { ToAddresses: [message.to] },
            Content: { Simple: { Subject: { Data: message.subject }, Body: { Html: { Data: message.html } } } },
          }),
        );
      },
    };
  }
  const smtp = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: false,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  });
  return {
    async send(message) {
      await smtp.sendMail({ from: env.EMAIL_FROM, to: message.to, subject: message.subject, html: message.html });
    },
  };
}

export async function handleEmailSend(data: unknown, transport: MailTransport = createTransport()) {
  const job = data as { template: EmailTemplate; to: string; props: EmailProps };
  const rendered = await renderEmail(job.template, job.props);
  await transport.send({ ...rendered, to: job.to });
}

export async function sendEmail(template: EmailTemplate, to: string, props: EmailProps) {
  await enqueue("email.send", { template, to, props });
}
