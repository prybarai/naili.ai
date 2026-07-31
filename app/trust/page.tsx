import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, BadgeCheck, FileCheck2, Star, Lock, ArrowRight } from "lucide-react";
import { absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Trust & Safety — How We Verify Pros | Naili",
  description:
    "How Naili verifies contractors — license checks, insurance on file, and reviews from real completed jobs only. No fake reviews, ever.",
  alternates: { canonical: absoluteUrl("/trust") },
};

export default function TrustPage() {
  return (
    <main className="bg-canvas-50 text-ink">
      <section className="mx-auto max-w-6xl px-4 pt-24 pb-16 sm:px-6 md:px-10">
        <p className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-700">
          <ShieldCheck className="h-3.5 w-3.5" /> Trust &amp; safety
        </p>
        <h1 className="mt-5 max-w-3xl font-display text-4xl font-bold tracking-tight sm:text-5xl">
          We verify pros. We don&apos;t fake numbers.
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-600">
          The whole point of a marketplace is that both sides can trust it. Here&apos;s exactly how we
          earn that trust — and where we refuse to cut corners.
        </p>
      </section>

      <section className="border-t border-hairline bg-canvas-50">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:px-10">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-panel bg-canvas-50 p-7 shadow-sm">
              <BadgeCheck className="h-7 w-7 text-emerald-600" />
              <h2 className="mt-4 font-display text-xl font-bold">License verification</h2>
              <p className="mt-2 leading-relaxed text-ink-600">
                Every pro must submit a license number and state. Where a public registry exists, we check
                it automatically. Where it doesn&apos;t, a real person reviews the paperwork. Pros with an
                expired, invalid, or unverifiable license never receive leads and never appear publicly.
              </p>
            </div>
            <div className="rounded-2xl border border-panel bg-canvas-50 p-7 shadow-sm">
              <FileCheck2 className="h-7 w-7 text-emerald-600" />
              <h2 className="mt-4 font-display text-xl font-bold">Insurance on file</h2>
              <p className="mt-2 leading-relaxed text-ink-600">
                Every pro uploads proof of current insurance. We track expiry dates and automatically flag
                a pro the moment coverage lapses — they&apos;re paused from receiving leads until it&apos;s renewed.
              </p>
            </div>
            <div className="rounded-2xl border border-panel bg-canvas-50 p-7 shadow-sm">
              <Star className="h-7 w-7 text-emerald-600" />
              <h2 className="mt-4 font-display text-xl font-bold">Reviews from real jobs only</h2>
              <p className="mt-2 leading-relaxed text-ink-600">
                A review can only show a &ldquo;verified job&rdquo; badge if it&apos;s tied to a real job that came
                through Naili and was actually completed. We never import paid or purchased reviews, and we
                never fabricate ratings. If a pro has no reviews yet, it says so — we don&apos;t pad the number.
              </p>
            </div>
            <div className="rounded-2xl border border-panel bg-canvas-50 p-7 shadow-sm">
              <Lock className="h-7 w-7 text-emerald-600" />
              <h2 className="mt-4 font-display text-xl font-bold">Your info stays yours</h2>
              <p className="mt-2 leading-relaxed text-ink-600">
                We send your request to at most three pros — never a data feed, never sold. Consent for
                calls and texts is explicit and stored with a timestamp and IP. Reply STOP to opt out of
                texts at any time. You can delete your data on request.
              </p>
            </div>
          </div>

          <div className="mt-10 rounded-2xl border border-amber-200 bg-amber-50 p-6">
            <h3 className="font-display text-lg font-bold text-amber-800">A note on what&apos;s real</h3>
            <p className="mt-2 text-sm leading-relaxed text-amber-800/90">
              You&apos;ll notice we don&apos;t show big contractor counts, job volumes, or &ldquo;as seen in&rdquo; logos.
              That&apos;s deliberate. We&apos;d rather show an honest &ldquo;getting started in your area&rdquo; than inflate
              numbers that get found out. Trust compounds over time — we&apos;re building it the slow way.
            </p>
          </div>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/for-pros" className="inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-6 py-3.5 text-base font-semibold text-canvas-50 shadow-md transition hover:opacity-90 active:scale-95">
              I&apos;m a pro — get verified <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/get-quotes" className="inline-flex items-center justify-center gap-2 rounded-xl border border-panel bg-canvas-50 px-6 py-3.5 text-base font-semibold text-ink-600 shadow-sm transition hover:bg-canvas-100 active:scale-95">
              I&apos;m a homeowner — get quotes
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
