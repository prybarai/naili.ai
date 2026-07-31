// ============================================================
// Prybar integration config — single place for Prybar connection
// settings. Reads credentials from env. Activates the integration
// only when real creds + a confirmed contract exist.
//
// Hard Constraint #2: Never break Prybar production. Integrate
// against staging first; feature-flag anything touching live data.
// ============================================================

const env = typeof process !== "undefined" ? process.env : ({} as Record<string, string | undefined>);

export interface PrybarConfig {
  /** Base URL of the Prybar core API. */
  apiUrl: string;
  /** Webhook URL that accepts inbound lead/contractor events. */
  webhookUrl: string;
  /** Shared secret used to sign webhook payloads (HMAC). */
  webhookSecret: string;
  /** API token with scoped write access to Prybar core. */
  apiToken: string;
  /** Optional internal API key for outbound calls. */
  internalApiKey?: string;
}

export function getPrybarConfig(): PrybarConfig | null {
  const apiUrl = env.PRYBAR_CORE_API_URL;
  const webhookUrl = env.PRYBAR_CORE_WEBHOOK_URL;
  const webhookSecret = env.PRYBAR_CORE_WEBHOOK_SECRET;
  const apiToken = env.PRYBAR_CORE_API_TOKEN;

  // We need at least one real route (webhook or API) + a secret/token to operate.
  const hasWebhook = Boolean(webhookUrl && webhookSecret);
  const hasApi = Boolean(apiUrl && apiToken);

  if (!hasWebhook && !hasApi) return null;

  return {
    apiUrl: apiUrl || "",
    webhookUrl: webhookUrl || "",
    webhookSecret: webhookSecret || "",
    apiToken: apiToken || "",
    internalApiKey: env.PRYBAR_INTERNAL_API_KEY,
  };
}

/** True when real Prybar credentials are present (integration is live). */
export function isPrybarConfigured(): boolean {
  return getPrybarConfig() !== null;
}

/** Which delivery route is available: "webhook" | "api" | "none". */
export function prybarRoute(): "webhook" | "api" | "none" {
  const cfg = getPrybarConfig();
  if (!cfg) return "none";
  if (cfg.webhookUrl && cfg.webhookSecret) return "webhook";
  if (cfg.apiUrl && cfg.apiToken) return "api";
  return "none";
}
