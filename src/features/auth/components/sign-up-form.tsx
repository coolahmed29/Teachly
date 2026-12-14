/** Account registration. Policies must be accepted before submit. */
"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { authClient } from "@/lib/auth-client";
import { signUpSchema, type accountTypes } from "@/features/auth/schema";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { SecureNote } from "@/components/layout/auth-layout";
import { labels } from "@/lib/messages";

type Role = (typeof accountTypes)[number];
type Values = { email: string; password: string; name: string; role: Role; timezone: string; acceptPolicies: true };

const titles: Record<string, string> = {
  STUDENT: labels.createStudentAccount,
  TEACHER: labels.createTeacherAccount,
  ORG_ADMIN: labels.createOrganizationAccount,
};

export function SignUpForm({ next, type, facebookEnabled }: { next?: string; type: Role; facebookEnabled: boolean }) {
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const form = useForm<Values>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { email: "", password: "", name: "", role: type, timezone: "UTC", acceptPolicies: undefined },
  });
  const acceptPolicies = useWatch({ control: form.control, name: "acceptPolicies" });
  const signInHref = next ? `/sign-in?type=${type}&next=${encodeURIComponent(next)}` : `/sign-in?type=${type}`;
  async function onSubmit(values: Values) {
    setError("");
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    const result = await authClient.signUp.email({
      email: values.email,
      password: values.password,
      name: values.name,
      role: type,
      timezone,
      policiesAcceptedAt: new Date(),
      callbackURL: signInHref,
    } as Parameters<typeof authClient.signUp.email>[0]);
    if (result.error) {
      setError(result.error.message ?? labels.emailInvalid);
      return;
    }
    setDone(true);
  }
  const submitVariant = type === "TEACHER" ? "teacher-purple" : "ink";
  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-[24px] font-bold text-ink">{titles[type]}</h1>
        <Link href={signInHref} className="text-[13px] font-semibold text-brand-link">{labels.signIn}</Link>
      </div>
      <p className="mt-1 text-[15px] text-slate-text">{labels.accountTypeSubtitle}</p>
      {facebookEnabled ? (
        <button type="button" className="mt-6 flex h-[54px] w-full items-center justify-center rounded-[4px] border border-auth-border bg-white text-[15px] font-semibold" onClick={() => authClient.signIn.social({ provider: "facebook", callbackURL: signInHref })}>
          {labels.facebook}
        </button>
      ) : (
        <button type="button" className="mt-6 flex h-[54px] w-full items-center justify-center rounded-[4px] border border-auth-border bg-white text-[15px] font-semibold" onClick={() => authClient.signIn.social({ provider: "google", callbackURL: signInHref })}>
          {labels.google}
        </button>
      )}
      <div className="my-5 flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.06em] text-slate-text">
        <span className="h-px flex-1 bg-auth-border" />
        {labels.orContinueWithEmail}
        <span className="h-px flex-1 bg-auth-border" />
      </div>
      {done ? <p role="status" className="text-[15px]">{labels.verifySent}</p> : (
        <form className="grid gap-3" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <label className="grid gap-1 text-[13px] font-semibold text-ink">
            {labels.name}
            <Input autoComplete="name" {...form.register("name")} />
          </label>
          <label className="grid gap-1 text-[13px] font-semibold text-ink">
            {labels.email}
            <Input type="email" autoComplete="email" {...form.register("email")} />
          </label>
          <label className="grid gap-1 text-[13px] font-semibold text-ink">
            {labels.password}
            <Input type="password" autoComplete="new-password" {...form.register("password")} />
          </label>
          <label className="flex min-h-11 items-center gap-2 text-[13px] font-semibold text-ink">
            <Checkbox checked={acceptPolicies === true} onCheckedChange={(checked) => form.setValue("acceptPolicies", checked === true ? true : (undefined as unknown as true), { shouldValidate: true })} />
            {labels.acceptPolicies}
          </label>
          {error || form.formState.errors.acceptPolicies ? <p role="alert" className="text-[14px] text-destructive">{error || form.formState.errors.acceptPolicies?.message}</p> : null}
          <Button type="submit" radius="auth" variant={submitVariant} className="h-[51px] w-full text-[15px]">
            {labels.register} →
          </Button>
        </form>
      )}
      <p className="mt-4 text-center text-[15px]">
        {labels.alreadyHaveAccount} <Link href={signInHref} className="font-semibold text-ink underline">{labels.signIn}</Link>
      </p>
      <SecureNote />
    </div>
  );
}
