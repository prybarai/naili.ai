import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { tableExists } from '@/lib/schema';
import { provisionContractor } from '@/lib/prybar/client';
import { trackEvent } from '@/lib/analytics/events';

const signupSchema = z.object({
  first_name: z.string().min(1).max(100),
  last_name: z.string().min(1).max(100),
  email: z.string().email().max(200),
  phone: z.string().max(20).optional().nullable(),
  company_name: z.string().max(200).optional().nullable(),
  years_experience: z.number().int().min(0).max(100).optional().nullable(),
  license_number: z.string().max(100).optional().nullable(),
  license_state: z.string().max(2).optional().nullable(),
  website_url: z.string().url().max(300).optional().nullable().or(z.literal('')),
  crew_size: z.number().int().min(1).max(10000).optional().nullable(),
  trades: z.array(z.string()).max(20).optional().default([]),
  service_zip_codes: z.array(z.string()).max(500).optional().default([]),
  preferred_lead_volume: z.string().max(20).optional().nullable(),
  insurance_cert_url: z.string().max(500).optional().nullable(),
  sms_consent: z.boolean().default(false),
  consent_text: z.string().max(500).optional().nullable(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = signupSchema.parse(body);

    // Normalize input
    const email = parsed.email.toLowerCase().trim();
    const firstName = parsed.first_name.trim();
    const lastName = parsed.last_name.trim();
    const phone = parsed.phone?.trim() || null;
    const companyName = parsed.company_name?.trim() || null;
    const zipArray = Array.isArray(parsed.service_zip_codes) ? parsed.service_zip_codes : [];
    const tradesArray = Array.isArray(parsed.trades) ? parsed.trades : [];

    // Duplicate check (email) — prefer contractor_profiles when live, else contractor_signups
    const profilesLive = await tableExists('contractor_profiles');
    const dupTable = profilesLive ? 'contractor_profiles' : 'contractor_signups';
    const { data: existing } = await supabaseAdmin
      .from(dupTable)
      .select('id')
      .eq('email', email)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { error: 'This email is already registered. We\'ll be in touch soon!' },
        { status: 409 }
      );
    }

    // ── Full marketplace path (007 schema live) ──
    if (profilesLive) {
      const { data: profile, error } = await supabaseAdmin
        .from('contractor_profiles')
        .insert({
          business_name: companyName,
          contact_name: `${firstName} ${lastName}`.trim(),
          email,
          phone,
          trades: tradesArray,
          service_zip_codes: zipArray,
          years_experience: parsed.years_experience ?? null,
          license_number: parsed.license_number?.trim() || null,
          license_state: parsed.license_state?.trim().toUpperCase() || null,
          website_url: parsed.website_url && parsed.website_url !== '' ? parsed.website_url : null,
          crew_size: parsed.crew_size ?? null,
          preferred_lead_volume: parsed.preferred_lead_volume || null,
          insurance_cert_url: parsed.insurance_cert_url || null,
          status: 'pending_verification',
          verification_status: 'unverified',
          sms_consent: parsed.sms_consent,
          consent_text: parsed.consent_text || null,
        })
        .select('id')
        .single();

      if (error) {
        console.error('contractor_profiles insert error:', error);
        return NextResponse.json(
          { error: 'We couldn\'t save your request right now. Please try again in a moment.' },
          { status: 500 }
        );
      }

      const profileId = profile.id;

      // Log verification event (when table exists)
      if (await tableExists('contractor_verification_events')) {
        const { error: verr } = await supabaseAdmin.from('contractor_verification_events').insert({
          contractor_id: profileId,
          event_type: 'signup_submitted',
          detail: { source: 'for_pros_form', status: 'pending' },
        });
        if (verr) console.error('verification event insert error:', verr.message);
      }

      // Queue Prybar provisioning (idempotent outbox — when table exists)
      await provisionContractor({
        contractorId: profileId,
        name: companyName || `${firstName} ${lastName}`,
        email,
        phone,
        trades: tradesArray,
        serviceZipCodes: zipArray,
      });

      await trackEvent({
        event: 'contractor_signup_submitted',
        properties: { trader_count: tradesArray.length, zip_count: zipArray.length, source: 'for_pros_form' },
      });

      return NextResponse.json({
        success: true,
        id: profileId,
        status: 'pending_verification',
        message: 'Your business is registered. We\'ll verify your license and insurance, then activate you for free leads.',
      });
    }

    // ── Legacy fallback path (007 schema not live) ──

    // If neither contractor table exists yet (007 not applied), capture the
    // submission in analytics_events so the signup is not lost, instead of
    // returning a 500 to a real contractor.
    if (!(await tableExists('contractor_signups'))) {
      const { data: pendingDup } = await supabaseAdmin
        .from('analytics_events')
        .select('id')
        .eq('event_name', 'contractor_signup_pending')
        .eq('event_data->>email', email)
        .limit(1);

      if (!pendingDup || pendingDup.length === 0) {
        await supabaseAdmin.from('analytics_events').insert({
          session_id: null,
          event_name: 'contractor_signup_pending',
          event_data: {
            first_name: firstName,
            last_name: lastName,
            email,
            phone,
            company_name: companyName,
            trades: tradesArray,
            service_zip_codes: zipArray,
            years_experience: parsed.years_experience ?? null,
            license_number: parsed.license_number?.trim() || null,
            license_state: parsed.license_state?.trim().toUpperCase() || null,
            website_url: parsed.website_url && parsed.website_url !== '' ? parsed.website_url : null,
            crew_size: parsed.crew_size ?? null,
            preferred_lead_volume: parsed.preferred_lead_volume || null,
            sms_consent: parsed.sms_consent,
            consent_text: parsed.consent_text || null,
            source: 'for_pros_form',
            queued_reason: '007_marketplace_schema.sql not applied',
          },
        });
      }

      return NextResponse.json({
        success: true,
        status: 'pending',
        message: "Your business is registered. We'll verify your license and insurance, then activate you for free leads.",
      });
    }

    const fullPayload = {
      first_name: firstName,
      last_name: lastName,
      email,
      phone,
      company_name: companyName,
      trades: tradesArray,
      service_zip_codes: zipArray,
      years_experience: parsed.years_experience ?? null,
      license_number: parsed.license_number?.trim() || null,
      license_state: parsed.license_state?.trim().toUpperCase() || null,
      website_url: parsed.website_url && parsed.website_url !== '' ? parsed.website_url : null,
      crew_size: parsed.crew_size ?? null,
      preferred_lead_volume: parsed.preferred_lead_volume || null,
      sms_consent: parsed.sms_consent,
      consent_text: parsed.consent_text || null,
      status: 'pending',
    };

    let result = await supabaseAdmin.from('contractor_signups').insert(fullPayload).select('id').single();
    if (result.error) {
      // Minimal fallback (some columns may not exist)
      result = await supabaseAdmin
        .from('contractor_signups')
        .insert({
          first_name: firstName,
          last_name: lastName,
          email,
          phone,
          company_name: companyName,
          status: 'pending',
        })
        .select('id')
        .single();

      if (result.error) {
        console.error('Contractor signup insert error:', result.error);
        return NextResponse.json(
          { error: 'We couldn\'t save your request right now. Please try again in a moment.' },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      id: result.data?.id,
      status: 'pending',
      message: 'Your request has been submitted! We\'ll review your information and be in touch soon.',
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: 'Please check your information and try again.' }, { status: 400 });
    }
    console.error('Contractor signup error:', err);
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
