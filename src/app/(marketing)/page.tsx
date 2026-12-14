/** Teachly marketing home. */
import Link from "next/link";
import { MarketingLayout } from "@/components/layout/marketing-layout";
import { labels } from "@/lib/messages";

const topics = ["English", "IELTS", "Arabic", "Mathematics", "Physics", "History"];

export default function HomePage() {
  return (
    <MarketingLayout current="/">
      <section className="bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h1 className="max-w-3xl text-[40px] font-bold tracking-[-0.03em] text-ink md:text-[57.6px] md:leading-[1.05]">
            {labels.heroTitle}
          </h1>
          <p className="mt-4 max-w-xl text-[16px] text-ink/70">{labels.heroBody}</p>
          <Link href="/sign-up?type=TEACHER" className="btn mt-8 h-16 border-2 border-ink bg-mint px-6 text-[18px] font-medium text-ink">
            {labels.createTeacherProfile}
          </Link>
        </div>
      </section>
      <section id="topics" className="bg-section">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-brand">{labels.popularTopics}</p>
          <h2 className="display mt-3 text-[40px] md:text-[48px]">Find a <em>subject.</em></h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {topics.map((topic) => (
              <li key={topic} className="rounded-[16px] border border-border bg-white p-6">
                <span className="flex size-9 items-center justify-center rounded-[4px] bg-accent text-[14px] font-bold text-accent-foreground">{topic.slice(0, 1)}</span>
                <h3 className="mt-3 text-[18px] font-semibold">{topic}</h3>
                <p className="mt-1 text-[15px] text-ink/70">{labels.topicsBody}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </MarketingLayout>
  );
}
