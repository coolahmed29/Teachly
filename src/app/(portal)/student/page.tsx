/** Student desk. */
import { EmptyState } from "@/components/ui/empty-state";
import { StatCard } from "@/components/ui/stat-card";
import { labels } from "@/lib/messages";

export default function StudentPage() {
  return (
    <div>
      <p className="eyebrow">{labels.student}</p>
      <h1 className="dash-title">{labels.welcomeStudent}</h1>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <StatCard label={labels.statLessons} value="0" />
        <StatCard label={labels.upcoming} value="0" hint={labels.noUpcoming} />
        <StatCard label={labels.statTutors} value="0" />
      </div>
      <div className="mt-6">
        <EmptyState title={labels.emptyTitle} body={labels.noUpcoming} />
      </div>
    </div>
  );
}
