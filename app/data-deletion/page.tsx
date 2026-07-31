import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import DataDeletionForm from "@/components/DataDeletionForm";

export const metadata: Metadata = {
  title: "Data Deletion Request — Naili",
  description: "Request deletion of your personal data under CCPA/CPRA. Naili never sells your data.",
  robots: { index: false },
};

export default function DataDeletionPage() {
  return (
    <LegalPage title="Data Deletion Request" updated="July 2026" attorneyReview>
      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">Your rights</h2>
        <p>
          Naili is committed to the California Consumer Privacy Act (CCPA) and California Privacy Rights
          Act (CPRA). You may request that we delete the personal information we hold about you. We will
          process verified requests within 30 days and confirm by email.
        </p>
        <p className="mt-3">
          Note: deleting a homeowner lead also removes you from our contractor matching queue — matched
          pros will no longer be able to reach you through Naili, and any records already delivered to a
          matched pro before deletion are outside our control (they are governed by that pro&apos;s own
          privacy practices).
        </p>
      </section>

      <DataDeletionForm />

      <section>
        <h2 className="font-display text-2xl tracking-tight text-ink mb-3">What happens next</h2>
        <ol className="list-decimal space-y-2 pl-5">
          <li>We verify the request belongs to you (by the email on file).</li>
          <li>We delete or de-identify your personal information across our systems.</li>
          <li>We confirm completion by email within 30 days.</li>
          <li>We retain only what the law requires (e.g. records of the deletion request itself for audit).</li>
        </ol>
      </section>
    </LegalPage>
  );
}
