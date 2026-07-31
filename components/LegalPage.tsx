import Nav from "@/components/Nav";
import Footer from "@/components/Footer";

// Shared layout for legal / compliance pages. Consistent structure, mobile-first,
// clean typography. `attorneyReview` renders an amber banner flagging the page
// still needs attorney sign-off before launch (never pretend it's cleared).

export default function LegalPage({
  title,
  updated,
  children,
  attorneyReview = false,
}: {
  title: string;
  updated: string;
  children: React.ReactNode;
  attorneyReview?: boolean;
}) {
  return (
    <div className="relative z-10 min-h-screen bg-canvas">
      <Nav />
      <section className="px-6 pb-16 pt-32 md:px-10 md:pt-40">
        <div className="mx-auto max-w-3xl">
          <h1 className="font-display text-4xl tracking-tight text-ink md:text-5xl">{title}</h1>
          <p className="mt-4 text-lg text-ink-600">Last updated: {updated}</p>

          {attorneyReview && (
            <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              <strong>Draft — attorney review required.</strong> This document has not been reviewed or
              approved by an attorney and must not go live as final until it has been. It is provided as
              a working draft only.
            </div>
          )}

          <div className="mt-12 space-y-10 text-ink-600 leading-relaxed">{children}</div>
        </div>
      </section>
      <Footer />
    </div>
  );
}
