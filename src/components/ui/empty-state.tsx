/** Empty collection, with an icon and a next step. */
import { Inbox } from "lucide-react";

export function EmptyState({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-[var(--radius)] border border-border bg-white px-6 py-10 text-center">
      <Inbox className="mx-auto size-8 text-muted-foreground" aria-hidden />
      <h2 className="mt-3 text-[18px] font-semibold text-ink">{title}</h2>
      <p className="mx-auto mt-1 max-w-sm text-[15px] text-foreground/70">{body}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
