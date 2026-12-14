/** Email and social sign-in. The next path survives the register link. */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage, landingPath } from "@/features/auth/logic";
import { signInSchema } from "@/features/auth/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SecureNote } from "@/components/layout/auth-layout";
import { errors, labels } from "@/lib/messages";

type Values = { email: string; password: string };

const titles: Record<string, string> = {
  STUDENT: labels.studentSignIn,
  TEACHER: labels.teacherSignIn,
  ORG_ADMIN: labels.organizationSignIn,
};

export function SignInForm({ next, type, facebookEnabled }: { next?: string; type: string; facebookEnabled: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const form = useForm<Values>({ resolver: zodResolver(signInSchema), defaultValues: { email: "", password: "" } });
  const registerHref = next ? `/sign-up?type=${type}&next=${encodeURIComponent(next)}` : `/sign-up?type=${type}`;
  async function onSubmit(values: Values) {
    setError("");
    const result = await authClient.signIn.email(values);
    if (result.error) {
      setError(authErrorMessage(result.error, errors.INTERNAL));
      return;
    }
    const role = (result.data?.user as { role?: string } | undefined)?.role ?? type;
    router.push(landingPath(role, next));
  }
  const fieldError = error || form.formState.errors.email?.message || form.formState.errors.password?.message;
  const submitVariant = type === "TEACHER" ? "teacher-purple" : "ink";
  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-[24px] font-bold text-ink">{titles[type] ?? labels.studentSignIn}</h1>
        <Link href={registerHref} className="text-[13px] font-semibold text-brand-link">{labels.register}</Link>
      </div>
      <p className="mt-1 text-[14px] text-slate-text">{labels.learnBody}</p>
      <button type="button" className="mt-6 flex h-[54px] w-full items-center justify-center gap-2 rounded-[4px] border border-auth-border bg-white text-[15px] font-semibold" onClick={() => authClient.signIn.social({ provider: "google", callbackURL: next || "/student" })}>
        {labels.google}
      </button>
      {facebookEnabled ? (
        <button type="button" className="mt-2 flex h-[54px] w-full items-center justify-center gap-2 rounded-[4px] border border-auth-border bg-white text-[15px] font-semibold" onClick={() => authClient.signIn.social({ provider: "facebook", callbackURL: next || "/student" })}>
          {labels.facebook}
        </button>
      ) : null}
      <div className="my-5 flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.06em] text-slate-text">
        <span className="h-px flex-1 bg-auth-border" />
        {labels.orContinueWithEmail}
        <span className="h-px flex-1 bg-auth-border" />
      </div>
      <form className="grid gap-3" onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <label className="grid gap-1 text-[13px] font-semibold text-ink">
          {labels.email}
          <Input type="email" autoComplete="email" {...form.register("email")} />
        </label>
        <label className="grid gap-1 text-[13px] font-semibold text-ink">
          {labels.password}
          <Input type="password" autoComplete="current-password" {...form.register("password")} />
        </label>
        <Link href={next ? `/forgot-password?next=${encodeURIComponent(next)}` : "/forgot-password"} className="text-[13px] font-semibold text-brand-link">
          {labels.forgotPassword}
        </Link>
        {fieldError ? <p role="alert" className="text-[14px] text-destructive">{fieldError}</p> : null}
        <Button type="submit" radius="auth" variant={submitVariant} className="h-[51px] w-full text-[15px]">
          {labels.signIn} →
        </Button>
      </form>
      <p className="mt-4 text-center text-[15px]">
        {labels.newToTeachly}? <Link href={registerHref} className="font-semibold text-ink underline">{labels.register}</Link>
      </p>
      <SecureNote />
    </div>
  );
}
