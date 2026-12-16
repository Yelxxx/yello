/**
 * Supabase Edge Function: push-doodle-widget
 *
 * Triggered via a Supabase Database Webhook on `public.board_items` INSERT.
 * Sends:
 *   1. Native Expo Push (FCM/APNs) for Android/iOS native builds (wakes doodle widget)
 *   2. Web Push (VAPID) for iOS 16.4+ Home Screen PWAs & desktop/Android browsers
 *
 * Set secrets in Supabase:
 *   supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=...
 * Deploy with:
 *   supabase functions deploy push-doodle-widget
 */

// @ts-nocheck — Deno Edge Runtime file (excluded from React Native tsconfig)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

function describeItem(type: string): string {
  switch (type) {
    case 'doodle':
      return 'drew a new doodle';
    case 'note':
      return 'sent you a sticky note';
    case 'polaroid':
      return 'shared a new polaroid';
    case 'voice':
      return 'left a voice message';
    default:
      return 'left something new on your board';
  }
}

Deno.serve(async (req) => {
  try {
    const payload = await req.json();
    const record = payload?.record;

    if (!record || !record.couple_id) {
      return new Response(JSON.stringify({ skipped: true }), { status: 200 });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const admin = createClient(supabaseUrl, serviceRoleKey);

    const { data: couple } = await admin
      .from('couples')
      .select('partner_a, partner_b')
      .eq('id', record.couple_id)
      .maybeSingle();

    if (!couple) {
      return new Response(JSON.stringify({ error: 'Couple not found' }), { status: 404 });
    }

    const recipientId =
      couple.partner_a === record.author_id ? couple.partner_b : couple.partner_a;

    if (!recipientId) {
      return new Response(JSON.stringify({ skipped: 'No paired partner yet' }), { status: 200 });
    }

    const { data: recipientProfile } = await admin
      .from('profiles')
      .select('push_token, web_push_subscription')
      .eq('id', recipientId)
      .maybeSingle();

    const title = 'Yello!';
    const body = `${record.author_name || 'Your partner'} ${describeItem(record.type)}.`;
    const results: Record<string, unknown> = {};

    // 1. Native Expo Push (Android/iOS native builds)
    if (recipientProfile?.push_token) {
      const pushRes = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          to: recipientProfile.push_token,
          priority: 'high',
          _contentAvailable: true,
          title,
          body,
          data: {
            action: record.type === 'doodle' ? 'refresh_doodle_widget' : 'open_board',
            itemId: record.id,
          },
        }),
      });
      results.expoPush = await pushRes.json();
    }

    // 2. Web Push (iOS 16.4+ Home Screen PWA & browsers)
    const vapidPublic = Deno.env.get('VAPID_PUBLIC_KEY') ?? '';
    const vapidPrivate = Deno.env.get('VAPID_PRIVATE_KEY') ?? '';

    if (recipientProfile?.web_push_subscription && vapidPublic && vapidPrivate) {
      webpush.setVapidDetails('mailto:hello@yello.app', vapidPublic, vapidPrivate);
      await webpush.sendNotification(
        recipientProfile.web_push_subscription,
        JSON.stringify({ title, body, url: '/' })
      );
      results.webPush = 'sent';
    }

    return new Response(JSON.stringify({ ok: true, results }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
});
