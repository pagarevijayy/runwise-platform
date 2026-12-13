# RunWise Platform Agent Rules

- Read `SPEC.md` before editing product code or copy.
- **Keep docs in sync on every change:** Whenever code, schemas, routes, env vars, or screens change, update `SPEC.md`, `docs/screens/*.md`, `docs/design-tokens.md`, `api/routes.md`, `api/schemas/*.json`, `tests/*/README.md`, and `CHANGELOG.md` in the same session.
- **Prune executed plans and TODOs:** Remove completed items from `docs/expansion-plan.md`, `PLAN.md`, `mobile/TODO.md`, and `watch/TODO.md` once executed—keep roadmaps focused strictly on remaining work (history belongs in `CHANGELOG.md`).
- **Commit at checkpoints:** Run unit tests (`node --test tests/api/*.test.ts`), mobile typecheck (`cd mobile && npx tsc --noEmit`), and web build (`cd web && npm run build`) before committing and pushing each verified milestone.
- **Repo hygiene & privacy:** Never commit secrets (`.env.local`), personal tester details, or competitive/commercial notes—keep repository docs strictly technical and portfolio-safe.

## Technical & Environment Context

- **Shared Monorepo Architecture:** `api/src/` holds the pure TypeScript domain engine (`planGenerator.ts`, `paceZones.ts`, `workoutStateMachine.ts`, `gpsMetrics.ts`, `payments.ts`, `types.ts`) imported directly by `mobile/` (via `metro.config.js`), `web/` (via `@api/*` Vite alias), and `tests/` (`node --test`).
- **Build & Tooling Constraints:** Local mobile iteration targets **Expo Go**; native builds requiring HealthKit, `expo-maps`, background GPS, or the `watch/` WatchKit target should use **EAS Build** (cloud) rather than requiring local Xcode (~30–40 GB disk constraint).
- **Auth & Email Delivery:** Supabase Auth uses in-app OTP verification (`{{ .Token }}`, supporting 6–8+ digits) and password sign-in with zero browser redirects, backed by custom SMTP (`runwise.co.in`).
- **Plug-and-Play Payments:** Payments are gated behind a remote/env feature flag (`feature_flags.payments`, defaulting `false`) supporting `MockUpiAdapter` and Razorpay UPI Edge Functions (`INR`).
