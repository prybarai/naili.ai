import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "../../../../lib/supabase/admin";
import { validateOtpToken, normalizePhone } from "@/lib/otp";
import { recordAttribution } from "@/lib/prybar/attribution";
import { routeLead } from "@/lib/matching/engine";
import { scoreLead, isDuplicateLead, rateLimit } from "@/lib/leadHygiene";
import { columnExists, marketplaceEnabled } from "@/lib/schema";

const schema = z.object({
  project_id: z.string().uuid().nullable().optional(),
  first_name: z.string().min(1, "First name is required"),
  last_name: z.string().min(1, "Last name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().min(10, "Valid phone number is required"),
  address: z.string().nullable().optional(),
  zip_code: z.string().min(5, "Valid ZIP code is required"),
  preferred_timing: z
    .enum(["asap", "within_month", "planning_ahead"])
    .default("within_month"),
  priority: z.enum(["budget", "speed", "quality"]).default("quality"),
  project_type: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  estimate_mid: z.number().nullable().optional(),
  source: z.string().default("naili_get_quotes"),
  // Optional explicit budget the homeowner chose (overrides estimate-derived default)
  budget_range: z.enum(["under_5k", "5k_15k", "15k_50k", "50k_plus"]).optional().nullable(),

  // ── Phase 2 marketplace fields ──
  // OTP token is REQUIRED when the marketplace schema (+ OTP) is live.
  otp_token: z.string().optional().nullable(),
  // TCPA consent — explicit, unbundled. Structurally required on all new leads.
  sms_consent: z.boolean().default(false),
  consent_text: z.string().optional().nullable(),
  // Per-trade qualifying answers (from the wizard), stored as JSONB.
  qualifying_answers: z.record(z.string(), z.unknown()).optional().nullable(),
  // Optional photo URLs (uploaded via the wizard's photo step).
  photo_urls: z.array(z.string()).optional().nullable(),
  // Honeypot — must be empty. If filled, the request is a bot.
  website: z.string().optional().nullable(),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";

    // Rate limit (best-effort, in-memory)
    const rl = rateLimit(ip);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later.", retryAfterSeconds: rl.retryAfterSeconds },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = schema.parse(body);

    /* ── Lead hygiene: honeypot, spam score, dedupe ── */
    const hygiene = scoreLead({
      email: parsed.email,
      phone: parsed.phone,
      first_name: parsed.first_name,
      last_name: parsed.last_name,
      notes: parsed.notes || undefined,
      honeypot: parsed.website,
    });

    const dedupe = await isDuplicateLead({
      phone: parsed.phone,
      project_type: parsed.project_type,
    });

    const isMarketplace = await marketplaceEnabled();

    /* ── OTP enforcement (Phase 2, non-negotiable) ──
       When the marketplace schema is live, a verified OTP token is REQUIRED
       before a lead may be created. When the schema is NOT yet live (DDL
       blocked), OTP cannot run — so the lead is created with status "new"
       but flagged as UNVERIFIED so it can never be routed to a contractor
       until verification infrastructure exists. This is fail-closed: we
       never silently present an unverified lead as routable. */
    let otpStatus: "verified" | "pending" | "unavailable" = "unavailable";
    if (isMarketplace) {
      if (!parsed.otp_token || !validateOtpToken(parsed.otp_token, parsed.phone)) {
        return NextResponse.json(
          { error: "Please verify your phone number before submitting." },
          { status: 403 }
        );
      }
      otpStatus = "verified";
    } else {
      // Schema not live: we cannot verify. Store as pending-verification so
      // nothing routes to a contractor. Honest, documented fallback.
      otpStatus = "pending";
    }

    const quarantine = hygiene.quarantine || dedupe.duplicate;

    /* ── TCPA consent check ──
       Consent is structurally required. If the consent column is unavailable
       (schema not applied), we fail closed on the NEW marketplace path only if
       the caller is trying to assert consent we can't store; for the legacy
       estimate-integrated path we require the checkbox regardless. */
    if (!parsed.sms_consent) {
      return NextResponse.json(
        { error: "Please agree to be contacted by matched pros before submitting." },
        { status: 400 }
      );
    }

    /* ── Enrich with project data (existing behavior, preserved) ── */
    let enrichment: Record<string, unknown> = {};
    if (parsed.project_id) {
      try {
        const { data: project } = await supabaseAdmin
          .from("projects")
          .select("*")
          .eq("id", parsed.project_id)
          .single();

        if (project) {
          const { data: estimate } = await supabaseAdmin
            .from("estimates")
            .select("*")
            .eq("project_id", parsed.project_id)
            .order("created_at", { ascending: false })
            .limit(1)
            .single();

          const { data: brief } = await supabaseAdmin
            .from("project_briefs")
            .select("*")
            .eq("project_id", parsed.project_id)
            .order("created_at", { ascending: false })
            .limit(1)
            .single();

          enrichment = {
            project_type:
              project.project_category || parsed.project_type || null,
            scope_summary: project.notes || null,
            photo_urls: project.uploaded_image_urls || [],
            estimate_low: estimate?.low_estimate || null,
            estimate_mid:
              estimate?.mid_estimate || parsed.estimate_mid || null,
            estimate_high: estimate?.high_estimate || null,
            brief_summary: brief?.summary || null,
          };

          await supabaseAdmin
            .from("projects")
            .update({ status: "lead_submitted", updated_at: new Date().toISOString() })
            .eq("id", parsed.project_id)
            .then(() => {});
        }
      } catch {
        console.warn("Project enrichment failed, continuing without it");
      }
    }

    /* ── Budget range from estimate (existing) ── */
    const estMid =
      (enrichment.estimate_mid as number) || parsed.estimate_mid || 0;
    let budget_range = parsed.budget_range || "15k_50k";
    if (!parsed.budget_range && estMid > 0) {
      if (estMid < 5000) budget_range = "under_5k";
      else if (estMid < 15000) budget_range = "5k_15k";
      else if (estMid < 50000) budget_range = "15k_50k";
      else budget_range = "50k_plus";
    }

    const now = new Date().toISOString();
    const phone = normalizePhone(parsed.phone);

    /* ── Base lead (columns guaranteed to exist in original schema) ── */
    const leadMinimal: Record<string, unknown> = {
      first_name: parsed.first_name,
      last_name: parsed.last_name,
      email: parsed.email.trim().toLowerCase(),
      phone,
      zip_code: parsed.zip_code,
      preferred_timing: parsed.preferred_timing,
      budget_range,
      priority: parsed.priority,
      status: quarantine ? "quarantined" : "new",
      notes: parsed.notes || null,
      project_id: parsed.project_id || null,
    };

    /* ── Core (adds columns from earlier + Phase 2 migrations, when present) ── */
    const leadCore: Record<string, unknown> = {
      ...leadMinimal,
      source: parsed.source,
      address: parsed.address || null,
      project_type:
        (enrichment.project_type as string) || parsed.project_type || null,
    };

    // Phase 2 columns — only attach if they exist live (graceful degradation).
    const phase2Cols: Record<string, unknown> = {};
    const wanted: Array<[string, unknown]> = [
      ["scope_summary", enrichment.scope_summary || null],
      ["photo_urls", parsed.photo_urls?.length ? parsed.photo_urls : (enrichment.photo_urls as string[]) || []],
      ["estimate_low", enrichment.estimate_low || null],
      ["estimate_mid", enrichment.estimate_mid || parsed.estimate_mid || null],
      ["estimate_high", enrichment.estimate_high || null],
      ["brief_summary", enrichment.brief_summary || null],
      ["sms_consent", parsed.sms_consent],
      ["consent_text", parsed.consent_text || null],
      ["consent_at", now],
      ["consent_ip", ip],
      ["qualifying_answers", parsed.qualifying_answers || null],
      ["otp_verified", otpStatus === "verified"],
      ["otp_status", otpStatus],
      ["quarantine_status", quarantine ? (hygiene.verdict === "blocked" ? "blocked" : "suspect") : null],
      ["spam_reasons", hygiene.reasons.length ? hygiene.reasons : null],
    ];
    for (const [col, val] of wanted) {
      if (await columnExists("leads", col)) phase2Cols[col] = val;
    }

    const leadFull: Record<string, unknown> = { ...leadCore, ...phase2Cols };

    /* ── Insert with graceful degradation: full → core → minimal ── */
    let { data, error } = await supabaseAdmin
      .from("leads")
      .insert(leadFull)
      .select()
      .single();

    if (error) {
      console.warn("Full lead insert failed, trying core:", error.message);
      const r2 = await supabaseAdmin.from("leads").insert(leadCore).select().single();
      data = r2.data;
      error = r2.error;
    }
    if (error) {
      console.warn("Core lead insert failed, trying minimal:", error.message);
      const r3 = await supabaseAdmin.from("leads").insert(leadMinimal).select().single();
      data = r3.data;
      error = r3.error;
    }
    if (error) {
      console.error("Lead insert error (all tiers failed):", error);
      return NextResponse.json(
        { error: "We couldn't save your request right now. Please try again in a moment.", detail: error.message },
        { status: 500 }
      );
    }

    // If deduped, note it but still return success (the lead already exists).
    if (data?.id) {
      await recordAttribution({
        leadId: data.id,
        stage: "lead_created",
        detail: { source: parsed.source, category: parsed.project_type || null, otp: otpStatus },
      });

      // Route to pros (max 3) when schema live + lead is routable
      // (OTP verified, not quarantined/blocked). Fail-soft: routing
      // failure never fails the lead submission.
      const routable = otpStatus === "verified" && quarantine !== true;
      if (routable) {
        const routing = await routeLead({
          leadId: data.id,
          projectType: (data.project_type as string) || parsed.project_type || null,
          zipCode: (data.zip_code as string) || parsed.zip_code || null,
          isEmergency: parsed.preferred_timing === "asap",
          budgetRange: parsed.budget_range || null,
        });
        if (routing && routing.matched > 0) {
          await recordAttribution({
            leadId: data.id,
            stage: "matched",
            detail: { count: routing.matched, candidates: routing.candidates },
          });
        }
      }
    }

    return NextResponse.json({
      lead: data,
      success: true,
      hygiene: { verdict: hygiene.verdict, quarantine },
      deduplicated: dedupe.duplicate,
      otp: otpStatus,
    });
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      const issues = err.issues || [];
      return NextResponse.json(
        { error: issues[0]?.message || "Please check your information and try again." },
        { status: 400 }
      );
    }
    console.error("Lead creation error:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again.", detail: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 }
    );
  }
}
