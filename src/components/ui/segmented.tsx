/** Two or more exclusive choices. */
import { cn } from "@/lib/cn";

export function Segmented({
  options,
  value,
  onValueChange,
}: {
  options: { value: string; label: string }[];
  value: string;
  onValueChange: (value: string) => void;
}) {
  return (
    <div role="radiogroup" className="inline-flex max-w-full flex-wrap gap-1 rounded-[4px] border border-border bg-white p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          className={cn("min-h-11 rounded-[4px] px-3 text-[14px] font-semibold", option.value === value ? "bg-ink text-cream" : "text-ink")}
          onClick={() => onValueChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
