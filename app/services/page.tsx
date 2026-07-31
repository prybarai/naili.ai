import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { TRADES } from "@/lib/trades";
import { absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Home Services — Get Free Quotes from Verified Pros | Naili",
  description:
    "Find and hire a verified local pro for HVAC, plumbing, electrical, roofing, remodeling, and more. Post your job free and get up to 3 quotes — no spam.",
  alternates: { canonical: absoluteUrl("/services") },
};

export default function ServicesIndexPage() {
  return (
    <main className="bg-canvas-50 text-ink">
      <section className="mx-auto max-w-6xl px-4 pt-24 pb-12 sm:px-6 md:px-10">
        <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">Home services</h1>
        <p className="mt-4 max-w-2xl text-lg text-ink-600">
          Pick your project. Post it free. Get matched to up to 3 verified local pros — no spam, no selling
          your info.
        </p>
      </section>
      <section className="border-t border-hairline bg-canvas-50">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:px-10">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TRADES.map((t) => (
              <Link key={t.slug} href={`/services/${t.slug}`}
                className="group flex flex-row items-start gap-4 rounded-2xl border border-panel bg-canvas-50 p-6 shadow-sm transition hover:border-ink/20 hover:shadow-md active:scale-[0.98]">
                <span className="text-3xl">{t.emoji}</span>
                <div>
                  <h2 className="font-display text-lg font-bold text-ink group-hover:text-emerald-700">{t.label}</h2>
                  <p className="mt-1 text-sm text-ink-500">{t.tagline}</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-emerald-700">
                    Get free quotes <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
