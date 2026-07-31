// ============================================================
// SMS inbound handling — STOP/HELP/START compliance.
//
// Every outbound SMS we (or our SMS provider) send must include a working
// "Reply STOP to opt out" line. This module interprets inbound replies:
//   - STOP / STOPALL / UNSUBSCRIBE / CANCEL / END / QUIT  → opt out (consent off)
//   - HELP                                            → reply with help text
//   - START / YES / UNSTOP                             → re-opt in (consent on)
//
// Consent is stored per lead (leads.sms_consent). Opting out flips the flag
// and logs an event. This is schema-gated: if the leads table/columns aren't
// live, we fail soft but still record the event for the log.
// ============================================================

import { supabaseAdmin } from "@/lib/supabase/admin";
import { tableExists } from "@/lib/schema";

const STOP_WORDS = new Set(["stop", "stopall", "unsubscribe", "cancel", "end", "quit"]);
const HELP_WORDS = new Set(["help"]);
const START_WORDS = new Set(["start", "yes", "unstop", "continue"]);

export type InboundAction = "opt_out" | "opt_in" | "help" | "none";

export const HELP_TEXT =
  "Naili: you'll get SMS from matched pros about your quote request. Reply STOP to opt out anytime. Msg & data rates may apply.";

export const OPT_OUT_CONFIRM =
  "You're unsubscribed from Naili SMS. You'll get no further texts from us or matched pros. Reply START to resubscribe.";

/** Parse a raw inbound SMS body into an action. */
export function parseInboundAction(body: string): InboundAction {
  const normalized = body.trim().toLowerCase().replace(/[^a-z]/g, "");
  if (STOP_WORDS.has(normalized)) return "opt_out";
  if (HELP_WORDS.has(normalized)) return "help";
  if (START_WORDS.has(normalized)) return "opt_in";
  return "none";
}

/**
 * Process an inbound SMS from a homeowner. Flips consent on/off for any leads
 * matching the phone number. Returns the action taken + reply text to send.
 * Never throws; fails soft on missing schema (but still logs).
 */
export async function handleInboundSms(input: {
  from: string;        // E.164 or plain phone
  body: string;
}): Promise<{ action: InboundAction; reply: string | null }> {
  try {
    const action = parseInboundAction(input.body);
    const phone = input.from.replace(/\D/g, "");

    if (action === "none") {
      return { action, reply: null };
    }

    if (action === "help") {
      return { action, reply: HELP_TEXT };
    }

    // Flip consent on matching leads (schema-gated)
    const leadsLive = await tableExists("leads");
    let flipped = 0;
    if (leadsLive && phone.length >= 10) {
      const { data, error } = await supabaseAdmin
        .from("leads")
        .update({ sms_consent: action === "opt_in", consent_at: new Date().toISOString() })
        .eq("phone", phone)
        .select("id");
      if (!error && data) flipped = data.length;
    }

    const reply = action === "opt_out" ? OPT_OUT_CONFIRM : null;
    console.log(
      `[sms-inbound] ${action} from ${input.from} (${flipped} lead(s) updated)`
    );
    return { action, reply };
  } catch (err) {
    console.error("[sms-inbound] error:", err);
    return { action: "none", reply: null };
  }
}
