/** Account registration. Policies must be accepted before submit. */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage, landingPath } from "@/features/auth/logic";
import { signUpSchema, type accountTypes } from "@/features/auth/schema";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { SecureNote } from "@/components/layout/auth-layout";
import { errors, labels } from "@/lib/messages";

type Role = (typeof accountTypes)[number];
type Values = { email: string; password: string; name: string; role: Role; timezone: string; acceptPolicies: true };

const titles: Record<string, string> = {
  STUDENT: labels.createStudentAccount,
  TEACHER: labels.createTeacherAccount,
  ORG_ADMIN: labels.createOrganizationAccount,
};

const countries = [
  ["PK", "Pakistan"],
  ["GB", "United Kingdom"],
  ["AE", "United Arab Emirates"],
  ["US", "United States"],
  ["CA", "Canada"],
  ["IN", "India"],
  ["SA", "Saudi Arabia"],
  ["QA", "Qatar"],
] as const;

export function SignUpForm({ next, type, facebookEnabled }: { next?: string; type: Role; facebookEnabled: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [country, setCountry] = useState("PK");
  const [commission, setCommission] = useState(false);
  const form = useForm<Values>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { email: "", password: "", name: "", role: type, timezone: "UTC", acceptPolicies: undefined },
  });
  const acceptPolicies = useWatch({ control: form.control, name: "acceptPolicies" });
  const signInHref = next ? `/sign-in?type=${type}&next=${encodeURIComponent(next)}` : `/sign-in?type=${type}`;
  async function onSubmit(values: Values) {
    setError("");
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    if (type === "TEACHER") {
      if (!commission) {
        setError(labels.acknowledgeCommission);
        return;
      }
      const response = await fetch("/api/auth/register/teacher", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: values.name,
          email: values.email,
          password: values.password,
          country,
          timezone,
          acceptPolicies: true,
          acknowledgeCommission: true,
        }),
      });
      const payload = (await response.json()) as { ok: boolean; error?: { message?: string } };
      if (!payload.ok) {
        setError(payload.error?.message || errors.INTERNAL);
        return;
      }
      const signed = await authClient.signIn.email({ email: values.email, password: values.password });
      if (signed.error) {
        setError(authErrorMessage(signed.error, errors.INTERNAL));
        return;
      }
      router.push("/teacher/onboarding/profile");
      router.refresh();
      return;
    }
    const result = await authClient.signUp.email({
      email: values.email,
      password: values.password,
      name: values.name,
      role: type,
      timezone,
      policiesAcceptedAt: new Date(),
    } as Parameters<typeof authClient.signUp.email>[0]);
    if (result.error) {
      setError(authErrorMessage(result.error, errors.INTERNAL));
      return;
    }
    router.push(landingPath(type, next));
    router.refresh();
  }
  const { errors: fieldErrors } = form.formState;
  const fieldError = error || fieldErrors.name?.message || fieldErrors.email?.message || fieldErrors.password?.message || fieldErrors.acceptPolicies?.message;
  const submitVariant = "ink";
  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-[24px] font-bold text-ink">{titles[type]}</h1>
        <Link href={signInHref} className="text-[13px] font-semibold text-brand-link">{labels.signIn}</Link>
      </div>
      <p className="mt-1 text-[15px] text-slate-text">{type === "TEACHER" ? labels.joinFree : labels.accountTypeSubtitle}</p>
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
      <form className="grid gap-3" onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <label className="grid gap-1 text-[13px] font-semibold text-ink">
          {labels.name}
          <Input autoComplete="name" {...form.register("name")} />
        </label>
        <label className="grid gap-1 text-[13px] font-semibold text-ink">
          {labels.email}
          <Input type="email" autoComplete="email" {...form.register("email")} />
        </label>
        <div className={type === "TEACHER" ? "grid gap-3 sm:grid-cols-2" : "grid gap-3"}>
          <label className="grid gap-1 text-[13px] font-semibold text-ink">
            {labels.password}
            <Input type="password" autoComplete="new-password" {...form.register("password")} />
          </label>
          {type === "TEACHER" ? (
            <label className="grid gap-1 text-[13px] font-semibold text-ink">
              {labels.country}
              <select className="field" value={country} onChange={(event) => setCountry(event.target.value)}>
                {countries.map(([code, name]) => (
                  <option key={code} value={code}>{name}</option>
                ))}
              </select>
            </label>
          ) : null}
        </div>
        <label className="flex min-h-11 items-center gap-2 text-[13px] font-semibold text-ink">
          <Checkbox checked={acceptPolicies === true} onCheckedChange={(checked) => form.setValue("acceptPolicies", checked === true ? true : (undefined as unknown as true), { shouldValidate: true })} />
          {labels.acceptPolicies}
        </label>
        {type === "TEACHER" ? (
          <label className="flex min-h-11 items-start gap-2 text-[13px] font-semibold text-ink">
            <Checkbox checked={commission} onCheckedChange={(checked) => setCommission(checked === true)} />
            <span>{labels.acknowledgeCommission}</span>
          </label>
        ) : null}
        {fieldError ? <p role="alert" className="text-[14px] text-destructive">{fieldError}</p> : null}
        <Button type="submit" radius="auth" variant={submitVariant} className="h-[51px] w-full text-[15px]">
          {type === "TEACHER" ? labels.createTeacherAccount : labels.register} →
        </Button>
      </form>
      <p className="mt-4 text-center text-[15px]">
        {labels.alreadyHaveAccount} <Link href={signInHref} className="font-semibold text-ink underline">{labels.signIn}</Link>
      </p>
      <SecureNote />
    </div>
  );
}
