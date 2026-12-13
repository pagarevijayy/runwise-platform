# RunWise Remaining Expansion Roadmap

*(Completed Sprints 1–3 are logged in `CHANGELOG.md`.)*

## Remaining — Sprint 4 (Monetization, Distribution & Watch Hardware)
- **Live Razorpay UPI Checkout:** Configure `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` in Supabase Secrets, deploy `payments-create-order` & `payments-verify`, and test live ₹149/month UPI conversion by toggling `feature_flags.payments = true`.
- **External Beta Distribution:** Build via `eas build --platform ios` / **TestFlight** (and Android APK) for external testers beyond Expo Go.
- **Apple Watch Hardware Integration (`watch/`):** Attach the SwiftUI Watch target after `npx expo prebuild --platform ios` and verify `WatchConnectivity` sync + wrist haptics on physical hardware.
- **Health & Ecosystem (Post-Beta):** Apple Health / Health Connect sync and optional Strava workout export.
