import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Cookie Policy — Naili",
  description: "How Naili uses cookies and similar technologies.",
  robots: { index: false },
};

export default function CookiePolicyPage() {
  return (
    <LegalPage title="Cookie Policy" updated="July 2026" attorneyReview>
      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">1. What we use</h2>
        <p>
          Naili uses only <strong>essential</strong> cookies and tokens by default — the ones needed to
          keep you signed in and the site functioning (for example, your Supabase session token and
          anti-CSRF protections). These cannot be turned off.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">2. Non-essential tracking</h2>
        <p>
          We use privacy-respecting analytics (product analytics, error monitoring) to understand usage and
          fix issues. Where any non-essential analytics or advertising cookies are used, we ask for your
          consent first via a cookie banner, and you can withdraw consent at any time.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">3. Managing cookies</h2>
        <p>
          You can control cookies in your browser settings — blocking or deleting them may affect sign-in
          and some features. For more, see our{" "}
          <a href="/privacy" className="font-medium text-sand-dark hover:text-sand">Privacy Policy</a>.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">4. Contact</h2>
        <p>privacy@naili.ai</p>
      </section>
    </LegalPage>
  );
}
