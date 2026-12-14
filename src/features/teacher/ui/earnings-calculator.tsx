/** Live monthly estimate on the become-a-teacher page. */
"use client";

import { useState } from "react";
import { calcEarningsEstimate } from "@/features/teacher/pricing";
import { formatUSD } from "@/lib/money";

const rates = [15, 20, 25, 30];
const weeks = [5, 10, 15, 20];

export function EarningsCalculator() {
  const [rate, setRate] = useState(20);
  const [lessons, setLessons] = useState(10);
  const quote = calcEarningsEstimate({ rateCents: rate * 100, lessonsPerWeek: lessons });
  return (
    <section className="rounded-[var(--radius)] border border-border bg-white p-5">
      <p className="eyebrow">Earnings calculator</p>
      <h2 className="mt-1 text-[22px] font-bold text-ink">What could you earn each month?</h2>
      <p className="mt-4 text-[13px] font-semibold">Price per 50-minute lesson</p>
      <div className="mt-2 grid grid-cols-4 gap-2" role="radiogroup" aria-label="Price per lesson">
        {rates.map((value) => (
          <button key={value} type="button" role="radio" aria-checked={rate === value} className={rate === value ? "min-h-11 rounded-[4px] border-2 border-select-border bg-select-bg font-semibold" : "min-h-11 rounded-[4px] border border-border bg-white font-semibold"} onClick={() => setRate(value)}>
            ${value}
          </button>
        ))}
      </div>
      <p className="mt-4 text-[13px] font-semibold">Lessons per week</p>
      <div className="mt-2 grid grid-cols-4 gap-2" role="radiogroup" aria-label="Lessons per week">
        {weeks.map((value) => (
          <button key={value} type="button" role="radio" aria-checked={lessons === value} className={lessons === value ? "min-h-11 rounded-[4px] border-2 border-select-border bg-select-bg font-semibold" : "min-h-11 rounded-[4px] border border-border bg-white font-semibold"} onClick={() => setLessons(value)}>
            {value}
          </button>
        ))}
      </div>
      <dl className="mt-4 grid gap-2 rounded-[4px] bg-section p-4 text-[15px]">
        <div className="flex justify-between"><dt>Students pay (4 weeks)</dt><dd className="tabular font-semibold">{formatUSD(quote.grossCents)}</dd></div>
        <div className="flex justify-between text-slate-text"><dt>Teachly commission (30%)</dt><dd className="tabular">− {formatUSD(quote.feeCents)}</dd></div>
        <div className="mt-1 flex items-end justify-between border-t border-border pt-3"><dt className="font-semibold">You earn (70%)</dt><dd className="tabular text-[28px] font-bold text-secondary">{formatUSD(quote.netCents)}</dd></div>
      </dl>
      <p className="mt-3 text-[12px] text-slate-subtle">An estimate in USD. Free 25-minute demos are not paid.</p>
    </section>
  );
}
