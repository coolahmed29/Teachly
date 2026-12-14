/** Lesson report. */
import { LessonScreen } from "@/features/teacher/ui/lesson-screen";

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <LessonScreen id={id} />;
}
