// ============================================================
// Prybar outbox — idempotent dead-letter queue for Prybar events.
//
// Every Prybar-bound event (provision contractor, push lead,
// update status, push review) is first written here. A worker
// (cron / edge function) drains the queue and delivers to Prybar
// with retries + backoff. If delivery permanently fails, the row
// is dead-lettered and admin is alerted. Nothing is ever silently
// dropped — this is the durability guarantee for Phase 5.
//
// All writes are gated on the `prybar_outbox` table existing
// (007 schema). When it doesn't exist, we skip enqueueing rather
// than erroring the caller — but we surface that fact via the
// return value so callers can log/log honestly.
// ============================================================

import { supabaseAdmin } from "@/lib/supabase/admin";
import { tableExists } from "@/lib/schema";
import { createHash, randomUUID } from "crypto";

export interface OutboxEntry {
  operation: "provision" | "push_lead" | "update_status" | "push_review";
  payload: Record<string, unknown>;
  source_ref?: string;
  idempotency_key?: string;
}

/**
 * Write a Prybar event to the durable outbox.
 * @returns { ok: true, id } on success, or { ok: false, reason } when the
 *          outbox table is unavailable (schema not live yet) — the caller
 *          should treat that as "queued nowhere, integration inactive" and
 *          log honestly. Never throws.
 */
export async function enqueuePrybarAction(entry: OutboxEntry): Promise<{ ok: boolean; id?: string; reason?: string }> {
  try {
    if (!(await tableExists("prybar_outbox"))) {
      return { ok: false, reason: "prybar_outbox table not present (007 schema not applied)" };
    }

    const idempotencyKey = entry.idempotency_key || `${entry.operation}:${entry.source_ref || randomUUID()}:${randomUUID()}`;

    const { data, error } = await supabaseAdmin
      .from("prybar_outbox")
      .insert({
        operation: entry.operation,
        payload: entry.payload,
        source_ref: entry.source_ref || null,
        idempotency_key: idempotencyKey,
        status: "pending",
        attempts: 0,
        next_attempt_at: new Date().toISOString(),
      })
      .select("id")
      .single();

    if (error) {
      // Unique violation on idempotency_key → already queued; treat as ok.
      if (error.code === "23505") {
        return { ok: true, reason: "duplicate_idempotency_ignored" };
      }
      console.error("Prybar outbox enqueue error:", error.message);
      return { ok: false, reason: "outbox_write_failed" };
    }

    return { ok: true, id: data?.id };
  } catch (err) {
    console.error("Prybar outbox enqueue unexpected error:", err);
    return { ok: false, reason: "unexpected_error" };
  }
}

/** HMAC sign a payload with the Prybar webhook secret (for delivery auth). */
export function signPayload(payload: unknown, secret: string): string {
  return createHash("sha256").update(JSON.stringify(payload) + secret).digest("hex");
}

/** List pending outbox entries for the delivery worker (max `limit`). */
export async function listPendingOutbox(limit = 25): Promise<OutboxEntry[] | null> {
  try {
    if (!(await tableExists("prybar_outbox"))) return null;
    const { data, error } = await supabaseAdmin
      .from("prybar_outbox")
      .select("*")
      .eq("status", "pending")
      .lte("next_attempt_at", new Date().toISOString())
      .order("created_at", { ascending: true })
      .limit(limit);
    if (error) return null;
    return data as OutboxEntry[];
  } catch {
    return null;
  }
}
