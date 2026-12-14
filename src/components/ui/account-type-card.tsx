/** Account type choice used on auth screens. */
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

export function AccountTypeCard({
  title,
  description,
  selected,
  icon,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  title: string;
  description: string;
  selected?: boolean;
  icon: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "flex h-[70px] w-full items-center gap-3 rounded-[4px] border-2 px-3 text-left",
        selected ? "border-select-border bg-select-bg" : "border-ink/10 bg-white",
      )}
      {...props}
    >
      <span className={cn("flex size-11 items-center justify-center rounded-[4px]", selected ? "bg-select-border text-white" : "bg-muted text-slate-text")}>
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] font-bold text-ink">{title}</span>
        <span className="block text-[14px] text-slate-text">{description}</span>
      </span>
      <span className={cn("flex size-5 items-center justify-center rounded-full border-2", selected ? "border-select-border bg-select-border text-white" : "border-ink/20")}>
        {selected ? <Check className="size-3" aria-hidden /> : null}
      </span>
    </button>
  );
}
