"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

function getSessionId(): string {
  try {
    let id = sessionStorage.getItem("naili_sid");
    if (!id) {
      id =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `s_${Date.now()}_${Math.random().toString(36).slice(2)}`;
      sessionStorage.setItem("naili_sid", id);
    }
    return id;
  } catch {
    return `s_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  }
}

/**
 * First-party pageview beacon. Writes to /api/track, which stores events in
 * the `analytics_events` table (and PostHog when configured). No cookies,
 * no third-party script, no PII.
 */
export default function PageViewTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname) return;
    // Skip internal API and admin paths.
    if (pathname.startsWith("/api") || pathname.startsWith("/_next")) return;

    const payload = {
      event: "pageview",
      properties: {
        path: pathname,
        referrer: typeof document !== "undefined" ? document.referrer || "" : "",
        session_id: getSessionId(),
      },
    };

    const body = JSON.stringify(payload);
    if (typeof navigator !== "undefined" && "sendBeacon" in navigator) {
      try {
        navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
        return;
      } catch {
        // fall through to fetch
      }
    }
    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  }, [pathname]);

  return null;
}
