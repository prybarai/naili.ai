import { supabaseAdmin } from "@/lib/supabase/admin";

// ============================================================
// Server-side analytics + conversion tracking.
//
// Every meaningful funnel event (wizard step, drop-off, signup step,
// lead accept/decline) is captured here. This is server-side so ad
// platforms (Meta/Google Ads) can be attached later WITHOUT a frontend
// rebuild — just add a destination adapter.
//
// Gated on POSTHOG_KEY (or a future GA4/Conversion API key). When no
// key is configured, events are no-ops (logged in dev). This keeps the
// pipeline ready-to-go without burning tokens before launch.
// ============================================================

export interface TrackEvent {
  event: string;
  properties?: Record<string, unknown>;
  userId?: string | null;
}

/**
 * Persist an event to the `analytics_events` table so we have first-party
 * funnel data even when no external provider (PostHog/GA) is configured.
 * Best-effort: never throws, silently skips when the table is unavailable.
 */
async function persistEvent(input: TrackEvent): Promise<void> {
  try {
    const props = input.properties || {};
    const sessionId = typeof props.session_id === "string" ? props.session_id : null;
    const { error } = await supabaseAdmin.from("analytics_events").insert({
      session_id: sessionId,
      event_name: input.event,
      event_data: props,
    });
    if (error && process.env.NODE_ENV !== "production") {
      console.warn("[track] persist failed:", error.message);
    }
  } catch {
    // analytics is never a dependency
  }
}

/**
 * Capture an analytics event server-side. No-op (or dev-log) when no
 * analytics provider is configured. Never throws.
 */
export async function trackEvent(input: TrackEvent): Promise<void> {
  try {
    const posthogKey = process.env.POSTHOG_KEY;
    const posthogHost = process.env.POSTHOG_HOST || "https://us.i.posthog.com";

    await persistEvent(input);

    if (!posthogKey) {
      return;
    }

    const distinctId = input.userId || `anon_${Math.random().toString(36).slice(2)}`;
    const body = {
      api_key: posthogKey,
      event: input.event,
      distinct_id: distinctId,
      properties: {
        ...input.properties,
        $lib: "naili-server",
        source: "naili",
      },
      timestamp: new Date().toISOString(),
    };

    // Fire and forget — analytics must never block the request path.
    fetch(`${posthogHost}/capture/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => {});
  } catch {
    // swallow — analytics is observability, never a dependency
  }
}

/** Pre-built funnel event helpers. */
export const funnel = {
  wizardStep: (step: string, data?: Record<string, unknown>) =>
    trackEvent({ event: "lead_wizard_step", properties: { step, ...data } }),
  wizardDropoff: (step: string, data?: Record<string, unknown>) =>
    trackEvent({ event: "lead_wizard_dropoff", properties: { step, ...data } }),
  signupStep: (step: string, data?: Record<string, unknown>) =>
    trackEvent({ event: "contractor_signup_step", properties: { step, ...data } }),
  leadSubmit: (data?: Record<string, unknown>) =>
    trackEvent({ event: "lead_submitted", properties: data }),
  leadAccept: (data?: Record<string, unknown>) =>
    trackEvent({ event: "lead_accepted", properties: data }),
  leadDecline: (data?: Record<string, unknown>) =>
    trackEvent({ event: "lead_declined", properties: data }),
};
