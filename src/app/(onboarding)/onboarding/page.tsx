/** First-run steps after an organization account is created. */
import { OnboardingLayout } from "@/components/layout/onboarding-layout";
import { Banner } from "@/components/ui/banner";
import { labels } from "@/lib/messages";

export default function OnboardingPage() {
  return (
    <OnboardingLayout step={1}>
      <h1 className="text-[24px] font-bold text-ink">{labels.onboarding}</h1>
      <p className="mt-2 text-[15px] text-slate-text">{labels.onboardingBody}</p>
      <div className="mt-4">
        <Banner>{labels.secureNote}</Banner>
      </div>
    </OnboardingLayout>
  );
}
