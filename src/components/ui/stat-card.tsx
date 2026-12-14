/** Single metric on a white card. */
export function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <article className="rounded-[var(--radius)] border border-border bg-white p-6">
      <p className="eyebrow">{label}</p>
      <p className="tabular mt-2 text-[28px] font-bold tracking-[-0.03em] text-ink">{value}</p>
      {hint ? <p className="mt-1 text-[14px] text-foreground/70">{hint}</p> : null}
    </article>
  );
}
