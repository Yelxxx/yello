/**
 * Supabase Edge Function: push-doodle-widget
 *
 * Triggered via a Supabase Database Webhook on `public.board_items` INSERT.
 * When a partner sends a new `doodle`, this function sends a high-priority
 * background push notification via Expo Push Service (FCM on Android / APNs on iOS)
 * so the recipient's phone wakes `YELLO_BACKGROUND_WIDGET_PUSH` and updates the
 * actual Home Screen Widget in realtime without opening the app.
 *
 * Deploy with:
 *   supabase functions deploy push-doodle-widget
 */

// @ts-nocheck — Deno Edge Runtime file (excluded from React Native tsconfig)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req) => {
  try {
    const payload = await req.json();
    const record = payload?.record;

    if (!record || record.type !== 'doodle') {
      return new Response(JSON.stringify({ skipped: true }), { status: 200 });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const admin = createClient(supabaseUrl, serviceRoleKey);

    // Find the recipient partner in this couple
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
      .select('push_token')
      .eq('id', recipientId)
      .maybeSingle();

    const pushToken = recipientProfile?.push_token;
    if (!pushToken) {
      return new Response(JSON.stringify({ skipped: 'No push token registered' }), { status: 200 });
    }

    // Send high-priority push with _contentAvailable so Android/iOS wakes the widget sync task
    const pushRes = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        to: pushToken,
        priority: 'high',
        _contentAvailable: true,
        title: `New doodle from ${record.author_name}`,
        body: 'Your Yello! home screen widget has been updated.',
        data: {
          action: 'refresh_doodle_widget',
          itemId: record.id,
        },
      }),
    });

    const pushResult = await pushRes.json();
    return new Response(JSON.stringify({ ok: true, pushResult }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
});
