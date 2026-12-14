/** Auth header plus a short step indicator. */
import { AuthLayout } from "@/components/layout/auth-layout";
import { labels } from "@/lib/messages";

export function OnboardingLayout({ children, step }: { children: React.ReactNode; step: number }) {
  return (
    <AuthLayout>
      <p className="eyebrow">{labels.onboarding}</p>
      <ol className="mt-3 flex gap-2" aria-label={labels.onboarding}>
        {[1, 2, 3].map((item) => (
          <li key={item} className={item === step ? "flex size-8 items-center justify-center rounded-full bg-ink text-[13px] font-bold text-white" : "flex size-8 items-center justify-center rounded-full bg-muted text-[13px] font-bold text-slate-text"}>
            {item}
          </li>
        ))}
      </ol>
      <div className="mt-6">{children}</div>
    </AuthLayout>
  );
}
