/** Split auth screen. The aside stacks above the form on a phone. */
"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Building2, GraduationCap, Shield, UserRound } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { AccountTypeCard } from "@/components/ui/account-type-card";
import { labels } from "@/lib/messages";

const types = [
  { id: "STUDENT", title: labels.student, description: labels.studentDesc, icon: <UserRound className="size-5" aria-hidden /> },
  { id: "TEACHER", title: labels.teacher, description: labels.teacherDesc, icon: <GraduationCap className="size-5" aria-hidden /> },
  { id: "ORG_ADMIN", title: labels.organization, description: labels.organizationDesc, icon: <Building2 className="size-5" aria-hidden /> },
];

export function AuthLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const search = useSearchParams();
  const selected = search.get("type") ?? "STUDENT";
  const next = search.get("next");
  function href(type: string) {
    const params = new URLSearchParams();
    params.set("type", type);
    if (next) params.set("next", next);
    return `${pathname}?${params.toString()}`;
  }
  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-2">
      <aside className="border border-auth-border bg-auth-aside px-6 py-8 lg:px-10">
        <Logo />
        <h2 className="mt-8 text-[22px] font-bold text-ink">{labels.chooseAccountType}</h2>
        <p className="mt-1 text-[14px] text-slate-text">{labels.accountTypeSubtitle}</p>
        <div className="mt-4 grid gap-2">
          {types.map((type) => (
            <AccountTypeCard key={type.id} title={type.title} description={type.description} icon={type.icon} selected={selected === type.id} onClick={() => router.push(href(type.id))} />
          ))}
        </div>
        <hr className="my-6 border-auth-border" />
        <p className="text-[16px] font-bold text-ink">{selected === "TEACHER" ? labels.teachWithTheBest : labels.learnFromTheBest}</p>
        <p className="mt-1 text-[15px] text-slate-text">{selected === "TEACHER" ? labels.teacherDesc : labels.learnBody}</p>
        <Link href="/" className="mt-6 inline-flex min-h-11 items-center text-[19px] font-bold text-brand-link">
          ← {labels.backToSite}
        </Link>
      </aside>
      <section className="bg-white px-6 py-8 sm:px-12">{children}</section>
    </div>
  );
}

export function SecureNote() {
  return (
    <p className="mt-3 flex items-center justify-center gap-1 text-[12px] text-slate-subtle">
      <Shield className="size-3.5" aria-hidden />
      {labels.secureNote}
    </p>
  );
}
