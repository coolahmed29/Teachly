/** Student, teacher, and organization sign-in. */
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { getEnv } from "@/lib/env";

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string; type?: string }> }) {
  const query = await searchParams;
  return <SignInForm next={query.next} type={query.type ?? "STUDENT"} facebookEnabled={getEnv().facebookEnabled} />;
}
