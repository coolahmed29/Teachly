/** Compact pressed toggle using the account-card colours. */
import { cn } from "@/lib/cn";

export function ChipToggle({ pressed, className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { pressed?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={cn(
        "min-h-11 rounded-[4px] border-2 px-3 text-[14px] font-semibold",
        pressed ? "border-select-border bg-select-bg text-ink" : "border-ink/10 bg-white text-slate-text",
        className,
      )}
      {...props}
    />
  );
}
