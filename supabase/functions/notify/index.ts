// Supabase Edge Function: notify
// Central notification dispatcher. Given a recipient + category, it delivers to
// every channel the user has enabled in notification_preferences:
//   in_app  -> insert into app_notifications
//   push    -> Expo push API (profiles.push_token)
//   sms     -> Twilio REST (profiles.phone)
//   email   -> Resend (auth.users email)
//
// Deploy:  supabase functions deploy notify
// Secrets: supabase secrets set TWILIO_ACCOUNT_SID=... TWILIO_AUTH_TOKEN=... \
//            TWILIO_MESSAGING_SERVICE_SID=...  (or TWILIO_PHONE_NUMBER=...) \
//            RESEND_API_KEY=...  NOTIFY_FROM_EMAIL="Sendy <noreply@sendylogistics.com>"
// (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are injected automatically.)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

type Channel = 'in_app' | 'push' | 'sms' | 'email';

interface NotifyPayload {
  userId: string;
  category: string;            // offers | offer_updates | delivery_updates | messages | verification | payments | account | marketing
  type?: string;               // fine-grained type stored on the in-app row
  title: string;
  body?: string;
  data?: Record<string, unknown>;
  /** channels to force on regardless of prefs (e.g. account security) */
  force?: Channel[];
}

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const payload = (await req.json()) as NotifyPayload;
    if (!payload.userId || !payload.category || !payload.title) {
      return json({ error: 'userId, category and title are required' }, 400);
    }

    const admin = createClient(SUPABASE_URL, SERVICE_KEY);

    // 1. Resolve preferences + recipient contact info.
    const [{ data: prefs }, { data: profile }, { data: userRes }] = await Promise.all([
      admin.from('notification_preferences').select('*').eq('user_id', payload.userId).maybeSingle(),
      admin.from('profiles').select('phone, push_token, full_name').eq('id', payload.userId).maybeSingle(),
      admin.auth.admin.getUserById(payload.userId),
    ]);

    const channels: Record<string, boolean> =
      (prefs?.channels?.[payload.category] as Record<string, boolean>) ?? {
        in_app: true, push: true, sms: false, email: false,
      };
    const forced = new Set(payload.force ?? []);
    const on = (c: Channel) => forced.has(c) || channels[c] === true;
    const masterOn = (c: Channel) =>
      c === 'push' ? prefs?.push_enabled !== false
      : c === 'sms' ? prefs?.sms_enabled !== false
      : c === 'email' ? prefs?.email_enabled !== false
      : true;

    const results: Record<string, unknown> = {};

    // 2. In-app (always recorded unless explicitly disabled).
    if (on('in_app')) {
      const { error } = await admin.from('app_notifications').insert({
        user_id: payload.userId,
        type: payload.type ?? payload.category,
        title: payload.title,
        body: payload.body ?? null,
        data: payload.data ?? null,
      });
      results.in_app = error ? `error: ${error.message}` : 'sent';
    }

    // 3. Push via Expo.
    if (on('push') && masterOn('push') && profile?.push_token) {
      const res = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: profile.push_token,
          title: payload.title,
          body: payload.body ?? '',
          data: payload.data ?? {},
          sound: 'default',
        }),
      });
      results.push = res.ok ? 'sent' : `error: ${res.status}`;
    }

    // 4. SMS via Twilio.
    if (on('sms') && masterOn('sms') && profile?.phone) {
      results.sms = await sendSms(profile.phone, `${payload.title}${payload.body ? `: ${payload.body}` : ''}`);
    }

    // 5. Email via Resend.
    const email = userRes?.user?.email;
    if (on('email') && masterOn('email') && email) {
      results.email = await sendEmail(email, payload.title, payload.body ?? payload.title);
    }

    return json({ ok: true, results });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'unknown error' }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function formatPhone(phone: string): string {
  const d = phone.replace(/\D/g, '');
  if (d.length === 10) return `+1${d}`;
  if (d.length === 11 && d.startsWith('1')) return `+${d}`;
  if (d.length > 10) return `+${d}`;
  return phone;
}

async function sendSms(to: string, body: string): Promise<string> {
  const sid = Deno.env.get('TWILIO_ACCOUNT_SID');
  const token = Deno.env.get('TWILIO_AUTH_TOKEN');
  const msgService = Deno.env.get('TWILIO_MESSAGING_SERVICE_SID');
  const from = Deno.env.get('TWILIO_PHONE_NUMBER');
  if (!sid || !token || (!msgService && !from)) return 'skipped: twilio not configured';

  const form = new URLSearchParams({ To: formatPhone(to), Body: body });
  if (msgService) form.set('MessagingServiceSid', msgService);
  else form.set('From', from!);

  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${btoa(`${sid}:${token}`)}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form.toString(),
  });
  return res.ok ? 'sent' : `error: ${res.status}`;
}

async function sendEmail(to: string, subject: string, text: string): Promise<string> {
  const key = Deno.env.get('RESEND_API_KEY');
  const from = Deno.env.get('NOTIFY_FROM_EMAIL') ?? 'Sendy <onboarding@resend.dev>';
  if (!key) return 'skipped: resend not configured';

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to,
      subject,
      html: `<div style="font-family:system-ui,sans-serif;max-width:480px"><h2 style="color:#D96727">${subject}</h2><p style="color:#16231B;font-size:15px;line-height:1.5">${text}</p><p style="color:#94A3B8;font-size:12px">— Sendy Logistics</p></div>`,
    }),
  });
  return res.ok ? 'sent' : `error: ${res.status}`;
}
