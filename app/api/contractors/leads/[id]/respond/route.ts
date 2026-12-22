import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { tableExists } from '@/lib/schema';
import { recordAttribution } from '@/lib/prybar/attribution';
import { pushLeadToPrybar } from '@/lib/prybar/client';
import { trackEvent } from '@/lib/analytics/events';

// Accept / decline a matched lead on behalf of the authenticated contractor.
// Identifies the contractor by their auth user id (passed as contractorId for
// now — in production this should come from the session; schema `auth_user_id`
// links it once 007 is live and Auth is wired to contractor_profiles).
//
// On ACCEPT: mark match accepted, attribute "accepted", and push the lead to
// Prybar (idempotent, source=naili) so the pro can quote/schedule/run it.
// On DECLINE: mark declined with reason; worker reroutes to next-best pro.

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const matchId = params.id;
    const body = await req.json().catch(() => ({}));
    const { contractorId, accept, decline_reason } = body;

    if (!contractorId) {
      return NextResponse.json({ error: 'Missing contractor id.' }, { status: 400 });
    }
    if (typeof accept !== 'boolean') {
      return NextResponse.json({ error: 'Missing accept decision.' }, { status: 400 });
    }
    if (!accept && !decline_reason) {
      return NextResponse.json(
        { error: 'A decline reason is required when declining.' },
        { status: 400 }
      );
    }

    if (!(await tableExists('lead_matches'))) {
      return NextResponse.json(
        { error: 'Matching is not live yet (007 schema not applied).' },
        { status: 503 }
      );
    }

    // Load the match
    const { data: match, error: matchErr } = await supabaseAdmin
      .from('lead_matches')
      .select('id, lead_id, contractor_id, status')
      .eq('id', matchId)
      .maybeSingle();
    if (matchErr || !match) {
      return NextResponse.json({ error: 'Match not found.' }, { status: 404 });
    }
    if (match.contractor_id !== contractorId) {
      return NextResponse.json({ error: 'Not your match.' }, { status: 403 });
    }
    if (match.status !== 'pending') {
      return NextResponse.json(
        { error: `This match is already ${match.status}.` },
        { status: 409 }
      );
    }

    const now = new Date().toISOString();

    if (accept) {
      const { error: upErr } = await supabaseAdmin
        .from('lead_matches')
        .update({ status: 'accepted', responded_at: now, accepted_at: now, updated_at: now })
        .eq('id', matchId);
      if (upErr) {
        return NextResponse.json({ error: 'Could not update match.' }, { status: 500 });
      }

      // Attribution: accepted
      await recordAttribution({
        leadId: match.lead_id,
        contractorId,
        stage: 'accepted',
        detail: { match_id: matchId },
      });

      // Push the lead to Prybar so the pro can work it (quote/schedule/invoice).
      // Idempotent by lead id; source=naili.
      const { data: lead } = await supabaseAdmin
        .from('leads')
        .select('id, first_name, last_name, project_type, scope_summary, address, zip_code, preferred_timing, budget_range, qualifying_answers, photo_urls, notes')
        .eq('id', match.lead_id)
        .maybeSingle();

      const prybar = await pushLeadToPrybar({
        leadId: match.lead_id,
        projectType: lead?.project_type,
        summary: lead?.scope_summary || lead?.notes,
        streetAddress: lead?.address,
        zip: lead?.zip_code,
        preferredTiming: lead?.preferred_timing,
        budgetRange: lead?.budget_range,
        qualifyingAnswers: lead?.qualifying_answers,
        photoUrls: lead?.photo_urls,
        notes: lead?.notes,
        firstName: lead?.first_name,
        lastName: lead?.last_name,
      });

      if (prybar.ok && prybar.delivered) {
        await recordAttribution({
          leadId: match.lead_id,
          contractorId,
          stage: 'prybar_record',
          detail: { mode: prybar.mode },
        });
      }

      await trackEvent({
        event: 'lead_accepted',
        properties: { lead_id: match.lead_id, contractor_id: contractorId, prybar_mode: prybar.mode },
      });

      return NextResponse.json({
        success: true,
        decision: 'accepted',
        prybar: { queued: prybar.queued, delivered: prybar.delivered, mode: prybar.mode },
      });
    }

    // Decline
    const { error: deErr } = await supabaseAdmin
      .from('lead_matches')
      .update({ status: 'declined', responded_at: now, decline_reason, updated_at: now })
      .eq('id', matchId);
    if (deErr) {
      return NextResponse.json({ error: 'Could not update match.' }, { status: 500 });
    }

    // Log + let the worker reroute to next-best.
    const { error: logErr } = await supabaseAdmin.from('routing_log').insert({
      lead_id: match.lead_id,
      event: 'declined',
      chosen_contractor: match.contractor_id,
      reason: decline_reason,
    });
    if (logErr) console.error('routing_log insert error:', logErr.message);

    await trackEvent({
      event: 'lead_declined',
      properties: { lead_id: match.lead_id, contractor_id: contractorId, reason: decline_reason },
    });

    return NextResponse.json({ success: true, decision: 'declined' });
  } catch (err) {
    console.error('Match respond error:', err);
    return NextResponse.json({ error: 'Something went wrong.' }, { status: 500 });
  }
}
