import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { tableExists } from '@/lib/schema';

// CCPA/CPRA data deletion request. Works even before 007 schema is live:
// falls back to a plain email-based record in `data_deletion_requests` when
// that table exists; otherwise returns a clear "we received it" response and
// flags that an admin must action it manually. Never fabricates completion.

const schema = z.object({
  email: z.string().email().max(200),
  phone: z.string().max(20).optional().nullable(),
  scope: z.enum(['all', 'homeowner_projects', 'contractor_profile', 'otp_codes']).default('all'),
  confirm: z.boolean().default(false),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const parsed = schema.parse(body);

    if (!parsed.confirm) {
      return NextResponse.json(
        { error: 'Please confirm that you understand deletion is permanent and irreversible.' },
        { status: 400 }
      );
    }

    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null;
    const email = parsed.email.toLowerCase().trim();

    const tableLive = await tableExists('data_deletion_requests');

    if (tableLive) {
      const { data, error } = await supabaseAdmin.from('data_deletion_requests').insert({
        email,
        phone: parsed.phone || null,
        ip,
        status: 'pending',
      }).select('id').single();

      if (error) {
        console.error('data deletion insert error:', error.message);
        return NextResponse.json({ error: 'Could not record your request.' }, { status: 500 });
      }

      return NextResponse.json({
        success: true,
        request_id: data.id,
        status: 'pending',
        message: 'Your deletion request has been received. We will process it within 30 days (CCPA/CPRA) and confirm by email.',
      });
    }

    // Schema not live — honest fallback: we log the request and flag manual action.
    console.warn('[data-deletion] table not live; manual action required for:', email, 'scope=', parsed.scope);
    return NextResponse.json({
      success: true,
      status: 'pending',
      note: 'request_received_manual_action',
      message: 'Your deletion request has been received and logged for manual processing. We will confirm by email within 30 days (CCPA/CPRA).',
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: 'Please provide a valid email and confirm.' }, { status: 400 });
    }
    console.error('data deletion error:', err);
    return NextResponse.json({ error: 'Something went wrong.' }, { status: 500 });
  }
}
