# Changelog

## 2026-09-30
- Created repo scaffold.
- Added root docs and directory structure for spec-driven development.

## 2026-10-03
- Restored missing scaffold files in `projects/runwise`.
- Added screen specs, API contract files, mobile/watch TODOs, and test READMEs.
- Synced product messaging and design tokens from the landing repo.

## 2026-12-10
- Renamed directory to `runwise-platform` and initialized git.
- Updated `SPEC.md`, `PLAN.md`, `api/SPEC.md`, `api/routes.md`, and `docs/architecture.md` for Expo + SwiftUI watchOS + plug-and-play UPI payments.
- Built `api/src/` plan generator, workout timer state machine, and plug-and-play UPI payments adapter + Supabase migration & Edge Functions.
- Scaffolded `mobile/` Expo TypeScript app with Onboarding, Home/Plan, Workout (audio + haptic cues), Progress, and feature-flagged UPI Payments modal.
- Added SwiftUI `watch/` companion views and `WatchSessionManager`.
- Added deterministic unit tests in `tests/api/`.
- Added Supabase Auth (`AuthScreen` with sign in, create account, and email OTP), `AsyncStorage` session persistence, cloud profile/plan/progress hydration, and sign-out in `ProgressScreen`.
- Updated `AuthScreen` to verify new signups via in-app OTP (`verifyOtp` with `type: 'signup'`) with resend support, password visibility toggle, and 6–8+ digit code compatibility.
- Synced `README.md`, `SPEC.md`, `docs/design-tokens.md`, `docs/screens/*.md`, `api/README.md`, `api/routes.md`, `api/schemas/*.json`, and `tests/api/README.md` with current implementation.
- Sprint 1: Added dedicated `ProfileScreen`, Supabase migration `002_profile_and_effort.sql`, wall-clock/lock-screen-safe workout timer (`syncWorkoutToNow`), and 1-tap post-run effort check-in (`Easy` / `Just right` / `Hard`).
- Sprint 2: Saved `docs/expansion-plan.md`, applied `003_flexible_plans_and_overrides.sql` (`workout_overrides`), expanded `planGenerator.ts` for `2 / 3 / 4` days/week, preferred weekdays, and multi-goal plans (`First 5K`, `Faster 5K`, `First 10K`, `Return to Running`), and added `RescheduleModal` (move/skip/restore).
- Sprint 3: Added optional `expo-location` GPS distance & pace tracking (`gpsMetrics.ts` + `004_gps_progress.sql`), spoken `"30 seconds left"` audio cues, PostHog mobile funnel events (`analytics.ts`), `AGENTS.md` doc-sync rules, and pruned completed items from roadmaps/TODOs.
- Route Map & Health Foundation: Added `route_points` capture (`005_route_points.sql`), SVG `RoutePreview` on Workout completion and Progress cards, `RunDetailModal`, and `healthSync.ts` bridge status for Apple Health / Health Connect.
- Added `__DEV__`-only `Simulate GPS run` helper (`buildDemoParkLoopGpsState`) in `WorkoutScreen` for desk testing of GPS distance, pace, and route previews.
- Phase A (Smart Running Engine): Applied `006_coaching_engine.sql`, added `paceZones.ts`, upgraded `planGenerator.ts` with unique daily sessions, Week 4/8 deload & final-week race taper, target race countdown, and closed-loop `progress_logs` effort adaptation surfaced in `HomeScreen`, `WorkoutScreen`, and `ProfileScreen`.
- Phase B (Runna-Grade Workout & Progress UX): Added `WorkoutStepTimeline`, `WorkoutDetailModal`, `M–S` weekly calendar strip (`getWeekCalendarStrip`) on `Today`, weekly volume trend bars (`buildWeeklyVolumeBars`) on `Progress`, and live per-km/mile split audio + cooldown-guarded rolling pace-zone nudges in `WorkoutScreen`.
- Added in-app `List | Calendar` Month Grid view (`PlanCalendar`, `getPlanMonths`, `getMonthCalendarCells`) inside the `Plan` tab.
- UX polish: Tapping the `Today` weekly strip opens `Plan → Calendar`; added `End workout early?` confirmation guard and actual active time on `WorkoutScreen`, `CURRENT` week badge in `Plan`, `Go to Today's run` empty-state CTA in `ProgressScreen`, scrollable `RescheduleModal`, inline validation + day counter in `ProfileScreen`, and keyboard submit actions in `AuthScreen`.
- Added `web/` (`runwise-web`): Vite + React + TypeScript interactive plan builder, calendar/list preview, visual step timeline, Supabase Auth sync, and feature-flagged Razorpay/Mock UPI checkout sharing `api/src/`.
