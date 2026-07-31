"use client";

// Contractor dashboard — new matched leads with a live response timer, full
// lead detail, accept/decline, and a performance panel. All data comes from
// /api/contractors/me (schema-gated). When matching isn't live yet, shows an
// honest "not live yet" state instead of fake data.

import { useEffect, useMemo, useState, useCallback } from "react";
import {
  Loader2,
  Phone,
  Mail,
  MapPin,
  Clock,
  CheckCircle2,
  XCircle,
  Wrench,
  ShieldCheck,
  AlertTriangle,
  Timer,
  TrendingUp,
  Star,
  Pause,
  Play,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Lead {
  match_id: string;
  rank: number;
  status: string;
  response_deadline: string | null;
  sent_at: string | null;
  matched_at: string | null;
  lead: {
    id: string;
    project_type: string | null;
    scope_summary: string | null;
    notes: string | null;
    address: string | null;
    zip_code: string | null;
    preferred_timing: string | null;
    budget_range: string | null;
    created_at: string | null;
    photo_urls: string[] | null;
  } | null;
}

interface Profile {
  id: string;
  business_name: string | null;
  contact_name: string | null;
  email: string;
  phone: string | null;
  trades: string[];
  service_zip_codes: string[];
  verification_status: string;
  license_status: string;
  insurance_status: string;
  is_active: boolean;
  paused_until: string | null;
  current_capacity: number | null;
  prybar_tier: string;
  prybar_account_id: string | null;
  response_score: number | null;
  accept_rate: number | null;
  win_rate: number | null;
  review_score: number | null;
  review_count: number | null;
  lead_count: number | null;
  accepted_count: number | null;
  won_count: number | null;
}

// Simple countdown hook for the response timer.
function useCountdown(targetIso: string | null) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!targetIso) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [targetIso]);
  if (!targetIso) return null;
  const diff = new Date(targetIso).getTime() - now;
  if (diff <= 0) return { mins: 0, secs: 0, expired: true };
  return { mins: Math.floor(diff / 60000), secs: Math.floor((diff % 60000) / 1000), expired: false };
}

const TIMING_LABEL: Record<string, string> = {
  asap: "Emergency / ASAP",
  this_week: "This week",
  within_month: "This month",
  planning_ahead: "Just planning",
};

export default function ProDashboard() {
  const [contractorId, setContractorId] = useState<string>("");
  const [data, setData] = useState<{ profile: Profile | null; leads: Lead[]; available: boolean } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [responding, setResponding] = useState<string | null>(null);
  const [declineReason, setDeclineReason] = useState<Record<string, string>>({});
  const [showDecline, setShowDecline] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const q = contractorId ? `?contractorId=${encodeURIComponent(contractorId)}` : "";
      const res = await fetch(`/api/contractors/me${q}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not load dashboard.");
      setData(json);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [contractorId]);

  useEffect(() => { load(); }, [load]);

  async function respond(matchId: string, accept: boolean) {
    setResponding(matchId);
    setError("");
    try {
      const res = await fetch(`/api/contractors/leads/${matchId}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contractorId,
          accept,
          decline_reason: accept ? undefined : (declineReason[matchId] || "Not a fit"),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not update.");
      setShowDecline(null);
      load();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setResponding(null);
    }
  }

  const activeLeads = useMemo(
    () => (data?.leads || []).filter((l) => ["pending", "sent"].includes(l.status)),
    [data]
  );
  const workedLeads = useMemo(
    () => (data?.leads || []).filter((l) => ["accepted", "won"].includes(l.status)),
    [data]
  );
  const p = data?.profile;

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-ink-400" />
      </div>
    );
  }

  // Honest "not live yet" state when schema absent
  if (data && data.available === false) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-50">
          <AlertTriangle className="h-7 w-7 text-amber-600" />
        </div>
        <h1 className="text-2xl font-bold text-ink">Your pro dashboard isn&apos;t live yet</h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-ink-500">
          The contractor matchmaking tables haven&apos;t been created in the database yet. Once the
          marketplace schema is applied, this dashboard will show your live leads, response timers,
          and performance — free, no lead fees, ever.
        </p>
        <p className="mx-auto mt-4 max-w-md text-xs text-ink-400">
          This is an honest empty state: we won&apos;t show fake leads or fake metrics. Your real data
          appears the moment matching is live.
        </p>
        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      {/* Input for contractor id (dev/onboarding bridge until Auth ↔ profiles wired) */}
      <div className="mb-6 flex flex-wrap items-center gap-2 rounded-xl border border-hairline bg-canvas-50 p-3">
        <label className="text-sm font-medium text-ink-600">Contractor ID:</label>
        <input
          value={contractorId}
          onChange={(e) => setContractorId(e.target.value)}
          placeholder="(from your account)"
          className="flex-1 min-w-[200px] rounded-lg border border-hairline bg-white px-3 py-2 text-sm text-ink focus:border-ink/30 focus:outline-none focus:ring-2 focus:ring-ink/10"
        />
        <button onClick={load} className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-canvas-50 hover:opacity-90">
          Load
        </button>
      </div>

      {error && <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {p && (
        <>
          {/* Header */}
          <div className="mb-6 rounded-2xl border border-hairline bg-canvas-50 p-5 shadow-soft">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold text-ink">{p.business_name || "Your business"}</h1>
                <p className="mt-1 text-sm text-ink-500">{p.contact_name} · {p.email}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(p.trades || []).map((t) => (
                    <span key={t} className="rounded-full bg-canvas-100 px-2.5 py-0.5 text-xs font-medium text-ink-600">{t}</span>
                  ))}
                </div>
              </div>
              <div className="text-right">
                <span className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
                  p.verification_status === "approved" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                )}>
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {p.verification_status === "approved" ? "Verified" : "Pending verification"}
                </span>
                <div className="mt-1.5 text-xs text-ink-400">Prybar tier: <span className="font-medium text-ink-600">{p.prybar_tier || "free"}</span></div>
              </div>
            </div>

            {/* Performance panel */}
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Metric icon={<TrendingUp className="h-4 w-4" />} label="Response score" value={p.response_score != null ? String(Math.round(p.response_score)) : "—"} />
              <Metric icon={<CheckCircle2 className="h-4 w-4" />} label="Accept rate" value={p.accept_rate != null ? `${Math.round(p.accept_rate)}%` : "—"} />
              <Metric icon={<Star className="h-4 w-4" />} label="Reviews" value={p.review_count ? `${p.review_score ?? "—"}★ (${p.review_count})` : "—"} />
              <Metric icon={<Wrench className="h-4 w-4" />} label="Leads won" value={p.won_count != null ? String(p.won_count) : "—"} />
            </div>
          </div>

          {/* Active leads */}
          <h2 className="mb-3 text-lg font-semibold text-ink">New leads</h2>
          {activeLeads.length === 0 ? (
            <div className="rounded-2xl border border-hairline bg-canvas-50 p-8 text-center text-sm text-ink-500">
              No active leads right now. You&apos;ll get an instant SMS + email when a new match lands — and a one-tap accept link.
            </div>
          ) : (
            <div className="space-y-3">
              {activeLeads.map((l) => <LeadCard key={l.match_id} lead={l} responding={responding === l.match_id} showDecline={showDecline === l.match_id} setShowDecline={setShowDecline} declineReason={declineReason[l.match_id] || ""} setDeclineReason={(v) => setDeclineReason((m) => ({ ...m, [l.match_id]: v }))} onRespond={(a) => respond(l.match_id, a)} />)}
            </div>
          )}

          {/* Worked leads */}
          {workedLeads.length > 0 && (
            <>
              <h2 className="mb-3 mt-8 text-lg font-semibold text-ink">In progress / won</h2>
              <div className="space-y-2">
                {workedLeads.map((l) => (
                  <div key={l.match_id} className="flex items-center justify-between rounded-xl border border-hairline bg-canvas-50 p-4">
                    <div>
                      <p className="text-sm font-semibold text-ink">{l.lead?.project_type || "Home project"}</p>
                      <p className="text-xs text-ink-400">{l.lead?.zip_code || "—"} · {TIMING_LABEL[l.lead?.preferred_timing || ""] || "—"}</p>
                    </div>
                    <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold capitalize", l.status === "won" ? "bg-emerald-50 text-emerald-700" : "bg-blue-50 text-blue-700")}>{l.status}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}

      {!p && data && (
        <div className="rounded-2xl border border-hairline bg-canvas-50 p-8 text-center text-sm text-ink-500">
          No contractor profile found for that ID. Enter your contractor ID above to load your dashboard.
        </div>
      )}
    </div>
  );
}

function Metric({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl border border-hairline bg-white p-3">
      <div className="flex items-center gap-1.5 text-ink-400">{icon}<span className="text-[11px] font-medium uppercase tracking-wide">{label}</span></div>
      <div className="mt-1 text-lg font-bold text-ink">{value}</div>
    </div>
  );
}

function LeadCard({ lead, responding, showDecline, setShowDecline, declineReason, setDeclineReason, onRespond }: {
  lead: Lead;
  responding: boolean;
  showDecline: boolean;
  setShowDecline: (v: string | null) => void;
  declineReason: string;
  setDeclineReason: (v: string) => void;
  onRespond: (accept: boolean) => void;
}) {
  const timer = useCountdown(lead.response_deadline);
  return (
    <div className="rounded-2xl border border-hairline bg-canvas-50 p-4 shadow-soft">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-semibold text-ink">{lead.lead?.project_type || "Home project"}</h3>
            <span className="rounded-full bg-canvas-100 px-2 py-0.5 text-[11px] font-medium text-ink-500">Match #{lead.rank}</span>
          </div>
          <p className="mt-1 text-sm text-ink-600 line-clamp-2">{lead.lead?.scope_summary || lead.lead?.notes || "No description provided."}</p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-500">
            {lead.lead?.address && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{lead.lead.address}</span>}
            {lead.lead?.zip_code && !lead.lead?.address && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{lead.lead.zip_code}</span>}
            {lead.lead?.preferred_timing && <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{TIMING_LABEL[lead.lead.preferred_timing] || lead.lead.preferred_timing}</span>}
            {lead.lead?.budget_range && <span className="flex items-center gap-1"><TrendingUp className="h-3 w-3" />{lead.lead.budget_range.replace("_", "–")}</span>}
          </div>
        </div>
        {timer && !timer.expired ? (
          <div className="flex flex-col items-center rounded-xl bg-amber-50 px-3 py-2">
            <Timer className="h-4 w-4 text-amber-600" />
            <span className="mt-0.5 text-lg font-bold tabular-nums text-amber-700">{timer.mins}:{String(timer.secs).padStart(2, "0")}</span>
            <span className="text-[10px] text-amber-600">respond</span>
          </div>
        ) : (
          <span className="rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-600">Expiring</span>
        )}
      </div>

      {lead.lead?.photo_urls && lead.lead.photo_urls.length > 0 && (
        <div className="mt-3 flex gap-2">
          {lead.lead.photo_urls.slice(0, 4).map((u, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={u} alt="" className="h-16 w-20 rounded-lg border border-hairline object-cover" />
          ))}
        </div>
      )}

      {!showDecline ? (
        <div className="mt-4 flex gap-2">
          <button
            onClick={() => onRespond(true)}
            disabled={responding}
            className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50 active:scale-95"
          >
            <CheckCircle2 className="h-4 w-4" /> {responding ? "Working…" : "Accept lead"}
          </button>
          <button
            onClick={() => setShowDecline(lead.match_id)}
            disabled={responding}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-hairline px-4 py-2.5 text-sm font-medium text-ink-600 transition hover:bg-canvas-100 disabled:opacity-50"
          >
            <XCircle className="h-4 w-4" /> Decline
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-2">
          <textarea
            value={declineReason}
            onChange={(e) => setDeclineReason(e.target.value)}
            placeholder="Why are you declining? (helps reroute)"
            rows={2}
            className="w-full rounded-xl border border-hairline bg-white px-3 py-2 text-sm text-ink placeholder:text-ink-400 focus:border-ink/30 focus:outline-none focus:ring-2 focus:ring-ink/10"
          />
          <div className="flex gap-2">
            <button onClick={() => onRespond(false)} disabled={responding} className="flex-1 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-canvas-50 hover:opacity-90 disabled:opacity-50">
              {responding ? "Working…" : "Confirm decline"}
            </button>
            <button onClick={() => setShowDecline(null)} className="rounded-xl border border-hairline px-4 py-2.5 text-sm text-ink-600 hover:bg-canvas-100">
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
