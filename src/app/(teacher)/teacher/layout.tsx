/** Signed-in teacher area, without the student or admin sidebar. */
import { TeacherGate } from "@/features/teacher/ui/shells";

export default function TeacherAreaLayout({ children }: { children: React.ReactNode }) {
  return <TeacherGate>{children}</TeacherGate>;
}
