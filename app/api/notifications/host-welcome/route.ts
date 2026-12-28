import { timingSafeEqual } from 'node:crypto';
import { getSupabaseAdmin } from '@/lib/server/stageVotesAuth';
import { sendHostWelcomeEmail, WelcomeEmailRejected } from '@/lib/server/hostWelcomeEmail';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function authorized(request: Request, secret: string | undefined) {
  if (!secret) return false;
  const actual = Buffer.from(request.headers.get('authorization') || '');
  const expected = Buffer.from('Bearer ' + secret);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

async function dispatch(id: string | null, limit: number) {
  // Explicit cutover switch: no customer sends in previews or before the old monitor stops.
  if (process.env.HOST_WELCOME_ENABLED !== 'true') return Response.json({ enabled: false, sent: 0 });
  if (!process.env.RESEND_API_KEY || !process.env.SIGNUP_NOTIFICATION_FROM) {
    return Response.json({ error: 'Welcome emails are not configured.' }, { status: 503 });
  }
  const admin = getSupabaseAdmin();
  let sent = 0, failed = 0;
  for (let i = 0; i < limit; i++) {
    const { data, error } = await admin.rpc('claim_host_welcome_email', { p_id: id });
    if (error) throw new Error('Unable to claim welcome email.');
    const row = data?.[0];
    if (!row) break;
    try {
      const providerId = await sendHostWelcomeEmail(row.id, row.owner_email);
      const { data: recorded, error: saveError } = await admin.from('host_welcome_emails').update({
        sent_at: new Date().toISOString(), provider_id: providerId,
        locked_until: null, lock_token: null, last_error: null,
      }).eq('id', row.id).eq('lock_token', row.lock_token).select('id');
      if (saveError || !recorded?.length) throw new Error('Unable to record provider acceptance.');
      sent++;
    } catch (error) {
      // A definitive rejection can restart the window only if there was no previous
      // ambiguous attempt. Unknown errors may include a lost provider acknowledgement.
      const safe = error instanceof WelcomeEmailRejected && error.definitive && row.attempts_since_safe === 1;
      const message = error instanceof WelcomeEmailRejected ? error.message : 'Welcome request or acknowledgement failed.';
      const { error: saveError } = await admin.from('host_welcome_emails').update({
        locked_until: null, lock_token: null, last_error: message,
        next_attempt_at: new Date(Date.now() + 15 * 60_000).toISOString(),
        ...(safe ? { first_attempt_at: null, attempts_since_safe: 0 } : {}),
      }).eq('id', row.id).eq('lock_token', row.lock_token);
      if (saveError) throw new Error('Unable to record welcome email failure.');
      // No recipients, provider responses or credentials in logs.
      console.error('Host welcome email failed:', message);
      failed++;
    }
    if (i + 1 < limit) await new Promise(resolve => setTimeout(resolve, 600));
  }
  return Response.json({ sent, failed }, { status: failed ? 502 : 200 });
}

export async function POST(request: Request) {
  if (!authorized(request, process.env.SIGNUP_NOTIFICATION_WEBHOOK_SECRET)) {
    return Response.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: 'Invalid JSON.' }, { status: 400 }); }
  if (body?.type !== 'INSERT' || body?.schema !== 'public' || body?.table !== 'host_welcome_emails'
    || typeof body?.record?.id !== 'string'
    || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.record.id)) {
    return Response.json({ error: 'Invalid welcome email event.' }, { status: 400 });
  }
  try { return await dispatch(body.record.id, 1); }
  catch { return Response.json({ error: 'Unable to process welcome email.' }, { status: 500 }); }
}

export async function GET(request: Request) {
  if (!authorized(request, process.env.CRON_SECRET)) return Response.json({ error: 'Unauthorized.' }, { status: 401 });
  try { return await dispatch(null, 4); }
  catch { return Response.json({ error: 'Unable to process welcome emails.' }, { status: 500 }); }
}
