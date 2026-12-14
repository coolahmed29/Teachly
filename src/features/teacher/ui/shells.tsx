/** Teacher chrome: session gate, desk navigation, and the onboarding stepper. */
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { authClient } from "@/lib/auth-client";
import { landingPath } from "@/features/auth/logic";
import { Logo } from "@/components/brand/logo";
import { Skeleton } from "@/components/ui/skeleton";

const deskLinks = [
  { href: "/teacher", label: "Dashboard", exact: true },
  { href: "/teacher/lessons", label: "Lessons" },
  { href: "/teacher/availability", label: "Availability" },
  { href: "/teacher/offers", label: "Offers" },
  { href: "/teacher/earnings", label: "Earnings" },
];

const steps = [
  { href: "/teacher/onboarding/profile", label: "Profile" },
  { href: "/teacher/onboarding/qualifications", label: "Qualifications" },
  { href: "/teacher/onboarding/verification", label: "Verification" },
  { href: "/teacher/onboarding/offer", label: "First offer" },
];

export function TeacherGate({ children }: { children: React.ReactNode }) {
  const { data, isPending } = authClient.useSession();
  const pathname = usePathname();
  const router = useRouter();
  useEffect(() => {
    if (isPending) return;
    if (!data?.user) {
      router.replace(`/sign-in?type=TEACHER&next=${encodeURIComponent(pathname)}`);
      return;
    }
    const role = (data.user as { role?: string }).role ?? "STUDENT";
    if (role !== "TEACHER" && role !== "ADMIN") router.replace(landingPath(role));
  }, [data, isPending, pathname, router]);
  if (isPending || !data?.user) return <Skeleton className="min-h-dvh" />;
  return <div className="min-h-dvh bg-background text-ink">{children}</div>;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "T") + (parts[1]?.[0] ?? "")).toUpperCase();
}

export function DeskNav() {
  const pathname = usePathname();
  const { data } = authClient.useSession();
  const name = data?.user?.name ?? "Teacher";
  return (
    <header className="border-b border-border bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link href="/teacher" aria-label="Teachly">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Teacher">
          {deskLinks.map((link) => {
            const current = link.exact ? pathname === link.href : pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link key={link.href} href={link.href} aria-current={current ? "page" : undefined} className={current ? "inline-flex h-10 items-center rounded-full bg-ink px-4 text-[14px] font-semibold text-cream" : "inline-flex h-10 items-center px-3 text-[14px] font-semibold text-ink"}>
                {link.label}
              </Link>
            );
          })}
        </nav>
        <span className="flex size-10 items-center justify-center rounded-full bg-ink text-[13px] font-bold text-cream" aria-hidden>
          {initials(name)}
        </span>
      </div>
      <nav className="flex gap-1 overflow-x-auto px-4 pb-3 md:hidden" aria-label="Teacher">
        {deskLinks.map((link) => (
          <Link key={link.href} href={link.href} className="inline-flex h-11 shrink-0 items-center rounded-full border border-border px-3 text-[14px] font-semibold">
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

export function OnboardingHeader() {
  const pathname = usePathname();
  const current = Math.max(0, steps.findIndex((step) => pathname.startsWith(step.href)));
  return (
    <header className="border-b border-border bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" aria-label="Teachly">
          <Logo />
        </Link>
        <ol className="flex flex-wrap items-center gap-2" aria-label="Onboarding">
          {steps.map((step, index) => {
            const done = index < current;
            const active = index === current;
            return (
              <li key={step.href}>
                <Link href={step.href} aria-current={active ? "step" : undefined} className={active ? "inline-flex h-10 items-center gap-2 rounded-full bg-select-bg px-3 text-[14px] font-semibold text-ink" : "inline-flex h-10 items-center gap-2 rounded-full px-3 text-[14px] font-semibold text-slate-text"}>
                  <span className={done || active ? "flex size-6 items-center justify-center rounded-full bg-secondary text-[12px] text-white" : "flex size-6 items-center justify-center rounded-full border border-border text-[12px]"}>
                    {done ? "✓" : index + 1}
                  </span>
                  {step.label}
                </Link>
              </li>
            );
          })}
        </ol>
        <Link href="/teacher" className="text-[14px] font-semibold text-secondary">
          {pathname.endsWith("/offer") ? "Save as draft" : "Save and finish later"}
        </Link>
      </div>
    </header>
  );
}
