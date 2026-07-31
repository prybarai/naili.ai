import type { Metadata } from "next";
import Link from "next/link";
import { Home, Wrench, ArrowRight } from "lucide-react";
import { absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "How It Works — Homeowners & Contractors | Naili",
  description:
    "How Naili works for homeowners — get up to 3 free quotes with no spam — and how it works for contractors — get verified and receive free leads with no fees or bidding.",
  alternates: { canonical: absoluteUrl("/how-it-works") },
};

export default function HowItWorksPage() {
  return (
    <main className="bg-canvas-50 text-ink">
      <section className="mx-auto max-w-6xl px-4 pt-24 pb-16 sm:px-6 md:px-10">
        <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">How Naili works</h1>
        <p className="mt-4 max-w-2xl text-lg text-ink-600">
          One marketplace, two sides. Homeowners get real quotes without spam. Contractors get real
          leads without fees. Here&apos;s each side.
        </p>
      </section>

      {/* Homeowners */}
      <section className="border-t border-hairline bg-canvas-50">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:px-10">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink text-canvas-50"><Home className="h-5 w-5" /></div>
            <h2 className="font-display text-2xl font-bold sm:text-3xl">For homeowners</h2>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[
              { t: "Post your job — free, in under 60 seconds", d: "Tell us what you need, add a photo if you have one, and verify it\u2019s really you. No account needed to get started." },
              { t: "Get matched to up to 3 verified pros", d: "We send your request to at most three local pros whose trade and service area match. Never more, never sold to five competitors." },
              { t: "Compare and choose", d: "Pros reach out with quotes. You compare real local options and pick who to work with. You\u2019re never locked in." },
            ].map((c) => (
              <div key={c.t} className="rounded-2xl border border-panel bg-canvas-50 p-6 shadow-sm">
                <h3 className="font-display text-lg font-bold">{c.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-500">{c.d}</p>
              </div>
            ))}
          </div>
          <div className="mt-8">
            <Link href="/get-quotes" className="inline-flex items-center gap-2 rounded-xl bg-ink px-6 py-3.5 text-base font-semibold text-canvas-50 shadow-md transition hover:opacity-90 active:scale-95">
              Get free quotes <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Contractors */}
      <section className="border-t border-hairline bg-graphite text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:px-10">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-mint text-graphite"><Wrench className="h-5 w-5" /></div>
            <h2 className="font-display text-2xl font-bold sm:text-3xl">For contractors</h2>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[
              { t: "Sign up and get verified", d: "Tell us your trades, service area, license, and insurance. We verify and approve you before you get any leads." },
              { t: "Receive free leads, one tap to accept", d: "Every new lead hits your phone by SMS with full job detail. Accept in one tap — no login, no app, no bidding." },
              { t: "Win the job, keep 100% of it", d: "Quote, schedule, invoice, and follow up with Prybar if you choose. Leads are free; you keep all job revenue." },
            ].map((c) => (
              <div key={c.t} className="rounded-2xl border border-white/10 bg-white/5 p-6">
                <h3 className="font-display text-lg font-bold text-mint">{c.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/70">{c.d}</p>
              </div>
            ))}
          </div>
          <div className="mt-8">
            <Link href="/for-pros" className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-base font-semibold text-graphite shadow-md transition hover:opacity-90 active:scale-95">
              Get free leads <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Prybar tie-in */}
      <section className="border-t border-hairline bg-canvas-100">
        <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 md:px-10">
          <h2 className="font-display text-2xl font-bold sm:text-3xl">What about Prybar?</h2>
          <p className="mt-4 text-lg leading-relaxed text-ink-600">
            Prybar is Naili&apos;s contractor platform — the optional upgrade you use to actually run the job.
            Free pros see and call a lead any time. Paid Prybar adds quoting, scheduling, dispatch,
            invoicing, AI SMS follow-up, and automatic review requests. Naili makes money only when you
            choose to run a job through Prybar. Leads stay free forever.
          </p>
        </div>
      </section>
    </main>
  );
}
