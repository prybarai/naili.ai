// ============================================================
// Schema presence detection — the single source of truth for
// "which marketplace columns/tables actually exist in the live DB".
//
// The live Supabase DB has NOT had 007_marketplace_schema.sql applied
// (see LAUNCH_STATUS.md — DDL is blocked from this environment).
// All marketplace code must detect missing tables/columns and
// FAIL CLOSED with a clear, honest error — never silent corruption,
// never a 500-without-message. This mirrors the existing
// /api/leads/create fallback-tiers pattern.
// ============================================================

import { supabaseAdmin } from "@/lib/supabase/admin";

// Lightweight in-process cache keyed by table (avoids hammering
// information_schema on every request). Invalidate on deploy.
const _tableCache = new Map<string, boolean | "unknown">();
const _columnCache = new Map<string, Set<string>>();

export async function tableExists(table: string): Promise<boolean> {
  if (_tableCache.has(table)) return _tableCache.get(table) === true;
  try {
    // NOTE: do NOT use `head: true` here — PostgREST returns 204 with no error
    // for a missing table on HEAD requests, which made this always return true.
    const { error } = await supabaseAdmin
      .from(table)
      .select("id")
      .limit(1);
    if (error) {
      _tableCache.set(table, false);
      return false;
    }
    _tableCache.set(table, true);
    return true;
  } catch {
    _tableCache.set(table, false);
    return false;
  }
}

export async function columnExists(table: string, column: string): Promise<boolean> {
  if (!_columnCache.has(table)) _columnCache.set(table, new Set());
  const known = _columnCache.get(table)!;
  if (known.has(column)) return true;

  // Probe by attempting a select on just that column — a cheap, reliable
  // presence check that works with the service-role key (no information_schema
  // grants needed).
  try {
    // Same caveat as tableExists: no `head: true`.
    const { error } = await supabaseAdmin
      .from(table)
      .select(column)
      .limit(1);
    if (error) {
      // Column missing OR table missing — either way, treat as unavailable.
      return false;
    }
    known.add(column);
    return true;
  } catch {
    return false;
  }
}

/**
 * Build a marketplace-enabled flag. When true, the 007 schema is live and the
 * full OTP / consent / qualifying-answers / matching stack can run. When false,
 * those features fail closed with a clear message (never silent corruption).
 */
export async function marketplaceEnabled(): Promise<boolean> {
  return (await tableExists("contractor_profiles")) && (await tableExists("lead_otp_codes"));
}

/** Reset caches (mainly for tests / after migration applied at runtime). */
export function resetSchemaCache() {
  _tableCache.clear();
  _columnCache.clear();
}
