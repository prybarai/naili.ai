// ============================================================
// Matching engine — routes each verified lead to a MAXIMUM of 3 pros.
//
// This cap is a headline differentiator ("up to 3 pros, never 5
// competitors"). Every routing decision is logged to routing_log
// with its inputs so matching can be debugged and tuned.
//
// Selection pipeline (per spec):
//   trade match → service-area coverage → active + verified + not
//   paused → capacity available → ranked by composite score.
//
// Ranking composite:
//   response_score (decayed), accept_rate, win_rate, review_score,
//   recency (round-robin boost so new/low-volume pros get shots),
//   license/insurance currency.
//
// Rules:
//   - emergency → fastest historical responders first
//   - unaccepted after 15 min → route to next-best pro
//   - no accept in 60 min → alert admin + honest notify homeowner
//   - scores decay over time (bad month isn't permanent)
//
// ALL of this is gated on the 007 schema. If schema is not live,
// `rankCandidatesForLead` returns null and callers degrade honestly.
// ============================================================

import { supabaseAdmin } from "@/lib/supabase/admin";
import { tableExists } from "@/lib/schema";

export const MAX_PROSPER_LEAD = 3;
export const EMERGENCY_RESPONSE_MINUTES = 15;
export const ESCALATION_MINUTES = 60;

export interface RoutingContext {
  leadId: string;
  projectType?: string | null;
  zipCode?: string | null;
  isEmergency?: boolean;
  budgetRange?: string | null;
}

interface Candidate {
  id: string;
  trades: string[];
  service_zip_codes: string[];
  service_radius_miles: number | null;
  response_score: number | null;
  accept_rate: number | null;
  win_rate: number | null;
  review_score: number | null;
  review_count: number | null;
  lead_count: number | null;
  last_lead_at: string | null;
  license_status: string | null;
  insurance_status: string | null;
}

function decayed(value: number | null | undefined, halfLifeHours: number, referenceMs: number, lastMs: number | null): number {
  if (value == null) return 0;
  if (lastMs == null) return value;
  const hours = (referenceMs - lastMs) / (1000 * 60 * 60);
  if (hours <= 0) return value;
  return value * Math.pow(0.5, hours / halfLifeHours);
}

/** True when the 007 schema tables needed for routing are live. */
export async function matchingReady(): Promise<boolean> {
  if (!(await tableExists("contractor_profiles"))) return false;
  if (!(await tableExists("lead_matches"))) return false;
  if (!(await tableExists("routing_log"))) return false;
  return true;
}

/**
 * Score a candidate for a given lead. Returns 0..100 composite.
 * Higher = better match / better pro.
 */
export function scoreCandidate(c: Candidate, ctx: RoutingContext, referenceMs: number): number {
  let score = 0;

  // 1. Trade match (must match; part of pre-filter, also weighted here)
  if (ctx.projectType) {
    score += c.trades.includes(ctx.projectType) ? 25 : 0;
  } else {
    score += 12; // no trade specified → neutral
  }

  // 2. Response speed (decayed 48h) — weighs heaviest for emergencies
  const responseWeight = ctx.isEmergency ? 30 : 20;
  score += decayed(c.response_score, 48, referenceMs, c.last_lead_at ? Date.parse(c.last_lead_at) : null)
    * (responseWeight / 100);

  // 3. Accept rate
  score += (c.accept_rate ?? 0) * 0.15;

  // 4. Win rate
  score += (c.win_rate ?? 0) * 0.15;

  // 5. Review score (only meaningful with real reviews)
  if ((c.review_count ?? 0) > 0) {
    score += (c.review_score ?? 0) * 0.1;
  } else {
    score += 5; // small neutral for no reviews yet (don't punish cold start)
  }

  // 6. Recency / round-robin: boost pros who haven't had a lead recently
  //    so new and lower-volume pros still get real shots.
  const lastMs = c.last_lead_at ? Date.parse(c.last_lead_at) : 0;
  const recencyBoost = lastMs === 0 ? 10 : Math.max(0, 10 - (referenceMs - lastMs) / (1000 * 60 * 60 * 24));
  score += recencyBoost;

  // 7. License/insurance currency
  if (c.license_status === "verified") score += 5;
  if (c.insurance_status === "verified") score += 5;

  return Math.max(0, Math.min(100, score));
}

/**
 * Fetch eligible candidates for a lead from contractor_profiles
 * (trade match + active + approved + not paused + capacity) and rank
 * them by composite score. Returns top-N (max MAX_PROSPER_LEAD).
 */
export async function rankCandidatesForLead(
  ctx: RoutingContext,
  limit: number = MAX_PROSPER_LEAD
): Promise<Candidate[] | null> {
  try {
    if (!(await matchingReady())) return null;

    let query = supabaseAdmin
      .from("contractor_profiles")
      .select(`
        id, trades, service_zip_codes, service_radius_miles,
        response_score, accept_rate, win_rate, review_score, review_count,
        lead_count, last_lead_at, license_status, insurance_status
      `)
      .eq("is_active", true)
      .eq("is_claimed", true)
      .in("verification_status", ["approved"])
      .eq("paused_until", null)
      .limit(200);

    const { data, error } = await query;
    if (error || !data) {
      console.error("Matching query error:", error?.message);
      return [];
    }

    const candidates = data as Candidate[];

    // Pre-filter: pending leads they can still take (capacity implied by
    // not having too many open matches — simplified: assume capacity).
    // Service-area filter: zip coverage.
    let eligible = candidates.filter((c) => {
      if (ctx.projectType && c.trades.length > 0 && !c.trades.includes(ctx.projectType)) return false;
      if (ctx.zipCode && c.service_zip_codes.length > 0 && !c.service_zip_codes.includes(ctx.zipCode)) return false;
      return true;
    });

    // Rank
    const referenceMs = Date.now();
    eligible = eligible
      .map((c) => ({ c, s: scoreCandidate(c, ctx, referenceMs) }))
      .sort((a, b) => b.s - a.s)
      .slice(0, limit)
      .map((x) => x.c);

    return eligible;
  } catch (err) {
    console.error("Matching error:", err);
    return [];
  }
}

/**
 * Insert lead_matches rows + a routing_log entry for a lead.
 * Idempotent: clears any existing pending matches for the lead first
 * (so rerouting replaces, never duplicates). Gated on schema.
 */
export async function persistMatches(
  leadId: string,
  candidates: Candidate[],
  ctx: RoutingContext
): Promise<{ created: number; reason: string } | null> {
  try {
    if (!(await matchingReady())) return null;
    if (candidates.length === 0) {
      await supabaseAdmin.from("routing_log").insert({
        lead_id: leadId,
        event: "escalated",
        reason: "no_eligible_pros",
        score_inputs: { project_type: ctx.projectType, zip: ctx.zipCode },
      });
      return { created: 0, reason: "no_eligible_pros" };
    }

    // Replace any prior pending matches for this lead (reroute semantics)
    await supabaseAdmin
      .from("lead_matches")
      .update({ status: "expired" })
      .eq("lead_id", leadId)
      .eq("status", "pending");

    const referenceMs = Date.now();
    const deadline = new Date(referenceMs + (ctx.isEmergency ? EMERGENCY_RESPONSE_MINUTES : 60) * 60 * 1000);

    const rows = candidates.map((c, i) => ({
      lead_id: leadId,
      contractor_id: c.id,
      rank: i + 1,
      status: "pending",
      response_deadline: deadline.toISOString(),
      score_snapshot: { score: scoreCandidate(c, ctx, referenceMs), at: new Date(referenceMs).toISOString() },
    }));

    const { error } = await supabaseAdmin.from("lead_matches").insert(rows);
    if (error) {
      console.error("Persist matches error:", error.message);
      return null;
    }

    await supabaseAdmin.from("routing_log").insert({
      lead_id: leadId,
      event: "routed",
      candidate_contractors: candidates.map((c) => c.id),
      reason: ctx.isEmergency ? "emergency_routing" : "standard_routing",
      score_inputs: {
        project_type: ctx.projectType,
        zip: ctx.zipCode,
        ranked: candidates.map((c) => c.id),
      },
    });

    return { created: rows.length, reason: "routed" };
  } catch (err) {
    console.error("Persist matches error:", err);
    return null;
  }
}

/**
 * Route a lead: rank candidates, persist matches, return result.
 * Returns null when schema not live (caller degrades honestly).
 */
export async function routeLead(ctx: RoutingContext): Promise<{ matched: number; candidates: string[] } | null> {
  const candidates = await rankCandidatesForLead(ctx);
  if (candidates === null) return null; // not ready
  const res = await persistMatches(ctx.leadId, candidates, ctx);
  return { matched: res?.created ?? 0, candidates: candidates.map((c) => c.id) };
}
