/**
 * Supabase Edge Function: push-doodle-widget
 *
 * Handles BOTH:
 *   1. Supabase Database Webhook on `public.board_items` INSERT (doodle, note, polaroid, voice)
 *   2. Direct `bee_buzz` calls from the app's "Send a Buzz" button
 *
 * Sends BOTH:
 *   - Native Expo Push (FCM/APNs) for Android/iOS native builds
 *   - Web Push (VAPID) for iOS 16.4+ Home Screen PWAs & Android/Desktop browsers
 *
 * Deploy with:
 *   npx supabase functions deploy push-doodle-widget
 */

// @ts-nocheck — Deno Edge Runtime file (excluded from React Native tsconfig)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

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
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  try {
    const payload = await req.json();

    let coupleId: string | undefined;
    let authorId: string | undefined;
    let authorName = 'Your partner';
    let body = 'Left something new on your board.';
    let action = 'open_board';
    let itemId: string | undefined;

    if (payload?.event === 'bee_buzz') {
      coupleId = payload.coupleId;
      authorId = payload.authorId;
      authorName = payload.authorName || 'Your partner';
      body = `${authorName} is thinking of you.`;
      action = 'bee_buzz';
    } else if (payload?.record?.couple_id) {
      const record = payload.record;
      coupleId = record.couple_id;
      authorId = record.author_id;
      authorName = record.author_name || 'Your partner';
      body = `${authorName} ${describeItem(record.type)}.`;
      action = record.type === 'doodle' ? 'refresh_doodle_widget' : 'open_board';
      itemId = record.id;
    } else {
      return new Response(JSON.stringify({ skipped: true }), {
        status: 200,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const admin = createClient(supabaseUrl, serviceRoleKey);

    const { data: couple } = await admin
      .from('couples')
      .select('partner_a, partner_b')
      .eq('id', coupleId)
      .maybeSingle();

    if (!couple) {
      return new Response(JSON.stringify({ error: 'Couple not found' }), {
        status: 404,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const recipientId = couple.partner_a === authorId ? couple.partner_b : couple.partner_a;
    if (!recipientId) {
      return new Response(JSON.stringify({ skipped: 'No paired partner yet' }), {
        status: 200,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const { data: recipientProfile } = await admin
      .from('profiles')
      .select('push_token, web_push_subscription')
      .eq('id', recipientId)
      .maybeSingle();

    const title = 'Yello!';
    const results: Record<string, unknown> = {};

    // 1. Native Expo Push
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
          data: { action, itemId },
        }),
      });
      results.expoPush = await pushRes.json();
    }

    // 2. Web Push (iOS 16.4+ Home Screen PWA & Android/Desktop browsers)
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
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }
});
