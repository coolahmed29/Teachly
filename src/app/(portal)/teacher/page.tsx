/** Teacher desk. */
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressBar } from "@/components/ui/progress-bar";
import { StatCard } from "@/components/ui/stat-card";
import { labels } from "@/lib/messages";

export default function TeacherPage() {
  return (
    <div>
      <p className="eyebrow">{labels.teacher}</p>
      <h1 className="dash-title">{labels.welcomeTeacher}</h1>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <StatCard label={labels.statLessons} value="0" />
        <StatCard label={labels.statStudents} value="0" />
        <StatCard label={labels.upcoming} value="0" />
      </div>
      <div className="mt-6 max-w-md">
        <ProgressBar value={0} label={labels.onboarding} />
      </div>
      <div className="mt-6">
        <EmptyState title={labels.emptyTitle} body={labels.emptyBody} />
      </div>
    </div>
  );
}
