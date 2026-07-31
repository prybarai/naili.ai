// ============================================================
// Attribution funnel — tracks a lead end-to-end from submission to
// Prybar paid conversion:
//
//   lead_created → matched → accepted → prybar_record
//     → prybar_activated → prybar_paid
//
// The Naili → Prybar paid conversion rate is THE number that tells
// whether the business works. Every stage write is gated on the
// `attribution_events` table (007 schema). Fails soft (logs) —
// attribution is observability, never a hard dependency.
// ============================================================

import { supabaseAdmin } from "@/lib/supabase/admin";
import { tableExists } from "@/lib/schema";

export type AttributionStage =
  | "lead_created"
  | "matched"
  | "accepted"
  | "prybar_record"
  | "prybar_activated"
  | "prybar_paid";

interface AttributionInput {
  leadId?: string;
  contractorId?: string;
  stage: AttributionStage;
  detail?: Record<string, unknown>;
}

/**
 * Record an attribution funnel event. Soft-fails (never throws, never
 * blocks the caller) so attribution can never take down the lead flow.
 */
export async function recordAttribution(input: AttributionInput): Promise<boolean> {
  try {
    if (!(await tableExists("attribution_events"))) return false;
    const { error } = await supabaseAdmin.from("attribution_events").insert({
      lead_id: input.leadId || null,
      contractor_id: input.contractorId || null,
      stage: input.stage,
      detail: input.detail || {},
    });
    if (error) {
      console.error("Attribution record error:", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error("Attribution record unexpected error:", err);
    return false;
  }
}

/**
 * Fetch the full funnel counts for the admin dashboard.
 * Returns per-stage counts (lead_created → prybar_paid).
 */
export async function getAttributionFunnel(): Promise<Record<AttributionStage, number> | null> {
  try {
    if (!(await tableExists("attribution_events"))) return null;
    const { data, error } = await supabaseAdmin
      .from("attribution_events")
      .select("stage");
    if (error) return null;
    const counts: Record<string, number> = {};
    for (const row of data || []) {
      counts[row.stage] = (counts[row.stage] || 0) + 1;
    }
    return {
      lead_created: counts.lead_created || 0,
      matched: counts.matched || 0,
      accepted: counts.accepted || 0,
      prybar_record: counts.prybar_record || 0,
      prybar_activated: counts.prybar_activated || 0,
      prybar_paid: counts.prybar_paid || 0,
    };
  } catch {
    return null;
  }
}
