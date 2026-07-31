import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { tableExists } from '@/lib/schema';
import { recordAttribution } from '@/lib/prybar/attribution';

// Admin review of a contractor verification: approve / reject / request more
// info. Gated on NAILI_ADMIN_TOKEN. Only approved contractors receive leads
// and appear publicly. Writes an admin_actions + contractor_verification_events
// trail for auditability.

function isAdmin(req: NextRequest): boolean {
  const token = process.env.NAILI_ADMIN_TOKEN;
  if (!token) return false;
  return (req.headers.get('authorization') || '') === `Bearer ${token}`;
}

const ALLOWED = ['approved', 'rejected', 'request_more_info'];

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!isAdmin(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const contractorId = params.id;
    const body = await req.json().catch(() => ({}));
    const { decision, notes } = body;

    if (!ALLOWED.includes(decision)) {
      return NextResponse.json(
        { error: 'decision must be approved | rejected | request_more_info' },
        { status: 400 }
      );
    }
    if (!(await tableExists('contractor_profiles'))) {
      return NextResponse.json(
        { error: 'contractor_profiles not present (007 schema not applied).' },
        { status: 503 }
      );
    }

    const now = new Date().toISOString();
    const update: Record<string, unknown> = {
      verification_status: decision,
      verification_notes: notes || null,
      admin_reviewed_at: now,
      updated_at: now,
    };
    if (decision === 'approved') {
      update.verified_at = now;
      update.is_public = true;
      update.license_status = body.license_status || 'verified';
      update.insurance_status = body.insurance_status || 'verified';
      update.license_verified_at = now;
    }

    const { data: profile, error: upErr } = await supabaseAdmin
      .from('contractor_profiles')
      .update(update)
      .eq('id', contractorId)
      .select('id, business_name, email')
      .single();

    if (upErr || !profile) {
      return NextResponse.json({ error: 'Could not update contractor.' }, { status: 500 });
    }

    // Audit trail
    if (await tableExists('admin_actions')) {
      const { error: ae } = await supabaseAdmin.from('admin_actions').insert({
        admin_id: null,
        action: `verification_${decision}`,
        target_type: 'contractor',
        target_id: contractorId,
        detail: { notes: notes || null, license_status: update.license_status, insurance_status: update.insurance_status },
      });
      if (ae) console.error('admin action insert error:', ae.message);
    }
    if (await tableExists('contractor_verification_events')) {
      const { error: ve } = await supabaseAdmin.from('contractor_verification_events').insert({
        contractor_id: contractorId,
        event_type: `verification_${decision}`,
        detail: { notes: notes || null, status: decision },
      });
      if (ve) console.error('verification event insert error:', ve.message);
    }

    return NextResponse.json({ success: true, decision, contractor_id: contractorId });
  } catch (err) {
    console.error('Admin review error:', err);
    return NextResponse.json({ error: 'Something went wrong.' }, { status: 500 });
  }
}
