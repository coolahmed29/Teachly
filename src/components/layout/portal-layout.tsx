/** Signed-in shell. Admin and reviewer palettes switch on this element. */
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { landingPath } from "@/features/auth/logic";
import { Wordmark } from "@/components/brand/logo";
import { Skeleton } from "@/components/ui/skeleton";
import { labels } from "@/lib/messages";

const PaletteContext = createContext<(palette: string) => void>(() => undefined);
export function usePalette() {
  return useContext(PaletteContext);
}

const links = [
  { href: "/student", label: labels.studentHome, roles: ["STUDENT", "ADMIN"] },
  { href: "/teacher", label: labels.teacherHome, roles: ["TEACHER", "ADMIN"] },
  { href: "/admin", label: labels.adminHome, roles: ["ADMIN", "REVIEWER"] },
];

export function PortalLayout({ children }: { children: React.ReactNode }) {
  const { data, isPending } = authClient.useSession();
  const pathname = usePathname();
  const router = useRouter();
  const [palette, setPalette] = useState("classic");
  useEffect(() => {
    if (isPending) return;
    if (!data?.user) {
      router.replace(`/sign-in?next=${encodeURIComponent(pathname)}`);
      return;
    }
    const role = (data.user as { role?: string }).role ?? "STUDENT";
    const allowed = links.some((link) => pathname.startsWith(link.href) && link.roles.includes(role));
    if (!allowed && (pathname.startsWith("/admin") || pathname.startsWith("/teacher") || pathname.startsWith("/student"))) {
      router.replace(landingPath(role));
    }
  }, [data, isPending, pathname, router]);
  if (isPending || !data?.user) return <Skeleton className="min-h-dvh" />;
  const role = (data.user as { role?: string }).role ?? "STUDENT";
  return (
    <PaletteContext.Provider value={setPalette}>
      <div className="portal-shell min-h-dvh bg-background" data-palette={palette}>
        <div className="grid min-h-dvh md:grid-cols-[240px_1fr]">
          <aside className="bg-portal-primary text-white">
            <div className="px-4 py-5">
              <Wordmark light />
            </div>
            <nav className="grid gap-1 px-3" aria-label="Portal">
              {links.filter((link) => link.roles.includes(role)).map((link) => (
                <Link key={link.href} href={link.href} className="portal-side-link min-h-11 px-3 py-2 text-[14px] font-bold" aria-current={pathname === link.href ? "page" : undefined}>
                  {link.label}
                </Link>
              ))}
            </nav>
            <button type="button" className="btn btn-line m-3 text-white" onClick={() => authClient.signOut({ fetchOptions: { onSuccess: () => router.push("/") } })}>
              {labels.signOut}
            </button>
          </aside>
          <div className="min-w-0 px-4 py-6 md:px-8">{children}</div>
        </div>
      </div>
    </PaletteContext.Provider>
  );
}
