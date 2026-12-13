# RunWise Expansion Plan — Runna-Style Flexibility & Core Basics

## 1. Dedicated Profile & Settings Section (Done in Sprint 1)
- Top-right initials avatar opens dedicated `ProfileScreen` modal while keeping the 3-tab bottom bar (`Today | Plan | Progress`) minimal.
- Edit Name, Running level, Goal, Runs per week (`2 | 3 | 4`), Preferred run days (`M–S`), Apple Watch, Voice cues, Distance unit (`km | mi`), Membership, and Sign out.

## 2. Runna-Style Plan Flexibility (Sprint 2)
- **Calendar-Aware Scheduling**: Map workouts onto the user's chosen `preferredDays` (`2 / 3 / 4` workouts per week).
- **Reschedule & Skip Without Guilt**: Move an upcoming workout to another day or skip/restore it without breaking the plan.
- **Multi-Goal & Multi-Distance Plans**: `First 5K`, `Run 5K without stopping`, `Faster 5K`, `First 10K`, and `Return to Running`.

## 3. Running App Basics Done Right (Sprint 1 + Sprint 3)
- **Lock-Screen / Background-Safe Interval Timer** *(Done in Sprint 1 via `syncWorkoutToNow` + `AppState`)*.
- **Post-Run 1-Tap Effort Check-in (`Easy | Just right | Hard`)** *(Done in Sprint 1)*.
- **Optional Outdoor GPS Distance & Pace (`expo-location`)** *(Sprint 3)*: Record km & min/km pace while keeping timer-only mode zero-permission.
- **Audio Coaching Polish**: Clear time-remaining and pace cues.

## 4. India-First Monetization & Growth Loop (Sprint 3–4)
- **Live Razorpay UPI Checkout**: Toggleable via Supabase `feature_flags` (`₹149/month` / founder pass).
- **Mobile Analytics (PostHog)**: Funnel tracking from auth → onboarding → workout completion → paywall → UPI conversion.

## 5. Watch & Ecosystem (Sprint 4)
- Attach native `watch/` SwiftUI target via `npx expo prebuild --platform ios` + `WatchConnectivity` verification on Apple Watch hardware.
- Apple Health / Health Connect & optional Strava export.
