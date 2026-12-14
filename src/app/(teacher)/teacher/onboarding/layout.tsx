/** Four-step onboarding header. */
import { OnboardingHeader } from "@/features/teacher/ui/shells";

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <OnboardingHeader />
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </>
  );
}
