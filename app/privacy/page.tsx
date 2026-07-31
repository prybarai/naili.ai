import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy — Naili",
  description: "How Naili handles data for homeowners and contractors. We never sell your data.",
  robots: { index: false },
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="July 2026" attorneyReview>
      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">Who Naili is</h2>
        <p>
          Naili is a two-sided marketplace that helps homeowners get free quotes from local pros, and
          helps contractors get leads — free, with no lead fees. We connect the two. This policy explains
          what we collect from each side and how we use it.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">The short version</h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>We do not sell your personal information. Period.</li>
          <li>Homeowner leads are shared only with the 3 matched pros who respond, not sold to a list.</li>
          <li>SMS is opt-in and you can reply STOP anytime.</li>
          <li>Contractor business info is shown publicly (only after verification); personal contact stays private.</li>
          <li>You can request deletion under CCPA/CPRA at any time.</li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">What we collect — homeowners</h2>
        <p>When you request quotes, we collect: your name, email, phone, project location (ZIP/address), the trade and job details (including qualifying answers and photos you upload), your timeline and budget, and SMS consent records.</p>
        <h3 className="font-semibold text-ink mt-4 mb-1">TCPA / SMS consent</h3>
        <p>
          We only send you SMS from matched pros if you checked the consent box. We store the consent text,
          timestamp, and IP for each request. You can reply <strong>STOP</strong> to any SMS to opt out of
          all messages, or <strong>HELP</strong> for help. Consent is never bundled with anything else.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">What we collect — contractors</h2>
        <p>
          When you sign up we collect: your business name, contact info, trades, service area (ZIPs/radius),
          license number and state, insurance certificate, crew size, capacity, and notification preferences.
          Once you&apos;re verified, your business name, trades, service area, and verified reviews appear
          publicly. Your personal phone/email are never shown publicly.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">How we share data</h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li><strong>Matched pros:</strong> When a homeowner submits a request, up to 3 verified pros matched to it see the job details. Contact info is released to a pro only after they accept the lead.</li>
          <li><strong>Prybar:</strong> We integrate with Prybar (our quoting/scheduling platform). Lead details land in Prybar so the winning pro can quote, schedule, and invoice the job. Source attribution &quot;naili&quot; is recorded.</li>
          <li><strong>Service providers:</strong> Hosting (Supabase), analytics, and error monitoring. We do not sell data to data brokers or ad networks.</li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">Analytics & cookies</h2>
        <p>
          We use privacy-respecting analytics to understand usage. We use only essential cookies/tokens by
          default; any non-essential tracking requires your consent via a cookie banner. See our{" "}
          <a href="/cookies" className="font-medium text-sand-dark hover:text-sand">Cookie Policy</a>.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">Your rights (CCPA/CPRA)</h2>
        <p>
          Residents of California and other jurisdictions with privacy laws may request access, correction,
          or deletion of their personal information. We process verified requests within 30 days.
        </p>
        <p className="mt-2">
          <a href="/data-deletion" className="font-medium text-sand-dark hover:text-sand">Submit a data deletion request →</a>
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">Contact</h2>
        <p>
          privacy@naili.ai
        </p>
      </section>
    </LegalPage>
  );
}
