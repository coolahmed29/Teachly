/** Horizontal progress in the secondary green. */
export function ProgressBar({ value, label }: { value: number; label: string }) {
  const width = Math.max(0, Math.min(100, value));
  return (
    <div>
      <div className="mb-1 flex justify-between text-[13px] font-semibold text-ink">
        <span>{label}</span>
        <span className="tabular">{width}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={width} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
        <div className="h-full bg-secondary" style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}
