// ============================================================
// Matching worker — time-based routing rules (run via cron / edge
// function on a cadence; gated on schema).
//
//   1. Pending match past its response_deadline (15 min emergency,
//      60 min standard) → mark expired, reroute to next-best pro.
//   2. No pro accepted within ESCALATION_MINUTES of the lead being
//      created → escalate to admin + (frontend) honest homeowner note.
//
// Every state change is logged to routing_log for debugging/tuning.
// ============================================================

import { supabaseAdmin } from "@/lib/supabase/admin";
import { tableExists } from "@/lib/schema";
import { rankCandidatesForLead, persistMatches, ESCALATION_MINUTES } from "./engine";

/** Run the time-based matching loop. Returns a summary of actions taken. */
export async function runMatchingWorker(): Promise<{ expired: number; rerouted: number; escalated: number }> {
  const summary = { expired: 0, rerouted: 0, escalated: 0 };

  try {
    if (!(await tableExists("lead_matches")) || !(await tableExists("routing_log"))) {
      return summary; // schema not live
    }

    const nowIso = new Date().toISOString();

    // 1. Expire overdue pending matches
    const { data: overdue, error } = await supabaseAdmin
      .from("lead_matches")
      .select("id, lead_id, contractor_id, response_deadline")
      .eq("status", "pending")
      .lt("response_deadline", nowIso)
      .limit(200);

    if (!error && overdue) {
      for (const m of overdue) {
        await supabaseAdmin
          .from("lead_matches")
          .update({ status: "expired", updated_at: nowIso })
          .eq("id", m.id);
        await supabaseAdmin.from("routing_log").insert({
          lead_id: m.lead_id,
          event: "expired",
          chosen_contractor: m.contractor_id,
          reason: "response_deadline_passed",
        });
        summary.expired++;
      }
    }

    // 2. Reroute leads that still have NO accepted match and have room
    //    (fewer than MAX slots). Re-rank and persist (persistMatches
    //    replaces pending with fresh candidates).
    const { data: openLeads, error: openErr } = await supabaseAdmin
      .from("lead_matches")
      .select("lead_id")
      .in("status", ["pending", "expired"])
      .not("status", "eq", "accepted")
      .order("created_at", { ascending: true })
      .limit(200);

    if (!openErr && openLeads) {
      const seen = new Set<string>();
      for (const row of openLeads) {
        if (seen.has(row.lead_id)) continue;
        seen.add(row.lead_id);

        const { data: lead } = await supabaseAdmin
          .from("leads")
          .select("id, project_type, zip_code, priority, preferred_timing")
          .eq("id", row.lead_id)
          .maybeSingle();
        if (!lead) continue;

        const ctx = {
          leadId: lead.id,
          projectType: lead.project_type as string | null,
          zipCode: lead.zip_code as string | null,
          isEmergency: lead.priority === "emergency" || lead.preferred_timing === "asap",
        };

        const candidates = await rankCandidatesForLead(ctx);
        if (candidates === null) continue;
        if (candidates.length === 0) {
          await supabaseAdmin.from("routing_log").insert({
            lead_id: lead.id,
            event: "escalated",
            reason: "no_eligible_pros_after_reroute",
          });
          summary.escalated++;
          continue;
        }
        const res = await persistMatches(lead.id, candidates, ctx);
        if (res && res.created > 0) summary.rerouted++;
      }
    }

    // 3. Escalate leads created > ESCALATION_MINUTES ago with no accept
    const cutoff = new Date(Date.now() - ESCALATION_MINUTES * 60 * 1000).toISOString();
    const { data: staleLeads, error: staleErr } = await supabaseAdmin
      .from("leads")
      .select("id")
      .eq("status", "new")
      .lt("created_at", cutoff)
      .limit(200);

    if (!staleErr && staleLeads) {
      for (const l of staleLeads) {
        const { data: accepts } = await supabaseAdmin
          .from("lead_matches")
          .select("id")
          .eq("lead_id", l.id)
          .eq("status", "accepted")
          .limit(1);
        if (!accepts || accepts.length === 0) {
          await supabaseAdmin.from("routing_log").insert({
            lead_id: l.id,
            event: "escalated",
            reason: "no_accept_within_timeout",
          });
          summary.escalated++;
        }
      }
    }

    return summary;
  } catch (err) {
    console.error("Matching worker error:", err);
    return summary;
  }
}
