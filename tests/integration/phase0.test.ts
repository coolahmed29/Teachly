/** Phase 0 routes, storage, jobs, Meet, and the payment contract. */
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, test } from "vitest";
import { hashPassword } from "better-auth/crypto";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/errors";
import { GET as health } from "@/app/api/health/route";
import { GET as getSettings, PATCH as patchSettings } from "@/app/api/settings/route";
import { GET as getUser } from "@/app/api/users/[id]/route";
import { settingsSnapshot } from "@/features/settings/logic";
import type { SettingsPatch } from "@/features/settings/schema";
import { confirmUpload, createMemoryStore, presignUpload } from "@/lib/storage";
import { createMemoryQueue } from "@/lib/jobs";
import { createCaptureTransport, handleEmailSend } from "@/lib/email";
import { FakeMeetAdapter } from "@/lib/meet";
import { FakeGateway, FaysalAdapter } from "@/lib/payments";

const ids: string[] = [];

async function makeUser(role: string) {
  const id = randomUUID();
  const email = `phase0-${id}@teachly.test`;
  const password = "Phase0Pass!123";
  await prisma.user.create({
    data: {
      id,
      name: role,
      email,
      emailVerified: true,
      role,
      status: "ACTIVE",
      timezone: "UTC",
      policiesAcceptedAt: new Date(),
      accounts: {
        create: {
          id: randomUUID(),
          accountId: id,
          providerId: "credential",
          password: await hashPassword(password),
        },
      },
    },
  });
  ids.push(id);
  const signed = (await auth.api.signInEmail({
    body: { email, password },
    returnHeaders: true,
  } as never)) as { headers: Headers };
  const setCookies = typeof signed.headers.getSetCookie === "function" ? signed.headers.getSetCookie() : [signed.headers.get("set-cookie") ?? ""];
  const cookie = setCookies.map((entry) => entry.split(";")[0]).join("; ");
  return { id, cookie };
}

function settingsBody(version: number, commissionRate = 30): SettingsPatch {
  return {
    version,
    commissionRate,
    demoMinutes: 25,
    lessonMinutes: 50,
    lessonExpiryDays: 30,
    bookingNoticeHours: 24,
    reportDeadlineHours: 24,
    groupMaxStudents: 4,
    groupDiscountDefaultPct: 20,
    payoutMinCents: 2000,
    payoutScheduleText: null,
    teacherTestPassPct: 70,
    currency: "USD",
  };
}

let adminCookie = "";
let studentCookie = "";
let studentId = "";
let strangerId = "";

beforeAll(async () => {
  const current = await prisma.settings.findUnique({ where: { id: 1 } });
  if (!current) await prisma.settings.create({ data: { id: 1 } });
  const admin = await makeUser("ADMIN");
  const student = await makeUser("STUDENT");
  const stranger = await makeUser("STUDENT");
  adminCookie = admin.cookie;
  studentCookie = student.cookie;
  studentId = student.id;
  strangerId = stranger.id;
});

afterAll(async () => {
  await prisma.file.deleteMany({ where: { ownerId: { in: ids } } });
  await prisma.idempotencyKey.deleteMany({ where: { userId: { in: ids } } });
  await prisma.auditLog.deleteMany({ where: { actorId: { in: ids } } });
  await prisma.rateLimitBucket.deleteMany({ where: { bucketKey: { startsWith: "203.0.113." } } });
  await prisma.user.deleteMany({ where: { id: { in: ids } } });
  await prisma.$disconnect();
});

test("withAuth returns 401, 403, 404, and 422", async () => {
  const missing = await getSettings(new Request("http://localhost/api/settings"));
  expect(missing.status).toBe(401);
  const forbidden = await getSettings(new Request("http://localhost/api/settings", { headers: { cookie: studentCookie, "x-forwarded-for": "203.0.113.2" } }));
  expect(forbidden.status).toBe(403);
  const hidden = await getUser(new Request(`http://localhost/api/users/${strangerId}`, { headers: { cookie: studentCookie, "x-forwarded-for": "203.0.113.3" } }), {
    params: Promise.resolve({ id: strangerId }),
  });
  expect(hidden.status).toBe(404);
  const own = await getUser(new Request(`http://localhost/api/users/${studentId}`, { headers: { cookie: studentCookie, "x-forwarded-for": "203.0.113.4" } }), {
    params: Promise.resolve({ id: studentId }),
  });
  expect(own.status).toBe(200);
  const invalid = await patchSettings(
    new Request("http://localhost/api/settings", {
      method: "PATCH",
      headers: { cookie: adminCookie, "content-type": "application/json", "x-forwarded-for": "203.0.113.5" },
      body: JSON.stringify({ version: 1 }),
    }),
  );
  expect(invalid.status).toBe(422);
  const body = (await invalid.json()) as { ok: false; error: { fields?: Record<string, string> } };
  expect(body.ok).toBe(false);
  expect(body.error.fields?.commissionRate).toBeTruthy();
});

test("idempotency replays the same response and rejects a different payload", async () => {
  const key = `settings-${randomUUID()}`;
  const current = await prisma.settings.findUniqueOrThrow({ where: { id: 1 } });
  const payload = settingsBody(current.version, 31);
  const headers = {
    cookie: adminCookie,
    "content-type": "application/json",
    "idempotency-key": key,
    "x-forwarded-for": "203.0.113.6",
  };
  const first = await patchSettings(new Request("http://localhost/api/settings", { method: "PATCH", headers, body: JSON.stringify(payload) }));
  const firstBody = await first.json();
  const second = await patchSettings(new Request("http://localhost/api/settings", { method: "PATCH", headers, body: JSON.stringify(payload) }));
  expect(second.status).toBe(first.status);
  expect(await second.json()).toEqual(firstBody);
  const mismatch = await patchSettings(
    new Request("http://localhost/api/settings", {
      method: "PATCH",
      headers,
      body: JSON.stringify(settingsBody(current.version, 32)),
    }),
  );
  expect(mismatch.status).toBe(422);
  const latest = await prisma.settings.findUniqueOrThrow({ where: { id: 1 } });
  if (Number(latest.commissionRate) !== 30) {
    await patchSettings(
      new Request("http://localhost/api/settings", {
        method: "PATCH",
        headers: { cookie: adminCookie, "content-type": "application/json", "x-forwarded-for": "203.0.113.7" },
        body: JSON.stringify(settingsBody(latest.version, 30)),
      }),
    );
  }
});

test("a stale version conflicts and a no-op does not bump", async () => {
  const current = await prisma.settings.findUniqueOrThrow({ where: { id: 1 } });
  const conflict = await patchSettings(
    new Request("http://localhost/api/settings", {
      method: "PATCH",
      headers: { cookie: adminCookie, "content-type": "application/json", "x-forwarded-for": "203.0.113.8" },
      body: JSON.stringify(settingsBody(current.version + 9)),
    }),
  );
  expect(conflict.status).toBe(409);
  const same = settingsBody(current.version, Number(current.commissionRate));
  same.demoMinutes = current.demoMinutes;
  same.lessonMinutes = current.lessonMinutes;
  same.lessonExpiryDays = current.lessonExpiryDays;
  same.bookingNoticeHours = current.bookingNoticeHours;
  same.reportDeadlineHours = current.reportDeadlineHours;
  same.groupMaxStudents = current.groupMaxStudents;
  same.groupDiscountDefaultPct = current.groupDiscountDefaultPct;
  same.payoutMinCents = current.payoutMinCents;
  same.payoutScheduleText = current.payoutScheduleText;
  same.teacherTestPassPct = current.teacherTestPassPct;
  same.currency = current.currency;
  const noop = await patchSettings(
    new Request("http://localhost/api/settings", {
      method: "PATCH",
      headers: { cookie: adminCookie, "content-type": "application/json", "x-forwarded-for": "203.0.113.9" },
      body: JSON.stringify(same),
    }),
  );
  expect(noop.status).toBe(200);
  const after = (await noop.json()) as { data: { version: number } };
  expect(after.data.version).toBe(current.version);
  expect(settingsSnapshot(current).currency).toBe("USD");
});

test("the token bucket returns 429 when it is empty", async () => {
  const bucketKey = "203.0.113.10:/api/health";
  await prisma.rateLimitBucket.upsert({
    where: { bucketKey },
    create: { bucketKey, tokens: 0 },
    update: { tokens: 0 },
  });
  const limited = await health(new Request("http://localhost/api/health", { headers: { "x-forwarded-for": "203.0.113.10" } }));
  expect(limited.status).toBe(429);
});

test("storage rejects a bad upload and confirm marks the file ready", async () => {
  const store = createMemoryStore();
  await expect(presignUpload(studentId, { kind: "AVATAR", mime: "image/gif", size: 1000 }, store)).rejects.toBeInstanceOf(AppError);
  await expect(presignUpload(studentId, { kind: "AVATAR", mime: "image/png", size: 6 * 1024 * 1024 }, store)).rejects.toBeInstanceOf(AppError);
  const created = await presignUpload(studentId, { kind: "AVATAR", mime: "image/png", size: 1000 }, store);
  expect(created.uploadUrl).toContain("upload.test");
  store.put(created.storageKey, "image/png", 1000);
  const ready = await confirmUpload(studentId, created.fileId, store);
  expect(ready.status).toBe("READY");
});

test("a queued email is rendered by the worker handler", async () => {
  const queue = createMemoryQueue();
  const captured = createCaptureTransport();
  queue.register("email.send", (data) => handleEmailSend(data, captured.transport));
  await queue.enqueue("email.send", {
    template: "verify-email",
    to: "student@teachly.test",
    props: { name: "Amina", url: "https://teachly.test/verify" },
  });
  await queue.drain();
  expect(captured.sent).toHaveLength(1);
  expect(captured.sent[0]?.to).toBe("student@teachly.test");
  expect(captured.sent[0]?.html).toContain("Amina");
});

test("the fake Meet adapter returns a stable URL", async () => {
  const meet = new FakeMeetAdapter();
  const input = {
    title: "Demo",
    startsAt: new Date("2026-05-04T13:00:00.000Z"),
    endsAt: new Date("2026-05-04T13:25:00.000Z"),
    attendees: ["student@teachly.test"],
  };
  const first = await meet.createMeeting(input);
  const second = await meet.createMeeting(input);
  expect(first.meetUrl).toBe(`https://meet.fake.teachly/${first.eventId}`);
  expect(second.meetUrl).toBe(first.meetUrl);
  await meet.cancelMeeting(first.eventId);
});

test("the fake gateway fulfills the payment contract and Faysal stays unconfigured", async () => {
  const gateway = new FakeGateway();
  const checkout = await gateway.createCheckout({
    orderId: "order-1",
    amountCents: 2400,
    currency: "USD",
    returnUrl: "https://teachly.test/return",
  });
  expect(checkout.sessionId).toBe("fake_order-1");
  expect(checkout.redirectUrl).toContain("session=fake_order-1");
  expect(await gateway.getStatus(checkout.sessionId)).toBe("PAID");
  const notice = await gateway.verifyNotification(
    new Request("http://localhost/pay", {
      method: "POST",
      body: JSON.stringify({ orderId: "order-1", status: "PAID", gatewayRef: "gw-1" }),
    }),
  );
  expect(notice).toEqual({ orderId: "order-1", status: "PAID", gatewayRef: "gw-1" });
  expect(await gateway.refund({ sessionId: checkout.sessionId, amountCents: 100 })).toEqual({
    refundId: "refund_fake_order-1_100",
  });
  await expect(
    new FaysalAdapter().createCheckout({ orderId: "x", amountCents: 1, currency: "USD", returnUrl: "https://teachly.test" }),
  ).rejects.toMatchObject({ code: "PAYMENT_NOT_CONFIGURED" });
});
