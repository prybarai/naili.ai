import type { Metadata } from "next";
import Link from "next/link";
import { absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "FAQ — Honest Answers | Naili",
  description:
    "Why is Naili free? Will I get spam calls? How many pros contact me? How does Naili make money? Straight answers about how the marketplace works.",
  alternates: { canonical: absoluteUrl("/faq") },
};

const FAQS = [
  {
    q: "Why is Naili free? What\u2019s the catch?",
    a: "For homeowners, posting a job is free — that\u2019s how we attract real demand. For contractors, leads are free — that\u2019s the whole point. Naili makes money only when a contractor chooses to upgrade to Prybar to actually run the job (quoting, scheduling, invoicing). We never charge for a lead and we never will; the second we do, we become Angi. There is no catch: leads are the free top of the funnel, and Prybar is how we get paid.",
  },
  {
    q: "Will I get spam calls or texted constantly?",
    a: "No. Your request goes to at most three local verified pros whose trade and service area match — never a data feed, never sold. You\u2019re asked for explicit consent before any pro can contact you, and that consent is stored with a timestamp. You can reply STOP to opt out of texts anytime, and you can close your request the moment you\u2019ve hired someone.",
  },
  {
    q: "How many pros will contact me?",
    a: "We send your job to a maximum of three pros. That cap is a promise we make loudly — it means you get a focused shortlist instead of being hounded, and pros don\u2019t get their lead blown up by five competitors.",
  },
  {
    q: "How does Naili make money?",
    a: "Contractors get leads free. They see and call a lead at no cost. When a contractor wants to run the job for real — send a quote, schedule a visit, invoice the finished work, follow up automatically — they can pay for Prybar. That\u2019s our only revenue. No lead fees, no placement fees, no advertising upsells.",
  },
  {
    q: "Are the pros actually verified?",
    a: "Yes. Every pro submits a license number and proof of insurance. We check licenses against public registries where they exist and manually review otherwise. Insurance expiry is tracked and a pro is paused the moment coverage lapses. Unverified pros never receive leads and never appear publicly. See our trust page for details.",
  },
  {
    q: "Are reviews real?",
    a: "Only reviews tied to a real Naili-sourced job that was actually completed can show a \u201cverified job\u201d badge. We never import or fabricate reviews. If a pro has no reviews yet, we show that honestly instead of padding.",
  },
  {
    q: "Do I need an account to get quotes?",
    a: "No. You can start a request without an account. You\u2019ll just verify your phone number so we know you\u2019re real before sending your job to pros — that single step is what keeps the lead quality high enough that pros trust it.",
  },
  {
    q: "Is Naili a party to my contract with a contractor?",
    a: "No. Naili facilitates introductions only. We don\u2019t perform work, and we\u2019re not a party to any agreement between you and a contractor. Always get a written contract yourself before work begins.",
  },
  {
    q: "Can I close my request after I\u2019ve hired someone?",
    a: "Yes. You get a \u201cmanage my request\u201d link after you post. Use it to close the request so pros stop contacting you, and so we know the job is done.",
  },
  {
    q: "What if no pro responds to my job?",
    a: "If no pro accepts within a short window we tell you honestly rather than letting it sit. You can widen your timeline or budget, and we keep it updated. We won\u2019t pretend there\u2019s demand where there isn\u2019t.",
  },
];

const FAQ_JSONLD = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQS.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
};

export default function FaqPage() {
  return (
    <main className="bg-canvas-50 text-ink">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(FAQ_JSONLD) }} />
      <section className="mx-auto max-w-3xl px-4 pt-24 pb-16 sm:px-6 md:px-10">
        <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">Frequently asked questions</h1>
        <p className="mt-4 text-lg text-ink-600">The honest answers, including the awkward ones.</p>
        <div className="mt-10 space-y-4">
          {FAQS.map((f) => (
            <details key={f.q} className="group rounded-2xl border border-panel bg-canvas-50 shadow-sm open:shadow-md">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-5 font-display text-base font-bold sm:text-lg">
                {f.q}
                <span className="shrink-0 text-ink-400 transition-transform group-open:rotate-45">+</span>
              </summary>
              <div className="px-6 pb-6 text-ink-600 leading-relaxed">{f.a}</div>
            </details>
          ))}
        </div>
        <div className="mt-12 flex flex-col gap-3 sm:flex-row">
          <Link href="/get-quotes" className="inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-6 py-3.5 text-base font-semibold text-canvas-50 shadow-md transition hover:opacity-90 active:scale-95">Get free quotes</Link>
          <Link href="/for-pros" className="inline-flex items-center justify-center gap-2 rounded-xl border border-panel bg-canvas-50 px-6 py-3.5 text-base font-semibold text-ink-600 shadow-sm transition hover:bg-canvas-100 active:scale-95">I&apos;m a pro</Link>
        </div>
      </section>
    </main>
  );
}
