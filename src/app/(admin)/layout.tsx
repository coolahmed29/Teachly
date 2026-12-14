/** Admin shell uses the same portal frame. */
import { PortalLayout } from "@/components/layout/portal-layout";

export default function AdminGroupLayout({ children }: { children: React.ReactNode }) {
  return <PortalLayout>{children}</PortalLayout>;
}
