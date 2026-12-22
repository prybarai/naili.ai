import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { trackEvent } from '@/lib/analytics/events';

// Client → server event tracking endpoint. The browser posts lightweight
// analytics events here (wizard steps, drop-offs, signup steps) and we route
// them through the server-side pipeline. Validated + rate-safe; never blocks.

const schema = z.object({
  event: z.string().min(1).max(120),
  properties: z.record(z.string(), z.unknown()).optional().default({}),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const parsed = schema.parse(body);

    // Basic abuse guard: only accept our known funnel event prefixes.
    const allowed = [
      'pageview',
      'lead_wizard_step', 'lead_wizard_dropoff', 'contractor_signup_step',
      'lead_submitted', 'lead_accepted', 'lead_declined',
    ];
    if (!allowed.some((p) => parsed.event.startsWith(p))) {
      return NextResponse.json({ ok: true }); // silently ignore unknown events
    }

    await trackEvent({
      event: parsed.event,
      properties: parsed.properties,
    });

    return NextResponse.json({ ok: true });
  } catch {
    // Never error the client for analytics.
    return NextResponse.json({ ok: true });
  }
}
