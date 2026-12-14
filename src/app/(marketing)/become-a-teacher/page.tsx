/** Become a teacher marketing page. */
import Link from "next/link";
import { MarketingLayout } from "@/components/layout/marketing-layout";
import { labels } from "@/lib/messages";

const steps = [
  { title: labels.step1, caption: labels.step1Caption },
  { title: labels.step2, caption: labels.step2Caption },
  { title: labels.step3, caption: labels.step3Caption },
];
const how = [
  { n: "01", title: labels.how1, body: labels.how1Body },
  { n: "02", title: labels.how2, body: labels.how2Body },
  { n: "03", title: labels.how3, body: labels.how3Body },
  { n: "04", title: labels.how4, body: labels.how4Body },
];
const faqs = [
  { q: labels.faq1, a: labels.faq1Body },
  { q: labels.faq2, a: labels.faq2Body },
  { q: labels.faq3, a: labels.faq3Body },
];

export default function BecomeATeacherPage() {
  return (
    <MarketingLayout current="/become-a-teacher">
      <section className="bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h1 className="max-w-3xl text-[40px] font-bold tracking-[-0.03em] text-ink md:text-[57.6px] md:leading-[1.05]">
            {labels.heroTitle}
          </h1>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className={index === 0 ? "rounded-[16px] bg-ink p-5 text-cream" : "rounded-[16px] bg-muted p-5"}>
                <p className="text-[22px] font-bold">{step.title}</p>
                <p className="mt-1 text-[14px] opacity-80">{step.caption}</p>
              </li>
            ))}
          </ol>
          <Link href="/sign-up?type=TEACHER" className="btn mt-8 h-16 border-2 border-ink bg-mint px-6 text-[18px] font-medium text-ink">
            {labels.createTeacherProfile}
          </Link>
        </div>
      </section>
      <section id="how" className="bg-section">
        <div className="mx-auto max-w-6xl px-4 py-16 text-center">
          <p className="eyebrow">{labels.howItWorks}</p>
          <h2 className="display mt-3 text-[40px] md:text-[48px]">{labels.sectionHow}</h2>
          <ol className="mt-8 grid gap-4 text-left md:grid-cols-4">
            {how.map((item) => (
              <li key={item.n} className="rounded-[16px] border border-border bg-white p-6">
                <span className="inline-flex size-11 items-center justify-center rounded-full border-2 border-brand bg-accent text-[13px] font-semibold">{item.n}</span>
                <h3 className="mt-3 text-[18px] font-semibold">{item.title}</h3>
                <p className="mt-1 text-[15px] text-ink/70">{item.body}</p>
              </li>
            ))}
          </ol>
          <Link href="/sign-up?type=TEACHER" className="btn mt-8 h-14 bg-brand px-6 text-[16px] text-white">
            {labels.getStarted}
          </Link>
        </div>
      </section>
      <section id="faq" className="bg-section">
        <div className="mx-auto max-w-3xl px-4 py-16">
          <h2 className="display text-[40px]">{labels.faqTitle}</h2>
          <div className="mt-6 grid gap-3">
            {faqs.map((item) => (
              <details key={item.q} className="rounded-[4px] border border-border bg-white px-4 py-3">
                <summary className="flex min-h-11 cursor-pointer items-center justify-between font-semibold">
                  {item.q}
                  <span className="text-brand" aria-hidden>+</span>
                </summary>
                <p className="pb-2 text-[15px] text-ink/75">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}
