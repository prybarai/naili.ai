import type { Metadata } from "next";
import Link from "next/link";
import {
  Check,
  X,
  ArrowRight,
  Zap,
  ShieldCheck,
  MessageSquareText,
  Star,
  Wrench,
  Layers,
} from "lucide-react";
import ForProsSignupForm from "@/components/ForProsSignupForm";
import { absoluteUrl } from "@/lib/site";
import { TRADES } from "@/lib/trades";

export const metadata: Metadata = {
  title: "For Pros — Free Leads. No Lead Fees. No Bidding. Ever. | Naili",
  description:
    "Naili sends local homeowners to verified contractors as free leads. No per-lead fees, no bidding, no credits, no contracts. You keep the job revenue — Naili earns only if you upgrade to Prybar to run the job.",
  alternates: { canonical: absoluteUrl("/for-pros") },
  openGraph: {
    url: absoluteUrl("/for-pros"),
    title: "For Pros — Free Leads. No Lead Fees. No Bidding. Ever.",
    description:
      "Get real homeowner leads for free. Naili is the anti-Angi: no per-lead fees, no bidding, no selling your lead to five competitors.",
  },
};

const COMPARISON = [
  { feature: "Cost per lead", naili: { text: "Free", good: true }, others: { text: "$30–$100+" } },
  { feature: "Lead shared with", naili: { text: "Up to 3 pros", good: true }, others: { text: "5+ competitors" } },
  { feature: "Bidding / credits required", naili: { text: "Never", good: true }, others: { text: "Often required" } },
  { feature: "Contracts / commitments", naili: { text: "None, ever", good: true }, others: { text: "Common" } },
  { feature: "Charged if job doesn't close", naili: { text: "No — it's free", good: true }, others: { text: "Yes, either way" } },
  { feature: "Refund hassle on bad leads", naili: { text: "Nothing to refund", good: true }, others: { text: "Notorious" } },
  { feature: "You keep the job revenue", naili: { text: "100%", good: true }, others: { text: "You pay to get it" } },
];

const HOW_IT_WORKS = [
  {
    icon: Zap,
    title: "Homeowner posts a job — free",
    desc: "They answer a few quick questions and verify their phone. No spam, no selling their info.",
  },
  {
    icon: Layers,
    title: "We send it to up to 3 verified pros like you",
    desc: "Matched by trade + service area + capacity. Never blasted to five competitors.",
  },
  {
    icon: MessageSquareText,
    title: "You get it on your phone, one-tap accept",
    desc: "Instant SMS with the full job detail. Accept and it's yours in one tap — no login, no app required.",
  },
  {
    icon: ShieldCheck,
    title: "Win the job, keep 100% of it",
    desc: "Quote, schedule, invoice, and follow up with Prybar if you want. The job revenue is yours.",
  },
];

const ALLOWLIST = ["Free is free.", "No per-lead fees.", "No bidding.", "No credits.", "No contracts.", "No selling your lead to 5 guys."]; // reserve

export default function ForProsPage() {
  return (
    <main className="bg-canvas-50 text-ink">
      {/* ── HERO ── */}
      <section className="relative overflow-hidden border-b border-hairline">
        <div className="mx-auto max-w-6xl px-4 pt-24 pb-16 sm:px-6 sm:pt-28 sm:pb-20 md:px-10">
          {/* kicker */}
          <p className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> The anti-Angi
          </p>
          <h1 className="mt-5 max-w-3xl font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">
            Free leads.
            <br />
            No lead fees. No bidding.
            <br />
            <span className="text-emerald-600">Ever.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-600">
            Naili sends local homeowners straight to verified contractors, free. No per-lead fees, no
            credits, no contracts, no selling your number to five competitors. You keep 100% of the job.
            The only way we make money is if you choose to upgrade to Prybar to run the job.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <a href="#signup" className="inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-7 py-4 text-base font-semibold text-canvas-50 shadow-lg transition hover:opacity-90 active:scale-95">
              Get free leads <ArrowRight className="h-4 w-4" />
            </a>
            <a href="#how" className="inline-flex items-center justify-center gap-2 rounded-xl border border-panel bg-canvas-50 px-7 py-4 text-base font-semibold text-ink-600 shadow-sm transition hover:bg-canvas-100 active:scale-95">
              How it works
            </a>
          </div>
          <p className="mt-5 text-sm text-ink-400">
            No pay-to-play. No &ldquo;premium placement.&rdquo; A lead is a lead.
          </p>
        </div>
      </section>

      {/* ── COMPARISON ── */}
      <section className="border-b border-hairline bg-canvas-50">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:px-10">
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Naili vs. the lead-selling sites
          </h2>
          <p className="mt-3 max-w-2xl text-ink-600">
            Angi, Thumbtack, and HomeAdvisor sell leads at $30–$100+ apiece, sell the same job to five
            competitors, and charge whether it closes or not. We think that&apos;s broken, so we don&apos;t do it.
          </p>
          <div className="mt-8 overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-panel">
                  <th className="py-3 pr-4 font-semibold text-ink-500"></th>
                  <th className="py-3 px-4 font-display text-base font-bold text-emerald-700">Naili</th>
                  <th className="py-3 px-4 font-semibold text-ink-500">Angi / Thumbtack / HomeAdvisor</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON.map((row) => (
                  <tr key={row.feature} className="border-b border-hairline">
                    <td className="py-3.5 pr-4 font-medium text-ink-600">{row.feature}</td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                        <Check className="h-4 w-4" /> {row.naili.text}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-ink-500">
                      <span className="inline-flex items-center gap-1.5">
                        <X className="h-4 w-4 text-red-400" /> {row.others.text}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ── THE CATCH (transparency) ── */}
      <section className="border-b border-hairline bg-graphite text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:px-10">
          <p className="text-xs font-semibold uppercase tracking-wider text-mint">Straight talk</p>
          <h2 className="mt-3 max-w-2xl font-display text-3xl font-bold tracking-tight sm:text-4xl">
            &ldquo;What&apos;s the catch?&rdquo;
          </h2>
          <p className="mt-5 max-w-3xl text-lg leading-relaxed text-white/70">
            Fair question. You&apos;ve been burned by lead sites before, and you assume there&apos;s a trap.
            Here&apos;s the whole truth:
          </p>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
              <h3 className="font-display text-lg font-bold text-mint">Leads are free. Permanently.</h3>
              <p className="mt-2 text-white/70 leading-relaxed">
                We never charge for a lead and we never will. No hidden per-lead fee, no credit system,
                no &ldquo;boost your profile&rdquo; pay-to-play. The second we charge for placement or leads,
                we become Angi — and the whole point of this is to not be Angi.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
              <h3 className="font-display text-lg font-bold text-mint">So how does Naili make money?</h3>
              <p className="mt-2 text-white/70 leading-relaxed">
                We make money when a pro upgrades to <Link href="/how-it-works" className="text-mint underline">Prybar</Link> — our
                tool for quoting, scheduling, dispatch, invoicing, AI follow-up, and review requests. You can
                see and call a lead free forever. You only pay if you want to actually run the job through Prybar.
                That&apos;s it.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
              <h3 className="font-display text-lg font-bold text-mint">No contracts. Leave anytime.</h3>
              <p className="mt-2 text-white/70 leading-relaxed">
                No commitments, no cancellation hoops, no &ldquo;term.&rdquo; You pause or leave whenever you want.
                Your reviews and your history go with you, not held hostage.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
              <h3 className="font-display text-lg font-bold text-mint">Only up to 3 pros per job.</h3>
              <p className="mt-2 text-white/70 leading-relaxed">
                A homeowner&apos;s request goes to at most three verified pros whose trade and service area
                match — not a firehose of leads to everyone within a hundred miles. Less competition, better fit.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section id="how" className="border-b border-hairline bg-canvas-50">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:px-10">
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">How it works</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((s, i) => (
              <div key={s.title} className="rounded-2xl border border-panel bg-canvas-50 p-6 shadow-sm">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <s.icon className="h-5 w-5" />
                </div>
                <p className="mt-4 text-xs font-mono uppercase tracking-wider text-ink-400">Step {i + 1}</p>
                <h3 className="mt-1 font-display text-lg font-bold text-ink">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-500">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TRADES ── */}
      <section className="border-b border-hairline bg-canvas-50">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:px-10">
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Trades we cover</h2>
          <p className="mt-3 max-w-2xl text-ink-600">
            Homeowners across these trades request free quotes through Naili. Each request is vetted,
            verified, and sent to at most three pros.
          </p>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {TRADES.map((t) => (
              <Link key={t.slug} href={`/services/${t.slug}`}
                className="group flex items-center gap-3 rounded-xl border border-panel bg-canvas-50 p-4 shadow-sm transition hover:border-ink/20 hover:shadow-md active:scale-95">
                <span className="text-2xl">{t.emoji}</span>
                <span className="font-medium text-ink-700 group-hover:text-ink">{t.shortLabel}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── SIGNUP ── */}
      <section id="signup" className="bg-canvas-100">
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 md:px-10">
          <div className="text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Get verified. Start getting free leads.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-ink-600">
              Takes about two minutes. We verify your license and insurance, then start matching you to
              homeowners in your service area.
            </p>
          </div>
          <div className="mt-8 rounded-2xl border border-panel bg-canvas-50 p-6 shadow-lg sm:p-8">
            <ForProsSignupForm />
          </div>
        </div>
      </section>
    </main>
  );
}
