import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Contractor Agreement — Naili",
  description: "The agreement governing contractors who receive free leads through Naili.",
  robots: { index: false },
};

export default function ContractorAgreementPage() {
  return (
    <LegalPage title="Contractor Agreement" updated="July 2026" attorneyReview>
      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">1. Free leads</h2>
        <p>
          Naili provides leads to contractors at no cost. There are no per-lead fees, no bidding, no
          credits, and no subscription required to receive leads. This is a binding commitment of the
          platform. Naili monetizes through optional upgrades to Prybar (quoting, scheduling, dispatch,
          invoicing, AI follow-up), which you may choose to use or not.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">2. Verification requirements</h2>
        <p>
          To receive leads and appear publicly you must complete verification, which may include a license
          check, proof of insurance, and identity confirmation. You must keep your license and insurance
          current; they are re-checked and may be flagged if they lapse. Unverified pros never receive
          leads and never appear publicly.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">3. Conduct standards</h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Respond to matched leads promptly; accept only jobs you can actually do, and decline with a reason so we can reroute.</li>
          <li>Never contact a homeowner outside the terms of your match, or spam them with unsolicited offers.</li>
          <li>Honor quoted prices and agreed scope. Disputes between contractor and homeowner are yours to resolve.</li>
          <li>Never attempt to route homeowners off-platform to avoid Prybar use or to circumvent any term.</li>
          <li>Treat lead details (contact info, job specifics) as confidential and use them only to service the matched job.</li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">4. Reviews</h2>
        <p>
          Verified reviews are collected only from real, Naili-sourced completed jobs via Prybar&apos;s
          review-request automation. Only reviews tied to a real completed Naili job may display a
          &quot;verified job&quot; badge. You may not solicit fake reviews.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">5. Performance & matching</h2>
        <p>
          Matching ranks pros on response speed, accept rate, win rate, review score, and recency of last
          lead, with scores that decay over time. Naili reserves the right to adjust ranking to keep the
          marketplace healthy. A maximum of 3 pros is matched per homeowner request.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">6. Suspension & removal</h2>
        <p>
          Naili may suspend or remove a contractor for violating these standards, providing false
          information, failing verification, receiving substantiated complaints, or misusing the platform.
          Removal ends lead delivery; you may appeal in writing.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">7. Relationship</h2>
        <p>
          Nothing in this agreement creates an employment, agency, partnership, or joint-venture
          relationship between you and Naili. You are an independent contractor providing services to
          homeowners, not to Naili.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">8. Contact</h2>
        <p>legal@naili.ai</p>
      </section>
    </LegalPage>
  );
}
