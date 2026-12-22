import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { TOP_50_CITIES } from '@/lib/cities/cityData';
import { TRADES, TRADE_MAP, TRADE_SLUGS, type TradeSlug } from '@/lib/trades';
import {
  getLocalizedTiers,
  getGuideForTrade,
  formatUsd,
  tradeCostPath,
} from '@/lib/cities/cityTradeData';
import { absoluteUrl } from '@/lib/site';

interface PageProps {
  params: { slug: string; trade: string };
}

export function generateStaticParams() {
  return TOP_50_CITIES.flatMap((city) =>
    TRADE_SLUGS.map((trade) => ({ slug: city.slug, trade }))
  );
}

export function generateMetadata({ params }: PageProps): Metadata {
  const city = TOP_50_CITIES.find((c) => c.slug === params.slug);
  const trade = TRADE_MAP[params.trade as TradeSlug];
  if (!city || !trade) return {};

  const title = `${trade.label} Cost in ${city.name}, ${city.stateAbbr} (2026) | Naili`;
  const description = `What ${trade.label.toLowerCase()} work costs in ${city.name}: local planning ranges, what drives the price, permit authority, and how to get free quotes from verified local pros.`;

  return {
    title,
    description,
    alternates: { canonical: absoluteUrl(tradeCostPath(city.slug, trade.slug)) },
    openGraph: {
      title,
      description,
      url: absoluteUrl(tradeCostPath(city.slug, trade.slug)),
      siteName: 'Naili',
      type: 'article',
      locale: 'en_US',
    },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default function CityTradePage({ params }: PageProps) {
  const city = TOP_50_CITIES.find((c) => c.slug === params.slug);
  const trade = TRADE_MAP[params.trade as TradeSlug];
  if (!city || !trade) notFound();

  const tiers = getLocalizedTiers(trade.slug, city.costIndex);
  const first = tiers[0];
  const guideSlug = getGuideForTrade(trade.slug);
  const pctDelta = Math.round((city.costIndex - 1) * 100);
  const indexPhrase =
    pctDelta > 0
      ? `about ${pctDelta}% above the national average`
      : pctDelta < 0
        ? `about ${Math.abs(pctDelta)}% below the national average`
        : 'right at the national average';

  const relatedTrades = TRADES.filter((t) => t.slug !== trade.slug).slice(0, 8);
  const otherCities = TOP_50_CITIES.filter((c) => c.slug !== city.slug).slice(0, 6);

  const faqs = [
    {
      question: `How much does ${trade.label.toLowerCase()} cost in ${city.name}?`,
      answer: first
        ? `Typical ${trade.label.toLowerCase()} projects in ${city.name} range from ${formatUsd(first.low)} to ${formatUsd(first.high)} for ${first.label.toLowerCase()}, based on national planning data adjusted for the local cost index (${city.costIndex.toFixed(2)}x). Larger or more complex scopes cost more.`
        : `Costs in ${city.name} depend on scope; use the Naili estimator for a photo-based planning range.`,
    },
    {
      question: `Is ${trade.label.toLowerCase()} more expensive in ${city.name} than the national average?`,
      answer: `Local living and labor costs in ${city.name} run ${indexPhrase} (cost index ${city.costIndex.toFixed(2)}x). Material prices are fairly consistent nationally, so the difference shows up mainly in labor rates.`,
    },
    {
      question: `Do I need a permit for ${trade.label.toLowerCase()} work in ${city.name}?`,
      answer: `${city.permitAuthority} handles permitting for work in ${city.name}. Structural, electrical, plumbing, and mechanical changes usually require a permit; cosmetic work often does not. Confirm requirements with ${city.permitAuthority} before booking the job.`,
    },
    {
      question: `How do I get an accurate ${trade.label.toLowerCase()} quote in ${city.name}?`,
      answer: `Start with a scaled planning range, then get up to 3 free quotes from local pros. On Naili you can upload a photo, get an instant estimate, and request no-obligation quotes from pros in ${city.name}.`,
    },
  ];

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Service',
        name: `${trade.label} in ${city.name}`,
        serviceType: trade.label,
        provider: { '@type': 'Organization', name: 'Naili' },
        areaServed: { '@type': 'City', name: city.name, addressRegion: city.stateAbbr },
        description: `${trade.description} Planning cost ranges and free quote requests for ${city.name}, ${city.stateAbbr}.`,
        url: absoluteUrl(tradeCostPath(city.slug, trade.slug)),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
          { '@type': 'ListItem', position: 2, name: 'Cities', item: absoluteUrl('/cities') },
          { '@type': 'ListItem', position: 3, name: city.name, item: absoluteUrl(`/cities/${city.slug}`) },
          { '@type': 'ListItem', position: 4, name: `${trade.label} Cost`, item: absoluteUrl(tradeCostPath(city.slug, trade.slug)) },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: { '@type': 'Answer', text: f.answer },
        })),
      },
    ],
  };

  return (
    <main className="bg-canvas-50 text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pt-24 pb-12 sm:px-6 md:px-10">
        <nav className="text-xs text-ink-400 mb-5" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-ink-600">Home</Link>
          <span className="mx-1.5">/</span>
          <Link href="/cities" className="hover:text-ink-600">Cities</Link>
          <span className="mx-1.5">/</span>
          <Link href={`/cities/${city.slug}`} className="hover:text-ink-600">{city.name}</Link>
          <span className="mx-1.5">/</span>
          <span className="text-ink-600">{trade.label}</span>
        </nav>

        <span className="nl-eyebrow">
          <span className="mr-1">{trade.emoji}</span> {city.name}, {city.stateAbbr}
        </span>
        <h1 className="mt-4 text-4xl font-bold leading-tight md:text-5xl">
          {trade.label} Cost in <span className="nl-gradient-text">{city.name}</span>
        </h1>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-ink-600">
          {trade.description} Planning ranges below are national {trade.label.toLowerCase()} cost data adjusted for{' '}
          {city.name}&rsquo;s local cost index of <strong>{city.costIndex.toFixed(2)}x</strong> — that is{' '}
          {indexPhrase}.
        </p>

        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className="nl-stat">
            <span className="nl-gradient-text text-3xl font-bold">{city.costIndex.toFixed(2)}x</span>
            <span className="mt-1 text-sm text-ink-500">Cost Index</span>
          </div>
          <div className="nl-stat">
            <span className="nl-gradient-text text-3xl font-bold">{city.medianHomeValue}</span>
            <span className="mt-1 text-sm text-ink-500">Median Home Value</span>
          </div>
          <div className="nl-stat">
            <span className="nl-gradient-text text-3xl font-bold">{city.typicalSqft}</span>
            <span className="mt-1 text-sm text-ink-500">Typical Sq Ft</span>
          </div>
          <div className="nl-stat">
            <span className="nl-gradient-text text-3xl font-bold">{city.population.toLocaleString()}</span>
            <span className="mt-1 text-sm text-ink-500">Population</span>
          </div>
        </div>
      </section>

      {/* Cost table */}
      <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6 md:px-10">
        <h2 className="text-2xl font-bold md:text-3xl">
          What {trade.label.toLowerCase()} costs in {city.name}
        </h2>
        <p className="mt-2 max-w-3xl text-ink-600">
          Planning ranges, not quotes. Actual prices depend on scope, access, materials, and how much hidden work the job reveals.
        </p>

        <div className="mt-6 overflow-hidden rounded-2xl border border-panel">
          <table className="w-full text-left text-sm">
            <thead className="bg-canvas-100 text-ink-500">
              <tr>
                <th className="px-4 py-3 font-medium">Scope</th>
                <th className="px-4 py-3 font-medium">Typical range in {city.stateAbbr}</th>
                <th className="hidden px-4 py-3 font-medium md:table-cell">What it covers</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-panel">
              {tiers.map((t) => (
                <tr key={t.label}>
                  <td className="px-4 py-4 font-medium">{t.label}</td>
                  <td className="whitespace-nowrap px-4 py-4 font-semibold">
                    {formatUsd(t.low)} – {formatUsd(t.high)}
                  </td>
                  <td className="hidden px-4 py-4 text-ink-600 md:table-cell">{t.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-ink-400">
          Ranges scaled from national planning data by {city.name}&rsquo;s cost index ({city.costIndex.toFixed(2)}x). Not a contractor quote.
        </p>
      </section>

      {/* Local context */}
      <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6 md:px-10">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-panel bg-white p-6">
            <h3 className="text-lg font-semibold">Local climate &amp; housing stock</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-600">
              {city.name} sits in a {city.region.toLowerCase()} market with {city.climateZones.slice(0, 2).join(', ').toLowerCase()} conditions. Common architectural styles include {city.commonArchitecturalStyles.slice(0, 3).join(', ').toLowerCase()} — all of which affect access, materials, and labor time for {trade.label.toLowerCase()} work.
            </p>
          </div>
          <div className="rounded-2xl border border-panel bg-white p-6">
            <h3 className="text-lg font-semibold">Permits in {city.name}</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-600">
              {city.permitAuthority} handles permits for work in {city.name}. Permits add time and fees to the project; your contractor should list them clearly in the quote.
            </p>
            <a
              href={city.permitUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-block text-sm font-medium text-ink underline"
            >
              {city.permitAuthority} ↗
            </a>
          </div>
          <div className="rounded-2xl border border-panel bg-white p-6">
            <h3 className="text-lg font-semibold">Get 3 free quotes</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-600">
              Describe the job once. Naili matches you with up to 3 verified {trade.label.toLowerCase()} pros serving {city.name}. No lead fees, no bidding.
            </p>
            <Link
              href="/get-quotes"
              className="mt-3 inline-block rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-canvas-50"
            >
              Request quotes
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6 md:px-10">
        <h2 className="text-2xl font-bold md:text-3xl">{trade.label} costs in {city.name}: FAQ</h2>
        <div className="mt-6 space-y-4">
          {faqs.map((f) => (
            <div key={f.question} className="rounded-2xl border border-panel bg-white p-5">
              <h3 className="font-semibold">{f.question}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-600">{f.answer}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Links */}
      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6 md:px-10">
        <div className="grid gap-8 md:grid-cols-2">
          <div>
            <h2 className="text-lg font-semibold">Other costs in {city.name}</h2>
            <ul className="mt-3 grid grid-cols-2 gap-2 text-sm">
              {relatedTrades.map((t) => (
                <li key={t.slug}>
                  <Link href={tradeCostPath(city.slug, t.slug)} className="text-ink-600 underline hover:text-ink">
                    {t.label} cost
                  </Link>
                </li>
              ))}
            </ul>
            <Link href={`/cities/${city.slug}`} className="mt-4 inline-block text-sm font-medium underline">
              Full {city.name} renovation guide →
            </Link>
          </div>
          <div>
            <h2 className="text-lg font-semibold">{trade.label} cost in other cities</h2>
            <ul className="mt-3 grid grid-cols-2 gap-2 text-sm">
              {otherCities.map((c) => (
                <li key={c.slug}>
                  <Link href={tradeCostPath(c.slug, trade.slug)} className="text-ink-600 underline hover:text-ink">
                    {c.name}, {c.stateAbbr}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-4 text-sm font-medium">
              <Link href={`/services/${trade.slug}`} className="underline">
                {trade.label} services →
              </Link>
              {guideSlug && (
                <Link href={`/blog/${guideSlug}`} className="underline">
                  Full {trade.label.toLowerCase()} cost guide →
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
