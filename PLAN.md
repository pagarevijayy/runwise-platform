# RunWise Remaining Delivery Plan

*(Completed foundation, mobile core, auth, profile, flexible scheduling, GPS/pace, and analytics milestones are tracked in `CHANGELOG.md`.)*

## Watch companion (`watch/`)
- Attach SwiftUI watchOS target in Xcode (`npx expo prebuild --platform ios`)
- Wire native iOS `WatchConnectivity` bridge from `mobile/`
- Verify wrist haptic cues on physical Apple Watch

## Live UPI & Release Polish
- Deploy `payments-create-order` & `payments-verify` Edge Functions with live Razorpay keys
- Run TestFlight / Android beta with external runners
- Add component & watch tests in `tests/mobile/` and `tests/watch/`
- Accessibility & App Store submission cleanup
