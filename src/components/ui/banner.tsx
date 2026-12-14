/** Status banner with an icon and text. */
import { Info } from "lucide-react";
import { cn } from "@/lib/cn";

export function Banner({ children, tone = "info" }: { children: React.ReactNode; tone?: "info" | "danger" }) {
  return (
    <div className={cn("flex items-start gap-3 rounded-[var(--radius)] border px-4 py-3 text-[14px]", tone === "danger" ? "border-destructive bg-white text-destructive" : "border-border bg-accent text-accent-foreground")} role="status">
      <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p>{children}</p>
    </div>
  );
}
