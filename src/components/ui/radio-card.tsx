/** Single-choice card with the same selected treatment as account types. */
import { cn } from "@/lib/cn";

export function RadioCard({
  title,
  description,
  selected,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  title: string;
  description?: string;
  selected?: boolean;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      className={cn(
        "min-h-11 w-full rounded-[4px] border-2 px-4 py-3 text-left",
        selected ? "border-select-border bg-select-bg" : "border-ink/10 bg-white",
      )}
      {...props}
    >
      <span className="block text-[16px] font-bold text-ink">{title}</span>
      {description ? <span className="block text-[14px] text-slate-text">{description}</span> : null}
    </button>
  );
}
