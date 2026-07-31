// ============================================================
// Prybar client — the Phase 5 integration surface.
//
// Every operation follows the same pattern:
//   1. Always write the event to the durable outbox first (never
//      lose an event, even if Prybar is down or creds are absent).
//   2. If real Prybar credentials are configured, attempt live
//      delivery with retries + exponential backoff.
//   3. Return a clear status so callers/admin know the outcome.
//
// When Prybar is NOT configured (no webhook/api creds), the event
// is queued to the outbox and delivery waits for config. This is
// "build config-ready, not deferred": nothing is lost, and the
// integration activates the moment creds + contract are confirmed.
//
// Hard Constraint #2: feature-flag anything touching live Prybar.
// `isPrybarConfigured()` gates all live calls; staging first.
// ============================================================

import { getPrybarConfig, isPrybarConfigured, prybarRoute } from "./config";
import { enqueuePrybarAction } from "./outbox";
import type { OutboxEntry } from "./outbox";
import { createHmac } from "crypto";

const MAX_RETRIES = 3;
const BASE_DELAY_MS = 1000;

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Attempt live delivery of an outbox entry to Prybar.
 * Uses the webhook if configured, else the API. Retries with backoff.
 * Returns true if Prybar accepted it.
 */
async function deliverLive(entry: OutboxEntry): Promise<boolean> {
  const cfg = getPrybarConfig();
  if (!cfg) return false;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const route = prybarRoute();
      let ok = false;

      if (route === "webhook") {
        const res = await fetch(cfg.webhookUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Naili-Source": "naili",
            "X-Naili-Idempotency-Key": entry.idempotency_key || "",
            "X-Naili-Signature": signForDelivery(entry.payload, cfg.webhookSecret),
          },
          body: JSON.stringify({
            event: entry.operation,
            data: entry.payload,
            source: "naili",
            idempotency_key: entry.idempotency_key,
            sent_at: new Date().toISOString(),
          }),
        });
        ok = res.ok;
      } else if (route === "api" && cfg.apiToken) {
        const res = await fetch(`${cfg.apiUrl.replace(/\/$/, "")}/v1/events`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${cfg.apiToken}`,
            "X-Naili-Idempotency-Key": entry.idempotency_key || "",
          },
          body: JSON.stringify({ event: entry.operation, data: entry.payload, source: "naili" }),
        });
        ok = res.ok;
      }

      if (ok) return true;
      // Non-retryable client errors (4xx that aren't 429/408) → fail fast
      // (we don't have the status here; keep the loop simple and let outbox
      //  mark it dead-lettered after attempts exhaust).
    } catch {
      // network error → retry
    }

    if (attempt < MAX_RETRIES) await sleep(BASE_DELAY_MS * Math.pow(2, attempt - 1));
  }
  return false;
}

// HMAC signature helper (mirrors signPayload but local to delivery).
function signForDelivery(payload: unknown, secret: string): string {
  return createHmac("sha256", secret).update(JSON.stringify(payload)).digest("hex");
}

export interface PrybarResult {
  ok: boolean;
  queued: boolean;   // true = written to outbox (durable)
  delivered: boolean; // true = delivered live to Prybar
  mode: "live" | "queued" | "off";
  reason?: string;
}

async function runOperation(entry: OutboxEntry): Promise<PrybarResult> {
  // 1. Always persist to outbox first.
  const queued = await enqueuePrybarAction(entry);
  if (!queued.ok) {
    return { ok: false, queued: false, delivered: false, mode: "off", reason: queued.reason };
  }

  // 2. Live delivery only when configured.
  if (!isPrybarConfigured()) {
    return { ok: true, queued: true, delivered: false, mode: "queued", reason: "prybar_not_configured" };
  }

  const delivered = await deliverLive(entry);
  return {
    ok: delivered,
    queued: true,
    delivered,
    mode: delivered ? "live" : "queued",
    reason: delivered ? undefined : "queued_for_retry",
  };
}

/**
 * Push a matched lead into Prybar as a lead/job record with full
 * detail + source attribution `naili`. Idempotent (key = lead id).
 */
export async function pushLeadToPrybar(lead: {
  leadId: string;
  projectType?: string | null;
  summary?: string | null;
  streetAddress?: string | null;
  zip?: string | null;
  preferredTiming?: string | null;
  budgetRange?: string | null;
  qualifyingAnswers?: Record<string, unknown> | null;
  photoUrls?: string[] | null;
  timeline?: string | null;
  notes?: string | null;
  firstName?: string | null;
  lastName?: string | null;
}): Promise<PrybarResult> {
  return runOperation({
    operation: "push_lead",
    source_ref: lead.leadId,
    idempotency_key: `push_lead:${lead.leadId}`,
    payload: {
      lead_id: lead.leadId,
      project_type: lead.projectType,
      summary: lead.summary,
      address: lead.streetAddress,
      zip_code: lead.zip,
      preferred_timing: lead.preferredTiming,
      budget_range: lead.budgetRange,
      qualifying_answers: lead.qualifyingAnswers,
      photo_urls: lead.photoUrls,
      timeline: lead.timeline,
      notes: lead.notes,
      homeowner_name: lead.firstName ? `${lead.firstName} ${lead.lastName || ""}`.trim() : undefined,
      source: "naili",
      // phone/email intentionally NOT included here by default — see
      // Phase 6 / TCPA note. Released to the matched pro only after they
      // accept, within Prybar's privacy scope.
    },
  });
}

/**
 * Provision a Prybar account for a verified Naili contractor
 * (unified identity). Idempotent (key = contractor id).
 */
export async function provisionContractor(contractor: {
  contractorId: string;
  name: string;
  email: string;
  phone?: string | null;
  trades?: string[];
  serviceZipCodes?: string[];
}): Promise<PrybarResult> {
  return runOperation({
    operation: "provision",
    source_ref: contractor.contractorId,
    idempotency_key: `provision:${contractor.contractorId}`,
    payload: {
      contractor_id: contractor.contractorId,
      name: contractor.name,
      email: contractor.email,
      phone: contractor.phone,
      trades: contractor.trades,
      service_zip_codes: contractor.serviceZipCodes,
      source: "naili",
      unified_identity: true,
    },
  });
}

export { isPrybarConfigured, prybarRoute };
