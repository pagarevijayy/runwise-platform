# RunWise Remaining Expansion Roadmap

*(Completed Sprints 1–3, route map foundation, Phase A Smart Running Engine, and Phase B Workout & Progress UX are logged in `CHANGELOG.md`.)*

## Phase C — Monetization, Distribution & Watch Hardware
- **Deploy Web Planner (`web/` → `app.runwise.co.in`):** Connect Vercel/Cloudflare Pages and link `runwise.co.in` early-access/CTA to `app.runwise.co.in`.
- **Live Razorpay UPI Checkout:** Configure `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` in Supabase Secrets, deploy `payments-create-order` & `payments-verify`, and test live ₹149/month UPI conversion on web & mobile by toggling `feature_flags.payments = true`.
- **External Beta Distribution:** Build via `eas build --platform ios` / **TestFlight** (and Android APK) for external testers beyond Expo Go.
- **Apple Watch Hardware Integration (`watch/`):** Attach the SwiftUI Watch target after `npx expo prebuild --platform ios` and verify `WatchConnectivity` sync + wrist haptics on physical hardware.
- **Health, Maps & Ecosystem (Post-Beta / EAS Build):** Upgrade `RoutePreview` to interactive `expo-maps` + background `expo-task-manager` GPS, wire `@kingstinct/react-native-healthkit` / `react-native-health-connect` into `healthSync.ts`, and add optional Strava workout export.
