/** Admin payout queue: reveal, pay, and reject. */
"use client";

import { useEffect, useState } from "react";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { StatusBadge } from "@/components/ui/status-badge";
import { api } from "@/features/teacher/ui/api";
import { money, statusLabel, statusTone } from "@/features/teacher/ui/format";
import { ErrorBlock, LoadingBlock, Screen } from "@/features/teacher/ui/screen";
import { labels } from "@/lib/messages";

type Row = { id: string; payoutNo: string; teacherId: string; amountCents: number; status: string; requestedAt: string };

export function PayoutsScreen() {
  const [status, setStatus] = useState("REQUESTED");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [reference, setReference] = useState<Record<string, string>>({});
  const [reason, setReason] = useState<Record<string, string>>({});
  const [revealed, setRevealed] = useState<Record<string, string>>({});

  async function load(next = status) {
    setError("");
    try {
      setRows(await api<Row[]>(`/api/admin/payouts?status=${next}`));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : labels.tryAgain);
    }
  }

  useEffect(() => { void load(status); }, [status]);

  async function act(path: string, body: unknown) {
    setMessage("");
    try {
      await api(path, { method: "POST", json: body });
      setMessage(labels.saved);
      await load();
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : labels.tryAgain);
    }
  }

  return (
    <Screen title={labels.payouts}>
      <Segmented
        value={status}
        onValueChange={setStatus}
        options={[
          { value: "REQUESTED", label: labels.requested },
          { value: "PAID", label: labels.paid },
          { value: "REJECTED", label: labels.statusRejected },
        ]}
      />
      {message ? <Banner>{message}</Banner> : null}
      {error ? <ErrorBlock message={error} onRetry={() => void load()} /> : null}
      {rows === null && !error ? <LoadingBlock /> : null}
      {rows && rows.length === 0 ? <EmptyState title={labels.emptyPayouts} body={labels.emptyPayoutsBody} /> : null}
      <ul className="grid gap-3">
        {rows?.map((row) => (
          <li key={row.id} className="grid gap-2 rounded-[var(--radius)] border border-border bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">{row.payoutNo}</span>
              <span className="tabular">{money(row.amountCents)}</span>
              <StatusBadge tone={statusTone(row.status)}>{statusLabel(row.status)}</StatusBadge>
            </div>
            {revealed[row.id] ? <p className="text-[14px]">{labels.accountNumber}: {revealed[row.id]}</p> : null}
            {row.status === "REQUESTED" ? (
              <div className="grid gap-2 md:grid-cols-2">
                <Input value={reference[row.id] ?? ""} onChange={(event) => setReference({ ...reference, [row.id]: event.target.value })} aria-label={labels.reference} placeholder={labels.reference} />
                <Input value={reason[row.id] ?? ""} onChange={(event) => setReason({ ...reason, [row.id]: event.target.value })} aria-label={labels.reason} placeholder={labels.reason} />
                <Button type="button" variant="line" onClick={() => void api<{ account: string }>(`/api/admin/payouts/${row.id}/reveal-account`, { method: "POST", json: {} }).then((result) => setRevealed({ ...revealed, [row.id]: result.account }))}>{labels.revealAccount}</Button>
                <Button type="button" onClick={() => void act(`/api/admin/payouts/${row.id}/paid`, { reference: reference[row.id] ?? "" })}>{labels.markPaid}</Button>
                <Button type="button" variant="line" onClick={() => void act(`/api/admin/payouts/${row.id}/reject`, { reason: reason[row.id] ?? "" })}>{labels.reject}</Button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </Screen>
  );
}
