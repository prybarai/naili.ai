"use client";

// Admin console — verification queue, quarantined leads, and the
// Naili → Prybar attribution funnel (the single KPI for the business).
// All data comes from /api/admin/* (Bearer NAILI_ADMIN_TOKEN). When the
// schema isn't live, shows an honest "not live yet" state.

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Loader2,
  ShieldCheck,
  AlertTriangle,
  TrendingUp,
  Lock,
  RefreshCw,
} from "lucide-react";

interface Funnel {
  lead_created: number;
  matched: number;
  accepted: number;
  prybar_record: number;
  prybar_activated: number;
  prybar_paid: number;
}

export default function AdminConsole() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [entered, setEntered] = useState(false);
  const [data, setData] = useState<{ available: boolean; attribution_funnel: Funnel | null; pending_verifications: number | null; quarantined_leads: number | null } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (t: string) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/overview", {
        headers: { Authorization: `Bearer ${t}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unauthorized or unavailable.");
      setData(json);
      setEntered(true);
    } catch (e: any) {
      setError(e.message);
      setEntered(false);
    } finally {
      setLoading(false);
    }
  }, []);

  if (!entered) {
    return (
      <div className="mx-auto max-w-md px-4 py-20">
        <div className="rounded-2xl border border-hairline bg-canvas-50 p-6 shadow-soft">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-canvas-100">
            <Lock className="h-6 w-6 text-ink-400" />
          </div>
          <h1 className="text-center text-xl font-bold text-ink">Admin access</h1>
          <p className="mt-2 text-center text-sm text-ink-500">Enter the admin token to view the verification queue, quarantined leads, and the attribution funnel.</p>
          <input
            type="password"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load(token)}
            placeholder="Admin token"
            className="mt-4 w-full rounded-xl border border-hairline bg-white px-4 py-3 text-center text-sm text-ink focus:border-ink/30 focus:outline-none focus:ring-2 focus:ring-ink/10"
          />
          <button
            onClick={() => load(token)}
            disabled={!token || loading}
            className="mt-3 w-full rounded-xl bg-ink px-6 py-3 text-sm font-semibold text-canvas-50 hover:opacity-90 disabled:opacity-40"
          >
            {loading ? "Checking…" : "Unlock"}
          </button>
          {error && <p className="mt-3 text-center text-sm text-red-600">{error}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">Admin console</h1>
          <p className="text-sm text-ink-500">Verification, quarantine, and the Naili → Prybar funnel.</p>
        </div>
        <button onClick={() => load(token)} className="flex items-center gap-2 rounded-lg border border-hairline px-3 py-2 text-sm text-ink-600 hover:bg-canvas-100">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </div>

      {data && data.available === false && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center">
          <AlertTriangle className="mx-auto mb-2 h-8 w-8 text-amber-600" />
          <h2 className="text-lg font-semibold text-amber-800">Marketplace schema not live yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-amber-700">
            The 007 marketplace tables (contractor_profiles, lead_matches, attribution_events, etc.)
            haven&apos;t been applied. Run <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">007_marketplace_schema.sql</code> in the Supabase SQL editor to activate the funnel, verification queue, and quarantine.
          </p>
        </div>
      )}

      {data && data.available !== false && (
        <>
          {/* Queues */}
          <div className="mb-8 grid grid-cols-2 gap-4">
            <QueueCard icon={<ShieldCheck className="h-5 w-5 text-emerald-600" />} label="Pending verifications" value={data.pending_verifications ?? 0} />
            <QueueCard icon={<AlertTriangle className="h-5 w-5 text-amber-600" />} label="Quarantined leads" value={data.quarantined_leads ?? 0} />
          </div>

          {/* Attribution funnel */}
          <h2 className="mb-3 text-lg font-semibold text-ink">Naili → Prybar attribution funnel</h2>
          {data.attribution_funnel ? (
            <div className="space-y-3">
              {(
                [
                  ["lead_created", "Leads created"],
                  ["matched", "Matched (3-pro cap)"],
                  ["accepted", "Accepted by a pro"],
                  ["prybar_record", "Landed in Prybar"],
                  ["prybar_activated", "Prybar activation"],
                  ["prybar_paid", "Paid conversion"],
                ] as [keyof Funnel, string][]
              ).map(([key, label]) => {
                const val = data.attribution_funnel![key];
                const max = Math.max(1, data.attribution_funnel!.lead_created);
                return (
                  <div key={key}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="font-medium text-ink-600">{label}</span>
                      <span className="font-bold text-ink">{val}</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-canvas-200 overflow-hidden">
                      <div className="h-full rounded-full bg-ink transition-all" style={{ width: `${(val / max) * 100}%` }} />
                    </div>
                  </div>
                );
              })}
              <p className="pt-2 text-xs text-ink-400">
                <TrendingUp className="mr-1 inline h-3.5 w-3.5" />
                Paid conversion rate = <span className="font-semibold text-ink-600">{(data.attribution_funnel.lead_created > 0 ? ((data.attribution_funnel.prybar_paid / data.attribution_funnel.lead_created) * 100).toFixed(1) : "0.0")}%</span>.
                This is the number that tells whether the business works.
              </p>
            </div>
          ) : (
            <p className="text-sm text-ink-400">No funnel data yet.</p>
          )}
        </>
      )}

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
    </div>
  );
}

function QueueCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-hairline bg-canvas-50 p-4 shadow-soft">
      <div className="flex items-center gap-2 text-ink-400">{icon}<span className="text-xs font-medium uppercase tracking-wide">{label}</span></div>
      <div className="mt-1.5 text-3xl font-bold text-ink">{value}</div>
    </div>
  );
}
