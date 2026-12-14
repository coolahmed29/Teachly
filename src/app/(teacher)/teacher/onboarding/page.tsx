/** Onboarding starts on the profile step. */
import { redirect } from "next/navigation";

export default function OnboardingIndex() {
  redirect("/teacher/onboarding/profile");
}
