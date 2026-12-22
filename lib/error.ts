// ============================================================
// Server-side error monitoring (provider-agnostic). Gated on config.
//   - If SENTRY_DSN is set AND @sentry/nextjs is installed → Sentry.
//   - Else if ERROR_WEBHOOK_URL is set → POST to a webhook (fire-and-forget).
//   - Else dev console / production no-op.
// Never throws, never masks the underlying error.
// ============================================================

/**
 * Report an error to the configured error monitor. Never throws.
 */
export function reportError(err: unknown, context?: Record<string, unknown>): void {
  try {
    // 1. Sentry (only if installed + configured — dynamic require avoids a
    //    hard dependency on @sentry/nextjs being present).
    const dsn = process.env.SENTRY_DSN;
    if (dsn) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const Sentry = require("@sentry/nextjs");
        if (Sentry?.captureException) {
          Sentry.captureException(err, { extra: context });
          return;
        }
      } catch {
        // @sentry/nextjs not installed — fall through to webhook
      }
    }

    // 2. Generic error webhook (e.g. a Slack/self-hosted endpoint).
    const webhook = process.env.ERROR_WEBHOOK_URL;
    if (webhook) {
      const body = {
        source: "naili",
        error: err instanceof Error ? { message: err.message, stack: err.stack, name: err.name } : String(err),
        context,
        time: new Date().toISOString(),
      };
      fetch(webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }).catch(() => {});
      return;
    }

    // 3. Dev console / production silent.
    if (process.env.NODE_ENV !== "production") {
      console.error("[error]", err, context || {});
    }
  } catch {
    // never let error reporting itself throw
  }
}
