# Yello! — Supabase & Realtime Home Screen Widget Setup

## 1. Preview Right Away in Expo Go
```bash
npx expo start
```
Create an account, pair a board, draw doodles, snap polaroids, and record up to 30-second voice messages immediately in local mode.

---

## 2. Connect Supabase for Live Couple Sync
1. Create a free project at https://supabase.com.
2. Open the **SQL Editor** and run `supabase/schema.sql`.
3. Copy `.env.example` to `.env` and add your keys:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY
   ```
4. Restart Expo (`npx expo start -c`). Account creation, invite-code pairing, and board updates now sync live via Supabase Realtime.

---

## 3. Build the Real Android APK (Live Home Screen Doodle Widget)
Expo Go cannot mount native Android AppWidgets. Build a free installable `.apk` in the cloud via EAS Build:

1. Create a free Expo account at https://expo.dev and log in:
   ```bash
   npx eas-cli@latest login
   ```
2. Build the Android preview APK (includes `YelloDoodleWidget` automatically via `app.json`):
   ```bash
   npx eas-cli@latest build --platform android --profile preview
   ```
3. Download and install the `.apk` on your Android phone.
4. Either tap **Pin Widget to Android Home Screen** in the **Space** tab, or long-press your Android home screen → **Widgets** → **Yello! Doodle**.

---

## 4. Realtime Closed-App Widget Updates (Without Opening the App)
1. Configure Firebase Cloud Messaging (FCM) credentials in your Expo EAS project for Android push notifications.
2. Deploy the included Edge Function:
   ```bash
   supabase functions deploy push-doodle-widget
   ```
3. In the Supabase Dashboard → **Database → Webhooks**, create a webhook on `public.board_items` (`INSERT`) pointing to `push-doodle-widget`.
4. Now whenever your partner draws a doodle, Android wakes `YELLO_BACKGROUND_WIDGET_PUSH` in the background and redraws your actual Home Screen Widget automatically within seconds.

---

## 5. iOS WidgetKit (For iPhone)
- Use `@bacons/apple-targets` with `widgets/ios/YelloWidget.swift` (App Group `group.com.yel.yello`) and build via `npx eas-cli@latest build --platform ios --profile production` for TestFlight.
