/** Modal dialog built on Radix. */
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { labels } from "@/lib/messages";

export function Dialog({
  trigger,
  title,
  children,
}: {
  trigger: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <DialogPrimitive.Root>
      <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 bg-ink/40" />
        <DialogPrimitive.Content className="fixed left-1/2 top-1/2 w-[min(100%-2rem,32rem)] -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius)] border border-border bg-white p-6">
          <DialogPrimitive.Title className="text-[20px] font-bold text-ink">{title}</DialogPrimitive.Title>
          <div className="mt-4">{children}</div>
          <DialogPrimitive.Close className="btn btn-line btn-auth absolute right-4 top-4 size-11" aria-label={labels.close}>
            <X className="size-4" aria-hidden />
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
