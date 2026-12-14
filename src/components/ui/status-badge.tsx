/** Pill status with an icon and a word, never colour alone. */
import { Circle } from "lucide-react";
import { cn } from "@/lib/cn";

export function StatusBadge({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "good" | "bad" }) {
  return (
    <span className={cn("inline-flex min-h-7 items-center gap-1 rounded-full border px-2 py-1 text-[12px] font-semibold", tone === "good" && "border-secondary text-secondary", tone === "bad" && "border-destructive text-destructive", tone === "neutral" && "border-border text-muted-foreground")} style={{ borderColor: "var(--badge-outline)" }}>
      <Circle className="size-2 fill-current" aria-hidden />
      {children}
    </span>
  );
}
