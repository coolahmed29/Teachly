/** Lesson detail, Meet link, and the attendance report. */
"use client";

import Link from "next/link";
import { useState } from "react";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RadioCard } from "@/components/ui/radio-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/features/teacher/ui/api";
import { earnedCents, money, statusLabel, statusTone, when } from "@/features/teacher/ui/format";
import { ErrorBlock, LoadingBlock } from "@/features/teacher/ui/screen";
import { useDesk } from "@/features/teacher/ui/use-desk";
import { labels } from "@/lib/messages";

export function LessonScreen({ id }: { id: string }) {
  const { desk, error, loading, reload } = useDesk();
  const [attendance, setAttendance] = useState<"HELD" | "STUDENT_ABSENT" | "TEACHER_ABSENT">("HELD");
  const [notes, setNotes] = useState("");
  const [skills, setSkills] = useState<{ skill: string; score: number }[]>([
    { skill: "Fluency", score: 3 },
    { skill: "Vocabulary", score: 3 },
    { skill: "Pronunciation", score: 3 },
  ]);
  const [homeworkTitle, setHomeworkTitle] = useState("");
  const [homeworkDueAt, setHomeworkDueAt] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [now] = useState(() => Date.now());

  if (loading && !desk) return <LoadingBlock />;
  if (!desk) return <ErrorBlock message={error || labels.tryAgain} onRetry={() => void reload()} />;
  const lesson = desk.lessons.find((item) => item.id === id);
  if (!lesson) return <ErrorBlock message={labels.noResults} onRetry={() => void reload()} />;

  const tz = desk.profile.timezone;
  const late = Boolean(lesson.reportDueAt && now > new Date(lesson.reportDueAt).getTime());
  const open = now >= new Date(lesson.startsAt).getTime() - 10 * 60 * 1000 && now <= new Date(lesson.endsAt).getTime();
  const share = earnedCents(lesson.priceCents, lesson.commissionRate);

  async function submit() {
    setBusy(true);
    setMessage("");
    try {
      await api(`/api/teacher/lessons/${id}/report`, {
        method: "POST",
        json: {
          attendance,
          notes: notes.trim() || null,
          progress: skills,
          homeworkTitle: homeworkTitle.trim() || null,
          homeworkDueAt: homeworkDueAt ? new Date(homeworkDueAt).toISOString() : null,
        },
      });
      setMessage(labels.saved);
      await reload();
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : labels.tryAgain);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6">
      <div>
        <Link href="/teacher" className="text-[14px] font-semibold text-secondary">{labels.back}</Link>
        <h1 className="mt-2 text-[32px] font-bold tracking-[-0.03em] text-ink">{labels.howDidItGo}</h1>
        <p className="mt-1 text-[15px] text-slate-text">{lesson.studentName} · {lesson.offerTitle} · {when(lesson.startsAt, tz)}</p>
        <StatusBadge tone={statusTone(lesson.status)}>{statusLabel(lesson.status)}</StatusBadge>
      </div>
      {lesson.meetUrl && open ? <a className="btn inline-flex min-h-11 w-fit items-center bg-mint px-4 font-semibold text-ink" href={lesson.meetUrl}>{labels.joinMeet}</a> : null}
      {late && lesson.status === "AWAITING_REPORT" ? <Banner tone="danger">{labels.lateReport}</Banner> : null}
      {message ? <Banner>{message}</Banner> : null}
      {lesson.status === "AWAITING_REPORT" ? (
        <form className="grid items-start gap-8 lg:grid-cols-[1fr_280px]" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
          <div className="grid gap-4">
            <div className="grid gap-2 md:grid-cols-3">
              <RadioCard title={labels.held} selected={attendance === "HELD"} onClick={() => setAttendance("HELD")} />
              <RadioCard title={labels.studentAbsent} selected={attendance === "STUDENT_ABSENT"} onClick={() => setAttendance("STUDENT_ABSENT")} />
              <RadioCard title={labels.couldNotTeach} selected={attendance === "TEACHER_ABSENT"} onClick={() => setAttendance("TEACHER_ABSENT")} />
            </div>
            <label className="grid gap-1 text-[13px] font-semibold">{labels.notes}<Textarea value={notes} maxLength={2000} onChange={(event) => setNotes(event.target.value)} /></label>
            <div className="grid gap-3">
              <p className="text-[13px] font-semibold">{labels.progress}</p>
              {skills.map((item) => (
                <div key={item.skill} className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[14px] font-semibold">{item.skill}</span>
                  <div className="flex gap-1" role="radiogroup" aria-label={item.skill}>
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button key={value} type="button" aria-pressed={item.score === value} className={item.score === value ? "size-11 rounded-full bg-ink text-[14px] font-semibold text-cream" : "size-11 rounded-full border border-border text-[14px] font-semibold"} onClick={() => setSkills((current) => current.map((row) => row.skill === item.skill ? { ...row, score: value } : row))}>{value}</button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <label className="grid gap-1 text-[13px] font-semibold">{labels.homework}<Input value={homeworkTitle} onChange={(event) => setHomeworkTitle(event.target.value)} /></label>
            <label className="grid gap-1 text-[13px] font-semibold">{labels.dueDate}<Input type="date" value={homeworkDueAt} onChange={(event) => setHomeworkDueAt(event.target.value)} /></label>
            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="line" onClick={() => setMessage(labels.saved)}>{labels.saveDraft}</Button>
              <Button type="submit" variant="ink" disabled={busy}>{labels.submitReport}</Button>
            </div>
          </div>
          <aside className="grid gap-4">
            <div className="rounded-[16px] bg-ink p-5 text-cream">
              <p className="eyebrow">{labels.thisLesson}</p>
              <p className="tabular mt-2 text-[32px] font-bold text-mint">{money(share)}</p>
              <p className="mt-1 text-[14px] text-cream/80">{labels.youEarn}</p>
            </div>
            <div className="rounded-[16px] bg-section p-4">
              <p className="text-[14px] font-bold">{labels.goodToKnow}</p>
              <p className="mt-2 text-[14px] text-slate-text">{labels.packageNote}</p>
              <p className="mt-2 text-[14px] text-slate-text">{labels.earningsNote}</p>
            </div>
          </aside>
        </form>
      ) : (
        <p className="text-[15px] text-slate-text">{labels.reportDeadline}{lesson.reportDueAt ? `: ${when(lesson.reportDueAt, tz)}` : ""}</p>
      )}
    </div>
  );
}
