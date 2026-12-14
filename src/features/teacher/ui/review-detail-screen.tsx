/** Staff review of one teacher profile. */
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/features/teacher/ui/api";
import { money, statusLabel, statusTone } from "@/features/teacher/ui/format";
import { ErrorBlock, LoadingBlock, Screen } from "@/features/teacher/ui/screen";
import { labels } from "@/lib/messages";

type Detail = {
  profile: {
    id: string;
    status: string;
    headline: string | null;
    about: string | null;
    city: string | null;
    country: string | null;
    completeness: number;
    documents: { id: string; kind: string; status: string; rejectReason: string | null }[];
    user: { name: string; offers: { id: string; title: string; status: string; priceCents: number }[] };
  };
  attempts: { scorePct: number | null; passed: boolean | null }[];
};

export function ReviewDetailScreen({ teacherId }: { teacherId: string }) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [note, setNote] = useState("");
  const [item, setItem] = useState("profile");
  const [reason, setReason] = useState("");
  const [decisions, setDecisions] = useState<Record<string, { status: "ACCEPTED" | "REJECTED"; reason: string }>>({});

  async function load() {
    setError("");
    try {
      setDetail(await api<Detail>(`/api/admin/reviews/${teacherId}`));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : labels.tryAgain);
    }
  }

  useEffect(() => { void load(); }, [teacherId]);

  if (error && !detail) return <ErrorBlock message={error} onRetry={() => void load()} />;
  if (!detail) return <LoadingBlock />;

  const documents = detail.profile.documents.map((doc) => ({
    documentId: doc.id,
    status: decisions[doc.id]?.status ?? (doc.status === "ACCEPTED" || doc.status === "REJECTED" ? doc.status : "ACCEPTED"),
    reason: decisions[doc.id]?.reason || doc.rejectReason || undefined,
  }));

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

  async function openDoc(id: string) {
    const file = await api<{ url: string }>(`/api/teacher/documents/${id}/url`);
    window.open(file.url, "_blank", "noopener");
  }

  return (
    <Screen title={detail.profile.user.name}>
      <Link href="/admin/reviews" className="text-[14px] font-semibold text-brand-link">{labels.reviews}</Link>
      <StatusBadge tone={statusTone(detail.profile.status)}>{statusLabel(detail.profile.status)}</StatusBadge>
      {message ? <Banner>{message}</Banner> : null}
      <section className="rounded-[var(--radius)] border border-border bg-white p-5">
        <p className="font-semibold">{detail.profile.headline}</p>
        <p className="mt-2 whitespace-pre-wrap text-[15px]">{detail.profile.about}</p>
        <p className="mt-2 text-[14px] text-slate-text">{detail.profile.city} {detail.profile.country} · {detail.profile.completeness}%</p>
      </section>
      <section className="grid gap-2">
        <h2 className="dash-h2">{labels.documents}</h2>
        {detail.profile.documents.map((doc) => (
          <div key={doc.id} className="grid gap-2 rounded-[var(--radius)] border border-border bg-white p-4 md:grid-cols-[1fr_auto]">
            <div>
              <p className="font-semibold">{doc.kind}</p>
              <StatusBadge tone={statusTone(decisions[doc.id]?.status ?? doc.status)}>{statusLabel(decisions[doc.id]?.status ?? doc.status)}</StatusBadge>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="line" radius="auth" onClick={() => void openDoc(doc.id)}>{labels.openDocument}</Button>
              <Button type="button" variant="line" radius="auth" onClick={() => setDecisions({ ...decisions, [doc.id]: { status: "ACCEPTED", reason: "" } })}>{labels.approve}</Button>
              <Button type="button" variant="line" radius="auth" onClick={() => setDecisions({ ...decisions, [doc.id]: { status: "REJECTED", reason: decisions[doc.id]?.reason ?? "" } })}>{labels.reject}</Button>
            </div>
            {decisions[doc.id]?.status === "REJECTED" ? (
              <Input className="md:col-span-2" value={decisions[doc.id]?.reason ?? ""} onChange={(event) => setDecisions({ ...decisions, [doc.id]: { status: "REJECTED", reason: event.target.value } })} aria-label={labels.reason} />
            ) : null}
          </div>
        ))}
      </section>
      <section>
        <h2 className="dash-h2">{labels.testResult}</h2>
        <ul className="mt-2 grid gap-1">{detail.attempts.map((attempt, index) => <li key={index}>{attempt.passed ? labels.passed : labels.notPassed} {attempt.scorePct ?? 0}%</li>)}</ul>
      </section>
      <section>
        <h2 className="dash-h2">{labels.offers}</h2>
        <ul className="mt-2 grid gap-1">{detail.profile.user.offers.map((offer) => <li key={offer.id} className="flex justify-between"><span>{offer.title}</span><span className="tabular">{money(offer.priceCents)}</span></li>)}</ul>
      </section>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => void act(`/api/admin/reviews/${teacherId}/start`, {})}>{labels.startReview}</Button>
        <Button type="button" onClick={() => void act(`/api/admin/reviews/${teacherId}/approve`, { documents })}>{labels.approve}</Button>
      </div>
      <form className="grid gap-2 rounded-[var(--radius)] border border-border bg-white p-4" onSubmit={(event) => { event.preventDefault(); void act(`/api/admin/reviews/${teacherId}/request-changes`, { items: [{ item, note }], documents }); }}>
        <h2 className="dash-h2">{labels.requestChanges}</h2>
        <select className="field" value={item} onChange={(event) => setItem(event.target.value)} aria-label={labels.itemNote}>
          {["profile", "qualifications", "id", "video", "offer"].map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
        <Textarea value={note} onChange={(event) => setNote(event.target.value)} aria-label={labels.itemNote} />
        <Button type="submit">{labels.requestChanges}</Button>
      </form>
      <form className="grid gap-2" onSubmit={(event) => { event.preventDefault(); void act(`/api/admin/reviews/${teacherId}/suspend`, { reason }); }}>
        <Input value={reason} onChange={(event) => setReason(event.target.value)} aria-label={labels.reason} placeholder={labels.reason} />
        <div className="flex gap-2">
          <Button type="submit" variant="line">{labels.suspend}</Button>
          <Button type="button" variant="line" onClick={() => void act(`/api/admin/reviews/${teacherId}/reinstate`, {})}>{labels.reinstate}</Button>
        </div>
      </form>
    </Screen>
  );
}
