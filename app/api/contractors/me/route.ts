import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { tableExists } from '@/lib/schema';

// Contractor dashboard data: profile + active matched leads + performance.
// All gated on 007 schema. When not live, returns a clear `available:false`
// so the UI shows an honest "matching not live yet" state (never fake data).

export async function GET(req: NextRequest) {
  try {
    const contractorId = req.nextUrl.searchParams.get('contractorId');

    const profilesLive = await tableExists('contractor_profiles');
    const matchesLive = await tableExists('lead_matches');

    if (!profilesLive) {
      return NextResponse.json({
        available: false,
        reason: 'contractor_profiles not present (007 schema not applied)',
        profile: null,
        leads: [],
      });
    }

    if (!contractorId) {
      return NextResponse.json({ error: 'Missing contractor id.' }, { status: 400 });
    }

    // Profile
    const { data: profile, error: pErr } = await supabaseAdmin
      .from('contractor_profiles')
      .select('*')
      .eq('id', contractorId)
      .maybeSingle();

    if (pErr || !profile) {
      // Maybe they exist under a different id / not claimed yet
      return NextResponse.json({
        available: true,
        profile: null,
        leads: [],
        error: pErr ? pErr.message : 'Profile not found.',
      });
    }

    let leads: any[] = [];
    if (matchesLive) {
      const { data: matches, error: mErr } = await supabaseAdmin
        .from('lead_matches')
        .select('id, lead_id, rank, status, response_deadline, sent_at, created_at, decline_reason')
        .eq('contractor_id', contractorId)
        .in('status', ['pending', 'sent', 'accepted', 'won'])
        .order('created_at', { ascending: false })
        .limit(50);

      if (!mErr && matches?.length) {
        const leadIds = matches.map((m) => m.lead_id);
        const { data: leadsData, error: lErr } = await supabaseAdmin
          .from('leads')
          .select('id, project_type, scope_summary, notes, address, zip_code, preferred_timing, budget_range, created_at, photo_urls')
          .in('id', leadIds);
        const leadMap = new Map((leadsData || []).map((l) => [l.id, l]));
        leads = matches.map((m) => ({
          match_id: m.id,
          rank: m.rank,
          status: m.status,
          response_deadline: m.response_deadline,
          sent_at: m.sent_at,
          matched_at: m.created_at,
          lead: leadMap.get(m.lead_id) || null,
        }));
      }
    }

    return NextResponse.json({
      available: true,
      profile: {
        id: profile.id,
        business_name: profile.business_name,
        contact_name: profile.contact_name,
        email: profile.email,
        phone: profile.phone,
        trades: profile.trades,
        service_zip_codes: profile.service_zip_codes,
        verification_status: profile.verification_status,
        license_status: profile.license_status,
        insurance_status: profile.insurance_status,
        is_active: profile.is_active,
        paused_until: profile.paused_until,
        current_capacity: profile.current_capacity,
        prybar_tier: profile.prybar_tier,
        prybar_account_id: profile.prybar_account_id,
        // performance
        response_score: profile.response_score,
        accept_rate: profile.accept_rate,
        win_rate: profile.win_rate,
        review_score: profile.review_score,
        review_count: profile.review_count,
        lead_count: profile.lead_count,
        accepted_count: profile.accepted_count,
        won_count: profile.won_count,
      },
      leads,
    });
  } catch (err) {
    console.error('Contractor me error:', err);
    return NextResponse.json({ error: 'Something went wrong.' }, { status: 500 });
  }
}
