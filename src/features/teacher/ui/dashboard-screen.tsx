/** Teacher home: status, next lesson, demos, and reports due. */
"use client";

import Link from "next/link";
import { useState } from "react";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { StatCard } from "@/components/ui/stat-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { api } from "@/features/teacher/ui/api";
import { dayKey, money, statusLabel, statusTone, when } from "@/features/teacher/ui/format";
import { ErrorBlock, LoadingBlock } from "@/features/teacher/ui/screen";
import { useDesk } from "@/features/teacher/ui/use-desk";
import { labels } from "@/lib/messages";
import type { TeacherDesk } from "@/features/teacher/types";

function canJoin(startsAt: string, endsAt: string, now: number) {
  const start = new Date(startsAt).getTime();
  return now >= start - 10 * 60 * 1000 && now <= new Date(endsAt).getTime();
}

export function DashboardScreen() {
  const { desk, error, loading, reload } = useDesk();
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [now] = useState(() => Date.now());

  async function accept(id: string) {
    setBusy(id);
    setMessage("");
    try {
      await api(`/api/teacher/lessons/${id}/accept`, { method: "POST", json: {} });
      await reload();
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : labels.tryAgain);
    } finally {
      setBusy("");
    }
  }

  async function propose(id: string, proposedStartsAt: string) {
    setBusy(id);
    setMessage("");
    try {
      await api(`/api/teacher/lessons/${id}/propose`, { method: "POST", json: { proposedStartsAt } });
      await reload();
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : labels.tryAgain);
    } finally {
      setBusy("");
    }
  }

  if (loading && !desk) return <LoadingBlock />;
  if (!desk) return <ErrorBlock message={error || labels.tryAgain} onRetry={() => void reload()} />;

  const tz = desk.profile.timezone;
  const today = dayKey(new Date().toISOString(), tz);
  const weekEnd = now + 7 * 24 * 60 * 60 * 1000;
  const lessonsThisWeek = desk.lessons.filter((lesson) => {
    const start = new Date(lesson.startsAt).getTime();
    return lesson.status !== "CANCELLED" && start >= now - 24 * 60 * 60 * 1000 && start <= weekEnd;
  });
  const students = new Set(desk.lessons.filter((lesson) => lesson.status !== "CANCELLED").map((lesson) => lesson.studentName));
  const next = desk.lessons
    .filter((lesson) => lesson.status === "SCHEDULED" && new Date(lesson.endsAt).getTime() > now)
    .sort((left, right) => +new Date(left.startsAt) - +new Date(right.startsAt))[0];
  const todayLessons = desk.lessons.filter((lesson) => dayKey(lesson.startsAt, tz) === today && lesson.status !== "CANCELLED");
  const demos = desk.lessons.filter((lesson) => lesson.status === "REQUESTED" && lesson.kind === "DEMO");
  const reports = desk.lessons.filter((lesson) => lesson.status === "AWAITING_REPORT");
  const freeSlots = desk.availability.slots.filter((slot) => slot.state === "FREE" && new Date(slot.start).getTime() >= now + 24 * 60 * 60 * 1000);
  const greeting = new Intl.DateTimeFormat("en-US", { dateStyle: "full", timeZone: tz }).format(new Date());
  const hour = Number(new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", hourCycle: "h23" }).format(new Date()));
  const hello = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const first = desk.name.trim().split(/\s+/)[0] ?? desk.name;

  return (
    <div className="grid gap-6">
      {desk.profile.status === "APPROVED" ? (
        <div className="rounded-[12px] bg-mint px-4 py-3 text-[15px] font-semibold text-ink">{labels.approvedReady}</div>
      ) : (
        <Banner tone={desk.profile.status === "SUSPENDED" ? "danger" : "info"}>
          {statusLabel(desk.profile.status)}
          {desk.profile.suspendedReason ? ` — ${desk.profile.suspendedReason}` : ""}{" "}
          <Link href="/teacher/onboarding/profile" className="font-semibold underline">{labels.onboarding}</Link>
        </Banner>
      )}
      <div>
        <h1 className="text-[32px] font-bold tracking-[-0.03em] text-ink">{hello}, {first}</h1>
        <p className="mt-1 text-[15px] text-slate-text">{greeting} · {tz}</p>
      </div>
      {message ? <Banner tone="danger">{message}</Banner> : null}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={labels.lessonsThisWeek} value={String(lessonsThisWeek.length)} />
        <StatCard label={labels.availableBalance} value={money(desk.earnings.availableCents)} />
        <StatCard label={labels.activeStudents} value={String(students.size)} />
        <StatCard label="Rating" value="—" hint={labels.ratingHidden} />
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-[16px] bg-ink p-5 text-cream">
          <p className="eyebrow">{labels.nextLesson}</p>
          {next ? (
            <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[20px] font-bold">{next.offerTitle}</p>
                <p className="text-[14px] text-cream/80">{next.studentName} · {when(next.startsAt, tz)}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {next.meetUrl && canJoin(next.startsAt, next.endsAt, now) ? (
                  <a className="btn inline-flex min-h-11 items-center bg-mint px-4 text-[14px] font-semibold text-ink" href={next.meetUrl}>{labels.joinMeet}</a>
                ) : (
                  <Button type="button" variant="line" radius="auth" disabled>{labels.joinMeet}</Button>
                )}
                <Link href={`/teacher/lessons/${next.id}`} className="btn btn-line inline-flex min-h-11 items-center px-4 text-cream">{labels.lessonPlan}</Link>
              </div>
            </div>
          ) : (
            <p className="mt-3 text-[15px] text-cream/80">{labels.noUpcoming}</p>
          )}
        </section>
        <section className="rounded-[16px] border border-border bg-white p-5">
          <h2 className="text-[16px] font-bold">{labels.today}</h2>
          {todayLessons.length === 0 ? <p className="mt-2 text-[15px] text-slate-text">{labels.noUpcoming}</p> : (
            <ul className="mt-3 grid gap-2">
              {todayLessons.map((lesson) => (
                <li key={lesson.id}>
                  <Link href={`/teacher/lessons/${lesson.id}`} className="flex min-h-11 items-center justify-between gap-3">
                    <span>{when(lesson.startsAt, tz)} · {lesson.studentName}</span>
                    <StatusBadge tone={statusTone(lesson.status)}>{statusLabel(lesson.status)}</StatusBadge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <section className="rounded-[16px] border border-border bg-white p-5">
        <h2 className="text-[16px] font-bold">{labels.demoRequests}</h2>
        {demos.length === 0 ? <p className="mt-2 text-[15px] text-slate-text">{labels.noDemos}</p> : (
          <ul className="mt-3 grid gap-3">
            {demos.map((lesson) => (
              <DemoRow key={lesson.id} lesson={lesson} tz={tz} busy={busy === lesson.id} slots={freeSlots} onAccept={accept} onPropose={propose} />
            ))}
          </ul>
        )}
      </section>
      <section className="rounded-[16px] bg-section p-5">
        <h2 className="text-[16px] font-bold">{labels.newRequests}</h2>
        <p className="mt-2 text-[15px] text-slate-text">{labels.requestsLater}</p>
      </section>
      {reports.length > 0 ? (
        <section className="rounded-[16px] border border-border bg-white p-5">
          <h2 className="text-[16px] font-bold">{labels.reportsDue}</h2>
          <ul className="mt-3 grid gap-2">
            {reports.map((lesson) => (
              <li key={lesson.id}>
                <Link href={`/teacher/lessons/${lesson.id}`} className="flex min-h-11 items-center justify-between gap-3">
                  <span>{lesson.studentName} · {lesson.offerTitle}</span>
                  <span className="text-[14px] text-slate-text">{lesson.reportDueAt ? when(lesson.reportDueAt, tz) : labels.reportDeadline}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function DemoRow({
  lesson,
  tz,
  busy,
  slots,
  onAccept,
  onPropose,
}: {
  lesson: TeacherDesk["lessons"][number];
  tz: string;
  busy: boolean;
  slots: { start: string; state: string }[];
  onAccept: (id: string) => void;
  onPropose: (id: string, start: string) => void;
}) {
  const [slot, setSlot] = useState(slots[0]?.start ?? "");
  return (
    <li className="grid gap-2 rounded-[4px] border border-border p-3 md:grid-cols-[1fr_auto]">
      <div>
        <p className="font-semibold text-ink">{lesson.studentName}</p>
        <p className="text-[14px] text-slate-text">
          {lesson.offerTitle} · {when(lesson.startsAt, tz)}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" radius="auth" disabled={busy} onClick={() => onAccept(lesson.id)}>
          {labels.acceptDemo}
        </Button>
        <Select aria-label={labels.suggestSlot} value={slot} onChange={(event) => setSlot(event.target.value)}>
          {slots.length === 0 ? <option value="">{labels.noResults}</option> : null}
          {slots.slice(0, 12).map((item) => (
            <option key={item.start} value={item.start}>
              {when(item.start, tz)}
            </option>
          ))}
        </Select>
        <Button type="button" variant="line" radius="auth" disabled={busy || !slot} onClick={() => onPropose(lesson.id, slot)}>
          {labels.suggestTime}
        </Button>
      </div>
    </li>
  );
}
