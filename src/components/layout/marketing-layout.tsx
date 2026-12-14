/** Public site header, page body, and closing footer. */
import Link from "next/link";
import { Logo, Wordmark } from "@/components/brand/logo";
import { labels } from "@/lib/messages";

const links = [
  { href: "/", label: labels.home },
  { href: "/become-a-teacher", label: labels.becomeATeacher },
  { href: "/#how", label: labels.howItWorks },
  { href: "/#faq", label: labels.faq },
];

export function MarketingLayout({ children, current }: { children: React.ReactNode; current?: string }) {
  return (
    <div className="min-h-dvh bg-white text-ink">
      <header className="border-b border-border bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <Link href="/" aria-label={labels.appName}>
            <Logo />
          </Link>
          <nav className="hidden items-center rounded-full border border-border px-1 md:flex" aria-label="Primary">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={current === link.href ? "page" : undefined}
                className={current === link.href ? "inline-flex h-8 items-center rounded-full bg-ink px-3 text-[13.5px] font-semibold text-white" : "inline-flex h-8 items-center px-3 text-[13.5px] font-semibold text-ink/75"}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/sign-in" className="text-[14px] font-semibold text-ink/80">
              {labels.logIn}
            </Link>
            <Link href="/sign-up" className="btn btn-ink h-10 px-4 text-[14px]">
              {labels.getStarted} →
            </Link>
          </div>
        </div>
        <details className="border-t border-border px-4 py-2 md:hidden">
          <summary className="min-h-11 cursor-pointer text-[14px] font-semibold">{labels.openMenu}</summary>
          <nav className="flex flex-col py-2" aria-label="Mobile">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className="min-h-11 py-2 text-[15px] font-semibold">
                {link.label}
              </Link>
            ))}
          </nav>
        </details>
      </header>
      <main>{children}</main>
      <footer className="navy-bg">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 md:grid-cols-4">
          <div className="md:col-span-2">
            <Wordmark light />
            <h2 className="display mt-4 text-[40px] md:text-[48px]">
              Teach what you <em>know.</em>
            </h2>
          </div>
          <div>
            <p className="eyebrow text-mint">{labels.howItWorks}</p>
            <ul className="mt-3 space-y-2 text-[14px]">
              <li><Link href="/become-a-teacher">{labels.becomeATeacher}</Link></li>
              <li><Link href="/sign-up">{labels.getStarted}</Link></li>
            </ul>
          </div>
          <div>
            <p className="eyebrow text-mint">{labels.terms}</p>
            <ul className="mt-3 space-y-2 text-[14px]">
              <li><Link href="/sign-up">{labels.privacy}</Link></li>
              <li><Link href="/sign-up">{labels.refunds}</Link></li>
            </ul>
          </div>
        </div>
        <p className="mx-auto max-w-6xl px-4 pb-8 text-[12px]">{labels.footerLegal}</p>
      </footer>
    </div>
  );
}
