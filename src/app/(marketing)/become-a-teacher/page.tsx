/** Become-a-teacher page from the teacher-flow designs. */
import Link from "next/link";
import { EarningsCalculator } from "@/features/teacher/ui/earnings-calculator";
import { MarketingLayout } from "@/components/layout/marketing-layout";
import { labels } from "@/lib/messages";

const path = [
  { n: "1", title: labels.signUpStep, body: labels.step1Caption },
  { n: "2", title: labels.getApproved, body: labels.how2Body },
  { n: "3", title: labels.startEarning, body: labels.step3Caption },
];

const paid = [
  { title: labels.youKeep, body: labels.paid3Body },
  { title: labels.youSetPrice, body: labels.paid1Body },
  { title: labels.payInAdvance, body: "Students choose 3, 5, or 10 lessons and pay before the first one." },
  { title: labels.freeDemo, body: "A 25-minute intro is free. Paid lessons are 50 minutes." },
  { title: labels.lessonsExpire, body: "A package stays open for 30 days after the student pays." },
  { title: labels.payoutToBank, body: labels.paid4Body },
];

const simple = [
  { n: "01", title: labels.teachStep1, body: labels.how1Body },
  { n: "02", title: labels.teachStep2, body: labels.need3Body },
  { n: "03", title: labels.teachStep3, body: labels.need1Body },
  { n: "04", title: labels.teachStep4, body: labels.need4Body },
];

const needs = [
  { title: "Profile at 100%", body: labels.step1Caption },
  { title: labels.need1, body: labels.need1Body },
  { title: labels.need2, body: labels.need2Body },
  { title: labels.subjectTest, body: "A short test for subjects that require one." },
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
        <div className="mx-auto grid max-w-6xl items-start gap-10 px-4 py-14 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <h1 className="display max-w-xl text-[40px] text-ink md:text-[56px]">
              Teach what you <em>know.</em>
            </h1>
            <p className="mt-3 text-[20px] text-slate-text">Get paid in US dollars.</p>
            <ol className="mt-8 grid gap-3 sm:grid-cols-3">
              {path.map((step, index) => (
                <li key={step.n} className={index === 0 ? "rounded-[16px] bg-ink p-4 text-cream" : "rounded-[16px] bg-section p-4"}>
                  <p className="text-[13px] font-semibold opacity-70">{step.n}</p>
                  <p className="mt-1 text-[18px] font-bold">{step.title}</p>
                  <p className="mt-1 text-[14px] opacity-80">{step.body}</p>
                </li>
              ))}
            </ol>
            <Link href="/sign-up?type=TEACHER" className="btn mt-8 inline-flex h-14 items-center border-2 border-ink bg-mint px-6 text-[16px] font-medium text-ink">
              {labels.createTeacherProfile}
            </Link>
          </div>
          <EarningsCalculator />
        </div>
      </section>
      <section className="bg-section">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <p className="eyebrow">{labels.howYouGetPaid}</p>
          <h2 className="display mt-2 text-[36px] md:text-[44px]">{labels.clearEarnings}</h2>
          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {paid.map((item) => (
              <li key={item.title} className="rounded-[16px] border border-border bg-white p-5">
                <h3 className="text-[18px] font-semibold">{item.title}</h3>
                <p className="mt-2 text-[15px] text-slate-text">{item.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section id="how" className="bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="display text-[36px] md:text-[44px]">{labels.startTeachingSteps}</h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-4">
            {simple.map((item) => (
              <li key={item.n} className="rounded-[16px] border border-border p-5">
                <span className="text-[13px] font-semibold text-secondary">{item.n}</span>
                <h3 className="mt-2 text-[18px] font-semibold">{item.title}</h3>
                <p className="mt-2 text-[15px] text-slate-text">{item.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="bg-section">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="display text-[36px] md:text-[44px]">{labels.whatYouNeed}</h2>
          <ul className="mt-8 grid gap-4 md:grid-cols-4">
            {needs.map((item) => (
              <li key={item.title} className="rounded-[16px] bg-white p-5">
                <h3 className="text-[16px] font-semibold">{item.title}</h3>
                <p className="mt-2 text-[14px] text-slate-text">{item.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section id="faq" className="bg-white">
        <div className="mx-auto max-w-3xl px-4 py-16">
          <h2 className="display text-[36px]">{labels.faqTitle}</h2>
          <div className="mt-6 grid gap-3">
            {faqs.map((item) => (
              <details key={item.q} className="rounded-[4px] border border-border bg-white px-4 py-3">
                <summary className="flex min-h-11 cursor-pointer items-center justify-between font-semibold">
                  {item.q}
                  <span className="text-secondary" aria-hidden>+</span>
                </summary>
                <p className="pb-2 text-[15px] text-ink/75">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
      <section className="navy-bg">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="display max-w-xl text-[40px] md:text-[52px]">
            {labels.greatTeaching} <em>{labels.startThisWeek}</em>
          </h2>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/sign-up?type=TEACHER" className="btn inline-flex h-12 items-center bg-mint px-5 text-[15px] font-semibold text-ink">
              {labels.createTeacherAccountCta}
            </Link>
            <a href="#faq" className="btn btn-line inline-flex h-12 items-center border-cream/40 px-5 text-[15px] text-cream">
              {labels.readFaq}
            </a>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}
