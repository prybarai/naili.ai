import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ShieldCheck, Clock, Check } from "lucide-react";
import { getTrade, TRADES, TRADE_SLUGS } from "@/lib/trades";
import { absoluteUrl } from "@/lib/site";

interface ServicePageProps {
  params: { slug: string };
}

export function generateStaticParams() {
  return TRADE_SLUGS.map((slug) => ({ slug }));
}

export function generateMetadata({ params }: ServicePageProps): Metadata {
  const trade = getTrade(params.slug);
  if (!trade) return {};
  const title = `${trade.label} — Get Free Quotes from Verified Pros | Naili`;
  const metaDesc = `Need ${trade.label.toLowerCase()}? Post your job free on Naili and get up to 3 quotes from verified local pros. No spam, no lead fees, no bidding.`;
  return {
    title,
    description: metaDesc,
    alternates: { canonical: absoluteUrl(`/services/${trade.slug}`) },
    openGraph: { url: absoluteUrl(`/services/${trade.slug}`), title, description: metaDesc },
    twitter: { card: "summary_large_image", title, description: metaDesc },
  };
}

export default function ServicePage({ params }: ServicePageProps) {
  const trade = getTrade(params.slug);
  if (!trade) notFound();

  const relatedGuide = trade.relatedPricingGuide
    ? `${trade.relatedPricingGuide.replace(/-/g, " ")} cost guide`
    : null;

  // Coverage gating: we only claim live coverage where verified contractors exist.
  // Current reality: zero verified contractors → honest "coming soon" coverage note.
  // This flips automatically once verified pros are approved in an area.
  const hasCoverage = false; // driven by contractors table once schema + data exist

  return (
    <main className="bg-canvas-50 text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            {
              "@context": "https://schema.org",
              "@type": "Service",
              name: `${trade.label} Quotes`,
              serviceType: trade.label,
              provider: { "@type": "Organization", name: "Naili" },
              description: `Get up to 3 free quotes from verified local ${trade.label.toLowerCase()} pros on Naili.`,
              areaServed: "US",
              url: absoluteUrl(`/services/${trade.slug}`),
            },
            {
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
                { "@type": "ListItem", position: 2, name: "Services", item: absoluteUrl("/services") },
                { "@type": "ListItem", position: 3, name: trade.label },
              ],
            },
          ]),
        }}
      />
      <section className="mx-auto max-w-6xl px-4 pt-24 pb-12 sm:px-6 md:px-10">
        <nav className="text-xs text-ink-400 mb-4" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-ink-600">Home</Link>
          <span className="mx-2">/</span>
          <Link href="/services" className="hover:text-ink-600">Services</Link>
          <span className="mx-2">/</span>
          <span className="text-ink-600">{trade.shortLabel}</span>
        </nav>
        <div className="flex items-start gap-4">
          <span className="text-5xl sm:text-6xl">{trade.emoji}</span>
          <div>
            <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">{trade.label}</h1>
            <p className="mt-3 max-w-2xl text-lg text-ink-600">{trade.description}</p>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link href="/get-quotes"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-7 py-4 text-base font-semibold text-canvas-50 shadow-lg transition hover:opacity-90 active:scale-95">
            Get free quotes <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/for-pros"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-panel bg-canvas-50 px-7 py-4 text-base font-semibold text-ink-600 shadow-sm transition hover:bg-canvas-100 active:scale-95">
            I&apos;m a pro
          </Link>
        </div>
      </section>

      {/* What we ask */}
      <section className="border-t border-hairline bg-canvas-50">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:px-10">
          <h2 className="font-display text-2xl font-bold sm:text-3xl">What we&apos;ll ask you</h2>
          <p className="mt-2 max-w-2xl text-ink-600">
            A few quick questions so the right pros get your request — nothing more.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {trade.questions.map((q) => (
              <div key={q.id} className="rounded-2xl border border-panel bg-canvas-50 p-5 shadow-sm">
                <p className="font-medium text-ink-700">{q.question}</p>
                {q.options && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {q.options.slice(0, 4).map((o) => (
                      <span key={o} className="rounded-full bg-canvas-200 px-2.5 py-1 text-xs text-ink-500">{o}</span>
                    ))}
                    {q.options.length > 4 && (
                      <span className="rounded-full bg-canvas-200 px-2.5 py-1 text-xs text-ink-400">+{q.options.length - 4} more</span>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Naili */}
      <section className="border-t border-hairline bg-graphite text-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:px-10">
          <h2 className="font-display text-2xl font-bold sm:text-3xl">Why get {trade.label.toLowerCase()} quotes through Naili</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
              <ShieldCheck className="h-6 w-6 text-mint" />
              <h3 className="mt-3 font-display text-lg font-bold text-mint">Verified pros only</h3>
              <p className="mt-2 text-sm text-white/70">License checked, insurance on file, reviews from real completed jobs only.</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
              <Check className="h-6 w-6 text-mint" />
              <h3 className="mt-3 font-display text-lg font-bold text-mint">Up to 3 — never more</h3>
              <p className="mt-2 text-sm text-white/70">A focused shortlist, not a feeding frenzy. No selling your info to five competitors.</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
              <Clock className="h-6 w-6 text-mint" />
              <h3 className="mt-3 font-display text-lg font-bold text-mint">Free, fast, no spam</h3>
              <p className="mt-2 text-sm text-white/70">Post in under a minute. No account required. Opt out anytime.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Coverage / related */}
      <section className="border-t border-hairline bg-canvas-50">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:px-10">
          {!hasCoverage && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 mb-8">
              <h3 className="font-display text-lg font-bold text-amber-800">Honest note on availability</h3>
              <p className="mt-1 text-sm leading-relaxed text-amber-800/90">
                We&apos;re actively verifying {trade.label.toLowerCase()} pros in metro areas across the country.
                Right now, coverage in your exact ZIP may be limited — but posting is free and takes under a
                minute, and the moment a verified pro covers your area you&apos;ll get matched. We won&apos;t pretend
                there&apos;s demand where there isn&apos;t.
              </p>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
            <Link href="/how-it-works" className="font-semibold text-emerald-700 hover:underline">How it works</Link>
            <Link href="/trust" className="font-semibold text-emerald-700 hover:underline">How we verify pros</Link>
            <Link href="/faq" className="font-semibold text-emerald-700 hover:underline">FAQ</Link>
            {relatedGuide && (
              <Link href={`/blog/${trade.relatedPricingGuide}`} className="font-semibold text-emerald-700 hover:underline">
                {relatedGuide} →
              </Link>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
