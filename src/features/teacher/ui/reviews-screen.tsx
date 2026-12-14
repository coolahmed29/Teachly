/** Review queue for submitted teacher profiles. */
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EmptyState } from "@/components/ui/empty-state";
import { Segmented } from "@/components/ui/segmented";
import { StatusBadge } from "@/components/ui/status-badge";
import { api } from "@/features/teacher/ui/api";
import { statusLabel, statusTone } from "@/features/teacher/ui/format";
import { ErrorBlock, LoadingBlock, Screen } from "@/features/teacher/ui/screen";
import { labels } from "@/lib/messages";

type Row = { id: string; slug: string; status: string; submittedAt: string | null; user: { name: string } };

export function ReviewsScreen() {
  const [status, setStatus] = useState("SUBMITTED");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api<Row[]>(`/api/admin/reviews?status=${status}`)
      .then((next) => { if (active) setRows(next); })
      .catch((caught: unknown) => { if (active) setError(caught instanceof Error ? caught.message : labels.tryAgain); });
    return () => { active = false; };
  }, [status]);

  return (
    <Screen title={labels.reviews}>
      <Segmented
        value={status}
        onValueChange={setStatus}
        options={[
          { value: "SUBMITTED", label: labels.statusSubmitted },
          { value: "IN_REVIEW", label: labels.statusInReview },
          { value: "CHANGES_REQUESTED", label: labels.statusChanges },
        ]}
      />
      {error ? <ErrorBlock message={error} onRetry={() => setStatus(status)} /> : null}
      {rows === null && !error ? <LoadingBlock /> : null}
      {rows && rows.length === 0 ? <EmptyState title={labels.emptyReviews} body={labels.emptyReviewsBody} /> : null}
      <ul className="grid gap-2">
        {rows?.map((row) => (
          <li key={row.id}>
            <Link href={`/admin/reviews/${row.id}`} className="flex min-h-11 items-center justify-between gap-3 rounded-[var(--radius)] border border-border bg-white px-4 py-3">
              <span>
                <span className="block font-semibold">{row.user.name}</span>
                <span className="text-[13px] text-slate-text">{labels.waitingTime}: {row.submittedAt ? new Date(row.submittedAt).toLocaleString() : "—"}</span>
              </span>
              <StatusBadge tone={statusTone(row.status)}>{statusLabel(row.status)}</StatusBadge>
            </Link>
          </li>
        ))}
      </ul>
    </Screen>
  );
}
