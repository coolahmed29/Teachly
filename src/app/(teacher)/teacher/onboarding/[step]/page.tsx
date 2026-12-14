/** One onboarding step from the teacher-flow designs. */
import { notFound } from "next/navigation";
import { OnboardingScreen } from "@/features/teacher/ui/onboarding-screen";

const steps = ["profile", "qualifications", "verification", "offer"] as const;

export default async function OnboardingStepPage({ params }: { params: Promise<{ step: string }> }) {
  const { step } = await params;
  if (!steps.includes(step as (typeof steps)[number])) notFound();
  return <OnboardingScreen step={step as (typeof steps)[number]} />;
}
