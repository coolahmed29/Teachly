/** Weekly hour grid and time off. */
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { TimezoneSelect } from "@/components/ui/timezone-select";
import { api } from "@/features/teacher/ui/api";
import { when } from "@/features/teacher/ui/format";
import { ErrorBlock, LoadingBlock } from "@/features/teacher/ui/screen";
import { useDesk } from "@/features/teacher/ui/use-desk";
import { labels } from "@/lib/messages";

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const hours = Array.from({ length: 12 }, (_, index) => (index + 9) * 60);

function key(day: number, minute: number) {
  return `${day}-${minute}`;
}

function fromRules(rules: { weekday: number; startMin: number; endMin: number }[]) {
  const selected = new Set<string>();
  for (const rule of rules) {
    for (let minute = rule.startMin; minute < rule.endMin; minute += 60) selected.add(key(rule.weekday, minute));
  }
  return selected;
}

function toRules(selected: Set<string>) {
  const byDay = new Map<number, number[]>();
  for (const item of selected) {
    const [day, minute] = item.split("-").map(Number) as [number, number];
    byDay.set(day, [...(byDay.get(day) ?? []), minute]);
  }
  const rules: { weekday: number; startMin: number; endMin: number }[] = [];
  for (const [weekday, minutes] of byDay) {
    const sorted = [...minutes].sort((left, right) => left - right);
    let start = sorted[0]!;
    let previous = sorted[0]!;
    for (const minute of sorted.slice(1)) {
      if (minute === previous + 60) {
        previous = minute;
        continue;
      }
      rules.push({ weekday, startMin: start, endMin: previous + 60 });
      start = minute;
      previous = minute;
    }
    rules.push({ weekday, startMin: start, endMin: previous + 60 });
  }
  return rules;
}

function cellOf(iso: string, timeZone: string) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short", hour: "2-digit", hourCycle: "h23" }).formatToParts(new Date(iso)).map((part) => [part.type, part.value]));
  const weekday = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(parts.weekday ?? "");
  return { weekday, startMin: Number(parts.hour) * 60 };
}

export function AvailabilityScreen() {
  const router = useRouter();
  const { desk, error, loading, reload } = useDesk();
  const [selected, setSelected] = useState<Set<string> | null>(null);
  const [message, setMessage] = useState("");
  const [kept, setKept] = useState<number | null>(null);
  const [focus, setFocus] = useState(key(0, 9 * 60));
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [reason, setReason] = useState("");
  const [zone, setZone] = useState<string | null>(null);

  if (loading && !desk) return <LoadingBlock />;
  if (!desk) return <ErrorBlock message={error || labels.tryAgain} onRetry={() => void reload()} />;

  const hoursOn = selected ?? fromRules(desk.availability.rules);
  const zoneValue = zone ?? desk.availability.timezone;

  const locked = new Map<string, string>();
  for (const slot of desk.availability.slots) {
    if (slot.state !== "BOOKED" && slot.state !== "DEMO") continue;
    const cell = cellOf(slot.start, desk.availability.timezone);
    if (cell.weekday >= 0) locked.set(key(cell.weekday, cell.startMin), slot.state);
  }

  function toggle(cell: string) {
    if (locked.has(cell)) return;
    const next = new Set(hoursOn);
    if (next.has(cell)) next.delete(cell);
    else next.add(cell);
    setSelected(next);
  }

  async function save(next = hoursOn) {
    setMessage("");
    try {
      if (zoneValue !== desk!.profile.timezone) {
        await api("/api/teacher/profile", { method: "PATCH", json: { version: desk!.profile.version, timezone: zoneValue } });
      }
      const result = await api<{ kept: number }>("/api/teacher/availability", { method: "PUT", json: { rules: toRules(next) } });
      setKept(result.kept);
      setMessage(labels.saved);
      await reload();
      return true;
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : labels.tryAgain);
      return false;
    }
  }

  async function addOff() {
    setMessage("");
    try {
      await api("/api/teacher/time-off", { method: "POST", json: { startsAt: new Date(startsAt).toISOString(), endsAt: new Date(endsAt).toISOString(), reason: reason || null } });
      setStartsAt("");
      setEndsAt("");
      setReason("");
      await reload();
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : labels.tryAgain);
    }
  }

  async function removeOff(id: string) {
    await api(`/api/teacher/time-off/${id}`, { method: "DELETE" });
    await reload();
  }

  function onKey(event: React.KeyboardEvent<HTMLButtonElement>, day: number, minute: number) {
    const move: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 60], ArrowUp: [0, -60] };
    const delta = move[event.key];
    if (!delta) return;
    event.preventDefault();
    const nextDay = Math.min(6, Math.max(0, day + delta[0]));
    const nextMinute = Math.min(20 * 60, Math.max(9 * 60, minute + delta[1]));
    setFocus(key(nextDay, nextMinute));
    document.getElementById(`hour-${key(nextDay, nextMinute)}`)?.focus();
  }

  function clock(minute: number) {
    const hour = minute / 60;
    const suffix = hour < 12 ? "am" : "pm";
    const shown = hour % 12 === 0 ? 12 : hour % 12;
    return `${shown}${suffix}`;
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1fr_280px]">
      <div className="grid gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[32px] font-bold tracking-[-0.03em] text-ink">{labels.whenCanYouTeach}</h1>
            <p className="mt-1 text-[14px] text-slate-text">{labels.bookingRules}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="line" radius="auth" onClick={() => setSelected(new Set())}>{labels.clearWeek}</Button>
            <Button type="button" variant="line" radius="auth" onClick={() => {
              const evenings = new Set<string>();
              for (let day = 0; day < 5; day += 1) for (const minute of [17, 18, 19].map((hour) => hour * 60)) evenings.add(key(day, minute));
              setSelected(evenings);
            }}>{labels.weekdayEvenings}</Button>
          </div>
        </div>
        {message ? <Banner>{message}</Banner> : null}
        {kept ? <Banner>{labels.keptLessons} ({kept})</Banner> : null}
      <div className="overflow-x-auto">
        <div className="grid min-w-[720px] grid-cols-[72px_repeat(7,1fr)] gap-1" role="grid" aria-label={labels.availability}>
          <div />
          {days.map((day) => <div key={day} className="text-center text-[12px] font-semibold" role="columnheader">{day}</div>)}
          {hours.map((minute) => (
            <div key={minute} className="contents">
              <div className="tabular py-2 text-[12px] text-slate-text" role="rowheader">{clock(minute)}</div>
              {days.map((_, day) => {
                const cell = key(day, minute);
                const block = locked.get(cell);
                const on = hoursOn.has(cell);
                return (
                  <button
                    key={cell}
                    id={`hour-${cell}`}
                    type="button"
                    role="gridcell"
                    aria-selected={on}
                    aria-disabled={Boolean(block)}
                    disabled={Boolean(block)}
                    tabIndex={focus === cell ? 0 : -1}
                    className={block ? "min-h-11 rounded-[4px] bg-mint text-[11px] font-semibold text-ink" : on ? "min-h-11 rounded-[4px] bg-ink text-cream" : "min-h-11 rounded-[4px] border border-border bg-white"}
                    onClick={() => toggle(cell)}
                    onKeyDown={(event) => onKey(event, day, minute)}
                  >
                    {block ? labels.booked : ""}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <ul className="flex flex-wrap gap-4 text-[13px] font-semibold">
        <li className="flex items-center gap-2"><span className="size-4 rounded-[4px] bg-ink" aria-hidden />{labels.freeHour}</li>
        <li className="flex items-center gap-2"><span className="size-4 rounded-[4px] bg-mint" aria-hidden />{labels.bookedLabel}</li>
        <li className="flex items-center gap-2"><span className="size-4 rounded-[4px] border border-border bg-white" aria-hidden />{labels.offLabel}</li>
      </ul>
      </div>
      <aside className="grid gap-4">
        <div className="rounded-[16px] bg-ink p-5 text-cream">
          <p className="eyebrow">{labels.hoursThisWeek}</p>
          <p className="tabular mt-2 text-[36px] font-bold">{hoursOn.size}</p>
        </div>
        <label className="grid gap-1 text-[13px] font-semibold">{labels.timezone}<TimezoneSelect value={zoneValue} onChange={(event) => setZone(event.target.value)} /></label>
        <p className="text-[14px] text-slate-text">{labels.bookingRules}</p>
        <Button type="button" variant="ink" onClick={() => { void save().then((ok) => { if (ok) router.push("/teacher"); }); }}>{labels.saveHoursDash}</Button>
        <Drawer trigger={<Button type="button" variant="line">{labels.timeOff}</Button>} title={labels.timeOff}>
        <form className="grid gap-3" onSubmit={(event) => { event.preventDefault(); void addOff(); }}>
          <label className="grid gap-1 text-[13px] font-semibold">{labels.today}<Input type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} required /></label>
          <label className="grid gap-1 text-[13px] font-semibold">{labels.dueDate}<Input type="datetime-local" value={endsAt} onChange={(event) => setEndsAt(event.target.value)} required /></label>
          <label className="grid gap-1 text-[13px] font-semibold">{labels.reason}<Input value={reason} onChange={(event) => setReason(event.target.value)} /></label>
          <Button type="submit">{labels.save}</Button>
        </form>
        <ul className="mt-4 grid gap-2">
          {desk.availability.timeOff.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-2 text-[14px]">
              <span>{when(item.startsAt, desk.availability.timezone)} – {when(item.endsAt, desk.availability.timezone)}</span>
              <Button type="button" variant="line" radius="auth" onClick={() => void removeOff(item.id)}>{labels.cancel}</Button>
            </li>
          ))}
        </ul>
      </Drawer>
      </aside>
    </div>
  );
}
