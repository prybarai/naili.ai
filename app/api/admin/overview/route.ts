import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { tableExists } from '@/lib/schema';
import { getAttributionFunnel } from '@/lib/prybar/attribution';

// Admin overview: attribution funnel + counts of pending verifications and
// quarantined leads. Gated on the NAILI_ADMIN_TOKEN (Bearer) so this is never
// publicly exposed. Returns honest `available:false` when schema not live.

function isAdmin(req: NextRequest): boolean {
  const token = process.env.NAILI_ADMIN_TOKEN;
  if (!token) return false; // no token configured → admin disabled (safe default)
  const auth = req.headers.get('authorization') || '';
  return auth === `Bearer ${token}`;
}

export async function GET(req: NextRequest) {
  if (!isAdmin(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const funnel = await getAttributionFunnel(); // null when schema not live

    let pendingVerifications = null;
    let quarantinedLeads = null;

    if (await tableExists('contractor_profiles')) {
      const { count: pv } = await supabaseAdmin
        .from('contractor_profiles')
        .select('id', { count: 'exact', head: true })
        .eq('verification_status', 'pending');
      pendingVerifications = pv;
    }

    if (await tableExists('leads') && await tableExists('leads')) {
      const { count: ql } = await supabaseAdmin
        .from('leads')
        .select('id', { count: 'exact', head: true })
        .in('quarantine_status', ['suspect', 'blocked']);
      quarantinedLeads = ql;
    }

    return NextResponse.json({
      available: funnel !== null,
      attribution_funnel: funnel,
      pending_verifications: pendingVerifications,
      quarantined_leads: quarantinedLeads,
    });
  } catch (err) {
    console.error('Admin overview error:', err);
    return NextResponse.json({ error: 'Something went wrong.' }, { status: 500 });
  }
}
