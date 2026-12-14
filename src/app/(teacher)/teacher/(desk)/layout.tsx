/** Dashboard, lessons, hours, offers, and earnings share the top navigation. */
import { DeskNav } from "@/features/teacher/ui/shells";

export default function DeskLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <DeskNav />
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </>
  );
}
