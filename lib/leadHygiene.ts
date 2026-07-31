// ============================================================
// Lead hygiene — dedupe, spam scoring, honeypot, rate limiting.
//
// Per Phase 2 spec: quarantine anything suspicious to the admin
// queue instead of routing it. Suspicious leads are never routed to
// contractors. This depends on `leads.quarantine_status` + the
// `attribution_events`/`routing_log` tables from 007 — when those
// columns are absent, hygiene still runs in-memory and returns a
// verdict the caller can honor (fail-closed → treat as suspect if
// we can't persist routing safety).
// ============================================================

import { supabaseAdmin } from "@/lib/supabase/admin";
import { normalizePhone } from "@/lib/otp";

// Common disposable / throwaway email domains (non-exhaustive but honest —
// this is a best-effort signal, never the sole gate).
const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com", "10minutemail.com", "guerrillamail.com", "tempmail.com",
  "throwawaymail.com", "yopmail.com", "maildrop.cc", "sharklasers.com",
  "temp-mail.org", "trashmail.com", "getnada.com", "dispostable.com",
  "mailnesia.com", "spam4.me", "mohmal.com", "emailondeck.com",
]);

export type HygieneVerdict = "clean" | "suspect" | "blocked";

export interface HygieneResult {
  verdict: HygieneVerdict;
  reasons: string[];
  quarantine: boolean; // true → route to admin queue, never to contractors
}

function isDisposable(email: string): boolean {
  const domain = email.split("@")[1]?.toLowerCase() || "";
  return DISPOSABLE_DOMAINS.has(domain);
}

function isInvalidNumber(phone: string): boolean {
  const digits = phone.replace(/\D/g, "");
  // US: 10 digits (after removing +1). Too short / too long → suspect.
  if (digits.length === 11 && digits.startsWith("1")) digits.replace(/^1/, "");
  return digits.length < 10 || digits.length > 11;
}

function looksLikeTestData(input: { first_name?: string; last_name?: string; email?: string; notes?: string }): boolean {
  const blob = [input.first_name, input.last_name, input.email, input.notes].join(" ").toLowerCase();
  for (const marker of ["test", "asdf", "qwerty", "Lorem".toLowerCase(), "123", "example.com", "foo@", "bar@"]) {
    if (blob.includes(marker)) return true;
  }
  return false;
}

/**
 * Score a lead for spam. Never the only gate, but strong signal.
 * Returns a verdict + reasons; caller decides quarantine/block behavior.
 */
export function scoreLead(input: {
  email: string;
  phone: string;
  first_name?: string;
  last_name?: string;
  notes?: string;
  honeypot?: string | null; // hidden field — must be empty
}): HygieneResult {
  const reasons: string[] = [];
  let points = 0;

  if (input.honeypot) {
    points += 100;
    reasons.push("honeypot-triggered");
  }
  if (isDisposable(input.email)) {
    points += 30;
    reasons.push("disposable-email");
  }
  if (isInvalidNumber(input.phone)) {
    points += 30;
    reasons.push("invalid-phone");
  }
  if (looksLikeTestData(input)) {
    points += 20;
    reasons.push("test-pattern");
  }

  if (points >= 100) return { verdict: "blocked", reasons, quarantine: true };
  if (points >= 20) return { verdict: "suspect", reasons, quarantine: true };
  return { verdict: "clean", reasons, quarantine: false };
}

/**
 * Dedupe check: an identical phone + service within the last 72h is a
 * duplicate, not a fresh lead.
 */
export async function isDuplicateLead(input: {
  phone: string;
  project_type?: string | null;
}): Promise<{ duplicate: boolean; priorLeadId?: string; error?: string }> {
  const phone = normalizePhone(input.phone);
  const since = new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString();
  try {
    const { data, error } = await supabaseAdmin
      .from("leads")
      .select("id, project_type, created_at")
      .eq("phone", phone)
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(10);
    if (error) return { duplicate: false, error: error.message };

    // Only dedupe if the SAME phone + SAME service category recurred.
    const match = data?.find((l) => l.project_type === (input.project_type || null));
    if (match) return { duplicate: true, priorLeadId: match.id };
    return { duplicate: false };
  } catch (e: any) {
    return { duplicate: false, error: e?.message };
  }
}

/**
 * Simple per-IP rate limit guard (in-memory; production should use a proper
 * edge/Redis limiter, but this is an honest best-effort for launch).
 */
const _ipHits = new Map<string, { count: number; first: number }>();
const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_HOUR = 20;

export function rateLimit(ip: string): { allowed: boolean; retryAfterSeconds?: number } {
  const now = Date.now();
  const rec = _ipHits.get(ip);
  if (!rec || now - rec.first > WINDOW_MS) {
    _ipHits.set(ip, { count: 1, first: now });
    return { allowed: true };
  }
  rec.count += 1;
  if (rec.count > MAX_PER_HOUR) {
    const retryAfterSeconds = Math.max(1, Math.ceil((rec.first + WINDOW_MS - now) / 1000));
    return { allowed: false, retryAfterSeconds };
  }
  return { allowed: true };
}
