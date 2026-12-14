/** Offer list, editor, pause, and price history. */
"use client";

import { useState } from "react";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Drawer } from "@/components/ui/drawer";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { NumberStepper } from "@/components/ui/number-stepper";
import { RadioCard } from "@/components/ui/radio-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/features/teacher/ui/api";
import { money, statusLabel, statusTone } from "@/features/teacher/ui/format";
import { ErrorBlock, LoadingBlock, Screen } from "@/features/teacher/ui/screen";
import { useDesk } from "@/features/teacher/ui/use-desk";
import { labels } from "@/lib/messages";
import type { TeacherDesk } from "@/features/teacher/types";

type HistoryRow = { id: string; oldPriceCents: number | null; newPriceCents: number; createdAt: string };

const blank = { id: "", title: "", subjectId: "", levelId: "", format: "ONE_TO_ONE", mode: "ONLINE", price: 20, discount: 10, groupMax: 3, description: "", version: 1 };

export function OffersScreen() {
  const { desk, error, loading, reload } = useDesk();
  const [draft, setDraft] = useState(blank);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<HistoryRow[]>([]);

  if (loading && !desk) return <LoadingBlock />;
  if (!desk) return <ErrorBlock message={error || labels.tryAgain} onRetry={() => void reload()} />;

  function edit(offer: TeacherDesk["offers"][number]) {
    setDraft({
      id: offer.id,
      title: offer.title,
      subjectId: offer.subjectId,
      levelId: offer.levelId,
      format: offer.format,
      mode: offer.mode,
      price: offer.priceCents / 100,
      discount: offer.groupDiscountPct ?? 10,
      groupMax: offer.groupMax ?? 3,
      description: offer.description ?? "",
      version: offer.version,
    });
  }

  async function save() {
    setBusy(true);
    setMessage("");
    const body = {
      title: draft.title.trim(),
      subjectId: draft.subjectId || desk!.catalog.subjects[0]?.id,
      levelId: draft.levelId || desk!.catalog.levels[0]?.id,
      format: draft.format,
      mode: draft.mode,
      price: Number(draft.price).toFixed(2),
      groupDiscountPct: draft.format === "GROUP" ? draft.discount : null,
      groupMax: draft.format === "GROUP" ? draft.groupMax : null,
      description: draft.description.trim() || null,
    };
    try {
      if (draft.id) await api(`/api/teacher/offers/${draft.id}`, { method: "PATCH", json: { ...body, version: draft.version } });
      else await api("/api/teacher/offers", { method: "POST", json: body });
      setDraft(blank);
      setMessage(labels.saved);
      await reload();
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : labels.tryAgain);
    } finally {
      setBusy(false);
    }
  }

  async function move(id: string, action: "pause" | "resume" | "archive") {
    setMessage("");
    try {
      await api(`/api/teacher/offers/${id}/${action}`, { method: "POST", json: {} });
      await reload();
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : labels.tryAgain);
    }
  }

  async function openHistory(id: string) {
    const rows = await api<HistoryRow[]>(`/api/teacher/offers/${id}/price-history`);
    setHistory(rows);
  }

  return (
    <Screen title={labels.offers}>
      <p className="text-[14px] text-slate-text">{labels.offerLimitNote}</p>
      {message ? <Banner>{message}</Banner> : null}
      {desk.offers.filter((offer) => offer.status !== "ARCHIVED").length === 0 ? <EmptyState title={labels.emptyOffers} body={labels.emptyOffersBody} /> : null}
      <ul className="grid gap-3">
        {desk.offers.map((offer) => (
          <li key={offer.id} className="rounded-[var(--radius)] border border-border bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-ink">{offer.title}</p>
                <p className="text-[14px] text-slate-text">{statusLabel(offer.format)} · {statusLabel(offer.mode)}</p>
              </div>
              <p className="tabular text-right font-semibold">{money(offer.priceCents)}</p>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <StatusBadge tone={statusTone(offer.status)}>{statusLabel(offer.status)}</StatusBadge>
              <Button type="button" variant="line" radius="auth" onClick={() => edit(offer)}>{labels.editOffer}</Button>
              {offer.status === "LIVE" ? <Button type="button" variant="line" radius="auth" onClick={() => void move(offer.id, "pause")}>{labels.pause}</Button> : null}
              {offer.status === "PAUSED" ? <Button type="button" variant="line" radius="auth" onClick={() => void move(offer.id, "resume")}>{labels.resume}</Button> : null}
              {offer.status !== "ARCHIVED" ? (
                <ConfirmDialog trigger={<Button type="button" variant="line" radius="auth">{labels.archive}</Button>} title={labels.archive} body={labels.confirmAction} onConfirm={() => void move(offer.id, "archive")} />
              ) : null}
              <Drawer trigger={<Button type="button" variant="line" radius="auth" onClick={() => void openHistory(offer.id)}>{labels.priceHistory}</Button>} title={labels.priceHistory}>
                <ul className="grid gap-2">
                  {history.map((row) => (
                    <li key={row.id} className="flex justify-between text-[14px]">
                      <span>{row.oldPriceCents == null ? "—" : money(row.oldPriceCents)}</span>
                      <span className="tabular">{money(row.newPriceCents)}</span>
                    </li>
                  ))}
                </ul>
              </Drawer>
            </div>
          </li>
        ))}
      </ul>
      <form className="grid gap-3 rounded-[var(--radius)] border border-border bg-white p-5" onSubmit={(event) => { event.preventDefault(); void save(); }}>
        <h2 className="dash-h2">{draft.id ? labels.editOffer : labels.addOffer}</h2>
        <label className="grid gap-1 text-[13px] font-semibold">{labels.title}<Input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></label>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="grid gap-1 text-[13px] font-semibold">{labels.subjects}
            <select className="field" value={draft.subjectId} onChange={(event) => setDraft({ ...draft, subjectId: event.target.value })}>
              <option value="">{labels.subjects}</option>
              {desk.catalog.subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-[13px] font-semibold">{labels.levels}
            <select className="field" value={draft.levelId} onChange={(event) => setDraft({ ...draft, levelId: event.target.value })}>
              <option value="">{labels.levels}</option>
              {desk.catalog.levels.map((level) => <option key={level.id} value={level.id}>{level.name}</option>)}
            </select>
          </label>
        </div>
        <div className="grid gap-2 md:grid-cols-2">
          <RadioCard title={labels.oneToOne} selected={draft.format === "ONE_TO_ONE"} onClick={() => setDraft({ ...draft, format: "ONE_TO_ONE" })} />
          <RadioCard title={labels.group} selected={draft.format === "GROUP"} onClick={() => setDraft({ ...draft, format: "GROUP" })} />
        </div>
        <div className="grid gap-2 md:grid-cols-2">
          <RadioCard title={labels.online} selected={draft.mode === "ONLINE"} onClick={() => setDraft({ ...draft, mode: "ONLINE" })} />
          <RadioCard title={labels.onsite} selected={draft.mode === "ONSITE"} onClick={() => setDraft({ ...draft, mode: "ONSITE" })} />
        </div>
        <NumberStepper value={draft.price} min={5} max={200} label={labels.pricePerLesson} onValueChange={(price) => setDraft({ ...draft, price })} />
        {draft.format === "GROUP" ? (
          <div className="flex gap-6">
            <NumberStepper value={draft.discount} min={0} max={50} label={labels.groupDiscount} onValueChange={(discount) => setDraft({ ...draft, discount })} />
            <NumberStepper value={draft.groupMax} min={2} max={4} label={labels.groupSize} onValueChange={(groupMax) => setDraft({ ...draft, groupMax })} />
          </div>
        ) : null}
        <Textarea value={draft.description} maxLength={1500} onChange={(event) => setDraft({ ...draft, description: event.target.value })} aria-label={labels.description} />
        <Button type="submit" disabled={busy}>{labels.save}</Button>
      </form>
    </Screen>
  );
}
