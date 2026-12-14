/** Balance, payout request, account, and statement download. */
"use client";

import { useState } from "react";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Drawer } from "@/components/ui/drawer";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { StatCard } from "@/components/ui/stat-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { api } from "@/features/teacher/ui/api";
import { dayKey, earnedCents, money, statusLabel, statusTone, when } from "@/features/teacher/ui/format";
import { ErrorBlock, LoadingBlock } from "@/features/teacher/ui/screen";
import { useDesk } from "@/features/teacher/ui/use-desk";
import { labels } from "@/lib/messages";

function monthKey(iso: string, timeZone: string) {
  return dayKey(iso, timeZone).slice(0, 7);
}

export function EarningsScreen() {
  const { desk, error, loading, reload } = useDesk();
  const [month, setMonth] = useState("all");
  const [amount, setAmount] = useState("");
  const [holderName, setHolderName] = useState("");
  const [bankName, setBankName] = useState("");
  const [country, setCountry] = useState("");
  const [account, setAccount] = useState("");
  const [swift, setSwift] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  if (loading && !desk) return <LoadingBlock />;
  if (!desk) return <ErrorBlock message={error || labels.tryAgain} onRetry={() => void reload()} />;

  const tz = desk.profile.timezone;
  const nowKey = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit" }).format(new Date());
  const previousDate = new Date();
  previousDate.setMonth(previousDate.getMonth() - 1);
  const previousKey = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit" }).format(previousDate);
  const held = desk.lessons.filter((lesson) => lesson.status === "COMPLETED" && (month === "all" || monthKey(lesson.startsAt, tz) === month));
  const earned = desk.lessons.filter((lesson) => lesson.status === "COMPLETED" && monthKey(lesson.startsAt, tz) === nowKey).reduce((sum, lesson) => sum + earnedCents(lesson.priceCents, lesson.commissionRate), 0);
  const monthName = (key: string) => new Intl.DateTimeFormat("en-US", { month: "long", timeZone: "UTC" }).format(new Date(`${key}-01T00:00:00Z`));
  const pills = [
    { value: nowKey, label: monthName(nowKey) },
    { value: previousKey, label: monthName(previousKey) },
    { value: "all", label: labels.allTime },
  ];
  const statementMonth = month === "all" ? nowKey : month;

  async function requestPayout() {
    setBusy(true);
    setMessage("");
    try {
      const cents = Math.round(Number(amount) * 100);
      await api("/api/teacher/payouts", { method: "POST", json: { amountCents: cents } });
      setAmount("");
      setMessage(labels.saved);
      await reload();
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : labels.tryAgain);
    } finally {
      setBusy(false);
    }
  }

  async function saveAccount() {
    setBusy(true);
    setMessage("");
    try {
      await api("/api/teacher/payout-account", {
        method: "PUT",
        json: {
          holderName,
          bankName,
          country: country.toUpperCase(),
          account,
          swift: swift || null,
          version: desk?.payoutAccount?.version,
        },
      });
      setAccount("");
      setMessage(labels.saved);
      await reload();
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : labels.tryAgain);
    } finally {
      setBusy(false);
    }
  }

  async function cancel(id: string) {
    await api(`/api/teacher/payouts/${id}/cancel`, { method: "POST", json: {} });
    await reload();
  }

  return (
    <div className="grid gap-6">
      <h1 className="text-[32px] font-bold tracking-[-0.03em] text-ink">{labels.earnings}</h1>
      {message ? <Banner>{message}</Banner> : null}
      <section className="rounded-[16px] bg-ink p-6 text-cream">
        <p className="eyebrow">{labels.availableBalance}</p>
        <p className="tabular mt-2 text-[40px] font-bold">{money(desk.earnings.availableCents)}</p>
        <p className="mt-1 text-[14px] text-cream/80">{labels.withdrawable}: {money(desk.earnings.withdrawableCents)} · {labels.minimumPayout}: {money(desk.earnings.minimumCents)}</p>
        {desk.payoutAccount ? <p className="mt-2 text-[14px]">{labels.last4} {desk.payoutAccount.accountLast4}</p> : null}
        <Dialog
          trigger={<Button type="button" className="mt-4 bg-mint text-ink">{labels.requestPayout}</Button>}
          title={labels.requestPayout}
        >
          <form className="grid gap-3" onSubmit={(event) => { event.preventDefault(); void requestPayout(); }}>
            <label className="grid gap-1 text-[13px] font-semibold">{labels.amount}<Input inputMode="decimal" className="tabular text-right" value={amount} onChange={(event) => setAmount(event.target.value)} /></label>
            <Button type="submit" disabled={busy}>{labels.confirmAction}</Button>
          </form>
        </Dialog>
      </section>
      <div className="grid gap-4 md:grid-cols-2">
        <StatCard label={labels.waitingForLessons} value={money(desk.earnings.pendingCents)} />
        <StatCard label={labels.earnedThisMonth} value={money(earned)} />
      </div>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label={labels.statementMonth}>
        {pills.map((pill) => (
          <button key={pill.value} type="button" role="tab" aria-selected={month === pill.value} className={month === pill.value ? "min-h-11 rounded-full bg-ink px-4 text-[14px] font-semibold text-cream" : "min-h-11 rounded-full border border-border px-4 text-[14px] font-semibold"} onClick={() => setMonth(pill.value)}>
            {pill.label}
          </button>
        ))}
      </div>
      {held.length === 0 ? <EmptyState title={labels.emptyLessons} body={labels.emptyLessonsBody} /> : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-[14px]">
            <thead>
              <tr className="border-b border-border text-[12px] uppercase tracking-[0.06em] text-slate-text">
                <th className="py-2 font-semibold">{labels.today}</th>
                <th className="py-2 font-semibold">{labels.student}</th>
                <th className="py-2 text-right font-semibold">{labels.studentsPay}</th>
                <th className="py-2 text-right font-semibold">{labels.commissionKept}</th>
                <th className="py-2 text-right font-semibold">{labels.youEarn}</th>
                <th className="py-2 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {held.map((lesson) => {
                const take = earnedCents(lesson.priceCents, lesson.commissionRate);
                return (
                  <tr key={lesson.id} className="border-b border-border">
                    <td className="py-3">{when(lesson.startsAt, tz)}</td>
                    <td className="py-3">{lesson.studentName}</td>
                    <td className="tabular py-3 text-right">{money(lesson.priceCents)}</td>
                    <td className="tabular py-3 text-right">{money(lesson.priceCents - take)}</td>
                    <td className="tabular py-3 text-right font-semibold">{money(take)}</td>
                    <td className="py-3"><StatusBadge tone={statusTone(lesson.status)}>{statusLabel(lesson.status)}</StatusBadge></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <section className="rounded-[var(--radius)] border border-border bg-white p-5">
        <h2 className="dash-h2">{labels.payoutAccount}</h2>
        <p className="mt-2 text-[15px]">{desk.payoutAccount ? `${desk.payoutAccount.bankName} · ${labels.last4} ${desk.payoutAccount.accountLast4}` : labels.emptyBody}</p>
        <Drawer trigger={<Button type="button" className="mt-3" variant="line">{labels.changeAccount}</Button>} title={labels.payoutAccount}>
          <form className="grid gap-3" onSubmit={(event) => { event.preventDefault(); void saveAccount(); }}>
            <label className="grid gap-1 text-[13px] font-semibold">{labels.holderName}<Input value={holderName} onChange={(event) => setHolderName(event.target.value)} /></label>
            <label className="grid gap-1 text-[13px] font-semibold">{labels.bankName}<Input value={bankName} onChange={(event) => setBankName(event.target.value)} /></label>
            <label className="grid gap-1 text-[13px] font-semibold">{labels.country}<Input value={country} maxLength={2} onChange={(event) => setCountry(event.target.value.toUpperCase())} /></label>
            <label className="grid gap-1 text-[13px] font-semibold">{labels.accountNumber}<Input value={account} onChange={(event) => setAccount(event.target.value)} autoComplete="off" /></label>
            <label className="grid gap-1 text-[13px] font-semibold">{labels.swift}<Input value={swift} onChange={(event) => setSwift(event.target.value.toUpperCase())} /></label>
            <Button type="submit" disabled={busy}>{labels.save}</Button>
          </form>
        </Drawer>
      </section>
      <section>
        <h2 className="dash-h2">{labels.payoutHistory}</h2>
        {desk.payouts.length === 0 ? <EmptyState title={labels.emptyPayouts} body={labels.emptyPayoutsBody} /> : (
          <ul className="mt-3 grid gap-2">
            {desk.payouts.map((payout) => (
              <li key={payout.id} className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius)] border border-border bg-white p-4">
                <span>{payout.payoutNo} · {when(payout.requestedAt, tz)}</span>
                <span className="tabular">{money(payout.amountCents)}</span>
                <StatusBadge tone={statusTone(payout.status)}>{statusLabel(payout.status)}</StatusBadge>
                {payout.status === "REQUESTED" ? <Button type="button" variant="line" radius="auth" onClick={() => void cancel(payout.id)}>{labels.cancelPayout}</Button> : null}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="rounded-[16px] bg-section p-5">
        <h2 className="text-[16px] font-bold">{labels.howEarningsWork}</h2>
        <p className="mt-2 text-[14px] text-slate-text">{labels.earningsNote} {desk.earnings.payoutScheduleText || labels.payoutSchedule}</p>
        <a className="mt-3 inline-flex min-h-11 items-center text-[14px] font-semibold text-secondary" href={`/api/teacher/earnings/statement?month=${statementMonth}`}>{labels.downloadStatement}</a>
      </section>
    </div>
  );
}
