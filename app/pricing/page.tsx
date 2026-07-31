import type { Metadata } from "next";
import Link from "next/link";
import { Check, ArrowRight, Home, Wrench } from "lucide-react";
import { absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Pricing — Free Quotes, Free Leads | Naili",
  description:
    "Naili pricing: free for homeowners, free leads for contractors, no lead fees or bidding ever. Naili earns only when pros upgrade to Prybar to run jobs.",
  alternates: { canonical: absoluteUrl("/pricing") },
};

export default function PricingPage() {
  return (
    <main className="bg-canvas-50 text-ink">
      <section className="mx-auto max-w-6xl px-4 pt-24 pb-16 sm:px-6 md:px-10">
        <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">Pricing that doesn&apos;t nickel-and-dime anyone</h1>
        <p className="mt-4 max-w-2xl text-lg text-ink-600">
          Free for homeowners. Free leads for contractors. The only money Naili ever makes is when a pro
          chooses to run a job through Prybar.
        </p>
      </section>

      {/* Two cards */}
      <section className="border-t border-hairline bg-canvas-50">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:px-10">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Homeowner */}
            <div className="rounded-2xl border border-panel bg-canvas-50 p-8 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink text-canvas-50"><Home className="h-5 w-5" /></div>
                <h2 className="font-display text-2xl font-bold">Homeowners</h2>
              </div>
              <p className="mt-4 text-5xl font-bold text-ink">$0</p>
              <p className="mt-1 text-ink-500">forever, no card required</p>
              <ul className="mt-6 space-y-3">
                {[
                  "Post a job and get up to 3 quotes",
                  "No spam, no selling your info",
                  "No account needed to get started",
                  "You choose who to hire, or nobody",
                ].map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-ink-700">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> {f}
                  </li>
                ))}
              </ul>
              <Link href="/get-quotes" className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-6 py-3.5 text-base font-semibold text-canvas-50 shadow-md transition hover:opacity-90 active:scale-95">
                Get free quotes <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {/* Contractor */}
            <div className="rounded-2xl border-2 border-emerald-500 bg-canvas-50 p-8 shadow-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><Wrench className="h-5 w-5" /></div>
                  <h2 className="font-display text-2xl font-bold">Contractors</h2>
                </div>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-700">Free leads</span>
              </div>
              <p className="mt-4 text-5xl font-bold text-emerald-600">$0</p>
              <p className="mt-1 text-ink-500">per lead. No lead fees. No bidding. No contracts.</p>
              <ul className="mt-6 space-y-3">
                {[
                  "Receive verified homeowner leads free",
                  "Up to 3 pros per job — less competition",
                  "One-tap accept from your phone",
                  "Keep 100% of the job revenue",
                ].map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-ink-700">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> {f}
                  </li>
                ))}
              </ul>
              <Link href="/for-pros" className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-base font-semibold text-white shadow-md transition hover:opacity-90 active:scale-95">
                Get free leads <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Prybar tiers */}
      <section className="border-t border-hairline bg-graphite text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:px-10">
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Then there&apos;s Prybar</h2>
          <p className="mt-4 max-w-2xl leading-relaxed text-white/70">
            Leads are free. To actually <em>run</em> the job — quote, schedule, dispatch, invoice, follow up —
            pros can use Prybar. Naili earns when a pro upgrades to Prybar. Free pros see and call a lead;
            paid Prybar turns a lead into a job.
          </p>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-7">
              <h3 className="font-display text-lg font-bold text-mint">Naili Free (pros)</h3>
              <p className="mt-3 text-sm text-white/70">What you get on Naili itself, free forever:</p>
              <ul className="mt-4 space-y-2.5 text-sm text-white/70">
                <li>• Receive and view matched leads</li>
                <li>• Click-to-call, add notes, mark status</li>
                <li>• Public profile with verified reviews</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-7">
              <h3 className="font-display text-lg font-bold text-mint">Prybar (optional upgrade)</h3>
              <p className="mt-3 text-sm text-white/70">Run the job — see <Link href="/how-it-works" className="text-mint underline">Prybar</Link> for current plans and pricing:</p>
              <ul className="mt-4 space-y-2.5 text-sm text-white/70">
                <li>• Quotes &amp; estimates</li>
                <li>• Scheduling &amp; dispatch</li>
                <li>• Invoicing &amp; payments</li>
                <li>• AI SMS follow-up &amp; review requests</li>
              </ul>
            </div>
          </div>
          <p className="mt-8 text-xs text-white/40">
            Prybar pricing is published and managed by Prybar. Naili never charges for leads or placement —
            the wedge that makes this whole thing different from Angi holds.
          </p>
        </div>
      </section>
    </main>
  );
}
