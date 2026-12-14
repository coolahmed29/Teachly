/** Public teacher profile. Owners can preview a draft with ?preview=1. */
import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { MarketingLayout } from "@/components/layout/marketing-layout";
import { Banner } from "@/components/ui/banner";
import { auth } from "@/lib/auth";
import { AppError } from "@/lib/api/errors";
import { formatUSD } from "@/lib/money";
import { getPublicTeacher, previewAsStudent } from "@/features/teacher/publicProfile";
import { labels } from "@/lib/messages";

type Profile = Awaited<ReturnType<typeof getPublicTeacher>> & { preview?: boolean };

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return { title: `${slug} · ${labels.appName}` };
}

export default async function TutorPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ preview?: string }> }) {
  const { slug } = await params;
  const query = await searchParams;
  let profile: Profile;
  try {
    if (query.preview === "1") {
      const session = await auth.api.getSession({ headers: await headers() });
      if (!session?.user) notFound();
      profile = await previewAsStudent(session.user.id);
      if (profile.slug !== slug) notFound();
    } else {
      profile = await getPublicTeacher(slug);
    }
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    throw error;
  }
  return (
    <MarketingLayout>
      <article className="mx-auto max-w-3xl px-4 py-12">
        {profile.preview ? <Banner>{labels.previewBanner}</Banner> : null}
        <h1 className="display mt-4 text-[40px] text-ink">{profile.name}</h1>
        {profile.headline ? <p className="mt-3 text-[18px] text-ink/80">{profile.headline}</p> : null}
        <p className="mt-2 text-[14px] text-slate-text">{profile.languages.join(", ")}</p>
        {profile.about ? <p className="mt-6 whitespace-pre-wrap text-[16px] leading-7 text-ink/85">{profile.about}</p> : null}
        <h2 className="dash-h2 mt-8">{labels.offers}</h2>
        {profile.offers.length === 0 ? (
          <p className="mt-2 text-[15px] text-slate-text">{labels.emptyOffersBody}</p>
        ) : (
          <ul className="mt-3 grid gap-3">
            {profile.offers.map((offer) => (
              <li key={offer.id} className="rounded-[var(--radius)] border border-border bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-ink">{offer.title}</p>
                    <p className="text-[14px] text-slate-text">
                      {offer.subject} · {offer.level}
                    </p>
                  </div>
                  <p className="tabular text-right font-semibold text-ink">{formatUSD(offer.studentPriceCents)}</p>
                </div>
                <p className="mt-2 text-[13px] font-semibold text-secondary">{labels.freeDemo}</p>
              </li>
            ))}
          </ul>
        )}
        <Link href="/sign-up?type=STUDENT" className="btn btn-ink mt-8 h-12 px-5">
          {labels.getStarted}
        </Link>
      </article>
    </MarketingLayout>
  );
}
