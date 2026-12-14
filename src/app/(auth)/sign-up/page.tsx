/** Create a student, teacher, or organization account. */
import { SignUpForm } from "@/features/auth/components/sign-up-form";
import { accountTypes } from "@/features/auth/schema";
import { getEnv } from "@/lib/env";

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ next?: string; type?: string }> }) {
  const query = await searchParams;
  const type = accountTypes.find((item) => item === query.type) ?? "STUDENT";
  return <SignUpForm next={query.next} type={type} facebookEnabled={getEnv().facebookEnabled} />;
}
