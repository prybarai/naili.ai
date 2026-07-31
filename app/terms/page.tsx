import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Terms of Service — Naili",
  description: "Terms of using Naili's lead marketplace for homeowners and contractors.",
  robots: { index: false },
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service" updated="July 2026" attorneyReview>
      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">1. What Naili is</h2>
        <p>
          Naili operates an online marketplace that introduces homeowners to local contractors. For
          homeowners it&apos;s free to post a project and receive quotes. For contractors, receiving leads
          is free — no per-lead fees, no bidding, no credits, no commitments.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">2. Marketplace disclaimer</h2>
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-800">
          <strong>Naili facilitates introductions only.</strong> Naili does not perform work, employ or
          vet the quality of contractors&apos; workmanship beyond the verification described in our{" "}
          <a href="/trust" className="underline">Trust page</a>, and is not a party to any contract or
          agreement between a homeowner and a contractor. Any work done, quotes given, or payments made
          are solely between the homeowner and the contractor. You are responsible for your own due
          diligence and for any contract you enter into.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">3. Homeowner terms</h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Posting a project is free.</li>
          <li>By submitting, you confirm the project details are accurate and you have authority to request quotes for the property.</li>
          <li>You agree to be contacted by up to 3 matched pros (only if you gave SMS/phone consent).</li>
          <li>You can close a request once you&apos;ve hired someone to stop further contact.</li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">4. Contractor terms</h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Signing up is free; receiving leads is free with no lead fees, ever.</li>
          <li>You must pass verification (see our <a href="/contractor-agreement" className="font-medium text-sand-dark hover:text-sand">Contractor Agreement</a>) before you receive leads or appear publicly.</li>
          <li>Leads are a maximum of 3 pros per homeowner request. Do not contact the homeowner outside the terms of your match.</li>
          <li>Upgrading to Prybar to run the job (quoting, scheduling, invoicing) is optional and is how Naili makes money.</li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">5. No fabricated claims</h2>
        <p>
          Contractor profiles show only verified information and reviews from real, Naili-sourced completed
          jobs. We do not fabricate reviews, star ratings, or job counts. Anything with a &quot;verified
          job&quot; badge traces to a real completed job.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">6. Acceptable use</h2>
        <p>
          You may not use Naili to spam, harass, misrepresent your business, submit false leads, scrape
          data, or otherwise misuse the marketplace. We may suspend or remove accounts that violate these
          terms.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">7. Disclaimer of warranties & liability</h2>
        <p>
          Naili provides the marketplace &quot;as is&quot; without warranties of any kind. To the fullest
          extent permitted by law, Naili is not liable for any indirect, incidental, or consequential
          damages arising from your use of the marketplace or from any work performed by a contractor.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">8. Contact</h2>
        <p>legal@naili.ai</p>
      </section>
    </LegalPage>
  );
}
