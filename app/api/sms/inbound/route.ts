import { NextRequest, NextResponse } from 'next/server';
import { handleInboundSms } from '@/lib/sms/inbound';

// Inbound SMS webhook — receives replies (STOP/HELP/START) from an SMS
// provider (Twilio-style form-encoded: From, Body). Interprets the message
// and returns the reply text to send back.
//
// This is intentionally provider-agnostic. It's wired but only receives
// traffic once an SMS provider is configured and pointed here. Until then it
// returns 501 (not live) rather than pretending to have processed anything.

export async function POST(req: NextRequest) {
  try {
    if (!process.env.SMS_PROVIDER) {
      return NextResponse.json(
        { error: 'SMS provider not configured.' },
        { status: 501 }
      );
    }

    // Accept JSON or form-encoded (Twilio sends form-encoded)
    const contentType = req.headers.get('content-type') || '';
    let from = '';
    let body = '';
    if (contentType.includes('application/json')) {
      const j = await req.json().catch(() => ({}));
      from = j.From || j.from || '';
      body = j.Body || j.body || '';
    } else {
      const form = await req.formData().catch(() => new FormData());
      from = String(form.get('From') || '');
      body = String(form.get('Body') || '');
    }

    if (!from || !body) {
      return NextResponse.json({ error: 'Missing From/Body.' }, { status: 400 });
    }

    const { action, reply } = await handleInboundSms({ from, body });

    // Twilio expects a <Response><Message>...</Message></Response> TwiML, but
    // we return JSON + a reply field; the provider adapter maps it. This keeps
    // the endpoint provider-agnostic.
    return NextResponse.json({ action, reply });
  } catch (err) {
    console.error('SMS webhook error:', err);
    return NextResponse.json({ error: 'Something went wrong.' }, { status: 500 });
  }
}
