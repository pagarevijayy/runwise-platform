# RunWise

Spec-driven Expo (React Native + TypeScript) running coach app with a SwiftUI Apple Watch companion, Supabase backend, and feature-flagged UPI payments.

## Layout
- `SPEC.md` - product and implementation rules
- `PLAN.md` - delivery roadmap
- `CHANGELOG.md` - session log
- `docs/` - design tokens, copy, architecture, API notes, screen specs
- `mobile/` - Expo TypeScript phone app (iOS & Android)
- `web/` - Vite + React + TypeScript plan builder & UPI web checkout (`app.runwise.co.in`)
- `watch/` - SwiftUI watchOS companion app
- `api/` - shared domain engine (`src/`), API contract (`schemas/`), Supabase migrations & Edge Functions
- `tests/` - deterministic test suites (`node --test`)

## Product summary
- RunWise helps beginners and returning runners complete their first 5K with a guided plan.
- Core promise: "Run your first 5K. Just follow the plan."
- Secondary line: "RunWise creates a personalized training plan and guides you through every workout."
- Phone handles plan, workout detail, and progress.
- Apple Watch adds wrist-guided cues for active workouts.
- Early access collection lives on the landing page and feeds the same product assumptions.

## Rules
- Read `SPEC.md` before editing.
- Keep screen specs in `docs/screens/*.md`.
- Do not use screenshots as source-of-truth specs.
