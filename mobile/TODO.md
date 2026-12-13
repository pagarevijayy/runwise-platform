# Mobile TODO

## Done
- Scaffolded Expo TypeScript app (`mobile/`)
- Built app shell and `Today | Plan | Progress` navigation
- Implemented `OnboardingScreen`, `HomeScreen`, `WorkoutScreen`, `ProgressScreen`
- Implemented feature-flagged UPI `PaymentsModal` and `paymentsClient`
- Added Supabase Auth (`AuthScreen`), persistent `AsyncStorage` sessions, and cloud sync (`profiles`, `plans`, `progress_logs`, `entitlements`)
- Implemented `ProfileScreen` (runner prefs, cadence, units, voice cues, sign out), lock-screen-safe workout timer (`syncWorkoutToNow`), and post-run effort check-in

## Pending
- Wire native iOS WatchConnectivity bridge after `expo prebuild`
- Add UI component tests in `tests/mobile/`
