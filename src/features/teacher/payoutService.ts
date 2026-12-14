/** Encrypted payout accounts, requests, and admin processing. */
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/errors";
import { errors, fill } from "@/lib/messages";
import { assertCan } from "@/lib/authz/registry";
import { writeAudit } from "@/lib/audit";
import { encrypt, decrypt } from "@/lib/crypto";
import { formatUSD } from "@/lib/money";
import { now } from "@/lib/time";
import { assertVersion } from "@/lib/version";
import { requireVerifiedTeacher } from "@/features/teacher/context";
import { assertPayoutTransition } from "@/features/teacher/teacherTransitions";
import { deriveBalances, payoutPaidJournal } from "@/features/teacher/ledgerPostings";
import { notifyTeacher } from "@/features/teacher/notify";

function publicAccount(row: { id: string; holderName: string; bankName: string; country: string; accountLast4: string; swift: string | null; version: number }) {
  return { id: row.id, holderName: row.holderName, bankName: row.bankName, country: row.country, accountLast4: row.accountLast4, swift: row.swift, version: row.version };
}

export async function readPayoutAccount(userId: string) {
  await requireVerifiedTeacher(userId);
  const row = await prisma.payoutAccount.findUnique({ where: { teacherId: userId } });
  return row ? publicAccount(row) : null;
}

export async function upsertPayoutAccount(
  userId: string,
  input: { holderName: string; bankName: string; country: string; account: string; swift?: string | null; version?: number },
  ip: string | null,
) {
  await requireVerifiedTeacher(userId);
  const account = input.account.replace(/\s+/g, "").toUpperCase();
  if (!/^[A-Z0-9]{6,34}$/.test(account)) throw new AppError("VALIDATION", errors.VALIDATION, { fields: { account: errors.VALIDATION } });
  if (input.swift && !/^[A-Z0-9]{8}$|^[A-Z0-9]{11}$/.test(input.swift.toUpperCase())) {
    throw new AppError("VALIDATION", errors.VALIDATION, { fields: { swift: errors.VALIDATION } });
  }
  const pending = await prisma.payout.count({ where: { teacherId: userId, status: "REQUESTED" } });
  if (pending > 0) throw new AppError("PAYOUT_PENDING_LOCK", errors.PAYOUT_PENDING_LOCK);
  const existing = await prisma.payoutAccount.findUnique({ where: { teacherId: userId } });
  if (existing && input.version !== undefined) assertVersion(existing.version, input.version);
  const saved = await prisma.payoutAccount.upsert({
    where: { teacherId: userId },
    create: {
      teacherId: userId,
      holderName: input.holderName.trim(),
      bankName: input.bankName.trim(),
      country: input.country,
      accountLast4: account.slice(-4),
      accountEnc: encrypt(account),
      swift: input.swift ? input.swift.toUpperCase() : null,
    },
    update: {
      holderName: input.holderName.trim(),
      bankName: input.bankName.trim(),
      country: input.country,
      accountLast4: account.slice(-4),
      accountEnc: encrypt(account),
      swift: input.swift ? input.swift.toUpperCase() : null,
      version: { increment: 1 },
    },
  });
  await writeAudit(prisma, { actorId: userId, module: "PAYOUT", action: "account.upsert", entity: "PayoutAccount", entityId: saved.id, ip, after: { accountLast4: saved.accountLast4 } });
  return publicAccount(saved);
}

async function balancesFor(teacherId: string) {
  const [lines, pendingLessons, requested] = await Promise.all([
    prisma.ledgerLine.findMany({ where: { teacherId, account: "TEACHER_AVAILABLE" } }),
    prisma.lesson.findMany({ where: { teacherId, status: { in: ["SCHEDULED", "AWAITING_REPORT"] }, priceCents: { gt: 0 } } }),
    prisma.payout.aggregate({ where: { teacherId, status: "REQUESTED" }, _sum: { amountCents: true } }),
  ]);
  return deriveBalances({
    teacherId,
    lines,
    pendingLessons: pendingLessons.map((lesson) => ({ priceCents: lesson.priceCents, commissionRate: Number(lesson.commissionRateSnapshot) })),
    requestedCents: requested._sum.amountCents ?? 0,
  });
}

export async function listPayouts(userId: string) {
  await requireVerifiedTeacher(userId);
  return prisma.payout.findMany({ where: { teacherId: userId }, orderBy: { requestedAt: "desc" }, select: { id: true, payoutNo: true, amountCents: true, status: true, requestedAt: true, processedAt: true, reference: true, rejectReason: true } });
}

export async function readEarnings(userId: string) {
  await requireVerifiedTeacher(userId);
  const balances = await balancesFor(userId);
  const settings = await prisma.settings.findUnique({ where: { id: 1 } });
  return { ...balances, minimumCents: settings?.payoutMinCents ?? 2000, payoutScheduleText: settings?.payoutScheduleText ?? null };
}

async function nextPayoutNo(tx: { payoutCounter: { update: (args: { where: { id: number }; data: { value: { increment: number } } }) => Promise<{ value: number }> } }) {
  const counter = await tx.payoutCounter.update({ where: { id: 1 }, data: { value: { increment: 1 } } });
  return `PO-${String(counter.value).padStart(6, "0")}`;
}

export async function requestPayout(userId: string, amountCents: number, ip: string | null) {
  const { profile } = await requireVerifiedTeacher(userId);
  if (profile.status !== "APPROVED") throw new AppError("FORBIDDEN", errors.FORBIDDEN);
  const account = await prisma.payoutAccount.findUnique({ where: { teacherId: userId } });
  if (!account) throw new AppError("PAYOUT_ACCOUNT_REQUIRED", errors.PAYOUT_ACCOUNT_REQUIRED);
  const settings = await prisma.settings.findUnique({ where: { id: 1 } });
  const minimum = settings?.payoutMinCents ?? 2000;
  if (amountCents < minimum) {
    throw new AppError("PAYOUT_BELOW_MINIMUM", fill(errors.PAYOUT_BELOW_MINIMUM, { min: formatUSD(minimum) }), { meta: { min: minimum } });
  }
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`payout:${userId}`}))`;
    const open = await tx.payout.count({ where: { teacherId: userId, status: "REQUESTED" } });
    if (open > 0) throw new AppError("PAYOUT_ALREADY_REQUESTED", errors.PAYOUT_ALREADY_REQUESTED);
    const lines = await tx.ledgerLine.findMany({ where: { teacherId: userId, account: "TEACHER_AVAILABLE" } });
    const balances = deriveBalances({ teacherId: userId, lines, pendingLessons: [], requestedCents: 0 });
    if (amountCents > balances.withdrawableCents) {
      throw new AppError("PAYOUT_EXCEEDS_BALANCE", fill(errors.PAYOUT_EXCEEDS_BALANCE, { max: formatUSD(balances.withdrawableCents) }), {
        meta: { max: balances.withdrawableCents },
      });
    }
    const payout = await tx.payout.create({
      data: { payoutNo: await nextPayoutNo(tx), teacherId: userId, amountCents, status: "REQUESTED" },
    });
    await writeAudit(tx, { actorId: userId, module: "PAYOUT", action: "request", entity: "Payout", entityId: payout.id, ip, after: { amountCents, payoutNo: payout.payoutNo } });
    return payout;
  });
}

export async function cancelPayout(userId: string, payoutId: string, ip: string | null) {
  await requireVerifiedTeacher(userId);
  const payout = await prisma.payout.findUnique({ where: { id: payoutId } });
  if (!payout || payout.teacherId !== userId) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
  assertPayoutTransition(payout.status, "CANCELLED", "teacher");
  return prisma.payout.update({ where: { id: payout.id }, data: { status: "CANCELLED", version: { increment: 1 } } }).then(async (saved) => {
    await writeAudit(prisma, { actorId: userId, module: "PAYOUT", action: "cancel", entity: "Payout", entityId: payout.id, ip });
    return saved;
  });
}

export async function markPayoutPaid(actor: { id: string; role: string }, payoutId: string, reference: string, ip: string | null) {
  assertCan(actor, "payouts_admin.process");
  if (reference.trim().length < 3 || reference.trim().length > 60) throw new AppError("VALIDATION", errors.VALIDATION, { fields: { reference: errors.VALIDATION } });
  const payout = await prisma.payout.findUnique({ where: { id: payoutId } });
  if (!payout) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
  assertPayoutTransition(payout.status, "PAID", "admin");
  const draft = payoutPaidJournal(payout);
  const saved = await prisma.$transaction(async (tx) => {
    const journal = await tx.journal.create({ data: { kind: draft.kind, sourceKey: draft.sourceKey, createdById: actor.id } });
    await tx.ledgerLine.createMany({
      data: draft.lines.map((line) => ({ journalId: journal.id, account: line.account, teacherId: line.teacherId, amountCents: line.amountCents })),
    });
    const updated = await tx.payout.update({
      where: { id: payout.id },
      data: { status: "PAID", reference: reference.trim(), processedById: actor.id, processedAt: now(), journalId: journal.id, version: { increment: 1 } },
    });
    await writeAudit(tx, { actorId: actor.id, module: "PAYOUT", action: "paid", entity: "Payout", entityId: payout.id, ip, after: { reference: reference.trim() } });
    return updated;
  });
  await notifyTeacher(payout.teacherId, { type: "payout.paid", title: "Your payout was sent", body: `Reference ${reference.trim()}`, link: "/teacher/earnings" });
  return saved;
}

export async function rejectPayout(actor: { id: string; role: string }, payoutId: string, reason: string, ip: string | null) {
  assertCan(actor, "payouts_admin.process");
  const payout = await prisma.payout.findUnique({ where: { id: payoutId } });
  if (!payout) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
  assertPayoutTransition(payout.status, "REJECTED", "admin");
  const saved = await prisma.$transaction(async (tx) => {
    const updated = await tx.payout.update({
      where: { id: payout.id },
      data: { status: "REJECTED", rejectReason: reason.trim(), processedById: actor.id, processedAt: now(), version: { increment: 1 } },
    });
    await writeAudit(tx, { actorId: actor.id, module: "PAYOUT", action: "reject", entity: "Payout", entityId: payout.id, ip, after: { reason } });
    return updated;
  });
  await notifyTeacher(payout.teacherId, { type: "payout.rejected", title: "Your payout request was rejected", body: reason.trim(), link: "/teacher/earnings" });
  return saved;
}

export async function revealPayoutAccount(actor: { id: string; role: string }, teacherId: string, ip: string | null) {
  assertCan(actor, "payouts_admin.process");
  const row = await prisma.payoutAccount.findUnique({ where: { teacherId } });
  if (!row) throw new AppError("NOT_FOUND", errors.NOT_FOUND);
  await writeAudit(prisma, { actorId: actor.id, module: "PAYOUT", action: "account.reveal", entity: "PayoutAccount", entityId: row.id, ip });
  return { ...publicAccount(row), account: decrypt(row.accountEnc) };
}
