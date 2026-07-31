// ============================================================
// OTP — phone verification for homeowner leads.
//
// OTP is NON-NEGOTIABLE per Phase 2 spec: an unverified lead is the
// single fastest way to lose contractor trust. Lead creation is
// blocked until the phone number is verified.
//
// Delivery transports are pluggable:
//   - Email OTP:  Resend when RESEND_API_KEY is present (live);
//                 otherwise DEV_MODE (code logged to server console only,
//                 never delivered — production must not fake delivery).
//   - SMS OTP:    TwilioSmsProvider when TWILIO creds present (config-ready);
//                 ConsoleSmsProvider in dev. No SMS provider is configured
//                 today, so SMS stays config-ready + gated.
//
// DEV_BYPASS_OTP is a LOCAL/STAGING-ONLY escape hatch. It must NEVER be
// enabled in production. See LAUNCH_STATUS.md.
// ============================================================

import crypto from "crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { tableExists } from "@/lib/schema";

const OTP_TTL_MS = 10 * 60 * 1000;             // 10 minutes
const MAX_ATTEMPTS = 5;
const MAX_REQUESTS_PER_NUMBER_PER_HOUR = 5;

export interface OtpTransport {
  /** Return true if the code was actually delivered; false if it could not be sent. */
  send(phone: string, email: string | null, code: string): Promise<{ delivered: boolean; channel: "sms" | "email"; reason?: string }>;
}

/** Dev transport — logs the code to the server console. NEVER production-safe. */
export class ConsoleSmsProvider implements OtpTransport {
  async send(phone: string, _email: string | null, code: string) {
    console.warn(
      `[OTP DEV-MODE] Verification code for ${phone}: ${code}. ` +
        `This is a DEV transport — no SMS/email was actually sent. Never enable in production.`
    );
    return { delivered: true, channel: "sms" as const };
  }
}

/** Twilio SMS transport — config-ready, activates when creds present. */
export class TwilioSmsProvider implements OtpTransport {
  private sid = process.env.TWILIO_ACCOUNT_SID;
  private token = process.env.TWILIO_AUTH_TOKEN;
  private from = process.env.TWILIO_FROM_NUMBER;

  async send(phone: string, _email: string | null, code: string) {
    if (!this.sid || !this.token || !this.from) {
      return { delivered: false, channel: "sms" as const, reason: "Twilio not configured" };
    }
    const url = `https://api.twilio.com/2010-04-01/Accounts/${this.sid}/Messages.json`;
    const body = new URLSearchParams({
      To: phone,
      From: this.from,
      Body: `Your Naili verification code is ${code}. It expires in 10 minutes.`,
    });
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: "Basic " + Buffer.from(`${this.sid}:${this.token}`).toString("base64"),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
    });
    if (!res.ok) return { delivered: false, channel: "sms" as const, reason: `Twilio ${res.status}` };
    return { delivered: true, channel: "sms" as const };
  }
}

/** Resend email transport — live when RESEND_API_KEY present. */
export class ResendEmailProvider implements OtpTransport {
  private key = process.env.RESEND_API_KEY;
  private from = process.env.FROM_EMAIL || "hello@naili.ai";

  async send(phone: string, email: string | null, code: string) {
    if (!this.key || !email) {
      return { delivered: false, channel: "email" as const, reason: "Resend not configured / no email" };
    }
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: this.from,
        to: [email],
        subject: "Your Naili verification code",
        text: `Your Naili verification code is ${code}. It expires in 10 minutes.`,
        html: `<p>Your Naili verification code is <strong>${code}</strong>.</p><p>It expires in 10 minutes. If you didn't request this, you can ignore this email.</p>`,
      }),
    });
    if (!res.ok) return { delivered: false, channel: "email" as const, reason: `Resend ${res.status}` };
    return { delivered: true, channel: "email" as const };
  }
}

// Pluggable provider selection — prefers SMS when available, else email, else dev.
function pickTransport(): OtpTransport {
  const smsConfigured = !!(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM_NUMBER);
  const emailConfigured = !!process.env.RESEND_API_KEY;

  // In production (Vercel), never fall back to the console transport silently.
  const isProd = process.env.NODE_ENV === "production";
  const bypass = process.env.DEV_BYPASS_OTP === "true";

  if (smsConfigured) return new TwilioSmsProvider();
  if (emailConfigured) return new ResendEmailProvider();
  if (!isProd || bypass) return new ConsoleSmsProvider();

  // Production with no usable transport: return a transport that reports
  // non-delivery so the endpoint fails closed honestly.
  return {
    async send() {
      return { delivered: false, channel: "email" as const, reason: "No OTP transport configured for production" };
    },
  };
}

function generateCode(): string {
  return crypto.randomInt(100000, 1000000).toString(); // 6-digit
}

/** Normalize a phone number to E.164-ish digits for storage/lookup. */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  // Assume US 10-digit unless it already has a country code.
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return `+${digits}`;
}

/**
 * Request an OTP. Persists the code in `lead_otp_codes` (007 schema).
 * Returns the delivery outcome. Fails closed if the table is missing.
 */
export async function requestOtp(input: { phone: string; email?: string | null }): Promise<
  { ok: true; pending: true; delivered: boolean; channel: string; devOnly: boolean } | { ok: false; error: string }
> {
  const phone = normalizePhone(input.phone);

  if (!(await tableExists("lead_otp_codes"))) {
    return {
      ok: false,
      error:
        "Phone verification is not available yet — we're rolling it out. This is a known launch blocker; please try again soon.",
    };
  }

  // Rate limit: MAX_REQUESTS_PER_NUMBER_PER_HOUR
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count, error: countErr } = await supabaseAdmin
    .from("lead_otp_codes")
    .select("id", { count: "exact", head: true })
    .eq("phone", phone)
    .gte("created_at", hourAgo);
  if (countErr) return { ok: false, error: "Could not check verification rate." };
  if ((count ?? 0) >= MAX_REQUESTS_PER_NUMBER_PER_HOUR) {
    return { ok: false, error: "Too many verification requests for this number. Try again in an hour." };
  }

  const code = generateCode();
  const expiresAt = new Date(Date.now() + OTP_TTL_MS).toISOString();

  const transport = pickTransport();
  const result = await transport.send(phone, input.email || null, code);

  const { error: insertErr } = await supabaseAdmin.from("lead_otp_codes").insert({
    phone,
    code_hash: crypto.createHash("sha256").update(code).digest("hex"),
    expires_at: expiresAt,
    attempts: 0,
    channel: result.channel,
    delivered: result.delivered,
  });
  if (insertErr) return { ok: false, error: "Could not store verification code." };

  const isProd = process.env.NODE_ENV === "production";
  const devOnly = result.channel === "sms" && !process.env.TWILIO_ACCOUNT_SID; // console transport

  return {
    ok: true,
    pending: true,
    delivered: result.delivered,
    channel: result.channel,
    devOnly: devOnly && !isProd,
  };
}

/**
 * Verify a submitted OTP. On success, marks the number verified (upsert into
 * lead_otp_codes with verified=true) and returns a short-lived OTP token that
 * the lead-creation endpoint must present. Fails closed on schema absence.
 */
export async function verifyOtp(input: { phone: string; code: string }): Promise<
  { ok: true; otpToken: string } | { ok: false; error: string }
> {
  const phone = normalizePhone(input.phone);
  const code = input.code.trim();

  if (!(await tableExists("lead_otp_codes"))) {
    return { ok: false, error: "Phone verification is not available yet." };
  }

  const now = new Date().toISOString();
  const { data, error } = await supabaseAdmin
    .from("lead_otp_codes")
    .select("*")
    .eq("phone", phone)
    .gte("expires_at", now)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();
  if (error || !data) return { ok: false, error: "No valid code found. Request a new one." };

  if ((data.attempts ?? 0) >= MAX_ATTEMPTS) {
    return { ok: false, error: "Too many failed attempts. Request a new code." };
  }

  const hash = crypto.createHash("sha256").update(code).digest("hex");
  if (hash !== data.code_hash) {
    await supabaseAdmin
      .from("lead_otp_codes")
      .update({ attempts: (data.attempts ?? 0) + 1 })
      .eq("id", data.id);
    return { ok: false, error: "Incorrect code. Please try again." };
  }

  // Mark verified.
  await supabaseAdmin
    .from("lead_otp_codes")
    .update({ verified: true, verified_at: now })
    .eq("id", data.id);

  // Issue a short-lived OTP token: HMAC(phone + exp) so the create endpoint can
  // validate without a DB round-trip. 15-minute window.
  const tokenExp = Math.floor(Date.now() / 1000) + 15 * 60;
  const secret = process.env.OTP_TOKEN_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "dev-only";
  const payload = `${phone}.${tokenExp}`;
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  const otpToken = `${payload}.${sig}`;

  return { ok: true, otpToken };
}

/** Validate an OTP token presented at lead creation. */
export function validateOtpToken(token: string | null | undefined, phone: string): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [tokPhone, tokExp, sig] = parts;
  if (tokPhone !== normalizePhone(phone)) return false;
  if (parseInt(tokExp, 10) < Math.floor(Date.now() / 1000)) return false;
  const secret = process.env.OTP_TOKEN_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "dev-only";
  const expected = crypto.createHmac("sha256", secret).update(`${tokPhone}.${tokExp}`).digest("hex");
  return sig === expected;
}
