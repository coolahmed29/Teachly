/** Side panel using the drawer primitive. */
import { Drawer as VaulDrawer } from "vaul";
import { labels } from "@/lib/messages";

export function Drawer({
  trigger,
  title,
  children,
}: {
  trigger: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <VaulDrawer.Root>
      <VaulDrawer.Trigger asChild>{trigger}</VaulDrawer.Trigger>
      <VaulDrawer.Portal>
        <VaulDrawer.Overlay className="fixed inset-0 bg-ink/40" />
        <VaulDrawer.Content className="fixed inset-x-0 bottom-0 rounded-t-[var(--radius)] border border-border bg-white p-6">
          <VaulDrawer.Title className="text-[20px] font-bold text-ink">{title}</VaulDrawer.Title>
          <div className="mt-4">{children}</div>
          <VaulDrawer.Close className="btn btn-line btn-auth mt-4">{labels.close}</VaulDrawer.Close>
        </VaulDrawer.Content>
      </VaulDrawer.Portal>
    </VaulDrawer.Root>
  );
}
