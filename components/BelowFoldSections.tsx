'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import ProjectCounter from '@/components/ProjectCounter';
import posthog from 'posthog-js';

/* ─────────────────────────────────────────────────────────────
   Below-fold sections: How It Works, Stats, Features, 
   Testimonials, Guides, Newsletter
   ───────────────────────────────────────────────────────────── */
export default function BelowFoldSections() {
  const [showNewsletterForm, setShowNewsletterForm] = useState(false);
  const [newsletterSubmitted, setNewsletterSubmitted] = useState(false);

  return (
    <>
      {/* ═══════════ HOW IT WORKS — Numbered steps ═══════════ */}
      <div className="nl-section pb-8">
        <p className="nl-eyebrow text-center">How It Works</p>
        <h2 className="text-center text-2xl sm:text-3xl font-bold text-ink mb-8">
          From photo to renovation plan in minutes
        </h2>
        <div className="grid gap-6 sm:grid-cols-4">
          {[
            { step: '1', emoji: '📸', title: 'Upload a Photo', desc: 'Snap a picture of the room or outdoor space.' },
            { step: '2', emoji: '🎯', title: 'Choose Your Scope', desc: 'Tell us your ZIP, style, and quality level.' },
            { step: '3', emoji: '🤖', title: 'AI Analyzes Everything', desc: 'Naili estimates costs, lists materials, and generates concepts.' },
            { step: '4', emoji: '📋', title: 'Get Your Plan', desc: 'Full estimate + materials + design concepts in one page.' },
          ].map((item) => (
            <div key={item.step} className="text-center">
              <div className="nl-step mx-auto">{item.step}</div>
              <h3 className="font-semibold text-ink mb-1">{item.title}</h3>
              <p className="text-sm text-ink-500">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Decorative section break */}
      <div className="nl-image-break">
        <div className="h-48 sm:h-56 bg-gradient-to-r from-sand/10 via-sand-light/20 to-mint/10 rounded-[2rem] flex items-center justify-center">
          <div className="text-center">
            <span className="text-4xl block mb-2">🏠</span>
            <p className="text-sm text-ink-400 italic">Your renovation, visualized</p>
          </div>
        </div>
      </div>

      {/* ═══════════ STATS — Gradient text ═══════════ */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <div className="nl-stat">
          <div className="nl-gradient-text nl-stat__value">20</div>
          <p className="nl-stat__label">Trades Covered</p>
        </div>
        <ProjectCounter />
        <div className="nl-stat">
          <div className="nl-gradient-text nl-stat__value">Free</div>
          <p className="nl-stat__label">To Get Started</p>
        </div>
        <div className="nl-stat">
          <div className="nl-gradient-text nl-stat__value">Real</div>
          <p className="nl-stat__label">Local Pricing</p>
        </div>
      </div>

      {/* ═══════════ FEATURES — Card grid ═══════════ */}
      <div className="grid gap-4 sm:grid-cols-3 mb-8">
        {[
          { emoji: '🧠', title: 'Smart Cost Engine', desc: 'Real, data-backed estimates for any renovation — not generic averages. Powered by local pricing across 50+ categories.' },
          { emoji: '🎨', title: 'Design Concepts', desc: 'See AI-generated before-and-after concepts of your specific space. Visualize your dream renovation before spending a dime.' },
          { emoji: '📦', title: 'Materials & Brief', desc: 'Get a complete project brief with material list, step-by-step scope, and everything you need to hire or DIY.' },
        ].map((card) => (
          <div key={card.title} className="nl-card text-center">
            <div className="text-3xl mb-3">{card.emoji}</div>
            <h3 className="font-bold text-ink mb-1">{card.title}</h3>
            <p className="text-sm text-ink-500 leading-relaxed">{card.desc}</p>
          </div>
        ))}
      </div>

      {/* ═══════════ MARKETPLACE — honest dual-audience section ═══════════ */}
      <div className="mb-12">
        <p className="nl-eyebrow text-center">Two-sided marketplace</p>
        <h2 className="text-center text-2xl sm:text-3xl font-bold text-ink mb-2">Quotes for homeowners. Leads for pros.</h2>
        <p className="text-center text-sm text-ink-500 mb-8 max-w-lg mx-auto">
          One marketplace built so both sides win — no spam, no lead fees, no bait-and-switch.
        </p>
        <div className="grid gap-5 sm:grid-cols-2 max-w-4xl mx-auto">
          <div className="rounded-[1.5rem] border border-panel bg-canvas-50 p-6 shadow-soft">
            <div className="text-3xl mb-3">🏠</div>
            <h3 className="font-bold text-ink mb-1">For homeowners</h3>
            <p className="text-sm text-ink-500 leading-relaxed mb-4">
              Post your job free, get up to 3 quotes from verified local pros. Never sold, never spammed.
            </p>
            <Link href="/get-quotes" className="inline-flex items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-canvas-50 transition hover:opacity-90">Get free quotes →</Link>
          </div>
          <div className="rounded-[1.5rem] border-2 border-emerald-500 bg-canvas-50 p-6 shadow-soft">
            <div className="text-3xl mb-3">🔧</div>
            <h3 className="font-bold text-ink mb-1">For contractors</h3>
            <p className="text-sm text-ink-500 leading-relaxed mb-4">
              Free leads. No lead fees, no bidding, no credits, no contracts — and you keep 100% of the job.
            </p>
            <Link href="/for-pros" className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90">Get free leads →</Link>
          </div>
        </div>
      </div>

      {/* ═══════════ GUIDES — Zone cards linking to blog ═══════════ */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div><p className="nl-eyebrow">Renovation Guides</p><h2 className="font-bold text-lg text-ink">What you need to know</h2></div>
          <Link href="/blog" className="text-xs text-ink-500 hover:text-ink transition-colors">View all 15+ guides →</Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { slug: 'kitchen-remodel-cost', name: 'Kitchen Renovation Costs', desc: 'What to expect for a full kitchen remodel in 2026 — from budget to premium.' },
            { slug: 'bathroom-remodel-cost', name: 'Bathroom Remodel Guide', desc: 'Step-by-step walkthrough of a bathroom renovation.' },
            { slug: 'flooring-cost', name: 'Flooring Cost Guide', desc: 'Hardwood, tile, LVP, and carpet — what each costs per square foot.' },
            { slug: 'roof-replacement-cost', name: 'Roof Replacement Costs', desc: 'Asphalt, metal, tile — what a new roof costs for your home.' },
            { slug: 'hvac-replacement-cost', name: 'HVAC Replacement Budget', desc: 'Furnace, AC, heat pump — complete system pricing and lifespan.' },
            { slug: 'basement-finishing-cost', name: 'Basement Finishing Guide', desc: 'Waterproofing, finishing, and adding living space below grade.' },
          ].map((guide) => (
            <Link key={guide.slug} href={`/blog/${guide.slug}`} className="nl-zone">
              <div className="nl-zone__name">{guide.name}</div>
              <p className="text-sm text-ink-500">{guide.desc}</p>
            </Link>
          ))}
        </div>
      </div>

      {/* ═══════════ CALCULATORS + CITY GUIDES ═══════════ */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div><p className="nl-eyebrow">Free Tools</p><h2 className="font-bold text-lg text-ink">Renovation calculators & city guides</h2></div>
          <Link href="/calculators" className="text-xs text-ink-500 hover:text-ink transition-colors">Try calculators →</Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Link href="/calculators" className="nl-zone">
            <div className="nl-zone__name">💰 Quick Cost Estimator</div>
            <p className="text-sm text-ink-500">Ballpark any renovation by category, square footage, and quality level.</p>
          </Link>
          <Link href="/calculators" className="nl-zone">
            <div className="nl-zone__name">📈 ROI Calculator</div>
            <p className="text-sm text-ink-500">See typical resale value recoup rates for kitchens, baths, roofing, and more.</p>
          </Link>
          <Link href="/cities" className="nl-zone">
            <div className="nl-zone__name">🏙️ City Cost Guides</div>
            <p className="text-sm text-ink-500">Local pricing for 50 US cities — NYC to LA, Chicago to Houston.</p>
          </Link>
        </div>
      </div>

      {/* ═══════════ NEWSLETTER ═══════════ */}
      <div className="nl-newsletter mb-8">
        <p className="nl-eyebrow">Stay Updated</p>
        <h2 className="text-xl sm:text-2xl font-bold text-ink mb-2">Renovation tips, straight to your inbox</h2>
        <p className="text-sm text-ink-500 max-w-md mx-auto mb-6">Get monthly cost trends, project ideas, and pro tips — free.</p>
        {newsletterSubmitted ? (
          <div className="flex items-center justify-center gap-2 text-sm text-mint font-semibold">
            <CheckCircle2 className="h-4 w-4" /> You&apos;re subscribed!
          </div>
        ) : (
          <form onSubmit={(e) => {
            e.preventDefault();
            const email = (e.target as HTMLFormElement).email?.value;
            if (email) { posthog.capture('naili_newsletter_signup', { email }); setNewsletterSubmitted(true); setShowNewsletterForm(false); }
          }}>
            {showNewsletterForm ? (
              <div className="flex gap-2 max-w-sm mx-auto flex-wrap justify-center">
                <input type="email" name="email" placeholder="your@email.com" required className="flex-1 min-w-[200px] rounded-full border border-panel bg-canvas px-4 py-2.5 text-sm text-ink outline-none focus:border-sand focus:ring-2 focus:ring-sand/20" />
                <button type="submit" className="rounded-full bg-ink text-canvas-50 px-5 py-2.5 text-sm font-semibold transition hover:opacity-90">Subscribe</button>
              </div>
            ) : (
              <button onClick={() => setShowNewsletterForm(true)} className="rounded-full bg-ink text-canvas-50 px-6 py-2.5 text-sm font-semibold transition hover:opacity-90">
                Join the list
              </button>
            )}
          </form>
        )}
      </div>
    </>
  );
}
