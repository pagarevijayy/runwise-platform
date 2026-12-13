# RunWise Remaining Expansion Roadmap

*(Completed Sprints 1–3, route map foundation, and Phase A Smart Running Engine are logged in `CHANGELOG.md`.)*

## Phase B — Runna-Grade Workout & Progress UX (`mobile/`)
- **Workout Detail & Visual Step Timeline:** Color-coded interval timeline bar, target pace range per step, and `"Why this workout"` coach note before tapping **Start workout**.
- **Live Km Splits & Pace Coaching:** Spoken per-km/mile split announcements and gentle rolling-pace zone nudges when `GPS on` is enabled.
- **Weekly Calendar Strip & Volume Trend:** `M T W T F S S` strip on `Today` and weekly minutes/distance progression bars on `Progress`.

## Phase C — Monetization, Distribution & Watch Hardware
- **Live Razorpay UPI Checkout:** Configure `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` in Supabase Secrets, deploy `payments-create-order` & `payments-verify`, and test live ₹149/month UPI conversion by toggling `feature_flags.payments = true`.
- **External Beta Distribution:** Build via `eas build --platform ios` / **TestFlight** (and Android APK) for external testers beyond Expo Go.
- **Apple Watch Hardware Integration (`watch/`):** Attach the SwiftUI Watch target after `npx expo prebuild --platform ios` and verify `WatchConnectivity` sync + wrist haptics on physical hardware.
- **Health, Maps & Ecosystem (Post-Beta / EAS Build):** Upgrade `RoutePreview` to interactive `expo-maps` + background `expo-task-manager` GPS, wire `@kingstinct/react-native-healthkit` / `react-native-health-connect` into `healthSync.ts`, and add optional Strava workout export.
