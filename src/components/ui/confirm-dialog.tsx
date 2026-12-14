/** Confirm or cancel a destructive or irreversible action. */
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Button } from "@/components/ui/button";
import { labels } from "@/lib/messages";

export function ConfirmDialog({
  trigger,
  title,
  body,
  onConfirm,
}: {
  trigger: React.ReactNode;
  title: string;
  body: string;
  onConfirm: () => void;
}) {
  return (
    <DialogPrimitive.Root>
      <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 bg-ink/40" />
        <DialogPrimitive.Content className="fixed left-1/2 top-1/2 w-[min(100%-2rem,28rem)] -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius)] border border-border bg-white p-6">
          <DialogPrimitive.Title className="text-[20px] font-bold text-ink">{title}</DialogPrimitive.Title>
          <DialogPrimitive.Description className="mt-2 text-[15px] text-slate-text">{body}</DialogPrimitive.Description>
          <div className="mt-6 flex justify-end gap-2">
            <DialogPrimitive.Close asChild>
              <Button variant="line" radius="auth">{labels.cancel}</Button>
            </DialogPrimitive.Close>
            <DialogPrimitive.Close asChild>
              <Button radius="auth" onClick={onConfirm}>{labels.confirmAction}</Button>
            </DialogPrimitive.Close>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
