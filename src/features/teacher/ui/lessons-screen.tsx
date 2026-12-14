/** Upcoming, report, and past lessons. */
"use client";

import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { Tabs } from "@/components/ui/tabs";
import { money, statusLabel, statusTone, when } from "@/features/teacher/ui/format";
import { ErrorBlock, LoadingBlock, Screen } from "@/features/teacher/ui/screen";
import { useDesk } from "@/features/teacher/ui/use-desk";
import { labels } from "@/lib/messages";
import type { TeacherDesk } from "@/features/teacher/types";

const upcoming = new Set(["REQUESTED", "RESCHEDULE_PROPOSED", "SCHEDULED"]);
const past = new Set(["COMPLETED", "STUDENT_ABSENT_REVIEW", "TEACHER_ABSENT", "CANCELLED"]);

export function LessonsScreen() {
  const { desk, error, loading, reload } = useDesk();
  if (loading && !desk) return <LoadingBlock />;
  if (!desk) return <ErrorBlock message={error || labels.tryAgain} onRetry={() => void reload()} />;
  const tz = desk.profile.timezone;
  return (
    <Screen title={labels.lessons}>
      <Tabs
        tabs={[
          { value: "upcoming", label: labels.upcomingLessons, content: <LessonList rows={desk.lessons.filter((lesson) => upcoming.has(lesson.status))} tz={tz} /> },
          { value: "report", label: labels.awaitingReport, content: <LessonList rows={desk.lessons.filter((lesson) => lesson.status === "AWAITING_REPORT")} tz={tz} /> },
          { value: "past", label: labels.pastLessons, content: <LessonList rows={desk.lessons.filter((lesson) => past.has(lesson.status))} tz={tz} /> },
        ]}
      />
    </Screen>
  );
}

function LessonList({ rows, tz }: { rows: TeacherDesk["lessons"]; tz: string }) {
  if (rows.length === 0) return <EmptyState title={labels.emptyLessons} body={labels.emptyLessonsBody} />;
  return (
    <ul className="grid gap-3">
      {rows.map((lesson) => (
        <li key={lesson.id}>
          <Link href={`/teacher/lessons/${lesson.id}`} className="grid gap-1 rounded-[var(--radius)] border border-border bg-white p-4">
            <span className="flex items-center justify-between gap-3">
              <span className="font-semibold text-ink">{lesson.offerTitle}</span>
              <span className="tabular">{money(lesson.priceCents)}</span>
            </span>
            <span className="text-[14px] text-slate-text">{lesson.studentName} · {when(lesson.startsAt, tz)}</span>
            <StatusBadge tone={statusTone(lesson.status)}>{statusLabel(lesson.status)}</StatusBadge>
          </Link>
        </li>
      ))}
    </ul>
  );
}
