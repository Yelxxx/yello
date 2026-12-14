# Yello! — Project Identity & Blueprint

> **Single Source of Truth:** This document defines the vision, brand identity, tech stack, architecture, and scope guardrails for **Yello!** so development stays focused and consistent.

---

## 1. Vision & Brand Identity
**Yello!** *(Yellow + Hello!)* is a private, native mobile app designed for a **Long-Distance Relationship (LDR)** where both partners have busy schedules.

- **Core Goal:** Enable low-effort, high-emotion connection in 10–15 seconds—without requiring both people to be free at the same time.
- **Signature Experience:** Popping in to say *"Yello!"* with a quick doodle, sticky note, polaroid, or 30-second voice message that sticks onto your shared board and displays the latest **doodle** (canvas-proportioned with author tag) directly on each other's **Home Screen Widget** in realtime without opening the app.
- **Aesthetic & Vibe:** Minimalist, neat, cute, and genuine—warm butter-yellow and cream palette, clean geometric spacing, custom minimalist **sunflower** and **bee** SVG accents, and **no emojis** anywhere in the UI.
- **Product Model:** Built as a general-purpose private couple app (inspired by Yel & Aly) where any couple creates accounts and pairs via a private 6-character invite code.

---

## 2. Target Platforms & Environment
- **Primary Target:** Android (real Home Screen AppWidget with realtime background updates) & iOS (WidgetKit)
- **Development OS:** Windows (using Expo EAS Cloud Builds for Android APK & iOS compilation)

---

## 3. Locked-In Tech Stack (Industry Standard)
Do not swap these core technologies unless explicitly decided:

| Layer | Technology | Role |
| :--- | :--- | :--- |
| **Mobile Framework** | **React Native + Expo (TypeScript)** | Cross-platform native app (Android & iOS) |
| **Backend & Database** | **Supabase (PostgreSQL)** | Auth, couple pairing, metadata, real-time sync |
| **Media Storage** | **Supabase Storage** | Storing doodle images, polaroids, and 10s voice notes |
| **Android Widget** | `react-native-android-widget` | Native Android Home Screen widget |
| **iOS Widget** | SwiftUI **WidgetKit** (via Expo Config Plugin) | Native iOS Home Screen widget |
| **Notifications** | **Expo Notifications** (FCM + APNs) | Instant alerts when a new note/doodle lands on **Yello!** |

---

## 4. Core MVP Features
1. **Private Couple Pairing**
   - Simple email/password or magic-link auth.
   - 1-to-1 invite code system so only the two partners share a **Yello!** board.
2. **Doodle & Sticky Note Pad (Widget-Synced)**
   - Smooth touch drawing canvas (colors, brush sizes, undo, clear, sticky-note backgrounds).
   - Saves as an image to Supabase and updates the **Home Screen Widget**.
3. **Polaroid Snap**
   - Camera capture or gallery upload with a polaroid frame and short handwritten-style caption.
4. **Voice Message (30-Second Max)**
   - Record quick audio clips (up to 30 seconds) that stick to the board with waveform playback.
5. **The Yello! Board & Memory Archive**
   - **Board View:** Cozy pinboard showing recent doodles, polaroids, and voice messages.
   - **Archive View:** Chronological history of everything sent so nothing is ever lost.
6. **Realtime Home Screen Widget (Doodle Only)**
   - Displays the **latest doodle** in the same aspect ratio as the in-app drawing canvas with a neat subtle author tag—updated in the background via silent push notifications without opening the app.

---

## 5. Scope Guardrails (What We Are NOT Building in v1)
To prevent scope creep and ensure the app actually ships:
- No full chat/messaging system (use existing messengers for long chats; **Yello!** is for quick async moments).
- No public social feed or multi-couple features.
- No video calling or live streaming.
- No complex 3D graphics in v1 (keep the UI clean, cozy, and fast).

---

## 6. Phased Development Roadmap
- **Phase 1 — Foundation:** Initialize Expo (TypeScript) project, configure Supabase, build Auth & Couple Pairing flow.
- **Phase 2 — Doodle Pad & Yello! Board:** Build the drawing canvas, sticky notes, image upload, and the main **Yello!** board UI with real-time updates.
- **Phase 3 — Polaroids & 10s Voice Notes:** Add camera/gallery polaroid creation, 10-second audio recording/playback, and the Memory Archive.
- **Phase 4 — Home Screen Widgets & Push Notifications:** Implement Android & iOS native widgets (latest doodle/note) and push notifications.
- **Phase 5 — Polish & Distribution:** UI animations, haptic feedback, Android `.apk` build, and iOS TestFlight/Expo build.
