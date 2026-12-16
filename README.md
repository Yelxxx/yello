<div align="center">

# Y E L L O !

**A quiet, warm space for two — built for busy long-distance couples.**

[![Expo SDK 58](https://img.shields.io/badge/Expo-SDK%2058-F4C430?style=for-the-badge&logo=expo&logoColor=26211A)](https://expo.dev)
[![React Native](https://img.shields.io/badge/React%20Native-0.88-4A3520?style=for-the-badge&logo=react&logoColor=FFFDF7)](https://reactnative.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-B6812C?style=for-the-badge&logo=typescript&logoColor=FFFDF7)](https://www.typescriptlang.org)
[![Supabase](https://img.shields.io/badge/Supabase-Realtime%20%2B%20Storage-26211A?style=for-the-badge&logo=supabase&logoColor=F4C430)](https://supabase.com)

---

*Minimalist sunshine yellows, warm paper textures, sunflower and bee motifs, and low-effort ways to say hello across any distance.*

</div>

## Why I Built Yello!

> Long-distance relationships don't always have matching schedules. Sometimes both people are buried in classes, work, or deadlines with no time for a long call — yet you still want to feel close.
>
> **Yello!** *(Yellow + Hello!)* was designed around **10-second, high-emotion moments**: sketching a quick doodle that lands on your partner's home screen, sending a sticky note delivered across their screen by a wandering bee, snapping a polaroid from your day, or leaving a 30-second voice message they can replay whenever they have a quiet minute.

---

## Core Features

| Feature | Description |
| :--- | :--- |
| **Doodle Pad & Home Screen Widget** | Smooth vector SVG drawing canvas with 6 ink swatches, 3 brush weights, and 5 warm paper tints. Pins directly to the Android (`react-native-android-widget`) and iOS (`WidgetKit`) Home Screen Widget. |
| **Bee-Delivered Sticky Notes** | Dedicated sticky-note composer. On the receiver's device, an animated bee with a 3-dot flight trail wanders across the screen along varied routes before dropping and popping open the note. |
| **Polaroid Snaps** | Camera and gallery capture framed as a matte polaroid with a masking-tape strip and caption, synced via Supabase Storage. |
| **30-Second Voice Messages** | Quick audio recording (up to 30s) powered by `expo-audio` with waveform playback and cloud storage sync. |
| **Live Activity & Spotify Presence** | Real-time online indicator (Supabase Realtime Presence), live battery level, charging state, local timezone clock, and automatic Spotify Now Playing via OAuth PKCE. |
| **Profile & Couple Analytics** | Live breakdown of total moments shared, active days, total voice seconds, category counts, and an activity balance bar. |
| **Private 1-to-1 Pairing** | Generic account creation and secure 6-character invite-code pairing backed by PostgreSQL Row-Level Security. |

---

## System Architecture

```mermaid
flowchart LR
    A[Partner A\nAndroid / iOS / Web] -->|Doodle, Note, Polaroid, Voice| B[(Supabase\nPostgres + Storage)]
    B -->|Realtime WebSocket| C[Partner B\nBoard + Bee Delivery]
    B -->|Database Webhook| D[Supabase Edge Function\npush-doodle-widget]
    D -->|High-Priority Push| E[Background Task\nAndroid / iOS Widget]
    F[Spotify Web API] -->|PKCE Now Playing| A
```

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | React Native, Expo SDK 58, Expo Router, TypeScript |
| **Backend & Realtime** | Supabase (PostgreSQL, Auth, Realtime Presence & Broadcast, Storage, Edge Functions) |
| **Audio & Media** | `expo-audio`, `expo-image-picker`, `react-native-svg` |
| **Home Screen Widgets** | `react-native-android-widget` (Android), SwiftUI `WidgetKit` (iOS), `expo-task-manager` |
| **Integrations** | Spotify Web API (`expo-auth-session` PKCE), `expo-battery`, `expo-notifications` |
| **Cloud Builds** | Expo Application Services (EAS Build) |

---

## Quick Start

### 1. Install Dependencies
```bash
git clone https://github.com/YOUR_USERNAME/yello.git
cd yello
npm install
```

### 2. Configure Supabase
1. Create a free project at [supabase.com](https://supabase.com).
2. Run [`supabase/schema.sql`](supabase/schema.sql) inside the Supabase **SQL Editor**.
3. Copy `.env.example` to `.env` and add your keys:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLISHABLE_KEY
   EXPO_PUBLIC_SPOTIFY_CLIENT_ID=OPTIONAL_SPOTIFY_CLIENT_ID
   ```

### 3. Run Locally
```bash
npx expo start -c
```
- Press **`w`** to preview in your desktop browser (`http://127.0.0.1:8081`).
- Scan the QR code with **Expo Go** on Android or iOS (use `npx expo start --tunnel` for remote testing across different networks).

### 4. Build Native Android APK (With Live Home Screen Widget)
```bash
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```
See [`widgets/WIDGET_SETUP.md`](widgets/WIDGET_SETUP.md) for full Android APK, iOS WidgetKit, and closed-app background push setup.

---

## Project Structure

```text
ALYY/
├── src/
│   ├── app/
│   │   ├── (tabs)/          # Board, Activity, Archive, Space + floating gingham nav bar
│   │   ├── auth.tsx         # Account creation & sign in
│   │   ├── pair.tsx         # 6-character couple invite code pairing
│   │   ├── profile.tsx      # Couple profile & live analytics
│   │   ├── create-doodle.tsx
│   │   ├── create-note.tsx
│   │   ├── create-polaroid.tsx
│   │   └── create-voice.tsx
│   ├── components/          # Sunflower/Bee SVGs, BeeDeliveryOverlay, SunflowerLoader, BoardCard
│   ├── context/             # YelloContext (Auth, Pairing, Realtime Board, Storage sync)
│   ├── hooks/               # usePartnerPresence (Online, Battery, Timezone, Spotify)
│   ├── services/            # Supabase client, media upload, Spotify PKCE, widget sync
│   ├── theme/               # Warm yellow, cream, and espresso design tokens
│   └── widgets/             # Native Android doodle widget & headless task handler
├── supabase/
│   ├── schema.sql           # Tables, RLS policies, RPC pairing, Realtime, Storage
│   └── functions/           # Edge Function for closed-app widget push updates
└── widgets/
    ├── ios/YelloWidget.swift
    └── WIDGET_SETUP.md
```

---

<div align="center">

Built with care in **TypeScript**, **React Native**, and **Supabase**.

</div>
