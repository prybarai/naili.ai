"use client";

// CCPA/CPRA data deletion request form. Posts to /api/data-deletion.
// Honest feedback on every outcome, including the manual-action fallback.

import { useState } from "react";
import { Loader2, CheckCircle2 } from "lucide-react";

export default function DataDeletionForm() {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [scope, setScope] = useState("all");
  const [confirm, setConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ message: string; note?: string } | null>(null);
  const [error, setError] = useState("");

  async function submit() {
    setError("");
    setResult(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/data-deletion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          phone: phone.replace(/\D/g, "") || null,
          scope,
          confirm,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not submit your request.");
      setResult(json);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
        <div className="flex items-center gap-2 font-semibold text-emerald-700">
          <CheckCircle2 className="h-5 w-5" /> Request received
        </div>
        <p className="mt-2 text-sm text-emerald-800">{result.message}</p>
        {result.note === "request_received_manual_action" && (
          <p className="mt-2 text-xs text-emerald-700">
            Note: the deletion-request database isn&apos;t live yet, so this was logged for manual
            processing. We&apos;ll confirm by email within 30 days.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="mt-8 rounded-2xl border border-hairline bg-canvas-50 p-6 shadow-soft">
      <h3 className="font-display text-xl tracking-tight text-ink mb-4">Submit a deletion request</h3>

      <div className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-600">Email on file *</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@email.com"
            className="w-full rounded-xl border border-hairline bg-white px-4 py-3 text-base text-ink placeholder:text-ink-400 focus:border-ink/30 focus:outline-none focus:ring-2 focus:ring-ink/10"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-600">Phone (optional)</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Helps us match your records"
            className="w-full rounded-xl border border-hairline bg-white px-4 py-3 text-base text-ink placeholder:text-ink-400 focus:border-ink/30 focus:outline-none focus:ring-2 focus:ring-ink/10"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-600">Scope</label>
          <select
            value={scope}
            onChange={(e) => setScope(e.target.value)}
            className="w-full rounded-xl border border-hairline bg-white px-4 py-3 text-base text-ink focus:border-ink/30 focus:outline-none focus:ring-2 focus:ring-ink/10"
          >
            <option value="all">All my personal data</option>
            <option value="homeowner_projects">Only my homeowner projects / leads</option>
            <option value="contractor_profile">Only my contractor profile</option>
            <option value="otp_codes">Only my verification/OTP records</option>
          </select>
        </div>
        <label className="flex items-start gap-3 rounded-xl border border-hairline bg-white p-4 cursor-pointer">
          <input type="checkbox" checked={confirm} onChange={(e) => setConfirm(e.target.checked)} className="mt-0.5 h-4 w-4 accent-ink" />
          <span className="text-sm text-ink-600">
            I understand deletion is permanent and irreversible, and that it may remove my request from the
            contractor matching queue.
          </span>
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          onClick={submit}
          disabled={!email || !confirm || submitting}
          className="w-full rounded-xl bg-ink px-6 py-3.5 text-base font-semibold text-canvas-50 transition hover:opacity-90 disabled:opacity-40"
        >
          {submitting ? (<><Loader2 className="mr-2 inline h-4 w-4 animate-spin" />Submitting…</>) : "Submit deletion request"}
        </button>
      </div>
    </div>
  );
}
